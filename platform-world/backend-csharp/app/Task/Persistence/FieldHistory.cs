// 删除前逐项锁核历史，主体记录及其版本使用凭据缺一不可。缺表或读异常交由宿主返回 503。
using System.Data.Common;
using AIIS.Backend.Common.Errors;
namespace AIIS.Backend.app.TaskFields;

internal static partial class FieldStore
{
    private static TaskFailure InUse(string path, string reason) => new(409, "task.field_in_use", path, reason);

    private static async Task VerifyVersions(DbConnection db, DbTransaction tx, uint active, string path, CancellationToken ct)
    {
        var counts = new Dictionary<uint, int>();
        await using (var versions = Sql(db, tx, """
            SELECT config_version,definition_count FROM task_field_config_versions ORDER BY config_version FOR UPDATE
            """))
        await using (var rows = await versions.ExecuteReaderAsync(ct))
        {
            while (await rows.ReadAsync(ct))
            {
                var version = Convert.ToUInt32(rows[0]);
                if (version != counts.Count + 1) throw InUse(path, "historical_configuration_unverifiable");
                counts.Add(version, Convert.ToInt32(rows[1]));
            }
        }
        await using var definitions = Sql(db, tx, "SELECT config_version FROM task_field_definitions FOR UPDATE");
        await using var reader = await definitions.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            var version = Convert.ToUInt32(reader[0]);
            if (!counts.ContainsKey(version)) throw InUse(path, "historical_configuration_unverifiable");
            counts[version]--;
        }
        if (counts.Count != active || counts.Values.Any(n => n != 0))
            throw InUse(path, "historical_configuration_unverifiable");
    }

    internal static async Task<FieldConfig> Delete(DbConnection db, DbTransaction tx, FieldConfig state,
        FieldRequest request, CancellationToken ct)
    {
        bool single = request.Action == FieldAction.Delete;
        var remaining = state.Fields.ToDictionary(f => f.Identity);
        if (!single) await VerifyVersions(db, tx, state.Version, "fields", ct);
        for (var i = 0; i < request.Deleted.Length; i++)
        {
            var path = single ? "name" : $"fields.{i}.name";
            if (!remaining.Remove(request.Deleted[i], out var field))
                throw new TaskFailure(404, "task.not_found", path, "field_identity_not_found");
            if (single) await VerifyVersions(db, tx, state.Version, path, ct);
            await VerifyUnused(db, tx, state.Version, field, path, ct);
        }
        return new(checked(state.Version + 1), checked(state.Revision + 1), remaining.Values.ToArray());
    }

    private static async Task VerifyUnused(DbConnection db, DbTransaction tx, uint active, FieldDefinition f,
        string path, CancellationToken ct)
    {
        var history = new Dictionary<uint, DateTime>();
        await using (var command = Sql(db, tx, """
            SELECT config_version,created_at,value_type,unit FROM task_field_definitions
            WHERE scope=@p0 AND slot_no=@p1 AND name=@p2 FOR UPDATE
            """, f.Scope, f.SlotNo, f.Name))
        await using (var rows = await command.ExecuteReaderAsync(ct))
        {
            while (await rows.ReadAsync(ct))
            {
                if (rows.GetString(2) != f.Type || (rows[3] as string) != f.Unit)
                    throw InUse(path, "historical_field_identity_unverifiable");
                history.Add(Convert.ToUInt32(rows[0]), rows.GetDateTime(1));
            }
        }
        var first = active;
        while (history.ContainsKey(first - 1)) first--;
        var shared = f.Scope == "shared_sync";
        string[] kinds = shared ? ["plan", "performance", "dispatch"] :
            [f.Scope == "plan_local" ? "plan" : "performance", "dispatch"];
        // 以已锁的历史定义查询版本集合，避免历史增长导致 IN 参数超限。
        const string versions = """
            (SELECT config_version FROM task_field_definitions WHERE scope=@p0 AND slot_no=@p1 AND name=@p2)
            """;
        await using var uses = Sql(db, tx, $"""
            SELECT 1 FROM task_field_config_uses WHERE config_version IN {versions}
            AND subject_kind IN (@p3,@p4,@p5) LIMIT 1 FOR UPDATE
            """, f.Scope, f.SlotNo, f.Name, kinds[0], kinds[1], kinds[^1]);
        if (await uses.ExecuteScalarAsync(ct) != null) throw InUse(path, "referenced_by_task_or_dispatch");

        foreach (var kind in kinds)
        {
            var dispatch = kind == "dispatch";
            var table = dispatch ? "plan_dispatch_attempts" : kind + "_main";
            var key = dispatch ? "dispatch_id" : "task_no";
            var column = shared ? "sync_values" : "local_values";
            var subjectChecks = dispatch ? "" : $"""
                OR JSON_TYPE(JSON_EXTRACT(s.{column},@p5)) <> 'NULL' OR s.updated_at >= @p6
                """;
            object?[] args = [f.Scope, f.SlotNo, f.Name, kind, active];
            if (!dispatch) args = [.. args, $"$.\"{f.SlotNo:00}\"", history[first]];
            await using var proof = Sql(db, tx, $"""
                SELECT 1 FROM {table} s LEFT JOIN task_field_config_uses u ON u.subject_kind=@p3
                AND u.subject_key=s.{key} AND u.config_version=s.field_config_version
                WHERE s.field_config_version IN {versions} OR s.field_config_version IS NULL
                OR s.field_config_version<1 OR s.field_config_version>@p4 OR u.config_version IS NULL
                {subjectChecks} LIMIT 1 FOR UPDATE
                """, args);
            if (await proof.ExecuteScalarAsync(ct) != null) throw InUse(path, "historical_usage_unverifiable");
        }
    }
}

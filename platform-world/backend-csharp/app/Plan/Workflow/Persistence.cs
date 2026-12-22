// 复用当前 SharedContext 连接。SQL 仅拼接内部列名和固定排序，所有请求值一律绑定。
using System.Data.Common;
using System.Globalization;
using System.Text.Json;
using AIIS.Backend.app.TaskFields;
namespace AIIS.Backend.app.Plan.Workflow;

internal sealed class PlanStore(DbConnection connection, DbTransaction transaction)
{
    private const string Select = """
        SELECT id,task_no,target_key,production_status,priority,remark,created_at,updated_at,sync_values,local_values
        FROM plan_main
        """;

    private DbCommand Command(string text, params (string Name, object? Value)[] parameters)
    {
        var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = text;
        foreach (var (name, value) in parameters)
        {
            var p = command.CreateParameter();
            p.ParameterName = "@" + name;
            p.Value = value ?? DBNull.Value;
            command.Parameters.Add(p);
        }
        return command;
    }

    private static Dictionary<string, string> Slots(DbDataReader row, int index) =>
        JsonSerializer.Deserialize<Dictionary<string, string>>(row.GetString(index)) ?? throw new InvalidDataException();

    private static PlanRow Read(DbDataReader row) => new(Convert.ToUInt64(row[0]), row.GetString(1),
        row.IsDBNull(2) ? null : row.GetString(2), row.GetString(3), Convert.ToInt32(row[4]),
        row.IsDBNull(5) ? null : row.GetString(5), row.GetDateTime(6), row.GetDateTime(7), Slots(row, 8), Slots(row, 9));

    internal async Task<PlanRow?> Find(object key, bool byNumber, bool locked, CancellationToken ct)
    {
        await using var cmd = Command(Select + (byNumber ? " WHERE task_no=@key" : " WHERE id=@key") +
            (locked ? " FOR UPDATE" : ""), ("key", key));
        await using var row = await cmd.ExecuteReaderAsync(ct);
        return await row.ReadAsync(ct) ? Read(row) : null;
    }

    internal async Task<PerformanceRow?> LockPerformance(string task, CancellationToken ct)
    {
        await using var cmd = Command("""
            SELECT target_key,production_status,sync_values FROM performance_main WHERE task_no=@task FOR UPDATE
            """, ("task", task));
        await using var row = await cmd.ExecuteReaderAsync(ct);
        return await row.ReadAsync(ct) ? new(row.IsDBNull(0) ? null : row.GetString(0), row.GetString(1), Slots(row, 2)) : null;
    }

    internal async Task<PlanPage> List(PlanQuery q, IReadOnlyList<FieldDefinition> fields, CancellationToken ct)
    {
        var conditions = new List<string>();
        var args = new List<(string, object?)>();
        void Filter(string column, string parameter, object value)
        {
            conditions.Add(column + "@" + parameter);
            args.Add((parameter, value));
        }
        if (q.TaskNo != null) Filter("task_no=", "task", Validators.Number(q.TaskNo));
        if (q.Target != null) Filter("target_key=", "target", Validators.Identifier(q.Target, "targetKey")!);
        if (q.Status != null) Filter("production_status=", "status", q.Status);
        if (q.Start != null) Filter("created_at>=", "start", q.Start.Value);
        if (q.Inclusive && q.Start > q.End) throw Validators.Invalid("createdTo", "invalid_time_range");
        if (q.End != null) Filter(q.Inclusive ? "created_at<=" : "created_at<", "end", q.End.Value);
        // MySQL LIMIT OFFSET 为无符号 64 位，最大合法页码在 pageSize=1 时为 2^64。
        if (q.Page - 1 > ulong.MaxValue / (ulong)q.Size)
            throw new AIIS.Backend.Common.Errors.TaskFailure(503, "task.unavailable");
        var where = conditions.Count > 0 ? " WHERE " + string.Join(" AND ", conditions) : "";
        await using var count = Command("SELECT COUNT(*) FROM plan_main" + where, [.. args]);
        var total = Convert.ToInt64(await count.ExecuteScalarAsync(ct));
        var pages = (total + q.Size - 1) / q.Size;
        var items = new List<PlanRecord>();
        if (q.Page <= pages)
        {
            var order = q.Ascending ? " ORDER BY created_at,id" : " ORDER BY created_at DESC,id DESC";
            await using var cmd = Command(Select + where + order + " LIMIT @size OFFSET @skip",
                [.. args, ("size", q.Size), ("skip", (long)(q.Page - 1) * q.Size)]);
            await using var rows = await cmd.ExecuteReaderAsync(ct);
            while (await rows.ReadAsync(ct)) items.Add(Domain.Wire(Read(rows), fields));
        }
        return new(items, total, q.Page, q.Size, pages);
    }

    internal async Task<PlanRow> Save(PlanRow row, PlanRow? before, uint version, CancellationToken ct)
    {
        var values = new List<(string Name, object? Value)> { ("updated_at", row.Updated) };
        if (before == null || before.Target != row.Target) values.Add(("target_key", row.Target));
        if (before == null || before.Status != row.Status) values.Add(("production_status", row.Status));
        if (before == null || before.Priority != row.Priority) values.Add(("priority", row.Priority));
        if (before == null || before.Remark != row.Remark) values.Add(("remark", row.Remark));
        if (before == null || !Domain.Same(before.Shared, row.Shared)) values.Add(("sync_values", JsonSerializer.Serialize(row.Shared)));
        if (before == null || !Domain.Same(before.Local, row.Local)) values.Add(("local_values", JsonSerializer.Serialize(row.Local)));
        if (before != null)
        {
            var assignments = string.Join(",", values.Select(v => v.Name + "=@" + v.Name));
            await using var update = Command("UPDATE plan_main SET " + assignments + " WHERE id=@id", [.. values, ("id", before.Id)]);
            if (await update.ExecuteNonQueryAsync(ct) != 1) throw new InvalidDataException();
            return row;
        }
        values.AddRange([("task_no", row.TaskNo), ("field_config_version", version), ("created_at", row.Created),
            ("dispatch_status", "not_required")]);
        var columns = string.Join(",", values.Select(v => v.Name));
        var parameters = string.Join(",", values.Select(v => "@" + v.Name));
        await using var insert = Command($"INSERT INTO plan_main ({columns}) VALUES ({parameters})", [.. values]);
        if (await insert.ExecuteNonQueryAsync(ct) != 1) throw new InvalidDataException();
        await using var id = Command("SELECT LAST_INSERT_ID()");
        return row with { Id = Convert.ToUInt64(await id.ExecuteScalarAsync(ct), CultureInfo.InvariantCulture) };
    }
}

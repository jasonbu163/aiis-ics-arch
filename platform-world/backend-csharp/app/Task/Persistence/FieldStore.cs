// 配置读用一次外联。所有写操作在调用方事务内先锁单例，再按作用域、槽号锁当前定义。
using System.Data.Common;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Time;
namespace AIIS.Backend.app.TaskFields;

internal static partial class FieldStore
{
    private static DbCommand Sql(DbConnection db, DbTransaction? tx, string sql, params object?[] values)
    {
        var command = db.CreateCommand();
        command.Transaction = tx;
        command.CommandText = sql;
        for (var i = 0; i < values.Length; i++)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = "@p" + i;
            parameter.Value = values[i] ?? DBNull.Value;
            command.Parameters.Add(parameter);
        }
        return command;
    }

    private static TaskFailure Missing() => new(503, "task.unavailable", reason: "configuration_missing");
    private const string Columns = """
        scope,slot_no,name,value_type,label_zh_cn,label_en_us,unit,is_nullable,enabled,sync_enabled,
        plan_editable,performance_editable,performance_owner,plan_visible,performance_visible,plan_order,performance_order
        """;

    internal static async Task<FieldConfig> Current(DbConnection connection, DbTransaction? transaction, CancellationToken ct, bool locked = true)
    {
        uint version = 0;
        ulong revision = 0;
        locked &= transaction != null;
        await VerifySchema(connection, transaction, locked, ct);
        if (locked)
        {
            await using var state = Sql(connection, transaction,
                "SELECT active_version,config_revision FROM task_field_config_state WHERE id=1 FOR UPDATE");
            await using var row = await state.ExecuteReaderAsync(ct);
            if (!await row.ReadAsync(ct)) throw Missing();
            version = Convert.ToUInt32(row[0]);
            revision = Convert.ToUInt64(row[1]);
        }
        await using var command = !locked
            ? Sql(connection, transaction, $"""
                SELECT active_version,config_revision,{Columns} FROM task_field_config_state s
                LEFT JOIN task_field_definitions d ON d.config_version=s.active_version
                WHERE s.id=1 ORDER BY scope,slot_no
                """)
            : Sql(connection, transaction, $"""
                SELECT {Columns} FROM task_field_definitions WHERE config_version=@p0 ORDER BY scope,slot_no FOR UPDATE
                """, version);
        var fields = new List<FieldDefinition>();
        await using var rows = await command.ExecuteReaderAsync(ct);
        while (await rows.ReadAsync(ct))
        {
            if (!locked)
            {
                version = Convert.ToUInt32(rows[0]);
                revision = Convert.ToUInt64(rows[1]);
                if (rows.IsDBNull(2)) break;
            }
            int i = !locked ? 2 : 0;
            bool Flag(int index) => Convert.ToBoolean(rows[index]);
            int? Order(int index) => rows.IsDBNull(index) ? null : Convert.ToInt32(rows[index]);
            fields.Add(new(rows.GetString(i), Convert.ToInt32(rows[i+1]), rows.GetString(i+2), rows.GetString(i+3),
                rows.GetString(i+4), rows.GetString(i+5), rows[i+6] as string, Flag(i+7), Flag(i+8), Flag(i+9),
                Flag(i+10), Flag(i+11), rows[i+12] as string, Flag(i+13), Flag(i+14), Order(i+15), Order(i+16)));
        }
        return version == 0 ? throw Missing() : new(version, revision, fields);
    }

    internal static async Task RecordUse(DbConnection connection, DbTransaction transaction, uint version,
        string module, string taskNo, CancellationToken ct)
    {
        await using var command = Sql(connection, transaction, """
            SELECT config_version FROM task_field_config_uses
            WHERE config_version=@p0 AND subject_kind=@p1 AND subject_key=@p2 FOR UPDATE
            """, version, module, taskNo);
        if (await command.ExecuteScalarAsync(ct) != null) return;
        command.CommandText = "INSERT INTO task_field_config_uses(config_version,subject_kind,subject_key) VALUES (@p0,@p1,@p2)";
        await command.ExecuteNonQueryAsync(ct);
    }

    internal static async Task Publish(DbConnection db, DbTransaction tx, FieldConfig prior, FieldConfig next, CancellationToken ct)
    {
        if (next.Revision == prior.Revision) return;
        var now = BusinessTime.Shanghai(DateTime.UtcNow);
        if (next.Version != prior.Version)
        {
            await using var snapshot = Sql(db, tx, """
                INSERT INTO task_field_config_versions(config_version,definition_count) VALUES (@p0,@p1)
                """, next.Version, next.Fields.Count);
            await snapshot.ExecuteNonQueryAsync(ct);
            foreach (var f in next.Fields)
            {
                await using var insert = Sql(db, tx, $"""
                    INSERT INTO task_field_definitions(config_version,{Columns},created_at,updated_at)
                    VALUES (@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7,@p8,@p9,@p10,@p11,@p12,@p13,@p14,@p15,@p16,@p17,@p18,@p18)
                    """, next.Version, f.Scope, f.SlotNo, f.Name, f.Type, f.Zh, f.En, f.Unit, f.IsNullable, f.Enabled,
                    f.SyncEnabled, f.PlanEditable, f.PerformanceEditable, f.PerformanceOwner, f.PlanVisible,
                    f.PerformanceVisible, f.PlanOrder, f.PerformanceOrder, now);
                await insert.ExecuteNonQueryAsync(ct);
            }
        }
        else
        {
            foreach (var f in next.Fields.Except(prior.Fields))
            {
                await using var update = Sql(db, tx, """
                    UPDATE task_field_definitions SET label_zh_cn=@p0,label_en_us=@p1,plan_visible=@p2,
                    performance_visible=@p3,plan_order=@p4,performance_order=@p5,updated_at=@p6
                    WHERE config_version=@p7 AND scope=@p8 AND slot_no=@p9
                    """, f.Zh, f.En, f.PlanVisible, f.PerformanceVisible, f.PlanOrder, f.PerformanceOrder,
                    now, next.Version, f.Scope, f.SlotNo);
                await update.ExecuteNonQueryAsync(ct);
            }
        }
        await using var state = Sql(db, tx, """
            UPDATE task_field_config_state SET active_version=@p0,config_revision=@p1,updated_at=@p2 WHERE id=1
            """, next.Version, next.Revision, now);
        await state.ExecuteNonQueryAsync(ct);
    }
}

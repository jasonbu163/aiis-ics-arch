// 核对写入和加锁依赖。无全库迁移版本限制，不依赖非业务索引名。
using System.Data.Common;
namespace AIIS.Backend.app.Plan.Workflow;

internal static class PlanSchema
{
    internal static async Task Verify(DbConnection db, bool write, CancellationToken ct)
    {
        var expected = new Dictionary<string, string>
        {
            ["plan_main.id"] = "bigint unsigned", ["plan_main.task_no"] = "varchar(50)",
            ["plan_main.target_key"] = "varchar(64)", ["plan_main.field_config_version"] = "int unsigned",
            ["plan_main.production_status"] = "varchar(16)", ["plan_main.priority"] = "smallint unsigned",
            ["plan_main.remark"] = "varchar(500)", ["plan_main.created_at"] = "datetime(6)",
            ["plan_main.updated_at"] = "datetime(6)", ["plan_main.sync_values"] = "json",
            ["plan_main.local_values"] = "json", ["plan_main.dispatch_status"] = "varchar(24)"
        };
        if (write)
            foreach (var key in new[] { "task_no", "target_key", "production_status", "sync_values" })
                expected["performance_main." + key] = expected["plan_main." + key];
        await using var command = db.CreateCommand();
        command.CommandText = """
            SELECT c.table_name,c.column_name,c.column_type,c.collation_name,c.is_nullable,c.extra,t.engine
            FROM information_schema.columns c JOIN information_schema.tables t
            ON c.table_schema=t.table_schema AND c.table_name=t.table_name
            WHERE c.table_schema=DATABASE() AND c.table_name IN ('plan_main','performance_main')
            """;
        await using (var r = await command.ExecuteReaderAsync(ct))
            while (await r.ReadAsync(ct))
            {
                var column = r.GetString(1);
                if (!expected.Remove(r.GetString(0) + "." + column, out var type)) continue;
                if (r.GetString(2) != type || r.GetString(6) != "InnoDB" ||
                    (r.GetString(4) == "YES") != (column is "target_key" or "remark") ||
                    column == "id" && r.GetString(5) != "auto_increment" ||
                    type.StartsWith("varchar", StringComparison.Ordinal) && r.GetString(3) !=
                        (column == "remark" ? "utf8mb4_unicode_ci" : "ascii_bin"))
                    throw new InvalidDataException();
            }
        if (expected.Count > 0) throw new InvalidDataException();
        command.CommandText = """
            SELECT table_name,index_name,MIN(column_name) FROM information_schema.statistics
            WHERE table_schema=DATABASE() AND table_name IN ('plan_main','performance_main') AND non_unique=0
            GROUP BY table_name,index_name HAVING COUNT(*)=1 AND COUNT(sub_part)=0
            """;
        var keys = new HashSet<string> { "plan_main.id", "plan_main.task_no" };
        if (write) keys.Add("performance_main.task_no");
        await using var index = await command.ExecuteReaderAsync(ct);
        while (await index.ReadAsync(ct))
            if (!index.IsDBNull(2) && (index.GetString(1) == "PRIMARY") == (index.GetString(2) == "id"))
                keys.Remove(index.GetString(0) + "." + index.GetString(2));
        if (keys.Count != 0) throw new InvalidDataException();
    }
}

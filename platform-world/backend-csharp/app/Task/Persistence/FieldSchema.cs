// 核验配置读写所依赖的列、精度及唯一键，允许无关模块和迁移独立演进。
using System.Data.Common;
namespace AIIS.Backend.app.TaskFields;

internal static partial class FieldStore
{
    private static async Task VerifySchema(DbConnection db, DbTransaction? tx, bool write, CancellationToken ct)
    {
        var columns = new Dictionary<string, string>
        {
            ["task_field_config_state.id"] = "tinyint unsigned",
            ["task_field_config_state.config_revision"] = "bigint unsigned",
            ["task_field_config_state.active_version"] = "int unsigned",
            ["task_field_config_state.updated_at"] = "datetime(6)",
            ["task_field_definitions.id"] = "bigint unsigned",
            ["task_field_definitions.config_version"] = "int unsigned",
            ["task_field_definitions.scope"] = "varchar(24)",
            ["task_field_definitions.slot_no"] = "tinyint unsigned",
            ["task_field_definitions.name"] = "varchar(64)",
            ["task_field_definitions.value_type"] = "varchar(12)",
            ["task_field_definitions.label_zh_cn"] = "varchar(128)",
            ["task_field_definitions.label_en_us"] = "varchar(128)",
            ["task_field_definitions.unit"] = "varchar(32)",
            ["task_field_definitions.performance_owner"] = "varchar(16)",
            ["task_field_definitions.plan_order"] = "smallint unsigned",
            ["task_field_definitions.performance_order"] = "smallint unsigned",
            ["task_field_definitions.created_at"] = "datetime(6)",
            ["task_field_definitions.updated_at"] = "datetime(6)"
        };
        foreach (var flag in new[] { "is_nullable", "enabled", "sync_enabled", "plan_editable",
                     "performance_editable", "plan_visible", "performance_visible" })
            columns["task_field_definitions." + flag] = "tinyint(1)";
        var unique = new HashSet<string>
        {
            "task_field_config_state.id", "task_field_definitions.id",
            "task_field_definitions.config_version,scope,slot_no", "task_field_definitions.config_version,scope,name"
        };
        if (write)
        {
            columns["task_field_config_versions.config_version"] = "int unsigned";
            columns["task_field_config_versions.definition_count"] = "smallint unsigned";
            columns["task_field_config_uses.config_version"] = "int unsigned";
            columns["task_field_config_uses.subject_kind"] = "varchar(16)";
            columns["task_field_config_uses.subject_key"] = "varchar(50)";
            unique.Add("task_field_config_versions.config_version");
            unique.Add("task_field_config_uses.config_version,subject_kind,subject_key");
        }
        const string tables = "('task_field_config_state','task_field_definitions','task_field_config_versions','task_field_config_uses')";
        await using var command = Sql(db, tx, $"""
            SELECT c.table_name,c.column_name,c.column_type,c.collation_name,c.is_nullable,c.extra,t.engine
            FROM information_schema.columns c JOIN information_schema.tables t
            ON c.table_schema=t.table_schema AND c.table_name=t.table_name
            WHERE c.table_schema=DATABASE() AND c.table_name IN {tables}
            """);
        await using (var row = await command.ExecuteReaderAsync(ct))
            while (await row.ReadAsync(ct))
            {
                var key = row.GetString(1);
                var name = row.GetString(0) + "." + key;
                if (!columns.Remove(name, out var type)) continue;
                if (row.GetString(2) != type || row.GetString(6) != "InnoDB" ||
                    (row.GetString(4) == "YES") != (key is "unit" or "performance_owner" or "plan_order" or "performance_order") ||
                    name == "task_field_definitions.id" && row.GetString(5) != "auto_increment" ||
                    type.StartsWith("varchar", StringComparison.Ordinal) && row.GetString(3) !=
                        (key is "unit" or "label_zh_cn" or "label_en_us" ? "utf8mb4_unicode_ci" : "ascii_bin"))
                    throw new InvalidDataException();
            }
        if (columns.Count != 0) throw new InvalidDataException();
        command.CommandText = $"""
            SELECT table_name,index_name,GROUP_CONCAT(column_name ORDER BY seq_in_index)
            FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name IN {tables}
            AND non_unique=0 GROUP BY table_name,index_name HAVING COUNT(sub_part)=0
            """;
        await using var indexes = await command.ExecuteReaderAsync(ct);
        while (await indexes.ReadAsync(ct))
        {
            var table = indexes.GetString(0);
            var names = indexes.GetString(2);
            if ((indexes.GetString(1) == "PRIMARY") == (table != "task_field_definitions" || names == "id"))
                unique.Remove(table + "." + names);
        }
        if (unique.Count != 0) throw new InvalidDataException();
    }
}

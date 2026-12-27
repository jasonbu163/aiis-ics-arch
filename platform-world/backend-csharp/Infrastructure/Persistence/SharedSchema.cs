// 只检查两张依赖表的可见结构，不要求全库版本，也不假定其他表的状态。
using System.Data.Common;
namespace AIIS.Backend.Infrastructure.Persistence;

internal static class SharedSchema
{
    private const string Collation = "utf8mb4_0900_ai_ci";
    private static readonly Dictionary<string, string> Columns = new()
    {
        ["users.id"] = "int", ["users.username"] = "varchar(50)", ["users.password"] = "varchar(255)",
        ["users.name"] = "varchar(100)", ["users.role"] = "varchar(20)", ["users.phone"] = "varchar(20)",
        ["users.email"] = "varchar(100)", ["users.is_active"] = "tinyint(1)",
        ["users.created_at"] = "datetime", ["users.updated_at"] = "datetime",
        ["token_blacklist.id"] = "int", ["token_blacklist.token"] = "varchar(500)",
        ["token_blacklist.created_at"] = "datetime", ["token_blacklist.expires_at"] = "datetime"
    };

    internal static async Task Verify(DbCommand command, CancellationToken ct, bool? localDaily = null)
    {
        command.CommandText = """
            SELECT CONCAT(c.TABLE_NAME,'.',c.COLUMN_NAME), c.COLUMN_TYPE, c.IS_NULLABLE, c.COLLATION_NAME,
                   c.EXTRA, c.COLUMN_DEFAULT, t.ENGINE, t.TABLE_COLLATION
            FROM information_schema.COLUMNS c JOIN information_schema.TABLES t
              ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME
            WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME IN ('users','token_blacklist')
            """;
        await using (var rows = await command.ExecuteReaderAsync(ct))
            await CheckColumns(rows, localDaily, ct);
        command.CommandText = """
            SELECT TABLE_NAME,INDEX_NAME,COLUMN_NAME,SEQ_IN_INDEX,SUB_PART,IS_VISIBLE
            FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('users','token_blacklist') AND NON_UNIQUE=0
            """;
        await using var indexes = await command.ExecuteReaderAsync(ct);
        await CheckIndexes(indexes, localDaily != null, ct);
    }

    // null 保留隔离及 Runtime 的原始精确结构要求。
    internal static async Task CheckColumns(DbDataReader rows, bool? localDaily, CancellationToken ct)
    {
        var remaining = new Dictionary<string, string>(Columns);
        if (localDaily == false)
        {
            remaining.Remove("token_blacklist.created_at");
            remaining.Remove("token_blacklist.expires_at");
        }
        while (await rows.ReadAsync(ct))
        {
            var name = rows.GetString(0);
            var extra = rows.GetString(4);
            var generated = extra.Contains(" GENERATED", StringComparison.Ordinal);
            if (!remaining.Remove(name, out var type))
            {
                // users 和 token_blacklist 的 INSERT 均省略附加列。
                if (localDaily == null || localDaily == true && rows.GetString(2) != "YES" &&
                    rows.IsDBNull(5) && !generated) throw new InvalidOperationException();
                continue;
            }
            if (rows.GetString(1) != type ||
                rows.GetString(2) != (name is "users.phone" or "users.email" ? "YES" : "NO") ||
                type.StartsWith("varchar", StringComparison.Ordinal) && rows.GetString(3) != Collation ||
                rows.GetString(6) != "InnoDB" ||
                localDaily != false && (name.EndsWith(".id", StringComparison.Ordinal) && extra != "auto_increment" || generated) ||
                localDaily == null && (rows.GetString(7) != Collation ||
                    name == "token_blacklist.created_at" && rows.GetString(5) is not ("CURRENT_TIMESTAMP" or "now()") ||
                    name == "token_blacklist.expires_at" && !rows.IsDBNull(5)))
                throw new InvalidOperationException();
        }
        if (remaining.Count != 0) throw new InvalidOperationException();
    }

    internal static async Task CheckIndexes(DbDataReader indexes, bool local, CancellationToken ct)
    {
        var unique = new HashSet<string> { "users.id", "users.username", "token_blacklist.id", "token_blacklist.token" };
        while (await indexes.ReadAsync(ct))
        {
            var column = indexes.GetString(2);
            if (!unique.Remove(indexes.GetString(0) + "." + column) || indexes.GetInt32(3) != 1 ||
                !indexes.IsDBNull(4) || !local && indexes.GetString(5) != "YES" ||
                (column == "id") != (indexes.GetString(1) == "PRIMARY") ||
                !local && column == "username" && indexes.GetString(1) != "ix_users_username")
                throw new InvalidOperationException();
        }
        if (unique.Count != 0) throw new InvalidOperationException();
    }

    internal static async Task VerifyModules(DbConnection connection, Configuration.TaskModules modules, CancellationToken ct)
    {
        bool Required(string column) => column.Split('_', '.')[0] switch
        {
            "acq" => modules.Acquisition, "energy" => modules.Energy,
            "equipment" or "monitor" or "observation" => modules.Observation,
            "fault" or "maintenance" or "stop" => modules.Maintenance,
            "performance" => modules.Performance, "plan" => modules.Plans,
            "project" or "projects" => modules.Project, "quality" => modules.Quality,
            "scheduling" => modules.Scheduling, "sys" => modules.SystemDictionary,
            "task" => modules.Fields, _ => true
        };
        var required = File.ReadLines(Path.Combine(AppContext.BaseDirectory, "read-columns.txt"))
            .Where(Required).ToHashSet(StringComparer.Ordinal);
        using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT CONCAT(c.TABLE_NAME,'.',c.COLUMN_NAME) FROM information_schema.COLUMNS c
            JOIN information_schema.TABLES t USING(TABLE_SCHEMA,TABLE_NAME)
            WHERE c.TABLE_SCHEMA=DATABASE() AND t.ENGINE='InnoDB'
            """;
        await using var rows = await command.ExecuteReaderAsync(ct);
        while (await rows.ReadAsync(ct)) required.Remove(rows.GetString(0));
        if (required.Count != 0) throw new InvalidOperationException();
    }
}

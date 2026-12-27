// 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
using System.Data.Common;
using System.Text.Json;
using Data = System.Collections.Generic.Dictionary<string, object?>;
using static AIIS.Backend.app.Maintenance.RecordKind;
namespace AIIS.Backend.app.Maintenance;

internal sealed partial class RecordStore(DbConnection db, DbTransaction transaction, CancellationToken ct)
{
    private DbCommand Command(string sql, params object?[] args)
    {
        var command = db.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = sql;
        for (int i = 0; i < args.Length; i++)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = "@p" + i;
            parameter.Value = args[i] switch
            {
                null => DBNull.Value,
                DateOnly day => day.ToDateTime(TimeOnly.MinValue),
                TimeOnly clock => clock.ToTimeSpan(),
                _ => args[i]!
            };
            command.Parameters.Add(parameter);
        }
        return command;
    }

    internal async Task VerifyLog(string method)
    {
        await using var columns = Command("""
            SELECT COLUMN_NAME FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='maintenance_logs' AND EXTRA NOT LIKE '%INVISIBLE%'
            """);
        await using (var rows = await columns.ExecuteReaderAsync(ct))
            await CheckLogColumns(rows, ct);
        if (method == "GET") return;
        var action = method switch
        {
            "POST" => "INSERT", "PUT" => "UPDATE", "DELETE" => "DELETE",
            _ => throw new InvalidOperationException()
        };

        // 只检查以日志为父表的传播动作。低权限不可见的对象须由 DBA 另核。
        await using var safety = Command("""
            SELECT EXISTS(SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()
              AND TABLE_NAME='maintenance_logs' AND ENGINE='InnoDB'),
                   EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS
              WHERE UNIQUE_CONSTRAINT_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME='maintenance_logs'
              AND ((@p0='UPDATE' AND UPDATE_RULE IN ('CASCADE','SET NULL','SET DEFAULT'))
                OR (@p0='DELETE' AND DELETE_RULE IN ('CASCADE','SET NULL','SET DEFAULT')))),
                   EXISTS(SELECT 1 FROM information_schema.TRIGGERS
              WHERE EVENT_OBJECT_SCHEMA=DATABASE() AND EVENT_OBJECT_TABLE='maintenance_logs' AND EVENT_MANIPULATION=@p0)
            """, action);
        await using var result = await safety.ExecuteReaderAsync(ct);
        if (!await result.ReadAsync(ct)) throw new InvalidOperationException();
        CheckLogWrite(result);
    }

    internal static void CheckLogWrite(DbDataReader result)
    {
        if (result.GetInt32(0) != 1 || result.GetInt32(1) != 0 || result.GetInt32(2) != 0)
            throw new InvalidOperationException();
    }

    internal static async Task CheckLogColumns(DbDataReader rows, CancellationToken ct)
    {
        HashSet<string> required = [.. Log.Data, "id", "created_at", "updated_at", "source", "custom_values"];
        while (await rows.ReadAsync(ct)) required.Remove(rows.GetString(0));
        if (required.Count != 0) throw new InvalidOperationException();
    }

    internal async Task<List<Data>> Rows(string sql, params object?[] args)
    {
        await using var cmd = Command(sql, args);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        var rows = new List<Data>();
        while (await reader.ReadAsync(ct))
        {
            var row = new Data();
            for (int i = 0; i < reader.FieldCount; i++)
            {
                var column = reader.GetName(i);
                row[Camel(column)] = reader.IsDBNull(i) ? null : column switch
                {
                    "last_date" or "next_date" => DateOnly.FromDateTime(reader.GetDateTime(i)),
                    "enabled" or "required" or "show_in_list" or "editable_on_web" or "writable_via_api" => Convert.ToBoolean(reader[i]),
                    "custom_values" => JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(reader.GetString(i)),
                    "created_at" or "updated_at" or "start_time" or "end_time" or "occurred_at" or "recovered_at" => reader.GetDateTime(i),
                    _ => reader[i]
                };
            }
            rows.Add(row);
        }
        return rows;
    }

    internal async Task<int> Save(string table, Data values, string? where = null, params object?[] keys)
    {
        var columns = values.Keys.Select(k => "`" + JsonNamingPolicy.SnakeCaseLower.ConvertName(k) + "`").ToArray();
        var parameters = columns.Select((_, i) => "@p" + (i + keys.Length)).ToArray();
        var sql = where == null ? $"INSERT INTO {table} ({string.Join(",", columns)}) VALUES ({string.Join(",", parameters)})" :
            $"UPDATE {table} SET " + string.Join(",", columns.Zip(parameters, (col, p) => col + "=" + p)) + " WHERE " + where;
        await using var cmd = Command(sql, [.. keys, .. values.Values]);
        await cmd.ExecuteNonQueryAsync(ct);
        if (where != null) return 0;
        await using var identity = Command("SELECT LAST_INSERT_ID()");
        return Convert.ToInt32(await identity.ExecuteScalarAsync(ct));
    }

    internal async Task Delete(RecordKind kind, int id)
    {
        await using var cmd = Command("DELETE FROM " + kind.Table + " WHERE id=@p0", id);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    internal async Task<Data> Get(RecordKind kind, int id, bool integration, bool locked = false) =>
        (await Rows("SELECT * FROM " + kind.Table + " WHERE id=@p0" + (locked ? " FOR UPDATE" : ""), id)).SingleOrDefault() ?? throw kind.Missing(integration);

    internal async Task<(List<Data> Rows, long Count)> List(RecordKind k, Data query, DateOnly today)
    {
        List<string> terms = [];
        List<object?> args = [];
        string Bind(object value) { args.Add(value); return "@p" + (args.Count - 1); }
        var start = query.GetValueOrDefault("from") ?? query.GetValueOrDefault("startTime") ?? query.GetValueOrDefault("startDate");
        var end = query.GetValueOrDefault("to") ?? query.GetValueOrDefault("endTime") ?? query.GetValueOrDefault("endDate");
        if (start is IComparable lower && end != null && lower.CompareTo(end) > 0) throw new Rejected(422, "Invalid time range");
        if (start != null) terms.Add(k.Event + ">=" + Bind(start));
        if (end != null) terms.Add(k.Event + "<=" + Bind(end));
        foreach (var column in k.Data.Append("source"))
        {
            if (query.GetValueOrDefault(Camel(column)) is not string value) continue;
            if (column == k.Type) terms.Add(column + " IN (" + string.Join(",", k.Storage(value).Select(Bind)) + ")");
            else if (value == "") continue;
            else if (column == "status" && k == Stop) terms.Add(value switch { "active" => "end_time IS NULL", "completed" => "end_time IS NOT NULL", _ => "FALSE" });
            else if (column == "status" && k == Log)
            {
                var delta = "cycle_days-DATEDIFF(" + Bind(today) + ",last_date)";
                var days = $"CASE WHEN cycle_days<0 OR {delta}>{DateOnly.MaxValue.DayNumber - today.DayNumber} THEN NULL ELSE {delta} END";
                terms.Add(days + (value switch { "pending" => " IS NULL", "overdue" => " <0", "warning" => " BETWEEN 0 AND 7", "normal" => " >7", _ => " IS NULL AND FALSE" }));
            }
            else terms.Add("`" + column + "`=" + Bind(value));
        }
        var where = " FROM " + k.Table + (terms.Count > 0 ? " WHERE " + string.Join(" AND ", terms) : "");
        await using var count = Command("SELECT COUNT(*)" + where, [.. args]);
        var total = Convert.ToInt64(await count.ExecuteScalarAsync(ct));
        var size = (int)query.GetValueOrDefault("pageSize", 20)!;
        var page = (int)query.GetValueOrDefault("page", 1)!;
        var rows = await Rows("SELECT *" + where + " ORDER BY " + k.Event + " DESC,id DESC LIMIT " + Bind(size) + " OFFSET " + Bind((page - 1L) * size), [.. args]);
        return (rows, total);
    }
}

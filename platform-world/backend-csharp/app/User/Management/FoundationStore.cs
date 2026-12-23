// D 批共用参数化命令。表名、列名仅来自模块内固定投影和字段白名单。
using System.Data.Common;
using AIIS.Backend.Common.Time;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using MySql.Data.MySqlClient;

namespace AIIS.Backend.app.User.Management;

internal sealed class FoundationStore(SharedContext db, CancellationToken ct)
{
    internal async Task<IDbContextTransaction> Begin()
    {
        await db.Open(ct);
        return await db.Database.BeginTransactionAsync(ct);
    }

    private async Task<DbCommand> Command(string sql, object?[] args)
    {
        var command = (await db.Open(ct)).CreateCommand();
        command.Transaction = db.Database.CurrentTransaction?.GetDbTransaction();
        command.CommandText = sql;
        for (int i = 0; i < args.Length; i++) command.Parameters.Add(new MySqlParameter("@p" + i, args[i] ?? DBNull.Value));
        return command;
    }

    internal async Task<long> Scalar(string sql, params object?[] args)
    {
        await using var command = await Command(sql, args);
        return Convert.ToInt64(await command.ExecuteScalarAsync(ct));
    }

    internal async Task<List<Dictionary<string, object?>>> Rows(string sql, params object?[] args)
    {
        await using var command = await Command(sql, args);
        await using var row = await command.ExecuteReaderAsync(ct);
        List<Dictionary<string, object?>> result = [];
        while (await row.ReadAsync(ct))
        {
            Dictionary<string, object?> record = [];
            for (var i = 0; i < row.FieldCount; i++)
            {
                var key = row.GetName(i);
                record[key] = row.GetValue(i) switch
                {
                    DBNull => null,
                    DateTime time => BusinessTime.ProfileTime(time),
                    decimal number => number.ToString("F2", System.Globalization.CultureInfo.InvariantCulture),
                    var value when key is "isActive" or "reached" => Convert.ToBoolean(value),
                    var value => value
                };
            }
            result.Add(record);
        }
        return result;
    }

    internal async Task<long> Insert(string table, Dictionary<string, object?> values)
    {
        var keys = string.Join(",", values.Keys.Select(k => "`" + k + "`"));
        var binds = string.Join(",", values.Keys.Select((_, i) => "@p" + i));
        await using var command = await Command($"INSERT INTO {table} ({keys}{(table == "users" ? ",created_at,updated_at" : "")}) VALUES ({binds}{(table == "users" ? ",NOW(),NOW()" : "")})", values.Values.ToArray());
        await command.ExecuteNonQueryAsync(ct);
        return await Scalar("SELECT LAST_INSERT_ID()");
    }

    internal async Task Update(string table, long id, Dictionary<string, object?> values)
    {
        if (values.Count == 0) return;
        var changes = string.Join(",", values.Keys.Select((key, i) => $"`{key}`=@p{i}"));
        var different = string.Join(" OR ", values.Keys.Select((key, i) => $"NOT (BINARY `{key}` <=> BINARY @p{i})"));
        if (table != "sys_dict_items") changes += ",updated_at=NOW()";
        await using var command = await Command(
            $"UPDATE {table} SET {changes} WHERE id=@p{values.Count} AND ({different})", [.. values.Values, id]);
        await command.ExecuteNonQueryAsync(ct);
    }
}

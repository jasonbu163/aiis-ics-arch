// 字典项按 sort 读取，按类型读取时只返回父项业务字段。
using System.Numerics;
using System.Text.Json;
using MySql.Data.MySqlClient;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.app.SystemDictionary;

internal sealed class DictionaryData(SharedContext db)
{
    private const string Parents = "SELECT id,dict_type dictType,dict_name dictName,description,status,created_at createdAt,updated_at updatedAt FROM sys_dicts";
    private const string Children = "SELECT id,dict_id dictId,label,value,sort,status,remark,created_at createdAt FROM sys_dict_items";

    internal async Task<object> List(bool child, bool byType, string? type, long id, BigInteger page, BigInteger size, CancellationToken ct)
    {
        var store = new FoundationStore(db, ct);
        await using var tx = await store.Begin();
        object data;
        if (child || byType)
        {
            Dictionary<string, object?>? parent = null;
            if (id == 0 && !string.IsNullOrEmpty(type))
            {
                parent = (await store.Rows(Parents + " WHERE dict_type=@p0", type)).SingleOrDefault();
                if (parent != null) id = Convert.ToInt64(parent["id"]);
            }
            var items = id == 0 ? [] : await store.Rows(Children + " WHERE dict_id=@p0 ORDER BY sort", id);
            if (byType)
            {
                if (parent == null) throw FoundationFailure.Missing("字典不存在");
                parent.Remove("createdAt");
                parent.Remove("updatedAt");
                parent["items"] = items;
                data = parent;
            }
            else data = new { items, total = items.Count };
        }
        else
        {
            const string where = " WHERE (@p0 IS NULL OR dict_type=@p0)";
            var filter = string.IsNullOrEmpty(type) ? null : type;
            var total = await store.Scalar("SELECT COUNT(*) FROM sys_dicts" + where, filter);
            var items = await ListWindow.Rows(store, Parents + where, size, (page - 1) * size, filter);
            static JsonElement Wire(BigInteger number) =>
                JsonSerializer.Deserialize<JsonElement>(number.ToString(System.Globalization.CultureInfo.InvariantCulture));
            data = new { items, total, page = Wire(page), pageSize = Wire(size) };
        }
        await tx.CommitAsync(ct);
        return new FoundationResult(data);
    }

    internal async Task<object> Save(bool child, long? id, Dictionary<string, object?> values, CancellationToken ct)
    {
        var store = new FoundationStore(db, ct);
        await using var tx = await store.Begin();
        var table = child ? "sys_dict_items" : "sys_dicts";
        if (id == null)
        {
            values.TryAdd("status", "active");
            if (child) values.TryAdd("sort", 0);
            try
            {
                id = await store.Insert(table, values);
            }
            catch (MySqlException error) when (error.Number == (child ? 1452 : 1062))
            {
                await tx.RollbackAsync(ct);
                throw child
                    ? new FoundationFailure(422, new { detail = "Unprocessable Content" })
                    : new FoundationFailure(409, new { detail = "Conflict" });
            }
        }
        else
        {
            if (await store.Scalar($"SELECT id FROM {table} WHERE id=@p0 FOR UPDATE", id) == 0)
                throw FoundationFailure.Missing(child ? "字典项不存在" : "字典不存在");
            await store.Update(table, id.Value, values);
        }
        var data = (await store.Rows((child ? Children : Parents) + " WHERE id=@p0", id)).Single();
        await tx.CommitAsync(ct);
        return data;
    }
}

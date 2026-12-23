// 同类别配置加锁后更新，字段删除、改型和保留键冲突均拒绝。
using MySql.Data.MySqlClient;
using Data = System.Collections.Generic.Dictionary<string, object?>;
using static AIIS.Backend.app.Maintenance.RecordKind;
namespace AIIS.Backend.app.Maintenance;

internal sealed partial class RecordStore
{
    private const string FieldsTable = "maintenance_field_definitions";
    private const string TypesTable = "maintenance_type_definitions";

    internal Task<List<Data>> Fields(RecordKind kind, bool locked = false, bool integration = false) =>
        Rows("SELECT field_key,label_zh,label_en,value_type,required,writable_via_api" +
            (integration ? "" : ",enabled,show_in_list,sort_order,editable_on_web") + " FROM " + FieldsTable +
            " WHERE record_type=@p0" + (integration ? " AND enabled=1" : "") + " ORDER BY sort_order,field_key" + (locked ? " FOR UPDATE" : ""), kind.Name);

    internal async Task SaveFields(RecordKind kind, List<Data> changes)
    {
        var old = (await Fields(kind, true)).ToDictionary(f => (string)f["fieldKey"]!);
        var reserved = kind.Data.Concat(["items", "source", "id", "created_at", "updated_at"]).SelectMany(c => new[] { c, Camel(c) }).ToHashSet();
        var keys = changes.Select(f => (string)f["fieldKey"]!).ToHashSet();
        if (keys.Count != changes.Count || keys.Overlaps(reserved)) throw new Rejected(422, "Duplicate or reserved field key");
        if (!keys.IsSupersetOf(old.Keys) || changes.Any(f => old.TryGetValue((string)f["fieldKey"]!, out var prior) && !Equals(f["valueType"], prior["valueType"])))
            throw new Rejected(422, "Saved keys and types must be retained");
        foreach (var field in changes)
        {
            var key = (string)field["fieldKey"]!;
            if (old.ContainsKey(key)) await Save(FieldsTable, field, "record_type=@p0 AND field_key=@p1", kind.Name, key);
            else await Save(FieldsTable, new(field) { ["recordType"] = kind.Name });
        }
    }

    internal async Task<List<Data>> Types(RecordKind kind, bool integration = false, bool options = false, string? code = null)
    {
        try
        {
            return await Rows("SELECT code,label_zh,label_en,sort_order" + (integration ? "" : options ? ",enabled" : ",enabled,remark") +
                " FROM " + TypesTable + " WHERE record_type=@p0" + (integration ? " AND enabled=1" : "") +
                (code == null ? " ORDER BY sort_order,code" : " AND code=@p1 FOR UPDATE"), code == null ? [kind.Name] : [kind.Name, code]);
        }
        catch (MySqlException ex) when (ex.Number == 1146)
        {
            if (options) return [];
            throw Rejected.Type(503, "not_ready");
        }
    }

    internal async Task<Data?> Type(RecordKind kind, string code)
    {
        var row = (await Types(kind, code: code)).SingleOrDefault();
        return row?["code"] as string == code ? row : null;
    }

    internal async Task<Data> SaveType(RecordKind kind, Data input, string? existing)
    {
        var code = existing ?? (string)input["code"]!;
        if (existing == null)
        {
            if (kind.Normalize(code.ToLowerInvariant()) != code.ToLowerInvariant()) throw Rejected.Type(409, "duplicate");
            try { await Save(TypesTable, new(input) { ["recordType"] = kind.Name }); }
            catch (MySqlException ex) when (ex.Number == 1062) { throw Rejected.Type(409, "duplicate"); }
            catch (MySqlException ex) when (ex.Number == 1146) { throw Rejected.Type(503, "not_ready"); }
        }
        else
        {
            if (await Type(kind, code) == null) throw Rejected.Type(404, "missing");
            input.TryAdd("remark", null);
            await Save(TypesTable, input, "record_type=@p0 AND code=@p1", kind.Name, code);
        }
        return (await Type(kind, code))!;
    }
}

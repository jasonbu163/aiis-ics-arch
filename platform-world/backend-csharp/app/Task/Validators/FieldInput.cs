// 按 Python 请求结构的声明顺序报告首错，保留省略、显式 null 与原始大小写。
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Errors;
using static System.Text.Json.JsonValueKind;
namespace AIIS.Backend.app.TaskFields;

internal static class FieldInput
{
    internal const string NamePattern = @"\A[a-z][A-Za-z0-9_]{0,63}\z";
    internal static TaskFailure Invalid(string? field, string reason) => new(422, "task.invalid_request", field, reason);

    // IQueryCollection 合并不同大小写的键。按原始查询顺序只取最后一个精确匹配的 module。
    internal static string Module(string? query)
    {
        string? value = null;
        foreach (var pair in new Microsoft.AspNetCore.WebUtilities.QueryStringEnumerable(query))
            if (pair.DecodeName().Span.SequenceEqual("module")) value = pair.DecodeValue().ToString();
        return value is "plan" or "performance" ? value :
            throw Invalid("module", value == null ? "missing" : "literal_error");
    }

    private static string Text(JsonElement value, string path) =>
        value.ValueKind == JsonValueKind.String ? value.GetString()! : throw Invalid(path, "string_type");

    private static JsonElement Required(JsonElement obj, string key, string prefix = "") =>
        obj.TryGetProperty(key, out var value) ? value : throw Invalid(prefix + key, "missing");

    private static string Choice(JsonElement value, string path, params string[] options) =>
        value.ValueKind == JsonValueKind.String && options.Contains(value.GetString()) ? value.GetString()! : throw Invalid(path, "literal_error");

    // Python 从结构错误路径去掉请求位置标记，保留其他键的原始拼写。
    private static string Location(string prefix, string key) =>
        key is "body" or "query" or "path" ? prefix.TrimEnd('.') : prefix + key;

    private static void Extras(JsonElement obj, string prefix, params string[] allowed)
    {
        foreach (var item in obj.EnumerateObject())
            if (!allowed.Contains(item.Name)) throw Invalid(Location(prefix, item.Name), "extra_forbidden");
    }

    private static readonly string[] ChangeKeys = ["scope","slotNo","name","type","labels","unit","isNullable",
        "enabled","syncEnabled","performanceOwner","planEditable","performanceEditable","planVisible",
        "performanceVisible","planOrder","performanceOrder"];

    private static void ValidateChange(JsonElement item, string prefix)
    {
        foreach (var key in ChangeKeys.Skip(2))
        {
            if (!item.TryGetProperty(key, out var value) || value.ValueKind == Null) continue;
            var path = prefix + key;
            switch (key)
            {
                case "name": case "unit": Text(value, path); break;
                case "type": Choice(value, path, "string", "number", "boolean"); break;
                case "labels":
                    if (value.ValueKind != JsonValueKind.Object) throw Invalid(path, "dict_type");
                    foreach (var label in value.EnumerateObject()) Text(label.Value, Location(path + ".", label.Name));
                    break;
                case "performanceOwner": Choice(value, path, "order_snapshot", "automated", "manual", "snapshot_auto"); break;
                case "planOrder": case "performanceOrder":
                    if (value.ValueKind != Number || value.GetRawText().IndexOfAny(['.', 'e', 'E']) >= 0)
                        throw Invalid(path, "int_type");
                    break;
                default: if (value.ValueKind is not (True or False)) throw Invalid(path, "bool_type"); break;
            }
        }
        Extras(item, prefix, ChangeKeys);
    }

    private static FieldIdentity Item(JsonElement item, string prefix, FieldAction action)
    {
        if (item.ValueKind != JsonValueKind.Object) throw Invalid(prefix.TrimEnd('.'), "model_attributes_type");
        var scope = Required(item, "scope", prefix);
        string[] scopes = action switch
        {
            FieldAction.SharedBatch => ["shared_sync"],
            FieldAction.LocalBatch => ["plan_local", "performance_local"],
            _ => ["shared_sync", "plan_local", "performance_local"]
        };
        var name = Choice(scope, prefix + "scope", scopes);
        var slot = Required(item, "slotNo", prefix);
        if (slot.ValueKind != Number || slot.GetRawText().IndexOfAny(['.', 'e', 'E']) >= 0)
            throw Invalid(prefix + "slotNo", "int_type");
        if (!slot.TryGetInt32(out int n)) n = slot.GetRawText()[0] == '-' ? -1 : 101;
        if (n is < 1 or > 100) throw Invalid(prefix + "slotNo", n < 1 ? "greater_than_equal" : "less_than_equal");
        if (action == FieldAction.Save)
        {
            ValidateChange(item, prefix);
            return new(name, n, "");
        }
        var field = Text(Required(item, "name", prefix), prefix + "name");
        if (!Regex.IsMatch(field, NamePattern)) throw Invalid(prefix + "name", "string_pattern_mismatch");
        if (action != FieldAction.Delete) Extras(item, prefix, "scope", "slotNo", "name");
        return new(name, n, field);
    }

    internal static FieldRequest Parse(JsonElement body, FieldAction action)
    {
        if (body.ValueKind is Null or Undefined) throw Invalid(null, "missing");
        if (body.ValueKind != JsonValueKind.Object) throw Invalid(null, "model_attributes_type");
        string module = action switch
        {
            FieldAction.Save => Choice(Required(body, "module"), "module", "plan", "performance", "shared"),
            FieldAction.LocalBatch => Choice(Required(body, "module"), "module", "plan", "performance"),
            _ => "shared"
        };
        var single = action == FieldAction.Delete ? Item(body, "", action) : null;
        var revision = Text(Required(body, "configRevision"), "configRevision");
        if (!Regex.IsMatch(revision, @"\A[1-9][0-9]{0,19}\z")) throw Invalid("configRevision", "string_pattern_mismatch");
        if (single != null)
        {
            Extras(body, "", "scope", "slotNo", "name", "configRevision");
            return new(action, module, revision, [], [single]);
        }
        var save = action == FieldAction.Save;
        var key = save ? "changes" : "fields";
        var list = Required(body, key);
        if (list.ValueKind != JsonValueKind.Array) throw Invalid(key, "list_type");
        if (!save && list.GetArrayLength() == 0) throw Invalid(key, "too_short");
        if (list.GetArrayLength() > (save ? 200 : 100)) throw Invalid(key, "too_long");
        var items = list.EnumerateArray().ToArray();
        var identities = items.Select((item, i) => Item(item, $"{key}.{i}.", action)).ToArray();
        if (action == FieldAction.SharedBatch) Extras(body, "", "fields", "configRevision");
        else Extras(body, "", "module", key, "configRevision");
        return save ? new(action, module, revision, items, []) : new(action, module, revision, [], identities);
    }
}

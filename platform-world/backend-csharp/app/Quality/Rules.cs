// 质量字段、任务号和结果项目按本地配置校验，保留业务自定义键。
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Serialization;
namespace AIIS.Backend.app.Quality;

internal static class Rules
{
    internal static TaskFailure Invalid(string? field, string reason) => new(422, "quality.invalid_request", field, reason);
    internal static string TaskNo(string? raw, string reason = "value_error")
    {
        var key = raw?.Trim();
        if (key == null || !Regex.IsMatch(key, @"\A[A-Za-z0-9._-]{1,50}\z")) throw Invalid("taskNo", reason);
        return key.ToUpperInvariant();
    }
    internal static void Only(JsonObject obj, string prefix, params string[] keys)
    {
        foreach (var item in obj)
            if (!keys.Contains(item.Key)) throw Invalid(prefix + item.Key, "extra_forbidden");
    }
    private static string Text(JsonObject obj, string key, string prefix, int max, bool optional = false)
    {
        if (!obj.ContainsKey(key)) throw Invalid(prefix + key, "missing");
        if (obj[key]?.GetValueKind() != JsonValueKind.String) throw Invalid(prefix + key, "string_type");
        var value = obj[key]!.GetValue<string>();
        if (value.Length == 0 && !optional) throw Invalid(prefix + key, "string_too_short");
        if (value.EnumerateRunes().Count() > max) throw Invalid(prefix + key, "string_too_long");
        return value;
    }
    internal static JsonArray Normalize(JsonArray previous, JsonArray definitions)
    {
        if (definitions.Count > 100) throw Invalid("definitions", "too_long");
        var map = new Dictionary<string, JsonObject>();
        for (int i = 0; i < definitions.Count; i++)
        {
            var p = $"definitions.{i}.";
            var item = definitions[i] as JsonObject ?? throw Invalid(p[..^1], "model_attributes_type");
            var key = Text(item, "name", p, 64);
            if (!Regex.IsMatch(key, @"\A[a-z][A-Za-z0-9_]*\z")) throw Invalid(p + "name", "string_pattern_mismatch");
            var labels = item["labels"] as JsonObject ?? throw Invalid(p + "labels", item.ContainsKey("labels") ? "model_attributes_type" : "missing");
            foreach (var lang in new[] { "zh-CN", "en-US" })
                if (string.IsNullOrWhiteSpace(Text(labels, lang, p + "labels.", 128))) throw Invalid(p + "labels", "value_error");
            Only(labels, p + "labels.", "zh-CN", "en-US");
            if (!item.ContainsKey("type")) throw Invalid(p + "type", "missing");
            if (item["type"]?.ToString() is not ("number" or "boolean" or "link" or "string")) throw Invalid(p + "type", "literal_error");
            foreach (var k in new[] { "unit", "linkText" })
            {
                var value = item[k] == null ? "" : Text(item, k, p, k == "unit" ? 64 : 128, true).Trim();
                item[k] = value == "" ? null : value;
            }
            foreach (var k in new[] { "enabled", "visible", "editable", "isNullable" })
            {
                if (!item.ContainsKey(k)) item[k] = k != "editable";
                if (item[k]?.GetValueKind() is not (JsonValueKind.True or JsonValueKind.False)) throw Invalid(p + k, "bool_type");
            }
            if (!item.ContainsKey("order")) item["order"] = 0;
            if (item["order"] is not JsonValue val || !val.TryGetValue<int>(out var order)) throw Invalid(p + "order", "int_type");
            if (order < 0 || order > 65535) throw Invalid(p + "order", order < 0 ? "greater_than_equal" : "less_than_equal");
            Only(item, p, "name", "labels", "type", "unit", "enabled", "visible", "editable", "isNullable", "order", "linkText");
            if (item["type"]!.ToString() != "link" && item["linkText"] != null) throw Invalid(p[..^1], "value_error");
            if (!map.TryAdd(key, item)) throw Invalid("definitions", "duplicate_field_name");
        }
        foreach (var old in previous)
        {
            if (!map.TryGetValue(old!["name"]!.ToString(), out var next)) throw Invalid("definitions", "defined_fields_cannot_be_removed");
            if (!JsonNode.DeepEquals(old["type"], next["type"]) || !JsonNode.DeepEquals(old["unit"], next["unit"]))
                throw Invalid("definitions", "field_type_and_unit_are_immutable");
        }
        return new JsonArray(map.OrderBy(x => x.Value["order"]!.GetValue<int>()).ThenBy(x => x.Key, StringComparer.Ordinal)
            .Select(x => x.Value.DeepClone()).ToArray());
    }

    internal static void Validate(JsonObject patch, JsonArray definitions, bool human)
    {
        if (patch.Count > 100) throw Invalid("items", "too_long");
        var fields = definitions.ToDictionary(x => x!["name"]!.ToString());
        foreach (var (key, value) in patch)
        {
            var path = "items." + key;
            if (!Regex.IsMatch(key, @"\A[a-z][A-Za-z0-9_]{0,63}\z")) throw Invalid(path + ".[key]", "string_pattern_mismatch");
            if (!fields.TryGetValue(key, out var field) || !field!["enabled"]!.GetValue<bool>()) throw Invalid(path, "unknown_or_disabled_field");
            if (human && !field["editable"]!.GetValue<bool>()) throw new TaskFailure(403, "quality.forbidden", path, "field_not_editable");
            if (value == null)
            {
                if (!field["isNullable"]!.GetValue<bool>()) throw Invalid(path, "field_not_nullable");
                continue;
            }
            switch (field["type"]!.ToString())
            {
                case "number":
                    if (value.GetValueKind() != JsonValueKind.Number) throw Invalid(path, "expected_number");
                    if (!ExactDecimal.TryParse(value.ToJsonString(), 14, 4, out _)) throw Invalid(path, "number_out_of_range");
                    break;
                case "boolean":
                    if (value.GetValueKind() is not (JsonValueKind.True or JsonValueKind.False)) throw Invalid(path, "expected_boolean");
                    break;
                case "link":
                    var raw = value.ToString();
                    if (raw.EnumerateRunes().Count() > 2048 || raw.Any(c => char.IsWhiteSpace(c) || char.IsControl(c) || c == '\\')
                      || !Uri.TryCreate(raw, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https") ||
                      uri.UserInfo != "" || uri.Port == 0 || raw.Split('/')[2].IndexOfAny(['%', '@']) >= 0)
                        throw Invalid(path, "invalid_url");
                    break;
                default:
                    if (value.GetValueKind() != JsonValueKind.String || value.ToString().EnumerateRunes().Count() > 255)
                        throw Invalid(path, "expected_string_up_to_255");
                    break;
            }
        }
    }
}

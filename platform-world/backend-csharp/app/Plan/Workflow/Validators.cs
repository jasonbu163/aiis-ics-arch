// FastAPI 结构校验先于角色权限，字段与目标等领域规则在权限通过后执行。
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Time;
namespace AIIS.Backend.app.Plan.Workflow;

internal static class Validators
{
    internal static TaskFailure Invalid(string? field, string reason) => new(422, "task.invalid_request", field, reason);

    internal static string Number(string value)
    {
        var trimmed = value.Trim();
        if (!Regex.IsMatch(trimmed, @"\A[A-Za-z0-9._-]{1,50}\z")) throw Invalid("taskNo", "invalid_identifier");
        return trimmed.ToUpperInvariant();
    }

    internal static string? Identifier(string? value, string key)
    {
        if (value != null && !Regex.IsMatch(value, @"\A[A-Za-z0-9._-]{1,64}\z")) throw Invalid(key, "invalid_identifier");
        return value;
    }

    private static string Status(string? value) => value is "new" or "running" or "completed" or "error"
        ? value : throw Invalid("productionStatus", "literal_error");

    internal static PlanInput Body(JsonElement body)
    {
        if (body.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined) throw Invalid(null, "missing");
        if (body.ValueKind != JsonValueKind.Object) throw Invalid(null, "model_attributes_type");
        string? Text(string key)
        {
            if (!body.TryGetProperty(key, out var value))
                return key == "taskNo" ? throw Invalid(key, "missing") : null;
            if (key != "taskNo" && value.ValueKind == JsonValueKind.Null) return null;
            if (value.ValueKind != JsonValueKind.String) throw Invalid(key, "string_type");
            try { return value.GetString(); }
            catch (InvalidOperationException) { throw Invalid(key, "string_unicode"); }
        }

        var number = Text("taskNo")!;
        var target = Text("targetKey");
        var producer = Text("producerId");
        if (body.TryGetProperty("fieldConfigVersion", out var version) && version.ValueKind != JsonValueKind.Null)
            StrictPositive(version, "fieldConfigVersion");
        if (body.TryGetProperty("items", out var items) && items.ValueKind is not (JsonValueKind.Object or JsonValueKind.Null))
            throw Invalid("items", "dict_type");
        var remark = Text("remark");
        if (remark?.EnumerateRunes().Count() > 500) throw Invalid("remark", "string_too_long");
        var status = body.TryGetProperty("productionStatus", out var s)
            ? Status(s.ValueKind == JsonValueKind.String ? s.GetString() : null) : null;
        int? priority = null;
        if (body.TryGetProperty("priority", out var p))
        {
            StrictPositive(p, "priority");
            if (!p.TryGetInt32(out var n) || n > 10) throw Invalid("priority", "less_than_equal");
            priority = n;
        }
        if (body.TryGetProperty("backfillExisting", out var flag) && flag.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
            throw Invalid("backfillExisting", "bool_type");
        foreach (var property in body.EnumerateObject())
            if (property.Name is not ("taskNo" or "targetKey" or "producerId" or "items" or "fieldConfigVersion" or
                "remark" or "productionStatus" or "priority" or "backfillExisting"))
                throw Invalid(property.Name is "" or "query" or "path" or "body" ? null : property.Name, "extra_forbidden");
        return new(number, target, producer, items, body.TryGetProperty("remark", out _), remark,
            status, priority, flag.ValueKind == JsonValueKind.True);
    }

    internal static void StrictPositive(JsonElement value, string key)
    {
        if (value.ValueKind != JsonValueKind.Number || value.GetRawText().IndexOfAny(['.', 'e', 'E']) >= 0)
            throw Invalid(key, "int_type");
        if (value.GetRawText()[0] is '-' or '0') throw Invalid(key, "greater_than_equal");
    }

    internal static string Integer(string value, string key)
    {
        var raw = value.Trim();
        if (!Regex.IsMatch(raw, @"\A[+-]?[0-9](?:_?[0-9])*(?:\.0+)?\z")) throw Invalid(key, "int_parsing");
        return raw.Split('.')[0].Replace("_", "");
    }

    internal static DateTime? Time(string? value, string key)
    {
        if (value == null) return null;
        var match = Regex.Match(value, @"\A([0-9]{4}-[0-9]{2}-[0-9]{2})[Tt ]([0-9]{2}:[0-9]{2}(?::[0-9]{2}(?:[.,][0-9]{1,6})?)?)([Zz]|[+-][0-9]{2}:?[0-9]{2})\z");
        if (!match.Success) throw Invalid(key, "value_error");
        var date = match.Groups[1].Value + " " + match.Groups[2].Value.Replace(',', '.');
        var zone = match.Groups[3].Value.Replace(":", "");
        var offset = TimeSpan.Zero;
        if (zone.Length > 1)
        {
            if (!TimeSpan.TryParseExact(zone[1..], "hhmm", CultureInfo.InvariantCulture, out offset))
                throw Invalid(key, "datetime_from_date_parsing");
            if (zone[0] == '-') offset = -offset;
        }
        if (!DateTime.TryParseExact(date, ["yyyy-MM-dd HH:mm", "yyyy-MM-dd HH:mm:ss", "yyyy-MM-dd HH:mm:ss.FFFFFF"],
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var stamp)) throw Invalid(key, "datetime_from_date_parsing");
        try
        {
            var result = stamp.Add(ShanghaiOffset - offset);
            return result.Year < 1000 ? throw Invalid(key, "time_out_of_range") : result;
        }
        catch (ArgumentOutOfRangeException) { throw Invalid(key, "invalid_time"); }
    }

    // 与 Python 固定业务时差一致，即使筛选历史日期也不引入夏令时。
    internal static readonly TimeSpan ShanghaiOffset = TimeZoneInfo.FindSystemTimeZoneById(BusinessTime.Zone).BaseUtcOffset;

    // 查询键大小写敏感，同名重复参数取最后一项。
    internal static Dictionary<string, string> Parameters(HttpRequest request)
    {
        var result = new Dictionary<string, string>();
        foreach (var pair in new Microsoft.AspNetCore.WebUtilities.QueryStringEnumerable(request.QueryString.Value))
            result[pair.DecodeName().ToString()] = pair.DecodeValue().ToString();
        return result;
    }

    internal static PlanQuery Query(HttpRequest request, bool human)
    {
        var values = Parameters(request);
        string? Read(string key) => values.GetValueOrDefault(key);
        decimal Positive(string key, decimal fallback)
        {
            if (Read(key) is not { } raw) return fallback;
            var integer = Integer(raw, key);
            if (integer.Length > 4300) throw Invalid(key, "int_parsing_size");
            if (!decimal.TryParse(integer, NumberStyles.Integer, CultureInfo.InvariantCulture, out var n))
                n = integer.StartsWith('-') ? -1 : decimal.MaxValue;
            return n >= 1 ? n : throw Invalid(key, "greater_than_equal");
        }
        var page = Positive("page", 1);
        var size = Positive("pageSize", 20);
        if (size > 100) throw Invalid("pageSize", "less_than_equal");
        var status = Read("productionStatus") is { } s ? Status(s) : null;
        var start = Time(Read("createdFrom"), "createdFrom");
        var end = Time(Read("createdTo"), "createdTo");
        var sort = Read("sortOrder") ?? "desc";
        if (sort is not ("asc" or "desc")) throw Invalid("sortOrder", "literal_error");
        var inclusive = human && Read("endInclusive")?.ToLowerInvariant() switch
        {
            null or "0" or "false" or "off" or "no" or "n" or "f" => false,
            "1" or "true" or "on" or "yes" or "y" or "t" => true,
            _ => throw Invalid("endInclusive", "bool_parsing")
        };
        return new(page, (int)size, Read("taskNo"), Read("targetKey"), status, start, end, sort == "asc", inclusive);
    }
}

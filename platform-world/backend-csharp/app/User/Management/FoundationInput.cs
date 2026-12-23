// 固定列白名单，camelCase 优先，保留显式 null 与未传的区别。
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Time;
namespace AIIS.Backend.app.User.Management;

internal sealed class FoundationInput(JsonElement body)
{
    private readonly List<object> errors = [];
    private readonly Dictionary<string, object?> values = [];
    internal FoundationInput Field(string key, bool required = false, bool nullable = false, int min = 0, int max = int.MaxValue)
    {
        if (body.ValueKind != JsonValueKind.Object) return this;
        var alias = JsonNamingPolicy.CamelCase.ConvertName(Regex.Replace(key, "_([a-z])", m => m.Groups[1].Value.ToUpperInvariant()));
        var name = body.TryGetProperty(alias, out var field) ? alias : key;
        void Error(string type, string msg, object? ctx = null)
        {
            var detail = new Dictionary<string, object?>
            {
                ["type"] = type,
                ["msg"] = msg,
                ["loc"] = new[] { "body", name },
                ["input"] = key == "password" || field.ValueKind == JsonValueKind.Undefined ? null : field
            };
            if (ctx != null) detail["ctx"] = ctx;
            errors.Add(detail);
        }
        if (name == key && !body.TryGetProperty(key, out field))
        {
            name = alias;
            if (required) Error("missing", "Field required");
        }
        else if (nullable && field.ValueKind == JsonValueKind.Null) values[key] = null;
        else if (key is "sort" or "dict_id")
        {
            if (long.TryParse(field.ToString(), out var i)) values[key] = i;
            else Error("int_parsing", "Input should be a valid integer, unable to parse string as an integer");
        }
        else if (key == "is_active")
        {
            bool? active = field.ToString().ToLowerInvariant() switch
            {
                "true" or "1" or "yes" or "y" or "on" or "t" => true,
                "false" or "0" or "no" or "n" or "off" or "f" => false,
                _ => null
            };
            if (active.HasValue) values[key] = active;
            else Error("bool_parsing", "Input should be a valid boolean, unable to interpret input");
        }
        else if (key is "start_date" or "end_date")
        {
            if (LocalTime(field.ToString()) is DateTime time) values[key] = time;
            else Error("datetime_from_date_parsing", "Input should be a valid datetime or date, input is too short", new { error = "input is too short" });
        }
        else if (field.ValueKind != JsonValueKind.String) Error("string_type", "Input should be a valid string");
        else
        {
            var value = field.GetString()!;
            var length = value.EnumerateRunes().Count();
            if (length < min) Error("string_too_short", $"String should have at least {min} character{(min == 1 ? "" : "s")}", new { min_length = min });
            else if (length > max) Error("string_too_long", $"String should have at most {max} characters", new { max_length = max });
            else values[key] = value;
        }
        return this;
    }

    internal static DateTime? LocalTime(string raw)
    {
        if (decimal.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out var epoch))
        {
            if (epoch > 20000000000m || epoch < -20000000000m) epoch /= 1000;
            if (epoch is < -62135596800m or >= 253402272000m) return null;
            return BusinessTime.Shanghai(DateTime.UnixEpoch.AddTicks((long)(epoch * TimeSpan.TicksPerSecond)));
        }
        if (!Regex.IsMatch(raw, @"^\d{4}-\d\d-\d\d(?:[Tt ]\d\d:\d\d(?::\d\d(?:[.,]\d+)?)?(?:[Zz]|[+-]\d\d:?\d\d)?)?$")) return null;
        if (!DateTime.TryParse(raw.Replace(',', '.'), CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var value)) return null;
        return value.Kind == DateTimeKind.Unspecified ? value : BusinessTime.Shanghai(value.ToUniversalTime());
    }

    internal Dictionary<string, object?> Read()
    {
        if (body.ValueKind != JsonValueKind.Object)
        {
            bool missing = body.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null;
            errors.Add(new
            {
                type = missing ? "missing" : "model_attributes_type",
                loc = new[] { "body" },
                msg = missing ? "Field required" : "Input should be a valid dictionary or object to extract fields from",
                input = (object?)null
            });
        }
        if (errors.Count != 0) throw new FoundationFailure(422, new { detail = errors });
        return values;
    }
}

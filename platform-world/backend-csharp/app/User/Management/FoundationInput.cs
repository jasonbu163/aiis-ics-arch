// 固定列白名单，camelCase 优先，保留显式 null 与未传的区别。
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Time;
using AIIS.Backend.Common.Errors;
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
                ["input"] = key is "password" or "payload_hash" || field.ValueKind == JsonValueKind.Undefined ? null : field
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
        else if (key is "operator_user_id" or "subject_user_id" or "duration_hours")
        {
            var raw = field.ValueKind switch
            {
                JsonValueKind.True => "1",
                JsonValueKind.False => "0",
                _ => field.ToString()
            };
            if (field.ValueKind is JsonValueKind.Null or JsonValueKind.Object or JsonValueKind.Array)
                Error("int_type", "Input should be a valid integer");
            else if (field.ValueKind == JsonValueKind.Number && field.TryGetDecimal(out var number) && number != decimal.Truncate(number))
                Error("int_from_float", "Input should be a valid integer, got a number with a fractional part");
            else if (!ApiInput.Integer(raw, out var i))
                Error("int_parsing", "Input should be a valid integer, unable to parse string as an integer");
            else if (i < 1) Error("greater_than_equal", "Input should be greater than or equal to 1", new { ge = 1 });
            else if (key == "duration_hours" && i > 12)
                Error("less_than_equal", "Input should be less than or equal to 12", new { le = 12 });
            else values[key] = i;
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
            if (field.ValueKind is not (JsonValueKind.String or JsonValueKind.Number))
                Error("datetime_type", "Input should be a valid datetime");
            else if (LocalTime(field.ToString()) is DateTime time) values[key] = time;
            else
            {
                var reason = DateError(field.ToString());
                if (reason == "year 0 is out of range")
                    Error("datetime_parsing", $"Input should be a valid datetime, {reason}", new { error = reason });
                else Error("datetime_from_date_parsing", $"Input should be a valid datetime or date, {reason}", new { error = reason });
            }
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

    private static string DateError(string raw)
    {
        if (raw.Length < 4) return "input is too short";
        if (!int.TryParse(raw.AsSpan(0, 4), NumberStyles.None, CultureInfo.InvariantCulture, out int year)) return "invalid character in year";
        if (raw.Length < 5) return "input is too short";
        if (raw[4] != '-') return "invalid date separator, expected `-`";
        if (raw.Length < 7) return "input is too short";
        if (!int.TryParse(raw.AsSpan(5, 2), NumberStyles.None, CultureInfo.InvariantCulture, out int month)) return "invalid character in month";
        if (month is < 1 or > 12) return "month value is outside expected range of 1-12";
        if (raw.Length < 8) return "input is too short";
        if (raw[7] != '-') return "invalid date separator, expected `-`";
        if (raw.Length < 10) return "input is too short";
        if (!int.TryParse(raw.AsSpan(8, 2), NumberStyles.None, CultureInfo.InvariantCulture, out int day)) return "invalid character in day";
        if (year == 0) return "year 0 is out of range";
        if (day < 1 || day > DateTime.DaysInMonth(year, month)) return "day value is outside expected range";
        return "unexpected extra characters at the end of the input";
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
        // Pydantic 支持绝对值小于 24 小时的偏移，DateTimeOffset 的上限是 14 小时。
        var zone = Regex.Match(raw, @"(?:[Zz]|([+-])([0-9]{2}):?([0-9]{2}))\z");
        var wall = zone.Success ? raw[..zone.Index] : raw;
        if (!DateTime.TryParse(wall.Replace(',', '.'), CultureInfo.InvariantCulture, DateTimeStyles.None, out var value)) return null;
        if (!zone.Success) return value;
        int offset = 0;
        if (zone.Groups[1].Success)
        {
            int hours = int.Parse(zone.Groups[2].Value, CultureInfo.InvariantCulture);
            int minutes = int.Parse(zone.Groups[3].Value, CultureInfo.InvariantCulture);
            if (hours > 23 || minutes > 59) return null;
            offset = (hours * 60 + minutes) * (zone.Groups[1].Value == "-" ? -1 : 1);
        }
        var ticks = value.Ticks - offset * TimeSpan.TicksPerMinute;
        if (ticks < 0 || ticks > DateTime.MaxValue.Ticks) return null;
        return BusinessTime.Shanghai(new DateTime(ticks, DateTimeKind.Utc));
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

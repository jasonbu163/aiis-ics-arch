// 对齐 FastAPI 的位置、错误类型与结构错误列表；只保留原请求体中的用户字段。
using AIIS.Backend.Common.Errors;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
namespace AIIS.Backend.app.Scheduling;

internal sealed class RequestIssues(List<object> issues) : Exception
{
    internal List<object> Detail => issues;
}

internal sealed partial class RequestFields(JsonElement data, List<object> issues, params object[] location)
{
    private const string Code = "^[A-Za-z][A-Za-z0-9_.-]{0,49}$";
    private const string Key = "^[A-Za-z][A-Za-z0-9_]{0,63}$";
    private readonly HashSet<string> used = [];
    private readonly Dictionary<string, string> actual = [];

    private void Error(string key, string type, string msg, object? input, object? ctx = null, params object[] tail)
    {
        var loc = new List<object>(location);
        if (key != "") loc.Add(actual.GetValueOrDefault(key, key));
        loc.AddRange(tail);
        issues.Add(ctx == null ? new { type, loc, msg, input } : new { type, loc, msg, input, ctx });
    }

    private JsonElement Get(string key, bool required = false)
    {
        if (data.ValueKind != JsonValueKind.Object) return default;
        var name = key;
        if (!data.TryGetProperty(name, out var value))
        {
            name = JsonNamingPolicy.SnakeCaseLower.ConvertName(key);
            if (!data.TryGetProperty(name, out value))
            {
                if (required) Error(key, "missing", "Field required", data);
                return default;
            }
        }
        used.Add(name);
        actual[key] = name;
        return value;
    }

    private void Complete()
    {
        if (data.ValueKind != JsonValueKind.Object)
        {
            if (data.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
                Error("", "missing", "Field required", null);
            else Error("", "model_attributes_type", "Input should be a valid dictionary or object to extract fields from", data);
            return;
        }
        foreach (var prop in data.EnumerateObject())
            if (!used.Contains(prop.Name)) Error(prop.Name, "extra_forbidden", "Extra inputs are not permitted", prop.Value);
    }

    private string? Text(string key, int max, bool required = false, bool trim = false, string? pattern = null)
    {
        var value = Get(key, required);
        if (value.ValueKind == JsonValueKind.Undefined || !required && value.ValueKind == JsonValueKind.Null) return null;
        if (value.ValueKind != JsonValueKind.String)
        {
            Error(key, "string_type", "Input should be a valid string", value);
            return null;
        }
        var text = trim ? value.GetString()!.Trim() : value.GetString()!;
        if (pattern != null)
        {
            if (!Regex.IsMatch(text, pattern.TrimEnd('$') + @"\z"))
                Error(key, "string_pattern_mismatch", $"String should match pattern '{pattern}'", value, new { pattern });
        }
        else if (trim && text.Length == 0) Error(key, "string_too_short", "String should have at least 1 character", value, new { min_length = 1 });
        else if (text.EnumerateRunes().Count() > max)
            Error(key, "string_too_long", $"String should have at most {max} characters", value, new { max_length = max });
        return text;
    }

    private string Choice(string key, string a, string b, string? fallback = null)
    {
        var v = Get(key, fallback == null);
        if (v.ValueKind == JsonValueKind.Undefined) return fallback ?? "";
        if (v.ValueKind == JsonValueKind.String && (v.GetString() == a || v.GetString() == b)) return v.GetString()!;
        var expected = $"'{a}' or '{b}'";
        Error(key, "literal_error", "Input should be " + expected, v, new { expected });
        return "";
    }

    private bool Flag(string key, bool? fallback = null)
    {
        var v = Get(key, fallback == null);
        if (v.ValueKind == JsonValueKind.Undefined) return fallback ?? false;
        switch (v.ToString().ToLowerInvariant())
        {
            case "on": case "t": case "true": case "1": case "yes": case "y": return true;
            case "off": case "f": case "false": case "0": case "no": case "n": return false;
        }
        if (v.ValueKind == JsonValueKind.Number && v.GetDouble() is 0 or 1) return v.GetDouble() == 1;
        if (v.ValueKind is JsonValueKind.Number or JsonValueKind.String)
            Error(key, "bool_parsing", "Input should be a valid boolean, unable to interpret input", v);
        else Error(key, "bool_type", "Input should be a valid boolean", v);
        return false;
    }

    private int? Integer(string key, int? fallback = 0, int min = 0, int max = int.MaxValue, bool required = false, bool positive = false)
    {
        var v = Get(key, required);
        if (v.ValueKind == JsonValueKind.Undefined || v.ValueKind == JsonValueKind.Null && fallback == null) return fallback;
        decimal number;
        if (v.ValueKind is JsonValueKind.True or JsonValueKind.False) number = v.GetBoolean() ? 1 : 0;
        else if (v.ValueKind is not (JsonValueKind.String or JsonValueKind.Number))
        {
            Error(key, "int_type", "Input should be a valid integer", v);
            return fallback;
        }
        else if (v.ValueKind == JsonValueKind.String && ApiInput.Integer(v.GetString(), out var parsed)) number = parsed;
        else if (v.ValueKind == JsonValueKind.String || !decimal.TryParse(v.ToString(), NumberStyles.Float, CultureInfo.InvariantCulture, out number))
        {
            Error(key, "int_parsing", "Input should be a valid integer, unable to parse string as an integer", v);
            return fallback;
        }
        if (number != decimal.Truncate(number)) Error(key, "int_from_float", "Input should be a valid integer, got a number with a fractional part", v);
        else if (positive && number <= 0) Error(key, "greater_than", "Input should be greater than 0", v, new { gt = 0 });
        else if (number < min) Error(key, "greater_than_equal", $"Input should be greater than or equal to {min}", v, new { ge = min });
        else if (number > max) Error(key, "less_than_equal", $"Input should be less than or equal to {max}", v, new { le = max });
        else return (int)number;
        return fallback;
    }

    private DateOnly? Date(string key, bool required = true)
    {
        var v = Get(key, required);
        if (v.ValueKind == JsonValueKind.Undefined || !required && v.ValueKind == JsonValueKind.Null) return null;
        if (DateOnly.TryParseExact(v.ToString(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)) return day;
        if (DateTime.TryParseExact(v.ToString(), "yyyy-MM-dd'T'HH:mm:ss", CultureInfo.InvariantCulture, DateTimeStyles.None, out var stamp))
        {
            if (stamp.TimeOfDay == TimeSpan.Zero) return DateOnly.FromDateTime(stamp);
            Error(key, "date_from_datetime_inexact", "Datetimes provided to dates should have zero time - e.g. be exact dates", v);
        }
        else if (v.ValueKind == JsonValueKind.String)
        {
            var error = v.ToString().Length < 10 ? "input is too short" : "day value is outside expected range";
            Error(key, "date_from_datetime_parsing", "Input should be a valid date or datetime, " + error, v, new { error });
        }
        else Error(key, "date_type", "Input should be a valid date", v);
        return null;
    }

    private void Invalid(string key, JsonElement v, string text) =>
        Error(key, "value_error", "Value error, " + text, v, new { error = new { } });

    private TimeOnly Clock(string key)
    {
        var v = Get(key, true);
        if (v.ValueKind == JsonValueKind.Undefined) return default;
        var raw = v.ToString();
        if (TimeOnly.TryParseExact(raw, ["HH:mm", "HH:mm:ss", "HH:mm:ss.FFFFFFF"], CultureInfo.InvariantCulture, DateTimeStyles.None, out var value)
            && value.Ticks % TimeSpan.TicksPerSecond == 0) return value;
        if (raw.IndexOfAny(['Z', '+', '-', '.']) >= 0 || v.ValueKind == JsonValueKind.Number)
            Invalid(key, v, "Expected a Shanghai local clock with at most second precision");
        else if (v.ValueKind == JsonValueKind.String)
        {
            var error = raw.Length < 5 ? "input is too short" : "hour value is outside expected range of 0-23";
            Error(key, "time_parsing", "Input should be in a valid time format, " + error, v, new { error });
        }
        else Error(key, "time_type", "Input should be a valid time", v);
        return default;
    }

    private int Offset()
    {
        var v = Get("endDayOffset");
        if (v.ValueKind == JsonValueKind.Undefined) return 0;
        if (v.ValueKind == JsonValueKind.Number && v.GetDouble() is 0 or 1) return (int)v.GetDouble();
        if (v.ValueKind is JsonValueKind.True or JsonValueKind.False) return v.GetBoolean() ? 1 : 0;
        Error("endDayOffset", "literal_error", "Input should be 0 or 1", v, new { expected = "0 or 1" });
        return 0;
    }
}

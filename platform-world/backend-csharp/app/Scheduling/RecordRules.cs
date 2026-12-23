// 只归一化来源提供的请求语义，不将当前配置或数据库分配的主键纳入重放判定。
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
namespace AIIS.Backend.app.Scheduling;

internal static class RecordRules
{
    private static string Quote(string? text)
    {
        if (text == null) return "null";
        var result = new StringBuilder("\"");
        foreach (var c in text)
            result.Append(c switch
            {
                '"' => "\\\"",
                '\\' => "\\\\",
                '\b' => "\\b",
                '\t' => "\\t",
                '\n' => "\\n",
                '\f' => "\\f",
                '\r' => "\\r",
                < ' ' => "\\u" + ((int)c).ToString("x4", CultureInfo.InvariantCulture),
                _ => c.ToString()
            });
        return result.Append('"').ToString();
    }

    private static string Value(JsonElement value)
    {
        if (value.ValueKind == JsonValueKind.Null) return "null";
        if (value.ValueKind == JsonValueKind.String) return Quote(value.GetString());
        var raw = value.GetRawText();
        if (raw.IndexOfAny(['e', 'E', '.']) == -1) return raw == "-0" ? "0" : raw;
        var number = value.GetDouble();
        var result = number.ToString("R", CultureInfo.InvariantCulture).Replace('E', 'e');
        if (result.Contains('e') || result.Contains('.')) return result;
        if (Math.Abs(number) < 1e16) return result + ".0";
        var digits = result.TrimStart('-');
        var tail = digits[1..].TrimEnd('0');
        return (number < 0 ? "-" : "") + digits[0] + (tail == "" ? "" : "." + tail) + "e+" +
            (digits.Length - 1).ToString(CultureInfo.InvariantCulture);
    }

    private static string StableItems(Dictionary<string, JsonElement> items) =>
        "{" + string.Join(",", items.OrderBy(x => x.Key, StringComparer.Ordinal).Select(x => Quote(x.Key) + ":" + Value(x.Value))) + "}";

    internal static string Fingerprint(RecordChange data)
    {
        var shifts = data.Shifts.OrderBy(s => s.ShiftCode, StringComparer.Ordinal)
            .Select(s => "{\"items\":" + StableItems(s.Items) + ",\"shift_code\":" + Quote(s.ShiftCode) +
                ",\"team_id\":" + s.TeamId.ToString(CultureInfo.InvariantCulture) + "}");
        var text = "{\"date\":" + Quote(data.Date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)) +
            ",\"items\":" + StableItems(data.Items) + ",\"remark\":" + Quote(data.Remark) + ",\"shifts\":[" + string.Join(",", shifts) +
            "],\"version_id\":" + (data.VersionId?.ToString(CultureInfo.InvariantCulture) ?? "null") + "}";
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(text)));
    }

    internal static Dictionary<string, JsonElement> Merge(Dictionary<string, JsonElement> input, List<Field> fields,
        string scope, Dictionary<string, JsonElement>? prior = null)
    {
        var editable = fields.Where(f => f.Enabled && f.ValueScope == scope).ToDictionary(f => f.FieldKey);
        var result = new Dictionary<string, JsonElement>(prior ?? []);
        foreach (var (key, value) in input)
        {
            if (!editable.TryGetValue(key, out var field)) throw ScheduleFailure.Invalid($"Unknown, disabled or wrong-scope field {key}");
            if (value.ValueKind == JsonValueKind.Null)
            {
                if (field.Required) throw ScheduleFailure.Invalid($"Required field {key}");
                result.Remove(key);
                continue;
            }
            if (field.ValueType == "number")
            {
                if (value.ValueKind != JsonValueKind.Number || Math.Abs(value.GetDouble()) > 1e308)
                    throw ScheduleFailure.Invalid($"Expected a number for {key}");
            }
            else
            {
                if (value.ValueKind != JsonValueKind.String || value.GetString() is not { } s ||
                    s.EnumerateRunes().Count() > 16000 || !field.Multiline && s.IndexOfAny(['\r', '\n']) >= 0)
                    throw ScheduleFailure.Invalid($"Invalid text for {key}");
                if (field.Required && string.IsNullOrWhiteSpace(s)) throw ScheduleFailure.Invalid($"Required field {key}");
            }
            result[key] = value;
        }
        if (prior == null)
            foreach (var f in editable.Values)
                if (f.Required && !result.ContainsKey(f.FieldKey)) throw ScheduleFailure.Invalid($"Required field {f.FieldKey}");
        return result;
    }

    internal static void Unique(List<ShiftChange> shifts)
    {
        if (shifts.Select(s => s.ShiftCode).Distinct().Count() != shifts.Count) throw ScheduleFailure.Invalid("Repeated shift code");
    }

    internal static DateTime End(DateOnly date, Shift shift)
    {
        try { return date.AddDays(shift.EndDayOffset).ToDateTime(shift.EndTime); }
        catch (ArgumentOutOfRangeException) { throw ScheduleFailure.Invalid("Shift end date out of range"); }
    }
}

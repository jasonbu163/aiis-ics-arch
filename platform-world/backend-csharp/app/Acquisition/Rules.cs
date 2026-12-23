// 采集标识按 UTF-8 字节限制。历史与实时浮点值使用原始 JSON 数字文本。
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
namespace AIIS.Backend.app.Acquisition;

internal sealed class Failure(string key = "invalid_request", int status = 422, object? details = null) : Exception(key)
{
    internal int Status => status;
    internal object? Details => details;
}
internal static class Rules
{
    internal static Failure Unavailable() => new("not_ready", 503);
    internal static Failure Conflict(string key) => new(key, 409);
    internal static Failure Scope() => new("scope_rejected", 403);
    internal static string Id(string? text)
    {
        if (string.IsNullOrEmpty(text) || text.Trim() != text || text.Any(c => c < 32 || c == 127) || Encoding.UTF8.GetByteCount(text) > 128) throw new Failure();
        return text;
    }
    internal static DateTime Time(string? value)
    {
        if (!DateTime.TryParseExact(value, ["yyyy-MM-dd'T'HH:mm:ss'+08:00'", "yyyy-MM-dd'T'HH:mm:ss.ffffff'+08:00'"],
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var t))
        {
            if (value == null || !Regex.IsMatch(value, @"\.\d{1,6}\+08:00\z") ||
                !DateTime.TryParseExact(value, "yyyy-MM-dd'T'HH:mm:ss.FFFFFF'+08:00'", CultureInfo.InvariantCulture, DateTimeStyles.None, out t))
                throw new Failure();
        }
        return t.Year < 1000 ? throw new Failure() : t;
    }
    internal static string Stamp(DateTime time) => time.ToString("yyyy-MM-dd'T'HH:mm:ss.ffffff'+08:00'", CultureInfo.InvariantCulture);
    internal static long Sequence(string? text) => text != null && Regex.IsMatch(text, @"\A[1-9][0-9]{0,18}\z") &&
        long.TryParse(text, out var n) && n < long.MaxValue ? n : throw new Failure();
    internal static string Uuid(string? text) => Guid.TryParseExact(text, "D", out var g) && g.ToString() == text ? text! : throw new Failure();
    internal static string String(this JsonElement obj, string name) => obj.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()! : throw new Failure();
    internal static int Number(this JsonElement obj, string name = "dbNumber") => obj.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetInt32(out var n) && n is >= 1 and <= 65535 ? n : throw new Failure();
    internal static void Keys(this JsonElement obj, params string[] allowed)
    {
        if (obj.ValueKind != JsonValueKind.Object || obj.EnumerateObject().Any(p => !allowed.Contains(p.Name)) ||
            obj.EnumerateObject().DistinctBy(p => p.Name).Count() != obj.EnumerateObject().Count()) throw new Failure();
    }
    internal static JsonElement Parse(byte[] raw)
    {
        try { return JsonSerializer.Deserialize<JsonElement>(raw); }
        catch (JsonException) { throw new Failure(); }
    }
    internal static DateTime Expires(DateTime t)
    {
        try { return t.AddMonths(3).AddDays(-1); }
        catch (ArgumentOutOfRangeException) { throw new Failure(); }
    }
    internal static bool Real(string token)
    {
        const string limit = "340282356779733661637539395458142568448";
        var parts = token.TrimStart('-').Split(['e', 'E']);
        var digits = parts[0].Replace(".", "").TrimStart('0');
        if (digits.Length == 0) return true;
        var fraction = parts[0].Contains('.') ? parts[0].Split('.')[1].Length : 0;
        long exp = 0;
        if (parts.Length == 2 && !long.TryParse(parts[1], out exp)) return parts[1].StartsWith('-');
        var target = limit.Length - digits.Length + fraction;
        return exp < target || exp == target && string.CompareOrdinal(digits.PadRight(limit.Length, '0'), limit) < 0;
    }
    internal static void CheckValue(string type, JsonElement value, bool good)
    {
        if (!good && value.ValueKind != JsonValueKind.Null) throw new Failure();
        var raw = value.GetRawText();
        var integer = value.ValueKind == JsonValueKind.Number && value.TryGetInt64(out _);
        var n = integer ? value.GetInt64() : 0;
        bool Range(long min, long max) => !good || integer && n >= min && n <= max;
        bool Text(int max) => !good || value.ValueKind == JsonValueKind.String && value.GetString()!.All(c => c < 128) && value.GetString()!.Length <= max;
        bool valid = type switch
        {
            "BOOL" => !good || value.ValueKind is JsonValueKind.True or JsonValueKind.False,
            "BYTE" or "USINT" => Range(0, 255),
            "INT" => Range(-32768, 32767),
            "WORD" or "UINT" => Range(0, 65535),
            "DINT" => Range(int.MinValue, int.MaxValue),
            "DWORD" or "UDINT" => Range(0, uint.MaxValue),
            "CHAR" => Text(1) && (!good || value.GetString()!.Length == 1),
            "REAL" or "LREAL" => !good || value.ValueKind == JsonValueKind.Number && (type == "REAL" ? Real(raw) : double.IsFinite(value.GetDouble())),
            _ => Regex.IsMatch(type, @"\ASTRING\[[1-9][0-9]{0,2}\]\z") && int.Parse(type[7..^1]) <= 254 && Text(int.Parse(type[7..^1]))
        };
        if (!valid) throw new Failure();
    }
}

internal sealed record Point(string Id, string? Name, string Type, JsonElement Value, string Quality, string? Reason, DateTime Observed, DateTime Expiry);
internal sealed record Sample(string Contract, string Instance, string Identity, string Plc, int Db, string? Group, string? Config,
    string Generation, long Seq, List<Point> Points, string Stored, byte[] Hash)
{
    internal static Sample Read(byte[] raw, bool v3)
    {
        if (raw.Length > (v3 ? 1048576 : 524288)) throw new Failure("payload_too_large", 413);
        var obj = Rules.Parse(raw);
        obj.Keys("contractVersion", "instanceId", "sampleId", "plcId", "dbNumber", "groupId", "configRevision", "sourceGeneration", "sourceSeq", "points");
        string? Optional(string key) => obj.TryGetProperty(key, out var v) && v.ValueKind != JsonValueKind.Null ? Rules.Id(obj.String(key)) : null;
        var contract = obj.String("contractVersion");
        if (contract != (v3 ? "plc-facts/v3" : "plc-facts/v2") || !obj.TryGetProperty("points", out var list) || list.ValueKind != JsonValueKind.Array ||
            list.GetArrayLength() < 1 || list.GetArrayLength() > (v3 ? 1024 : 512)) throw new Failure();
        var seen = new HashSet<string>();
        var points = new List<Point>();
        var stored = new JsonArray();
        foreach (var item in list.EnumerateArray())
        {
            item.Keys("pointId", "name", "dataType", "value", "quality", "observedAt", "reason");
            var id = Rules.Id(item.String("pointId"));
            var name = item.TryGetProperty("name", out _) ? item.String("name") : null;
            var reason = item.TryGetProperty("reason", out var r) && r.ValueKind != JsonValueKind.Null ? item.String("reason") : null;
            var quality = item.String("quality");
            var type = item.String("dataType");
            var time = Rules.Time(item.String("observedAt"));
            if (!seen.Add(id) || Encoding.UTF8.GetByteCount(name ?? "") > 100 || quality is not ("good" or "bad") ||
                (quality == "good" ? reason != null : string.IsNullOrEmpty(reason) || Encoding.UTF8.GetByteCount(reason) > 128) ||
                !item.TryGetProperty("value", out var value)) throw new Failure();
            Rules.CheckValue(type, value, quality == "good");
            var row = JsonNode.Parse(item.GetRawText())!.AsObject();
            if (quality == "good" && type is "REAL" or "LREAL") row["value"] = value.GetRawText();
            else if (value.GetRawText() == "-0") row["value"] = 0;
            stored.Add(row);
            points.Add(new(id, string.IsNullOrEmpty(name) ? null : name, type, value, quality, reason, time, Rules.Expires(time)));
        }
        return new(contract, Rules.Id(obj.String("instanceId")), Rules.Id(obj.String("sampleId")), Rules.Id(obj.String("plcId")), obj.Number(),
            Optional("groupId"), Optional("configRevision"), Rules.Id(obj.String("sourceGeneration")), Rules.Sequence(obj.String("sourceSeq")),
            points, stored.ToJsonString(), SHA256.HashData(raw));
    }
}

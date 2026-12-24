// 对齐原路由的整数词法、JSON 字符位置和脱敏错误。业务模型独立判断约束和信封。
using System.Numerics;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Unicode;
namespace AIIS.Backend.Common.Errors;

internal sealed class ApiJsonException(int position, string reason) : Exception("json_invalid")
{
    internal int Position => position;
    internal object Detail => new
    {
        detail = new[] { new { type = "json_invalid", loc = new object[] { "body", Position },
            msg = "JSON decode error", ctx = new { error = reason } } }
    };
}

internal static class ApiInput
{
    internal static bool Integer(string? text, out long value) => ParseInteger(text, out value);
    internal static bool WideInteger(string? text, out BigInteger value) => ParseInteger(text, out value);

    private static bool ParseInteger<T>(string? text, out T value) where T : struct, IBinaryInteger<T>
    {
        value = T.Zero;
        var s = text.AsSpan().Trim();
        if (s.IsEmpty || s.Length > 4300) return false;
        if (s.IndexOf('.') is int point && point >= 0)
        {
            var fraction = s[(point + 1)..];
            if (fraction.IsEmpty || fraction.ContainsAnyExcept('0')) return false;
            s = s[..point];
        }
        for (int i = s.Length > 0 && s[0] is '+' or '-' ? 1 : 0; i < s.Length; i++)
        {
            if (char.IsAsciiDigit(s[i])) continue;
            if (s[i] != '_' || i == 0 || i + 1 == s.Length ||
                !char.IsAsciiDigit(s[i - 1]) || !char.IsAsciiDigit(s[i + 1])) return false;
        }
        return T.TryParse(s.Contains('_') ? s.ToString().Replace("_", "") : s,
            NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out value);
    }

    internal static object ServerError() => new
    {
        code = 500, message = "服务器内部错误", detail = "服务器内部错误，请稍后重试",
        timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
    };

    internal static async Task<JsonElement> Json(HttpContext context)
    {
        var request = context.Request;
        using var buffer = new MemoryStream();
        await request.Body.CopyToAsync(buffer, context.RequestAborted);
        if (buffer.Length == 0) return default;
        if (request.ContentType != null && !request.HasJsonContentType()) return JsonSerializer.SerializeToElement("");
        ReadOnlySpan<byte> bytes = buffer.GetBuffer().AsSpan(0, (int)buffer.Length);
        if (bytes.StartsWith(Encoding.UTF8.Preamble)) bytes = bytes[Encoding.UTF8.Preamble.Length..];
        if (!Utf8.IsValid(bytes)) throw new BadHttpRequestException("There was an error parsing the body");
        try { return JsonSerializer.Deserialize<JsonElement>(bytes); }
        catch (JsonException error) { throw Syntax(bytes, error); }
    }
    // System.Text.Json 提供行内字节位置。Python JSONDecodeError 返回首个错误的 Unicode 字符索引。
    private static ApiJsonException Syntax(ReadOnlySpan<byte> bytes, JsonException error)
    {
        int line = 0;
        for (int i = 0; i < error.LineNumber; i++) line += bytes[line..].IndexOf((byte)'\n') + 1;
        int offset = line + (int)(error.BytePositionInLine ?? 0);
        var reader = new Utf8JsonReader(bytes);
        var containers = new Stack<JsonTokenType>();
        try
        {
            while (reader.Read())
                if (reader.TokenType is JsonTokenType.StartArray or JsonTokenType.StartObject) containers.Push(reader.TokenType);
                else if (reader.TokenType is JsonTokenType.EndArray or JsonTokenType.EndObject) containers.Pop();
        }
        catch (JsonException)
        {
            int start = (int)reader.BytesConsumed;
            var token = bytes[Math.Min(start, offset)..offset];
            if (token.Length > 0)
            {
                if (token[0] is (byte)'n' or (byte)'t' or (byte)'f' || token.SequenceEqual("-"u8))
                    offset = start;
                else if (token[0] == '"')
                {
                    int escape = token.LastIndexOf((byte)'\\');
                    if (escape >= 0 && token[escape..].StartsWith("\\u"u8) && token.Length - escape < 6)
                        offset = start + escape + 1;
                    else if (offset == bytes.Length) offset = start;
                    else if (token[^1] == '\\') offset--;
                }
                else if (token[^1] is (byte)'.' or (byte)'e' or (byte)'E') offset--;
                else if (token.Length >= 2 && token[^1] is (byte)'+' or (byte)'-' && token[^2] is (byte)'e' or (byte)'E')
                    offset -= 2;
            }
            else if (offset == bytes.Length - 1 && bytes[offset] == ',') offset++;
            else if (offset < bytes.Length && bytes[offset] is (byte)'}' or (byte)']')
            {
                int prior = offset - 1;
                while (prior >= 0 && bytes[prior] is 9 or 10 or 13 or 32) prior--;
                if (prior >= 0 && bytes[prior] == ',' &&
                    containers.TryPeek(out var parent) && (bytes[offset] == '}') == (parent == JsonTokenType.StartObject))
                    offset = prior;
            }
        }
        // 只使用解析状态和分隔符推断错误类别，不向客户端传递异常文本或输入。
        int prev = offset - 1;
        while (prev >= 0 && bytes[prev] is 9 or 10 or 13 or 32) prev--;
        int ch = offset < bytes.Length ? bytes[offset] : -1;
        int before = prev < 0 ? -1 : bytes[prev];
        var reason = ch switch
        {
            ',' when containers.TryPeek(out var c) => c == JsonTokenType.StartArray ?
                "Illegal trailing comma before end of array" : "Illegal trailing comma before end of object",
            '"' => "Unterminated string starting at",
            _ when error.Message.Contains("Expected a ':'", StringComparison.Ordinal) => "Expecting ':' delimiter",
            _ when before == '{' || before == ',' && containers.TryPeek(out var c) && c == JsonTokenType.StartObject =>
                "Expecting property name enclosed in double quotes",
            _ when before is -1 or ':' or '[' or ',' => "Expecting value",
            _ when containers.Count == 0 => "Extra data",
            _ => "Expecting ',' delimiter"
        };
        return new ApiJsonException(Encoding.UTF8.GetString(bytes[..offset]).EnumerateRunes().Count(), reason);
    }

}

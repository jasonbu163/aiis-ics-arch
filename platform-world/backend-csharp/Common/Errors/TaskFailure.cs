// TaskRoute 对齐。无请求体与显式 null 区分，JSON 语法错误先于会话检查。
using AIIS.Backend.Common.Auth;
using System.Text;
using System.Text.Unicode;
using System.Text.Json;
namespace AIIS.Backend.Common.Errors;

internal sealed class TaskFailure(int status, string key, string? field = null, string? reason = null) : Exception(key)
{
    internal static bool Matches(HttpContext context) =>
        context.GetEndpoint() is RouteEndpoint endpoint && endpoint.RoutePattern.RawText?.TrimStart('/') is string route &&
        (route.StartsWith("api/v1/plans", StringComparison.Ordinal) || route.StartsWith("api/v1/task-field-configs", StringComparison.Ordinal) ||
         route.StartsWith("api/v1/performances", StringComparison.Ordinal) ||
         route.StartsWith("api/v1/integration/performances", StringComparison.Ordinal) ||
         route.StartsWith("api/v1/integration/plans", StringComparison.Ordinal) || route == "api/v1/integration/task-field-configs");

    internal static async Task ReadBody(HttpContext context)
    {
        var request = context.Request;
        if (request.Method is not ("POST" or "PUT") || context.GetEndpoint() is not RouteEndpoint endpoint ||
            endpoint.RoutePattern.RawText?.TrimStart('/') is not ("api/v1/plans/upsert" or "api/v1/integration/plans/upsert"
                or "api/v1/performances/upsert" or "api/v1/integration/performances/upsert"
                or "api/v1/task-field-configs" or "api/v1/task-field-configs/batch-delete" or "api/v1/task-field-configs/delete"
                or "api/v1/task-field-configs/local/batch-delete")) return;
        await ReadJson(context);
    }

    internal static async Task ReadJson(HttpContext context)
    {
        var request = context.Request;
        using var buffer = new MemoryStream();
        await request.Body.CopyToAsync(buffer, context.RequestAborted);
        if (buffer.Length == 0) return;
        if (!request.HasJsonContentType())
        {
            context.Items[typeof(TaskAccess)] = JsonSerializer.SerializeToElement("");
            return;
        }
        ReadOnlySpan<byte> bytes = buffer.GetBuffer().AsSpan(0, (int)buffer.Length);
        if (bytes.StartsWith(Encoding.UTF8.Preamble)) bytes = bytes[Encoding.UTF8.Preamble.Length..];
        if (!Utf8.IsValid(bytes)) throw new TaskFailure(503, "task.unavailable");
        try
        {
            context.Items[typeof(TaskAccess)] = JsonSerializer.Deserialize<JsonElement>(bytes);
        }
        catch (JsonException error)
        {
            var position = ErrorPosition(bytes, error);
            throw new TaskFailure(422, "task.invalid_request", position.ToString(), "json_invalid");
        }
    }

    // System.Text.Json 提供行内字节位置。Python JSONDecodeError 返回首个错误的 Unicode 字符索引。
    private static int ErrorPosition(ReadOnlySpan<byte> bytes, JsonException error)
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
            var token = bytes[start..offset];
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
        return Encoding.UTF8.GetString(bytes[..offset]).EnumerateRunes().Count();
    }

    internal Task Send(HttpContext context)
    {
        var details = new Dictionary<string, string>();
        // 结构错误只回传前 256 个 Unicode 字符，不拆开代理对。
        if (!string.IsNullOrEmpty(field))
            details["field"] = field.Length <= 256 ? field : string.Concat(field.EnumerateRunes().Take(256));
        if (reason != null) details["reason"] = reason;
        context.Response.StatusCode = status;
        return context.Response.WriteAsJsonAsync(new
        {
            code = status,
            message = Message,
            data = (object?)null,
            errorCode = Message,
            details,
            timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
        }, context.RequestAborted);
    }
}

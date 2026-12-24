// TaskRoute 对齐。无请求体与显式 null 区分，JSON 语法错误先于会话检查。
using AIIS.Backend.Common.Auth;
using System.Text;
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
        try { context.Items[typeof(TaskAccess)] = await ApiInput.Json(context); }
        catch (ApiJsonException error)
        {
            throw new TaskFailure(422, "task.invalid_request", error.Position.ToString(), "json_invalid");
        }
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

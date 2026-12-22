// 已校验的会话来自本次请求。业务授权晚于模型校验，集成与退役操作不读取会话。
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Auth;
using System.Text.Json;
namespace AIIS.Backend.Common.Auth;

internal static class TaskAccess
{
    internal static Account Require(HttpContext context, string module, bool write = false, bool adminOnly = false)
    {
        var account = context.Features.Get<Session>()?.Account ?? throw new TaskFailure(401, "task.unauthenticated");
        if (account.Role != "admin" && (adminOnly ||
            !context.RequestServices.GetRequiredService<UserPermissions>().TaskAllowed(account.Role, module, write)))
            throw new TaskFailure(403, "task.forbidden");
        return account;
    }

    internal static JsonElement Body(HttpContext context) =>
        context.Items[typeof(TaskAccess)] is JsonElement value ? value : default;
}

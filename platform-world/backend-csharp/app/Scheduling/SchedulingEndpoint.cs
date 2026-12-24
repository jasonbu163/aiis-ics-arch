// 私有路由读取本次已校验会话。集成调用无会话，领域错误保留 HTTP 状态。
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Infrastructure.Auth;
using FastEndpoints;
namespace AIIS.Backend.app.Scheduling;

public abstract class SchedulingEndpoint : EndpointWithoutRequest<object>
{
    private Operation Route => ModuleManifest.Operations.Single(o => o.Endpoint == GetType());

    public override void Configure()
    {
        var op = Route;
        switch (op.Method)
        {
            case "GET": Get(op.Path); break;
            case "POST": Post(op.Path); break;
            case "PATCH": Patch(op.Path); break;
            case "PUT": Put(op.Path); break;
            default: throw new InvalidOperationException();
        }
        if (op.Public) AllowAnonymous();
        Options(o => o.WithName(op.OperationId).WithTags(op.Tag));
    }

    public override async System.Threading.Tasks.Task HandleAsync(CancellationToken ct)
    {
        var op = Route;
        int? actor = null;
        bool canWrite = false;
        if (!op.Public)
        {
            var account = HttpContext.Features.Get<Session>()?.Account;
            if (account == null)
            {
                await Send.ResultAsync(Results.Json(new { detail = "Not authenticated" }, statusCode: 401));
                return;
            }
            var permissions = Resolve<UserPermissions>();
            if (permissions.Denied(account.Role, op.Permission, op.Method != "GET") is { } missing)
            {
                await Send.ResultAsync(Results.Json(new { detail = $"权限不足，需要 {missing} 权限" }, statusCode: 403));
                return;
            }
            actor = account.Id;
            canWrite = permissions.Denied(account.Role, "scheduling.write", true) == null;
        }
        try
        {
            var (id, input) = RequestFields.Parse(op, HttpContext.Request, TaskAccess.Body(HttpContext));
            var result = await Resolve<SchedulingService>().Run(op, id, input, actor, canWrite, ct);
            await Send.ResultAsync(Results.Json(ApiResponse<object>.Success(result)));
        }
        catch (MySql.Data.MySqlClient.MySqlException ex) when (ex.Number == 1142 && (op.Name is "public_records" or "public_record" or "public_teams") &&
            !ct.IsCancellationRequested && !HttpContext.Response.HasStarted)
        {
            await Send.ResultAsync(Results.Json(ApiInput.ServerError(), statusCode: 500));
        }
        catch (RequestIssues ex)
        {
            await Send.ResultAsync(Results.Json(new { detail = ex.Detail }, statusCode: 422));
        }
        catch (ScheduleFailure ex)
        {
            await Send.ResultAsync(ModuleManifest.Failure(ex, op.Public));
        }
    }
}

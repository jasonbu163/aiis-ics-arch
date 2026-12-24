// 区分旧停机错误、类型错误、HTTP 校验错误和保养详情原始响应。
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Infrastructure.Auth;
using FastEndpoints;
namespace AIIS.Backend.app.Maintenance;

internal sealed class Rejected(int status, object detail, string? code = null) : Exception
{
    internal IResult Response() => code == null ? Results.Json(new { detail }, statusCode: status) :
        Results.Json(new { code = status, message = code, errorCode = code, data = (object?)null },
            statusCode: code.StartsWith("auxiliary.") ? 200 : status);
    internal static Rejected Type(int status, string reason) => new(status, "", "maintenance.types." + reason);
}

public abstract class RecordEndpoint : EndpointWithoutRequest<object>
{
    private Operation Route => ModuleManifest.Operations.Single(o => o.Endpoint == GetType());
    public override void Configure()
    {
        var op = Route;
        string[] paths = op.Alias == null ? [op.Path] : [op.Path, op.Alias];
        switch (op.Method)
        {
            case "GET": Get(paths); break;
            case "POST": Post(paths); break;
            case "PUT": Put(paths); break;
            case "DELETE": Delete(paths); break;
        }
        if (op.Public) AllowAnonymous();
        Options(o => o.Add(builder =>
        {
            if (builder is Microsoft.AspNetCore.Routing.RouteEndpointBuilder route &&
                route.RoutePattern.RawText?.TrimStart('/') != op.Path.TrimStart('/'))
                builder.Metadata.Add(new ExcludeFromDescriptionAttribute());
            else builder.Metadata.Add(new TagsAttribute(op.Tag));
        }));
    }

    public override async System.Threading.Tasks.Task HandleAsync(CancellationToken ct)
    {
        var op = Route;
        try
        {
            if (!op.Public)
            {
                var account = HttpContext.Features.Get<Session>()?.Account ?? throw new Rejected(401, "Not authenticated");
                if (op.Config && account.Role != "admin") throw new Rejected(403, "权限不足，需要管理员权限");
                if (!op.Config && Resolve<UserPermissions>().Denied(account.Role, op.Group == "stop-records" ? "auxiliary" : "maintenance",
                    op.Method != "GET") is { } key) throw new Rejected(403, $"权限不足，需要 {key} 权限");
            }
            var input = Inputs.Parse(op, HttpContext.Request, TaskAccess.Body(HttpContext));
            var result = await Resolve<RecordService>().Run(op, input, ct);
            await Send.ResultAsync(Results.Json(op.Direct ? result : ApiResponse<object?>.Success(result)));
        }
        catch (MySql.Data.MySqlClient.MySqlException ex) when (ex.Number == 1142 && (op.Public && op.Method == "GET" && !op.Config) &&
            !ct.IsCancellationRequested && !HttpContext.Response.HasStarted)
        {
            await Send.ResultAsync(Results.Json(ApiInput.ServerError(), statusCode: 500));
        }
        catch (Rejected error) { await Send.ResultAsync(error.Response()); }
    }
}

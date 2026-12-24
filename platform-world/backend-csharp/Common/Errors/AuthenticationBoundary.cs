// 包含 Bearer 回调和提交结果不明的异常。禁止向日志转发驱动诊断。
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Auth;
namespace AIIS.Backend.Common.Errors;

public sealed class AuthenticationBoundary(RequestDelegate next, ILogger<AuthenticationBoundary> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        bool task = TaskFailure.Matches(context);
        try
        {
            if (task) await TaskFailure.ReadBody(context);
            else if (context.Request.Method is "POST" or "PUT" or "PATCH" && BusinessRoutes.Matches(context))
            {
                context.Items[typeof(TaskAccess)] = await ApiInput.Json(context);
            }
            await next(context);
        }
        catch (ApiJsonException error) when (!context.Response.HasStarted)
        {
            if (context.Request.Path.StartsWithSegments("/api/v1/quality") ||
                context.Request.Path.StartsWithSegments("/api/v1/integration/quality"))
                await new TaskFailure(422, "quality.invalid_request", error.Position.ToString(), "json_invalid").Send(context);
            else
            {
                context.Response.StatusCode = 422;
                await context.Response.WriteAsJsonAsync(error.Detail, context.RequestAborted);
            }
        }
        catch (BadHttpRequestException error) when (!context.Response.HasStarted)
        {
            context.Response.StatusCode = error.StatusCode;
            await context.Response.WriteAsJsonAsync(new { detail = "There was an error parsing the body" }, context.RequestAborted);
        }
        catch (TaskFailure failure) when (task && !context.Response.HasStarted)
        {
            await failure.Send(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested) { throw; }
        catch (Exception) when (!context.Response.HasStarted)
        {
            logger.LogWarning("{event}", "auth_unavailable");
            context.Response.Clear();
            if (task)
            {
                await new TaskFailure(503, "task.unavailable").Send(context);
                return;
            }
            context.Response.StatusCode = 503;
            await context.Response.WriteAsJsonAsync(new AuthDetail("auth_unavailable"), context.RequestAborted);
        }
        finally
        {
            var route = (context.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText ?? "unmatched";
            logger.LogInformation("{event} {method} {route} {status}", "auth_request_finished",
                context.Request.Method, route, context.Response.StatusCode);
        }
    }
}

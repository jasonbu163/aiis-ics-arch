// 包含 Bearer 回调和提交结果不明的异常。禁止向日志转发驱动诊断。
using AIIS.Backend.app.User;
namespace AIIS.Backend.Common.Errors;

public sealed class AuthenticationBoundary(RequestDelegate next, ILogger<AuthenticationBoundary> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        bool task = TaskFailure.Matches(context);
        try
        {
            if (task) await TaskFailure.ReadBody(context);
            await next(context);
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

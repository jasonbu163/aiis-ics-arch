// 排班入口的装配与采用分离，未采用时拒绝所有已装配的排班接口。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.app.Scheduling;

internal sealed record Operation(Type Endpoint, string Name, string Method, string Path, string Tag, string OperationId, string Permission)
{
    internal bool Public => Permission == "anonymous";
}

public static partial class ModuleManifest
{
    public static ModuleDefinition Define() => new("scheduling", true, ["user"],
        Operations.Select(op => op.Method + " " + op.Path).ToArray(), Operations.Select(op => op.Endpoint).ToArray(),
        typeof(SchedulingService), typeof(Schedule));

    public static void AddServices(IServiceCollection services) => services.AddScoped<SchedulingService>();

    public static async Task<bool> RejectNotAdopted(HttpContext context)
    {
        if (context.GetEndpoint() is not RouteEndpoint endpoint) return false;
        var path = endpoint.RoutePattern.RawText?.TrimStart('/');
        var op = Operations.SingleOrDefault(o => o.Method == context.Request.Method && o.Path.TrimStart('/') == path);
        if (op == null || context.RequestServices.GetRequiredService<IConfiguration>().GetValue<bool>("Modules:Scheduling:Adopted"))
            return false;
        await Failure(new ScheduleFailure(503, "scheduling.not_adopted"), op.Public).ExecuteAsync(context);
        return true;
    }

    internal static IResult Failure(ScheduleFailure e, bool integration) => Results.Json(
        new { code = e.Code, message = e.Message, errorCode = e.Key, data = (object?)null }, statusCode: integration ? e.Code : 200);
}

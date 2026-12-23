// 仅为已注册的业务路由执行手动 JSON 绑定，不消耗登录或设备原始请求流。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.Common.Errors;

internal sealed class BusinessRoutes(IReadOnlyList<ModuleDefinition> definitions)
{
    private readonly HashSet<string> routes = definitions
        .Where(d => d.Id is "project" or "system" or "user-management" or "scheduling" or "quality" or "maintenance")
        .SelectMany(d => d.Routes).ToHashSet(StringComparer.Ordinal);

    internal static bool Matches(HttpContext context) =>
        context.GetEndpoint() is RouteEndpoint endpoint && endpoint.RoutePattern.RawText is string path &&
        context.RequestServices.GetService<BusinessRoutes>()?.routes.Contains(context.Request.Method + " /" + path.TrimStart('/')) == true;
}

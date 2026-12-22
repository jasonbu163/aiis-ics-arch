// 回环内存测试宿主。无默认配置源、日志提供程序、Plan 或数据库。
using System.Net;
using System.Security.Cryptography;
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Modules;
using AIIS.Backend.Infrastructure.Auth;
using FastEndpoints;
using FastEndpoints.OpenApi;
using Microsoft.IdentityModel.Tokens;

if (args.Length != 1 || !ushort.TryParse(args[0], out var port) || port is 0 or 5190 or 5191 or 8000 or 18108)
    return 2;
UserPermissions permissions;
try
{
    permissions = new(Environment.GetEnvironmentVariable("API_PERMISSION_MODE"),
        Environment.GetEnvironmentVariable("SUPERVISOR_API_PERMISSIONS_JSON"),
        Environment.GetEnvironmentVariable("OPERATOR_API_PERMISSIONS_JSON"), Console.Error.WriteLine);
}
catch (ArgumentException) { Console.Error.WriteLine("invalid_permissions"); return 2; }
if (!Console.IsInputRedirected || MemoryAccounts.Read(Console.In) is not { } accounts)
{
    Console.Error.WriteLine("invalid_fixture_input");
    return 2;
}
var builder = WebApplication.CreateEmptyBuilder(new WebApplicationOptions());
builder.WebHost.UseKestrelCore().ConfigureKestrel(options =>
{
    options.Listen(IPAddress.Loopback, port);
    options.Limits.MaxRequestBodySize = 32768;
});
var endpoints = ModuleRegistry.Validate([ModuleManifest.Define()]).SelectMany(m => m.Endpoints).ToList();
builder.Services.AddSingleton<IAccountStore>(accounts);
builder.Services.AddSingleton<IRevocations, MemoryRevocations>();
builder.Services.AddSingleton(permissions);
ModuleManifest.AddSessions(builder.Services, new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32)), TimeProvider.System);
builder.Services.AddRouting();
builder.Services.AddFastEndpoints(endpoints);
builder.Services.OpenApiDocument(options => { options.AutoTagPathSegmentIndex = 0; options.DocumentName = "v1"; options.EnableJWTBearerAuth = true; });
var app = builder.Build();
// 原版 JS 退出不携带正文或 Content-Type，保留 JSON 路由匹配和字段校验。
app.Use((context, next) =>
{
    if (HttpMethods.IsPost(context.Request.Method) && context.Request.ContentType is null)
        context.Request.ContentType = "application/json";
    return next(context);
});
app.UseRouting();
app.Use(async (context, next) =>
{
    await next(context);
    var route = (context.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText ?? "unmatched";
    Console.WriteLine($"{context.Request.Method} {route} {context.Response.StatusCode}");
});
app.UseAuthentication();
app.UseAuthorization();
app.UseFastEndpoints();
app.MapGet("/__test/user-read", (HttpContext context) =>
    permissions.Allows(context.Features.Get<Session>()!.Account.Role)
        ? Results.NoContent() : Results.Json(new AuthDetail("forbidden"), statusCode: 403))
    .RequireAuthorization().ExcludeFromDescription();
app.MapOpenApi();
app.Lifetime.ApplicationStarted.Register(() => Console.WriteLine("READY"));
await app.RunAsync();
return 0;

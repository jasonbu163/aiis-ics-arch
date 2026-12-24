// 薄入口：配置/日志/静态模块/唯一 scoped Context；原生本机入口先执行只读预检。
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Serialization;
using AIIS.Backend.Configuration;
using AIIS.Backend.Infrastructure.Logging;
using FastEndpoints;
using FastEndpoints.OpenApi;
using Serilog;

if (args.SequenceEqual(["--aiis-ready"])) return await ContainerStartup.Probe();
if (args.Any(arg => arg.StartsWith("auth-", StringComparison.OrdinalIgnoreCase)) ||
    args.Length > 0 && !args[0].StartsWith('-') && !args[0].Contains('='))
    return 1; // 旧维护命令在构造宿主、读取配置和连接前即拒绝。

WebApplicationBuilder builder;
bool localSource;
var runtimePath = Environment.GetEnvironmentVariable("AIIS_RUNTIME_CONFIG");
var container = args.SequenceEqual(["--aiis-container"]);
var runtimeSource = runtimePath != null || container || ContainerStartup.Marked || WindowsWebHost.Packaged;
try
{
    localSource = !runtimeSource && LocalBusinessStartup.Selected();
    builder = runtimeSource ? RuntimeStartup.Create(args, runtimePath ?? "", container) :
        localSource ? LocalBusinessStartup.Create(args) : WebApplication.CreateBuilder(args);
}
catch (Exception)
{
    // 原生 JSON 和 User Secrets 解析可能早于宿主、日志和环境就绪。
    BackendLogging.InvalidBootstrap();
    return 1;
}
string databaseSource;
TaskModules modules;
try
{
    if (runtimeSource)
    {
        modules = RuntimeStartup.Register(builder, runtimePath!);
        databaseSource = "Runtime";
    }
    else databaseSource = StartupConfiguration.Apply(builder, out modules);
}
catch (Exception) when (runtimeSource)
{
    BackendLogging.InvalidBootstrap();
    return 1;
}
catch (ConfigurationFailure error)
{
    BackendLogging.Invalid(builder, error);
    return 1;
}
builder.Host.UseSerilog((context, _, logger) => BackendLogging.Configure(logger, context.Configuration["LoggingOptions:Directory"] ?? "logs", !runtimeSource && context.HostingEnvironment.IsDevelopment()));
builder.Services.AddSingleton(modules);
var definitions = modules.Register(builder.Services);
builder.Services.AddSingleton(new BusinessRoutes(definitions));
var endpoints = definitions.SelectMany(module => module.Endpoints).ToList();
builder.Services.AddFastEndpoints(endpoints);
builder.Services.OpenApiDocument(options =>
{
    options.DocumentName = "v1";
    options.Title = modules.Fields ? "AIIS Task" : "AIIS User";
    options.Version = "v1";
    options.EnableJWTBearerAuth = true;
    options.AutoTagPathSegmentIndex = 0;
    if (modules.Fields || modules.Full) options.ConfigureOpenApi = o => TaskOpenApi.Configure(o, modules);
});
var app = builder.Build();
// 缺项时直接指定服务器回环地址，避免 HTTP_PORTS 回退为通配监听。
if (app.Configuration["Urls"] is null) app.Urls.Add("http://127.0.0.1:18108");
// 两个文档入口共用生成器。并发生成会使转换器读到缺失的操作，仅串行化文档请求。
using var openApiGeneration = new SemaphoreSlim(1, 1);
app.Use(async (context, next) =>
{
    if (runtimeSource && !app.Environment.IsDevelopment() &&
        (context.Request.Path.StartsWithSegments("/docs") || context.Request.Path.StartsWithSegments("/openapi") ||
         context.Request.Path == "/openapi.json"))
    {
        context.Response.StatusCode = 404;
        return;
    }
    if (HttpMethods.IsGet(context.Request.Method) && context.Request.Path == "/openapi.json")
        context.Request.Path = "/openapi/v1.json";
    if (HttpMethods.IsGet(context.Request.Method) && context.Request.Path.StartsWithSegments("/openapi"))
    {
        await openApiGeneration.WaitAsync(context.RequestAborted);
        try { await next(context); }
        finally { openApiGeneration.Release(); }
        return;
    }
    if ((HttpMethods.IsPost(context.Request.Method) || HttpMethods.IsPut(context.Request.Method) || HttpMethods.IsPatch(context.Request.Method)) && context.Request.ContentType is null)
        context.Request.ContentType = "application/json";
    await next(context);
});
if (runtimeSource && !container) WindowsWebHost.Use(app, AppContext.BaseDirectory);
app.UseRouting();
var sharedTarget = app.Services.GetRequiredService<AIIS.Backend.Infrastructure.Persistence.SharedDatabase>();
if (runtimeSource)
{
    if (modules.Observation && LocalQuerySettings.Profile == null)
        app.Logger.LogWarning("{event}", "catalog_unavailable");
    if (!await RuntimeStartup.Ready(sharedTarget, modules, app.Logger, CancellationToken.None)) return 1;
    app.MapGet("/ready", async (CancellationToken ct) =>
        await RuntimeStartup.Ready(sharedTarget, modules, app.Logger, ct)
            ? Results.Ok(new { status = "ready" }) : Results.StatusCode(503)).ExcludeFromDescription();
}
if (localSource)
{
    var status = await LocalQuerySettings.Verify(sharedTarget);
    if (status is not (0 or 4)) return 1;
    Console.WriteLine(sharedTarget.Daily ? "local_daily" : "local_read_only");
}
if (sharedTarget.LocalBusiness && args.Contains("--local-check=true"))
    return await LocalQuerySettings.Verify(sharedTarget);
if (sharedTarget.LocalBusiness)
    app.Use((context, next) => LocalBusinessBoundary.Invoke(context, next, sharedTarget.Daily, runtimeSource));
if (modules.Scheduling)
    app.Use(async (context, next) =>
    {
        if (!await AIIS.Backend.app.Scheduling.ModuleManifest.RejectNotAdopted(context)) await next(context);
    });
app.UseMiddleware<AuthenticationBoundary>();
app.UseAuthentication();
app.UseAuthorization();
if (app.Environment.IsDevelopment())
{
    app.UseSwaggerUI(ui =>
    {
        ui.RoutePrefix = "docs";
        ui.SwaggerEndpoint("/openapi.json", "v1");
        ui.ConfigObject.ValidatorUrl = "none";
        ui.ConfigObject.AdditionalItems["queryConfigEnabled"] = false;
    });
}
app.UseFastEndpoints(options =>
{
    options.Endpoints.Filter = definition => endpoints.Contains(definition.EndpointType);
    options.Errors.StatusCode = 422;
});
if (!modules.Service) app.MapGet("/health", () => Results.Ok(new { status = "alive" })).WithName("GetServiceHealth").WithTags("Service");
if (!runtimeSource || app.Environment.IsDevelopment()) app.MapOpenApi("/openapi/{documentName}.json");
app.Lifetime.ApplicationStarted.Register(() => BackendLogging.Started(app, databaseSource));
app.Lifetime.ApplicationStopped.Register(() => app.Logger.LogInformation("{event}", "backend_stopped"));
try { await app.RunAsync(); }
catch (Exception error) when (error is IOException or System.Net.Sockets.SocketException)
{
    if (runtimeSource) BackendLogging.InvalidBootstrap();
    else BackendLogging.Invalid(builder, new ConfigurationFailure("binding_failed", "Urls", "Listener"));
    return 1;
}
return 0;

public partial class Program { }

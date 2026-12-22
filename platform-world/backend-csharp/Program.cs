// 薄入口：配置/日志/静态模块/唯一 scoped Context；启动不连接或改变数据库。
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Serialization;
using AIIS.Backend.Configuration;
using AIIS.Backend.Infrastructure.Logging;
using FastEndpoints;
using FastEndpoints.OpenApi;
using Serilog;

if (args.Length > 0 && (args[0].StartsWith("auth-", StringComparison.Ordinal) ||
    !args[0].StartsWith('-') && !args[0].Contains('=')))
    return await AIIS.Backend.Maintenance.Auth.AuthMaintenance.Run(args);

WebApplicationBuilder builder;
try { builder = WebApplication.CreateBuilder(args); }
catch (Exception error) when (error is InvalidDataException or FormatException or IOException or UnauthorizedAccessException)
{
    // 原生 JSON 和 User Secrets 解析可能早于宿主、日志和环境就绪。
    BackendLogging.InvalidBootstrap();
    return 1;
}
string databaseSource;
TaskModules modules;
try
{
    databaseSource = StartupConfiguration.Apply(builder, out modules);
}
catch (ConfigurationFailure error)
{
    BackendLogging.Invalid(builder, error);
    return 1;
}
builder.Host.UseSerilog((context, _, logger) => BackendLogging.Configure(logger, context.Configuration["LoggingOptions:Directory"] ?? "logs", context.HostingEnvironment.IsDevelopment()));
var endpoints = modules.Register(builder.Services).SelectMany(module => module.Endpoints).ToList();
builder.Services.AddFastEndpoints(endpoints);
builder.Services.OpenApiDocument(options =>
{
    options.DocumentName = "v1";
    options.Title = modules.Fields ? "AIIS Task" : "AIIS User";
    options.Version = "v1";
    options.EnableJWTBearerAuth = true;
    options.AutoTagPathSegmentIndex = 0;
    if (modules.Fields) options.ConfigureOpenApi = TaskOpenApi.Configure;
});
var app = builder.Build();
// 缺项时直接指定服务器回环地址，避免 HTTP_PORTS 回退为通配监听。
if (app.Configuration["Urls"] is null) app.Urls.Add("http://127.0.0.1:18108");
// 在路由匹配前仅为 v1 提供同源 GET 别名。
app.Use(async (context, next) =>
{
    if (HttpMethods.IsGet(context.Request.Method) && context.Request.Path == "/openapi.json")
        context.Request.Path = "/openapi/v1.json";
    if ((HttpMethods.IsPost(context.Request.Method) || HttpMethods.IsPut(context.Request.Method)) && context.Request.ContentType is null)
        context.Request.ContentType = "application/json";
    await next(context);
});
app.UseRouting();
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
app.MapGet("/health", () => Results.Ok(new { status = "alive" })).WithName("GetServiceHealth").WithTags("Service");
app.MapOpenApi("/openapi/{documentName}.json");
app.Lifetime.ApplicationStarted.Register(() => BackendLogging.Started(app, databaseSource));
app.Lifetime.ApplicationStopped.Register(() => app.Logger.LogInformation("{event}", "backend_stopped"));
try { await app.RunAsync(); }
catch (IOException)
{
    BackendLogging.Invalid(builder, new ConfigurationFailure("binding_failed", "Urls", "Listener"));
    return 1;
}
return 0;

public partial class Program { }

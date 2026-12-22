// 薄入口：配置/日志/静态模块/唯一 scoped Context；启动不连接或改变数据库。
using AIIS.Backend.app.Plan;
using AIIS.Backend.app.Plan.Persistence;
using AIIS.Backend.app.Plan.Services;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Modules;
using AIIS.Backend.Common.Serialization;
using AIIS.Backend.Configuration;
using AIIS.Backend.Infrastructure.Logging;
using AIIS.Backend.Infrastructure.Persistence;
using FastEndpoints;
using FastEndpoints.OpenApi;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Serilog;

WebApplicationBuilder builder;
try { builder = WebApplication.CreateBuilder(args); }
catch (Exception error) when (error is InvalidDataException or FormatException or IOException or UnauthorizedAccessException)
{
    // 原生 JSON 和 User Secrets 解析可能早于宿主、日志和环境就绪。
    BackendLogging.InvalidBootstrap();
    return 1;
}
string databaseSource;
try
{
    databaseSource = StartupConfiguration.Apply(builder);
}
catch (ConfigurationFailure error)
{
    BackendLogging.Invalid(builder, error);
    return 1;
}
builder.Services.AddBackendOptions(builder.Configuration);
builder.Host.UseSerilog((context, _, logger) => BackendLogging.Configure(logger, context.Configuration["LoggingOptions:Directory"] ?? "logs", context.HostingEnvironment.IsDevelopment()));
builder.Services.AddDbContext<PlanDbContext>((sp, options) =>
{
    var database = sp.GetRequiredService<IOptions<DatabaseOptions>>().Value;
    options.UseMySQL(database.EffectiveConnectionString(), mysql => mysql.CommandTimeout(database.CommandTimeoutSeconds));
});
builder.Services.AddScoped<PlanQueries>();
builder.Services.AddScoped<PlanService>();
builder.Services.AddFastEndpoints();
builder.Services.OpenApiDocument(options => { options.DocumentName = "v1"; options.Title = "AIIS Plan learning slice"; options.Version = "v1"; options.EnableJWTBearerAuth = false; options.ConfigureOpenApi = PlanOpenApi.Configure; });
var app = builder.Build();
// 缺项时直接指定服务器回环地址，避免 HTTP_PORTS 回退为通配监听。
if (app.Configuration["Urls"] is null) app.Urls.Add("http://127.0.0.1:18108");
// 在端点实例化之前触发既有 Options 校验，避免输出驱动异常或堆栈。
if (StartupConfiguration.InvalidKey(app) is { } key)
{
    BackendLogging.Invalid(builder, new ConfigurationFailure("database_configuration_invalid", key, databaseSource));
    await app.DisposeAsync();
    return 1;
}
var modules = ModuleRegistry.Validate([ModuleManifest.Define(app.Services.GetRequiredService<IOptions<PlanModuleOptions>>().Value.Enabled)]);
var endpoints = modules.SelectMany(x => x.Endpoints).ToHashSet();
// 在路由匹配前仅为 v1 提供同源 GET 别名。
app.Use(async (context, next) =>
{
    if (HttpMethods.IsGet(context.Request.Method) && context.Request.Path == "/openapi.json")
        context.Request.Path = "/openapi/v1.json";
    await next(context);
});
app.UseRouting();
app.UseMiddleware<ErrorBoundary>();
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
    options.Errors.ResponseBuilder = (errors, _, _) => AIIS.Backend.Common.Contracts.ApiError.From(new PlanException(422, "plan_invalid_request", errors.Select(e => new FieldError(e.PropertyName, "invalid_binding")).ToArray()));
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

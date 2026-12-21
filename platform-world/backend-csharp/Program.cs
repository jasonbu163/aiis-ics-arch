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

var builder = WebApplication.CreateBuilder(args);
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
// 在端点实例化之前触发既有 Options 校验，避免输出驱动异常或堆栈。
if (StartupConfiguration.InvalidKey(app) is { } key)
{
    app.Logger.LogError("{event} {errorKey} {configurationKey} {environment} {source}",
        "configuration_invalid", "database_configuration_invalid", key,
        app.Environment.EnvironmentName, app.Environment.IsDevelopment() ? "UserSecrets" : "EnvironmentVariables");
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
app.Lifetime.ApplicationStarted.Register(() => app.Logger.LogInformation("{event}", "backend_started"));
app.Lifetime.ApplicationStopped.Register(() => app.Logger.LogInformation("{event}", "backend_stopped"));
await app.RunAsync();
return 0;

public partial class Program { }

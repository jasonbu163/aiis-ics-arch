// 旧匿名 Plan 只由测试显式装配。正式 Program 无切回此宿主的开关。
using AIIS.Backend.app.Plan.Persistence;
using AIIS.Backend.app.Plan;
using AIIS.Backend.Infrastructure.Persistence;
using AIIS.Backend.app.Plan.Services;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Serialization;
using AIIS.Backend.Configuration;
using AIIS.Backend.Infrastructure.Logging;
using FastEndpoints;
using FastEndpoints.OpenApi;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Serilog;
namespace AIIS.Backend.Tests.Fixtures;

public sealed class ApiFactory(string? connection = null, string? logDirectory = null) : IAsyncDisposable
{
    private WebApplication? app;

    public HttpClient CreateClient()
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { ApplicationName = typeof(Program).Assembly.GetName().Name });
        builder.WebHost.UseTestServer();
        builder.Configuration["Database:ConnectionString"] = connection ?? "Server=127.0.0.1;Port=13388;Database=arch_be008_plan;User ID=arch_be008_app;Password=test-only-placeholder";
        builder.Host.UseSerilog((_, _, logger) => BackendLogging.Configure(logger,
            logDirectory ?? Directory.CreateTempSubdirectory("plan-logs-").FullName, true));
        builder.Services.AddBackendOptions(builder.Configuration);
        builder.Services.AddDbContext<PlanDbContext>((sp, options) =>
        {
            var database = sp.GetRequiredService<IOptions<DatabaseOptions>>().Value;
            options.UseMySQL(database.EffectiveConnectionString(), mysql => mysql.CommandTimeout(database.CommandTimeoutSeconds));
        });
        builder.Services.AddScoped<PlanQueries>();
        builder.Services.AddScoped<PlanService>();
        builder.Services.AddFastEndpoints(ModuleManifest.Define(true).Endpoints.ToList());
        builder.Services.OpenApiDocument(options =>
        {
            options.DocumentName = "v1";
            options.EnableJWTBearerAuth = false;
            options.ConfigureOpenApi = PlanOpenApi.Configure;
        });
        app = builder.Build();
        app.Use(async (context, next) =>
        {
            if (context.Request.Path == "/openapi.json") context.Request.Path = "/openapi/v1.json";
            await next(context);
        });
        app.UseRouting();
        app.UseMiddleware<ErrorBoundary>();
        app.UseFastEndpoints(options =>
        {
            options.Errors.StatusCode = 422;
            options.Errors.ResponseBuilder = (errors, _, _) => AIIS.Backend.Common.Contracts.ApiError.From(new PlanException(422, "plan_invalid_request", errors.Select(e => new FieldError(e.PropertyName, "invalid_binding")).ToArray()));
        });
        app.MapGet("/health", () => Results.Ok(new { status = "alive" })).WithName("GetServiceHealth").WithTags("Service");
        app.MapOpenApi("/openapi/{documentName}.json");
        app.StartAsync().GetAwaiter().GetResult();
        return app.GetTestClient();
    }

    public ValueTask DisposeAsync() => app?.DisposeAsync() ?? ValueTask.CompletedTask;
}

// 服务元信息与进程存活检查均不访问业务库。
using AIIS.Backend.Common.Modules;
using FastEndpoints;
namespace AIIS.Backend.app.Service;

public static class ModuleManifest
{
    public static ModuleDefinition Define() => new("service", true, [], ["GET /", "GET /health"],
        [typeof(Root), typeof(Health)], typeof(Root), typeof(Health));
}

public sealed class Root(IConfiguration config) : EndpointWithoutRequest<object>
{
    public override void Configure()
    {
        Get("/");
        AllowAnonymous();
        Description(o => o.Produces<object>(200).WithName("root__get").WithTags("Service").WithSummary("Root"), clearDefaults: true);
    }

    public override Task HandleAsync(CancellationToken ct) => Send.OkAsync(new
    {
        name = config["Service:Name"] ?? "AIIS",
        version = config["Service:Version"] ?? "1.0.0",
        description = config["Service:Description"] ?? "AIIS ICS Architecture Core Backend",
        docs = "/docs",
        health = "/health"
    }, ct);
}

public sealed class Health(IConfiguration config) : EndpointWithoutRequest<object>
{
    public override void Configure()
    {
        Get("/health");
        AllowAnonymous();
        Description(o => o.Produces<object>(200).WithName("health_check_health_get").WithTags("Service").WithSummary("Health Check"), clearDefaults: true);
    }

    public override Task HandleAsync(CancellationToken ct) => Send.OkAsync(new
    {
        status = "healthy",
        timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
        version = config["Service:Version"] ?? "1.0.0"
    }, ct);
}

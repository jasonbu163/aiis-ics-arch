// 无库验证：正式装配替换存储，禁止真实连接。
using System.Net.Http.Json;
using System.Security.Cryptography;
using AIIS.Backend.app.User;
using AIIS.Backend.Configuration;
using AIIS.Backend.Common.Auth;
using Microsoft.IdentityModel.Tokens;
using AIIS.Backend.Common.Errors;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Auth;

[TestClass]
public sealed class PersistentTests
{
    [TestMethod]
    public void MissingSharedStoreCannotFallBack()
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development" });
        builder.Configuration["Modules:Plan:Enabled"] = "false";
        var modules = TaskModules.Read(builder.Configuration, false);
        Assert.ThrowsExactly<ConfigurationFailure>(() => UserStartup.Register(builder, false, modules));
        Assert.IsFalse(builder.Services.Any(s => s.ServiceType == typeof(IAccountStore)));
    }

    private sealed class Failure : IAccountStore, IRevocations
    {
        public Task<bool> Contains(string jti, CancellationToken ct) => throw new IOException();
        public Task Revoke(string jti, DateTime expiresUtc, CancellationToken ct) => throw new IOException();
        public Task<Account?> Find(string username, CancellationToken ct) => throw new IOException();
    }

    [TestMethod]
    public async Task HealthyProcessDoesNotGuaranteeLogin()
    {
        // FastEndpoints 的进程级缓存留给 Plan 测试。只在 TestServer 装配认证服务和异常边界。
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development" });
        builder.WebHost.UseTestServer();
        builder.Services.AddSingleton(new UserPermissions("actions", "[]", "[]", _ => { }));
        ModuleManifest.AddSessions(builder.Services, new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32)),
            TimeProvider.System, shared: true);
        builder.Services.AddScoped<IRevocations, Failure>();
        builder.Services.AddScoped<IAccountStore, Failure>();
        await using var app = builder.Build();
        app.UseMiddleware<AuthenticationBoundary>();
        app.MapGet("/health", () => Results.Ok());
        app.MapPost("/api/v1/auth/login", (LoginInput body, AuthService service, CancellationToken ct) =>
            service.Login(body.Username, body.Password, ct));
        await app.StartAsync();
        using var client = app.GetTestClient();
        var response = await client.PostAsJsonAsync("/api/v1/auth/login", new { username = "test", password = Guid.NewGuid().ToString() });
        Assert.AreEqual(503, (int)response.StatusCode);
        Assert.AreEqual("auth_unavailable", (await response.Content.ReadFromJsonAsync<AuthDetail>())?.Detail);
        Assert.AreEqual(200, (int)(await client.GetAsync("/health")).StatusCode);
    }
}

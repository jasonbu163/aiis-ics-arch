// 无库验证：正式装配替换存储，禁止真实连接。
using System.Net.Http.Json;
using System.Security.Cryptography;
using AIIS.Backend.app.User;
using AIIS.Backend.Configuration;
using AIIS.Backend.Maintenance.Auth;
using AIIS.Backend.Infrastructure.Persistence;
using System.Text;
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
    public void FirstInstallRequiresTwoIndependentInventories()
    {
        var target = new AuthDatabase(
            $"Server=127.0.0.1;Port=3310;Database=aiis_csharp_auth_check_dev;User ID=be024_dev_schema;Password={Guid.NewGuid():N}",
            Guid.NewGuid(), "schema");
        string Answer(string query, int tables, int triggers)
        {
            var nonce = query.Split((char)39)[3];
            var row = $"{nonce}|{target.Database}|{target.Instance}|root@localhost|17|{tables}|0|{triggers}|0|0";
            return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(row)));
        }
        string before = "";
        AuthMaintenance.VerifyInventory(target, 17, true, query => before = Answer(query, 0, 0));
        Assert.ThrowsExactly<InvalidDataException>(() => AuthMaintenance.VerifyInventory(target, 17, true, _ => before));
        Assert.ThrowsExactly<InvalidDataException>(() => AuthMaintenance.VerifyInventory(target, 17, true, query => Answer(query, 0, 1)));
        Assert.ThrowsExactly<InvalidDataException>(() => AuthMaintenance.VerifyInventory(target, 17, false, query => Answer(query, 4, 1)));
        AuthMaintenance.VerifyInventory(target, 17, false, query => Answer(query, 4, 0));
    }

    private sealed class Failure : IAccountStore
    {
        public Task<Account?> Find(string username, CancellationToken ct) => throw new IOException();
    }

    [TestMethod]
    public async Task HealthyProcessDoesNotGuaranteeLogin()
    {
        // FastEndpoints 的进程级缓存留给 Plan 测试。只在 TestServer 装配认证服务和异常边界。
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development" });
        builder.WebHost.UseTestServer();
        var config = builder.Configuration;
        config["Modules:Plan:Enabled"] = "false";
        config["UserDatabase:ConnectionString"] =
            $"Server=127.0.0.1;Port=3310;Database=aiis_csharp_auth_check_dev;User ID=be024_dev_web;Password={Guid.NewGuid():N}";
        config["UserDatabase:InstanceId"] = Guid.NewGuid().ToString();
        config["Auth:SigningKeyBase64"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        config["Auth:PermissionMode"] = "actions";
        config["Auth:SupervisorPermissionsJson"] = config["Auth:OperatorPermissionsJson"] = "[]";
        UserStartup.Register(builder);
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

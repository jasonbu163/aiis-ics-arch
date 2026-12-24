// 内存宿主测试 Windows 静态分支及原业务边界，不连接数据库。
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Configuration;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class WindowsWebHostTests
{
    [TestMethod]
    public async Task OnlyHtmlNavigationUsesSpa()
    {
        var root = Directory.CreateTempSubdirectory("win017-").FullName;
        try
        {
            Directory.CreateDirectory(Path.Combine(root, "wwwroot", "assets"));
            File.WriteAllText(Path.Combine(root, "wwwroot", "index.html"), "SPA");
            File.WriteAllText(Path.Combine(root, "wwwroot", "assets", "main.js"), "APP");
            File.WriteAllText(Path.Combine(root, "wwwroot", "runtime.json"), "PRIVATE");
            var builder = WebApplication.CreateEmptyBuilder(new WebApplicationOptions { ContentRootPath = root });
            builder.Services.AddRouting();
            builder.WebHost.UseTestServer();
            builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
            builder.Services.AddAuthorization();
            await using var app = builder.Build();
            WindowsWebHost.Use(app, root);
            app.UseRouting();
            app.Use((c, next) => LocalBusinessBoundary.Invoke(c, next, false, true));
            app.UseAuthentication();
            app.UseAuthorization();
            app.MapGet("/", () => "SERVICE");
            app.MapGet("/health", () => "alive");
            app.MapGet("/ready", () => "ready");
            app.MapGet("/api/v1/auth/me", () => "PRIVATE").RequireAuthorization();
            await app.StartAsync();
            using var client = app.GetTestClient();
            Assert.AreEqual(404, (int)(await client.GetAsync("/plan/list")).StatusCode);
            client.DefaultRequestHeaders.Accept.ParseAdd("text/html");
            Assert.AreEqual("SPA", await client.GetStringAsync("/"));
            Assert.AreEqual("SPA", await client.GetStringAsync("/plan/list"));
            Assert.AreEqual("APP", await client.GetStringAsync("/assets/main.js"));
            Assert.AreEqual("alive", await client.GetStringAsync("/health"));
            Assert.AreEqual("ready", await client.GetStringAsync("/ready"));
            Assert.AreEqual(401, (int)(await client.GetAsync("/api/v1/auth/me")).StatusCode);
            foreach (var path in new[] { "/assets", "/assets/missing.js", "/assets/missing", "/runtime.json", "/assets/%2e%2e/runtime.json",
                         "/api/v1/unknown", "/docs", "/openapi.json", "/swagger", "/ready/missing", "/health/bad" })
                Assert.IsTrue((int)(await client.GetAsync(path)).StatusCode is 403 or 404, path);
            Assert.AreEqual(404, (int)(await client.PostAsync("/plan/list", null)).StatusCode);
            await app.StopAsync();
        }
        finally { Directory.Delete(root, true); }
    }

    [TestMethod]
    public void RequireExternalProductionConfiguration()
    {
        Assert.Throws<ArgumentException>(() => ContainerStartup.Validate(false, ""));
        Assert.Throws<ArgumentException>(() => ContainerStartup.Validate(false, Path.Combine(AppContext.BaseDirectory, "runtime.json")));
        Assert.Throws<ArgumentException>(() => ContainerStartup.EnvironmentName(false, "Development", "Development", []));
    }
}

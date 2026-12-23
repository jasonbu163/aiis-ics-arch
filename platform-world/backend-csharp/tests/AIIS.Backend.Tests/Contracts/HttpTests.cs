// 正式宿主启动错误脱敏和模块装配检查。
using System.Net;
using System.Text.Json;
using AIIS.Backend.Common.Modules;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Contracts;

[TestClass]
public sealed partial class HttpTests
{
    private static System.Diagnostics.ProcessStartInfo ApiProcess(out string url)
    {
        int port;
        using (var probe = new System.Net.Sockets.TcpListener(IPAddress.Loopback, 0))
        {
            probe.Start();
            port = ((IPEndPoint)probe.LocalEndpoint).Port;
        }
        url = $"http://127.0.0.1:{port}";
        string apiRoot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../"));
        string dotnet = Path.GetFullPath(Path.Combine(System.Runtime.InteropServices.RuntimeEnvironment.GetRuntimeDirectory(), "../../../dotnet"));
        string logs = Path.Combine(Path.GetTempPath(), "aiis-child-" + Guid.NewGuid().ToString("N"));
        var info = new System.Diagnostics.ProcessStartInfo(dotnet) { WorkingDirectory = apiRoot, RedirectStandardOutput = true, RedirectStandardError = true };
        info.ArgumentList.Add(typeof(Program).Assembly.Location);
        info.Environment.Clear();
        info.Environment["APPDATA"] = logs;
        info.Environment["TMPDIR"] = Path.GetTempPath();
        info.Environment["Urls"] = url;
        info.Environment["LoggingOptions__Directory"] = logs;
        info.Environment["DOTNET_GENERATE_ASPNET_CERTIFICATE"] = "false";
        return info;
    }

    [TestMethod]
    public void ModuleMetadataRejectsInvalidComposition()
    {
        var one = new ModuleDefinition("one", true, [], ["GET /one"], [], typeof(object), typeof(object));
        Assert.Throws<InvalidOperationException>(() => ModuleRegistry.Validate([one, one]));
        Assert.Throws<InvalidOperationException>(() => ModuleRegistry.Validate([one with { Dependencies = ["missing"] }]));
        Assert.Throws<InvalidOperationException>(() => ModuleRegistry.Validate([one, one with { Id = "two" }]));
    }
    [TestMethod]
    [DataRow("", "Production")]
    [DataRow("Password=leak-marker;invalid", "Development")]
    public async Task MissingConnectionFailsWithoutSecretLeak(string connection, string environment)
    {
        var info = ApiProcess(out _);
        info.Environment["DOTNET_ENVIRONMENT"] = environment;
        info.Environment["Database__ConnectionString"] = connection;
        using var process = System.Diagnostics.Process.Start(info)!;
        var stdout = process.StandardOutput.ReadToEndAsync();
        var stderr = process.StandardError.ReadToEndAsync();
        try { await process.WaitForExitAsync().WaitAsync(TimeSpan.FromSeconds(15)); }
        finally { if (!process.HasExited) { process.Kill(true); await process.WaitForExitAsync(); } }
        Assert.AreEqual(1, process.ExitCode);
        Assert.AreEqual("", await stderr);
        string line = (await stdout).Trim();
        Assert.Contains("user_required", line);
        Assert.Contains(environment, line);
        Assert.DoesNotContain("Password", line);
        Assert.DoesNotContain("leak-marker", line);
        if (environment == "Production")
        {
            using var json = JsonDocument.Parse(line);
            Assert.AreEqual("configuration_invalid", json.RootElement.GetProperty("event").GetString());
        }
        else Assert.StartsWith("[ERR] configuration_invalid", line);
    }
}

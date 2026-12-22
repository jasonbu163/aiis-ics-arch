// 在任何 WebApplicationFactory 创建之前隔离测试宿主的原生 User Secrets。
using AIIS.Backend.Configuration;
using MySql.Data.MySqlClient;
using System.Reflection;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration.UserSecrets;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class NativeConfigurationTests
{
    private const string Id = "aiis-ics-arch-backend-dotnet-dev";
    private static readonly string Store = Directory.CreateTempSubdirectory("aiis-secrets-").FullName;

    [TestMethod]
    [DataRow("", 3306)]
    [DataRow("Port=1;", 1)]
    [DataRow("Port=65535;", 65535)]
    [DataRow("Port=0;", 0)]
    [DataRow("Port=65536;", 0)]
    [DataRow("Port=;", 0)]
    [DataRow("pOrT=   ;", 0)]
    [DataRow("Port='';", 0)]
    [DataRow("Port=3306;Port=;", 0)]
    [DataRow("Port=;Port=1234;", 1234)]
    public void DatabasePortUsesEffectiveValue(string port, int expected)
    {
        var options = new DatabaseOptions
        {
            ConnectionString = $"Server=127.0.0.1;{port}Database=test;User ID=test;Password='demo;Port=0;# $';"
        };
        Assert.AreEqual(expected != 0, DatabaseOptions.Valid(options));
        if (expected != 0)
            Assert.AreEqual((uint)expected, new MySqlConnectionStringBuilder(options.EffectiveConnectionString()).Port);
    }

    [AssemblyInitialize]
    public static void Isolate(TestContext context) => Environment.SetEnvironmentVariable("APPDATA", Store);

    [TestMethod]
    public void NativePrecedenceAndEnvironment()
    {
        var assembly = typeof(Program).Assembly;
        Assert.AreEqual(Id, assembly.GetCustomAttribute<UserSecretsIdAttribute>()?.UserSecretsId);
        string file = PathHelper.GetSecretsPathFromSecretsId(Id);
        Assert.IsTrue(Path.GetFullPath(file).StartsWith(Store + Path.DirectorySeparatorChar, StringComparison.Ordinal));
        Directory.CreateDirectory(Path.GetDirectoryName(file)!);
        string key = "NativeProbe" + Guid.NewGuid().ToString("N");
        string value = "space # $ ; \"quoted\"";
        string root = Directory.CreateTempSubdirectory("aiis-settings-").FullName;
        void Set(string path, string text) => File.WriteAllText(path, JsonSerializer.Serialize(new Dictionary<string,string> { [key] = text }));
        string? Read(string environment, params string[] args)
        {
            var builder = WebApplication.CreateBuilder(new WebApplicationOptions
            {
                ApplicationName = assembly.GetName().Name, ContentRootPath = root, EnvironmentName = environment, Args = args
            });
            return builder.Configuration[key];
        }
        Set(Path.Combine(root, "appsettings.json"), "base");
        Set(Path.Combine(root, "appsettings.Development.json"), "dev");
        Assert.AreEqual("dev", Read("Development"));
        Set(file, value);
        Assert.AreEqual(value, Read("Development"));
        Assert.AreEqual("base", Read("Production"));
        Assert.AreEqual("base", Read("Staging"));
        try
        {
            Environment.SetEnvironmentVariable(key, "env");
            Assert.AreEqual("env", Read("Development"));
            Assert.AreEqual("cli", Read("Development", $"--{key}=cli"));
            Assert.AreEqual("", Read("Development", $"--{key}="));
        }
        finally { Environment.SetEnvironmentVariable(key, null); }
    }
}

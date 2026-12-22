// 原生 URLs 必须全部指向合法的本机 HTTP 回环地址。
using AIIS.Backend.Configuration;
using AIIS.Backend.Infrastructure.Logging;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class StartupAddressTests
{
    [TestMethod]
    public void MultipleLoopbackUrls()
    {
        const string urls = "http://127.0.0.1:18108;http://127.0.0.1:28108";
        Assert.AreEqual(urls, ConfigurationSources.CheckUrls(urls, "CommandLine"));
    }

    [TestMethod]
    [DataRow("https://127.0.0.1:80")]
    [DataRow("http://0.0.0.0:18108")]
    [DataRow("http://127.0.0.1:80;http://*:80")]
    [DataRow("http://user@127.0.0.1")]
    [DataRow("http://127.0.0.1/path")]
    [DataRow("http://127.0.0.1?x")]
    [DataRow("http://127.0.0.1#x")]
    [DataRow("http://127.0.0.1:65536")]
    [DataRow("http://127.0.0.1:0")]
    [DataRow("http://127.0.0.1:80;")]
    [DataRow("")]
    public void RejectInvalidUrls(string value) =>
        Assert.Throws<ConfigurationFailure>(() => ConfigurationSources.CheckUrls(value, "CommandLine"));

    [TestMethod]
    public void MissingUrlAndExplicitNullDiffer()
    {
        using var config = new ConfigurationManager();
        Assert.IsNull(ConfigurationSources.Native(config, "Urls"));
        config.AddInMemoryCollection(new Dictionary<string, string?> { ["Urls"] = null });
        Assert.AreEqual("", ConfigurationSources.Native(config, "Urls"));
        config.AddInMemoryCollection(new Dictionary<string, string?> { ["Urls"] = "http://127.0.0.1:18108" });
        Assert.AreEqual("http://127.0.0.1:18108", ConfigurationSources.Native(config, "Urls"));
    }

    [TestMethod]
    [DataRow("Modules:Plan:Enabled", "invalid")]
    [DataRow("Modules:Plan:Enabled", null)]
    [DataRow("Database:ConnectionTimeoutSeconds", null)]
    [DataRow("Database:CommandTimeoutSeconds", " ")]
    public void NativeBindingFailsBeforeHostStart(string key, string? value)
    {
        using var config = new ConfigurationManager();
        config.AddInMemoryCollection(new Dictionary<string, string?> { [key] = value });
        var error = Assert.Throws<ConfigurationFailure>(() => StartupConfiguration.ValidateNative(config));
        Assert.AreEqual(key, error.Key);
    }

    [TestMethod]
    public void RejectUnusableLogDirectories()
    {
        foreach (var path in new[] { "", "  ", typeof(Program).Assembly.Location })
        {
            var error = Assert.Throws<ConfigurationFailure>(() => BackendLogging.ValidateDirectory(path));
            Assert.AreEqual("log_directory_invalid", error.Code);
        }
    }
}

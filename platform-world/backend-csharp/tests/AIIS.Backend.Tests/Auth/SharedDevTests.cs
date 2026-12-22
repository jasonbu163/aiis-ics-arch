// 无库验证共享目标、身份材料和撤销命名空间，合成密钥只存在于进程内。
using System.Security.Cryptography;
using AIIS.Backend.Configuration;
using AIIS.Backend.Infrastructure.Auth;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Auth;

[TestClass]
public sealed class SharedDevTests
{
    [TestMethod]
    public void RejectFallbackAndOverrides()
    {
        var config = new ConfigurationManager();
        Assert.IsFalse(SharedDevStartup.Selected(config));
        config["SharedDev:AllowLogoutInsert"] = "true";
        Assert.ThrowsExactly<ConfigurationFailure>(() => SharedDevStartup.Selected(config));
        config["Modules:User:Store"] = "SharedDev";
        Assert.ThrowsExactly<ConfigurationFailure>(() => SharedDevStartup.Selected(config));
        config["Modules:User:Enabled"] = "true";
        Assert.IsTrue(SharedDevStartup.Selected(config));
        config.AddInMemoryCollection(new Dictionary<string, string?> { ["Modules:User:Store"] = "other" });
        Assert.ThrowsExactly<ConfigurationFailure>(() => SharedDevStartup.Selected(config));
    }

    [TestMethod]
    public void TargetAndMarker()
    {
        var key = RandomNumberGenerator.GetBytes(32);
        var instance = Guid.NewGuid();
        var raw = $"Server=127.0.0.1;Port=3325;Database=be025_dev;User ID=be025_dev_ro;Password={Guid.NewGuid():N}";
        SharedDatabase Target(string input, string isolation = "Development") =>
            new(input, "be025_dev", "be025_dev_ro", instance, isolation, false, key);
        foreach (var bad in new[] { raw + ";UID=root", raw + ";SslMode=None", "Server=localhost;" + raw,
            raw.Replace("127.0.0.1", "localhost"), raw.Replace("3325", "3326"), raw.Replace("3325", "3307") })
            Assert.ThrowsExactly<ArgumentException>(() => Target(bad));
        Assert.ThrowsExactly<ArgumentException>(() => Target(raw, "None"));
        var db = Target(raw);
        var now = DateTime.Today;
        var marker = db.Bind(1, "A", now, "BC");
        Assert.IsTrue(marker != db.Bind(1, "a", now, "BC") && marker != db.Bind(1, "A", now, "Bc") &&
            marker != db.Bind(2, "A", now, "BC") && marker != db.Bind(1, "A", now.AddSeconds(1), "BC"));
        var realShape = raw.Replace("3325", "3307").Replace("be025_dev", "synthetic");
        var other = new SharedDatabase(realShape, "synthetic", "synthetic_ro", instance, "None", false, key);
        Assert.IsTrue(marker != other.Bind(1, "A", now, "BC"));
        Assert.IsTrue(marker != new SharedDatabase(raw, "be025_dev", "be025_dev_ro", Guid.NewGuid(),
            "Development", false, key).Bind(1, "A", now, "BC"));
    }

    [TestMethod]
    public void SharedNamespace()
    {
        var id = Guid.NewGuid().ToString();
        Assert.IsTrue(SessionTokens.SharedJti("pw-cs-" + id));
        Assert.IsFalse(SessionTokens.SharedJti(id));
        Assert.IsFalse(SessionTokens.SharedJti("PW-CS-" + id));
        Assert.IsFalse(SessionTokens.SharedJti("pw-cs-" + Guid.Empty));
    }
}

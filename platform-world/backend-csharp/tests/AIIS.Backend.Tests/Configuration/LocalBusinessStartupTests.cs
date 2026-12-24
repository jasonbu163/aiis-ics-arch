// 验证本机启动拒绝混源及不安全的文件，不接触个人 HOME。
using System.Text;
using System.Text.Json.Nodes;
using AIIS.Backend.Configuration;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class LocalBusinessStartupTests
{
    [TestMethod]
    public void DailyRequiresExplicitTerminal()
    {
        Assert.IsFalse(LocalBusinessStartup.Daily([], false));
        Assert.IsTrue(LocalBusinessStartup.Daily(["--local-mode=daily"], false));
        Assert.Throws<ArgumentException>(() => LocalBusinessStartup.Daily(["--local-mode=daily"], true));
        Assert.Throws<ArgumentException>(() => LocalBusinessStartup.Daily(["--local-check=true"], false));
        Assert.Throws<ArgumentException>(() => LocalBusinessStartup.Daily(["--local-mode=daily","--local-mode=daily"], false));
    }

    [TestMethod]
    public void DuplicateOrForeignKeysFailEvenAtEqualValues()
    {
        var payload = JsonNode.Parse("""{"base":{"Auth:PermissionMode":"actions"}}""")!.AsObject();
        var config = new ConfigurationManager();
        config.AddJsonStream(new MemoryStream(Encoding.UTF8.GetBytes(
            """{"SharedDev:Isolation":"LocalBusinessDevelopment","Auth:PermissionMode":"actions"}""")));
        LocalBusinessStartup.Validate(config, payload);
        config.AddInMemoryCollection(new Dictionary<string,string?> { ["Auth:PermissionMode"] = "actions" });
        Assert.Throws<ArgumentException>(() => LocalBusinessStartup.Validate(config, payload));
    }

    [TestMethod]
    public void PrivateFileRejectsOpenPermissionsAndLinks()
    {
        if (!OperatingSystem.IsMacOS() || System.Runtime.InteropServices.RuntimeInformation.ProcessArchitecture != System.Runtime.InteropServices.Architecture.Arm64)
            Assert.Inconclusive("Darwin arm64 only");
        var home = Directory.CreateTempSubdirectory();
        try
        {
            var path = Path.Combine(home.FullName,"synthetic");
            File.WriteAllText(path, "{}");
            if (OperatingSystem.IsMacOS()) File.SetUnixFileMode(path, UnixFileMode.UserRead | UnixFileMode.UserWrite);
            Assert.AreEqual(2, LocalPrivateFile.Read(path, privateRoot: home.FullName).Length);
            File.CreateSymbolicLink(path + ".link", path);
            Assert.Throws<UnauthorizedAccessException>(() => LocalPrivateFile.Read(path + ".link"));
            if (OperatingSystem.IsMacOS()) File.SetUnixFileMode(path, UnixFileMode.UserRead | UnixFileMode.OtherRead);
            Assert.Throws<UnauthorizedAccessException>(() => LocalPrivateFile.Read(path));
        }
        finally { home.Delete(true); }
    }
}

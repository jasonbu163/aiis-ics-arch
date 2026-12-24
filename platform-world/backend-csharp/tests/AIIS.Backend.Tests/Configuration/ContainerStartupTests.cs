// 无库测试。环境名、监听和混源必须在创建宿主前拒绝。
using AIIS.Backend.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class ContainerStartupTests
{
    [TestMethod]
    public void ExplicitModeAndMarker()
    {
        Assert.AreEqual("Development", ContainerStartup.EnvironmentName(true, "Development", "Development", []));
        Assert.AreEqual("Production", ContainerStartup.EnvironmentName(false, "Production", "Production", []));
        Assert.Throws<ArgumentException>(() => ContainerStartup.EnvironmentName(true, null, "Production", []));
        Assert.Throws<ArgumentException>(() => ContainerStartup.EnvironmentName(true, "Development", "Production", []));
        Assert.Throws<ArgumentException>(() => ContainerStartup.EnvironmentName(false, "Development", "Development", []));
        Assert.Throws<ArgumentException>(() => ContainerStartup.Validate(true, "runtime.json"));
        Assert.Throws<ArgumentException>(() => ContainerStartup.Validate(false, "runtime.json"));
    }

    [TestMethod]
    [DataRow("URLS")]
    [DataRow("ASPNETCORE_HTTP_PORTS")]
    [DataRow("DOTNET_HTTPS_PORTS")]
    [DataRow("Kestrel__Endpoints__Second__Url")]
    [DataRow("AUTH__PermissionMode")]
    [DataRow("Runtime__Database")]
    [DataRow("DOTNET_SharedDev__ServerUuid")]
    [DataRow("ASPNETCORE_Auth__OperatorPermissionsJson")]
    [DataRow("Modules__User__Enabled")]
    public void RejectMixedSource(string key) =>
        Assert.Throws<ArgumentException>(() => ContainerStartup.EnvironmentName(true, "Production", "Production", [key]));
}

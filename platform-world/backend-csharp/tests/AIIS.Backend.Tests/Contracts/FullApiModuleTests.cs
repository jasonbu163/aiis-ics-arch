// 模块、权限和目标三者一致，旧隔离入口不能装配全量业务。
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Configuration;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Contracts;

[TestClass]
public sealed class FullApiModuleTests
{
    [TestMethod]
    [DataRow("Project")]
    [DataRow("Service")]
    [DataRow("SystemDictionary")]
    [DataRow("UserManagement")]
    [DataRow("Scheduling")]
    [DataRow("Quality")]
    [DataRow("ControlAgent")]
    [DataRow("SchemaMaintenance")]
    [DataRow("Observation")]
    [DataRow("Acquisition")]
    [DataRow("Maintenance")]
    public void RequiresDedicatedIsolation(string name)
    {
        var config = new ConfigurationManager();
        Assert.IsFalse(TaskModules.Read(config, true).Full);
        config[$"Modules:{name}:Enabled"] = "true";
        foreach (var target in new[] { "None", "TaskPlanDevelopment", "TaskPlanVerification" })
        {
            config["SharedDev:Isolation"] = target;
            Assert.ThrowsExactly<ConfigurationFailure>(() => TaskModules.Read(config, true));
        }
        foreach (var target in new[] { "FullApiDevelopment", "FullApiVerification" })
        {
            config["SharedDev:Isolation"] = target;
            Assert.ThrowsExactly<ConfigurationFailure>(() => TaskModules.Read(config, false));
            var modules = TaskModules.Read(config, true);
            Assert.IsTrue(modules.Full);
            Assert.AreEqual(2, modules.Register(new ServiceCollection()).Count);
        }
    }

    [TestMethod]
    public void EnergyRequiresObservation()
    {
        var config = new ConfigurationManager
        {
            ["SharedDev:Isolation"] = "FullApiDevelopment",
            ["Modules:Energy:Enabled"] = "true"
        };
        Assert.ThrowsExactly<ConfigurationFailure>(() => TaskModules.Read(config, true));
        config["Modules:Observation:Enabled"] = "true";
        Assert.AreEqual(3, TaskModules.Read(config, true).Register(new ServiceCollection()).Count);
    }

    [TestMethod]
    public void OnlyActionsDeriveRead()
    {
        var config = new ConfigurationManager
        {
            ["SharedDev:Isolation"] = "FullApiDevelopment",
            ["Modules:Scheduling:Enabled"] = "true",
            ["Modules:SystemDictionary:Enabled"] = "true",
            ["Modules:Maintenance:Enabled"] = "true"
        };
        var modules = TaskModules.Read(config, true);
        const string legacy = """["scheduling.config","system-dict","auxiliary"]""";
        const string actions = """["scheduling.config","system.dictionary.write","maintenance.stop_records.write","user.write"]""";
        var old = new UserPermissions("legacy", legacy, legacy, x => Assert.Fail(x), modules);
        var current = new UserPermissions("actions", actions, actions, x => Assert.Fail(x), modules);
        Assert.AreEqual("scheduling.read", old.Denied("operator", "scheduling.read", false));
        Assert.IsNull(current.Denied("operator", "scheduling.read", false));
        Assert.AreEqual("user.write", current.Denied("operator", "system", true));
        Assert.AreEqual("maintenance.records.read", current.Denied("operator", "maintenance", false));
        Assert.IsNull(current.Denied("operator", "auxiliary", true));
        Assert.IsNull(old.Denied("operator", "system-dict", true));
        Assert.IsNull(current.Denied("operator", "system-dict", false));
        Assert.ThrowsExactly<ArgumentException>(() => new UserPermissions("actions", """["other.read"]""", "[]", x => Assert.Fail(x), modules));
        config["Modules:Scheduling:Adopted"] = "1";
        Assert.ThrowsExactly<ConfigurationFailure>(() => TaskModules.Read(config, true));
    }
}

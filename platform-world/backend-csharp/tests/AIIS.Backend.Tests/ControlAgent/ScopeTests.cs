// 自测授权目录不包含实际设备动作。
using Microsoft.VisualStudio.TestTools.UnitTesting;
using AIIS.Backend.app.ControlAgent;
using System.Text.Json;
namespace AIIS.Backend.Tests.ControlAgent;

[TestClass]
public sealed class ScopeTests
{
    [TestMethod]
    public void OnlySelfTest()
    {
        var registry=new ControlAgentService().Scopes();
        var item=JsonSerializer.SerializeToElement(registry.Items.Single());
        Assert.AreEqual("authorization.self_test",registry.DefaultScope);
        Assert.AreEqual(registry.DefaultScope,item.GetProperty("actionScope").GetString());
        Assert.IsTrue(item.GetProperty("requiresGateToken").GetBoolean());
    }
}

[TestClass]
public sealed class GateBoundaryTests
{
    [TestMethod]
    public void SimulatedDatetimeZeroCarryAndExpiry()
    {
        var date=new DateTime(2027,1,1,0,0,0,DateTimeKind.Utc);
        static DateTime SimulateColumn(DateTime t)=>new((t.Ticks+TimeSpan.TicksPerSecond/2)/TimeSpan.TicksPerSecond*TimeSpan.TicksPerSecond,DateTimeKind.Utc);
        var expiry=SimulateColumn(date.AddMilliseconds(-500));
        Assert.AreEqual(date,expiry);
        Assert.AreEqual(date.AddSeconds(-1),SimulateColumn(date.AddMilliseconds(-500).AddMicroseconds(-1)));
        Assert.AreEqual("2027-01-01T00:00:00Z",ControlAgentService.Protocol(expiry));
        Assert.IsTrue(ControlAgentService.ValidAt(expiry,date.AddTicks(-1)));
        Assert.IsFalse(ControlAgentService.ValidAt(expiry,date));
        Assert.IsFalse(ControlAgentService.ValidAt(expiry,date.AddTicks(1)));
        Assert.AreEqual("2027-01-01T00:05:00.123456Z",ControlAgentService.Protocol(date.AddSeconds(300).AddMicroseconds(123456)));
    }
}

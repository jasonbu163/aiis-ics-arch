// 对照跨端规范化、事件身份和严格时间边界。
using Microsoft.VisualStudio.TestTools.UnitTesting;
using AIIS.Backend.app.Observation;
using System.Text.Json.Nodes;
using static AIIS.Backend.app.Observation.ObservationService;
namespace AIIS.Backend.Tests.Observation;

[TestClass]
public sealed class ObservationTests
{
    [TestMethod]
    public void TimestampAndTask()
    {
        Assert.AreEqual(new DateTime(2027,1,1),Stamp("2026-12-31T16:00:00.0000000Z"));
        Assert.Throws<ObservationError>(()=>Stamp("2026-12-31T16:00:00.0000001Z"));
        Assert.Throws<ObservationError>(()=>Stamp("2026-12-31T16:00:00"));
        Assert.AreEqual("T-01",TaskNo(" t-01 "));
        Assert.Throws<ObservationError>(()=>TaskNo("非法"));
    }

    [TestMethod]
    public void StableIdentityAndDigestInput()
    {
        Assert.AreEqual("obsreg_ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f",Storage("abc"));
        Assert.AreEqual("""{"a":0,"b":12.25,"c":"测试"}""",Canonical(JsonNode.Parse("""{"c":"测试","b":1225e-2,"a":-0.0}""")));
    }
}

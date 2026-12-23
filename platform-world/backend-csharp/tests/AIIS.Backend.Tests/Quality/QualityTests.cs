// 质量合同的无库边界与统计回归。
using Microsoft.VisualStudio.TestTools.UnitTesting;
using AIIS.Backend.app.Quality;
using AIIS.Backend.Common.Errors;
using System.Text.Json;
using System.Text.Json.Nodes;
namespace AIIS.Backend.Tests.Quality;

[TestClass]
public sealed class QualityTests
{
    [TestMethod]
    public void FieldAndItemGuards()
    {
        var fields = Rules.Normalize([], JsonNode.Parse("""[{"name":"a_X","type":"number","labels":{"zh-CN":"测试","en-US":"A"}}]""")!.AsArray());
        var patch = JsonNode.Parse("""{"a_X":1.1234}""")!.AsObject();
        Rules.Validate(patch, fields, false);
        Assert.Throws<TaskFailure>(() => Rules.Validate(patch, fields, true));
        patch["a_X"] = 1.12345m;
        Assert.Throws<TaskFailure>(() => Rules.Validate(patch, fields, false));
        Assert.Throws<TaskFailure>(() => Rules.Normalize(fields, []));
        patch["a_X"] = 0.1234m;
        fields[0]!["enabled"] = false;
        Assert.Throws<TaskFailure>(() => Rules.Validate(patch, fields, false));
    }

    [TestMethod]
    public void TimeBoundsAndTaskKey()
    {
        const string same = "?createdFrom=2026-12-21T02:00:00Z&createdTo=2026-12-21T10:00:00%2B08:00";
        Assert.Throws<TaskFailure>(() => QualityEndpoint.Filters(same, true));
        Assert.Throws<TaskFailure>(() => QualityEndpoint.Filters(same + "&endInclusive=true", false));
        var filter = QualityEndpoint.Filters(same + "&endInclusive=true", true);
        Assert.AreEqual(new DateTime(2026, 12, 21, 10, 0, 0), filter["createdFrom"]!.GetValue<DateTime>());
        Assert.AreEqual("A-B", Rules.TaskNo(" a-b "));
        Assert.Throws<TaskFailure>(() => Rules.TaskNo("a/b"));
    }

    [TestMethod]
    public void Spc()
    {
        var empty = JsonSerializer.SerializeToElement(SpcService.Stats("thickness", [], 5));
        Assert.AreEqual("2.5000", empty.GetProperty("ucl").GetString());
        Measurement[] data = [new(1, "A", null, "2.4000", "", null, false), new(2, "B", null, "2.6000", "", null, true)];
        var stats = JsonSerializer.SerializeToElement(SpcService.Stats("thickness", data, 2));
        Assert.AreEqual("50.000", stats.GetProperty("defectRate").GetString());
        Assert.AreEqual("2.8760", stats.GetProperty("ucl").GetString());
        Assert.AreEqual("0.1000", stats.GetProperty("sigma").GetString());
        var baseline = JsonSerializer.SerializeToElement(SpcService.Stats("thickness", [data[0] with { Value = "9.4321" }, data[1] with { Value = "1.1234" }], 2));
        Assert.AreEqual("4.1544", baseline.GetProperty("sigma").GetString());
        Assert.AreEqual("5.2778", baseline.GetProperty("mean").GetString());
    }
}

// 无库核对日期上界以及正式、隐藏字典路由共用的写入规则。
using System.Text.Json;
using AIIS.Backend.app.Quality;
using AIIS.Backend.app.SystemDictionary;
using AIIS.Backend.app.User.Management;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace AIIS.Backend.Tests.Foundation;

[TestClass]
public sealed class DictionaryAndSpcTests
{
    [TestMethod]
    [DataRow("2024-02-29", "2024-03-01")]
    [DataRow("20261223", "2026-12-24")]
    [DataRow("2026-W52-3", "2026-12-24")]
    [DataRow("2026-12-31", "2027-01-01")]
    [DataRow("9999-12-31", null)]
    [DataRow("2026-02-29", null)]
    [DataRow("2026-12-23 00:05:06", null)]
    [DataRow("bad", null)]
    [DataRow(null, null)]
    public void DateUpperBound(string? input, string? exclusive) =>
        Assert.AreEqual(exclusive, SpcService.NextDate(input));

    [TestMethod]
    public void InvalidDateComparisonIsRedacted()
    {
        var before = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        var failure = SpcService.InvalidDateComparison();
        var body = JsonSerializer.SerializeToElement(failure.Payload);
        Assert.AreEqual(500, failure.Status);
        Assert.AreEqual(4, body.EnumerateObject().Count());
        Assert.AreEqual(500, body.GetProperty("code").GetInt32());
        Assert.AreEqual("服务器内部错误", body.GetProperty("message").GetString());
        Assert.AreEqual("服务器内部错误，请稍后重试", body.GetProperty("detail").GetString());
        var stamp = body.GetProperty("timestamp").GetInt64();
        Assert.IsTrue(stamp >= before && stamp <= DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
    }

    [TestMethod]
    public void OmissionAndNullAreDifferent()
    {
        var patch = DictionaryInput.Read(JsonSerializer.SerializeToElement(new { description = (string?)null }), false, true);
        Assert.AreEqual(1, patch.Count);
        Assert.IsNull(patch["description"]);
        var invalid = JsonSerializer.SerializeToElement(new { dict_name = (string?)null, status = new string('a', 21) });
        var error = Assert.Throws<FoundationFailure>(() => DictionaryInput.Read(invalid, false, true));
        Assert.AreEqual(422, error.Status);
        Assert.AreEqual(2, JsonSerializer.SerializeToElement(error.Payload).GetProperty("detail").GetArrayLength());
    }

    [TestMethod]
    public void ItemBoundaries()
    {
        var value = string.Concat(Enumerable.Repeat("🧪", 100));
        var input = JsonSerializer.SerializeToElement(new { dictId = int.MaxValue, label = value, value, sort = int.MinValue });
        Assert.AreEqual(value, DictionaryInput.Read(input, true, false)["label"]);
        foreach (var invalid in new[] { """{"sort":-2147483649}""", """{"sort":2147483648}""", """{"sort":null}""" })
        {
            var item = JsonSerializer.Deserialize<JsonElement>(invalid);
            Assert.Throws<FoundationFailure>(() => DictionaryInput.Read(item, true, true));
        }
    }
}

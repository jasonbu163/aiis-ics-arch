// QA1 返工：验证解析、跨字段范围及路由声明顺序，不依赖数据库。
using System.Numerics;
using System.Text.Json;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.app.ControlAgent;
using AIIS.Backend.app.SystemDictionary;
using AIIS.Backend.app.Project;
using AIIS.Backend.app.Quality;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Foundation;

[TestClass]
public sealed class RepairFoundationValidationTests
{
    static JsonElement Detail(FoundationFailure e)
    {
        Assert.AreEqual(422, e.Status);
        return JsonSerializer.SerializeToElement(e.Payload).GetProperty("detail");
    }

    [TestMethod]
    [DataRow("0", "1", "page")]
    [DataRow("-1", "101", "page")]
    [DataRow("1", "-1", "page_size")]
    [DataRow("0", "-1", "page_size")]
    [DataRow("x", "-1", "page,page_size")]
    [DataRow("0", "x", "page_size")]
    [DataRow("bad", "bad", "page,page_size")]
    [DataRow("0", null, "page")]
    public void DictionaryBoundaries(string page, string? size, string keys)
    {
        var detail = Detail(Assert.Throws<FoundationFailure>(() => Dictionaries.Paging(k => k == "page" ? page : size)));
        Assert.AreEqual(keys, string.Join(",", detail.EnumerateArray().Select(e => e.GetProperty("loc")[1].GetString())));
        foreach (var item in detail.EnumerateArray())
        {
            var isPage = item.GetProperty("loc")[1].GetString() == "page";
            Assert.AreEqual(isPage ? page : size, item.GetProperty("input").GetString());
            if (item.GetProperty("type").GetString() == "greater_than_equal")
                Assert.AreEqual(isPage ? 1 : 0, item.GetProperty("ctx").GetProperty("ge").GetInt32());
        }
    }

    [TestMethod]
    public void PageSizeZeroAndLexicalForms()
    {
        foreach (var p in new[] { "-1", "0", "1" })
            CollectionAssert.AreEqual(new BigInteger[] { long.Parse(p), 0 }, Dictionaries.Paging(k => k == "page" ? p : "0"));
        CollectionAssert.AreEqual(new BigInteger[] { 1, 101 }, Dictionaries.Paging(k => k == "page" ? "1.0" : "1_01"));
        CollectionAssert.AreEqual(new BigInteger[] { 1, 20 }, Dictionaries.Paging(_ => null));
        CollectionAssert.AreEqual(new BigInteger[] { 0, 100 }, ListProjects.Paging(_ => null));
        CollectionAssert.AreEqual(new BigInteger[] { 0, 0 }, ListProjects.Paging(_ => "0.0"));
        var errors = Detail(Assert.Throws<FoundationFailure>(() => ListProjects.Paging(_ => "-1")));
        Assert.AreEqual("skip", errors[0].GetProperty("loc")[1].GetString());
        Assert.AreEqual("limit", errors[1].GetProperty("loc")[1].GetString());
        Assert.Throws<FoundationFailure>(() => ListProjects.Paging(k => k == "skip" ? "-1" : "0"));
        Assert.AreEqual(10, QualityEndpoint.Filters("?page=x&page=1_0&pageSize=2.0", true)["page"]!.GetValue<int>());
    }

    [TestMethod]
    public async Task GateRejectsAllFieldsBeforeStorage()
    {
        var gate = new ControlAgentService();
        foreach (var json in new[] { "{}", """{"operatorUserId":null,"operatorUsername":null,"actionScope":null,"resourceId":null,"payloadHash":null}""" })
        {
            var body = JsonSerializer.Deserialize<JsonElement>(json);
            var error = await Assert.ThrowsAsync<FoundationFailure>(() => gate.Verify(null!, "", body));
            var list = Detail(error);
            Assert.AreEqual(5, list.GetArrayLength());
            Assert.AreEqual(json == "{}" ? "missing" : "int_type", list[0].GetProperty("type").GetString());
            Assert.AreEqual("payloadHash", list[4].GetProperty("loc")[1].GetString());
        }
    }

    [TestMethod]
    public void WidePagingPreservesSignAndMagnitude()
    {
        const string raw = "9223372036854775809";
        var big = BigInteger.Parse(raw);
        Assert.IsFalse(AIIS.Backend.Common.Errors.ApiInput.Integer(raw, out _));
        CollectionAssert.AreEqual(new BigInteger[] { big, 0 }, Dictionaries.Paging(k => k == "page" ? raw : "0"));
        CollectionAssert.AreEqual(new BigInteger[] { big, big }, ListProjects.Paging(_ => raw + ".0"));
        var error = Detail(Assert.Throws<FoundationFailure>(() => ListProjects.Paging(_ => "-" + raw)));
        Assert.AreEqual(2, error.GetArrayLength());
        Assert.AreEqual("greater_than_equal", error[0].GetProperty("type").GetString());
        var page = Dictionaries.Paging(k => k == "page" ? raw : "3");
        Assert.IsTrue((page[0] - 1) * page[1] > ulong.MaxValue);
    }

    [TestMethod]
    [DataRow("payloadHash")]
    [DataRow("payload_hash")]
    public async Task InvalidGateDigestIsNotReflected(string field)
    {
        var body = JsonSerializer.SerializeToElement(new Dictionary<string, string> { [field] = new string('z', 161) });
        var error = await Assert.ThrowsAsync<FoundationFailure>(() => new ControlAgentService().Verify(null!, "", body));
        var list = Detail(error);
        Assert.IsFalse(list.GetRawText().Contains("zzzz", StringComparison.Ordinal));
        Assert.AreEqual(field, list[4].GetProperty("loc")[1].GetString());
        Assert.AreEqual(JsonValueKind.Null, list[4].GetProperty("input").ValueKind);
    }

    [TestMethod]
    public void ProjectDateAndErrorOrder()
    {
        var doc = JsonSerializer.Deserialize<JsonElement>("""{"name":null,"description":1,"status":false,"startDate":"2026-02-30","endDate":{},"owner":1}""");
        var list = Detail(Assert.Throws<FoundationFailure>(() => CreateProject.Values(doc)));
        Assert.AreEqual("name,description,status,startDate,endDate,owner", string.Join(",", list.EnumerateArray().Select(e => e.GetProperty("loc")[1].GetString())));
        Assert.AreEqual("day value is outside expected range", list[3].GetProperty("ctx").GetProperty("error").GetString());
        Assert.AreEqual("datetime_type", list[4].GetProperty("type").GetString());
        Assert.AreEqual(new DateTime(2026, 1, 1, 3, 0, 0), FoundationInput.LocalTime("2026-01-01T10:00:00+15:00"));
    }
}

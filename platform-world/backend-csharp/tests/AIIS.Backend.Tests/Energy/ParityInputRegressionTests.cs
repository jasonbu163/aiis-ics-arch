// QA1 的输入绑定与异常边界回归。仅读取内存请求，不启动宿主。
using Microsoft.AspNetCore.Http;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using System.Text;
using System.Text.Json;
using AIIS.Backend.Common.Errors;
using J = AIIS.Backend.app.Energy;
using E = AIIS.Backend.app.Scheduling;
using G = AIIS.Backend.app.Maintenance;
using H = AIIS.Backend.app.Acquisition;
namespace AIIS.Backend.Tests.Energy;

[TestClass]
public sealed class ParityInputRegressionTests
{
    private static HttpRequest Request(string query)
    {
        var r = new DefaultHttpContext().Request;
        r.QueryString = new QueryString(query);
        return r;
    }

    [TestMethod]
    public void LatestRejectsIncompleteScopeBeforeOpeningDatabase()
    {
        Assert.Throws<H.Failure>(() => H.AcquisitionService.ValidateQuery("latest", []));
        var q = new Dictionary<string, string> { ["plcId"] = "P" };
        Assert.Throws<H.Failure>(() => H.AcquisitionService.ValidateQuery("latest", q));
        foreach (var bad in new[] { "0", "65536", "1.5", "1e2", "1__2" })
        {
            q["dbNumber"] = bad;
            Assert.Throws<H.Failure>(() => H.AcquisitionService.ValidateQuery("latest", q));
        }
        q["dbNumber"] = "1_0";
        H.AcquisitionService.ValidateQuery("latest", q);
        Assert.AreEqual("10", q["dbNumber"]);
        H.AcquisitionService.ValidateQuery("browse", []);
    }

    [TestMethod]
    [DataRow(32)]
    [DataRow(33)]
    [DataRow(39)]
    [DataRow(51)]
    [DataRow(60)]
    [DataRow(61)]
    [DataRow(62)]
    [DataRow(65)]
    public async Task EnergyJsonLocationBeforeParameters(int number)
    {
        var r = Request("");
        r.ContentType = "application/json";
        r.Body = new MemoryStream(Encoding.UTF8.GetBytes("{"));
        var error = await Assert.ThrowsAsync<ApiJsonException>(() =>
            J.Input.Read(J.ModuleManifest.Operations.Single(o => o.Number == number), r, "", "integration", default));
        Assert.AreEqual(1, error.Position);
    }

    [TestMethod]
    public async Task QueryIntegerAndErrors()
    {
        var r = Request("?page=1_0&pageSize=2.0");
        var g = G.ModuleManifest.Operations.Single(o => o.Path == "/api/v1/integration/maintenance/fault-logs" && o.Method == "GET");
        var e = E.ModuleManifest.Operations.Single(o => o.Name == "public_records");
        var j = J.ModuleManifest.Operations.Single(o => o.Number == 64);
        var input = await J.Input.Read(j, r, "", "integration", default);
        Assert.AreEqual(10, input.Page);
        Assert.AreEqual(2, input.Size);
        Assert.AreEqual(10, G.Inputs.Parse(g, r, default).Query["page"]);
        E.RequestFields.Parse(e, r, default);
        var invalid = Request("?page=1e2&pageSize=2.1");
        Assert.Throws<G.Rejected>(() => G.Inputs.Parse(g, invalid, default));
        Assert.AreEqual(2, Assert.Throws<E.RequestIssues>(() => E.RequestFields.Parse(e, invalid, default)).Detail.Count);
        var failure = await Assert.ThrowsAsync<J.Invalid>(() => J.Input.Read(j, invalid, "", "integration", default));
        var issues = JsonSerializer.SerializeToElement(failure.Detail);
        Assert.AreEqual(2, issues.GetArrayLength());
        Assert.AreEqual("page", issues[0].GetProperty("loc")[1].GetString());
        Assert.AreEqual("pageSize", issues[1].GetProperty("loc")[1].GetString());
    }
}

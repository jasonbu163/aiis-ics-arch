// 能源纯规则及请求绑定，真实交叉读写由专属共库脚本完成。
using System.Text;
using System.Text.Json.Nodes;
using AIIS.Backend.app.Energy;
using Microsoft.AspNetCore.Http;
using Microsoft.OpenApi;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using static AIIS.Backend.app.Energy.EnergyStore;
namespace AIIS.Backend.Tests.Energy;

[TestClass]
public sealed class EnergyTests
{
    [TestMethod]
    public void Documents()
    {
        var doc=OpenApiDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"app","Energy","Contract.json"))).Document!;
        Assert.AreEqual(44,doc.Paths.Sum(x=>x.Value.Operations!.Count));
        Assert.AreEqual(4,ModuleManifest.Operations.Count(o=>o.Alias!=null));
        foreach(var o in ModuleManifest.Operations)Assert.AreEqual(o.Id,doc.Paths[o.Path].Operations![new HttpMethod(o.Method)].OperationId);
    }
    [TestMethod]
    public void PriceAndTime()
    {
        Assert.AreEqual(999999.9999m,Exact("999999.99990000000"));
        Assert.AreEqual(0.0001m,Exact("1E-4"));
        foreach(var invalid in new[]{"999999.99991","0.00001","-1","1.000000000000000000000000000000000000001","NaN","1e500"})
            Assert.Throws<Invalid>(()=>Exact(invalid));
        Assert.AreEqual("2026-01-02T00:00:00.123456+08:00",Values.Stamp(Values.Time("2026-01-01T16:00:00.123456Z")));
        Assert.Throws<Invalid>(()=>Values.Time("2026-01-01T16:00:00.1234561Z"));
        Assert.Throws<Invalid>(()=>Values.Time("2026-01-01T16:00:00+08:60"));
    }
    [TestMethod]
    public void DigestInput()
    {
        var body=JsonNode.Parse("""{"中文":"计量","metric":{"a":0.0300,"b":3.4e2,"n":-0}}""");
        Assert.AreEqual("""{"metric":{"a":0.03,"b":340,"n":0},"中文":"计量"}""",Canonical(body));
        Assert.AreEqual("A-12",Values.TaskNumber(" a-12 "));
        Assert.Throws<Invalid>(()=>Values.SourceKey("unsafe/id"));
        Assert.Throws<Invalid>(()=>Values.Id("key "));
    }
    [TestMethod]
    public void Boundaries()
    {
        var a=new DateTime(2026,1,1);var b=a.AddMinutes(1);
        var rules=JsonNode.Parse("""{"continuityConfirmed":true,"maxGapSeconds":60}""")!.AsObject();
        var first=new ReadingAt(a,null,null,true,1);var last=new ReadingAt(b,null,null,true,4);
        Assert.AreEqual(3,(int)Total("cumulative","kWh",[first,last],a,b,rules).Amount!.Value);
        Assert.AreEqual("boundary_missing",Total("cumulative","kWh",[last],a,b,rules).Reason);
        Assert.AreEqual("counter_decreased",Total("cumulative","kWh",[first,last with {Number=0}],a,b,rules).Reason);
        Assert.AreEqual("same_time_conflict",Total("cumulative","kWh",[first,last,last with {Number=3}],a,b,rules).Reason);
        Assert.AreEqual("continuity_unknown",Total("cumulative","kWh",[first,last],a,b,new()).Reason);
        var interval=last with {Start=a,End=b};
        Assert.AreEqual("interval_overlap",Total("interval","kWh",[interval,interval],a,b,rules).Reason);
        Assert.AreEqual("interval_gap",Total("interval","kWh",[],a,b,rules).Reason);
        Assert.AreEqual("instantaneous_not_usage",Total("instantaneous","kW",[last],a,b,rules).Reason);
    }
    [TestMethod]
    public async System.Threading.Tasks.Task Binding()
    {
        static async Task<Input> Read(int n,string raw,string query="")
        {
            var request=new DefaultHttpContext().Request;
            request.Body=new MemoryStream(Encoding.UTF8.GetBytes(raw));
            request.ContentType="application/json";request.QueryString=new(query);
            request.RouteValues["curveGroupKey"]="test";
            return await Input.Read(ModuleManifest.Operations.Single(x=>x.Number==n),request,"admin","trial",default);
        }
        var entry=await Read(40,"""{"groupKey":"g","nameZh":"组","nameEn":"Group"}""");
        Assert.AreEqual(true,entry.Body.Data()["enabled"]);
        Assert.AreEqual(0L,entry.Body.Data()["sortOrder"]);
        var patch=await Read(29,"""{"titleEn":"Trial"}""");
        Assert.AreEqual(1,patch.Body.Count);
        var price=await Read(65,"""{"items":{"power_meter":{"price":"0.004"}}}""");
        Assert.AreEqual("0.004",price.Body["items"]!["power_meter"]!["price"]!.ToString());
        var item=await Read(62,"""{"itemKey":"Tariff","nameEn":"Electricity"}""");
        Assert.AreEqual(true,item.Body.Data()["enabled"]);
        await Assert.ThrowsAsync<Invalid>(()=>Read(40,"""{"groupKey":"g"}"""));
        await Assert.ThrowsAsync<Invalid>(()=>Read(56,new string(' ',65537)));
        await Assert.ThrowsAsync<Invalid>(()=>Read(55,"","?taskNo=abc"));
        await Assert.ThrowsAsync<Invalid>(()=>Read(56,"""{"items":{},"items":{}}"""));
        await Assert.ThrowsAsync<Invalid>(()=>Read(56,"""{"x":[[[[[[[[[[[[]]]]]]]]]]]]}"""));
        await Assert.ThrowsAsync<Invalid>(()=>Read(64,"","?date=2026-03-01&date=2026-03-02"));
        var group=await Read(34,"""{"nameEn":" Team "}""","?groupKey=Team");
        Assert.AreEqual("Team",group.Body.Str("nameEn"));
        Assert.AreEqual(1,group.Body.Count);
        await Assert.ThrowsAsync<Invalid>(()=>Read(34,"""{"nameZh":"  "}""","?groupKey=Team"));
    }
}

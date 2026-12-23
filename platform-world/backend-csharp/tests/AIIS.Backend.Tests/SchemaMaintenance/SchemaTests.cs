// 内存模拟最终维护边界。无数据库连接，不执行任何结构操作。
using Microsoft.VisualStudio.TestTools.UnitTesting;
using AIIS.Backend.app.SchemaMaintenance;
using AIIS.Backend.app.User.Management;
using System.Text.Json;
using static AIIS.Backend.app.SchemaMaintenance.SchemaMaintenanceService;
namespace AIIS.Backend.Tests.SchemaMaintenance;

[TestClass]
public sealed class SchemaTests
{
    private static readonly SchemaIdentity Target=new("test",1,"test");
    private static Task<string[]> After()=>Task.FromResult(Models);

    [TestMethod]
    [DataRow("initialize")]
    [DataRow("upgrade")]
    public async Task SimulateFinalBoundary(string action)
    {
        var before=Models.Skip(1).ToArray();
        string[] Simulated(SchemaIdentity target,string[] missing)
        {
            if(target!=Target)throw new InvalidOperationException();
            return missing;
        }
        var result=await Evaluate(action,Target,before,After,Simulated);
        var data=JsonSerializer.SerializeToElement(result.Data);
        Assert.AreEqual(Models[0],data.GetProperty("createdTables")[0].GetString());
        Assert.AreEqual(0,data.GetProperty("missingTablesAfter").GetArrayLength());
        var empty=await Evaluate(action,Target,Models,After,RejectMissing);
        Assert.AreEqual(0,JsonSerializer.SerializeToElement(empty.Data).GetProperty("createdTables").GetArrayLength());
        var error=await Assert.ThrowsAsync<FoundationFailure>(()=>Evaluate(action,Target,before,After,RejectMissing));
        Assert.AreEqual(200,error.Status);
        Assert.AreEqual("schema_maintenance_action_failed",JsonSerializer.SerializeToElement(error.Payload).GetProperty("errorCode").GetString());
        await Assert.ThrowsAsync<InvalidOperationException>(()=>Evaluate(action,Target with {Database="other"},before,After,Simulated));
        await Assert.ThrowsAsync<FoundationFailure>(()=>Evaluate(action,Target,before,()=>Task.FromResult(before),Simulated));
        await Assert.ThrowsAsync<InvalidOperationException>(()=>Evaluate(action,Target,before,After,(_,_)=>throw new InvalidOperationException()));
    }

    [TestMethod]
    public async Task StatusNeverInvokesBoundary()
    {
        Assert.AreEqual(76,Models.Distinct().Count());
        var status=await Evaluate("status",Target,[],()=>throw new InvalidOperationException(),(_,_)=>throw new InvalidOperationException());
        Assert.AreEqual(76,JsonSerializer.SerializeToElement(status.Data).GetProperty("missingTables").GetArrayLength());
    }
}

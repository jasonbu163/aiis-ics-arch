// 只验证维保合同与纯规则，实际表及锁由隔离联调覆盖。
using System.Text.Json;
using AIIS.Backend.app.Maintenance;
using Microsoft.AspNetCore.Http;
using Microsoft.OpenApi;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using static AIIS.Backend.app.Maintenance.RecordKind;
using Data = System.Collections.Generic.Dictionary<string, object?>;
namespace AIIS.Backend.Tests.Maintenance;

[TestClass]
public sealed class RecordTests
{
    private static readonly DateOnly Today = new(2026, 12, 23);
    private static Inputs Parse(Operation op, string json = "{}", string query = "")
    {
        var request = new DefaultHttpContext().Request;
        request.QueryString = new(query);
        foreach (var key in new[] { "id", "code", "equipmentCode", "taskNo", "lineCode" }) request.RouteValues[key] = key == "id" ? "1" : "code";
        return Inputs.Parse(op, request, JsonSerializer.Deserialize<JsonElement>(json));
    }

    [TestMethod]
    public void Surface()
    {
        var module = ModuleManifest.Define();
        Assert.AreEqual(57, module.Routes.Distinct().Count());
        Assert.AreEqual(39, module.Endpoints.Distinct().Count());
        Assert.AreEqual(19, ModuleManifest.Operations.Count(op => op.Public));
        var document = OpenApiDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "app", "Maintenance", "Contract.json"))).Document!;
        document.Components!.Schemas!.Clear();
        ModuleManifest.Describe(document);
        foreach (var op in ModuleManifest.Operations)
        {
            Assert.AreEqual(op.Name, document.Paths[op.Path].Operations![new HttpMethod(op.Method)].OperationId);
            var query = op.Config ? "?recordType=stop-records" : "";
            if (op.Method is "PUT" or "POST")
            {
                try { Parse(op, query: query); }
                catch (Rejected) { }
            }
            else Parse(op, query: query);
        }
    }

    [TestMethod]
    public void Dates()
    {
        Assert.AreEqual("pending", Schedule(null, 1, Today, false).Status);
        foreach (var (days, status) in new[] { (-1, "overdue"), (0, "warning"), (7, "warning"), (8, "normal") })
            Assert.AreEqual(status, Schedule(Today.AddDays(days), 0, Today, true).Status);
        Assert.Throws<Rejected>(() => Schedule(DateOnly.MaxValue, 1, Today, true));
        Assert.AreEqual("pending", Schedule(DateOnly.MaxValue, 1, Today, false).Status);
        Assert.AreEqual("daily", Log.Normalize("routine"));
        Assert.AreEqual("qualityIssue", Stop.Normalize("quality_issue"));
        Assert.IsTrue(Stop.Storage("coilChange").Contains("换辊"));
    }

    [TestMethod]
    public void TimeAndPermissions()
    {
        var op = ModuleManifest.Operations.Single(o => o.Group == "stop-records" && o.Public && o.Method == "POST");
        var input = Parse(op, """{"taskNo":" job ","lineCode":" L ","startTime":"2026-12-22T16:00:00Z"}""");
        Assert.AreEqual("JOB", input.Body["taskNo"]);
        Assert.AreEqual("L", input.Body["lineCode"]);
        Assert.AreEqual(Today.ToDateTime(default), input.Body["startTime"]);
        Assert.Throws<Rejected>(() => Parse(op, """{"lineCode":"A","startTime":"2026-01-01T00:00:00"}"""));
        Assert.Throws<Rejected>(() => Parse(op, """{"lineCode":"A","startTime":"2026-01-01T00:00:00Z","source":"web"}"""));
        var row = new Data(input.Body) { ["updatedAt"] = Today.ToDateTime(default), ["endTime"] = Today.ToDateTime(default) };
        var result = RecordService.Output(Stop, row, Today, null);
        Assert.AreEqual("completed", result["status"]);
        Assert.AreEqual("2026-12-23T00:00:00+08:00", result["updatedAt"]);
    }

    [TestMethod]
    public void MaintenanceScheduleHandlesOmittedAndNullInputs()
    {
        foreach (Data row in new Data[] { new(), new() { ["lastDate"] = Today },
            new() { ["cycleDays"] = 7 }, new() { ["lastDate"] = null, ["cycleDays"] = null } })
        {
            var result = RecordService.Output(Log, row, Today, null);
            Assert.AreEqual("pending", result["status"]);
            Assert.IsNull(result["nextDate"]);
            Assert.AreEqual(row.GetValueOrDefault("cycleDays"), result["cycleDays"]);
            Assert.AreEqual(row.GetValueOrDefault("lastDate"), result["lastDate"]);
        }
        var scheduled = RecordService.Output(Log, new() { ["lastDate"] = Today, ["cycleDays"] = 7 }, Today, null);
        Assert.AreEqual(Today.AddDays(7), scheduled["nextDate"]);
        Assert.AreEqual("warning", scheduled["status"]);
    }

    [TestMethod]
    public void Fields()
    {
        var op = ModuleManifest.Operations.Single(o => o.Group == "field-configs" && o.Method == "PUT");
        var changes = Parse(op, """{"fields":[{"fieldKey":"reasonX","labelZh":"原因","labelEn":"Reason","valueType":"boolean","required":true}]}""", "?recordType=fault-logs");
        var fields = (List<Data>)changes.Body["fields"]!;
        Assert.Throws<Rejected>(() => RecordService.ValidateItems(fields, [], false, true));
        var items = new Dictionary<string, JsonElement> { { "reasonX", JsonSerializer.SerializeToElement(false) } };
        RecordService.ValidateItems(fields, items, false, true);
        Assert.Throws<Rejected>(() => RecordService.ValidateItems(fields, items, true, true));
        Assert.Throws<Rejected>(() => Parse(op, """{"fields":[{}]}""", "?recordType=fault-logs"));
    }
}

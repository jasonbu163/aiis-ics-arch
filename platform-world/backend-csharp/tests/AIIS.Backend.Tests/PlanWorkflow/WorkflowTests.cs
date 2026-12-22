// 正式计划无库合同。事务、跨端与运行路由另验。
using System.Text.Json;
using AIIS.Backend.app.Plan.Workflow;
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.Common.Errors;
using Microsoft.AspNetCore.Http;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using Rules = AIIS.Backend.app.Plan.Workflow.Domain;
using Manifest = AIIS.Backend.app.Plan.Workflow.ModuleManifest;
namespace AIIS.Backend.Tests.PlanWorkflow;

[TestClass]
public sealed class WorkflowTests
{
    private static readonly FieldDefinition Weight = new("shared_sync", 1, "weight", "number", "重量", "Weight",
        null, true, true, true, true, false, "automated", true, true, null, null);
    private static readonly DateTime Now = new DateTime(2026, 12, 22).AddTicks(1234560);
    private static PlanInput Input(string raw) => Validators.Body(JsonSerializer.Deserialize<JsonElement>(raw));
    private static PlanQuery Query(string raw, bool human = true)
    {
        var context = new DefaultHttpContext();
        context.Request.QueryString = new QueryString(raw);
        return Validators.Query(context.Request, human);
    }

    [TestMethod]
    public void ExplicitSurface()
    {
        var module = Manifest.Define();
        Assert.AreEqual(11, module.Routes.Distinct().Count());
        Assert.IsFalse(module.Routes.Contains("POST /api/v1/plans"));
        CollectionAssert.AreEqual(new[] { "user", "task" }, module.Dependencies.ToArray());
    }

    [TestMethod]
    public void RawPrecision()
    {
        foreach (var (token, expected) in new[] { ("-0.000005", "-0.00001"), ("0.000004999999", "0"),
            ("9999999999.999994999999", "9999999999.99999"), ("1.23000000000000000", "1.23"),
            ("5e-6", "0.00001"), ("0e-300", "0"), ("-5e-12", "0") })
            Assert.AreEqual(expected, Rules.DecimalValue(token, "item"));
        foreach (var value in new[] { "9999999999.999995", "-1e10", "1e-13", "1e999999999999", "1.0000000000001" })
            Assert.Throws<TaskFailure>(() => Rules.DecimalValue(value, "item"));
    }

    [TestMethod]
    public void StrictShape()
    {
        foreach (var extra in new[] { "\"priority\":true", "\"priority\":1.0", "\"priority\":11", "\"items\":[]",
            "\"fieldConfigVersion\":0", "\"productionStatus\":null", "\"backfillExisting\":1", "\"TaskNo\":\"b\"" })
            Assert.Throws<TaskFailure>(() => Input("{\"taskNo\":\"A\"," + extra + "}"));
        Assert.AreEqual("NO-1", Validators.Number(" no-1 "));
        Assert.Throws<TaskFailure>(() => Validators.Number("ſ"));
        Assert.Throws<TaskFailure>(() => Validators.Number(new string('a', 51)));
        Assert.IsFalse(Input("""{"taskNo":"A","fieldConfigVersion":null}""").HasRemark);
    }

    [TestMethod]
    public void QueryTimeAndDefaults()
    {
        var q = Query("?createdFrom=2026-12-21T16:00:00.123456Z&createdTo=2026-12-22T00:00:00,123456%2B0800&endInclusive=true");
        Assert.AreEqual(Now, q.Start);
        Assert.AreEqual(Now, q.End);
        Assert.IsTrue(q.Inclusive);
        Assert.AreEqual(20, q.Size);
        Assert.AreEqual(1m, q.Page);
        Assert.AreEqual(18446744073709551616m, Query("?page=18446744073709551616&pageSize=1").Page);
        Assert.IsFalse(q.Ascending);
        Assert.IsFalse(Query("?endInclusive=unknown", false).Inclusive);
        Assert.AreEqual("B", Query("?taskno=a&taskNo=A&taskNo=B&TaskNo=c").TaskNo);
        foreach (var value in new[] { "?createdFrom=2026-12-22T01:00:00", "?createdTo=2026-12-22T01:00:00.1234567Z",
            "?page=0", "?pageSize=101", "?sortOrder=ASC", "?endInclusive=unknown" })
            Assert.Throws<TaskFailure>(() => Query(value));
    }

    [TestMethod]
    public void MergeAndBackfill()
    {
        var p = new PerformanceRow("TARGET", "running", new() { ["01"] = "2" });
        var create = Input("""{"taskNo":"A","backfillExisting":true,"remark":"x"}""");
        var (row, outcome) = Rules.Apply(create, null, p, [Weight], true, Now);
        Assert.AreEqual("created", outcome);
        Assert.IsNull(row.Target);
        Assert.AreEqual("running", row.Status);
        Assert.AreEqual("2", row.Shared["01"]);
        Assert.AreEqual(5, row.Priority);
        var (same, unchanged) = Rules.Apply(Input("""{"taskNo":"A","items":{}}"""), row, p, [Weight], true, Now.AddDays(1));
        Assert.AreEqual("unchanged", unchanged);
        Assert.AreSame(row, same);
        var clear = Input("""{"taskNo":"A","remark":null,"items":{"weight":null}}""");
        var (updated, change) = Rules.Apply(clear, row, p, [Weight], true, Now.AddMinutes(1));
        Assert.AreEqual("updated", change);
        Assert.IsNull(updated.Remark);
        Assert.AreEqual(0, updated.Shared.Count);
        Assert.IsNull(Rules.Wire(updated, [Weight]).Items["weight"]);
        Assert.AreEqual("2026-12-22T00:00:00.123456+08:00", Rules.Wire(updated, [Weight]).CreatedAt);
        Assert.AreEqual(0, Rules.Apply(clear with { Backfill = true }, null, p, [Weight], true, Now).Row.Shared.Count);
        Assert.Throws<TaskFailure>(() => Rules.Apply(create, row, p, [Weight], true, Now));
        Assert.Throws<TaskFailure>(() => Rules.Apply(create with { Target = "other" }, null, p, [Weight], true, Now));
    }

    [TestMethod]
    public void SlotsAndWriter()
    {
        var input = Input("""{"taskNo":"A","items":{"weight":9999999999.999994999999}}""");
        var locked = Weight with { PlanEditable = false };
        Assert.Throws<TaskFailure>(() => Rules.Apply(input, null, null, [locked], true, Now));
        Assert.Throws<TaskFailure>(() => Rules.Apply(input, null, null, [Weight with { Enabled = false }], false, Now));
        Assert.Throws<TaskFailure>(() => Rules.Apply(input, null, null, [Weight with { Type = "boolean" }], false, Now));
        var row = Rules.Apply(input, null, null, [locked], false, Now).Row;
        Assert.AreEqual(9999999999.99999m, Rules.Wire(row, [Weight]).Items["weight"]);
    }
}

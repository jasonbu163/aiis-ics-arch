// 无库复核原版实绩部分写入和计划同步。跨端 HTTP、事务及权限另验。
using System.Text.Json;
using AIIS.Backend.app.Performance;
using AIIS.Backend.app.Plan.Workflow;
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.Common.Errors;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Performance;

[TestClass]
public sealed class PerformanceTests
{
    private static readonly DateTime Now = new(2026, 12, 22);
    private static readonly FieldDefinition Product = new("shared_sync", 1, "product", "string", "产品", "Product",
        null, true, true, false, true, false, "order_snapshot", true, true, null, null);
    private static readonly FieldDefinition[] Fields =
    [
        Product,
        Product with { SlotNo = 2, Name = "length", Type = "number", PerformanceOwner = "snapshot_auto", SyncEnabled = true },
        Product with { SlotNo = 3, Name = "checked", Type = "boolean", PerformanceOwner = "manual",
            SyncEnabled = true, PerformanceEditable = true },
        Product with { Scope = "performance_local", Name = "local", PerformanceOwner = "automated" }
    ];

    private static PlanRow Plan => new(1, "JOB", "Demo", "new", 5, null, Now, Now,
        new() { ["01"] = "first", ["02"] = "12" }, []);
    private static Input Parse(string raw, bool human = false) => Input.Parse(JsonSerializer.Deserialize<JsonElement>(raw), human);
    private static Change Apply(string raw, Change? before = null, bool human = false) =>
        PerformanceRules.Apply(Parse(raw, human), before?.Row, before == null ? Plan : before.Plan,
            Fields, before?.Row.Updated.AddMinutes(1) ?? Now);

    [TestMethod]
    public void RouteAndQuerySurface()
    {
        var module = AIIS.Backend.app.Performance.ModuleManifest.Define();
        Assert.AreEqual(8, module.Routes.Distinct().Count());
        Assert.AreEqual(8, module.Endpoints.Distinct().Count());
        Assert.IsTrue(module.Routes.Contains("GET /api/v1/integration/performances/by-task/{taskNo}"));
        Assert.IsTrue(module.Routes.Contains("POST /api/v1/performances/{id}/actions/supplement-plan"));
        Assert.IsFalse(module.Routes.Contains("GET /api/v1/performances/by-task/{taskNo}"));
        var request = new Microsoft.AspNetCore.Http.DefaultHttpContext().Request;
        var raw = "?createdTo=2026-12-22T00:00:00.000001%2B08:00";
        request.QueryString = new(raw);
        Assert.IsFalse(Validators.Query(request, true).Inclusive);
        request.QueryString = new(raw + "&endInclusive=true&pageSize=100");
        var query = Validators.Query(request, true);
        Assert.IsTrue(query.Inclusive);
        Assert.AreEqual(Now.AddTicks(10), query.End);
        Assert.AreEqual(100, query.Size);
        request.QueryString = new("?pageSize=101");
        Assert.Throws<TaskFailure>(() => Validators.Query(request, true));
    }

    [TestMethod]
    public void SnapshotReopenAndReplay()
    {
        var first = Apply("""
            {"taskNo":"JOB","productionStatus":"completed","completedAt":"2026-11-18T02:01:02.012345Z",
             "observedAt":"2026-11-18T02:01:02.012345Z","items":{"length":12.123455,"local":"0001"}}
            """);
        Assert.AreEqual("created", first.Outcome);
        Assert.AreEqual("Demo", first.Row.Target);
        Assert.AreEqual("12.12346", first.Plan!.Shared["02"]);
        Assert.AreEqual("0001", first.Row.Local["01"]);
        CollectionAssert.AreEqual(new[] { "length" }, first.Sync.FieldsChanged);
        var wire = JsonSerializer.SerializeToElement(PerformanceRules.Wire(first.Row, Fields, true));
        Assert.AreEqual("2026-11-18T10:01:02.012345+08:00", wire.GetProperty("lastObservedAt").GetString());
        first.Plan.Shared["01"] = "second";
        var reopen = Apply("""{"taskNo":"JOB"}""", first);
        Assert.AreEqual("running", reopen.Row.Status);
        Assert.AreEqual("running", reopen.Plan!.Status);
        Assert.IsTrue(reopen.Sync.StatusChanged);
        Assert.AreEqual(first.Row.Completed, reopen.Row.Completed);
        Assert.AreEqual(first.Row.Observed, reopen.Row.Observed);
        Assert.AreEqual("first", reopen.Row.Shared["01"]);
        var replay = Apply("""{"taskNo":"JOB","observationSeq":1}""", reopen);
        Assert.AreEqual("unchanged", replay.Outcome);
        Assert.AreEqual("unchanged", replay.Sync.Outcome);
        Assert.AreSame(reopen.Row, replay.Row);
        var zero = Apply("""{"taskNo":"JOB","items":{"length":-0.000004}}""", replay);
        Assert.IsNull(zero.Row.Observed);
        Assert.AreEqual("0", zero.Plan!.Shared["02"]);
    }

    [TestMethod]
    public void ManualPatchAndRepair()
    {
        var first = Apply("""{"taskNo":"JOB","productionStatus":"completed","remark":"old"}""");
        var edited = Apply("""{"taskNo":"JOB","items":{"checked":false},"remark":null}""", first, true);
        Assert.AreEqual("false", edited.Plan!.Shared["03"]);
        Assert.IsNull(edited.Row.Remark);
        Assert.AreEqual("completed", edited.Row.Status);
        edited.Plan.Shared.Remove("03");
        var repair = Apply("""{"taskNo":"JOB","items":{"checked":false}}""", edited, true);
        Assert.AreEqual("unchanged", repair.Outcome);
        Assert.AreEqual("synced", repair.Sync.Outcome);
        var cleared = Apply("""{"taskNo":"JOB","items":{"checked":null}}""", repair, true);
        Assert.IsFalse(cleared.Plan!.Shared.ContainsKey("03"));
        Assert.IsFalse(cleared.Row.Shared.ContainsKey("03"));
    }

    [TestMethod]
    public void MissingPlanAndConflicts()
    {
        var change = PerformanceRules.Apply(Parse("""{"taskNo":"JOB"}"""), null, null, Fields, Now);
        Assert.AreEqual("no_plan", change.Sync.Reason);
        Assert.AreEqual("skipped", change.Sync.Outcome);
        Assert.AreEqual("task.not_found", Assert.Throws<TaskFailure>(() => Apply("""{"taskNo":"JOB"}""", null, true)).Message);
        Assert.AreEqual("task.target_conflict", Assert.Throws<TaskFailure>(() => Apply("""{"taskNo":"JOB","targetKey":"other"}""")).Message);
        Assert.AreEqual("task.forbidden", Assert.Throws<TaskFailure>(() => Apply("""{"taskNo":"JOB","items":{"checked":true}}""")).Message);
        Assert.AreEqual("task.forbidden", Assert.Throws<TaskFailure>(() => Apply("""{"taskNo":"JOB","items":{"length":1}}""", change, true)).Message);
    }

    [TestMethod]
    public void StrictMetadata()
    {
        foreach (var pair in new[] { "\"productionStatus\":null", "\"productionStatus\":\"Running\"", "\"observationSeq\":false",
            "\"observationSeq\":0", "\"observationSeq\":9007199254740992", "\"startedAt\":null", "\"completedAt\":null",
            "\"startedAt\":\"2026-01-01\"", "\"priority\":1", "\"unknown\":null" })
            Assert.Throws<TaskFailure>(() => Parse("{\"taskNo\":\"JOB\"," + pair + "}"));
        Assert.Throws<TaskFailure>(() => Parse("""{"taskNo":"JOB","productionStatus":"running"}""", true));
        Assert.AreEqual(9007199254740991L, Parse("""{"taskNo":"JOB","observationSeq":9007199254740991,"observedAt":null}""").Sequence);
    }
}

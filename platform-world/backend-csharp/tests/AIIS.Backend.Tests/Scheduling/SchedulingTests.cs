// 纯合同对照。重放样本由冻结 Python 服务使用无库输入计算。
using System.Text.Json;
using AIIS.Backend.app.Scheduling;
using AIIS.Backend.Common.Auth;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.OpenApi;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Scheduling;

[TestClass]
public sealed class SchedulingTests
{
    private static readonly DateOnly Day = new(2026, 12, 14);
    private static readonly Field Field = new(1, "work", "工作", "Work", "string", "record", false, true, true, false, 0);
    private static readonly Shift Night = new(1, 1, "Night", "夜", new(20, 0), new(8, 0), 1, true, 0);
    private static object? Parse(string name, string body = "{}", string query = "")
    {
        var request = new DefaultHttpContext().Request;
        request.RouteValues["id"] = "7";
        request.QueryString = new(query);
        var op = ModuleManifest.Operations.Single(o => o.Name == name);
        return RequestFields.Parse(op, request, JsonSerializer.Deserialize<JsonElement>(body)).Input;
    }

    [TestMethod]
    public void RouteAndDocumentation()
    {
        var module = ModuleManifest.Define();
        Assert.AreEqual(32, module.Routes.Distinct().Count());
        Assert.AreEqual(32, module.Endpoints.Distinct().Count());
        Assert.AreEqual(6, ModuleManifest.Operations.Count(o => o.Public));
        var file = Path.Combine(AppContext.BaseDirectory, "app", "Scheduling", "Contract.json");
        var doc = OpenApiDocument.Parse(File.ReadAllText(file)).Document!;
        Assert.AreEqual(32, doc.Paths.Sum(p => p.Value.Operations!.Count));
        doc.Components!.Schemas!.Clear();
        ModuleManifest.Describe(doc);
        foreach (var op in ModuleManifest.Operations)
        {
            var current = doc.Paths[op.Path].Operations![new HttpMethod(op.Method)];
            Assert.AreEqual(op.OperationId, current.OperationId);
            Assert.IsTrue(current.Responses!.ContainsKey("200"));
            Assert.IsTrue(current.Responses.ContainsKey(op.Public ? "503" : "403"));
        }
    }

    [TestMethod]
    public async Task AdoptionBoundary()
    {
        foreach (var op in ModuleManifest.Operations)
        {
            var services = new ServiceCollection().AddLogging().AddSingleton<IConfiguration>(new ConfigurationBuilder().AddInMemoryCollection().Build());
            using var provider = services.BuildServiceProvider();
            var context = new DefaultHttpContext { RequestServices = provider };
            context.Request.Method = op.Method;
            context.Response.Body = new MemoryStream();
            context.SetEndpoint(new RouteEndpoint(_ => Task.CompletedTask,
                Microsoft.AspNetCore.Routing.Patterns.RoutePatternFactory.Parse(op.Path), 0, null, null));
            Assert.IsTrue(await ModuleManifest.RejectNotAdopted(context));
            Assert.AreEqual(op.Public ? 503 : 200, context.Response.StatusCode);
            context.Response.Body.Position = 0;
            using var parsed = await JsonDocument.ParseAsync(context.Response.Body);
            Assert.AreEqual("scheduling.not_adopted", parsed.RootElement.GetProperty("errorCode").GetString());
            provider.GetRequiredService<IConfiguration>()["Modules:Scheduling:Adopted"] = "true";
            Assert.IsFalse(await ModuleManifest.RejectNotAdopted(context));
        }
    }

    [TestMethod]
    public void Replay()
    {
        foreach (var (number, hash) in new[] {
            ("1", "9f85ee0d84e58eae92602940d349004ae587570642e57307b5f5686d1be9d90b"),
            ("1.0", "9ced34e34d6ae96781ac7b85588a41914500502640c47f0d9a9cd817a0005bad"),
            ("1e-7", "b5d6bd570435a292d3135d66afb949ee6ad57f646a9e2dbad4426e9c5ae91d65"),
            ("-0.0", "bfeb9d0afd4d76daab63573002c97da00101ba8b9a946069fafff50860a9393a")
        })
        {
            var sample = """
                {"externalRef":" synthetic ","date":"2026-12-14","items":{"s":"中文","n":NUM},
                 "shifts":[{"shiftCode":"Night","teamId":2},{"shiftCode":"Day","teamId":3}]}
                """.Replace("NUM", number);
            var input = (RecordChange)Parse("push", sample)!;
            Assert.AreEqual("synthetic", input.ExternalRef);
            Assert.AreEqual(hash, RecordRules.Fingerprint(input));
            input.Shifts.Reverse();
            Assert.AreEqual(hash, RecordRules.Fingerprint(input with { ExternalRef = "new" }));
            Assert.AreNotEqual(hash, RecordRules.Fingerprint(input with { Remark = "changed" }));
        }
    }

    [TestMethod]
    public void ShanghaiAndMidnight()
    {
        Assert.AreEqual(Day.AddDays(1).ToDateTime(new(8, 0)), RecordRules.End(Day, Night));
        Assert.Throws<ScheduleFailure>(() => RecordRules.End(DateOnly.MaxValue, Night));
        var local = Parse("current_shift", query: "?at=2026-12-15T02:00:00.123456%2B08:00");
        Assert.AreEqual(local, Parse("current_shift", query: "?at=2026-12-14T18:00:00.1234567Z"));
        Assert.AreEqual("2026-12-15T02:00:00.123456+08:00", ScheduleTime.Stamp((DateTime)local!));
        foreach (var bad in new[] { "2026-12-14T01:00:00", "1734130800", "0001-01-01T00:00:00Z", "9999-12-31T23:00:00-02:00" })
            Assert.Throws<RequestIssues>(() => Parse("current_shift", query: "?at=" + bad));
        Assert.Throws<RequestIssues>(() => Parse("add_shift", """
            {"shiftCode":"Night","shiftName":"夜","startTime":"20:00:00+08:00","endTime":"08:00:00","endDayOffset":1}
            """));
    }

    [TestMethod]
    public void VersionLifecycle()
    {
        var row = new Edition(1, "A", "示例", null, null, null, false, [Night]);
        Assert.AreEqual("draft", row.Status(null, Day));
        row = row with { EffectiveFrom = Day };
        Assert.AreEqual("pending", row.Status(null, Day.AddDays(-1)));
        Assert.AreEqual("history", row.Status(2, Day.AddDays(1)));
        Assert.AreEqual("current", row.Status(1, Day));
        Assert.IsTrue(row.Live(Day));
        row = row with { DisabledFrom = Day.AddDays(1) };
        Assert.AreEqual("disabling", row.Status(1, Day));
        Assert.AreEqual("disabled", row.Status(1, Day.AddDays(1)));
        Assert.IsFalse(row.Live(Day.AddDays(1)));
        Assert.IsFalse((row with { Cancelled = true }).Live(Day));
    }

    [TestMethod]
    public void MergeAndBoundaries()
    {
        var old = new Dictionary<string, JsonElement> { ["legacy"] = JsonSerializer.SerializeToElement("kept") };
        Assert.AreEqual("kept", RecordRules.Merge([], [Field], "record", old)["legacy"].GetString());
        Assert.Throws<ScheduleFailure>(() => RecordRules.Merge([], [Field], "record"));
        foreach (var v in new object?[] { " ", "one\ntwo", null, 42 })
            Assert.Throws<ScheduleFailure>(() => RecordRules.Merge(new() { ["work"] = JsonSerializer.SerializeToElement(v) }, [Field], "record"));
        Assert.Throws<RequestIssues>(() => Parse("patch", """{"items":{"a":false}}"""));
        Assert.Throws<RequestIssues>(() => Parse("create", """{"date":"2026-12-14","shifts":[]}"""));
        Assert.AreEqual(3, Assert.Throws<RequestIssues>(() => Parse("push")).Detail.Count);
        Assert.Throws<RequestIssues>(() => Parse("records", query: "?pageSize=101"));
        Assert.Throws<RequestIssues>(() => Parse("records", query: "?extra=0"));
        Assert.AreEqual(100, ((RecordFilter)Parse("records", query: "?pageSize=100")!).Size);
        Assert.Throws<ScheduleFailure>(() => RecordRules.Unique([new("x", 1, []), new("x", 2, [])]));
        var team = new Team(1, "A", null, 3, "private", "active");
        Assert.IsFalse(JsonSerializer.Serialize(team.Public()).Contains("private"));
    }
}

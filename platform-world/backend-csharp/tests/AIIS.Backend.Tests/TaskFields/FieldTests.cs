// 无库验证字段请求、版本发布和响应投影，真实锁与回滚在隔离环境验证。
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.Common.Errors;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using Microsoft.AspNetCore.Http;
using System.Text.Json;
namespace AIIS.Backend.Tests.TaskFields;

[TestClass]
public sealed class FieldTests
{
    private const string Shared = """
        {"scope":"shared_sync","slotNo":1,"name":"weight","type":"number","labels":{"zh-CN":"重量","en-US":"Weight"},
         "performanceOwner":"manual","enabled":true,"planEditable":true,"unit":"kg"}
        """;
    private static readonly FieldConfig Empty = new(1, 1, []);
    private static FieldConfig Merge(FieldConfig state, string changes, string module = "shared") =>
        FieldRules.Merge(state, FieldInput.Parse(JsonSerializer.Deserialize<JsonElement>(
            $$"""{"configRevision":"{{state.Revision}}","module":"{{module}}","changes":[{{changes}}]}"""), FieldAction.Save));

    [TestMethod]
    [DataRow("?module=plan&Module=bad", "plan")]
    [DataRow("?Module=bad&module=performance", "performance")]
    [DataRow("?module=bad&mod%75le=plan", "plan")]
    [DataRow("?module=plan&module=performance", "performance")]
    public void ModuleUsesLastExactKey(string query, string expected) =>
        Assert.AreEqual(expected, FieldInput.Module(query));

    [TestMethod]
    [DataRow("?Module=plan")]
    [DataRow("?module=plan&module=bad")]
    [DataRow("?module=plan&module=")]
    public void ModuleRejectsMissingOrInvalidLastValue(string query) =>
        Assert.ThrowsExactly<TaskFailure>(() => FieldInput.Module(query));

    [TestMethod]
    [DataRow("body")]
    [DataRow("query")]
    [DataRow("path")]
    [DataRow("")]
    public async Task EmptyRootLocationOmitsField(string key)
    {
        var body = JsonSerializer.SerializeToElement(new Dictionary<string, object>
        {
            ["module"] = "shared", ["configRevision"] = "1", ["changes"] = Array.Empty<object>(), [key] = true
        });
        var error = Assert.ThrowsExactly<TaskFailure>(() => FieldInput.Parse(body, FieldAction.Save));
        var context = new DefaultHttpContext();
        using var response = new MemoryStream();
        context.Response.Body = response;
        await error.Send(context);
        var details = JsonSerializer.Deserialize<JsonElement>(response.ToArray()).GetProperty("details");
        Assert.AreEqual("extra_forbidden", details.GetProperty("reason").GetString());
        Assert.IsFalse(details.TryGetProperty("field", out _));
    }

    [TestMethod]
    public void VersionsTrackBusinessAndDisplaySeparately()
    {
        var initial = Merge(Empty, Shared);
        Assert.AreEqual(2u, initial.Version);
        Assert.AreSame(initial, Merge(initial, Shared));
        Assert.AreSame(initial, Merge(initial, ""));
        var display = Merge(initial, """{"scope":"shared_sync","slotNo":1,"planVisible":true,"planOrder":65535}""");
        Assert.AreEqual(2u, display.Version);
        Assert.AreEqual(3ul, display.Revision);
        var disabled = Merge(display, """{"scope":"shared_sync","slotNo":1,"enabled":false}""");
        Assert.AreEqual(3u, disabled.Version);
        Assert.AreEqual(4ul, disabled.Revision);
        Assert.IsTrue(initial.Fields[0].Enabled);
        Assert.AreEqual(0, JsonSerializer.SerializeToElement(disabled.Result("plan", true)).GetProperty("fields").GetArrayLength());
        Assert.AreEqual(1, JsonSerializer.SerializeToElement(disabled.Result("plan")).GetProperty("fields").GetArrayLength());
    }

    [TestMethod]
    [DataRow("\"name\":\"taskNo\"")]
    [DataRow("\"unit\":null")]
    [DataRow("\"type\":\"string\"")]
    [DataRow("\"enabled\":1")]
    [DataRow("\"enabled\":null")]
    [DataRow("\"planOrder\":65536")]
    [DataRow("\"planOrder\":1.0")]
    [DataRow("\"labels\":{\"en-US\":\"Test\"}")]
    [DataRow("\"syncEnabled\":true,\"performanceOwner\":\"order_snapshot\"")]
    [DataRow("\"performanceOwner\":\"automated\",\"performanceEditable\":true")]
    [DataRow("\"Enabled\":true")]
    public void InvalidChangesFail(string entry)
    {
        var current = Merge(Empty, Shared);
        Assert.ThrowsExactly<TaskFailure>(() => Merge(current, "{\"scope\":\"shared_sync\",\"slotNo\":1," + entry + "}"));
    }

    [TestMethod]
    public void LocalAndSharedNamesCannotCollide()
    {
        var current = Merge(Empty, Shared);
        const string local = """
            {"scope":"plan_local","slotNo":1,"name":"weight","type":"number","labels":{"zh-CN":"重量","en-US":"Weight"},
             "performanceOwner":null,"syncEnabled":null}
            """;
        Assert.ThrowsExactly<TaskFailure>(() => Merge(current, local, "plan"));
        Assert.ThrowsExactly<TaskFailure>(() => Merge(current, Shared + "," + Shared));
        var next = Merge(current, local.Replace("weight","netWeight"), "plan");
        Assert.AreEqual("plan_local", next.Fields[0].Scope);
        Assert.AreEqual(1, JsonSerializer.SerializeToElement(next.Result("performance")).GetProperty("fields").GetArrayLength());
    }

    [TestMethod]
    [DataRow("plan_local", 1)]
    [DataRow("performance_local", 2)]
    public void BatchRejectsDuplicateOrMixedSlots(string scope, int slot)
    {
        var request = FieldInput.Parse(JsonSerializer.Deserialize<JsonElement>($$"""
            {"module":"plan","configRevision":"18446744073709551615","fields":[
            {"scope":"plan_local","slotNo":1,"name":"one"},{"scope":"{{scope}}","slotNo":{{slot}},"name":"two"}]}
            """), FieldAction.LocalBatch);
        Assert.ThrowsExactly<TaskFailure>(() => FieldRules.CheckBatch(request));
    }
}

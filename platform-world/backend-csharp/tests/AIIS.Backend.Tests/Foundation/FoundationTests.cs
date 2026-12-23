// 无库回归：用户管理、改密边界与公开/隐藏路由清单。
using System.Text.Json;
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Modules;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using Microsoft.OpenApi;
using Project = AIIS.Backend.app.Project.ModuleManifest;
using Dictionaries = AIIS.Backend.app.SystemDictionary.ModuleManifest;
using Accounts = AIIS.Backend.app.User.Management.ModuleManifest;
namespace AIIS.Backend.Tests.Foundation;

[TestClass]
public sealed class FoundationTests
{
    [TestMethod]
    [DataRow("admin", 1, "admin", true, "cannot_delete_self")]
    [DataRow("admin", 1, "admin", false, "cannot_operate_self")]
    [DataRow("admin", 2, "admin", true, "cannot_delete_admin")]
    [DataRow("admin", 2, "admin", false, "target_user_not_manageable")]
    [DataRow("supervisor", 2, "supervisor", false, "target_user_not_manageable")]
    [DataRow("operator", 2, "operator", true, "target_user_not_manageable")]
    public void DeniedTargets(string role, int id, string target, bool delete, string key)
    {
        var actor = new Account(1, "sample", "actor", role, true, "");
        var error = Assert.Throws<FoundationFailure>(() => ManagementRules.GuardTarget(actor, id, target, delete));
        Assert.AreEqual(200, error.Status);
        var response = JsonSerializer.SerializeToElement(error.Payload);
        Assert.AreEqual(403, response.GetProperty("code").GetInt32());
        Assert.AreEqual(key, response.GetProperty("errorCode").GetString());
    }

    [TestMethod]
    [DataRow("admin", "supervisor")]
    [DataRow("admin", "operator")]
    [DataRow("supervisor", "operator")]
    public void ManageLowerRole(string role, string target)
    {
        var actor = new Account(1, "sample", "actor", role, true, "");
        ManagementRules.GuardTarget(actor, 2, target, true);
        ManagementRules.GuardTarget(actor, 2, target, false);
    }

    [TestMethod]
    [DataRow(null, "invalid_password_policy")]
    [DataRow("abc1234", "密码长度至少 8 位")]
    [DataRow("12345678", "密码必须包含字母")]
    [DataRow("abcdefgh", "密码必须包含数字")]
    public void PasswordPolicy(string? input, string key)
    {
        var error = Assert.Throws<FoundationFailure>(() => ManagementRules.ValidatePassword(input));
        Assert.AreEqual(200, error.Status);
        var response = JsonSerializer.SerializeToElement(error.Payload);
        Assert.AreEqual(400, response.GetProperty("code").GetInt32());
        Assert.AreEqual(key, response.GetProperty("message").GetString());
    }

    [TestMethod]
    public void BcryptFormatMatchesSharedAccounts()
    {
        var sample = Guid.NewGuid().ToString("N");
        var hash = BCrypt.Net.BCrypt.HashPassword(sample, BCrypt.Net.BCrypt.GenerateSalt(12, 'b'));
        Assert.IsTrue(hash.StartsWith("$2b$12$", StringComparison.Ordinal));
        Assert.IsTrue(BCrypt.Net.BCrypt.Verify(sample, hash));
    }

    [TestMethod]
    public void PasswordAliasesAndByteLimit()
    {
        var body = JsonSerializer.Deserialize<JsonElement>("""{"old_password":"a","newPassword":"b","new_password":"c"}""");
        var own = PasswordInput.Parse(body, true);
        Assert.AreEqual("a", own.Old);
        Assert.AreEqual("b", own.New);
        Assert.IsNull(PasswordInput.Parse(body, false).Old);
        ManagementRules.ValidatePassword("1a" + new string('x', 70));
        var rejected = Assert.Throws<FoundationFailure>(() => ManagementRules.ValidatePassword("1a" + new string('x', 71)));
        Assert.AreEqual(500, rejected.Status);
    }

    [TestMethod]
    public void RejectInvalidPasswordBody()
    {
        Assert.AreEqual(422, Assert.Throws<FoundationFailure>(() => PasswordInput.Parse(default, true)).Status);
        var body = JsonSerializer.Deserialize<JsonElement>("""{"newPassword":12,"oldPassword":false}""");
        var failure = Assert.Throws<FoundationFailure>(() => PasswordInput.Parse(body, true));
        Assert.AreEqual(2, JsonSerializer.SerializeToElement(failure.Payload).GetProperty("detail").GetArrayLength());
    }

    [TestMethod]
    public void ModuleDependenciesAndPublishedContracts()
    {
        ModuleDefinition[] modules = [Project.Define(), Dictionaries.Define(), Accounts.Define()];
        Assert.Throws<InvalidOperationException>(() => ModuleRegistry.Validate(modules));
        Assert.AreEqual(4, ModuleRegistry.Validate([app.User.ModuleManifest.Define(), .. modules]).Count);
        var publicRoutes = modules.SelectMany(m => m.Routes).Where(p => !p.Contains("/sys-dict")).ToHashSet();
        var document = new OpenApiDocument { Paths = new(), Components = new() { Schemas = new Dictionary<string, IOpenApiSchema>() } };
        foreach (var route in publicRoutes)
        {
            var parts = route.Split(' ');
            if (!document.Paths.ContainsKey(parts[1])) document.Paths.Add(parts[1], new OpenApiPathItem { Operations = new() });
            document.Paths[parts[1]].Operations!.Add(new HttpMethod(parts[0]), new OpenApiOperation());
        }
        Project.Describe(document);
        Dictionaries.Describe(document);
        Accounts.Describe(document);
        var operations = document.Paths.Values.SelectMany(item => item.Operations!.Values).ToArray();
        Assert.IsTrue(operations.All(o => !string.IsNullOrEmpty(o.OperationId) && o.Responses!.ContainsKey("200")));
        Assert.AreEqual(publicRoutes.Count, operations.Select(o => o.OperationId).Distinct().Count());
        Assert.IsTrue(document.Components.Schemas.ContainsKey("PasswordChangeRequest"));
    }

    [TestMethod]
    [DataRow("2026-12-21T05:20:05Z")]
    [DataRow("2026-12-21T13:20:05")]
    [DataRow("2026-12-21T13:20:05+08:00")]
    [DataRow("2026-12-20T23:20:05-06:00")]
    [DataRow("2026-12-21T14:20:05+09:00")]
    public void ShanghaiProjectTime(string value)
    {
        Assert.AreEqual(new DateTime(2026, 12, 21, 13, 20, 5), FoundationInput.LocalTime(value));
        Assert.IsNull(FoundationInput.LocalTime("bad"));
    }

    [TestMethod]
    public void IgnoreUnknownColumnsAndPreserveNull()
    {
        var body = JsonSerializer.Deserialize<JsonElement>("""{"is_active":false,"isActive":true,"phone":null,"password":"ignored"}""");
        var values = new FoundationInput(body).Field("is_active").Field("phone", nullable: true).Field("email", nullable: true).Read();
        Assert.AreEqual(2, values.Count);
        Assert.IsTrue((bool)values["is_active"]!);
        Assert.IsNull(values["phone"]);
    }

    [TestMethod]
    public void StatusTakesPriorityAndRestrictedFieldsAreDenied()
    {
        var actor = new Account(1, "sample", "actor", "supervisor", true, "");
        var patch = new Dictionary<string, object?> { ["is_active"] = true, ["status"] = "inactive" };
        UserData.CheckUpdate(actor, 2, "operator", patch);
        Assert.IsFalse((bool)patch["is_active"]!);
        Assert.Throws<FoundationFailure>(() => UserData.CheckUpdate(actor, 1, "supervisor", patch));
        Assert.Throws<FoundationFailure>(() => UserData.CheckUpdate(actor, 2, "operator", new() { ["role"] = "operator" }));
    }
}

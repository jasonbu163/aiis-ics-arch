// 正式宿主独立进程，随机密钥、独占 APPDATA。仅探测连接之前可判定的请求。
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Configuration;
using Microsoft.Extensions.Configuration;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Contracts;

public sealed partial class HttpTests
{
    [TestMethod]
    [DataRow("FullApiDevelopment")]
    [DataRow("FullApiVerification")]
    public void PerformanceRequiresFullApiAndPlans(string isolation)
    {
        var config = new ConfigurationManager
        {
            ["SharedDev:Isolation"] = isolation,
            ["Modules:Task:Enabled"] = "true",
            ["Modules:PlanWorkflow:Enabled"] = "true"
        };
        Assert.IsFalse(TaskModules.Read(config, true).Performance);
        config["Modules:Performance:Enabled"] = "true";
        Assert.IsTrue(TaskModules.Read(config, true).Performance);
        Assert.ThrowsExactly<ConfigurationFailure>(() => TaskModules.Read(config, false));
        config["Modules:PlanWorkflow:Enabled"] = "false";
        Assert.ThrowsExactly<ConfigurationFailure>(() => TaskModules.Read(config, true));
        config["Modules:PlanWorkflow:Enabled"] = "true";
        foreach (var old in new[] { "TaskPlanDevelopment", "TaskPlanVerification", "None", "Development", "Verification" })
        {
            config["SharedDev:Isolation"] = old;
            Assert.ThrowsExactly<ConfigurationFailure>(() => TaskModules.Read(config, true));
        }
    }

    [TestMethod]
    public void RoleProjection()
    {
        foreach (var (mode, grants) in new[] { ("legacy", """["plan","performance"]"""),
            ("actions", """["plan.write","performance.write"]""") })
        {
            var policy = new UserPermissions(mode, grants, grants, _ => { }, true);
            CollectionAssert.AreEqual(new[] { "performance.read", "performance.write", "plan.read" },
                policy.Capabilities("operator"));
            Assert.IsFalse(policy.TaskAllowed("operator", "plan", true));
            Assert.IsTrue(policy.TaskAllowed("supervisor", "plan", true));
            Assert.IsFalse(policy.TaskAllowed("unknown", "plan", false));
            Assert.ThrowsExactly<ArgumentException>(() => new UserPermissions(mode, "[]", grants, _ => { }, true));
        }
        Assert.ThrowsExactly<ArgumentException>(() => new UserPermissions("actions", """["plan.write"]""", "[]", _ => { }));
    }

    [TestMethod]
    [DataRow("TaskPlanDevelopment", 3327, "be026_dev", "TaskPlanVerification")]
    [DataRow("TaskPlanVerification", 3328, "be026_qa", "TaskPlanDevelopment")]
    [DataRow("FullApiDevelopment", 3329, "be028_dev", "FullApiVerification")]
    [DataRow("FullApiVerification", 3330, "be028_qa", "FullApiDevelopment")]
    public void IsolationTargetsNeverInterchange(string mode, int port, string database, string other)
    {
        var account = database + "_web";
        var raw = $"Server=127.0.0.1;Port={port};Database={database};User ID={account};Password={Guid.NewGuid():N}";
        var key = RandomNumberGenerator.GetBytes(32);
        var uuid = Guid.NewGuid();
        _ = new SharedDatabase(raw, database, account, uuid, mode, false, key);
        foreach (var wrong in new[] { other, "None", "Development", "Verification", "TaskPlanDevelopment", "TaskPlanVerification", "FullApiDevelopment", "FullApiVerification" }.Except([mode]))
            Assert.ThrowsExactly<ArgumentException>(() => new SharedDatabase(raw, database, account, uuid, wrong, false, key));
        foreach (var wrongPort in new[] { 3307, 3310, 3325, 3326, 3327, 3328, 3329, 3330 }.Except([port]))
            Assert.ThrowsExactly<ArgumentException>(() => new SharedDatabase(
                raw.Replace($"Port={port}", $"Port={wrongPort}"), database, account, uuid, mode, false, key));
        Assert.ThrowsExactly<ArgumentException>(() => new SharedDatabase(
            raw.Replace(account, database + "_py"), database, database + "_py", uuid, mode, false, key));
    }

    [TestMethod]
    [DataRow(false, false, "Development", true)]
    [DataRow(true, false, "TaskPlanDevelopment", true)]
    [DataRow(true, true, "TaskPlanDevelopment", true)]
    [DataRow(true, true, "TaskPlanVerification", true)]
    [DataRow(false, true, "TaskPlanDevelopment", false)]
    [DataRow(false, false, "TaskPlanDevelopment", false)]
    [DataRow(true, true, "Development", false)]
    [DataRow(true, false, "TaskPlanDevelopment", false, "Modules__Plan__Enabled", "true")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "Modules__User__Enabled", "false")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "Modules__Task__Enabled", "bad")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "Database__ConnectionString", "legacy")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "SharedDev__Account", "be026_dev_web")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "Modules__User__Store", "Memory")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "Modules__PlanWorkflow__Enabled", "yes")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "Urls", "http://127.0.0.1:0")]
    [DataRow(true, false, "TaskPlanDevelopment", false, "DOTNET_ENVIRONMENT", "Production")]
    public async Task FormalRoutes(bool fields, bool plans, string isolation, bool valid, string? key = null, string? value = null)
    {
        var info = ApiProcess(out var url);
        info.Environment["DOTNET_ENVIRONMENT"] = "Development";
        info.Environment["Modules__User__Enabled"] = "true";
        info.Environment["Modules__User__Store"] = "SharedDev";
        info.Environment["Modules__Task__Enabled"] = fields.ToString();
        info.Environment["Modules__PlanWorkflow__Enabled"] = plans.ToString();
        if (key != null) info.Environment[key] = value;
        var (port, name) = isolation switch
        {
            "Development" => (3325, "be025_dev"),
            "TaskPlanDevelopment" => (3327, "be026_dev"),
            _ => (3328, "be026_qa")
        };
        string path = Path.Combine(info.Environment["APPDATA"]!, "Microsoft", "UserSecrets", "aiis-ics-arch-backend-dotnet-dev", "secrets.json");
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        static string Secret() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        await File.WriteAllTextAsync(path, JsonSerializer.Serialize(new { SharedDev = new
        {
            ConnectionString = $"Server=127.0.0.1;Port={port};Database={name};User ID={name}_web;Password={Guid.NewGuid():N}",
            Database = name, Account = name + "_web", ServerUuid = Guid.NewGuid(), Isolation = isolation,
            SigningKeyBase64 = Secret(), BindingKeyBase64 = Secret()
        }}));
        using var process = System.Diagnostics.Process.Start(info)!;
        var output = process.StandardOutput.ReadToEndAsync();
        var errors = process.StandardError.ReadToEndAsync();
        try
        {
            if (!valid)
            {
                await process.WaitForExitAsync().WaitAsync(TimeSpan.FromSeconds(10));
                Assert.AreEqual(1, process.ExitCode);
                Assert.Contains("configuration_invalid", await output);
                return;
            }
            using var client = new HttpClient { BaseAddress = new Uri(url) };
            for (int i = 0; ; i++)
            {
                if (process.HasExited) Assert.Fail(await output + await errors);
                try { Assert.AreEqual(200, (int)(await client.GetAsync("/health")).StatusCode); break; }
                catch (HttpRequestException) when (i < 70) { await Task.Delay(100); }
            }
            var doc = await client.GetFromJsonAsync<JsonObject>("/openapi.json");
            Assert.IsTrue(JsonNode.DeepEquals(doc, await client.GetFromJsonAsync<JsonObject>("/openapi/v1.json")));
            var paths = doc!["paths"]!.AsObject();
            Assert.AreEqual(5 + (fields ? 5 : 0) + (plans ? 7 : 0), paths.Count);
            Assert.AreEqual(fields, paths.ContainsKey("/api/v1/task-field-configs"));
            Assert.AreEqual(plans, paths.ContainsKey("/api/v1/plans"));
            Assert.AreEqual(plans ? 405 : 404, (int)(await client.PostAsync("/api/v1/plans", null)).StatusCode);
            Assert.AreEqual(401, (int)(await client.GetAsync("/api/v1/auth/me")).StatusCode);
            if (!fields) return;
            var tags = doc["tags"]!.AsArray().Select(tag => tag!["name"]!.ToString()).ToArray();
            CollectionAssert.AreEqual(plans
                ? new[] { "Plan", "Plan - Integration", "Service", "Task - Fields", "Task - Fields - Integration", "User - Authentication" }
                : new[] { "Service", "Task - Fields", "Task - Fields - Integration", "User - Authentication" }, tags);
            var schemas = doc["components"]!["schemas"]!.AsObject();
            Assert.AreEqual(plans, schemas.ContainsKey("PlanUpsert"));
            Assert.IsTrue(schemas.ContainsKey("ConfigSave"));
            foreach (var (route, methods) in paths.Where(p => !p.Key.Contains("/auth/") && p.Key != "/health"))
                foreach (var (_, op) in methods!.AsObject())
                {
                    Assert.AreEqual(!route.Contains("/integration/"), op!["security"]?.AsArray().Count > 0, route);
                    Assert.AreEqual(7, op["responses"]!.AsObject().Count);
                    Assert.AreEqual(1, op["tags"]!.AsArray().Count);
                }
            async Task Check(HttpResponseMessage response, int code, string error)
            {
                var body = await response.Content.ReadFromJsonAsync<JsonObject>();
                Assert.AreEqual(code, (int)response.StatusCode);
                Assert.AreEqual(error, body!["errorCode"]!.ToString());
                Assert.IsNull(body["data"]);
            }
            await Check(await client.GetAsync("/api/v1/task-field-configs"), 401, "task.unauthenticated");
            await Check(await client.GetAsync("/api/v1/integration/task-field-configs"), 422, "task.invalid_request");
            await Check(await client.PutAsync("/api/v1/task-field-configs", new StringContent("{", null, "application/json")), 422, "task.invalid_request");
            foreach (var (input, position) in new (string, int)[]
            {
                ("{", 1), ("{\"未\": \"x", 6), ("[1,]", 2), ("{\"foo\":tru}", 7),
                ("{\"foo\":1e+}", 8), ("{\"x\":\"a\", }", 8), ("{\"x\":\"i\\q\"}", 7)
            })
            {
                using var response = await client.PutAsync("/api/v1/task-field-configs", new StringContent(input, null, "application/json"));
                var body = await response.Content.ReadFromJsonAsync<JsonObject>();
                Assert.AreEqual("json_invalid", body!["details"]!["reason"]!.ToString());
                Assert.AreEqual(position.ToString(), body["details"]!["field"]!.ToString());
            }
            if (!plans) return;
            await Check(await client.GetAsync("/api/v1/plans"), 401, "task.unauthenticated");
            string longKey = new string('x', 255) + "😀z";
            using var extra = await client.PostAsJsonAsync("/api/v1/integration/plans/upsert",
                new Dictionary<string, string> { ["taskNo"] = "EXTRA", [longKey] = "x" });
            var invalid = await extra.Content.ReadFromJsonAsync<JsonObject>();
            Assert.AreEqual(422, (int)extra.StatusCode);
            Assert.AreEqual(longKey[..^1], invalid!["details"]!["field"]!.ToString());
            await Check(await client.GetAsync("/api/v1/integration/plans?page=0"), 422, "task.invalid_request");
            foreach (var retired in new[] { "integration/plans/dispatch/claim", "integration/plans/dispatch/report", "plans/foo/actions/remove" })
                await Check(await client.PostAsync("/api/v1/" + retired, new StringContent("{", null, "application/json")), 410, "task.endpoint_retired");
        }
        finally
        {
            if (!process.HasExited) { process.Kill(true); await process.WaitForExitAsync(); }
            await output; await errors;
            File.Delete(path);
        }
    }
}

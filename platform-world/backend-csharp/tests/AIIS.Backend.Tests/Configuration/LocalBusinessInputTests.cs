// 合成配置验证来源互斥、动作过滤、目录校验及凭据剥离。
using System.Text;
using System.Text.Json.Nodes;
using AIIS.Backend.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class LocalBusinessInputTests
{
    private const string Env = """
        MYSQL_PASSWORD=ignored
        API_PERMISSION_MODE=actions
        export SUPERVISOR_API_PERMISSIONS_JSON='["plan.read","equipment.read","control_agent.scopes.read"]'
        OPERATOR_API_PERMISSIONS_JSON=[]
        SCHEDULING_ADOPTED=1
        PLC_FACTS_V2_ENABLED=false
        OBSERVATION_ENABLED=true
        """;

    [TestMethod]
    public void SelectedKeysOnly()
    {
        JsonObject Read(string text) => LocalBusinessInput.Compatibility(Encoding.UTF8.GetBytes(text));
        var data = Read(Env);
        Assert.IsFalse(data.ToJsonString().Contains("ignored"));
        Assert.IsTrue(data["schedulingAdopted"]!.GetValue<bool>());
        Assert.IsFalse(data["plcFactsV2Enabled"]!.GetValue<bool>());
        foreach (var suffix in new[] { "API_PERMISSION_MODE=actions", "OBSERVATION_PROFILE_FILE=${HOME}", "SCHEDULING_ADOPTED=no" })
            Assert.Throws<ArgumentException>(() => Read(Env + "\n" + suffix));
    }

    [TestMethod]
    public void NativePermissionsAndDegradation()
    {
        if (!OperatingSystem.IsMacOS() || System.Runtime.InteropServices.RuntimeInformation.ProcessArchitecture != System.Runtime.InteropServices.Architecture.Arm64)
            Assert.Inconclusive("Darwin arm64 only");
        var directory = Directory.CreateTempSubdirectory();
        try
        {
            var backend = directory.CreateSubdirectory("backend-csharp");
            var file = Path.Combine(backend.FullName, ".local-business.json");
            var data = LocalBusinessInput.Compatibility(Encoding.UTF8.GetBytes(Env));
            data["source"] = "native";
            File.WriteAllText(file, data.ToJsonString());
            if (OperatingSystem.IsMacOS()) File.SetUnixFileMode(file, UnixFileMode.UserRead | UnixFileMode.UserWrite);
            var payload = LocalBusinessInput.Load(file);
            Assert.AreEqual("[\"plan.read\"]", payload["base"]!["Auth:SupervisorPermissionsJson"]!.GetValue<string>());
            Assert.AreEqual("[\"equipment.read\"]", payload["Supervisor"]!.ToJsonString());
            Assert.IsFalse(payload.ContainsKey("profile"));
            Assert.IsFalse(payload.ContainsKey("daily"));
            File.WriteAllText(file, """{"source":"env"}""");
            Assert.Throws<UnauthorizedAccessException>(() => LocalBusinessInput.Load(file));
            var env = Path.Combine(backend.FullName, ".env");
            File.WriteAllText(env, Env + "\nOBSERVATION_PROFILE_FILE=invalid\nSharedDev__Password=ignored");
            if (OperatingSystem.IsMacOS()) File.SetUnixFileMode(env, UnixFileMode.UserRead | UnixFileMode.UserWrite);
            Assert.IsTrue(JsonNode.DeepEquals(payload, LocalBusinessInput.Load(file)));
            File.AppendAllText(env, "\nSCHEDULING_ADOPTED=false");
            Assert.Throws<ArgumentException>(() => LocalBusinessInput.Load(file));
            File.WriteAllText(file, """{"source":"compatibility"}""");
            var python = Path.Combine(directory.CreateSubdirectory("backend-python").FullName, ".env");
            File.WriteAllText(python, Env);
            Assert.IsTrue(JsonNode.DeepEquals(payload, LocalBusinessInput.Load(file)));
            data["source"] = "env";
            File.WriteAllText(file, data.ToJsonString());
            Assert.Throws<ArgumentException>(() => LocalBusinessInput.Load(file));
            data["source"] = "compatibility";
            File.WriteAllText(file, data.ToJsonString());
            Assert.Throws<ArgumentException>(() => LocalBusinessInput.Load(file));
            File.WriteAllText(file, """{"source":"native","source":"compatibility"}""");
            Assert.Throws<Exception>(() => LocalBusinessInput.Load(file));
        }
        finally { directory.Delete(true); }
    }

    private static JsonObject Catalog() => JsonNode.Parse("""
        {"target":{"schema":"demo","serverUuid":"11111111-1111-1111-1111-111111111111"},
        "devices":[{"equipmentId":"a","nameZh":"甲","nameEn":"A","staleAfterSeconds":2,"futureToleranceSeconds":3}],
        "readScopes":{"operator":["a"]},"meters":[{"meterId":"m","nameZh":"表","nameEn":"M"}],
        "meterReadScopes":{"supervisor":["m"]},"producers":[],
        "historyRules":[{"equipmentId":"a","groupKey":"g","metricKeys":["m"],"intervalSeconds":1}],
        "groupSettings":[{"equipmentId":"a","groupKey":"g","staleAfterSeconds":1}]}
        """)!.AsObject();

    [TestMethod]
    public void ProjectOnlyConflictIdentities()
    {
        var source = Catalog();
        string id = "obsreg_" + new string('1', 57), hash = new string('2', 64);
        var producer = new JsonObject
        {
            ["producerId"] = id, ["tokenSha256"] = hash, ["kind"] = "other",
            ["enabled"] = true, ["grants"] = new JsonArray()
        };
        source["producers"]!.AsArray().Add(producer);
        var result = LocalObservationCatalog.Project(source, true);
        Assert.AreEqual(id, result["producers"]![0]!["producerId"]!.GetValue<string>());
        Assert.IsFalse(result.ToJsonString().Contains(hash));
        Assert.Throws<ArgumentException>(() => LocalObservationCatalog.Project(source, false));
        LocalObservationCatalog.Project(result, false);
        source["producers"]!.AsArray().Add(producer.DeepClone());
        Assert.Throws<ArgumentException>(() => LocalObservationCatalog.Project(source, true));
    }

    [TestMethod]
    public void InvalidScopesAndRules()
    {
        foreach (var mutate in new Action<JsonObject>[]
        {
            x => x["readScopes"]!["operator"]![0] = "missing",
            x => x["meterReadScopes"]!["supervisor"]![0] = "missing",
            x => x["meters"]![0]!["extra"] = "forbidden",
            x => x["devices"]![0]!["staleAfterSeconds"] = 0,
            x => x["historyRules"]![0]!["intervalSeconds"] = 0,
            x => x["groupSettings"]!.AsArray().Add(x["groupSettings"]![0]!.DeepClone())
        })
        {
            var source = Catalog();
            mutate(source);
            Assert.Throws<Exception>(() => LocalObservationCatalog.Project(source, false));
        }
    }
}

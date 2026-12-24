// 仅解析合成内存配置，不读取现场文件或连接数据库。
using System.Text.Json.Nodes;
using AIIS.Backend.Configuration;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class RuntimeStartupTests
{
    private static JsonObject Sample()
    {
        var input = JsonNode.Parse("""
            {
              "Runtime": {
                "ConnectionString": "Server=mysql;Port=3306;Database=sample;User ID=web;Password='demo;# $''s'",
                "Database":"sample", "Account":"web@172.30.248.0/28"
              },
              "Auth":{"PermissionMode":"actions","SupervisorPermissionsJson":"[]","OperatorPermissionsJson":"[]"},
              "Modules":{}, "Profiles":{}, "BusinessTimeZone":"Asia/Shanghai"
            }
            """)!.AsObject();
        input["Runtime"]!["ServerUuid"] = Guid.NewGuid().ToString();
        input["Runtime"]!["SigningKeyBase64"] = Convert.ToBase64String(Guid.NewGuid().ToByteArray().Concat(new byte[16]).ToArray());
        input["Runtime"]!["BindingKeyBase64"] = Convert.ToBase64String(new byte[32]);
        foreach (var name in "User Task PlanWorkflow Performance Service UserManagement Project SystemDictionary Scheduling Quality Maintenance Acquisition Observation Energy".Split(' '))
        {
            var module = new JsonObject { ["Enabled"] = true };
            if (name is "Scheduling" or "Acquisition") module["Adopted"] = false;
            input["Modules"]![name] = module;
        }
        return input;
    }

    private static SharedDatabase Parse(JsonObject doc)
    {
        using var config = new ConfigurationManager();
        var db = RuntimeStartup.Parse(doc, config, "/run/pw/ca.pem", out _, out _);
        Assert.IsNull(config["Runtime:ConnectionString"]);
        Assert.IsNull(config["Runtime:SigningKeyBase64"]);
        return db;
    }

    [TestMethod]
    public void ValidateModeAndGrants()
    {
        var input = Sample();
        var db = Parse(input);
        Assert.IsFalse(db.Daily);
        var cs = new MySqlConnectionStringBuilder(db.Connection);
        Assert.AreEqual("demo;# $'s", cs.Password);
        Assert.AreEqual(MySqlSslMode.VerifyFull, cs.SslMode);
        Assert.AreEqual("/run/pw/ca.pem", cs.SslCa);
        const string usage = "GRANT USAGE ON *.* TO web";
        const string read = "GRANT SELECT ON sample.* TO web";
        const string write = "GRANT SELECT, INSERT, UPDATE, DELETE ON sample.* TO web";
        Assert.IsTrue(db.RuntimeGrants([usage, read]));
        Assert.IsFalse(db.RuntimeGrants([usage, write]));
        input["Runtime"]!["AccessMode"] = "Daily";
        db = Parse(input);
        Assert.IsTrue(db.Daily);
        Assert.IsTrue(db.RuntimeGrants([usage, write]));
        Assert.IsFalse(db.RuntimeGrants([usage, read]));
        Assert.IsFalse(db.RuntimeGrants([usage, write + " WITH GRANT OPTION"]));
        Assert.IsFalse(db.RuntimeGrants([usage, write, "GRANT SELECT ON other.* TO web"]));
        Assert.IsFalse(db.RuntimeGrants(["GRANT SELECT ON *.* TO web", write]));
        Assert.IsFalse(db.RuntimeGrants([usage, "GRANT ALL PRIVILEGES ON sample.* TO web"]));
    }

    [TestMethod]
    [DataRow("Account", "web@%")]
    [DataRow("Account", "web@0.0.0.0/0")]
    [DataRow("Account", "root@127.0.0.1")]
    [DataRow("Database", "different")]
    [DataRow("AccessMode", "daily")]
    [DataRow("ServerUuid", "00000000-0000-0000-0000-000000000000")]
    [DataRow("SigningKeyBase64", "AQID")]
    [DataRow("ConnectionString", "Server=mysql;Port=3306;Port=3306;Database=sample;User ID=web;Password=a")]
    [DataRow("ConnectionString", "Server=db1,db2;Port=3306;Database=sample;User ID=web;Password=a")]
    public void RejectInvalidTarget(string key, string value)
    {
        var input = Sample();
        input["Runtime"]![key] = value;
        Assert.Throws<ArgumentException>(() => Parse(input));
    }

    [TestMethod]
    public void RejectMissingAndMixed()
    {
        var input = Sample();
        input["Runtime"]!.AsObject().Remove("BindingKeyBase64");
        Assert.Throws<ArgumentException>(() => Parse(input));
        input["Runtime"]!["BindingKeyBase64"] = input["Runtime"]!["SigningKeyBase64"]!.DeepClone();
        Assert.Throws<ArgumentException>(() => Parse(input));
        input = Sample();
        input["SharedDev"] = new JsonObject();
        Assert.Throws<ArgumentException>(() => Parse(input));
    }
}

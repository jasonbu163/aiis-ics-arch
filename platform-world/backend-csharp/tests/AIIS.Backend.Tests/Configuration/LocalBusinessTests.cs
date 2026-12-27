// 无库验证，仅用合成连接及内存路由，不发送请求。
using System.Data;
using AIIS.Backend.Configuration;
using MySql.Data.MySqlClient;
using AIIS.Backend.app.Maintenance;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.Routing.Patterns;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Configuration;

[TestClass]
public sealed class LocalBusinessTests
{
    [TestMethod]
    public void RejectMixedTargets()
    {
        SharedDatabase Target(int port, string host = "127.0.0.1", string isolation = "LocalBusinessDevelopment") =>
            new($"Server={host};Port={port};Database=sample;User ID=sample;Password=synthetic",
                "sample", "sample", Guid.NewGuid(), isolation, false, new byte[32]);
        Assert.IsTrue(Target(3307).LocalBusiness);
        foreach (var port in new[] { 1, 3329, 65535 }) Assert.IsTrue(Target(port).LocalOnly);
        Assert.Throws<ArgumentException>(() => Target(0));
        Assert.Throws<ArgumentException>(() => Target(65536));
        Assert.Throws<ArgumentException>(() => Target(3329, isolation: "None"));
        Assert.Throws<ArgumentException>(() => Target(3307, "0.0.0.0"));
        Assert.Throws<ArgumentException>(() => Target(3307, isolation: "FullApiDevelopment"));
        Assert.IsFalse(Target(3307, isolation: "None").LocalBusiness);
    }

    [TestMethod]
    public async Task ExternalTargets()
    {
        const string ca = "/synthetic/trust.pem";
        SharedDatabase Target(string host, string? path = ca, string suffix = "", string mode = "LocalBusinessDevelopment") =>
            new($"Server={host};Port=3307;Database=demo;User ID=web;Password=synthetic{suffix}",
                "demo", "web", Guid.NewGuid(), mode, false, new byte[32], localCa: path);
        Assert.AreEqual(MySqlSslMode.Required, new MySqlConnectionStringBuilder(Target("127.0.0.1", null).Connection).SslMode);
        foreach (var host in new[] { "db.example.test", "192.0.2.10", "localhost", "127.0.0.2", "127.0.0.1" })
        {
            var target = Target(host);
            var cs = new MySqlConnectionStringBuilder(target.Connection);
            Assert.IsTrue(target.LocalOnly);
            Assert.IsFalse(target.Runtime);
            Assert.AreEqual(host, cs.Server);
            Assert.AreEqual(3307u, cs.Port);
            Assert.AreEqual(MySqlSslMode.VerifyFull, cs.SslMode);
            Assert.AreEqual(ca, cs.SslCa);
            if (host != "127.0.0.1") Assert.Throws<ArgumentException>(() => Target(host, null));
        }
        foreach (var invalid in new[] { "", "0.0.0.0", "*", "::1", "127.1", "127.0.0.01", "2130706433",
            "0x7f000001", "999.0.0.1", "db,db2", "db:3307", "mysql://db", "db..test", "-db", "db test" })
            Assert.Throws<ArgumentException>(() => Target(invalid), invalid);
        Assert.Throws<ArgumentException>(() => Target("db", "relative.pem"));
        Assert.Throws<ArgumentException>(() => Target("db", suffix: ";SslMode=None"));
        Assert.Throws<ArgumentException>(() => Target("db", suffix: ";Server=127.0.0.1"));
        Assert.Throws<ArgumentException>(() => Target("127.0.0.1", mode: "None"));
        Assert.Throws<ArgumentException>(() => SharedDevStartup.ValidateCa("relative.pem", "/repo"));
        Assert.Throws<ArgumentException>(() => SharedDevStartup.ValidateCa("/Repo/trust.pem", "/repo"));
        int calls = 0;
        var exit = await LocalQuerySettings.Verify(() =>
        {
            calls++;
            return Task.FromException(new System.Security.Authentication.AuthenticationException("synthetic"));
        });
        Assert.AreEqual(1, exit);
        Assert.AreEqual(1, calls);
    }

    private static DataTable Table(int width)
    {
        var table = new DataTable();
        for (var i = 0; i < width; i++) table.Columns.Add("c" + i, typeof(object));
        return table;
    }

    private static DataTableReader Row(params object[] values)
    {
        var table = Table(values.Length);
        table.Rows.Add(values);
        var reader = table.CreateDataReader();
        Assert.IsTrue(reader.Read());
        return reader;
    }

    [TestMethod]
    public void ConnectionGuards()
    {
        var uuid = Guid.NewGuid();
        var target = new SharedDatabase("Server=127.0.0.1;Port=3310;Database=demo;User ID=web;Password=synthetic",
            "demo", "web", uuid, "LocalBusinessDevelopment", false, new byte[32]);
        object[] good = ["demo", uuid.ToString(), "web@localhost", "web@127.0.0.1", "STRICT_ALL_TABLES", "+08:00", 28800];
        target.CheckIdentity(Row(good));
        object[] bad = ["other", Guid.NewGuid().ToString(), "web@other@%", "root@localhost", "", "SYSTEM", 0];
        for (int i = 0; i < bad.Length; i++)
        {
            var changed = good.ToArray();
            changed[i] = bad[i];
            Assert.Throws<InvalidOperationException>(() => target.CheckIdentity(Row(changed)));
        }
        SharedDatabase.CheckTls(Row("Ssl_cipher", "synthetic"));
        Assert.Throws<InvalidOperationException>(() => SharedDatabase.CheckTls(Row("Ssl_cipher", "")));
        SharedDatabase.CheckState(Row(1, 1, 1, 1), false, false);
        SharedDatabase.CheckState(Row(1, 0, 0, 1), false, true);
        SharedDatabase.CheckState(Row(0, 0, 0, 1), true, true);
        Assert.Throws<InvalidOperationException>(() => SharedDatabase.CheckState(Row(1, 1, 0, 1), false, true));
        Assert.Throws<InvalidOperationException>(() => SharedDatabase.CheckState(Row(0, 0, 1, 1), true, true));
        Assert.Throws<InvalidOperationException>(() => SharedDatabase.CheckState(Row(0, 0, 0, 1), false, false));
        Assert.Throws<InvalidOperationException>(() => SharedDatabase.CheckState(Row(1, 0, 0, 0), false, false));
    }

    [TestMethod]
    public async Task CompatibleColumns()
    {
        var table = Table(8);
        const string collation = "utf8mb4_0900_ai_ci";
        foreach (var field in new[] { "users.id:int", "users.username:varchar(50)", "users.password:varchar(255)",
            "users.name:varchar(100)", "users.role:varchar(20)", "users.phone:varchar(20)", "users.email:varchar(100)",
            "users.is_active:tinyint(1)", "users.created_at:datetime", "users.updated_at:datetime",
            "token_blacklist.id:int", "token_blacklist.token:varchar(500)", "token_blacklist.created_at:datetime",
            "token_blacklist.expires_at:datetime" })
        {
            var name = field.Split(':')[0];
            table.Rows.Add(name, field.Split(':')[1], name is "users.phone" or "users.email" ? "YES" : "NO",
                collation, name.EndsWith(".id") ? "auto_increment" : "", DBNull.Value, "InnoDB", collation);
        }
        Task Check(bool? daily) => SharedSchema.CheckColumns(table.CreateDataReader(), daily, default);
        var note = table.Rows.Add("users.note", "text", "YES", collation, "", DBNull.Value, "InnoDB", collation);
        await Check(true);
        note[2] = "NO";
        await Check(false);
        await Assert.ThrowsAsync<InvalidOperationException>(() => Check(true));
        note[5] = "default";
        await Check(true);
        table.Rows.RemoveAt(13);
        await Check(false);
        await Assert.ThrowsAsync<InvalidOperationException>(() => Check(true));
        table.Rows.Add("token_blacklist.expires_at", "datetime", "NO", collation, "", DBNull.Value, "InnoDB", collation);
        table.Rows[0][4] = "";
        await Check(false);
        await Assert.ThrowsAsync<InvalidOperationException>(() => Check(true));
        table.Rows.RemoveAt(2);
        await Assert.ThrowsAsync<InvalidOperationException>(() => Check(false));
    }

    [TestMethod]
    public async Task UniqueKeys()
    {
        var table = Table(6);
        table.Rows.Add("users", "PRIMARY", "id", 1, DBNull.Value, "YES");
        table.Rows.Add("token_blacklist", "PRIMARY", "id", 1, DBNull.Value, "YES");
        table.Rows.Add("token_blacklist", "token_key", "token", 1, DBNull.Value, "YES");
        var username = table.Rows.Add("users", "renamed", "username", 1, DBNull.Value, "YES");
        Task Check(bool local = true) => SharedSchema.CheckIndexes(table.CreateDataReader(), local, default);
        await Check();
        await Assert.ThrowsAsync<InvalidOperationException>(() => Check(false));
        username[4] = 10;
        await Assert.ThrowsAsync<InvalidOperationException>(() => Check());
        username[4] = DBNull.Value;
        table.Rows.Add("users", "renamed", "role", 2, DBNull.Value, "YES");
        await Assert.ThrowsAsync<InvalidOperationException>(() => Check());
    }

    [TestMethod]
    public async Task LogDependencies()
    {
        var columns = Table(1);
        foreach (var name in RecordKind.Log.Data.Concat(["id", "created_at", "updated_at", "source", "custom_values"]))
            columns.Rows.Add(name);
        await RecordStore.CheckLogColumns(columns.CreateDataReader(), default);
        columns.Rows.RemoveAt(0);
        await Assert.ThrowsAsync<InvalidOperationException>(() => RecordStore.CheckLogColumns(columns.CreateDataReader(), default));
        RecordStore.CheckLogWrite(Row(1, 0, 0));
        Assert.Throws<InvalidOperationException>(() => RecordStore.CheckLogWrite(Row(0, 0, 0)));
        Assert.Throws<InvalidOperationException>(() => RecordStore.CheckLogWrite(Row(1, 1, 0)));
        Assert.Throws<InvalidOperationException>(() => RecordStore.CheckLogWrite(Row(1, 0, 1)));
    }

    [TestMethod]
    public async Task GuardBeforeHandler()
    {
        foreach (var daily in new[] { false, true })
        foreach (var (method, path, allowed) in new[]
        {
            ("GET","equipment/write-sources",true),
            ("GET","equipment/admin/latest-snapshots",true),
            ("GET","equipment/admin/latest-snapshots/{record_id}",true),
            ("GET","monitor/admin/history-samples",true),
            ("GET","monitor/admin/history-samples/{record_id}",true),
            ("GET","energy/admin/consumption-samples",true),
            ("GET","energy/write-sources",true),
            ("GET","acquisition-data/latest/browse",true),
            ("GET","acquisition-data/options",true),
            ("GET","acquisition-data/history",true),
            ("GET","acquisition-data/history/{id}",true),
            ("GET","admin/acquisition-sources",true),
            ("GET","plans",true), ("GET","auth/me",true), ("POST","auth/login",true),
            ("POST","auth/logout",daily), ("POST","plans/upsert",daily), ("POST","auth/refresh",false),
            ("GET","integration/plans",false), ("GET","sys-dict",false), ("GET","schema-maintenance/status",false),
            ("GET","acquisition-data/latest",false), ("GET","control-agent/action-scopes",false),
            ("POST","energy/write-sources",daily), ("POST","acquisition-consumers/{consumerId}/lease",false)
        })
        {
            var context = new DefaultHttpContext();
            context.Request.Method = method;
            context.SetEndpoint(new RouteEndpoint(_ => Task.CompletedTask, RoutePatternFactory.Parse("/api/v1/" + path),
                0, new EndpointMetadataCollection(new AuthorizeAttribute()), path));
            var reached = false;
            await LocalBusinessBoundary.Invoke(context, _ => { reached = true; return Task.CompletedTask; }, daily);
            Assert.AreEqual(allowed, reached, path);
            Assert.AreEqual(allowed ? 200 : 403, context.Response.StatusCode, path);
        }
    }

    [TestMethod]
    public void CatalogIsBoundToInstanceAndRole()
    {
        var doc = System.Text.Json.Nodes.JsonNode.Parse("""
        {"target":{"schema":"demo","serverUuid":"instance"},"devices":[{"equipmentId":"a","nameZh":"甲","nameEn":"A","staleAfterSeconds":60,"futureToleranceSeconds":1}],"readScopes":{"admin":["a"],"operator":[]},"meters":[{"meterId":"m","nameZh":"表","nameEn":"M"}],"meterReadScopes":{"supervisor":["m"]},"producers":[],"historyRules":[],"groupSettings":[]}
        """)!.AsObject();
        Assert.IsNull(AIIS.Backend.Configuration.LocalQuerySettings.Parse(null,"demo","instance"));
        Assert.IsNull(AIIS.Backend.Configuration.LocalQuerySettings.Parse(doc,"wrong","instance"));
        Assert.IsNull(AIIS.Backend.Configuration.LocalQuerySettings.Parse(doc,"demo","wrong"));
        var profile = AIIS.Backend.Configuration.LocalQuerySettings.Parse(doc,"demo","instance")!;
        Assert.IsTrue(profile.AllowedDevices("admin").SetEquals(["a"]));
        Assert.IsEmpty(profile.AllowedDevices("operator"));
        Assert.IsEmpty(profile.AllowedMeters("admin"));
        Assert.IsTrue(profile.AllowedMeters("supervisor").SetEquals(["m"]));
    }

    [TestMethod]
    public async Task DailyRoutesAndReadOnlyRoles()
    {
        var modules = new AIIS.Backend.Configuration.TaskModules(true,true,true,true,true,true,true,true,true,true,false,false,true,true,true);
        var all = modules.Register(new Microsoft.Extensions.DependencyInjection.ServiceCollection()).SelectMany(m=>m.Routes).ToHashSet();
        var routes = LocalBusinessBoundary.Changes;
        Assert.AreEqual(74, routes.Count);
        Assert.IsTrue(routes.All(all.Contains));
        foreach (var route in all.Where(x=>!x.StartsWith("GET ") && !x.EndsWith("/auth/login")))
        foreach (var daily in new[] { false, true })
        {
            var pair = route.Split(' ');
            var context = new DefaultHttpContext();
            context.Request.Method = pair[0];
            context.SetEndpoint(new RouteEndpoint(_=>Task.CompletedTask, RoutePatternFactory.Parse(pair[1]), 0,
                new EndpointMetadataCollection(new AuthorizeAttribute()), route));
            var reached = false;
            await LocalBusinessBoundary.Invoke(context, _=>{reached=true;return Task.CompletedTask;},daily);
            Assert.AreEqual(daily && routes.Contains(route), reached, route);
        }
        foreach (var path in new[] {"POST /api/v1/project/create","POST /api/v1/system/dictionaries",
            "POST /api/v1/energy/curve-configs","PATCH /api/v1/scheduling/teams/{id}/status",
            "PATCH /api/v1/scheduling/fields/{id}/enabled","POST /api/v1/auth/refresh","DELETE /api/v1/plans/{id}"})
            Assert.IsFalse(routes.Contains(path));
        var permissions = new AIIS.Backend.Common.Auth.UserPermissions("actions",
            """["maintenance.records.write","energy.pricing.write","scheduling.config","user.write"]""",
            """["maintenance.records.read","energy.pricing.read"]""", Assert.Fail, modules);
        foreach (var key in new[]{"maintenance","energy-price-manage","scheduling.config","system"})
        {
            Assert.IsNotNull(permissions.Denied("operator", key,true));
            Assert.IsNull(permissions.Denied("supervisor", key,true));
        }
        Assert.IsNotNull(permissions.Denied("supervisor","auxiliary",true));
    }
}

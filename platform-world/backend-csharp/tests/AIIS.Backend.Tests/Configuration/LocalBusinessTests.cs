// 无库验证，仅用合成连接及内存路由，不发送请求。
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
        Assert.Throws<ArgumentException>(() => Target(3329));
        Assert.Throws<ArgumentException>(() => Target(3307, "0.0.0.0"));
        Assert.Throws<ArgumentException>(() => Target(3307, isolation: "FullApiDevelopment"));
        Assert.IsFalse(Target(3307, isolation: "None").LocalBusiness);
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

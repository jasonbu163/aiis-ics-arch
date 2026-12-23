// 固定采集边界、租约及投递身份的跨实现样本，无库运行。
using AIIS.Backend.app.Acquisition;
using System.Text;
using System.Text.Json;
using Microsoft.OpenApi;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using Microsoft.Extensions.Configuration;
namespace AIIS.Backend.Tests.Acquisition;

[TestClass]
public sealed class FactTests
{
    private const string Id = "00000000-0000-0000-0000-000000000001";
    private const string Body = """{"contractVersion":"plc-facts/v2","instanceId":"i","sampleId":"s","plcId":"p","dbNumber":1,"sourceSeq":"1","sourceGeneration":"g","points":[{"pointId":"a","dataType":"INT","quality":"good","value":42,"observedAt":"2026-06-01T00:00:00.123456+08:00"}]}""";
    [TestMethod]
    public void Contracts()
    {
        var root = Path.Combine(AppContext.BaseDirectory, "app", "Acquisition");
        var doc = OpenApiDocument.Parse(File.ReadAllText(Path.Combine(root, "Contract.json"))).Document!;
        Assert.AreEqual(18, doc.Paths.Sum(x => x.Value.Operations!.Count));
        Assert.AreEqual(9, JsonDocument.Parse(File.ReadAllText(Path.Combine(root, "Layout.json"))).RootElement.EnumerateObject().Count());
        foreach (var o in ModuleManifest.Operations) Assert.AreEqual(o.Id, doc.Paths[o.Path].Operations![new HttpMethod(o.Method)].OperationId);
    }
    [TestMethod]
    public void SampleBoundary()
    {
        Sample Parse(string text) => Sample.Read(Encoding.UTF8.GetBytes(text), false);
        Assert.AreEqual("2026-06-01T00:00:00.123456+08:00", Rules.Stamp(Parse(Body).Points.Single().Observed));
        Assert.Throws<Failure>(() => Parse(Body.Replace("42", "32768")));
        Assert.Throws<Failure>(() => Parse(Body.Replace("+08:00", "Z")));
        Assert.Throws<Failure>(() => Parse(Body.Replace("42", "42,\"value\":42")));
        Assert.Throws<Failure>(() => Parse(Body.Replace("/v2", "/v3")));
        Assert.AreEqual(413, Assert.Throws<Failure>(() => Sample.Read(new byte[1048577], true)).Status);
    }
    [TestMethod]
    public void DeliveryAndLease()
    {
        Assert.AreEqual("357b2699-f82e-59a9-9e38-6ff802f16612", CredentialSource.Delivery(Id, 1));
        var now = new DateTime(2026, 1, 1);
        var row = new Row { ["lease_id"] = Id, ["lease_generation"] = 2, ["lease_expires_at"] = now.AddSeconds(30) };
        var headers = new Headers(null, null, null, Id, "2", false);
        headers.Verify(row, now);
        Assert.AreEqual("lease_stale", Assert.Throws<Failure>(() => headers.Verify(row, now.AddSeconds(30))).Message);
        Assert.AreEqual("lease_stale", Assert.Throws<Failure>(() => (headers with { Generation = "1" }).Verify(row, now)).Message);
    }
    [TestMethod]
    public void NoCredentialFallback()
    {
        var credentials = new CredentialSource(new ConfigurationBuilder().Build());
        var h = new Headers(null, null, null, null, null, false);
        Assert.AreEqual(401, Assert.Throws<Failure>(() => credentials.Authorize(h, Id, "read")).Status);
        Assert.AreEqual(503, Assert.Throws<Failure>(() => credentials.Authorize(h with { Authorization = "Bearer " + new string('Z', 32) }, Id, "read")).Status);
        Assert.AreEqual(403, Assert.Throws<Failure>(() => new Grant(Id, "P", 1).Check("P", 2)).Status);
    }
}

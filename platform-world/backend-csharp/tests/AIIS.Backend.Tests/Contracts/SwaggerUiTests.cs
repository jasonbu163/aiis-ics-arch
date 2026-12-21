// 双入口、匿名操作清单、真实绑定器与查库前的分页失败回归。
using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Nodes;
using AIIS.Backend.Common.Serialization;
using AIIS.Backend.Tests.Fixtures;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Contracts;

[TestClass]
public sealed class SwaggerUiTests
{
    [TestMethod]
    public async Task BothRoutesDescribeTheSameAnonymousOperations()
    {
        await using var factory = new ApiFactory();
        using var client = factory.CreateClient();
        var doc = await client.GetFromJsonAsync<JsonObject>("/openapi.json");
        Assert.IsNotNull(doc);
        Assert.IsTrue(JsonNode.DeepEquals(doc, await client.GetFromJsonAsync<JsonObject>("/openapi/v1.json")));
        Assert.IsNull(doc["security"]);
        Assert.IsNull(doc["components"]!["securitySchemes"]);
        CollectionAssert.AreEqual(new[] { "Plan", "Service" }, doc["tags"]!.AsArray().Select(t => t!["name"]!.ToString()).ToArray());

        var paths = doc["paths"]!.AsObject();
        Assert.AreEqual(3, paths.Count);
        const string prefix = "AIISBackendappPlanEndpoints";
        void Check(string path, string method, string id, string tag, params string[] codes)
        {
            var op = paths[path]![method]!;
            Assert.AreEqual(id, op["operationId"]!.ToString());
            Assert.AreEqual(tag, op["tags"]!.AsArray().Single()!.ToString());
            Assert.IsNull(op["security"]);
            var responses = op["responses"]!.AsObject();
            CollectionAssert.AreEquivalent(codes, responses.Select(pair => pair.Key).ToArray());
            foreach (var (code, response) in responses)
            {
                var media = response!["content"]!["application/json"]!;
                Assert.IsNotNull(media["schema"]);
                Assert.IsNotNull(code == "200" ? media["example"] : media["examples"]);
            }
        }
        const string plans = "/api/v1/plans";
        Check(plans, "get", prefix + "ListPlansEndpoint", "Plan", "200", "422", "500", "503");
        Check(plans + "/{id}", "get", prefix + "GetPlanEndpoint", "Plan", "200", "404", "422", "500", "503");
        Check(plans, "post", prefix + "CreatePlanEndpoint", "Plan", "200", "409", "415", "422", "500", "503");
        Check("/health", "get", "GetServiceHealth", "Service", "200");

        var post = paths[plans]!["post"]!;
        Assert.Contains("会写入数据库", post["summary"]!.ToString());
        Assert.Contains("writes to the database", post["summary"]!.ToString());
        var example = post["requestBody"]!["content"]!["application/json"]!["example"]!;
        Assert.AreEqual("EXAMPLE-001", CreatePlanJson.Parse(Encoding.UTF8.GetBytes(example.ToJsonString())).CoilNo);
        var error = doc["components"]!["schemas"]!.AsObject().Single(p => p.Key.EndsWith("ApiError", StringComparison.Ordinal)).Value!;
        Assert.IsFalse(error["properties"]!["errors"]!.AsObject().ContainsKey("const"));

        using var response = await client.GetAsync(plans + "?pageSize=101");
        Assert.AreEqual(422, (int)response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonObject>();
        Assert.AreEqual("plan_invalid_request", body!["errorCode"]!.ToString());
        Assert.AreEqual("pageSize", body["errors"]![0]!["field"]!.ToString());
        Assert.AreEqual("pagination_range", body["errors"]![0]!["rule"]!.ToString());
    }
}

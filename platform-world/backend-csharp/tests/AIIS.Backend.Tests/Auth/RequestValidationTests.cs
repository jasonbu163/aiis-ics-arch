// QA1：格式错误在业务处理之前返回，错误中不得携带原始凭据或 JSON。
using System.Text;
using System.Text.Json;
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Errors;
using Microsoft.AspNetCore.Http;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace AIIS.Backend.Tests.Auth;

[TestClass]
public sealed class RequestValidationTests
{
    private static DefaultHttpContext Request(string raw)
    {
        var context = new DefaultHttpContext();
        context.Request.ContentType = "application/json";
        context.Request.Body = new MemoryStream(Encoding.UTF8.GetBytes(raw));
        return context;
    }

    [TestMethod]
    [DataRow("{}", true, "username,password", "missing")]
    [DataRow("{\"username\":false,\"password\":null}", true, "username,password", "string_type")]
    [DataRow("{\"password\":\"test-private\"}", true, "username", "missing")]
    [DataRow("{\"refresh_token\":false}", false, "refresh_token", "string_type")]
    [DataRow("{\"refreshToken\":[],\"refresh_token\":\"test-private\"}", false, "refreshToken", "string_type")]
    [DataRow("[]", true, "body", "model_attributes_type")]
    [DataRow("null", false, "body", "missing")]
    [DataRow("", false, "body", "missing")]
    public async Task AuthErrors(string raw, bool login, string fields, string type)
    {
        var result = await AuthJson.Read(Request(raw).Request, login, false,
            (_, _) => throw new AssertFailedException(), default);
        Assert.AreEqual(422, ((IStatusCodeHttpResult)result).StatusCode);
        var payload = (InvalidRequest)((IValueHttpResult)result).Value!;
        Assert.AreEqual(fields, string.Join(",", payload.Detail.Select(e => e.Loc.Last())));
        Assert.IsTrue(payload.Detail.All(e => e.Type == type));
        Assert.IsFalse(JsonSerializer.Serialize(payload).Contains("test-private"));
    }

    [TestMethod]
    [DataRow("{", 1)]
    [DataRow("{\"界\":", 5)]
    [DataRow("[1,]", 2)]
    [DataRow("{\n\"界\": \"中文\",\n \"b\": }", 19)]
    public async Task SyntaxLocation(string raw, int offset)
    {
        var e = await Assert.ThrowsExactlyAsync<ApiJsonException>(() => ApiInput.Json(Request(raw)));
        Assert.AreEqual(offset, e.Position);
        Assert.IsFalse(JsonSerializer.Serialize(e.Detail).Contains("BytePosition"));
    }

    [TestMethod]
    [DataRow("1_0.00", 10)]
    [DataRow("  +1.0 ", 1)]
    [DataRow("-1", -1)]
    public void IntegerSpellings(string value, int expected)
    {
        Assert.IsTrue(ApiInput.Integer(value, out var actual));
        Assert.AreEqual((long)expected, actual);
        foreach (var invalid in new[] { "", ".", "1.", "._0", "1__1", "1_.0", "_1", "1.1", "1e1" })
            Assert.IsFalse(ApiInput.Integer(invalid, out _));
    }
}

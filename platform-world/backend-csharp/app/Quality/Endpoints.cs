// WEB 字段限管理员，集成端点独立放行。严格使用质量错误信封。
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Auth;
using AIIS.Backend.app.User.Management;
using FastEndpoints;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace AIIS.Backend.app.Quality;

public abstract class QualityEndpoint : EndpointWithoutRequest<object>
{
    protected abstract int Operation { get; }
    public sealed override async Task HandleAsync(CancellationToken ct)
    {
        int n = Operation;
        try
        {
            if (n is not (167 or 172 or 173 or 174))
            {
                var actor = HttpContext.Features.Get<Session>()?.Account ?? throw new TaskFailure(401, "quality.unauthenticated");
                if (n is 165 or 166 ? actor.Role != "admin" : Resolve<UserPermissions>().Denied(actor.Role, "quality", n is 170 or 171) != null)
                    throw new TaskFailure(403, "quality.forbidden");
            }
            JsonObject input;
            if (n is 165 or 167) input = new();
            else if (n is 168 or 172) input = Filters(HttpContext.Request.QueryString.Value, n == 168);
            else if (n is 169 or 173) input = new() { ["taskNo"] = Rules.TaskNo(HttpContext.Request.RouteValues["taskNo"]?.ToString()) };
            else input = Body(TaskAccess.Body(HttpContext), n);
            var data = await Resolve<QualityService>().Execute(n, input, ct);
            await Send.ResponseAsync(ApiResponse<object>.Success(data), n == 170 ? 201 : 200, ct);
        }
        catch (TaskFailure error) { await error.Send(HttpContext); }
        catch (Exception) when (!HttpContext.Response.HasStarted && !ct.IsCancellationRequested)
        {
            await new TaskFailure(503, "quality.unavailable").Send(HttpContext);
        }
    }

    internal static JsonObject Body(JsonElement body, int n)
    {
        if (body.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null) throw Rules.Invalid(null, "missing");
        if (body.ValueKind != JsonValueKind.Object) throw Rules.Invalid(null, "model_attributes_type");
        var input = JsonNode.Parse(body.GetRawText())!.AsObject();
        if (n == 166)
        {
            if (!input.ContainsKey("revision")) throw Rules.Invalid("revision", "missing");
            if (input["revision"] is not JsonValue rev || !rev.TryGetValue<long>(out var r)) throw Rules.Invalid("revision", "int_type");
            if (r < 1 || r > 9007199254740991) throw Rules.Invalid("revision", r < 1 ? "greater_than_equal" : "less_than_equal");
            if (!input.ContainsKey("definitions")) throw Rules.Invalid("definitions", "missing");
            if (input["definitions"] is not JsonArray defs) throw Rules.Invalid("definitions", "list_type");
            Rules.Normalize([], defs);
            Rules.Only(input, "", "revision", "definitions");
        }
        else
        {
            if (!input.ContainsKey("taskNo")) throw Rules.Invalid("taskNo", "missing");
            input["taskNo"] = Rules.TaskNo(input["taskNo"]?.GetValueKind() == JsonValueKind.String ? input["taskNo"]!.ToString() : null);
            if (input.ContainsKey("items") && input["items"] is not JsonObject) throw Rules.Invalid("items", "dict_type");
            if (n == 171) Rules.Only(input, "", "taskNo", "items");
            else
            {
                Rules.Only(input, "", "taskNo", "items", "targetKey");
                if (input["targetKey"] != null) Target(input["targetKey"]!);
            }
        }
        return input;
    }
    private static void Target(JsonNode target)
    {
        if (target.GetValueKind() != JsonValueKind.String) throw Rules.Invalid("targetKey", "string_type");
        var text = target.ToString();
        if (text.Length == 0 || text.Length > 64) throw Rules.Invalid("targetKey", text.Length == 0 ? "string_too_short" : "string_too_long");
        if (!Regex.IsMatch(text, @"\A[A-Za-z0-9._-]+\z")) throw Rules.Invalid("targetKey", "string_pattern_mismatch");
    }
    internal static JsonObject Filters(string? query, bool web)
    {
        var result = new JsonObject { ["page"] = 1, ["pageSize"] = 20 };
        // QueryFilters 按声明顺序报告第一项错误，标量重复时取末值。
        Dictionary<string, string> supplied = new(StringComparer.Ordinal);
        foreach (var pair in new Microsoft.AspNetCore.WebUtilities.QueryStringEnumerable(query))
            supplied[pair.DecodeName().ToString()] = pair.DecodeValue().ToString();
        string[] order = ["taskNo", "targetKey", "createdFrom", "createdTo", "page", "pageSize", "endInclusive"];
        foreach (var key in order.Where(supplied.ContainsKey).Concat(supplied.Keys.Except(order)))
        {
            var value = supplied[key];
            switch (key)
            {
                case "taskNo": result[key] = Rules.TaskNo(value); break;
                case "targetKey": Target(value); result[key] = value; break;
                case "page":
                case "pageSize":
                    if (!ApiInput.Integer(value, out var num)) throw Rules.Invalid(key, "int_parsing");
                    if (num < 1 || num > (key == "pageSize" ? 100 : int.MaxValue)) throw Rules.Invalid(key, num < 1 ? "greater_than_equal" : "less_than_equal");
                    result[key] = (int)num; break;
                case "createdFrom":
                case "createdTo":
                    if (!Regex.IsMatch(value, @"\A[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,6})?(?:Z|[+-][0-9]{2}:[0-5][0-9])\z")
                       || FoundationInput.LocalTime(value) is not DateTime instant || instant.Year < 1000) throw Rules.Invalid(key, "value_error");
                    result[key] = instant; break;
                case "endInclusive" when web:
                    result[key] = value.ToLowerInvariant() switch
                    {
                        "1" or "true" or "yes" or "y" or "on" or "t" => true,
                        "0" or "false" or "no" or "n" or "off" or "f" => false,
                        _ => throw Rules.Invalid(key, "bool_parsing")
                    }; break;
                default: throw Rules.Invalid(key, "extra_forbidden");
            }
        }
        var from = result["createdFrom"]?.GetValue<DateTime>();
        var to = result["createdTo"]?.GetValue<DateTime>();
        if (from > to || from != null && from == to && result["endInclusive"]?.GetValue<bool>() != true)
            throw Rules.Invalid(null, "value_error");
        return result;
    }
}

// D 批保留 Python 的 HTTP 错误、业务错误和成功信封三种语义。
using System.Numerics;
using AIIS.Backend.Common.Errors;
using MySql.Data.MySqlClient;
using System.Text.Json;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Auth;
using FastEndpoints;
namespace AIIS.Backend.app.User.Management;

internal sealed class FoundationFailure(int status, object payload) : Exception
{
    internal int Status => status;
    internal object Payload => payload;
    internal static FoundationFailure Business(string key, int code = 403, string? message = null) =>
        new(200, new { code, message = message ?? key, data = (object?)null, errorCode = key });
    internal static FoundationFailure Missing(string detail) => new(404, new { detail });
}

internal sealed record FoundationResult(object? Data, string Message = "success")
{
    public int Code => 200;
    public long Timestamp { get; } = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
}

public abstract class FoundationEndpoint : EndpointWithoutRequest<object>
{
    protected abstract string? Permission { get; }
    protected abstract Task<object> Execute(Account actor, CancellationToken ct);

    public sealed override async Task HandleAsync(CancellationToken ct)
    {
        var actor = HttpContext.Features.Get<Session>()!.Account;
        try
        {
            if (Permission is string key &&
                Resolve<UserPermissions>().Denied(actor.Role, key, !HttpMethods.IsGet(HttpContext.Request.Method)) is string required)
                throw new FoundationFailure(403, new { detail = $"权限不足，需要 {required} 权限" });
            await Send.OkAsync(await Execute(actor, ct), ct);
        }
        catch (MySqlException error) when (error.Number == 1142 && HttpMethods.IsGet(HttpContext.Request.Method))
        {
            await Send.ResponseAsync(ApiInput.ServerError(), 500, ct);
        }
        catch (FoundationFailure error)
        {
            await Send.ResponseAsync(error.Payload, error.Status, ct);
        }
    }

    protected long Id(string key)
    {
        var raw = HttpContext.Request.RouteValues[key]?.ToString();
        if (ApiInput.Integer(raw, out var id)) return id;
        throw new FoundationFailure(422, new
        {
            detail = new[] { new
        {
            type = "int_parsing", loc = new[] { "path", key },
            msg = "Input should be a valid integer, unable to parse string as an integer", input = raw
        } }
        });
    }

    // 无效路径与正文同时出现时仍保留两组错误；不读取或输出原始请求正文。
    private protected (long Id, T Body) WithBody<T>(string key, Func<T> parse)
    {
        long id;
        try { id = Id(key); }
        catch (FoundationFailure pathError) when (pathError.Status == 422)
        {
            try { parse(); }
            catch (FoundationFailure bodyError) when (bodyError.Status == 422)
            {
                static IEnumerable<JsonElement> Errors(FoundationFailure e) =>
                    JsonSerializer.SerializeToElement(e.Payload).GetProperty("detail").EnumerateArray();
                throw new FoundationFailure(422, new { detail = Errors(pathError).Concat(Errors(bodyError)).ToArray() });
            }
            throw;
        }
        return (id, parse());
    }

    protected JsonElement Input() => TaskAccess.Body(HttpContext);

    private protected FoundationInput Fields() => new(Input());
    protected string? Param(string key) => new Microsoft.AspNetCore.WebUtilities.QueryStringEnumerable(
        HttpContext.Request.QueryString.Value).LastExact(key);

    protected long[] Numbers(params (string Key, long Default, long? Min, long? Max)[] fields) =>
        ReadNumbers(Param, fields);

    internal static long[] ReadNumbers(Func<string, string?> query, params (string Key, long Default, long? Min, long? Max)[] fields)
    {
        List<object> errors = [];
        var values = fields.Select(f => Number(query(f.Key), f.Key, f.Default, f.Min, f.Max, errors)).ToArray();
        if (errors.Count != 0) throw new FoundationFailure(422, new { detail = errors });
        return values;
    }

    // 仅项目和父字典列表允许宽整数。字段顺序、整数词法与普通查询参数一致。
    internal static BigInteger[] ReadPaging(Func<string, string?> query, params (string Key, long Default, long? Min)[] fields)
    {
        List<object> errors = [];
        var values = new BigInteger[fields.Length];
        for (int i = 0; i < fields.Length; i++)
        {
            var (key, fallback, min) = fields[i];
            if (query(key) is not string raw) { values[i] = fallback; continue; }
            bool parsed = ApiInput.WideInteger(raw, out values[i]);
            bool below = min.HasValue && values[i] < min.Value;
            if (!parsed || below) AddError(errors, key, raw, parsed, below, min, null);
        }
        if (errors.Count != 0) throw new FoundationFailure(422, new { detail = errors });
        return values;
    }

    private static long Number(string? raw, string key, long fallback, long? min, long? max, List<object> errors)
    {
        if (raw == null) return fallback;
        var parsed = ApiInput.Integer(raw, out var value);
        if (parsed && !(value < min || value > max)) return value;
        AddError(errors, key, raw, parsed, value < min, min, max);
        return fallback;
    }

    private static void AddError(List<object> errors, string key, string raw, bool parsed, bool below, long? min, long? max)
    {
        var error = new Dictionary<string, object?> { ["loc"] = new[] { "query", key }, ["input"] = raw };
        if (!parsed)
        {
            error["type"] = "int_parsing";
            error["msg"] = "Input should be a valid integer, unable to parse string as an integer";
        }
        else
        {
            error["type"] = below ? "greater_than_equal" : "less_than_equal";
            error["msg"] = below ? $"Input should be greater than or equal to {min}" : $"Input should be less than or equal to {max}";
            error["ctx"] = below ? new { ge = min } : new { le = max };
        }
        errors.Add(error);
    }
}

internal static class QueryKeys
{
    internal static string? LastExact(this Microsoft.AspNetCore.WebUtilities.QueryStringEnumerable pairs, string key)
    {
        string? value = null;
        foreach (var pair in pairs)
            if (pair.DecodeName().Span.SequenceEqual(key)) value = pair.DecodeValue().ToString();
        return value;
    }
}

// 驱动只能绑定到 UInt64。超宽正数由已解析的值产生纯数字，保留数据库自己的错误分类。
internal static class ListWindow
{
    internal static async Task<List<Dictionary<string, object?>>> Rows(
        FoundationStore store, string sql, BigInteger size, BigInteger offset, params object?[] filters)
    {
        if (size.Sign < 0 || offset.Sign < 0) throw new ArgumentOutOfRangeException();
        if (size <= ulong.MaxValue && offset <= ulong.MaxValue)
            return await store.Rows(sql + $" LIMIT @p{filters.Length} OFFSET @p{filters.Length + 1}",
                [.. filters, (ulong)size, (ulong)offset]);
        try
        {
            var window = FormattableString.Invariant($" LIMIT {size:D} OFFSET {offset:D}");
            return await store.Rows(sql + window, filters);
        }
        catch (MySqlException error) when (error.Number == 1064)
        {
            throw new FoundationFailure(500, ApiInput.ServerError());
        }
    }
}

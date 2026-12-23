// D 批保留 Python 的 HTTP 错误、业务错误和成功信封三种语义。
using System.Globalization;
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
        catch (FoundationFailure error)
        {
            await Send.ResponseAsync(error.Payload, error.Status, ct);
        }
    }

    protected long Id(string key)
    {
        var raw = HttpContext.Request.RouteValues[key]?.ToString();
        if (long.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out var id)) return id;
        throw new FoundationFailure(422, new
        {
            detail = new[] { new
        {
            type = "int_parsing", loc = new[] { "path", key },
            msg = "Input should be a valid integer, unable to parse string as an integer", input = raw
        } }
        });
    }

    protected JsonElement Input() => TaskAccess.Body(HttpContext);

    private protected FoundationInput Fields() => new(Input());
    protected string? Param(string key) => new Microsoft.AspNetCore.WebUtilities.QueryStringEnumerable(
        HttpContext.Request.QueryString.Value).LastExact(key);

    protected long Number(string key, long fallback, long? min = null, long? max = null)
    {
        var raw = Param(key);
        if (raw == null) return fallback;
        var parsed = long.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out var value);
        if (parsed && !(value < min || value > max)) return value;
        var error = new Dictionary<string, object?> { ["loc"] = new[] { "query", key }, ["input"] = raw };
        if (!parsed)
        {
            error["type"] = "int_parsing";
            error["msg"] = "Input should be a valid integer, unable to parse string as an integer";
        }
        else
        {
            error["type"] = value < min ? "greater_than_equal" : "less_than_equal";
            error["msg"] = value < min ? $"Input should be greater than or equal to {min}" : $"Input should be less than or equal to {max}";
            error["ctx"] = value < min ? new { ge = min } : new { le = max };
        }
        throw new FoundationFailure(422, new { detail = new[] { error } });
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

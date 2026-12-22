// 仅绑定指定 JSON 字段；校验失败不输出原文、敏感值或驱动异常。
using System.Text.Json;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Infrastructure.Auth;
using FastEndpoints;
using static AIIS.Backend.app.User.ModuleManifest;
namespace AIIS.Backend.app.User;

internal static class AuthJson
{
    public static IResult Unauthorized() => Results.Json(new AuthDetail("invalid_credentials"), statusCode: 401);
    public static IResult Invalid(string? field, string cause) => Results.Json(
        new InvalidRequest([new(field is null ? ["body"] : ["body", field], cause, cause)]), statusCode: 422);

    public static async Task<IResult> Read(HttpRequest request, bool login, bool optional,
        Func<string?, string?, Task<IResult>> handle, CancellationToken ct)
    {
        if (optional && request.ContentLength is null or 0 && !request.Headers.ContainsKey("Transfer-Encoding"))
            return await handle(null, null);
        JsonElement body;
        try { body = await JsonSerializer.DeserializeAsync<JsonElement>(request.Body, cancellationToken: ct); }
        catch (JsonException) { return Invalid(null, "invalid_json"); }
        if (optional && body.ValueKind == JsonValueKind.Null) return await handle(null, null);
        if (body.ValueKind != JsonValueKind.Object) return Invalid(null, "object_required");
        if (login)
        {
            if (!body.TryGetProperty("username", out var user)) return Invalid("username", "missing");
            if (user.ValueKind != JsonValueKind.String) return Invalid("username", "string_required");
            if (!body.TryGetProperty("password", out var password)) return Invalid("password", "missing");
            if (password.ValueKind != JsonValueKind.String) return Invalid("password", "string_required");
            return await handle(user.GetString(), password.GetString());
        }
        if (!body.TryGetProperty("refreshToken", out var token) && !body.TryGetProperty("refresh_token", out token))
            return optional ? await handle(null, null) : Invalid("refreshToken", "missing");
        if (optional && token.ValueKind == JsonValueKind.Null) return await handle(null, null);
        if (token.ValueKind != JsonValueKind.String) return Invalid("refreshToken", "string_required");
        return await handle(token.GetString(), null);
    }
}

public sealed class LoginEndpoint : EndpointWithoutRequest<ApiResponse<LoginResult>>
{
    public override void Configure()
    {
        Post(Prefix + "login"); AllowAnonymous();
        Description(x => x.WithTags(Tag).WithName("login_api_v1_auth_login_post").Accepts<LoginInput>("application/json")
            .Produces<AuthDetail>(503).Produces<AuthDetail>(401).Produces<InvalidRequest>(422));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.ResultAsync(await AuthJson.Read(HttpContext.Request, true, false, async (user, password) =>
            await Resolve<AuthService>().Login(user!, password!, ct) is { } login
                ? Results.Ok(ApiResponse<LoginResult>.Success(login)) : AuthJson.Unauthorized(), ct));
}

public sealed class MeEndpoint : EndpointWithoutRequest<ApiResponse<Profile>>
{
    public override void Configure()
    {
        Get(Prefix + "me");
        Description(x => x.WithTags(Tag).WithName("get_current_user_info_api_v1_auth_me_get").Produces<AuthDetail>(503).Produces<AuthDetail>(401));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(ApiResponse<Profile>.Success(Resolve<AuthService>().Me(HttpContext.Features.Get<Session>()!.Account)), ct);
}

public sealed class RefreshEndpoint : EndpointWithoutRequest<ApiResponse<TokenPair>>
{
    public override void Configure()
    {
        Post(Prefix + "refresh"); AllowAnonymous();
        Description(x => x.WithTags(Tag).WithName("refresh_token_api_v1_auth_refresh_post")
            .Accepts<RefreshInput>("application/json").Produces<AuthDetail>(503).Produces<AuthDetail>(401).Produces<InvalidRequest>(422));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.ResultAsync(await AuthJson.Read(HttpContext.Request, false, false, async (raw, _) =>
            await Resolve<AuthService>().Refresh(raw!, ct) is { } pair ? Results.Ok(ApiResponse<TokenPair>.Success(pair)) : AuthJson.Unauthorized(), ct));
}

public sealed class LogoutEndpoint : EndpointWithoutRequest<ApiResponse<object?>>
{
    public override void Configure()
    {
        Post(Prefix + "logout");
        Description(x => x.WithTags(Tag).WithName("logout_api_v1_auth_logout_post")
            .Accepts<LogoutInput>(true, "application/json").Produces<AuthDetail>(503).Produces<AuthDetail>(401).Produces<InvalidRequest>(422));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.ResultAsync(await AuthJson.Read(HttpContext.Request, false, true, async (raw, _) =>
        {
            if (await Resolve<AuthService>().Logout(HttpContext.Features.Get<Session>()!, raw, ct))
                return Results.Ok(ApiResponse<object?>.Success(null));
            HttpContext.Response.Headers.WWWAuthenticate = "Bearer";
            return AuthJson.Unauthorized();
        }, ct));
}

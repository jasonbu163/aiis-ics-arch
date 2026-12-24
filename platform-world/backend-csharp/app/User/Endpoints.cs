// 仅绑定指定 JSON 字段；校验失败不输出原文、敏感值或驱动异常。
using System.Text.Json;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Auth;
using FastEndpoints;
using static AIIS.Backend.app.User.ModuleManifest;
namespace AIIS.Backend.app.User;

internal static class AuthJson
{
    public static IResult Unauthorized() => Results.Json(new AuthDetail("invalid_credentials"), statusCode: 401);

    public static async Task<IResult> Read(HttpRequest request, bool login, bool optional,
        Func<string?, string?, Task<IResult>> handle, CancellationToken ct)
    {
        JsonElement body;
        try { body = await ApiInput.Json(request.HttpContext); }
        catch (ApiJsonException error) { return Results.Json(error.Detail, statusCode: 422); }
        if (body.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
            return optional ? await handle(null, null) :
                Invalid([new(["body"], "Field required", "missing")]);
        if (body.ValueKind != JsonValueKind.Object)
            return Invalid([new(["body"], "Input should be a valid dictionary or object to extract fields from", "model_attributes_type")]);

        List<InvalidField> errors = [];
        string? Field(string name, string? alias = null)
        {
            if (!body.TryGetProperty(name, out var value))
            {
                if (alias != null && body.TryGetProperty(alias, out value)) name = alias;
                else
                {
                    if (!optional) errors.Add(new(["body", name], "Field required", "missing"));
                    return null;
                }
            }
            if (optional && value.ValueKind == JsonValueKind.Null) return null;
            if (value.ValueKind == JsonValueKind.String) return value.GetString();
            errors.Add(new(["body", name], "Input should be a valid string", "string_type"));
            return null;
        }

        var first = login ? Field("username") : Field("refreshToken", "refresh_token");
        var second = login ? Field("password") : null;
        return errors.Count == 0 ? await handle(first, second) : Invalid([.. errors]);

        static IResult Invalid(InvalidField[] errors) => Results.Json(new InvalidRequest(errors), statusCode: 422);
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

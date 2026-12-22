// 仅显式注册本 manifest 的宿主可用；正式入口仍只启用 Plan。
using AIIS.Backend.Common.Modules;
using AIIS.Backend.Infrastructure.Auth;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
namespace AIIS.Backend.app.User;

public static class ModuleManifest
{
    internal const string Prefix = "/api/v1/auth/";
    internal const string Tag = "User - Authentication";
    public static ModuleDefinition Define() => new("user", true, [],
        ["POST " + Prefix + "login", "GET " + Prefix + "me", "POST " + Prefix + "refresh", "POST " + Prefix + "logout"],
        [typeof(LoginEndpoint), typeof(MeEndpoint), typeof(RefreshEndpoint), typeof(LogoutEndpoint)],
        typeof(AuthService), typeof(Account));

    public static void AddSessions(IServiceCollection services, SymmetricSecurityKey key, TimeProvider clock)
    {
        services.AddSingleton(key);
        services.AddSingleton(clock);
        services.AddScoped<SessionTokens>();
        services.AddScoped<AuthService>();
        services.AddAuthorization();
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
        {
            options.MapInboundClaims = false;
            options.SaveToken = false;
            options.IncludeErrorDetails = false;
            options.TokenValidationParameters = SessionTokens.Validation(key, clock);
            options.Events = new JwtBearerEvents
            {
                OnTokenValidated = context =>
                {
                    var tokens = context.HttpContext.RequestServices.GetRequiredService<SessionTokens>();
                    if (context.SecurityToken is JsonWebToken jwt && tokens.Resolve(jwt, "access") is { } session)
                        context.HttpContext.Features.Set(session);
                    else context.Fail("invalid_session");
                    return Task.CompletedTask;
                },
                OnChallenge = context =>
                {
                    context.HandleResponse();
                    context.Response.StatusCode = 401;
                    context.Response.Headers.WWWAuthenticate = "Bearer";
                    return context.Response.WriteAsJsonAsync(new AuthDetail("invalid_access"));
                }
            };
        });
    }
}

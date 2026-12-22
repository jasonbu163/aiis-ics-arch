// 签发和校验共用同一时钟与签名策略；每次重新读取用户和撤销状态。
using AIIS.Backend.app.User;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
namespace AIIS.Backend.Infrastructure.Auth;

public sealed record Session(Account Account, string Jti, DateTime ExpiresUtc);

public sealed class SessionTokens(SymmetricSecurityKey key, TimeProvider clock, IAccountStore accounts, IRevocations revoked)
{
    private readonly JsonWebTokenHandler handler = new() { SetDefaultTimesOnTokenCreation = false };

    public static TokenValidationParameters Validation(SymmetricSecurityKey signingKey, TimeProvider time) => new()
    {
        ValidateAudience = false, ValidateIssuer = false, ValidateIssuerSigningKey = true,
        IssuerSigningKey = signingKey, ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        ClockSkew = TimeSpan.Zero,
        LifetimeValidator = (start, end, _, _) =>
        {
            var now = time.GetUtcNow().UtcDateTime;
            return (start is null || start <= now) && end > now;
        }
    };

    public TokenPair Issue(Account account)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        string Create(string type, int seconds)
        {
            var claims = new Dictionary<string, object>
            {
                ["sub"] = account.Username, ["jti"] = Guid.NewGuid().ToString(), ["type"] = type
            };
            if (type == "access") claims["role"] = account.Role;
            return handler.CreateToken(new SecurityTokenDescriptor
            {
                Claims = claims, IssuedAt = now, Expires = now.AddSeconds(seconds),
                SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
            });
        }
        return new(Create("access", 900), Create("refresh", 86400), "Bearer", 900);
    }

    internal Session? Resolve(JsonWebToken token, string type)
    {
        if (!token.TryGetPayloadValue<string>("type", out var kind) || kind != type ||
            string.IsNullOrWhiteSpace(token.Subject) || !Guid.TryParseExact(token.Id, "D", out _) ||
            !token.TryGetPayloadValue<long>("iat", out var issued) || issued > clock.GetUtcNow().ToUnixTimeSeconds() ||
            issued >= new DateTimeOffset(token.ValidTo).ToUnixTimeSeconds() ||
            (type == "access" && !token.TryGetPayloadValue<string>("role", out _)) ||
            revoked.Contains(token.Id)) return null;
        return accounts.Find(token.Subject) is { Active: true } account ? new(account, token.Id, token.ValidTo) : null;
    }

    public async Task<Session?> RefreshSession(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var result = await handler.ValidateTokenAsync(raw, Validation(key, clock));
        return result.IsValid && result.SecurityToken is JsonWebToken jwt ? Resolve(jwt, "refresh") : null;
    }

    public void Revoke(Session session) => revoked.Revoke(session.Jti, session.ExpiresUtc);
}

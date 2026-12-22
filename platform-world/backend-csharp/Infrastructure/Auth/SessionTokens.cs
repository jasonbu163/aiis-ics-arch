// 签发和校验共用同一时钟与签名策略；每次重新读取用户和撤销状态。
using System.Security.Cryptography;
using System.Text;
using AIIS.Backend.app.User;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
namespace AIIS.Backend.Infrastructure.Auth;

public sealed record Session(Account Account, string Jti, DateTime ExpiresUtc);

public sealed class SessionTokens(SymmetricSecurityKey key, TimeProvider clock, IAccountStore accounts, IRevocations revoked)
{
    private const string Issuer = "pw-cs-shared-dev";
    private const string Audience = "pw-cs-shared-api";
    private readonly bool shared = accounts is SharedAccounts;

    internal static bool SharedJti(string? id) => id is { Length: 42 } && id.StartsWith("pw-cs-", StringComparison.Ordinal) &&
        Guid.TryParseExact(id[6..], "D", out var uuid) && id == "pw-cs-" + uuid && uuid.Version == 4 &&
        id[25] is '8' or '9' or 'a' or 'b';

    private static bool Matches(string expected, string value) =>
        CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(value));

    internal static bool SameIdentity(Account left, Account right) => left.Identity == right.Identity &&
        (left.SharedBinding is null ? right.SharedBinding is null :
            right.SharedBinding != null && Matches(left.SharedBinding, right.SharedBinding));

    private readonly JsonWebTokenHandler handler = new() { SetDefaultTimesOnTokenCreation = false };

    public static TokenValidationParameters Validation(SymmetricSecurityKey signingKey, TimeProvider time, bool shared = false) => new()
    {
        ValidateAudience = shared, ValidateIssuer = shared, ValidIssuer = Issuer,
        ValidAudience = Audience, IgnoreTrailingSlashWhenValidatingAudience = false, ValidateIssuerSigningKey = true,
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
        if (!account.ValidIdentity) throw new InvalidOperationException("invalid_identity");
        var now = clock.GetUtcNow().UtcDateTime;
        string Create(string type, int seconds)
        {
            var claims = new Dictionary<string, object>
            {
                ["sub"] = account.Username, ["jti"] = (shared ? "pw-cs-" : "") + Guid.NewGuid(), ["type"] = type
            };
            if (shared)
            {
                claims["iss"] = Issuer;
                claims["aud"] = Audience;
                claims["binding"] = account.SharedBinding ?? throw new InvalidOperationException();
                claims["user_id"] = account.Id;
            }
            else if (account.Identity != null)
            {
                claims["uid"] = account.Identity;
                claims["user_id"] = account.Id;
            }
            if (type == "access") claims["role"] = account.Role;
            return handler.CreateToken(new SecurityTokenDescriptor
            {
                Claims = claims, IssuedAt = now, Expires = now.AddSeconds(seconds),
                SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
            });
        }
        return new(Create("access", 900), Create("refresh", 86400), "Bearer", 900);
    }

    internal async Task<Session?> Resolve(JsonWebToken token, string type, CancellationToken ct = default)
    {
        if (!token.TryGetPayloadValue<string>("type", out var kind) || kind != type ||
            string.IsNullOrWhiteSpace(token.Subject) || (shared ? !SharedJti(token.Id) : !Guid.TryParseExact(token.Id, "D", out _)) ||
            !token.TryGetPayloadValue<long>("iat", out var issued) || issued > clock.GetUtcNow().ToUnixTimeSeconds() ||
            issued >= new DateTimeOffset(token.ValidTo).ToUnixTimeSeconds() ||
            (type == "access" && !token.TryGetPayloadValue<string>("role", out _)) ||
            await revoked.Contains(token.Id, ct)) return null;
        if (accounts is SharedAccounts store)
        {
            if (token.Issuer != Issuer || !token.Audiences.SequenceEqual([Audience]) ||
                !token.TryGetPayloadValue<int>("user_id", out var userId) ||
                !token.TryGetPayloadValue<string>("binding", out var marker) || string.IsNullOrEmpty(marker) ||
                await store.ById(userId, ct) is not { SharedBinding: { } binding } current ||
                current.Username != token.Subject || !Matches(binding, marker)) return null;
            return new(current, token.Id, token.ValidTo);
        }
        if (await accounts.Find(token.Subject, ct) is not { Active: true, ValidIdentity: true } account) return null;
        if (account.Identity != null &&
            (!token.TryGetPayloadValue<string>("uid", out var uid) || uid != account.Identity ||
             !token.TryGetPayloadValue<int>("user_id", out var id) || id != account.Id)) return null;
        return new(account, token.Id, token.ValidTo);
    }

    public async Task<Session?> RefreshSession(string raw, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var result = await handler.ValidateTokenAsync(raw, Validation(key, clock, shared));
        return result.IsValid && result.SecurityToken is JsonWebToken jwt ? await Resolve(jwt, "refresh", ct) : null;
    }

    public Task Revoke(Session session, CancellationToken ct) => revoked.Revoke(session.Jti, session.ExpiresUtc, ct);
}

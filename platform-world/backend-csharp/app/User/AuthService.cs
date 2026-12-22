// 认证服务：按当前用户构造身份，退出先撤销 access，再核对 refresh 的主体。
using System.Text;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Time;
using AIIS.Backend.Infrastructure.Auth;
namespace AIIS.Backend.app.User;

public sealed class AuthService(IAccountStore accounts, SessionTokens tokens, UserPermissions permissions)
{
    public async Task<LoginResult?> Login(string username, string password, CancellationToken ct = default)
    {
        if (await accounts.Find(username, ct) is not { Active: true, ValidIdentity: true } user || Encoding.UTF8.GetByteCount(password) > 72 ||
            !BCrypt.Net.BCrypt.Verify(password, user.Hash)) return null;
        var pair = tokens.Issue(user);
        return new(pair.AccessToken, pair.RefreshToken, pair.TokenType, pair.ExpiresIn,
            new(user.Id, user.Username, user.Name, user.Role, permissions.Capabilities(user.Role)));
    }

    public Profile Me(Account user) => new(user.Id, user.Username, user.Name, user.Role,
        permissions.Capabilities(user.Role), user.Phone, user.Email, user.Active, "active",
        user.CreatedAt is { } created ? BusinessTime.ProfileTime(created) : null);

    public async Task<TokenPair?> Refresh(string raw, CancellationToken ct = default) =>
        await tokens.RefreshSession(raw, ct) is { } session ? tokens.Issue(session.Account) : null;

    public async Task<bool> Logout(Session access, string? raw, CancellationToken ct)
    {
        await tokens.Revoke(access, ct);
        if (raw is null) return true;
        var refresh = await tokens.RefreshSession(raw, ct);
        if (refresh is null || refresh.Account.Id != access.Account.Id || !SessionTokens.SameIdentity(refresh.Account, access.Account)) return false;
        await tokens.Revoke(refresh, ct);
        return true;
    }
}

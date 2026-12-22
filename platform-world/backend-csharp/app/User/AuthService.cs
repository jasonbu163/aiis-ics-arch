// 认证服务：按当前用户构造身份，退出先撤销 access，再核对 refresh 的主体。
using System.Text;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Time;
using AIIS.Backend.Infrastructure.Auth;
namespace AIIS.Backend.app.User;

public sealed class AuthService(IAccountStore accounts, SessionTokens tokens, UserPermissions permissions)
{
    public LoginResult? Login(string username, string password)
    {
        if (accounts.Find(username) is not { Active: true } user || Encoding.UTF8.GetByteCount(password) > 72 ||
            !BCrypt.Net.BCrypt.Verify(password, user.Hash)) return null;
        var pair = tokens.Issue(user);
        return new(pair.AccessToken, pair.RefreshToken, pair.TokenType, pair.ExpiresIn,
            new(user.Id, user.Username, user.Name, user.Role, permissions.Capabilities(user.Role)));
    }

    public Profile Me(Account user) => new(user.Id, user.Username, user.Name, user.Role,
        permissions.Capabilities(user.Role), user.Phone, user.Email, user.Active, "active",
        user.CreatedAt is { } created ? BusinessTime.Format(created) : null);

    public async Task<TokenPair?> Refresh(string raw) =>
        await tokens.RefreshSession(raw) is { } session ? tokens.Issue(session.Account) : null;

    public async Task<bool> Logout(Session access, string? raw)
    {
        tokens.Revoke(access);
        if (raw is null) return true;
        var refresh = await tokens.RefreshSession(raw);
        if (refresh is null || refresh.Account.Id != access.Account.Id) return false;
        tokens.Revoke(refresh);
        return true;
    }
}

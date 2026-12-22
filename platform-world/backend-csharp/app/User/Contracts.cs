// 身份、存储边界及 HTTP 对象分离，口令摘要不进入响应。
namespace AIIS.Backend.app.User;

public sealed class Account(int id, string username, string name, string role, bool active, string hash,
    DateTime? createdAt = null, string? phone = null, string? email = null, string? identity = null, string? sharedBinding = null)
{
    internal string? SharedBinding => sharedBinding;
    internal string? Identity => identity;
    // 仅 AuthHost 的内存身份省略 UUID。持久行的 identity_id 为 NOT NULL。
    internal bool ValidIdentity => id > 0 && (identity == null || identity.Length == 36 &&
        Guid.TryParseExact(identity, "D", out var uid) && uid != Guid.Empty);
    public int Id => id;
    public string Username => username;
    public string Name => name;
    public string Role => role;
    public bool Active => active;
    internal string Hash => hash;
    public DateTime? CreatedAt => createdAt;
    public string? Phone => phone;
    public string? Email => email;
}

public interface IAccountStore
{
    Task<Account?> Find(string username, CancellationToken ct);
}

public interface IRevocations
{
    Task<bool> Contains(string jti, CancellationToken ct);
    Task Revoke(string jti, DateTime expiresUtc, CancellationToken ct);
}

public record Identity(int Id, string Username, string Name, string Role, string[] Capabilities);
public sealed record Profile(int Id, string Username, string Name, string Role, string[] Capabilities,
    string? Phone, string? Email, bool IsActive, string Status, string? CreatedAt)
    : Identity(Id, Username, Name, Role, Capabilities);
public record TokenPair(string AccessToken, string RefreshToken, string TokenType, int ExpiresIn);
public sealed record LoginResult(string AccessToken, string RefreshToken, string TokenType, int ExpiresIn, Identity User)
    : TokenPair(AccessToken, RefreshToken, TokenType, ExpiresIn);
public sealed record LoginInput(string Username, string Password);
public sealed record RefreshInput(string RefreshToken);
public sealed record LogoutInput(string? RefreshToken);
public sealed record AuthDetail(string Detail);
public sealed record InvalidField(string[] Loc, string Msg, string Type);
public sealed record InvalidRequest(InvalidField[] Detail);

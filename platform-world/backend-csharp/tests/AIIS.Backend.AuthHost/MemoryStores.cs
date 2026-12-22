// 仅本进程持有四个合成用户的摘要；撤销表在访问时清理过期记录。
using System.Collections.Concurrent;
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Time;

internal sealed class MemoryAccounts : IAccountStore
{
    private readonly Dictionary<string, Account> users = new(StringComparer.Ordinal);
    public Task<Account?> Find(string username, CancellationToken ct) => Task.FromResult(users.GetValueOrDefault(username));

    internal static MemoryAccounts? Read(TextReader input)
    {
        var store = new MemoryAccounts();
        var seen = new HashSet<string>();
        var created = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTime.UtcNow, BusinessTime.Zone);
        foreach (string name in new[] { "admin", "supervisor", "operator", "disabled" })
        {
            var password = input.ReadLine();
            if (password is not { Length: 20 } || !Convert.TryFromBase64String(password, new byte[15], out int count)
                || count != 15 || !seen.Add(password)) return null;
            store.users[name] = new(store.users.Count + 1, name, name, name == "disabled" ? "operator" : name,
                name != "disabled", BCrypt.Net.BCrypt.HashPassword(password), name == "admin" ? null : created);
        }
        return store;
    }
}

internal sealed class MemoryRevocations(TimeProvider clock) : IRevocations
{
    private readonly ConcurrentDictionary<string, DateTime> revoked = new();
    public Task<bool> Contains(string jti, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        foreach (var item in revoked)
            if (item.Value <= now) revoked.TryRemove(item);
        return Task.FromResult(revoked.ContainsKey(jti));
    }
    public Task Revoke(string jti, DateTime expiresUtc, CancellationToken ct) => Task.FromResult(revoked.TryAdd(jti, expiresUtc));
}

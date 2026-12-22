// 仅合成输入，控制时间与账号状态，断言不把口令、摘要或 JWT 写入输出。
using System.Security.Cryptography;
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Auth;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace AIIS.Backend.Tests.Auth;

[TestClass]
public sealed class SessionTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private sealed class Store : IAccountStore, IRevocations
    {
        public Account? User;
        public Account? Find(string username) => User?.Username == username ? User : null;
        private readonly HashSet<string> denied = [];
        public bool Contains(string jti) => denied.Contains(jti);
        public void Revoke(string jti, DateTime expiresUtc) => denied.Add(jti);
    }

    [TestMethod]
    public async Task RecheckIdentityAndExpiry()
    {
        var clock = new Clock();
        var store = new Store();
        var key = new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32));
        var tokens = new SessionTokens(key, clock, store, store);
        var service = new AuthService(store, tokens, new("actions", "[]", "[]", Assert.Fail));
        var password = Convert.ToBase64String(RandomNumberGenerator.GetBytes(15));
        var hash = BCrypt.Net.BCrypt.HashPassword(password, BCrypt.Net.BCrypt.GenerateSalt(10, 'b'));
        Account User(string role, bool enabled = true) => new(1, "test", "Test", role, enabled, hash);
        store.User = User("admin");
        var pair = service.Login("test", password);
        Assert.IsNotNull(pair);
        var handler = new JsonWebTokenHandler();
        async Task<Session?> Validate()
        {
            var result = await handler.ValidateTokenAsync(pair.AccessToken, SessionTokens.Validation(key, clock));
            return result.IsValid ? tokens.Resolve((JsonWebToken)result.SecurityToken, "access") : null;
        }

        Assert.IsNotNull(await Validate());
        store.User = User("operator");
        var current = await Validate();
        Assert.IsNotNull(current);
        Assert.AreEqual(0, service.Me(current.Account).Capabilities.Length);
        var changed = await service.Refresh(pair.RefreshToken);
        Assert.IsNotNull(changed);
        Assert.AreEqual("operator", handler.ReadJsonWebToken(changed.AccessToken).GetPayloadValue<string>("role"));
        store.User = User("admin", false);
        Assert.IsNull(await Validate());
        Assert.IsNull(await service.Refresh(pair.RefreshToken));
        store.User = null;
        Assert.IsNull(await Validate());
        Assert.IsNull(await service.Refresh(pair.RefreshToken));
        store.User = User("admin");
        clock.Now = clock.Now.AddMinutes(15);
        Assert.IsNull(await Validate());
        Assert.IsNotNull(await service.Refresh(pair.RefreshToken));
        clock.Now = clock.Now.AddDays(1);
        Assert.IsNull(await service.Refresh(pair.RefreshToken));
    }

    [TestMethod]
    public void LegacyAndActions()
    {
        var warnings = new List<string>();
        var legacy = new UserPermissions("legacy", """["system","unknown"]""", """["system"]""", warnings.Add);
        CollectionAssert.AreEqual(new[] { "unknown_legacy_permission" }, warnings);
        Assert.IsTrue(legacy.Allows("operator", true));
        CollectionAssert.AreEqual(new[] { "user.read" }, legacy.Capabilities("operator"));
        var actions = new UserPermissions("actions", """["user.write"]""", """["user.write","user.write"]""", warnings.Add);
        Assert.IsFalse(actions.Allows("operator", true));
        CollectionAssert.AreEqual(new[] { "user.read" }, actions.Capabilities("operator"));
        foreach (var policy in new[] { legacy, actions })
        {
            Assert.AreEqual(0, policy.Capabilities("unknown").Length);
            Assert.IsFalse(policy.Allows("unknown"));
            foreach (var role in new[] { "admin", "supervisor" })
                CollectionAssert.AreEqual(new[] { "user.read", "user.write" }, policy.Capabilities(role));
        }
    }

    [TestMethod]
    [DataRow("actions", "[\"user.read\"]", "[\"user.write\"]")]
    [DataRow("actions", "[\"system\"]", "[]")]
    [DataRow("legacy", "[]", "[\"ignored\"]")]
    [DataRow("legacy", "[]", "[null]")]
    [DataRow("other", "[]", "[]")]
    [DataRow("legacy", "{}", "[]")]
    [DataRow("actions", "[", "[]")]
    [DataRow("actions", "[\" \"]", "[]")]
    public void RejectInvalidPermissions(string mode, string supervisor, string receiver) =>
        Assert.ThrowsExactly<ArgumentException>(() => new UserPermissions(mode, supervisor, receiver, _ => { }));
}

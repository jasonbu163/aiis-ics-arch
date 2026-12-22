// 同一请求串行使用一个连接，查询只返回当前认证所需列。
using AIIS.Backend.Common.Time;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.User;

internal sealed class PersistentAccounts(AuthContext db, ILogger<PersistentAccounts> logger) : IAccountStore, IRevocations
{
    public async Task<Account?> Find(string username, CancellationToken ct)
    {
        var connection = await db.CheckedConnection(ct);
        await using var command = connection.CreateCommand();
        // 登录也验证撤销表可读，缺表时不发令牌。
        command.CommandText = """
            SELECT id,username,name,role,active,password_hash,created_at,phone,email,identity_id,
                   EXISTS(SELECT 1 FROM auth_revocations LIMIT 1)
            FROM auth_users WHERE username=@username
            """;
        command.Parameters.Add(new MySqlParameter("@username", username));
        await using var row = await command.ExecuteReaderAsync(ct);
        if (!await row.ReadAsync(ct) || row.GetString(1) != username) return null;
        return new(row.GetInt32(0), username, row.GetString(2), row.GetString(3), row.GetBoolean(4),
            row.GetString(5), row.GetDateTime(6), row.IsDBNull(7) ? null : row.GetString(7),
            row.IsDBNull(8) ? null : row.GetString(8), row.GetString(9));
    }

    public async Task<bool> Contains(string jti, CancellationToken ct)
    {
        await using var command = (await db.CheckedConnection(ct)).CreateCommand();
        command.CommandText = "SELECT 1 FROM auth_revocations WHERE jti=@jti";
        command.Parameters.Add(new MySqlParameter("@jti", jti));
        return await command.ExecuteScalarAsync(ct) != null;
    }

    public async Task Revoke(string jti, DateTime expiresUtc, CancellationToken ct)
    {
        await db.CheckedConnection(ct);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try
        {
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO auth_revocations(jti,expires_at) VALUES ({jti},{BusinessTime.Shanghai(expiresUtc)})", ct);
        }
        catch (MySqlException error) when (error.Number == 1062)
        {
            // 唯一约束仅 jti，竞争请求已经提交。
        }
        await tx.CommitAsync(ct);
        logger.LogInformation("{event}", "auth_revocation_committed");
    }
}

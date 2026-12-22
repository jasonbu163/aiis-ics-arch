// Python 主数据只读。登录采用列排序规则，凭据复核按 id 读取并校验原名。
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Time;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.User;

internal sealed class SharedAccounts(SharedContext db, SharedDatabase target, ILogger<SharedAccounts> logger)
    : IAccountStore, IRevocations
{
    public Task<Account?> Find(string username, CancellationToken ct) => Read("username", username, ct);
    internal Task<Account?> ById(int id, CancellationToken ct) => Read("id", id, ct);

    private async Task<Account?> Read(string column, object value, CancellationToken ct)
    {
        await using var command = (await db.Open(ct)).CreateCommand();
        command.CommandText = $"""
            SELECT id,username,name,role,is_active,password,created_at,phone,email,
                   EXISTS(SELECT 1 FROM token_blacklist LIMIT 1)
            FROM users WHERE {column}=@value
            """;
        command.Parameters.Add(new MySqlParameter("@value", value));
        await using var row = await command.ExecuteReaderAsync(ct);
        if (!await row.ReadAsync(ct)) return null;
        var id = row.GetInt32(0);
        var name = row.GetString(1);
        var role = row.GetString(3);
        var hash = row.GetString(5);
        if (id <= 0 || string.IsNullOrWhiteSpace(name) || role is not ("admin" or "supervisor" or "operator") ||
            row.GetInt32(4) != 1 || !Regex.IsMatch(hash, @"\A\$2b\$(0[4-9]|1[0-6])\$[./A-Za-z0-9]{53}\z")) return null;
        var created = row.GetDateTime(6);
        return new(id, name, row.GetString(2), role, true, hash, created,
            row.IsDBNull(7) ? null : row.GetString(7), row.IsDBNull(8) ? null : row.GetString(8),
            sharedBinding: target.Bind(id, name, created, hash));
    }

    public async Task<bool> Contains(string jti, CancellationToken ct)
    {
        await using var command = (await db.Open(ct)).CreateCommand();
        command.CommandText = "SELECT 1 FROM token_blacklist WHERE token=@jti";
        command.Parameters.Add(new MySqlParameter("@jti", jti));
        return await command.ExecuteScalarAsync(ct) != null;
    }

    public async Task Revoke(string jti, DateTime expiresUtc, CancellationToken ct)
    {
        if (!target.AllowInsert || !Infrastructure.Auth.SessionTokens.SharedJti(jti)) throw new InvalidOperationException();
        var connection = await db.Open(ct);
        var expires = BusinessTime.Shanghai(expiresUtc);
        var now = BusinessTime.Shanghai(DateTime.UtcNow);
        var created = now.AddTicks(-(now.Ticks % TimeSpan.TicksPerSecond));
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try
        {
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO token_blacklist(token,expires_at,created_at) VALUES ({jti},{expires},{created})", ct);
        }
        catch (MySqlException error) when (error.Number == 1062)
        {
            await using var command = connection.CreateCommand();
            command.Transaction = tx.GetDbTransaction();
            command.CommandText = "SELECT token,expires_at FROM token_blacklist WHERE token=@jti";
            command.Parameters.Add(new MySqlParameter("@jti", jti));
            await using var row = await command.ExecuteReaderAsync(ct);
            if (!await row.ReadAsync(ct) || row.GetString(0) != jti || row.GetDateTime(1) < expires) throw;
        }
        await tx.CommitAsync(ct);
        logger.LogInformation("{event}", "shared_revocation_committed");
    }
}

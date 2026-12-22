// 仅从白名单字段重建 TCP 连接。每次取连接后先检查实际目标。
using System.Data.Common;
using MySql.Data.MySqlClient;
using Microsoft.EntityFrameworkCore;
namespace AIIS.Backend.Infrastructure.Persistence;

internal sealed class AuthDatabase
{
    public readonly string Connection;
    public readonly string Database;
    public readonly Guid Instance;
    private readonly string user;

    public AuthDatabase(string raw, Guid instance, string purpose)
    {
        var fields = new DbConnectionStringBuilder { ConnectionString = raw };
        if (fields.Keys.Cast<string>().Any(k => k.ToLowerInvariant() is not
            ("server" or "port" or "database" or "user id" or "uid" or "password" or "pwd" or "user")))
            throw new ArgumentException();
        var cs = new MySqlConnectionStringBuilder(raw);
        Database = cs.Database;
        Instance = instance;
        user = (Database switch
        {
            "aiis_csharp_auth_check_dev" => "be024_dev",
            "aiis_csharp_auth_check_qa" => "be024_qa",
            "aiis_csharp_dev" => "cs_dev",
            _ => throw new ArgumentException()
        }) + "_" + purpose;
        if (instance == Guid.Empty || cs.Server != "127.0.0.1" || cs.Port != 3310 || cs.UserID != user ||
            string.IsNullOrWhiteSpace(cs.Password)) throw new ArgumentException();
        Connection = new MySqlConnectionStringBuilder
        {
            Server = "127.0.0.1", Port = 3310, Database = Database, UserID = user, Password = cs.Password,
            ConnectionTimeout = 5, DefaultCommandTimeout = 5, ConnectionReset = true, Pooling = purpose == "web",
            SslMode = MySqlSslMode.Required, CharacterSet = "utf8mb4"
        }.ConnectionString;
    }

    public async Task Verify(DbConnection connection, CancellationToken ct)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT DATABASE(), @@server_uuid, CURRENT_USER(), SUBSTRING_INDEX(USER(),'@',1),
                   @@global.time_zone, @@session.time_zone, TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW())
            """;
        await using var reader = await command.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct) || reader.GetString(0) != Database || Guid.Parse(reader.GetString(1)) != Instance ||
            reader.GetString(2) != user + "@%" || reader.GetString(3) != user ||
            reader.GetString(4) is not ("+08:00" or "Asia/Shanghai") ||
            reader.GetString(5) is not ("+08:00" or "Asia/Shanghai") || reader.GetInt32(6) != 28800)
            throw new InvalidOperationException("auth_target_invalid");
    }
}

internal sealed class AuthContext(DbContextOptions<AuthContext> options, AuthDatabase target) : DbContext(options)
{
    internal async Task<DbConnection> CheckedConnection(CancellationToken ct)
    {
        var connection = Database.GetDbConnection();
        if (connection.State != System.Data.ConnectionState.Open) await Database.OpenConnectionAsync(ct);
        await target.Verify(connection, ct);
        return connection;
    }
}

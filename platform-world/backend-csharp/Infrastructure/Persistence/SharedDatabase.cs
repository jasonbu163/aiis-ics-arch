// 共享库不参与维护。限制 TCP 目标，在请求实际使用的连接上检查加密、实例和表。
using System.Data.Common;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.Infrastructure.Persistence;

internal sealed class SharedDatabase
{
    internal readonly string Connection;
    internal readonly bool AllowInsert;
    private readonly string database, account;
    private readonly Guid instance;
    private readonly byte[] binding;

    internal SharedDatabase(string raw, string database, string account, Guid instance, string isolation, bool insert, byte[] binding)
    {
        // 只接受五个规范字段，先检测重复再交给驱动，避免后值覆盖和别名歧义。
        var fields = raw.TrimEnd(';').Split(';').Select(f => f.Split('=', 2)[0].Trim()).ToArray();
        if (fields.Length != 5 || !new HashSet<string>(fields, StringComparer.OrdinalIgnoreCase)
                .SetEquals(["Server", "Port", "User ID", "Database", "Password"])) throw new ArgumentException();
        var cs = new MySqlConnectionStringBuilder(raw);
        var allowed = isolation switch
        {
            "None" => cs.Port == 3307,
            "Development" => cs.Port == 3325 && database == "be025_dev" && account is "be025_dev_ro" or "be025_dev_web",
            "Verification" => cs.Port == 3326 && database == "be025_qa" && account is "be025_qa_ro" or "be025_qa_web",
            "TaskPlanDevelopment" => cs.Port == 3327 && database == "be026_dev" && account == "be026_dev_web",
            "TaskPlanVerification" => cs.Port == 3328 && database == "be026_qa" && account == "be026_qa_web",
            "FullApiDevelopment" => cs.Port == 3329 && database == "be028_dev" && account == "be028_dev_web",
            "FullApiVerification" => cs.Port == 3330 && database == "be028_qa" && account == "be028_qa_web",
            _ => false
        };
        if (!allowed || instance == Guid.Empty || cs.Server != "127.0.0.1" || cs.Database != database ||
            cs.UserID != account || !Regex.IsMatch(database, @"\A[A-Za-z0-9_]{1,64}\z") ||
            !Regex.IsMatch(account, @"\A[A-Za-z0-9_]{1,32}\z") || account.Equals("root", StringComparison.OrdinalIgnoreCase) ||
            string.IsNullOrWhiteSpace(cs.Password)) throw new ArgumentException();
        Connection = new MySqlConnectionStringBuilder
        {
            Server = "127.0.0.1", Port = cs.Port, Database = database, UserID = account, Password = cs.Password,
            ConnectionTimeout = 5, DefaultCommandTimeout = 5, ConnectionReset = true,
            SslMode = MySqlSslMode.Required, CharacterSet = "utf8mb4", TreatTinyAsBoolean = false
        }.ConnectionString;
        this.database = database;
        this.account = account;
        this.instance = instance;
        this.binding = binding;
        AllowInsert = insert;
    }

    internal string Bind(int id, string username, DateTime created, string hash)
    {
        using var data = new MemoryStream();
        using var writer = new BinaryWriter(data, Encoding.UTF8, leaveOpen: true);
        foreach (var part in new[] { "v1", instance.ToString("D"), database, id.ToString(CultureInfo.InvariantCulture),
            username, created.ToString("yyyyMMddHHmmss", CultureInfo.InvariantCulture), hash })
            writer.Write(part); // BinaryWriter 为每个 UTF-8 字符串加字节长度。
        return Convert.ToHexString(HMACSHA256.HashData(binding, data.ToArray()));
    }

    internal async Task Verify(DbConnection connection, CancellationToken ct)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = "SHOW SESSION STATUS LIKE 'Ssl_cipher'";
        await using (var row = await command.ExecuteReaderAsync(ct))
            if (!await row.ReadAsync(ct) || string.IsNullOrWhiteSpace(row.GetString(1))) throw new InvalidOperationException();
        command.CommandText = "SET SESSION time_zone = '+08:00'";
        await command.ExecuteNonQueryAsync(ct);
        command.CommandText = """
            SELECT DATABASE(), @@server_uuid, SUBSTRING_INDEX(CURRENT_USER(),'@',1), SUBSTRING_INDEX(USER(),'@',1),
                   @@session.sql_mode, @@session.time_zone, TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW())
            """;
        await using (var row = await command.ExecuteReaderAsync(ct))
            if (!await row.ReadAsync(ct) || row.GetString(0) != database || Guid.Parse(row.GetString(1)) != instance ||
                row.GetString(2) != account || row.GetString(3) != account ||
                !row.GetString(4).Split(',').Any(m => m is "STRICT_TRANS_TABLES" or "STRICT_ALL_TABLES") ||
                row.GetString(5) != "+08:00" || row.GetInt32(6) != 28800) throw new InvalidOperationException();
        await SharedSchema.Verify(command, ct);
    }
}

internal sealed class SharedContext(DbContextOptions<SharedContext> options, SharedDatabase target) : DbContext(options)
{
    internal async Task<DbConnection> Open(CancellationToken ct)
    {
        var connection = Database.GetDbConnection();
        if (connection.State != System.Data.ConnectionState.Open)
        {
            await Database.OpenConnectionAsync(ct);
            await target.Verify(connection, ct);
        }
        return connection;
    }
}

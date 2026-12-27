// 共享库不参与维护。限制 TCP 目标，在请求实际使用的连接上检查加密、实例和会话。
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
    internal readonly bool LocalBusiness;
    private readonly string? source;
    internal bool Runtime => source != null;
    internal bool LocalOnly => LocalBusiness && !Runtime;
    internal bool Daily => LocalBusiness && AllowInsert && (Runtime || AIIS.Backend.Configuration.LocalQuerySettings.Daily);
    private readonly string database, account;
    private readonly Guid instance;
    private readonly byte[] binding;

    internal SharedDatabase(string raw, string database, string account, Guid instance, string isolation, bool insert, byte[] binding,
        string? ca = null, string? localCa = null)
    {
        // 只接受五个规范字段，先检测重复再交给驱动，避免后值覆盖和别名歧义。
        var local = isolation == "LocalBusinessDevelopment";
        if (localCa != null && (!local || !Path.IsPathFullyQualified(localCa))) throw new ArgumentException();
        var fields = ca == null ? raw.TrimEnd(';').Split(';').Select(f => f.Split('=', 2)[0].Trim()).ToArray()
            : RuntimeFields(raw);
        if (fields.Length != 5 || !new HashSet<string>(fields, StringComparer.OrdinalIgnoreCase)
                .SetEquals(["Server", "Port", "User ID", "Database", "Password"])) throw new ArgumentException();
        var cs = new MySqlConnectionStringBuilder(raw);
        if ((ca != null || local) && new DbConnectionStringBuilder { ConnectionString = raw }.Count != 5)
            throw new ArgumentException();
        if (ca != null)
        {
            var parts = account.Split('@');
            if (isolation != "Runtime" || parts.Length != 2 || !ValidSource(parts[1]) ||
                cs.Port is 0 or > 65535 || Uri.CheckHostName(cs.Server) is not (UriHostNameType.Dns or UriHostNameType.IPv4) ||
                !Regex.IsMatch(cs.Server, @"\A[A-Za-z0-9.-]+\z")) throw new ArgumentException();
            account = parts[0];
            source = parts[1];
        }
        var allowed = isolation switch
        {
            "Runtime" => Runtime,
            "LocalBusinessDevelopment" => cs.Port is > 0 and <= 65535 &&
                (cs.Server == "127.0.0.1" || localCa != null && ValidHost(cs.Server)),
            "None" => cs.Port == 3307,
            "Development" => cs.Port == 3325 && database == "be025_dev" && account is "be025_dev_ro" or "be025_dev_web",
            "Verification" => cs.Port == 3326 && database == "be025_qa" && account is "be025_qa_ro" or "be025_qa_web",
            "TaskPlanDevelopment" => cs.Port == 3327 && database == "be026_dev" && account == "be026_dev_web",
            "TaskPlanVerification" => cs.Port == 3328 && database == "be026_qa" && account == "be026_qa_web",
            "FullApiDevelopment" => cs.Port == 3329 && database == "be028_dev" && account == "be028_dev_web",
            "FullApiVerification" => cs.Port == 3330 && database == "be028_qa" && account == "be028_qa_web",
            _ => false
        };
        if (!allowed || instance == Guid.Empty || !Runtime && !local && cs.Server != "127.0.0.1" || cs.Database != database ||
            cs.UserID != account || !Regex.IsMatch(database, @"\A[A-Za-z0-9_]{1,64}\z") ||
            !Regex.IsMatch(account, @"\A[A-Za-z0-9_]{1,32}\z") || account.Equals("root", StringComparison.OrdinalIgnoreCase) ||
            string.IsNullOrWhiteSpace(cs.Password)) throw new ArgumentException();
        var connection = new MySqlConnectionStringBuilder
        {
            Server = cs.Server, Port = cs.Port, Database = database, UserID = account, Password = cs.Password,
            ConnectionTimeout = 5, DefaultCommandTimeout = 5, ConnectionReset = true,
            SslMode = MySqlSslMode.Required, CharacterSet = "utf8mb4", TreatTinyAsBoolean = false
        };
        if ((ca ?? localCa) is string trust)
        {
            connection.SslMode = MySqlSslMode.VerifyFull;
            connection.SslCa = trust;
        }
        Connection = connection.ConnectionString;
        this.database = database;
        this.account = account;
        this.instance = instance;
        this.binding = binding;
        LocalBusiness = Runtime || local;
        AllowInsert = insert;
    }

    // 驱动处理引号、分号和转义；另保留字段名以拒绝重复配置和别名。
    private static string[] RuntimeFields(string raw)
    {
        var keys = new List<string>();
        var pattern = new Regex("""\G\s*([^=;]+)=\s*(?:"(?:[^"]|"")*"|'(?:[^']|'')*'|[^;'"]*)\s*(?:;|\z)""",
            RegexOptions.None, TimeSpan.FromMilliseconds(100));
        for (var i = 0; i < raw.Length;)
        {
            var match = pattern.Match(raw, i);
            if (!match.Success) throw new ArgumentException();
            keys.Add(match.Groups[1].Value.Trim());
            i += match.Length;
        }
        return keys.ToArray();
    }

    private static bool ValidHost(string host)
    {
        if (System.Net.IPAddress.TryParse(host, out var ip))
            return ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork &&
                !ip.Equals(System.Net.IPAddress.Any) && ip.ToString() == host;
        return host.Length is > 0 and <= 253 && !Regex.IsMatch(host, @"\A[0-9.]+\z") &&
            host.Split('.').All(label => Regex.IsMatch(label, @"\A[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\z"));
    }

    private static bool ValidSource(string source)
    {
        if (System.Net.IPAddress.TryParse(source, out var ip)) return ip.ToString() == source;
        return System.Net.IPNetwork.TryParse(source, out var network) &&
            network.PrefixLength > 0 && network.ToString() == source;
    }

    internal bool RuntimeGrants(IReadOnlyList<string> grants)
    {
        var privileges = Daily ? "SELECT, INSERT, UPDATE, DELETE" : "SELECT";
        var schema = database.Replace("_", "\\_");
        return Runtime && grants.Count == 2 &&
            grants.Any(g => g.StartsWith("GRANT USAGE ON *.* TO ", StringComparison.Ordinal)) &&
            grants.Any(g => g.StartsWith($"GRANT {privileges} ON {schema}.* TO ", StringComparison.Ordinal) ||
                g.StartsWith($"GRANT {privileges} ON `{schema}`.* TO ", StringComparison.Ordinal)) &&
            !grants.Any(g => g.Contains("WITH GRANT OPTION", StringComparison.Ordinal));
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

    internal static void CheckTls(DbDataReader row)
    {
        if (string.IsNullOrWhiteSpace(row.GetString(1))) throw new InvalidOperationException();
    }

    internal void CheckIdentity(DbDataReader row)
    {
        bool Matches(string user) => user.LastIndexOf('@') == account.Length && user.StartsWith(account, StringComparison.Ordinal);
        if (row.GetString(0) != database || Guid.Parse(row.GetString(1)) != instance ||
            !Matches(row.GetString(2)) || !Matches(row.GetString(3)) ||
            !row.GetString(4).Split(',').Any(m => m is "STRICT_TRANS_TABLES" or "STRICT_ALL_TABLES") ||
            row.GetString(5) != "+08:00" || row.GetInt32(6) != 28800) throw new InvalidOperationException();
    }

    internal static void CheckState(DbDataReader state, bool writable, bool requireWritableServer)
    {
        if (state.GetInt32(0) != (writable ? 0 : 1) || state.GetInt32(3) != 1 ||
            requireWritableServer && (state.GetInt32(1) != 0 || state.GetInt32(2) != 0))
            throw new InvalidOperationException();
    }

    internal async Task Verify(DbConnection connection, CancellationToken ct, bool preflight = false)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = "SHOW SESSION STATUS LIKE 'Ssl_cipher'";
        await using (var row = await command.ExecuteReaderAsync(ct))
        {
            if (!await row.ReadAsync(ct)) throw new InvalidOperationException();
            CheckTls(row);
        }
        command.CommandText = "SET SESSION time_zone = '+08:00'";
        await command.ExecuteNonQueryAsync(ct);
        command.CommandText = """
            SELECT DATABASE(), @@server_uuid, CURRENT_USER(), USER(),
                   @@session.sql_mode, @@session.time_zone, TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW())
            """;
        await using (var row = await command.ExecuteReaderAsync(ct))
        {
            if (!await row.ReadAsync(ct)) throw new InvalidOperationException();
            CheckIdentity(row);
        }
        if (LocalBusiness)
        {
            if (Runtime)
            {
                command.CommandText = "SELECT CURRENT_USER(), CURRENT_ROLE()";
                await using var identity = await command.ExecuteReaderAsync(ct);
                if (!await identity.ReadAsync(ct) || identity.GetString(0) != account + "@" + source ||
                    identity.GetString(1) != "NONE") throw new InvalidOperationException();
            }
            var writable = Daily && !preflight;
            if (!writable)
            {
                command.CommandText = "SET SESSION TRANSACTION READ ONLY";
                await command.ExecuteNonQueryAsync(ct);
            }
            command.CommandText = "SELECT @@session.transaction_read_only,@@global.read_only,@@global.super_read_only,@@session.autocommit"
                + (Runtime ? ",@@partial_revokes" : "");
            await using (var state = await command.ExecuteReaderAsync(ct))
            {
                if (!await state.ReadAsync(ct)) throw new InvalidOperationException();
                CheckState(state, writable, Runtime || Daily);
                if (Runtime && state.GetInt32(4) != 0) throw new InvalidOperationException();
            }
            if (LocalOnly) return; // 本机仅在启动预检事务中核表。
            command.CommandText = "SHOW GRANTS";
            var grants = new List<string>();
            await using (var rows = await command.ExecuteReaderAsync(ct))
                while (await rows.ReadAsync(ct)) grants.Add(rows.GetString(0));
            if (!RuntimeGrants(grants)) throw new InvalidOperationException();
        }
        await SharedSchema.Verify(command, ct);
    }
}

internal sealed class SharedContext(DbContextOptions<SharedContext> options, SharedDatabase target) : DbContext(options)
{
    internal bool LocalOnly => target.LocalOnly;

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

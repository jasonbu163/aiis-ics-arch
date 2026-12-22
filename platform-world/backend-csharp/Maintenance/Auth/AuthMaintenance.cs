// 显式维护入口不创建 Web 宿主。输入仅来自终端或受控 stdin。
using AIIS.Backend.Infrastructure.Logging;
using Serilog;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using AIIS.Backend.Infrastructure.Persistence;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.Maintenance.Auth;

internal static class AuthMaintenance
{
    private static string Input(string prompt, bool secret = false)
    {
        Console.Error.WriteLine(prompt);
        string? value;
        if (!secret || Console.IsInputRedirected) value = Console.ReadLine();
        else
        {
            var text = new StringBuilder();
            while (true)
            {
                var key = Console.ReadKey(true);
                if (key.Key == ConsoleKey.Enter) break;
                if (key.Key == ConsoleKey.Backspace && text.Length > 0) text.Length--;
                else if (!char.IsControl(key.KeyChar)) text.Append(key.KeyChar);
            }
            value = text.ToString();
        }
        return string.IsNullOrWhiteSpace(value) ? throw new InvalidDataException() : value;
    }

    public static async Task<int> Run(string[] args)
    {
        var purpose = args switch
        {
            ["auth-schema", "check"] or ["auth-schema", "apply", "001"] => "schema",
            ["auth-admin", "init"] => "init",
            ["auth-revocations", "prune"] => "prune",
            _ => null
        };
        using var log = BackendLogging.Configure(new LoggerConfiguration(), "logs", true).CreateLogger();
        if (purpose == null)
        {
            log.Error("{event}", "auth_command_invalid");
            return 1;
        }
        try
        {
            var target = new AuthDatabase(Input($"{purpose} connection", true), Guid.ParseExact(Input("server_uuid"), "D"), purpose);
            await using var db = new MySqlConnection(target.Connection);
            await db.OpenAsync();
            await target.Verify(db, default);
            log.Information("{event} {purpose}", "auth_target_verified", purpose);
            Console.WriteLine($"auth_target 127.0.0.1:3310 {target.Database} {target.Instance}");
            if (purpose == "schema") await Schema(db, target, args.Length == 3);
            else if (purpose == "init") await Initialize(db);
            else
            {
                using var prune = new MySqlCommand("DELETE FROM auth_revocations WHERE expires_at<=NOW(6) ORDER BY expires_at LIMIT 500", db);
                int count;
                long total = 0;
                do { count = await prune.ExecuteNonQueryAsync(); total += count; } while (count == 500);
                Console.WriteLine($"auth_pruned {total}");
            }
            log.Information("{event} {purpose}", "auth_maintenance_success", purpose);
            return 0;
        }
        catch (Exception error)
        {
            log.Error("{event} {purpose} {reason}", "auth_maintenance_failed", purpose,
                error is MySqlException sql ? sql.Number.ToString() : error.GetType().Name);
            return 1;
        }
    }

    private static async Task Initialize(MySqlConnection db)
    {
        var user = Input("username");
        var name = Input("name");
        var password = Input("password", true);
        if (user.Trim() != user || Encoding.UTF8.GetByteCount(password) > 72 || Input("repeat", true) != password)
            throw new InvalidDataException();
        var hash = BCrypt.Net.BCrypt.HashPassword(password, 12);
        await using var tx = await db.BeginTransactionAsync();
        using var claim = new MySqlCommand("INSERT INTO auth_initialization(singleton) VALUES (1)", db, tx);
        await claim.ExecuteNonQueryAsync();
        using var exists = new MySqlCommand("SELECT 1 FROM auth_users LIMIT 1 FOR SHARE", db, tx);
        if (await exists.ExecuteScalarAsync() != null) throw new InvalidOperationException();
        using var insert = new MySqlCommand("INSERT INTO auth_users(username,name,password_hash,role) VALUES (@user,@name,@hash,'admin')", db, tx);
        insert.Parameters.AddWithValue("@user", user);
        insert.Parameters.AddWithValue("@name", name);
        insert.Parameters.AddWithValue("@hash", hash);
        await insert.ExecuteNonQueryAsync();
        await tx.CommitAsync();
    }

    private static string Digest(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

    // 最小权限连接看不到其他所有者的触发器等。初始化者在独立容器内会话执行一次性查询。
    internal static void VerifyInventory(AuthDatabase target, int connectionId, bool empty, Func<string, string> query)
    {
        var nonce = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
        var sql = $"""
            SELECT UPPER(SHA2(CONCAT_WS('|','{nonce}', DATABASE(), @@server_uuid, CURRENT_USER(),
                IS_USED_LOCK('auth_schema_001'),
                (SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'),
                (SELECT COUNT(*) FROM information_schema.VIEWS WHERE TABLE_SCHEMA=DATABASE()),
                (SELECT COUNT(*) FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE()),
                (SELECT COUNT(*) FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=DATABASE()),
                (SELECT COUNT(*) FROM information_schema.EVENTS WHERE EVENT_SCHEMA=DATABASE())),256));
            """;
        var expected = $"{nonce}|{target.Database}|{target.Instance}|root@localhost|{connectionId}|{(empty ? 0 : 4)}|0|0|0|0";
        if (query(sql) != Digest(expected)) throw new InvalidDataException("inventory_mismatch");
    }

    private static async Task Schema(MySqlConnection db, AuthDatabase target, bool apply)
    {
        using var reader = new StreamReader(typeof(AuthMaintenance).Assembly.GetManifestResourceStream("Auth001")!);
        var sql = (await reader.ReadToEndAsync()).ReplaceLineEndings("\n");
        var checksum = Digest(sql);
        async Task<string> Scalar(string query) => Convert.ToString(await new MySqlCommand(query, db).ExecuteScalarAsync()) ?? "";
        if (await Scalar("SELECT GET_LOCK('auth_schema_001',0)") != "1") throw new InvalidOperationException("busy");
        const string objects = """
            SELECT (SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()) +
                   (SELECT COUNT(*) FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE()) +
                   (SELECT COUNT(*) FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=DATABASE()) +
                   (SELECT COUNT(*) FROM information_schema.EVENTS WHERE EVENT_SCHEMA=DATABASE())
            """;
        var empty = await Scalar(objects) == "0";
        if (apply && (Input("confirm database") != target.Database || Input("confirm server_uuid") != target.Instance.ToString()))
            throw new InvalidDataException();
        string Query(string statement)
        {
            Console.WriteLine(statement);
            return Input("initializer inventory result");
        }
        VerifyInventory(target, db.ServerThread, empty, Query);
        if (empty)
        {
            Console.WriteLine("auth_pending 001");
            if (!apply) return;
            foreach (var ddl in sql.Split(';', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
                await new MySqlCommand(ddl, db).ExecuteNonQueryAsync();
        }
        if (await Scalar(objects) != "4") throw new InvalidDataException("unknown_objects");
        var definitions = new StringBuilder();
        foreach (var table in new[] { "auth_users", "auth_revocations", "auth_initialization", "auth_history" })
        {
            using var show = new MySqlCommand("SHOW CREATE TABLE " + table, db);
            await using var row = await show.ExecuteReaderAsync();
            if (!await row.ReadAsync()) throw new InvalidDataException();
            var definition = row.GetString(1);
            if (!definition.Contains("ENGINE=InnoDB") || !definition.Contains("utf8mb4_0900_bin"))
                throw new InvalidDataException();
            definitions.AppendLine(Regex.Replace(definition, @" AUTO_INCREMENT=\d+", ""));
        }
        var structure = Digest(definitions.ToString().ReplaceLineEndings("\n"));
        if (empty)
        {
            VerifyInventory(target, db.ServerThread, false, Query);
            using var record = new MySqlCommand("INSERT INTO auth_history(version,checksum,structure_hash) VALUES ('001',@sql,@structure)", db);
            record.Parameters.AddWithValue("@sql", checksum);
            record.Parameters.AddWithValue("@structure", structure);
            await record.ExecuteNonQueryAsync();
        }
        if (await Scalar("SELECT COUNT(*) FROM auth_history") != "1" ||
            await Scalar("SELECT CONCAT(checksum,structure_hash) FROM auth_history WHERE version='001'") != checksum + structure)
            throw new InvalidDataException("schema_drift");
        Console.WriteLine("auth_current 001");
    }
}

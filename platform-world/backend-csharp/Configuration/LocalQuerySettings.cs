// 专用启动入口仅接收脱敏读目录和已有读授权，不落盘，不改变其他宿主。
using System.Text.Json;
using System.Text.Json.Nodes;
using AIIS.Backend.app.Observation;
using AIIS.Backend.Infrastructure.Persistence;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.Configuration;

internal static class LocalQuerySettings
{
    internal static bool Daily { get; private set; }
    internal static ObservationProfile? Profile { get; private set; }
    private static readonly Dictionary<string,string> Permissions = new();
    internal static string Grants(string role) => Permissions[role];

    internal static void SetRuntimeProfile(JsonObject catalog, string database, string uuid) =>
        Profile = Parse(catalog, database, uuid) ?? throw new ArgumentException();

    internal static void Load(IConfiguration config)
    {
        if (!Console.IsInputRedirected) throw new ArgumentException();
        var payload = JsonNode.Parse(Console.ReadLine() ?? "")!.AsObject();
        Load(config, payload);
    }

    internal static void Load(IConfiguration config, JsonObject payload)
    {
        Daily = payload["daily"]?.GetValue<bool>() ?? false;
        foreach (var pair in payload["base"]!.AsObject())
            if (config[pair.Key] != pair.Value!.GetValue<string>()) throw new ArgumentException();
        foreach (var role in new[] { "Supervisor", "Operator" })
        {
            var old = JsonSerializer.Deserialize<string[]>(config["Auth:" + role + "PermissionsJson"]!)!;
            var extra = payload[role]!.Deserialize<string[]>()!;
            if (extra.Any(k => k is not ("equipment.read" or "monitor.read" or "energy.consumption.read" or "energy.pricing.read" or "energy.pricing.write")))
                throw new ArgumentException();
            Permissions[role] = JsonSerializer.Serialize(old.Union(extra));
        }
        Profile = Parse(payload["profile"] as JsonObject, config["SharedDev:Database"], config["SharedDev:ServerUuid"]);
    }

    internal static ObservationProfile? Parse(JsonObject? doc, string? schema, string? uuid)
    {
        if (doc == null || doc["target"]?["schema"]?.GetValue<string>() != schema ||
            doc["target"]?["serverUuid"]?.GetValue<string>() != uuid) return null;
        return new ObservationProfile(doc);
    }

    // 仅查询当前连接和元数据。沿用 SharedDatabase 的每连接验证。
    internal static async Task<int> Verify(SharedDatabase target)
    {
        try
        {
            using var connection = new MySqlConnection(target.Connection);
            await connection.OpenAsync();
            await target.Verify(connection, CancellationToken.None, preflight: true);
            await using var tx = await connection.BeginTransactionAsync();
            using var cmd = connection.CreateCommand();
            cmd.Transaction = tx;
            cmd.CommandText = "SHOW GRANTS";
            List<string> grants = [];
            using (var r = await cmd.ExecuteReaderAsync())
                while (await r.ReadAsync()) grants.Add(r.GetString(0));
            var schema = connection.Database.Replace("_", "\\_");
            if (grants.Count != 2 || !grants.Any(g => g.StartsWith("GRANT USAGE ON *.* TO ")) ||
                !grants.Any(g => g.StartsWith($"GRANT ALL PRIVILEGES ON `{schema}`.* TO ")) ||
                grants.Any(g => g.Contains("WITH GRANT OPTION"))) return 2;
            var store = new AIIS.Backend.app.Acquisition.FactStore(connection,tx,CancellationToken.None);
            foreach (var op in new[] { "browse","history","options","history_options","detail","sources" })
                await store.Verify(op);
            cmd.CommandText = "SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()";
            HashSet<string> actual = [];
            using (var r = await cmd.ExecuteReaderAsync())
                while (await r.ReadAsync()) actual.Add(r.GetString(0)+"."+r.GetString(1));
            if (!File.ReadLines("read-columns.txt").All(actual.Contains)) return 3;
            await CheckMetadata(cmd);
            await tx.RollbackAsync();
            Console.WriteLine(Profile == null ? "catalog_unavailable" : "target_schema_grants_catalog_ok");
            return Profile == null ? 4 : 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e.GetType().Name);
            return 1;
        }
    }

    private static async Task CheckMetadata(MySqlCommand cmd)
    {
        cmd.CommandText = """
            SELECT @@session.transaction_read_only=1
            AND NOT EXISTS(SELECT 1 FROM information_schema.KEY_COLUMN_USAGE
              WHERE (REFERENCED_TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME='maintenance_logs')
                 OR (TABLE_SCHEMA=DATABASE() AND TABLE_NAME='maintenance_logs' AND REFERENCED_TABLE_NAME IS NOT NULL))
            AND NOT EXISTS(SELECT 1 FROM information_schema.TRIGGERS
              WHERE TRIGGER_SCHEMA=DATABASE() AND EVENT_OBJECT_TABLE<>'acq_plc_facts_history')
            AND NOT EXISTS(SELECT 1 FROM information_schema.EVENTS WHERE EVENT_SCHEMA=DATABASE())
            AND NOT EXISTS(SELECT 1 FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=DATABASE())
            AND NOT EXISTS(SELECT 1 FROM information_schema.VIEWS WHERE TABLE_SCHEMA=DATABASE())
            AND EXISTS(SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()
              AND TABLE_NAME='maintenance_logs' AND ENGINE='InnoDB')
            """;
        if (Convert.ToInt32(await cmd.ExecuteScalarAsync()) != 1) throw new InvalidOperationException();
    }
}

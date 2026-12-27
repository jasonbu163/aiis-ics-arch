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
    internal static Task<int> Verify(SharedDatabase target) =>
        Verify(async () =>
        {
            using var connection = new MySqlConnection(target.Connection);
            await connection.OpenAsync();
            await target.Verify(connection, CancellationToken.None, preflight: true);
            await using var tx = await connection.BeginTransactionAsync();
            using var cmd = connection.CreateCommand();
            cmd.Transaction = tx;
            await SharedSchema.Verify(cmd, CancellationToken.None, target.Daily);
            await tx.RollbackAsync();
        });

    internal static async Task<int> Verify(Func<Task> preflight)
    {
        try
        {
            await preflight();
            Console.WriteLine(Profile == null ? "catalog_unavailable" : "target_schema_catalog_ok");
            return Profile == null ? 4 : 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e.GetType().Name);
            return 1;
        }
    }
}

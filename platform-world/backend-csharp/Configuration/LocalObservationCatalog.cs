// 仅保留本机查询需要的字段。兼容目录先验证原结构，再丢弃机器摘要和写授权。
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using AIIS.Backend.app.Observation;

namespace AIIS.Backend.Configuration;

internal static class LocalObservationCatalog
{
    private static void Require(bool condition)
    {
        if (!condition) throw new ArgumentException();
    }

    private static void Fields(JsonObject row, string required, string optional = "")
    {
        var keys = required.Split(' ');
        Require(keys.All(k => row[k] != null) &&
                row.All(p => p.Value != null && (keys.Contains(p.Key) || optional.Split(' ').Contains(p.Key))));
    }

    private static string Id(JsonNode? node, int limit = 64)
    {
        var value = node!.GetValue<string>();
        Require(value.Length > 0 && value.Length <= limit && value.Trim() == value && !Regex.IsMatch(value, @"\p{C}"));
        return value;
    }

    internal static JsonObject Project(JsonObject source, bool compatibility)
    {
        Fields(source, "target devices producers readScopes historyRules groupSettings", "meters meterReadScopes");
        var target = source["target"]!.AsObject();
        if (!compatibility) Fields(target, "serverUuid schema");
        var uuid = target["serverUuid"]!.GetValue<string>();
        Require(Guid.ParseExact(uuid, "D").ToString("D") == uuid);
        JsonArray devices = [], producers = [];
        JsonObject result = new()
        {
            ["target"] = new JsonObject { ["schema"] = Id(target["schema"]), ["serverUuid"] = uuid },
            ["devices"] = devices, ["producers"] = producers
        };
        foreach (var key in new[] { "meters", "meterReadScopes", "readScopes", "historyRules", "groupSettings" })
            if (source.ContainsKey(key)) result[key] = source[key]!.DeepClone();

        const string basic = "equipmentId nameZh nameEn staleAfterSeconds futureToleranceSeconds";
        foreach (var item in source["devices"]!.AsArray())
        {
            var device = item!.AsObject();
            if (compatibility && device.ContainsKey("plcId"))
            {
                Fields(device, basic + " plcId dbNumber taskPointId idleValue maxTaskAgeSeconds");
                Id(device["plcId"], 128);
                Id(device["taskPointId"], 128);
                Require(device["dbNumber"]!.GetValue<int>() is >= 1 and <= 65535 &&
                        device["maxTaskAgeSeconds"]!.GetValue<int>() is >= 1 and <= 86400);
                _ = device["idleValue"]!.GetValue<string>();
            }
            else Fields(device, basic);
            Id(device["equipmentId"]);
            devices.Add(new JsonObject(basic.Split(' ').Select(k => KeyValuePair.Create(k, device[k]?.DeepClone()))));
        }
        foreach (var item in result["meters"]?.AsArray() ?? [])
        {
            Fields(item!.AsObject(), "meterId nameZh nameEn");
            Id(item["meterId"]);
        }
        // 复用原业务目录对 ID 唯一性、时限、名称、角色读域和引用完整性的校验。
        var catalog = new ObservationProfile(result);
        ValidateRows(result["historyRules"], catalog.Devices, "intervalSeconds");
        ValidateRows(result["groupSettings"], catalog.Devices, "staleAfterSeconds");

        HashSet<string> identities = [], hashes = [];
        foreach (var item in source["producers"]!.AsArray())
        {
            var row = item!.AsObject();
            var id = Id(row["producerId"]);
            Require(identities.Add(id));
            var conflictKey = Regex.IsMatch(id, @"\Aobsreg_[0-9a-f]{57}\z");
            if (compatibility)
            {
                Fields(row, "producerId tokenSha256 kind enabled grants", "mappingId mappingRevision sourceId energyGrants");
                var hash = row["tokenSha256"]!.GetValue<string>();
                Require(Regex.IsMatch(hash, @"\A[0-9a-f]{64}\z") && hashes.Add(hash));
                Require(row["kind"]!.GetValue<string>() is "sma" or "external" or "other");
                _ = row["enabled"]!.GetValue<bool>();
                Require(row.ContainsKey("mappingId") == row.ContainsKey("mappingRevision"));
                if (row.ContainsKey("mappingId"))
                {
                    Id(row["mappingId"]);
                    Id(row["mappingRevision"], 32);
                }
                if (row["sourceId"]?.GetValue<string>() is { Length: > 0 }) Id(row["sourceId"], 128);
                ValidateRows(row["grants"], catalog.Devices, "target");
                if (row.ContainsKey("energyGrants")) ValidateRows(row["energyGrants"], catalog.Meters, "meterId");
            }
            else
            {
                Fields(row, "producerId");
                Require(conflictKey);
            }
            if (conflictKey) producers.Add(new JsonObject { ["producerId"] = id });
        }
        return result;
    }

    private static void ValidateRows(JsonNode? rows, IReadOnlyDictionary<string, JsonObject> catalog, string kind)
    {
        HashSet<(string, string, string)> seen = [];
        foreach (var item in rows!.AsArray())
        {
            var row = item!.AsObject();
            Fields(row, kind switch
            {
                "meterId" => "meterId groupKey metricKeys",
                "staleAfterSeconds" => "equipmentId groupKey staleAfterSeconds",
                _ => "equipmentId groupKey metricKeys " + kind
            });
            var id = Id(row[kind == "meterId" ? "meterId" : "equipmentId"]);
            var target = kind == "target" ? row["target"]!.GetValue<string>() : "";
            Require(kind != "target" || target is "latest" or "history");
            Require(catalog.ContainsKey(id) && seen.Add((id, Id(row["groupKey"]), target)));
            if (kind is "staleAfterSeconds" or "intervalSeconds") Require(row[kind]!.GetValue<int>() > 0);
            if (kind == "staleAfterSeconds") continue;
            HashSet<string> metrics = [];
            foreach (var node in row["metricKeys"]!.AsArray()) Require(metrics.Add(Id(node)));
        }
    }
}

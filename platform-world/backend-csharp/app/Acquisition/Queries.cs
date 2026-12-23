// 历史按采集时间及 ID 排序，未指定窗口限最近 50 条；实时仅展示当前登记代次。
using System.Text.Json;
using System.Text.Json.Nodes;
using static AIIS.Backend.app.Acquisition.Rules;
using Data = System.Collections.Generic.Dictionary<string, object?>;
namespace AIIS.Backend.app.Acquisition;

internal sealed partial class FactStore
{
    private const string SummaryColumns = "id,instance_id,sample_id,plc_id,db_number,group_id,config_revision,source_type,source_generation,source_seq,sampled_at,stored_at";
    internal static object Page(object items, long total, int page, int size) => new { items, total, page, pageSize = size, totalPages = (total + size - 1) / size };
    private static Data Summary(Row row, int count) => new()
    {
        ["id"] = row.Text("id"),
        ["instanceId"] = row.Text("instance_id"),
        ["sampleId"] = row.Text("sample_id"),
        ["plcId"] = row.Text("plc_id"),
        ["dbNumber"] = row.Long("db_number"),
        ["groupId"] = row.Text("group_id"),
        ["configRevision"] = row.Text("config_revision"),
        ["sourceType"] = row.Text("source_type"),
        ["sourceGeneration"] = row.Text("source_generation"),
        ["sourceSeq"] = row.Text("source_seq"),
        ["sampledAt"] = row.Wire("sampled_at"),
        ["storedAt"] = row.Wire("stored_at"),
        ["pointCount"] = count
    };
    private static JsonNode? NumberValue(JsonNode? value, string? type, string? quality)
    {
        if (type is not ("REAL" or "LREAL") || quality != "good") return value;
        var token = value?.ToString() ?? throw Unavailable();
        var parsed = JsonNode.Parse(token);
        if (parsed?.GetValueKind() != JsonValueKind.Number || !double.IsFinite(parsed.GetValue<double>()) || type == "REAL" && !Real(token)) throw Unavailable();
        return parsed;
    }
    internal static Data Detail(Row row, bool full)
    {
        var contract = row.Text("ingest_contract");
        if (contract is not (null or "plc-facts/v2" or "plc-facts/v3")) throw Unavailable();
        if (contract == "plc-facts/v3" && !full) throw Conflict("full_sample_required");
        var points = JsonNode.Parse(row.Text("points_json")!)!.AsArray();
        foreach (var p in points)
            if (p!["dataType"]?.ToString() is "REAL" or "LREAL" && p["quality"]?.ToString() == "good")
                p["value"] = NumberValue(p["value"], p["dataType"]!.ToString(), "good");
        var result = Summary(row, points.Count);
        result["points"] = points;
        if (full) result["ingestContract"] = contract;
        return result;
    }
    internal async Task<object> Options(bool history, DateTime now)
    {
        var sql = history ? $"SELECT DISTINCT plc_id,db_number FROM {History} WHERE expires_at>@p0" :
            $"SELECT h.plc_id,h.db_number FROM {History} h JOIN {Registry} USING(plc_id) WHERE h.expires_at>@p0 UNION " +
            $"SELECT l.plc_id,l.db_number FROM {Latest} l JOIN {Registry} USING(plc_id,instance_id,source_generation) WHERE l.expires_at>@p0";
        var rows = await Rows(sql + " ORDER BY plc_id,db_number", now);
        return new { items = rows.GroupBy(r => r.Text("plc_id")).Select(g => new { plcId = g.Key, dbNumbers = g.Select(r => r.Long("db_number")) }) };
    }
    internal async Task<object> Query(string mode, Dictionary<string, string> q, string? id, DateTime now, int page, int size)
    {
        if (mode == "options") return await Options(q.GetValueOrDefault("view") switch { null => false, "history" => true, _ => throw new Failure() }, now);
        if (mode == "detail")
        {
            var full = q.GetValueOrDefault("fullSample") switch { null or "false" => false, "true" => true, _ => throw new Failure() };
            if (!long.TryParse(id, out var n) || n < 1 || n.ToString() != id) throw new Failure("not_found", 404);
            return Detail(await One($"SELECT {SummaryColumns},points_json,ingest_contract FROM {History} WHERE id=@p0 AND expires_at>@p1", n, now)
                ?? throw new Failure("not_found", 404), full);
        }
        var plc = q.GetValueOrDefault("plcId");
        var db = q.GetValueOrDefault("dbNumber");
        var args = new List<object> { now };
        string Bind(object v) { args.Add(v); return "@p" + (args.Count - 1); }
        var where = " WHERE h.expires_at>@p0";
        if (plc != null) where += " AND h.plc_id=" + Bind(Key(Id(plc))!);
        if (db != null) where += " AND h.db_number=" + Bind(int.TryParse(db, out var number) && number is > 0 and <= 65535 ? number : throw new Failure());
        var offset = (page - 1L) * size;
        if (mode == "history")
        {
            var from = q.GetValueOrDefault("from"); var to = q.GetValueOrDefault("to");
            var inclusive = q.GetValueOrDefault("endInclusive")?.ToLowerInvariant() switch
            {
                null or "false" or "0" or "no" or "f" or "n" or "off" => false,
                "true" or "1" or "yes" or "t" or "y" or "on" => true,
                _ => throw new Failure()
            };
            if ((from == null) != (to == null)) throw new Failure();
            if (from != null)
            {
                var start = Time(from); var end = Time(to);
                if (start > end || start == end && !inclusive || end - start > TimeSpan.FromDays(7)) throw new Failure();
                where += " AND sampled_at>=" + Bind(start) + " AND sampled_at" + (inclusive ? "<=" : "<") + Bind(end);
            }
            var source = $" FROM {History} h" + where;
            var sql = $"SELECT {SummaryColumns},JSON_LENGTH(points_json) AS n" + source + " ORDER BY sampled_at DESC,id DESC";
            var rows = await Rows(sql + (from == null ? " LIMIT 50" : " LIMIT " + Bind(size) + " OFFSET " + Bind(offset)), [.. args]);
            var count = from == null ? rows.Count : (await One("SELECT COUNT(*) AS n" + source, [.. args.Take(args.Count - 2)]))!.Long("n");
            var selection = from == null ? rows.Skip((int)Math.Min(50, offset)).Take(size) : rows;
            return Page(selection.Select(r => Summary(r, (int)r.Long("n"))), count, page, size);
        }
        var browse = mode == "browse";
        if (!browse && (plc == null || db == null)) throw new Failure();
        if (plc != null && await One($"SELECT plc_id FROM {Registry} WHERE plc_id=@p0", Key(plc)) == null) throw Scope();
        if (!browse && q.GetValueOrDefault("pointId") is string point) where += " AND h.point_id=" + Bind(Key(Id(point))!);
        if (browse && q.GetValueOrDefault("pointSearch")?.Trim() is { Length: > 0 } search)
        {
            if (search.EnumerateRunes().Count() > 128) throw new Failure();
            var pattern = Bind("%" + search.Replace("!", "!!").Replace("%", "!%").Replace("_", "!_") + "%");
            where += $" AND (CONVERT(h.point_id USING utf8mb4) COLLATE utf8mb4_0900_as_ci LIKE {pattern} ESCAPE '!' OR h.point_name COLLATE utf8mb4_0900_as_ci LIKE {pattern} ESCAPE '!')";
        }
        var sourceSql = $" FROM {Latest} h JOIN {Registry} r USING(plc_id,instance_id,source_generation)" + where;
        var total = browse ? (await One("SELECT COUNT(*) AS n" + sourceSql, [.. args]))!.Long("n") : 0;
        var latest = await Rows("SELECT h.*,r.source_type" + sourceSql + " ORDER BY h.plc_id,h.db_number,h.point_id" + (browse ? " LIMIT " + Bind(size) + " OFFSET " + Bind(offset) : ""), [.. args]);
        var items = latest.Select(r =>
        {
            var data = new Data();
            foreach (var key in new[] { "point_id", "data_type", "quality", "reason", "instance_id", "source_generation", "source_seq", "sample_id", "source_type" })
                data[System.Text.RegularExpressions.Regex.Replace(key, "_(.)", m => m.Groups[1].Value.ToUpperInvariant())] = r.Text(key);
            data["observedAt"] = r.Wire("observed_at"); data["name"] = r.Text("point_name") ?? r.Text("point_id");
            data["value"] = NumberValue(JsonNode.Parse(r.Text("value_json") ?? "null"), r.Text("data_type"), r.Text("quality"));
            if (browse) { data["plcId"] = r.Text("plc_id"); data["dbNumber"] = r.Long("db_number"); }
            return data;
        }).ToArray();
        return browse ? Page(items, total, page, size) : new { items };
    }
}

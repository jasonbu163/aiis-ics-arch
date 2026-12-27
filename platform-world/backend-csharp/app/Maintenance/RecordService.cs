// 三类台账按请求执行单事务，状态和下次保养日以业务事实重新计算。
using AIIS.Backend.Common.Time;
using AIIS.Backend.Infrastructure.Persistence;
using MySql.Data.MySqlClient;
using System.Text.Json;
using Data = System.Collections.Generic.Dictionary<string, object?>;
using Items = System.Collections.Generic.Dictionary<string, System.Text.Json.JsonElement>;
using static AIIS.Backend.app.Maintenance.RecordKind;
namespace AIIS.Backend.app.Maintenance;

internal sealed class RecordService(SharedContext context, TimeProvider clock, ILogger<RecordService> logger)
{
    internal async Task<object?> Run(Operation op, Inputs input, CancellationToken ct)
    {
        var kind = From(op.Config ? (string)input.Query["recordType"]! : op.Group);
        var connection = await context.Open(ct);
        await using var tx = await connection.BeginTransactionAsync(ct);
        var store = new RecordStore(connection, tx, ct);
        var now = TimeZoneInfo.ConvertTime(clock.GetUtcNow(), Inputs.Shanghai).DateTime;
        var today = DateOnly.FromDateTime(now);
        object? result;
        try
        {
            if (context.LocalOnly && !op.Config && kind == Log) await store.VerifyLog(op.Method);
            if (op.Group == "field-configs")
            {
                if (op.Method == "PUT") await store.SaveFields(kind, (List<Data>)input.Body["fields"]!);
                result = new { recordType = kind.Name, fields = await store.Fields(kind, integration: op.Public) };
            }
            else if (op.Group == "type-configs")
                result = op.Method == "GET" ? new { recordType = kind.Name, items = await store.Types(kind, op.Public) } :
                    await store.SaveType(kind, input.Body, input.Query.GetValueOrDefault("code") as string);
            else if (op.Method == "GET") result = await Read(store, kind, input.Query, op.Public, today);
            else if (op.Method == "DELETE")
            {
                var id = (int)input.Query["id"]!;
                await store.Get(kind, id, false, true);
                await store.Delete(kind, id);
                result = null;
            }
            else result = await Write(store, kind, input, op.Public, now);
        }
        catch (MySqlException ex) when (ex.Number is 1062 or 1451 or 1452 or 3819)
        {
            throw kind == Stop && !op.Public && !op.Config ? new Rejected(400, "", "auxiliary.conflict") :
                new Rejected(409, "Conflicting maintenance record or field definition");
        }
        if (op.Method != "GET")
        {
            await tx.CommitAsync(ct);
            logger.LogInformation("maintenance.{Operation} completed", op.Name);
        }
        return result;
    }

    private static async Task<object> Read(RecordStore store, RecordKind kind, Data query, bool integration, DateOnly today)
    {
        if (query.GetValueOrDefault("id") is int id)
        {
            var row = await store.Get(kind, id, integration);
            return Output(kind, row, today, integration ? (await store.Fields(kind, integration: true)).Select(f => (string)f["fieldKey"]!).ToHashSet() : null);
        }
        var (rows, total) = await store.List(kind, query, today);
        var fields = (await store.Fields(kind)).Where(f => f["enabled"] is true).ToList();
        var allowed = integration ? fields.Select(f => (string)f["fieldKey"]!).ToHashSet() : null;
        var page = new Data
        {
            ["items"] = rows.Select(r => Output(kind, r, today, allowed)).ToList(),
            ["total"] = total,
            ["page"] = query.GetValueOrDefault("page", 1),
            ["pageSize"] = query.GetValueOrDefault("pageSize", 20)
        };
        if (!integration)
        {
            page["fieldDefinitions"] = fields;
            if (kind.Type != null) page["typeOptions"] = await store.Types(kind, options: true);
        }
        return page;
    }

    internal static Data Output(RecordKind kind, Data row, DateOnly today, HashSet<string>? allowed)
    {
        var result = kind.Data.Concat(["id", "created_at", "updated_at", "source"]).Select(Camel).ToDictionary(k => k, k => row.GetValueOrDefault(k));
        if (kind == Stop) result["status"] = row.GetValueOrDefault("endTime") == null ? "active" : "completed";
        if (kind == Log) (result["nextDate"], result["status"]) = Schedule(result["lastDate"] as DateOnly?, result["cycleDays"] as int?, today, false);
        if (kind.Type != null) result[Camel(kind.Type)] = kind.Normalize(result[Camel(kind.Type)] as string);
        var items = row.GetValueOrDefault("customValues") as Items ?? [];
        result["items"] = items.Where(x => allowed == null || allowed.Contains(x.Key)).ToDictionary();
        foreach (var key in result.Keys.ToArray()) if (result[key] is DateTime stamp) result[key] = BusinessTime.ProfileTime(stamp);
        return result;
    }

    internal static void ValidateItems(List<Data> fields, Items items, bool integration, bool required)
    {
        var writable = fields.Where(f => f["enabled"] is true && f[integration ? "writableViaApi" : "editableOnWeb"] is true)
            .ToDictionary(f => (string)f["fieldKey"]!);
        foreach (var (key, value) in items)
        {
            if (!writable.TryGetValue(key, out var field) || !(value.ValueKind switch
            {
                JsonValueKind.Null => field["required"] is false,
                JsonValueKind.String => Equals(field["valueType"], "string"),
                JsonValueKind.True or JsonValueKind.False => Equals(field["valueType"], "boolean"),
                JsonValueKind.Number => Equals(field["valueType"], "number") && double.IsFinite(value.GetDouble()),
                _ => false
            })) throw new Rejected(422, "Unknown, disabled, non-writable or invalid custom field");
        }
        if (required && writable.Any(x => x.Value["required"] is true && !items.ContainsKey(x.Key)))
            throw new Rejected(422, "Required custom field missing");
    }

    private static async Task<object> Write(RecordStore store, RecordKind kind, Inputs input, bool integration, DateTime now)
    {
        var id = input.Query.GetValueOrDefault("id") as int?;
        var prior = id == null ? new Data() : await store.Get(kind, id.Value, false, true);
        var data = input.Body;
        var modern = integration || data.ContainsKey("items") || data.ContainsKey("equipmentCode");
        data.Remove("items", out var incoming);
        var items = incoming as Items ?? [];
        object? Value(string key) => data.GetValueOrDefault(key, prior.GetValueOrDefault(key));
        if (kind == Stop && id == null && modern && Value("lineCode") == null) throw new Rejected(422, "lineCode is required");
        var today = DateOnly.FromDateTime(now);
        if (kind == Log)
        {
            var last = Value("lastDate") as DateOnly?;
            if (last?.Year < 1000) throw new Rejected(422, "Maintenance date out of range");
            (data["nextDate"], data["status"]) = Schedule(last, Value("cycleDays") as int?, today, true);
        }
        else
        {
            var end = Value(kind == Stop ? "endTime" : "recoveredAt") as DateTime?;
            if (Value(Camel(kind.Event)) is not DateTime start || end < start) throw new Rejected(422, "Invalid record time order");
            if (data.ContainsKey("status") && data["status"] == null) throw new Rejected(422, "status must not be null");
            if (kind == Stop) data["status"] = end == null ? "active" : "completed";
            else
            {
                if (Value("equipmentCode") == null || Value("faultName") == null) throw new Rejected(422, "Device code and fault name must not be null");
                if (id == null) data.TryAdd("status", "open");
            }
        }
        if (kind.Type != null && data.TryGetValue(Camel(kind.Type), out var supplied))
        {
            var key = Camel(kind.Type);
            var code = kind.Normalize(supplied as string);
            if (!string.IsNullOrEmpty(code))
            {
                if (code == kind.Normalize(prior.GetValueOrDefault(key) as string)) data[key] = prior[key];
                else if (await store.Type(kind, code) is not { } option || option["enabled"] is not true) throw Rejected.Type(422, "invalid_type");
                else data[key] = code;
            }
        }
        ValidateItems(await store.Fields(kind), items, integration, id == null && modern);
        if (items.Count > 0 || id == null)
        {
            var merged = prior.GetValueOrDefault("customValues") as Items ?? [];
            foreach (var pair in items) merged[pair.Key] = pair.Value;
            data["customValues"] = JsonSerializer.Serialize(merged);
        }
        data["updatedAt"] = now;
        if (id == null)
        {
            data["createdAt"] = now;
            data["source"] = integration ? "integration" : "web";
            id = await store.Save(kind.Table, data);
        }
        else await store.Save(kind.Table, data, "id=@p0", id);
        if (integration) return new { id };
        foreach (var pair in data) if (pair.Key != "customValues") prior[pair.Key] = pair.Value;
        prior["id"] = id;
        if (data.TryGetValue("customValues", out var json)) prior["customValues"] = JsonSerializer.Deserialize<Items>((string)json!);
        return Output(kind, prior, today, null);
    }
}

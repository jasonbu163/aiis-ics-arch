// PLC 登记、接管和删除均在锁定当前来源后检查版本与历史代次。
using System.Text.Json;
using static AIIS.Backend.app.Acquisition.Rules;
namespace AIIS.Backend.app.Acquisition;

internal sealed partial class FactStore
{
    private const string Registry = "acq_plc_source_registry";
    private const string History = "acq_plc_facts_history";
    private const string Latest = "acq_plc_facts_latest";
    private static object Source(Row row) => new
    {
        sourceType = row.Text("source_type"),
        instanceId = row.Text("instance_id"),
        plcId = row.Text("plc_id"),
        sourceGeneration = row.Text("source_generation"),
        registrationRevision = row.Text("registration_revision"),
        createdAt = row.Wire("created_at"),
        updatedAt = row.Wire("updated_at")
    };
    internal async Task<object> Sources(int page, int size)
    {
        var total = (await One($"SELECT COUNT(*) AS n FROM {Registry}"))!.Long("n");
        var rows = await Rows($"SELECT plc_id,instance_id,source_type,source_generation,registration_revision,created_at,updated_at FROM {Registry} ORDER BY plc_id LIMIT @p0 OFFSET @p1", size, (page - 1L) * size);
        return Page(rows.Select(Source), total, page, size);
    }
    private static string Kind(JsonElement body) => body.String("sourceType") is "daa" or "external" ? body.String("sourceType") : throw new Failure();
    internal async Task<object> Register(JsonElement body, bool create)
    {
        if (create) body.Keys("sourceType", "plcId", "instanceId", "sourceGeneration");
        else body.Keys("action", "plcId", "expected", "sourceType", "replacement", "confirmTakeover", "confirmDelete");
        var plc = Key(Id(body.String("plcId")));
        var current = await One($"SELECT * FROM {Registry} WHERE plc_id=@p0 FOR UPDATE", plc);
        var action = create ? "create" : body.String("action");
        var revision = Guid.NewGuid().ToString();
        var retired = current == null ? new List<string>() : JsonSerializer.Deserialize<List<string>>(current.Text("retired_generations")!)!;
        bool Present(string key) => body.TryGetProperty(key, out var v) && v.ValueKind != JsonValueKind.Null;
        if (!create)
        {
            if (!body.TryGetProperty("expected", out var expected)) throw new Failure();
            expected.Keys("instanceId", "sourceGeneration", "registrationRevision");
            var instance = Id(expected.String("instanceId"));
            var generation = Id(expected.String("sourceGeneration"));
            var prior = Id(expected.String("registrationRevision"));
            if (action is not ("delete" or "edit" or "takeover") || Present("sourceType") != (action == "edit") || Present("replacement") != (action == "takeover") ||
                Present("confirmTakeover") != (action == "takeover") || Present("confirmDelete") != (action == "delete") ||
                action == "takeover" && body.GetProperty("confirmTakeover").ValueKind != JsonValueKind.True ||
                action == "delete" && body.GetProperty("confirmDelete").ValueKind != JsonValueKind.True) throw new Failure();
            if (current == null) throw new Failure("not_found", 404);
            if (current.Text("instance_id") != instance || current.Text("source_generation") != generation || current.Text("registration_revision") != prior) throw Conflict("revision_conflict");
            if (action == "delete")
            {
                await Execute($"DELETE FROM {Registry} WHERE plc_id=@p0", plc);
                return new { outcome = "deleted", source = Source(current) };
            }
        }
        var next = action == "takeover" ? body.GetProperty("replacement") : body;
        if (action == "takeover") next.Keys("sourceType", "instanceId", "sourceGeneration");
        var type = Kind(next);
        string outcome;
        if (action == "edit")
        {
            outcome = current!.Text("source_type") == type ? "unchanged" : "updated";
            if (outcome == "updated") await Execute($"UPDATE {Registry} SET source_type=@p0,registration_revision=@p1,updated_at=CURRENT_TIMESTAMP(6) WHERE plc_id=@p2", type, revision, plc);
        }
        else
        {
            var instance = Id(next.String("instanceId"));
            var gen = Id(next.String("sourceGeneration"));
            if (create && current != null)
            {
                if (current.Text("instance_id") != instance || current.Text("source_generation") != gen || current.Text("source_type") != type) throw Conflict("source_conflict");
                return new { outcome = "unchanged", source = Source(current) };
            }
            if (current != null) retired.Add(current.Text("source_generation")!);
            if (retired.Contains(gen)) throw Conflict("generation_reused");
            foreach (var table in new[] { History, Latest })
                if (await One($"SELECT plc_id FROM {table} WHERE plc_id=@p0 AND source_generation=@p1 LIMIT 1 FOR SHARE", plc, Key(gen)) != null) throw Conflict("generation_reused");
            var args = new object?[] { plc, Key(instance), Key(gen), type, revision, JsonSerializer.Serialize(retired) };
            if (create) await Execute($"INSERT INTO {Registry}(plc_id,instance_id,source_generation,source_type,registration_revision,retired_generations) VALUES(@p0,@p1,@p2,@p3,@p4,@p5)", args);
            else await Execute($"UPDATE {Registry} SET instance_id=@p1,source_generation=@p2,source_type=@p3,registration_revision=@p4,retired_generations=@p5,updated_at=CURRENT_TIMESTAMP(6) WHERE plc_id=@p0", args);
            outcome = create ? "created" : "replaced";
        }
        return new { outcome, source = Source((await One($"SELECT * FROM {Registry} WHERE plc_id=@p0", plc))!) };
    }
}

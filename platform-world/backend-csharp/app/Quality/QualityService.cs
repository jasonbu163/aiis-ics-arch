// 配置、任务号行按固定顺序加锁。只在本事务提交一次，未知结果不重发。
using System.Text.Json.Nodes;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using AIIS.Backend.app.User.Management;
namespace AIIS.Backend.app.Quality;

internal sealed class QualityService(SharedContext db)
{
    private const string Projection = "SELECT id,task_no taskNo,target_key targetKey,CAST(items AS CHAR) items,created_at createdAt,updated_at updatedAt FROM quality_main";
    internal static object Result(Dictionary<string, object?> row, JsonArray fields)
    {
        var values = JsonNode.Parse((string)row["items"]!)!.AsObject();
        return new
        {
            id = row["id"]!.ToString(),
            taskNo = row["taskNo"],
            targetKey = row["targetKey"],
            items = fields.Select(x => x!["name"]!.ToString()).ToDictionary(k => k, k => values[k]),
            createdAt = row["createdAt"],
            updatedAt = row["updatedAt"]
        };
    }

    internal async Task<object> Execute(int pw, JsonObject input, CancellationToken ct)
    {
        var store = new FoundationStore(db, ct);
        await using var tx = await store.Begin();
        var write = pw is 166 or 170 or 171 or 174;
        var suffix = write ? " FOR UPDATE" : "";
        var config = (await store.Rows("SELECT revision,CAST(definitions AS CHAR) definitions FROM quality_field_config WHERE id=1" + suffix)).SingleOrDefault()
            ?? throw new TaskFailure(503, "quality.unavailable", null, "configuration_missing");
        var revision = Convert.ToInt64(config["revision"]);
        var definitions = JsonNode.Parse((string)config["definitions"]!)!.AsArray();
        var enabled = new JsonArray(definitions.Where(d => d!["enabled"]!.GetValue<bool>()).Select(d => d!.DeepClone()).ToArray());
        object data;
        if (pw is 165 or 166 or 167)
        {
            if (pw == 166)
            {
                if (input["revision"]!.GetValue<long>() != revision) throw new TaskFailure(409, "quality.config_revision_conflict", "revision");
                var next = Rules.Normalize(definitions, input["definitions"]!.AsArray());
                if (!JsonNode.DeepEquals(definitions, next))
                {
                    var text = next.ToJsonString();
                    await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE quality_field_config SET definitions={text},revision=revision+1,updated_at=NOW(6) WHERE id=1", ct);
                    definitions = next;
                    revision++;
                }
            }
            data = new { revision, definitions = pw == 167 ? enabled : definitions };
        }
        else if (pw is 168 or 172)
        {
            var page = input["page"]!.GetValue<int>();
            var size = input["pageSize"]!.GetValue<int>();
            var end = input["endInclusive"]?.GetValue<bool>() == true ? "<=" : "<";
            var filter = $" WHERE (@p0 IS NULL OR task_no=@p0) AND (@p1 IS NULL OR target_key=@p1) AND (@p2 IS NULL OR created_at>=@p2) AND (@p3 IS NULL OR created_at{end}@p3)";
            object?[] args = [input["taskNo"]?.ToString(), input["targetKey"]?.ToString(), input["createdFrom"]?.GetValue<DateTime>(), input["createdTo"]?.GetValue<DateTime>()];
            var total = await store.Scalar("SELECT COUNT(*) FROM quality_main" + filter, args);
            var rows = await store.Rows(Projection + filter + " ORDER BY created_at DESC,id DESC LIMIT @p4 OFFSET @p5", [.. args, size, (long)(page - 1) * size]);
            var output = new Dictionary<string, object> { ["total"] = total, ["page"] = page, ["pageSize"] = size, ["totalPages"] = (total + size - 1) / size, ["items"] = rows.Select(r => Result(r, enabled)).ToArray() };
            if (pw == 168) output["fields"] = enabled;
            data = output;
        }
        else
        {
            var task = input["taskNo"]!.ToString();
            var patch = input["items"]?.AsObject() ?? new JsonObject();
            if (pw is 171 or 174) Rules.Validate(patch, enabled, pw == 171);
            var existing = (await store.Rows(Projection + " WHERE task_no=@p0" + suffix, task)).SingleOrDefault();
            if (existing == null && pw is 169 or 171 or 173) throw new TaskFailure(404, "quality.not_found", "taskNo");
            if (!write) data = Result(existing!, enabled);
            else
            {
                if (pw == 170)
                {
                    if (existing != null) throw new TaskFailure(409, "quality.task_no_conflict", "taskNo");
                    Rules.Validate(patch, enabled, true);
                }
                var target = input["targetKey"]?.ToString();
                var outcome = "unchanged";
                if (existing == null)
                {
                    var json = patch.ToJsonString();
                    await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO quality_main(task_no,target_key,items,created_at,updated_at) VALUES({task},{target},{json},NOW(6),NOW(6))", ct);
                    outcome = "created";
                }
                else
                {
                    var previous = existing["targetKey"] as string;
                    if (!input.ContainsKey("targetKey")) target = previous;
                    if (previous != null && previous != target) throw new TaskFailure(409, "quality.target_conflict", "targetKey");
                    var old = JsonNode.Parse((string)existing["items"]!)!.AsObject();
                    var merged = old.DeepClone().AsObject();
                    foreach (var item in patch) merged[item.Key] = item.Value?.DeepClone();
                    if (previous != target || !JsonNode.DeepEquals(old, merged))
                    {
                        var json = merged.ToJsonString();
                        await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE quality_main SET target_key={target},items={json},updated_at=NOW(6) WHERE task_no={task}", ct);
                        outcome = "updated";
                    }
                }
                var row = (await store.Rows(Projection + " WHERE task_no=@p0", task)).Single();
                data = new { outcome, quality = Result(row, enabled) };
            }
        }
        try { await tx.CommitAsync(ct); }
        catch (Exception) when (write) { throw new TaskFailure(503, "quality.commit_unknown"); }
        return data;
    }
}

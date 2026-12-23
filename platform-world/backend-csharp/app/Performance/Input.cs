// 实绩元数据严格区分省略和 null。人工反馈不接受状态或采集字段。
using System.Text.Json;
using static AIIS.Backend.app.Plan.Workflow.Validators;
namespace AIIS.Backend.app.Performance;

internal sealed record Input(string TaskNo, string? Target, string? Producer, JsonElement Items, bool HasRemark,
    string? Remark, string? Status, long? Sequence, bool HasObserved, DateTime? Observed, DateTime? Started, DateTime? Completed)
{
    internal static Input Parse(JsonElement body, bool human)
    {
        if (body.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined) throw Invalid(null, "missing");
        if (body.ValueKind != JsonValueKind.Object) throw Invalid(null, "model_attributes_type");
        string? Text(string key)
        {
            if (!body.TryGetProperty(key, out var value)) return key == "taskNo" ? throw Invalid(key, "missing") : null;
            if (key != "taskNo" && value.ValueKind == JsonValueKind.Null) return null;
            if (value.ValueKind != JsonValueKind.String) throw Invalid(key, "string_type");
            try { return value.GetString(); }
            catch (InvalidOperationException) { throw Invalid(key, "string_unicode"); }
        }
        DateTime? Timestamp(string key)
        {
            if (human || !body.TryGetProperty(key, out var value)) return null;
            if (key == "observedAt" && value.ValueKind == JsonValueKind.Null) return null;
            if (value.ValueKind != JsonValueKind.String) throw Invalid(key, "value_error");
            return Time(Text(key), key);
        }
        var number = Text("taskNo")!;
        var target = Text("targetKey");
        var producer = Text("producerId");
        if (body.TryGetProperty("fieldConfigVersion", out var version) && version.ValueKind != JsonValueKind.Null)
            StrictPositive(version, "fieldConfigVersion");
        if (body.TryGetProperty("items", out var items) && items.ValueKind is not (JsonValueKind.Object or JsonValueKind.Null))
            throw Invalid("items", "dict_type");
        var remark = Text("remark");
        if (remark?.EnumerateRunes().Count() > 500) throw Invalid("remark", "string_too_long");
        string? status = human ? null : "running";
        long? sequence = null;
        if (!human && body.TryGetProperty("productionStatus", out var s))
        {
            if (s.ValueKind != JsonValueKind.String || Text("productionStatus") is not ("new" or "running" or "completed" or "error"))
                throw Invalid("productionStatus", "literal_error");
            status = s.GetString();
        }
        if (!human && body.TryGetProperty("observationSeq", out var seq) && seq.ValueKind != JsonValueKind.Null)
        {
            StrictPositive(seq, "observationSeq");
            if (!seq.TryGetInt64(out var n) || n > 9007199254740991) throw Invalid("observationSeq", "less_than_equal");
            sequence = n;
        }
        var observed = Timestamp("observedAt");
        var started = Timestamp("startedAt");
        var completed = Timestamp("completedAt");
        foreach (var p in body.EnumerateObject())
        {
            if (p.Name is "taskNo" or "targetKey" or "producerId" or "items" or "fieldConfigVersion" or "remark") continue;
            if (!human && p.Name is "productionStatus" or "observationSeq" or "observedAt" or "startedAt" or "completedAt") continue;
            throw Invalid(p.Name is "" or "query" or "path" or "body" ? null : p.Name, "extra_forbidden");
        }
        return new(number, target, producer, items, body.TryGetProperty("remark", out _), remark, status, sequence,
            body.TryGetProperty("observedAt", out _), observed, started, completed);
    }
}

// 业务属性改变发布完整版本，纯展示调整只更新当前行。
using System.Text.Json;
using System.Text.RegularExpressions;
using static AIIS.Backend.app.TaskFields.FieldInput;
namespace AIIS.Backend.app.TaskFields;

internal static class FieldRules
{
    private static readonly HashSet<string> Reserved = ["id", "taskNo", "targetKey", "producerId", "productionStatus",
        "remark", "priority", "createdAt", "updatedAt", "startedAt", "completedAt", "observedAt", "lastObservedAt",
        "observationSeq", "hasPlan", "items", "fieldConfigVersion", "configVersion", "backfillExisting"];

    internal static void CheckBatch(FieldRequest input)
    {
        if (input.Action is not (FieldAction.LocalBatch or FieldAction.SharedBatch)) return;
        var slots = new HashSet<int>();
        for (var i = 0; i < input.Deleted.Length; i++)
        {
            var field = input.Deleted[i];
            if (field.Scope != FieldRequest.ScopeOf(input.Module)) throw Invalid($"fields.{i}.scope", "scope_mismatch");
            if (!slots.Add(field.SlotNo)) throw Invalid($"fields.{i}.slotNo", "duplicate_slot");
        }
    }

    internal static FieldConfig Merge(FieldConfig state, FieldRequest input)
    {
        var fields = state.Fields.ToDictionary(f => (f.Scope, f.SlotNo));
        var slots = new HashSet<int>();
        bool changed = false, publish = false;
        foreach (var item in input.Changes)
        {
            var scope = item.GetProperty("scope").GetString()!;
            var slot = item.GetProperty("slotNo").GetInt32();
            if (scope != FieldRequest.ScopeOf(input.Module)) throw Invalid("changes.scope", "scope_mismatch");
            if (!slots.Add(slot)) throw Invalid("changes.slotNo", "duplicate_slot");
            fields.TryGetValue((scope, slot), out var prior);
            var f = Apply(prior ?? new(scope, slot, "", "", "", "", null, false, false, false,
                false, false, null, false, false, null, null), item);
            if (f == prior) continue;
            if (prior != null && (f.Name != prior.Name || f.Type != prior.Type || f.Unit != prior.Unit))
                throw Invalid("changes", "immutable_field_identity");
            fields[(scope, slot)] = f;
            changed = true;
            publish |= prior == null || prior with { Zh = f.Zh, En = f.En, PlanVisible = f.PlanVisible,
                PerformanceVisible = f.PerformanceVisible, PlanOrder = f.PlanOrder, PerformanceOrder = f.PerformanceOrder } != f;
        }
        foreach (var local in new[] { "plan_local", "performance_local" })
            if (fields.Values.Where(f => f.Scope == "shared_sync" || f.Scope == local).GroupBy(f => f.Name).Any(g => g.Count() > 1))
                throw Invalid("changes.name", "duplicate_field_name");
        if (!changed) return state;
        return new(publish ? checked(state.Version + 1) : state.Version, checked(state.Revision + 1),
            fields.Values.OrderBy(f => f.Scope, StringComparer.Ordinal).ThenBy(f => f.SlotNo).ToArray());
    }

    private static FieldDefinition Apply(FieldDefinition f, JsonElement item)
    {
        string? Text(string key, string? previous) => item.TryGetProperty(key, out var v) ? v.GetString() : previous;
        bool Flag(string key, bool previous) => !item.TryGetProperty(key, out var v) ? previous :
            v.ValueKind == JsonValueKind.Null ? throw Invalid("changes", "invalid_boolean") : v.GetBoolean();
        int? Order(string key, int? previous) => !item.TryGetProperty(key, out var v) ? previous :
            v.ValueKind == JsonValueKind.Null ? null : v.TryGetInt32(out var n) && n is >= 0 and <= 65535 ? n :
                throw Invalid("changes", "invalid_display_order");

        if (item.TryGetProperty("labels", out var labels))
        {
            if (labels.ValueKind != JsonValueKind.Object || !labels.TryGetProperty("zh-CN", out var zh) ||
                !labels.TryGetProperty("en-US", out var en) || labels.EnumerateObject().Any(k => k.Name is not ("zh-CN" or "en-US")))
                throw Invalid("changes.labels", "invalid_languages");
            f = f with { Zh = zh.GetString()!, En = en.GetString()! };
        }
        var plan = f.Scope != "performance_local";
        var performance = f.Scope != "plan_local";
        string[] irrelevant = f.Scope switch
        {
            "plan_local" => ["syncEnabled", "performanceEditable", "performanceOwner", "performanceVisible", "performanceOrder"],
            "performance_local" => ["syncEnabled", "planEditable", "planVisible", "planOrder"],
            _ => []
        };
        foreach (var key in irrelevant)
            if (item.TryGetProperty(key, out var v) && v.ValueKind != JsonValueKind.Null)
                throw Invalid("changes." + key, "setting_not_applicable");
        var name = Text("name", f.Name);
        if (name == null || !Regex.IsMatch(name, NamePattern) || Reserved.Contains(name))
            throw Invalid("changes.name", "invalid_field_name");
        var type = Text("type", f.Type);
        if (type is not ("string" or "number" or "boolean")) throw Invalid("changes.type", "invalid_field_type");
        if (string.IsNullOrWhiteSpace(f.Zh) || string.IsNullOrWhiteSpace(f.En) ||
            f.Zh.EnumerateRunes().Count() > 128 || f.En.EnumerateRunes().Count() > 128)
            throw Invalid("changes.labels", "invalid_label");
        var unit = Text("unit", f.Unit);
        if (unit?.EnumerateRunes().Count() > 32) throw Invalid("changes.unit", "length_limit");
        f = f with
        {
            Name = name, Type = type, Unit = unit,
            IsNullable = Flag("isNullable", f.IsNullable), Enabled = Flag("enabled", f.Enabled),
            SyncEnabled = plan && performance && Flag("syncEnabled", f.SyncEnabled),
            PlanEditable = plan && Flag("planEditable", f.PlanEditable),
            PerformanceEditable = performance && Flag("performanceEditable", f.PerformanceEditable),
            PerformanceOwner = Text("performanceOwner", f.PerformanceOwner),
            PlanVisible = plan && Flag("planVisible", f.PlanVisible),
            PerformanceVisible = performance && Flag("performanceVisible", f.PerformanceVisible),
            PlanOrder = Order("planOrder", f.PlanOrder), PerformanceOrder = Order("performanceOrder", f.PerformanceOrder)
        };
        if (performance && (f.PerformanceOwner == null || !plan && f.PerformanceOwner is not ("automated" or "manual")))
            throw Invalid("changes.performanceOwner", "invalid_field_owner");
        if (f.SyncEnabled && f.PerformanceOwner == "order_snapshot") throw Invalid("changes.syncEnabled", "field_cannot_sync");
        if (f.PerformanceEditable && f.PerformanceOwner != "manual") throw Invalid("changes.performanceEditable", "field_owner");
        return f;
    }
}

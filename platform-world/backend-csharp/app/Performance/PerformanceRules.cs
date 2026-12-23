// 首报继承订单快照，后续仅合并本次提交项。同号计划按显式同步槽独立判断是否变化。
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.app.Plan.Workflow;
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.Common.Errors;
using static AIIS.Backend.app.Plan.Workflow.Domain;
namespace AIIS.Backend.app.Performance;

internal sealed record RecordRow(ulong Id, string TaskNo, string? Target, string Status, string? Remark,
    DateTime Created, DateTime Updated, DateTime? Started, DateTime? Completed, DateTime? Observed,
    Dictionary<string, string> Shared, Dictionary<string, string> Local);
internal sealed record PlanSync(string Outcome, string? Reason, bool StatusChanged, List<string> FieldsChanged);
internal sealed record PerformanceResult(string Outcome, uint ConfigVersion, object Performance, PlanSync PlanSync);
internal sealed record Change(RecordRow Row, string Outcome, PlanRow? Plan, PlanSync Sync);

internal static class PerformanceRules
{
    internal static Change Apply(Input input, RecordRow? prior, PlanRow? plan, IReadOnlyList<FieldDefinition> fields, DateTime now)
    {
        var human = input.Status == null;
        if (human && prior == null) throw new TaskFailure(404, "task.not_found", reason: "task_not_found");
        Validators.Identifier(input.Target, "targetKey");
        Validators.Identifier(input.Producer, "producerId");
        if (new[] { input.Target, prior?.Target, plan?.Target }.Where(x => x != null).Distinct().Count() > 1)
            throw new TaskFailure(409, "task.target_conflict", "targetKey", "known_target_mismatch");
        var target = input.Target ?? (prior == null ? plan?.Target : prior.Target);
        var shared = new Dictionary<string, string>(prior?.Shared ?? []);
        var local = new Dictionary<string, string>(prior?.Local ?? []);
        var available = fields.Where(f => f.Scope is "shared_sync" or "performance_local").ToDictionary(f => f.Name);
        if (prior == null && plan != null)
            foreach (var f in available.Values)
                if (f.Scope == "shared_sync" && f.Enabled && f.PerformanceOwner is "order_snapshot" or "snapshot_auto"
                    && plan.Shared.TryGetValue(Slot(f), out var snapshot))
                    shared[Slot(f)] = snapshot;

        var touched = new HashSet<string>();
        bool hasItems = false;
        if (input.Items.ValueKind == JsonValueKind.Object)
            foreach (var item in input.Items.EnumerateObject().DistinctBy(x => x.Name))
            {
                var path = "items." + item.Name;
                if (!Regex.IsMatch(item.Name, @"\A[a-z][A-Za-z0-9_]{0,63}\z")) throw Validators.Invalid("items", "invalid_field_name");
                if (!available.TryGetValue(item.Name, out var f)) throw Validators.Invalid(path, "unknown_field");
                if (!f.Enabled) throw Validators.Invalid(path, "disabled_field");
                var allowed = human ? f.PerformanceOwner == "manual" && f.PerformanceEditable
                    : f.PerformanceOwner is "automated" or "snapshot_auto";
                if (!allowed) throw new TaskFailure(403, "task.forbidden", path, "field_owner");
                hasItems = true;
                var slot = Slot(f);
                var values = f.Scope == "shared_sync" ? shared : local;
                if (values == shared) touched.Add(slot);
                var value = Encode(f, input.Items.GetProperty(item.Name), path);
                if (value == null) values.Remove(slot);
                else values[slot] = value;
            }
        var row = new RecordRow(prior?.Id ?? 0, input.TaskNo, target, input.Status ?? prior!.Status,
            input.HasRemark ? input.Remark : prior?.Remark, prior?.Created ?? now, now,
            input.Started ?? prior?.Started, input.Completed ?? prior?.Completed,
            !human && (input.HasObserved || hasItems) ? input.Observed : prior?.Observed, shared, local);
        var outcome = prior == null ? "created" : "updated";
        if (prior != null && row.Target == prior.Target && row.Status == prior.Status && row.Remark == prior.Remark &&
            row.Started == prior.Started && row.Completed == prior.Completed && row.Observed == prior.Observed &&
            Same(shared, prior.Shared) && Same(local, prior.Local))
        {
            row = prior;
            outcome = "unchanged";
        }
        if (plan == null) return new(row, outcome, null, new("skipped", "no_plan", false, []));
        var names = new List<string>();
        var next = new Dictionary<string, string>(plan.Shared);
        foreach (var field in available.Values.Where(f => f.Scope == "shared_sync" && f.Enabled && f.SyncEnabled))
        {
            var slot = Slot(field);
            if (!touched.Contains(slot) || next.GetValueOrDefault(slot) == shared.GetValueOrDefault(slot)) continue;
            names.Add(field.Name);
            if (shared.TryGetValue(slot, out var v)) next[slot] = v;
            else next.Remove(slot);
        }
        var statusChanged = !human && plan.Status != row.Status;
        var changed = names.Count != 0 || statusChanged;
        if (changed) plan = plan with { Shared = next, Status = input.Status ?? plan.Status, Updated = now };
        return new(row, outcome, plan, new(changed ? "synced" : "unchanged", null, statusChanged, names));
    }

    internal static object Wire(RecordRow row, IReadOnlyList<FieldDefinition> fields, bool hasPlan)
    {
        var items = new Dictionary<string, object?>();
        foreach (var f in fields.Where(f => f.Enabled && f.Scope is "shared_sync" or "performance_local"))
        {
            var values = f.Scope == "shared_sync" ? row.Shared : row.Local;
            items[f.Name] = values.GetValueOrDefault(Slot(f)) switch
            {
                null => null,
                var value when f.Type == "boolean" => value == "true",
                var value when f.Type == "number" => decimal.Parse(value, CultureInfo.InvariantCulture),
                var value => value
            };
        }
        static string? Time(DateTime? value) => value is DateTime t ? Stamp(t) : null;
        return new
        {
            id = row.Id.ToString(CultureInfo.InvariantCulture), row.TaskNo, targetKey = row.Target,
            productionStatus = row.Status, row.Remark, createdAt = Stamp(row.Created), updatedAt = Stamp(row.Updated),
            items, startedAt = Time(row.Started), completedAt = Time(row.Completed), lastObservedAt = Time(row.Observed), hasPlan
        };
    }
}

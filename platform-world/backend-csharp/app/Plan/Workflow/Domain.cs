// 动态槽使用字符串持久化。十进制先核有效位和指数，最后才量化，避免二进制浮点及 decimal 预舍入。
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.Common.Errors;
using static AIIS.Backend.app.Plan.Workflow.Validators;
namespace AIIS.Backend.app.Plan.Workflow;

internal static class Domain
{
    private static readonly CultureInfo Invariant = CultureInfo.InvariantCulture;
    internal static string DecimalValue(string raw, string path)
    {
        var parts = raw.Split(['e', 'E']);
        var token = parts[0].TrimStart('-');
        var point = token.IndexOf('.');
        var digits = token.Replace(".", "").TrimStart('0');
        if (digits.Length == 0) return "0";
        long power = 0;
        if (parts.Length == 2 && !int.TryParse(parts[1], Invariant, out var exponent))
            throw Invalid(path, "number_out_of_range");
        if (parts.Length == 2) power = int.Parse(parts[1], Invariant);
        if (point >= 0) power -= token.Length - point - 1;
        var significant = digits.TrimEnd('0');
        power += digits.Length - significant.Length;
        if (power < -12 || significant.Length + power > 10) throw Invalid(path, "number_out_of_range");
        var value = decimal.Parse(significant + "E" + power, NumberStyles.Float, Invariant);
        var rounded = decimal.Round(value, 5, MidpointRounding.AwayFromZero);
        if (rounded >= 10000000000m) throw Invalid(path, "number_out_of_range");
        return (raw[0] == '-' ? -rounded : rounded).ToString("0.#####", Invariant);
    }

    internal static string? Encode(FieldDefinition field, JsonElement value, string path)
    {
        if (value.ValueKind == JsonValueKind.Null)
            return field.IsNullable ? null : throw Invalid(path, "null_not_allowed");
        if (field.Type == "number" && value.ValueKind == JsonValueKind.Number)
            return DecimalValue(value.GetRawText(), path);
        if (field.Type == "boolean" && value.ValueKind is JsonValueKind.True or JsonValueKind.False)
            return value.GetBoolean() ? "true" : "false";
        if (field.Type == "string" && value.ValueKind == JsonValueKind.String)
        {
            string text;
            try { text = value.GetString()!; }
            catch (InvalidOperationException) { throw Invalid(path, "invalid_unicode"); }
            return text.EnumerateRunes().Count() <= 255 ? text : throw Invalid(path, "length_limit");
        }
        throw Invalid(path, "type_mismatch");
    }

    internal static string Slot(FieldDefinition field) => field.SlotNo.ToString("D2", Invariant);

    internal static (PlanRow Row, string Outcome) Apply(PlanInput input, PlanRow? plan, PerformanceRow? performance,
        IReadOnlyList<FieldDefinition> fields, bool human, DateTime now)
    {
        Identifier(input.Target, "targetKey");
        Identifier(input.Producer, "producerId");
        if (new[] { input.Target, plan?.Target, performance?.Target }.Where(x => x != null).Distinct().Count() > 1)
            throw new TaskFailure(409, "task.target_conflict", "targetKey", "known_target_mismatch");

        var shared = new Dictionary<string, string>(plan?.Shared ?? []);
        var local = new Dictionary<string, string>(plan?.Local ?? []);
        var explicitShared = new HashSet<string>();
        if (input.Items.ValueKind == JsonValueKind.Object)
        {
            var lookup = fields.Where(f => f.Scope is "shared_sync" or "plan_local").ToDictionary(f => f.Name);
            foreach (var item in input.Items.EnumerateObject().DistinctBy(p => p.Name))
            {
                var path = "items." + item.Name;
                if (!Regex.IsMatch(item.Name, @"\A[a-z][A-Za-z0-9_]{0,63}\z")) throw Invalid("items", "invalid_field_name");
                if (!lookup.TryGetValue(item.Name, out var field)) throw Invalid(path, "unknown_field");
                if (!field.Enabled) throw Invalid(path, "disabled_field");
                if (human && !field.PlanEditable) throw new TaskFailure(403, "task.forbidden", path, "field_owner");
                var slot = Slot(field);
                var values = field.Scope == "shared_sync" ? shared : local;
                if (values == shared) explicitShared.Add(slot);
                var value = Encode(field, input.Items.GetProperty(item.Name), path);
                if (value == null) values.Remove(slot);
                else values[slot] = value;
            }
        }
        if (input.Backfill)
        {
            if (plan != null || performance == null) throw Invalid("backfillExisting", "existing_performance_without_plan_required");
            foreach (var field in fields.Where(f => f.Scope == "shared_sync" && f.Enabled && f.SyncEnabled))
            {
                var slot = Slot(field);
                if (!explicitShared.Contains(slot) && performance.Shared.TryGetValue(slot, out var value)) shared[slot] = value;
            }
        }
        var row = new PlanRow(plan?.Id ?? 0, input.TaskNo, input.Target ?? plan?.Target,
            input.Status ?? plan?.Status ?? performance?.Status ?? "new", input.Priority ?? plan?.Priority ?? 5,
            input.HasRemark ? input.Remark : plan?.Remark, plan?.Created ?? now, now, shared, local);
        if (plan == null) return (row, "created");
        if (row.Target == plan.Target && row.Status == plan.Status && row.Priority == plan.Priority &&
            row.Remark == plan.Remark && Same(shared, plan.Shared) && Same(local, plan.Local)) return (plan, "unchanged");
        return (row, "updated");
    }

    internal static bool Same(Dictionary<string, string> left, Dictionary<string, string> right) =>
        left.Count == right.Count && left.All(x => right.TryGetValue(x.Key, out var value) && value == x.Value);

    internal static string Stamp(DateTime time) => new DateTimeOffset(DateTime.SpecifyKind(time, DateTimeKind.Unspecified),
        ShanghaiOffset).ToString(time.Ticks % TimeSpan.TicksPerSecond == 0 ? "yyyy-MM-dd'T'HH:mm:sszzz" :
        "yyyy-MM-dd'T'HH:mm:ss.ffffffzzz", Invariant);

    internal static PlanRecord Wire(PlanRow row, IReadOnlyList<FieldDefinition> fields)
    {
        var items = new Dictionary<string, object?>();
        foreach (var field in fields.Where(f => f.Enabled && f.Scope is "shared_sync" or "plan_local"))
        {
            var values = field.Scope == "shared_sync" ? row.Shared : row.Local;
            items[field.Name] = values.GetValueOrDefault(Slot(field)) switch
            {
                null => null,
                var value when field.Type == "boolean" => value == "true",
                var value when field.Type == "number" => decimal.Parse(value, Invariant),
                var value => value
            };
        }
        return new(row.Id.ToString(Invariant), row.TaskNo, row.Target, row.Status, row.Remark,
            Stamp(row.Created), Stamp(row.Updated), items, row.Priority);
    }
}

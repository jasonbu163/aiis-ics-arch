// 与业务表保持无符号版本号。对外修订号始终为十进制字符串。
using System.Text.Json;
namespace AIIS.Backend.app.TaskFields;

internal sealed record FieldIdentity(string Scope, int SlotNo, string Name);
internal sealed record FieldDefinition(string Scope, int SlotNo, string Name, string Type, string Zh, string En,
    string? Unit, bool IsNullable, bool Enabled, bool SyncEnabled, bool PlanEditable, bool PerformanceEditable,
    string? PerformanceOwner, bool PlanVisible, bool PerformanceVisible, int? PlanOrder, int? PerformanceOrder)
{
    internal FieldIdentity Identity => new(Scope, SlotNo, Name);
    internal object Wire() => new
    {
        Scope, SlotNo, Name, Type, labels = new Dictionary<string, string> { ["zh-CN"] = Zh, ["en-US"] = En },
        Unit, IsNullable, Enabled, syncEnabled = Scope == "shared_sync" ? SyncEnabled : (bool?)null, PerformanceOwner,
        planEditable = Scope == "performance_local" ? (bool?)null : PlanEditable,
        performanceEditable = Scope == "plan_local" ? (bool?)null : PerformanceEditable,
        planVisible = Scope == "performance_local" ? (bool?)null : PlanVisible,
        performanceVisible = Scope == "plan_local" ? (bool?)null : PerformanceVisible, PlanOrder, PerformanceOrder
    };
}

internal sealed record FieldConfig(uint Version, ulong Revision, IReadOnlyList<FieldDefinition> Fields)
{
    internal object Result(string module, bool integration = false) => new
    {
        configVersion = Version, configRevision = Revision.ToString(),
        fields = Fields.Where(f => (f.Scope == "shared_sync" || f.Scope == FieldRequest.ScopeOf(module)) &&
            (!integration || f.Enabled)).Select(f => f.Wire()).ToArray()
    };
}

internal enum FieldAction { Save, Delete, SharedBatch, LocalBatch }
internal sealed record FieldRequest(FieldAction Action, string Module, string Revision,
    JsonElement[] Changes, FieldIdentity[] Deleted)
{
    internal static string ScopeOf(string module) => module == "shared" ? "shared_sync" : module + "_local";
}

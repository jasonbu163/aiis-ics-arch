// 表名与列名只来自固定映射，输出时还原稳定类型和动态状态。
using System.Text.Json;
namespace AIIS.Backend.app.Maintenance;

internal sealed record RecordKind(string Name, string Table, string Event, string[] Columns, string? Type)
{
    internal static readonly RecordKind Stop = new("stop-records", "stop_records", "start_time",
        ["start_time", "end_time", "duration", "shift", "operator", "reason", "stop_type"], "stop_type");
    internal static readonly RecordKind Fault = new("fault-logs", "fault_logs", "occurred_at",
        ["equipment_code", "fault_name", "fault_code", "occurred_at", "recovered_at"], null);
    internal static readonly RecordKind Log = new("maintenance-logs", "maintenance_logs", "last_date",
        ["equipment_code", "maintenance_type", "content", "last_date", "next_date", "cycle_days", "operator", "remark"], "maintenance_type");
    internal static RecordKind From(string group) => group switch
    {
        "stop-records" => Stop,
        "fault-logs" => Fault,
        "logs" or "maintenance-logs" => Log,
        _ => throw new Rejected(422, "Invalid record type")
    };
    internal string[] Data => ["task_no", "line_code", "status", .. Columns];
    internal static string Camel(string key) => JsonNamingPolicy.CamelCase.ConvertName(string.Concat(key.Split('_').Select(s => char.ToUpperInvariant(s[0]) + s[1..])));
    private static readonly Dictionary<string, string> Stops = new()
    {
        ["计划停机"] = "scheduled",
        ["换卷时间"] = "coilChange",
        ["换卷"] = "coilChange",
        ["换辊"] = "coilChange",
        ["设备故障"] = "equipment",
        ["原料不足"] = "material",
        ["待料"] = "material",
        ["质量问题"] = "qualityIssue",
        ["quality_issue"] = "qualityIssue",
        ["其他"] = "other"
    };
    private static readonly Dictionary<string, string> Logs = new()
    {
        ["机械设备"] = "mechanical",
        ["加工设备"] = "mechanical",
        ["开卷设备"] = "mechanical",
        ["卷取设备"] = "mechanical",
        ["电气设备"] = "electrical",
        ["液压系统"] = "hydraulic",
        ["热处理设备"] = "thermal",
        ["表面处理设备"] = "surface",
        ["冷却设备"] = "cooling",
        ["水泵系统"] = "cooling",
        ["起重设备"] = "lifting",
        ["日常保养"] = "daily",
        ["routine"] = "daily",
        ["一级保养"] = "level1",
        ["二级保养"] = "level2",
        ["三级保养"] = "level3"
    };
    private Dictionary<string, string> Aliases => this == Stop ? Stops : Logs;
    internal string? Normalize(string? value) => value == null ? null : Aliases.GetValueOrDefault(value, value);
    internal IEnumerable<string> Storage(string code) => Aliases.Where(a => a.Value == Normalize(code)).Select(a => a.Key).Append(Normalize(code)!);
    internal Rejected Missing(bool integration) => this == Stop && !integration ? new(404, "", "auxiliary.not_found") :
        new(404, this == Stop ? "Stop record not found" : this == Log ? "保养记录不存在" : "Fault log not found");

    internal static (DateOnly? Next, string Status) Schedule(DateOnly? last, int? cycle, DateOnly today, bool writing)
    {
        if (last == null || cycle == null) return (null, "pending");
        if (cycle < 0 || cycle > DateOnly.MaxValue.DayNumber - last.Value.DayNumber)
            return writing ? throw new Rejected(422, "Maintenance date out of range") : (null, "pending");
        var next = last.Value.AddDays(cycle.Value);
        return (next, (next.DayNumber - today.DayNumber) switch { < 0 => "overdue", <= 7 => "warning", _ => "normal" });
    }
}

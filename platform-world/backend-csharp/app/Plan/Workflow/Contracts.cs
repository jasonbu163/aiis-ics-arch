// 正式计划合同。保留原始 JSON 数值和属性存在性，区分省略与显式清空。
using System.Text.Json;
namespace AIIS.Backend.app.Plan.Workflow;

internal sealed record PlanInput(string TaskNo, string? Target, string? Producer, JsonElement Items,
    bool HasRemark, string? Remark, string? Status, int? Priority, bool Backfill);

internal sealed record PlanQuery(decimal Page, int Size, string? TaskNo, string? Target, string? Status,
    DateTime? Start, DateTime? End, bool Ascending, bool Inclusive);

internal sealed record PlanRow(ulong Id, string TaskNo, string? Target, string Status, int Priority, string? Remark,
    DateTime Created, DateTime Updated, Dictionary<string, string> Shared, Dictionary<string, string> Local);

internal sealed record PerformanceRow(string? Target, string Status, Dictionary<string, string> Shared);

internal sealed record PlanRecord(string Id, string TaskNo, string? TargetKey, string ProductionStatus,
    string? Remark, string CreatedAt, string UpdatedAt, Dictionary<string, object?> Items, int Priority);

internal sealed record PlanResult(string Outcome, uint ConfigVersion, PlanRecord Plan);
internal sealed record PlanPage(List<PlanRecord> Items, long Total, decimal Page, int PageSize, long TotalPages);

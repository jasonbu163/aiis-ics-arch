// 排班的时间、配置和记录合同。公开投影不包含联系方式、审核人或内部引用。
using System.Globalization;
using System.Text.Json;
using AIIS.Backend.Common.Time;
namespace AIIS.Backend.app.Scheduling;

internal sealed class ScheduleFailure(int code, string key, string? text = null) : Exception(text ?? key)
{
    internal int Code => code;
    internal string Key => key;
    internal static ScheduleFailure Invalid(string text) => new(422, "scheduling.invalid", text);
    internal static ScheduleFailure Missing() => new(404, "scheduling.not_found");
    internal static ScheduleFailure Conflict(string key = "conflict") => new(409, "scheduling." + key);
}

internal static class ScheduleTime
{
    internal static readonly TimeSpan Offset = TimeZoneInfo.FindSystemTimeZoneById(BusinessTime.Zone).BaseUtcOffset;
    internal static string? Stamp(DateTime? value) => value == null ? null :
        new DateTimeOffset(DateTime.SpecifyKind(value.Value, DateTimeKind.Unspecified), Offset)
            .ToString(value.Value.Ticks % TimeSpan.TicksPerSecond == 0 ? "yyyy-MM-dd'T'HH:mm:sszzz" : "yyyy-MM-dd'T'HH:mm:ss.ffffffzzz",
                CultureInfo.InvariantCulture);
}

internal sealed record Shift(int Id, int VersionId, string ShiftCode, string ShiftName, TimeOnly StartTime,
    TimeOnly EndTime, int EndDayOffset, bool Enabled, int SortOrder);
internal sealed record Team(int Id, string TeamName, string? Leader, int Members, string? Phone, string Status)
{
    internal object Public() => new { Id, TeamName, Leader, Members, Status };
}
internal sealed record Field(int Id, string FieldKey, string LabelZh, string LabelEn, string ValueType, string ValueScope,
    bool Multiline, bool Required, bool Enabled, bool ShowInList, int SortOrder);
internal sealed record Edition(int Id, string VersionCode, string Name, string? Remark, DateOnly? EffectiveFrom,
    DateOnly? DisabledFrom, bool Cancelled, List<Shift> Shifts)
{
    internal string Status(int? current, DateOnly today) =>
        EffectiveFrom == null ? "draft" : Cancelled ? "disabled" : EffectiveFrom > today ? "pending" :
        Id != current ? "history" : DisabledFrom == null ? "current" : DisabledFrom <= today ? "disabled" : "disabling";
    internal object View(int? current, DateOnly day) => new
    {
        Id,
        VersionCode,
        Name,
        Remark,
        EffectiveFrom,
        DisabledFrom,
        status = Status(current, day),
        enabledShifts = Shifts.Count(s => s.Enabled),
        totalShifts = Shifts.Count
    };
    internal bool Live(DateOnly day) => !Cancelled && EffectiveFrom <= day && (DisabledFrom == null || day < DisabledFrom);
}

internal sealed record Assignment(int Id, string ShiftCode, string ShiftName, int? TeamId, string? TeamName,
    string? Leader, string? Members, string? StartsAt, string? EndsAt, Dictionary<string, JsonElement> Items);
internal sealed record Schedule(int Id, DateOnly Date, int? VersionId, string Source, string? ExternalRef,
    string? Remark, Dictionary<string, JsonElement> Items, List<Assignment> Shifts, int? LegacyShiftId,
    string? CreatedAt, string? UpdatedAt)
{
    internal object Public() => new { Id, Date, VersionId, Source, ExternalRef, Remark, Items, Shifts };
    internal object Receipt(bool created) => new { Id, Date, VersionId, Source, ExternalRef, shiftCount = Shifts.Count, created };
}

internal sealed record ShiftChange(string ShiftCode, int TeamId, Dictionary<string, JsonElement> Items);
internal sealed record RecordChange(DateOnly Date, int? VersionId, string? Remark, string? ExternalRef,
    Dictionary<string, JsonElement> Items, List<ShiftChange> Shifts);
internal sealed record RecordFilter(DateOnly? Start, DateOnly? End, string? Source, int Page, int Size);

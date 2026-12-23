// 记录采用当日有效版次快照；外部编号先查重放，再校验动态配置。
using System.Text.Json;
namespace AIIS.Backend.app.Scheduling;

internal sealed partial class ScheduleWork
{
    internal async Task<object> Calendar(DateOnly start)
    {
        var end = new DateOnly(start.Year, start.Month, DateTime.DaysInMonth(start.Year, start.Month));
        var (rows, _) = await store.Window(new(start, end, null, 1, 0), true);
        return rows.GroupBy(r => r.Date).OrderBy(g => g.Key).Select(g => new { date = g.Key, records = g.ToArray() }).ToArray();
    }

    internal async Task<object> List(RecordFilter filter, bool integration, bool canWrite)
    {
        var (rows, total) = await store.Window(filter);
        if (integration) return new { items = rows.Select(r => r.Public()).ToArray(), total, filter.Page, pageSize = filter.Size };
        return new { items = rows, total, filter.Page, pageSize = filter.Size, canWrite, sources = await store.Sources() };
    }

    internal async Task<object> Create(RecordChange data, int? actor)
    {
        var digest = data.ExternalRef != null ? RecordRules.Fingerprint(data) : null;
        if (digest != null && await store.Replay(data.ExternalRef!, digest) is { } prior) return prior;
        var version = await store.Effective(data.Date);
        if (version == null || !version.Live(data.Date)) throw ScheduleFailure.Conflict("no_version");
        if (data.VersionId != null && data.VersionId != version.Id) throw ScheduleFailure.Conflict("stale_version");
        RecordRules.Unique(data.Shifts);
        var fields = await store.Fields(true, true);
        var choices = version.Shifts.Where(s => s.Enabled).ToDictionary(s => s.ShiftCode);
        var teams = (await store.Teams(true)).ToDictionary(t => t.Id);
        var items = RecordRules.Merge(data.Items, fields, "record");
        var id = await store.Insert("INSERT INTO scheduling_main(schedule_date,version_id,source,external_ref,request_hash,items,remark,created_by,updated_by,created_at,updated_at) " +
            "VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7,@p7,@p8,@p8)", data.Date, version.Id, actor == null ? "integration" : "web",
            data.ExternalRef, digest, JsonSerializer.Serialize(items), data.Remark, actor, now);
        foreach (var change in data.Shifts)
        {
            if (!choices.TryGetValue(change.ShiftCode, out var shift) || !teams.TryGetValue(change.TeamId, out var team))
                throw ScheduleFailure.Invalid("Invalid or disabled shift or team");
            var end = RecordRules.End(data.Date, shift);
            var extra = RecordRules.Merge(change.Items, fields, "shift");
            await store.Execute("INSERT INTO scheduling_assignments(scheduling_main_id,shift_id,team_id,shift_code,shift_name,team_name,leader,starts_at,ends_at,items,sort_order) " +
                "VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7,@p8,@p9,@p10)", id, shift.Id, team.Id, shift.ShiftCode,
                shift.ShiftName, team.TeamName, team.Leader, data.Date.ToDateTime(shift.StartTime), end, JsonSerializer.Serialize(extra), shift.SortOrder);
        }
        return (await store.Record(id)).Receipt(true);
    }

    internal async Task<Schedule> Patch(int id, RecordChange data, int actor)
    {
        var fields = await store.Fields(true, true);
        var row = await store.Record(id, true);
        var items = RecordRules.Merge(data.Items, fields, "record", row.Items);
        RecordRules.Unique(data.Shifts);
        var snapshots = row.Shifts.ToDictionary(s => s.ShiftCode);
        foreach (var change in data.Shifts)
        {
            if (!snapshots.TryGetValue(change.ShiftCode, out var shift)) throw ScheduleFailure.Invalid("Unknown recorded shift");
            var next = RecordRules.Merge(change.Items, fields, "shift", shift.Items);
            await store.Execute("UPDATE scheduling_assignments SET items=@p0 WHERE id=@p1", JsonSerializer.Serialize(next), shift.Id);
        }
        await store.Execute("UPDATE scheduling_main SET items=@p0,updated_by=@p1,updated_at=@p2 WHERE id=@p3",
            JsonSerializer.Serialize(items), actor, now, id);
        return await store.Record(id);
    }
}

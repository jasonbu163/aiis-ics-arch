// 查询日期含首尾业务日。时点查询直接匹配保存的班次快照，跨午夜不改变归属日。
using System.Data.Common;
namespace AIIS.Backend.app.Scheduling;

internal sealed partial class ScheduleStore
{
    private const string Header = "SELECT id,schedule_date,version_id,source,external_ref,remark,items,legacy_shift_id,created_at,updated_at FROM scheduling_main";
    private const string Details = "a.id,a.shift_code,a.shift_name,a.team_id,a.team_name,a.leader,a.members,a.starts_at,a.ends_at,a.items";
    private static Schedule Map(DbDataReader r) => new(r.GetInt32(0), Day(r, 1)!.Value, Number(r, 2), r.GetString(3),
        Text(r, 4), Text(r, 5), Items(r, 6), [], Number(r, 7), Stamp(r, 8), Stamp(r, 9));
    private static Assignment Snapshot(DbDataReader r) => new(r.GetInt32(0), r.GetString(1), r.GetString(2),
        Number(r, 3), Text(r, 4), Text(r, 5), Text(r, 6), Stamp(r, 7), Stamp(r, 8), Items(r, 9));

    internal async Task<Schedule> Record(int id, bool locked = false)
    {
        var rows = await Read(Header + " WHERE id=@p0" + (locked ? " FOR UPDATE" : ""), Map, id);
        var row = rows.SingleOrDefault() ?? throw ScheduleFailure.Missing();
        await Attach(rows, locked);
        return row;
    }

    private async Task Attach(List<Schedule> rows, bool locked)
    {
        foreach (var batch in rows.Chunk(500))
        {
            var byId = batch.ToDictionary(r => r.Id);
            var keys = string.Join(",", batch.Select((_, i) => "@p" + i));
            var assignments = await Read($"SELECT {Details},a.scheduling_main_id FROM scheduling_assignments a " +
                $"WHERE a.scheduling_main_id IN ({keys}) ORDER BY a.sort_order,a.id" + (locked ? " FOR UPDATE" : ""),
                r => (Id: r.GetInt32(10), Shift: Snapshot(r)), batch.Select(s => (object?)s.Id).ToArray());
            foreach (var item in assignments) byId[item.Id].Shifts.Add(item.Shift);
        }
    }

    internal async Task<(List<Schedule> Rows, long Total)> Window(RecordFilter query, bool calendar = false)
    {
        if (query.Start > query.End) throw ScheduleFailure.Invalid("Invalid record date range");
        var args = new List<object?>();
        var conditions = new List<string>();
        void Add(string column, object? value)
        {
            if (value == null) return;
            conditions.Add(column + "@p" + args.Count);
            args.Add(value);
        }
        Add("schedule_date>=", query.Start);
        Add("schedule_date<=", query.End);
        Add("source=", query.Source);
        var where = conditions.Count == 0 ? "" : " WHERE " + string.Join(" AND ", conditions);
        var total = calendar ? 0 : Convert.ToInt64(await Scalar("SELECT COUNT(*) FROM scheduling_main" + where, [.. args]));
        var sql = Header + where + " ORDER BY schedule_date DESC,id DESC";
        if (!calendar)
        {
            sql += $" LIMIT @p{args.Count} OFFSET @p{args.Count + 1}";
            args.Add(query.Size);
            args.Add((query.Page - 1) * query.Size);
        }
        var rows = await Read(sql, Map, [.. args]);
        await Attach(rows, false);
        return (rows, total);
    }

    internal Task<List<string>> Sources() =>
        Read("SELECT DISTINCT source FROM scheduling_main ORDER BY source", r => r.GetString(0));

    internal Task<List<object>> Matches(DateTime at) =>
        Read<object>($"SELECT {Details},m.id,m.schedule_date FROM scheduling_assignments a " +
            "JOIN scheduling_main m ON m.id=a.scheduling_main_id WHERE a.starts_at<=@p0 AND a.ends_at>@p0 " +
            "ORDER BY a.starts_at,m.id,a.sort_order,a.id", r =>
            {
                var s = Snapshot(r);
                return new
                {
                    s.Id,
                    s.ShiftCode,
                    s.ShiftName,
                    s.TeamId,
                    s.TeamName,
                    s.Leader,
                    s.Members,
                    s.StartsAt,
                    s.EndsAt,
                    s.Items,
                    recordId = r.GetInt32(10),
                    scheduleDate = Day(r, 11)
                };
            }, at);

    internal async Task<object?> Replay(string reference, string digest)
    {
        var rows = await Read("SELECT id,request_hash FROM scheduling_main WHERE source='integration' AND external_ref=@p0",
            r => (Id: r.GetInt32(0), Digest: Text(r, 1)), reference);
        if (rows.Count == 0) return null;
        if (rows[0].Digest != digest) throw ScheduleFailure.Conflict("replay_conflict");
        return (await Record(rows[0].Id)).Receipt(false);
    }
}

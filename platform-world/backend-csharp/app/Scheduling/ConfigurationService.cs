// 只有草稿可编辑。已发布版本由生成列 publication_day 约束同日唯一。
namespace AIIS.Backend.app.Scheduling;

internal sealed partial class ScheduleWork(ScheduleStore store, DateTime now)
{
    private DateOnly Today => DateOnly.FromDateTime(now);

    internal async Task<object> Effective(DateOnly date)
    {
        var version = await store.Effective(date);
        var live = version?.Live(date) == true;
        return new
        {
            date,
            version = live ? version!.View(version.Id, date) : null,
            shifts = live ? version!.Shifts.Where(s => s.Enabled).ToArray() : [],
            fields = await store.Fields(true)
        };
    }

    private async Task<Edition> Draft(int id)
    {
        var row = await store.Version(id, true);
        if (row.EffectiveFrom != null) throw ScheduleFailure.Conflict("frozen_version");
        return row;
    }

    internal async Task<object> VersionView(int? id)
    {
        var current = (await store.Effective(Today))?.Id;
        if (id != null) return (await store.Version(id.Value)).View(current, Today);
        return (await store.Versions()).Select(v => v.View(current, Today)).ToArray();
    }

    internal async Task<object> SaveVersion(Edition input, int? edit, int? copy)
    {
        int id;
        if (edit is int existing)
        {
            await Draft(existing);
            id = existing;
            await store.Execute("UPDATE scheduling_versions SET version_code=@p0,name=@p1,remark=@p2,updated_at=@p3 WHERE id=@p4",
                input.VersionCode, input.Name, input.Remark, now, id);
        }
        else
        {
            var original = copy != null ? await store.Version(copy.Value, true) : null;
            id = await store.Insert("INSERT INTO scheduling_versions(version_code,name,remark,cancelled_before_effective,created_at,updated_at) " +
                "VALUES(@p0,@p1,@p2,0,@p3,@p3)", input.VersionCode, input.Name, input.Remark, now);
            if (original != null)
                foreach (var shift in original.Shifts) await AddShift(id, shift);
        }
        return (await store.Version(id)).View(null, Today);
    }

    internal async Task<object> Publish(int id, DateOnly day, bool disable)
    {
        if (!disable)
        {
            var draft = await Draft(id);
            if (day < Today || !draft.Shifts.Any(s => s.Enabled))
                throw ScheduleFailure.Invalid("Activation requires today or a future date and at least one enabled shift");
            await store.Execute("UPDATE scheduling_versions SET effective_from=@p0,updated_at=@p1 WHERE id=@p2", day, now, id);
        }
        else
        {
            var row = await store.Version(id, true);
            if (row.EffectiveFrom == null || row.DisabledFrom != null || day < Today)
                throw ScheduleFailure.Invalid("Only a pending or current version can be disabled from today onward");
            bool cancel = row.EffectiveFrom > Today;
            if (cancel && day > row.EffectiveFrom) throw ScheduleFailure.Invalid("Cancellation date must not follow the effective date");
            if (!cancel && (await store.Effective(Today))?.Id != id)
                throw ScheduleFailure.Invalid("Only the current version can be disabled");
            await store.Execute("UPDATE scheduling_versions SET disabled_from=@p0,cancelled_before_effective=@p1,updated_at=@p2 WHERE id=@p3",
                cancel ? row.EffectiveFrom : day, cancel, now, id);
        }
        return await VersionView(id);
    }

    private Task<int> AddShift(int version, Shift s) => store.Insert(
        "INSERT INTO scheduling_shifts(version_id,shift_code,shift_name,start_time,end_time,end_day_offset,enabled,sort_order,created_at,updated_at) " +
        "VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7,@p8,@p8)",
        version, s.ShiftCode, s.ShiftName, s.StartTime, s.EndTime, s.EndDayOffset, s.Enabled, s.SortOrder, now);

    internal async Task<object> SaveShift(int id, Shift? input, bool create, bool? enabled = null)
    {
        var version = create ? id : await store.ShiftParent(id);
        var draft = await Draft(version);
        if (enabled != null)
        {
            var row = draft.Shifts.SingleOrDefault(s => s.Id == id) ?? throw ScheduleFailure.Missing();
            await store.Execute("UPDATE scheduling_shifts SET enabled=@p0,updated_at=@p1 WHERE id=@p2", enabled, now, id);
            return row with { Enabled = enabled.Value };
        }
        var s = input!;
        if (s.EndDayOffset == 0 && s.EndTime <= s.StartTime) throw ScheduleFailure.Invalid("Shift end must follow its start");
        if (create) id = await AddShift(version, s);
        else await store.Execute("UPDATE scheduling_shifts SET shift_code=@p0,shift_name=@p1,start_time=@p2,end_time=@p3," +
            "end_day_offset=@p4,enabled=@p5,sort_order=@p6,updated_at=@p7 WHERE id=@p8",
            s.ShiftCode, s.ShiftName, s.StartTime, s.EndTime, s.EndDayOffset, s.Enabled, s.SortOrder, now, id);
        return s with { Id = id, VersionId = version };
    }

    internal async Task<Team> SaveTeam(int? id, Team? input, string? status = null)
    {
        if (id == null)
        {
            var t = input!;
            id = await store.Insert("INSERT INTO scheduling_teams(team_name,leader,members,phone,status,created_at,updated_at) " +
                "VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p5)", t.TeamName, t.Leader, t.Members, t.Phone, t.Status, now);
            return t with { Id = id.Value };
        }
        var old = (await store.Teams(id: id, locked: true)).SingleOrDefault() ?? throw ScheduleFailure.Missing();
        var next = input ?? old with { Status = status! };
        await store.Execute("UPDATE scheduling_teams SET team_name=@p0,leader=@p1,members=@p2,phone=@p3,status=@p4,updated_at=@p5 WHERE id=@p6",
            next.TeamName, next.Leader, next.Members, next.Phone, next.Status, now, id);
        return next with { Id = id.Value };
    }

    internal async Task<Field> SaveField(int? id, Field? input, bool? enabled = null)
    {
        if (input is { ValueType: "number", Multiline: true }) throw ScheduleFailure.Invalid("A numeric field cannot be multiline");
        if (id == null)
        {
            var f = input!;
            id = await store.Insert("INSERT INTO scheduling_fields(field_key,label_zh,label_en,value_type,value_scope,multiline,required,enabled,show_in_list,sort_order,created_at,updated_at) " +
                "VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7,@p8,@p9,@p10,@p10)",
                f.FieldKey, f.LabelZh, f.LabelEn, f.ValueType, f.ValueScope, f.Multiline, f.Required, f.Enabled, f.ShowInList, f.SortOrder, now);
            return f with { Id = id.Value };
        }
        var old = (await store.Fields(id: id)).SingleOrDefault() ?? throw ScheduleFailure.Missing();
        var next = input ?? old with { Enabled = enabled!.Value };
        if ((next.FieldKey != old.FieldKey || next.ValueType != old.ValueType || next.ValueScope != old.ValueScope) && await store.Used(old))
            throw ScheduleFailure.Invalid("A field in use cannot change its key, type or scope");
        await store.Execute("UPDATE scheduling_fields SET field_key=@p0,label_zh=@p1,label_en=@p2,value_type=@p3,value_scope=@p4,multiline=@p5," +
            "required=@p6,enabled=@p7,show_in_list=@p8,sort_order=@p9,updated_at=@p10 WHERE id=@p11",
            next.FieldKey, next.LabelZh, next.LabelEn, next.ValueType, next.ValueScope, next.Multiline, next.Required, next.Enabled,
            next.ShowInList, next.SortOrder, now, id);
        return next with { Id = id.Value };
    }
}

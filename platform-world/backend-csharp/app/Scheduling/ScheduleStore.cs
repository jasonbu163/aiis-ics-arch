// 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
using System.Data.Common;
using System.Text.Json;
namespace AIIS.Backend.app.Scheduling;

internal sealed partial class ScheduleStore(DbConnection db, DbTransaction transaction, CancellationToken ct)
{
    private DbCommand Command(string sql, params object?[] args)
    {
        var command = db.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = sql;
        for (int i = 0; i < args.Length; i++)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = "@p" + i;
            parameter.Value = args[i] switch
            {
                null => DBNull.Value,
                DateOnly day => day.ToDateTime(TimeOnly.MinValue),
                TimeOnly clock => clock.ToTimeSpan(),
                _ => args[i]!
            };
            command.Parameters.Add(parameter);
        }
        return command;
    }

    private async Task<List<T>> Read<T>(string sql, Func<DbDataReader, T> map, params object?[] args)
    {
        await using var command = Command(sql, args);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var result = new List<T>();
        while (await reader.ReadAsync(ct)) result.Add(map(reader));
        return result;
    }

    private async Task<object?> Scalar(string sql, params object?[] args)
    {
        await using var command = Command(sql, args);
        return await command.ExecuteScalarAsync(ct);
    }

    internal async Task Execute(string sql, params object?[] args)
    {
        await using var command = Command(sql, args);
        await command.ExecuteNonQueryAsync(ct);
    }

    internal async Task<int> Insert(string sql, params object?[] args)
    {
        await Execute(sql, args);
        return Convert.ToInt32(await Scalar("SELECT LAST_INSERT_ID()"));
    }

    private static string? Text(DbDataReader r, int i) => r.IsDBNull(i) ? null : r.GetString(i);
    private static int? Number(DbDataReader r, int i) => r.IsDBNull(i) ? null : r.GetInt32(i);
    private static DateOnly? Day(DbDataReader r, int i) => r.IsDBNull(i) ? null : DateOnly.FromDateTime(r.GetDateTime(i));
    private static string? Stamp(DbDataReader r, int i) => r.IsDBNull(i) ? null : ScheduleTime.Stamp(r.GetDateTime(i));
    private static Dictionary<string, JsonElement> Items(DbDataReader r, int i) =>
        JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(r.GetString(i)) ?? throw new InvalidDataException();

    internal Task<List<Field>> Fields(bool active = false, bool share = false, int? id = null) =>
        Read("SELECT id,field_key,label_zh,label_en,value_type,value_scope,multiline,required,enabled,show_in_list,sort_order FROM scheduling_fields" +
            (id != null ? " WHERE id=@p0" : active ? " WHERE enabled=1" : "") + " ORDER BY sort_order,id" +
            (id != null ? " FOR UPDATE" : share ? " FOR SHARE" : ""),
            r => new Field(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4), r.GetString(5),
                Convert.ToBoolean(r[6]), Convert.ToBoolean(r[7]), Convert.ToBoolean(r[8]), Convert.ToBoolean(r[9]), r.GetInt32(10)),
            id == null ? [] : [id]);

    internal async Task<bool> Used(Field field)
    {
        var table = field.ValueScope == "record" ? "scheduling_main" : "scheduling_assignments";
        return await Scalar($"SELECT id FROM {table} WHERE JSON_TYPE(JSON_EXTRACT(items,@p0)) <> 'NULL' LIMIT 1 FOR SHARE",
            "$.\"" + field.FieldKey + "\"") != null;
    }

    internal Task<List<Team>> Teams(bool active = false, int? id = null, bool locked = false) =>
        Read("SELECT id,team_name,leader,members,phone,status FROM scheduling_teams" +
            (id != null ? " WHERE id=@p0" : active ? " WHERE status='active'" : "") + " ORDER BY id" + (locked ? " FOR UPDATE" : ""),
            r => new Team(r.GetInt32(0), r.GetString(1), Text(r, 2), r.GetInt32(3), Text(r, 4), r.GetString(5)),
            id == null ? [] : [id]);

    internal async Task<int> ShiftParent(int id) => await Scalar("SELECT version_id FROM scheduling_shifts WHERE id=@p0", id)
        is { } value ? Convert.ToInt32(value) : throw ScheduleFailure.Missing();

    private static Shift ReadShift(DbDataReader r) => new(r.GetInt32(0), r.GetInt32(1), r.GetString(2), r.GetString(3),
        TimeOnly.FromTimeSpan((TimeSpan)r[4]), TimeOnly.FromTimeSpan((TimeSpan)r[5]), Convert.ToInt32(r[6]), Convert.ToBoolean(r[7]), r.GetInt32(8));

    internal async Task<List<Edition>> Versions(int? id = null, DateOnly? effective = null, bool locked = false)
    {
        var suffix = locked ? " FOR UPDATE" : "";
        var rows = await Read("SELECT id,version_code,name,remark,effective_from,disabled_from,cancelled_before_effective FROM scheduling_versions" +
            (id != null ? " WHERE id=@p0" : effective != null ? " WHERE publication_day<=@p0 ORDER BY publication_day DESC LIMIT 1" : " ORDER BY id") + suffix,
            r => new Edition(r.GetInt32(0), r.GetString(1), r.GetString(2), Text(r, 3), Day(r, 4), Day(r, 5), Convert.ToBoolean(r[6]), []),
            id != null ? [id] : effective != null ? [effective] : []);
        if (rows.Count == 0) return rows;
        var byId = rows.ToDictionary(v => v.Id);
        var shifts = await Read("SELECT id,version_id,shift_code,shift_name,start_time,end_time,end_day_offset,enabled,sort_order FROM scheduling_shifts" +
            (rows.Count == 1 ? " WHERE version_id=@p0" : "") + " ORDER BY sort_order,id" + suffix, ReadShift,
            rows.Count == 1 ? [rows[0].Id] : []);
        foreach (var shift in shifts) byId[shift.VersionId].Shifts.Add(shift);
        return rows;
    }

    internal async Task<Edition?> Effective(DateOnly day) => (await Versions(effective: day)).SingleOrDefault();
    internal async Task<Edition> Version(int id, bool locked = false) =>
        (await Versions(id, locked: locked)).SingleOrDefault() ?? throw ScheduleFailure.Missing();
}

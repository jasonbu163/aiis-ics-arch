// 复用当前 SharedContext 连接。SQL 仅拼接内部列名和固定排序，所有请求值一律绑定。
using System.Data.Common;
using System.Globalization;
using System.Text.Json;
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.app.Plan.Workflow;
namespace AIIS.Backend.app.Performance;

internal sealed class PerformanceStore(DbConnection connection, DbTransaction transaction)
{
    private const string Columns = """
        id,task_no,target_key,production_status,remark,created_at,updated_at,
        started_at,completed_at,last_observed_at,sync_values,local_values
        """;
    private const string Select = "SELECT " + Columns + " FROM performance_main";
    private const string WithPlan = "SELECT " + Columns +
        ",EXISTS(SELECT 1 FROM plan_main WHERE task_no=p.task_no) FROM performance_main p";

    private DbCommand Command(string text, params (string Name, object? Value)[] parameters)
    {
        var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = text;
        foreach (var (name, value) in parameters)
        {
            var p = command.CreateParameter();
            p.ParameterName = "@" + name;
            p.Value = value ?? DBNull.Value;
            command.Parameters.Add(p);
        }
        return command;
    }

    private static Dictionary<string, string> Slots(DbDataReader row, int index) =>
        JsonSerializer.Deserialize<Dictionary<string, string>>(row.GetString(index)) ?? throw new InvalidDataException();

    private static DateTime? Optional(DbDataReader row, int i) => row.IsDBNull(i) ? null : row.GetDateTime(i);
    private static RecordRow Read(DbDataReader row) => new(Convert.ToUInt64(row[0]), row.GetString(1),
        row.IsDBNull(2) ? null : row.GetString(2), row.GetString(3), row.IsDBNull(4) ? null : row.GetString(4),
        row.GetDateTime(5), row.GetDateTime(6), Optional(row, 7), Optional(row, 8), Optional(row, 9), Slots(row, 10), Slots(row, 11));

    internal async Task<(RecordRow? Row, bool HasPlan)> Find(object key, bool byNumber, bool locked, CancellationToken ct)
    {
        await using var cmd = Command((locked ? Select : WithPlan) + (byNumber ? " WHERE task_no=@key" : " WHERE id=@key") +
            (locked ? " FOR UPDATE" : ""), ("key", key));
        await using var row = await cmd.ExecuteReaderAsync(ct);
        return await row.ReadAsync(ct) ? (Read(row), !locked && Convert.ToBoolean(row[12])) : (null, false);
    }

    internal async Task<object> List(PlanQuery q, IReadOnlyList<FieldDefinition> fields, CancellationToken ct)
    {
        var conditions = new List<string>();
        var args = new List<(string, object?)>();
        void Filter(string column, string parameter, object value)
        {
            conditions.Add(column + "@" + parameter);
            args.Add((parameter, value));
        }
        if (q.TaskNo != null) Filter("task_no=", "task", Validators.Number(q.TaskNo));
        if (q.Target != null) Filter("target_key=", "target", Validators.Identifier(q.Target, "targetKey")!);
        if (q.Status != null) Filter("production_status=", "status", q.Status);
        if (q.Start != null) Filter("created_at>=", "start", q.Start.Value);
        if (q.Inclusive && q.Start > q.End) throw Validators.Invalid("createdTo", "invalid_time_range");
        if (q.End != null) Filter(q.Inclusive ? "created_at<=" : "created_at<", "end", q.End.Value);
        // MySQL LIMIT OFFSET 为无符号 64 位，最大合法页码在 pageSize=1 时为 2^64。
        if (q.Page - 1 > ulong.MaxValue / (ulong)q.Size)
            throw new AIIS.Backend.Common.Errors.TaskFailure(503, "task.unavailable");
        var where = conditions.Count > 0 ? " WHERE " + string.Join(" AND ", conditions) : "";
        await using var count = Command("SELECT COUNT(*) FROM performance_main" + where, [.. args]);
        var total = Convert.ToInt64(await count.ExecuteScalarAsync(ct));
        var pages = (total + q.Size - 1) / q.Size;
        var items = new List<object>();
        if (q.Page <= pages)
        {
            var order = q.Ascending ? " ORDER BY created_at,id" : " ORDER BY created_at DESC,id DESC";
            await using var cmd = Command(WithPlan + where + order + " LIMIT @size OFFSET @skip",
                [.. args, ("size", q.Size), ("skip", (long)(q.Page - 1) * q.Size)]);
            await using var rows = await cmd.ExecuteReaderAsync(ct);
            while (await rows.ReadAsync(ct)) items.Add(PerformanceRules.Wire(Read(rows), fields, Convert.ToBoolean(rows[12])));
        }
        return new { items, total, q.Page, pageSize = q.Size, totalPages = pages };
    }

    internal async Task<RecordRow> Save(RecordRow row, RecordRow? before, uint version, CancellationToken ct)
    {
        var values = new List<(string Name, object? Value)> { ("updated_at", row.Updated) };
        if (before == null || before.Target != row.Target) values.Add(("target_key", row.Target));
        if (before == null || before.Status != row.Status) values.Add(("production_status", row.Status));
        if (before == null || before.Started != row.Started) values.Add(("started_at", row.Started));
        if (before == null || before.Completed != row.Completed) values.Add(("completed_at", row.Completed));
        if (before == null || before.Observed != row.Observed) values.Add(("last_observed_at", row.Observed));
        if (before == null || before.Remark != row.Remark) values.Add(("remark", row.Remark));
        if (before == null || !Domain.Same(before.Shared, row.Shared)) values.Add(("sync_values", JsonSerializer.Serialize(row.Shared)));
        if (before == null || !Domain.Same(before.Local, row.Local)) values.Add(("local_values", JsonSerializer.Serialize(row.Local)));
        if (before != null)
        {
            var assignments = string.Join(",", values.Select(v => v.Name + "=@" + v.Name));
            await using var update = Command("UPDATE performance_main SET " + assignments + " WHERE id=@id", [.. values, ("id", before.Id)]);
            if (await update.ExecuteNonQueryAsync(ct) != 1) throw new InvalidDataException();
            return row;
        }
        values.AddRange([("task_no", row.TaskNo), ("field_config_version", version), ("created_at", row.Created)]);
        var columns = string.Join(",", values.Select(v => v.Name));
        var parameters = string.Join(",", values.Select(v => "@" + v.Name));
        await using var insert = Command($"INSERT INTO performance_main ({columns}) VALUES ({parameters})", [.. values]);
        if (await insert.ExecuteNonQueryAsync(ct) != 1) throw new InvalidDataException();
        await using var id = Command("SELECT LAST_INSERT_ID()");
        return row with { Id = Convert.ToUInt64(await id.ExecuteScalarAsync(ct), CultureInfo.InvariantCulture) };
    }
}

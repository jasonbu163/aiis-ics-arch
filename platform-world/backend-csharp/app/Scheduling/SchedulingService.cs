// 每次请求独占一个工作事务。外部编号并发冲突后只回查，不补写或重试。
using AIIS.Backend.Infrastructure.Persistence;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.Scheduling;

internal sealed class SchedulingService(SharedContext context, TimeProvider clock, ILogger<SchedulingService> logger)
{
    internal async Task<object> Run(Operation op, int id, object? input, int? actor, bool canWrite, CancellationToken ct)
    {
        var connection = await context.Open(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        var store = new ScheduleStore(connection, transaction, ct);
        var now = clock.GetUtcNow().ToOffset(ScheduleTime.Offset).DateTime;
        var work = new ScheduleWork(store, now);
        object result;
        try
        {
            result = op.Name switch
            {
                "calendar" => await work.Calendar((DateOnly)input!),
                "effective" or "public_effective" => await work.Effective((DateOnly)input!),
                "fields" => await store.Fields(),
                "toggle_field" => await work.SaveField(id, null, (bool)input!),
                "add_field" => await work.SaveField(null, (Field)input!),
                "save_field" => await work.SaveField(id, (Field)input!),
                "records" or "public_records" => await work.List((RecordFilter)input!, op.Public, canWrite),
                "record" => await store.Record(id),
                "public_record" => (await store.Record(id)).Public(),
                "patch" => await work.Patch(id, (RecordChange)input!, actor!.Value),
                "push" or "create" => await work.Create((RecordChange)input!, actor),
                "shifts" => (await store.Version(id)).Shifts,
                "toggle_shift" => await work.SaveShift(id, null, false, (bool)input!),
                "add_shift" or "save_shift" => await work.SaveShift(id, (Shift)input!, op.Name == "add_shift"),
                "current_shift" => new { matches = await store.Matches((DateTime)input!) },
                "teams" => await store.Teams(),
                "public_teams" => (await store.Teams(true)).Select(t => t.Public()).ToArray(),
                "team" => (await store.Teams(id: id)).SingleOrDefault() ?? throw ScheduleFailure.Missing(),
                "toggle_team" => await work.SaveTeam(id, null, (string)input!),
                "add_team" => await work.SaveTeam(null, (Team)input!),
                "save_team" => await work.SaveTeam(id, (Team)input!),
                "versions" => await work.VersionView(null),
                "version" => await work.VersionView(id),
                "new_version" or "save_version" or "copy_version" => await work.SaveVersion((Edition)input!,
                    op.Name == "save_version" ? id : null, op.Name == "copy_version" ? id : null),
                "activate" or "disable" => await work.Publish(id, (DateOnly)input!, op.Name == "disable"),
                _ => throw new InvalidOperationException()
            };
        }
        catch (MySqlException ex) when (ex.Number is 1062 or 1451 or 1452 or 3819)
        {
            await transaction.RollbackAsync(ct);
            if (input is RecordChange { ExternalRef: { } reference } data)
            {
                await using var check = await connection.BeginTransactionAsync(ct);
                var prior = await new ScheduleStore(connection, check, ct).Replay(reference, RecordRules.Fingerprint(data));
                if (prior != null) return prior;
            }
            throw ScheduleFailure.Conflict();
        }
        if (op.Method != "GET")
        {
            await transaction.CommitAsync(ct);
            logger.LogInformation("scheduling.{Operation} actor={Actor} id={Id}", op.Name, actor, id);
        }
        return result;
    }
}

// 复用计划与字段仓储，锁顺序固定。实绩、引用和同号计划一次提交。
using AIIS.Backend.app.Plan.Workflow;
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.app.Performance;

internal sealed class PerformanceService(SharedContext context, ILogger<PerformanceService> logger, TimeProvider clock)
{
    internal async Task<object> Read(PlanQuery? query, string? identity, bool byNumber, CancellationToken ct)
    {
        var connection = await context.Open(ct);
        await PlanSchema.Verify(connection, true, ct);
        await using var tx = await connection.BeginTransactionAsync(ct);
        var config = await FieldStore.Current(connection, tx, ct, locked: false);
        var store = new PerformanceStore(connection, tx);
        if (query != null) return await store.List(query, config.Fields, ct);
        object key = byNumber ? Validators.Number(identity!) : ulong.TryParse(identity, out var id) ? id : 0UL;
        var (row, hasPlan) = await store.Find(key, byNumber, false, ct);
        if (row == null) throw new TaskFailure(404, "task.not_found", reason: "task_not_found");
        return PerformanceRules.Wire(row, config.Fields, hasPlan);
    }

    internal async Task<PerformanceResult> Upsert(Input input, int? actor, CancellationToken ct)
    {
        var task = Validators.Number(input.TaskNo);
        var connection = await context.Open(ct);
        await PlanSchema.Verify(connection, true, ct);
        var tx = await connection.BeginTransactionAsync(ct);
        var committing = false;
        PerformanceResult result;
        try
        {
            await using (tx)
            {
                var config = await FieldStore.Current(connection, tx, ct);
                var plans = new PlanStore(connection, tx);
                var plan = await plans.Find(task, true, true, ct);
                var store = new PerformanceStore(connection, tx);
                var (before, _) = await store.Find(task, true, true, ct);
                var ticks = clock.GetUtcNow().ToOffset(Validators.ShanghaiOffset).Ticks;
                var change = PerformanceRules.Apply(input with { TaskNo = task }, before, plan, config.Fields, new DateTime(ticks - ticks % 10));
                await FieldStore.RecordUse(connection, tx, config.Version, "performance", task, ct);
                var row = change.Outcome == "unchanged" ? change.Row : await store.Save(change.Row, before, config.Version, ct);
                if (change.Sync.Outcome == "synced")
                {
                    await FieldStore.RecordUse(connection, tx, config.Version, "plan", task, ct);
                    await plans.Save(change.Plan!, plan, config.Version, ct);
                }
                result = new(change.Outcome, config.Version, PerformanceRules.Wire(row, config.Fields, plan != null), change.Sync);
                committing = true;
                await tx.CommitAsync(ct);
            }
        }
        catch (Exception) when (committing) { throw new TaskFailure(503, "task.commit_unknown"); }
        try
        {
            if (actor != null)
                logger.LogInformation("{event} {actor_id} {task_no} {outcome}", "generic_task_performance_edit", actor.ToString(), task, result.Outcome);
            else
                logger.LogInformation("{event} {task_no} {producer_id} {observation_seq} {outcome}",
                    "generic_task_observation", task, input.Producer, input.Sequence, result.Outcome);
        }
        catch (Exception) { /* 已提交结果不受审计失败影响。 */ }
        return result;
    }
}

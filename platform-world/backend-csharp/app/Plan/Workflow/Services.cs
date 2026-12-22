// 配置、同号计划与同号实绩按固定顺序锁定。只在提交成功后发出业务审计。
using AIIS.Backend.app.TaskFields;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.app.Plan.Workflow;

internal sealed class WorkflowService(SharedContext context, ILogger<WorkflowService> logger, TimeProvider clock)
{
    internal async Task<object> Read(PlanQuery? query, string? identity, bool byNumber, CancellationToken ct)
    {
        var connection = await context.Open(ct);
        await PlanSchema.Verify(connection, false, ct);
        await using var tx = await connection.BeginTransactionAsync(ct);
        var config = await FieldStore.Current(connection, tx, ct, locked: false);
        var store = new PlanStore(connection, tx);
        if (query != null) return await store.List(query, config.Fields, ct);
        object key = byNumber ? Validators.Number(identity!) : ulong.TryParse(identity, out var id) ? id : 0UL;
        var plan = await store.Find(key, byNumber, false, ct) ?? throw new TaskFailure(404, "task.not_found", reason: "task_not_found");
        return Domain.Wire(plan, config.Fields);
    }

    internal async Task<PlanResult> Upsert(PlanInput input, int? actor, CancellationToken ct)
    {
        var task = Validators.Number(input.TaskNo);
        var connection = await context.Open(ct);
        await PlanSchema.Verify(connection, true, ct);
        var tx = await connection.BeginTransactionAsync(ct);
        var committing = false;
        PlanResult result;
        try
        {
            await using (tx)
            {
                var config = await FieldStore.Current(connection, tx, ct);
                var store = new PlanStore(connection, tx);
                var plan = await store.Find(task, true, true, ct);
                var performance = await store.LockPerformance(task, ct);
                var ticks = clock.GetUtcNow().ToOffset(Validators.ShanghaiOffset).Ticks;
                var now = new DateTime(ticks - ticks % 10);
                var (row, outcome) = Domain.Apply(input with { TaskNo = task }, plan, performance, config.Fields, actor != null, now);
                if (outcome != "unchanged") row = await store.Save(row, plan, config.Version, ct);
                await FieldStore.RecordUse(connection, tx, config.Version, "plan", task, ct);
                result = new(outcome, config.Version, Domain.Wire(row, config.Fields));
                committing = true;
                await tx.CommitAsync(ct);
            }
        }
        catch (Exception) when (committing) { throw new TaskFailure(503, "task.commit_unknown"); }
        try
        {
            const string name = "generic_task_plan_upsert";
            if (actor != null)
                logger.LogInformation("{event} {source} {actor_id} {task_no} {outcome}", name, "human", actor.ToString(), task, result.Outcome);
            else
                logger.LogInformation("{event} {source} {task_no} {producer_id} {outcome}", name, "integration", task, input.Producer, result.Outcome);
        }
        catch (Exception) { /* 提交已生效，审计不可改变客户端结果。 */ }
        return result;
    }
}

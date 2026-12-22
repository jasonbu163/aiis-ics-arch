// 配置变更、历史检查与发布共用一个请求级连接及事务。只有确认提交后才记审计。
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.app.TaskFields;

internal sealed class FieldService(SharedContext context, ILogger<FieldService> log)
{
    internal async Task<object> Read(string module, bool integration, CancellationToken ct)
    {
        var state = await FieldStore.Current(await context.Open(ct), null, ct);
        return state.Result(module, integration);
    }

    internal async Task<object> Write(FieldRequest request, int actor, CancellationToken ct)
    {
        FieldRules.CheckBatch(request);
        var db = await context.Open(ct);
        FieldConfig next;
        bool committing = false;
        try
        {
            await using var tx = await db.BeginTransactionAsync(ct);
            var state = await FieldStore.Current(db, tx, ct);
            if (request.Revision != state.Revision.ToString())
                throw new TaskFailure(409, "task.config_revision_conflict", "configRevision", "stale_revision");
            next = request.Action == FieldAction.Save ? FieldRules.Merge(state, request) :
                await FieldStore.Delete(db, tx, state, request, ct);
            await FieldStore.Publish(db, tx, state, next, ct);
            committing = true;
            await tx.CommitAsync(ct);
        }
        catch when (committing) { throw new TaskFailure(503, "task.commit_unknown"); }

        var configVersion = next.Version;
        var configRevision = next.Revision.ToString();
        try
        {
            switch (request.Action)
            {
                case FieldAction.Save:
                    log.LogInformation("{event} {actor_id} {module} {field_config_version} {config_revision}",
                        "generic_task_config_saved", actor.ToString(), request.Module, configVersion, configRevision);
                    break;
                case FieldAction.Delete:
                    log.LogInformation("{event} {actor_id} {scope} {field_name} {field_config_version} {config_revision}",
                        "generic_task_config_deleted", actor.ToString(), request.Deleted[0].Scope, request.Deleted[0].Name,
                        configVersion, configRevision);
                    break;
                default:
                    log.LogInformation("{event} {actor_id} {scope} {deleted_count} {field_config_version} {config_revision}",
                        "generic_task_config_batch_deleted", actor.ToString(), request.Deleted[0].Scope,
                        request.Deleted.Length, configVersion, configRevision);
                    break;
            }
        }
        catch { /* 审计失败不改变提交结果。 */ }
        if (request.Action == FieldAction.Save) return next.Result(request.Module);
        var item = request.Deleted[0];
        return request.Action == FieldAction.Delete
            ? new { outcome = "deleted", configVersion, configRevision, item.Scope, item.SlotNo, item.Name }
            : new { outcome = "deleted", configVersion, configRevision, deleted = request.Deleted };
    }
}

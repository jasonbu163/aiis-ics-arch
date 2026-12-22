// 仅正式读写检查会话。旧号查询直接复用集成行为，退役动作在解析前终止。
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Common.Errors;
using FastEndpoints;
using static AIIS.Backend.app.Plan.Workflow.ModuleManifest;
namespace AIIS.Backend.app.Plan.Workflow;

public abstract class WorkflowEndpoint : EndpointWithoutRequest<object>
{
    protected void Document(string operation, bool human)
    {
        if (!human) AllowAnonymous();
        Options(o => o.WithName(operation).WithTags(human ? "Plan" : "Plan - Integration"));
    }

    protected async Task Read(bool human, string? path, CancellationToken ct)
    {
        var request = HttpContext.Request;
        var query = path == null ? Validators.Query(request, human) : null;
        var identity = path == null ? null : (string?)request.RouteValues[path];
        if (path == "id") identity = Validators.Integer(identity!, "id");
        if (human)
        {
            TaskAccess.Require(HttpContext, "plan");
            if (path == "taskNo" && Validators.Parameters(request).ContainsKey("taskNo"))
                throw Validators.Invalid("taskNo", "extra_forbidden");
        }
        var data = await Resolve<WorkflowService>().Read(query, identity, path == "taskNo", ct);
        await Send.ResultAsync(Results.Json(ApiResponse<object>.Success(data)));
    }

    protected async Task Save(bool human, CancellationToken ct)
    {
        var input = Validators.Body(TaskAccess.Body(HttpContext));
        int? actor = human ? TaskAccess.Require(HttpContext, "plan", write: true).Id : null;
        var result = await Resolve<WorkflowService>().Upsert(input, actor, ct);
        await Send.ResultAsync(Results.Json(ApiResponse<PlanResult>.Success(result)));
    }
}

public sealed class PlansEndpoint : WorkflowEndpoint
{
    public override void Configure() { Get(Plans); Document("plans_api_v1_plans_get", true); }
    public override Task HandleAsync(CancellationToken ct) => Read(true, null, ct);
}

public sealed class DetailEndpoint : WorkflowEndpoint
{
    public override void Configure() { Get(Plans + "/{id}"); Document("plan_detail_api_v1_plans__id__get", true); }
    public override Task HandleAsync(CancellationToken ct) => Read(true, "id", ct);
}

public sealed class ByNumberEndpoint : WorkflowEndpoint
{
    public override void Configure() { Get(Plans + ByNumber); Document("plan_by_task_api_v1_plans_by_taskno__taskNo__get", true); }
    public override Task HandleAsync(CancellationToken ct) => Read(true, "taskNo", ct);
}

public sealed class UpsertEndpoint : WorkflowEndpoint
{
    public override void Configure() { Post(Plans + "/upsert"); Document("save_plan_api_v1_plans_upsert_post", true); }
    public override Task HandleAsync(CancellationToken ct) => Save(true, ct);
}

public sealed class IntegrationListEndpoint : WorkflowEndpoint
{
    public override void Configure() { Get(Integration); Document("integration_plans_api_v1_integration_plans_get", false); }
    public override Task HandleAsync(CancellationToken ct) => Read(false, null, ct);
}

public sealed class IntegrationByNumberEndpoint : WorkflowEndpoint
{
    public override void Configure()
    {
        Get(Integration + ByNumber);
        Document("integration_plan_api_v1_integration_plans_by_task__taskNo__get", false);
    }
    public override Task HandleAsync(CancellationToken ct) => Read(false, "taskNo", ct);
}

public sealed class IntegrationUpsertEndpoint : WorkflowEndpoint
{
    public override void Configure() { Post(Integration + "/upsert"); Document("integration_upsert_api_v1_integration_plans_upsert_post", false); }
    public override Task HandleAsync(CancellationToken ct) => Save(false, ct);
}

public sealed class AliasEndpoint : WorkflowEndpoint
{
    public override void Configure() { Get(Integration + Alias); AllowAnonymous(); Options(o => o.ExcludeFromDescription()); }
    public override Task HandleAsync(CancellationToken ct) => Read(false, "taskNo", ct);
}

public sealed class RetiredEndpoint : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(Integration + Claim, Integration + Report, Plans + ActionPath);
        AllowAnonymous();
        Options(o => o.ExcludeFromDescription());
    }

    public override Task HandleAsync(CancellationToken ct) =>
        throw new TaskFailure(410, "task.endpoint_retired", reason: "retired_action");
}

// 仅正式读写检查会话。旧号查询直接复用集成行为，退役动作在解析前终止。
using Validators = AIIS.Backend.app.Plan.Workflow.Validators;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Common.Errors;
using FastEndpoints;
using static AIIS.Backend.app.Performance.ModuleManifest;
namespace AIIS.Backend.app.Performance;

public abstract class PerformanceEndpoint : EndpointWithoutRequest<object>
{
    protected void Document(string operation, bool human)
    {
        if (!human) AllowAnonymous();
        Options(o => o.WithName(operation).WithTags(human ? "Performance" : "Performance - Integration"));
    }

    protected async Task Read(bool human, string? path, CancellationToken ct)
    {
        var request = HttpContext.Request;
        var query = path == null ? Validators.Query(request, human) : null;
        var identity = path == null ? null : (string?)request.RouteValues[path];
        if (path == "id") identity = Validators.Integer(identity!, "id");
        if (human)
        {
            TaskAccess.Require(HttpContext, "performance");
            if (path == "taskNo" && Validators.Parameters(request).ContainsKey("taskNo"))
                throw Validators.Invalid("taskNo", "extra_forbidden");
        }
        var data = await Resolve<PerformanceService>().Read(query, identity, path == "taskNo", ct);
        await Send.ResultAsync(Results.Json(ApiResponse<object>.Success(data)));
    }

    protected async Task Save(bool human, CancellationToken ct)
    {
        var input = Input.Parse(TaskAccess.Body(HttpContext), human);
        int? actor = human ? TaskAccess.Require(HttpContext, "performance", write: true).Id : null;
        var result = await Resolve<PerformanceService>().Upsert(input, actor, ct);
        await Send.ResultAsync(Results.Json(ApiResponse<PerformanceResult>.Success(result)));
    }
}

public sealed class ListEndpoint : PerformanceEndpoint
{
    public override void Configure() { Get(Records); Document("performances_api_v1_performances_get", true); }
    public override Task HandleAsync(CancellationToken ct) => Read(true, null, ct);
}

public sealed class DetailEndpoint : PerformanceEndpoint
{
    public override void Configure() { Get(Records + "/{id}"); Document("detail_api_v1_performances__id__get", true); }
    public override Task HandleAsync(CancellationToken ct) => Read(true, "id", ct);
}

public sealed class ByNumberEndpoint : PerformanceEndpoint
{
    public override void Configure() { Get(Records + ByNumber); Document("performance_by_task_api_v1_performances_by_taskno__taskNo__get", true); }
    public override Task HandleAsync(CancellationToken ct) => Read(true, "taskNo", ct);
}

public sealed class UpsertEndpoint : PerformanceEndpoint
{
    public override void Configure() { Post(Records + "/upsert"); Document("manual_edit_api_v1_performances_upsert_post", true); }
    public override Task HandleAsync(CancellationToken ct) => Save(true, ct);
}

public sealed class IntegrationByNumberEndpoint : PerformanceEndpoint
{
    public override void Configure()
    {
        Get(Integration + ByNumber);
        Document("integration_performance_api_v1_integration_performances_by_task__taskNo__get", false);
    }
    public override Task HandleAsync(CancellationToken ct) => Read(false, "taskNo", ct);
}

public sealed class IntegrationUpsertEndpoint : PerformanceEndpoint
{
    public override void Configure() { Post(Integration + "/upsert"); Document("integration_performance_upsert_api_v1_integration_performances_upsert_post", false); }
    public override Task HandleAsync(CancellationToken ct) => Save(false, ct);
}

public sealed class AliasEndpoint : PerformanceEndpoint
{
    public override void Configure() { Get(Integration + Alias); AllowAnonymous(); Options(o => o.ExcludeFromDescription()); }
    public override Task HandleAsync(CancellationToken ct) => Read(false, "taskNo", ct);
}

public sealed class RetiredEndpoint : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(Records + Retired);
        AllowAnonymous();
        Options(o => o.ExcludeFromDescription());
    }

    public override Task HandleAsync(CancellationToken ct) =>
        throw new TaskFailure(410, "task.endpoint_retired", reason: "retired_action");
}

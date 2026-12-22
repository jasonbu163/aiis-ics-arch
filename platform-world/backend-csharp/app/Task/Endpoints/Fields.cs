// FastEndpoints 显式注册。模型校验先于角色授权，身份在认证中间件核验。
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Contracts;
using FastEndpoints;
namespace AIIS.Backend.app.TaskFields;

public abstract class FieldsEndpoint : EndpointWithoutRequest<ApiResponse<object>>
{
    protected Task Read(bool integration, CancellationToken ct)
    {
        var module = FieldInput.Module(HttpContext.Request.QueryString.Value);
        if (!integration) TaskAccess.Require(HttpContext, module);
        return Respond(Resolve<FieldService>().Read(module, integration, ct), ct);
    }

    private protected Task Write(FieldAction action, CancellationToken ct)
    {
        var input = FieldInput.Parse(TaskAccess.Body(HttpContext), action);
        var actor = TaskAccess.Require(HttpContext, input.Module, write: true, adminOnly: true);
        return Respond(Resolve<FieldService>().Write(input, actor.Id, ct), ct);
    }

    private async Task Respond(Task<object> result, CancellationToken ct) =>
        await Send.OkAsync(ApiResponse<object>.Success(await result), ct);
}

public sealed class GetFields : FieldsEndpoint
{
    public override void Configure()
    {
        Get(ModuleManifest.Path);
        Options(o => o.WithName("get_fields_api_v1_task_field_configs_get").WithTags(ModuleManifest.Tag));
    }
    public override Task HandleAsync(CancellationToken ct) => Read(false, ct);
}

public sealed class IntegrationFields : FieldsEndpoint
{
    public override void Configure()
    {
        Get(ModuleManifest.Integration);
        AllowAnonymous();
        Options(o => o.WithName("integration_fields_api_v1_integration_task_field_configs_get")
            .WithTags(ModuleManifest.Tag + " - Integration"));
    }
    public override Task HandleAsync(CancellationToken ct) => Read(true, ct);
}

public sealed class PutFields : FieldsEndpoint
{
    public override void Configure()
    {
        Put(ModuleManifest.Path);
        Options(o => o.WithName("put_fields_api_v1_task_field_configs_put").WithTags(ModuleManifest.Tag));
    }
    public override Task HandleAsync(CancellationToken ct) => Write(FieldAction.Save, ct);
}

public sealed class DropField : FieldsEndpoint
{
    public override void Configure()
    {
        Post(ModuleManifest.Path + "/delete");
        Options(o => o.WithName("drop_field_api_v1_task_field_configs_delete_post").WithTags(ModuleManifest.Tag));
    }
    public override Task HandleAsync(CancellationToken ct) => Write(FieldAction.Delete, ct);
}

public sealed class DropSharedFields : FieldsEndpoint
{
    public override void Configure()
    {
        Post(ModuleManifest.Path + "/batch-delete");
        Options(o => o.WithName("drop_shared_fields_api_v1_task_field_configs_batch_delete_post").WithTags(ModuleManifest.Tag));
    }
    public override Task HandleAsync(CancellationToken ct) => Write(FieldAction.SharedBatch, ct);
}

public sealed class DropLocalFields : FieldsEndpoint
{
    public override void Configure()
    {
        Post(ModuleManifest.Path + "/local/batch-delete");
        Options(o => o.WithName("drop_local_fields_api_v1_task_field_configs_local_batch_delete_post").WithTags(ModuleManifest.Tag));
    }
    public override Task HandleAsync(CancellationToken ct) => Write(FieldAction.LocalBatch, ct);
}

// 自助改密只使用会话主体，后台重置及软删除需要 system 写权限。
namespace AIIS.Backend.app.User.Management;

public sealed class ChangeMyPassword : FoundationEndpoint
{
    protected override string? Permission => null;
    public override void Configure()
    {
        Patch(ModuleManifest.Self);
        Options(o => o.WithName("change_current_user_password_api_v1_auth_me_password_patch").WithTags("User - Authentication"));
    }
    protected override async Task<object> Execute(Account actor, CancellationToken ct) =>
        await Resolve<ManagementService>().Change(actor, actor.Id, PasswordInput.Parse(Input(), true), true, ct);
}

public sealed class ResetUserPassword : FoundationEndpoint
{
    protected override string Permission => "system";
    public override void Configure()
    {
        Patch(ModuleManifest.Reset);
        Options(o => o.WithName("reset_user_password_api_v1_users__user_id__password_patch").WithTags("User - Management"));
    }
    protected override async Task<object> Execute(Account actor, CancellationToken ct)
    {
        var (id, body) = WithBody("user_id", () => PasswordInput.Parse(Input(), false));
        return await Resolve<ManagementService>().Change(actor, id, body, false, ct);
    }
}

public sealed class DeleteUser : FoundationEndpoint
{
    protected override string Permission => "system";
    public override void Configure()
    {
        Delete(ModuleManifest.Target);
        Options(o => o.WithName("delete_user_api_v1_users__user_id__delete").WithTags("User - Management"));
    }
    protected override async Task<object> Execute(Account actor, CancellationToken ct) =>
        await Resolve<ManagementService>().Change(actor, Id("user_id"), null, false, ct);
}

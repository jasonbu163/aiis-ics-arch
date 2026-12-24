// 正式路径与兼容路径共享校验、权限和持久化。
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
namespace AIIS.Backend.app.User.Management;

public sealed class EditProfile : FoundationEndpoint
{
    protected override string? Permission => null;
    public override void Configure()
    {
        Patch("/api/v1/auth/me");
        Options(o => o.WithName("update_current_user_profile_api_v1_auth_me_patch").WithTags("User - Authentication"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<UserData>().GetOrSave(actor, actor.Id, Fields().Field("name", nullable: true).Field("phone", nullable: true).Field("email", nullable: true).Read(), true, ct);
}

public sealed class ListUsers : FoundationEndpoint
{
    protected override string? Permission => "system";
    public override void Configure()
    {
        Get("/api/v1/users");
        Options(o => o.WithName("get_user_list_api_v1_users_get").WithTags("User - Management"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var values = Numbers(("page", 1, 1, null), ("pageSize", 20, 1, 100));
        return Resolve<UserData>().List(Param("username"), Param("role"), values[0], values[1], ct);
    }
}

public sealed class ReadUser : FoundationEndpoint
{
    protected override string? Permission => "system";
    public override void Configure()
    {
        Get("/api/v1/users/{user_id}");
        Options(o => o.WithName("get_user_api_v1_users__user_id__get").WithTags("User - Management"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<UserData>().GetOrSave(actor, Id("user_id"), null, false, ct);
}

public sealed class CreateUser : FoundationEndpoint
{
    protected override string? Permission => "system";
    public override void Configure()
    {
        Post("/api/v1/users");
        Options(o => o.WithName("create_user_api_v1_users_post").WithTags("User - Management"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<UserData>().GetOrSave(actor, null, Fields().Field("username", true, min: 3, max: 50).Field("name", true, min: 1, max: 100).Field("role").Field("phone", nullable: true, max: 20).Field("email", nullable: true, max: 100).Field("password", true, min: 6).Read(), false, ct);
}

public sealed class UpdateUser : FoundationEndpoint
{
    protected override string? Permission => "system";
    public override void Configure()
    {
        Put("/api/v1/users/{user_id}");
        Options(o => o.WithName("update_user_api_v1_users__user_id__put").WithTags("User - Management"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var (id, body) = WithBody("user_id", () => Fields().Field("name", nullable: true).Field("role", nullable: true).Field("is_active", nullable: true).Field("phone", nullable: true).Field("email", nullable: true).Field("status", nullable: true).Read());
        return Resolve<UserData>().GetOrSave(actor, id, body, false, ct);
    }
}

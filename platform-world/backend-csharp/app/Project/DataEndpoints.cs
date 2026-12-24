// 正式路径与兼容路径共享校验、权限和持久化。
using System.Numerics;
using System.Text.Json;
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
namespace AIIS.Backend.app.Project;

public sealed class ListProjects : FoundationEndpoint
{
    internal static BigInteger[] Paging(Func<string, string?> query) =>
        ReadPaging(query, ("skip", 0, 0), ("limit", 100, 0));

    protected override string? Permission => "project";
    public override void Configure()
    {
        Get("/api/v1/project/list");
        Options(o => o.WithName("list_projects_api_api_v1_project_list_get").WithTags("Project"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var values = Paging(Param);
        return Resolve<ProjectData>().Read(null, values[0], values[1], null, ct);
    }
}

public sealed class ReadProject : FoundationEndpoint
{
    protected override string? Permission => "project";
    public override void Configure()
    {
        Get("/api/v1/project/{project_id}");
        Options(o => o.WithName("get_project_detail_api_api_v1_project__project_id__get").WithTags("Project"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<ProjectData>().Read(Id("project_id"), 0, 0, null, ct);
}

public sealed class CreateProject : FoundationEndpoint
{
    protected override string? Permission => "project";
    public override void Configure()
    {
        Post("/api/v1/project/create");
        Options(o => o.WithName("create_project_api_api_v1_project_create_post").WithTags("Project"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<ProjectData>().Read(null, 0, 0, Values(Input()), ct);

    internal static Dictionary<string, object?> Values(JsonElement input) =>
        new FoundationInput(input).Field("name", true).Field("description", nullable: true).Field("status").Field("start_date", nullable: true).Field("end_date", nullable: true).Field("owner", nullable: true).Read();
}

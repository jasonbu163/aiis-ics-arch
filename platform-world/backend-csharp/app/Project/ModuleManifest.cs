// 项目模块注册清单。
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Modules;
using Microsoft.OpenApi;
namespace AIIS.Backend.app.Project;

public static class ModuleManifest
{
    internal const string Stats = "/api/v1/project/stats/overview";
    public static ModuleDefinition Define() => new("project", true, ["user"], ["GET /api/v1/project/list",
         "GET /api/v1/project/{project_id}",
         "POST /api/v1/project/create",
         "GET " + Stats],
        [typeof(ListProjects),
         typeof(ReadProject),
         typeof(CreateProject),
         typeof(ProjectStats)], typeof(ProjectService), typeof(Overview));
    public static void AddServices(IServiceCollection services) => services.AddScoped<ProjectData>().AddScoped<ProjectService>();
    public static void Describe(OpenApiDocument document) => FoundationContract.Apply(document, "Project");
}

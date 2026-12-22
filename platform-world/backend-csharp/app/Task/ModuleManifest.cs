// 仅共享认证宿主显式启用，Integration 只开放配置读取。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.app.TaskFields;

public static class ModuleManifest
{
    internal const string Path = "/api/v1/task-field-configs";
    internal const string Integration = "/api/v1/integration/task-field-configs";
    internal const string Tag = "Task - Fields";
    public static ModuleDefinition Define() => new("task", true, ["user"],
        ["GET " + Path, "PUT " + Path, "POST " + Path + "/delete", "POST " + Path + "/batch-delete",
            "POST " + Path + "/local/batch-delete", "GET " + Integration],
        [typeof(GetFields), typeof(PutFields), typeof(DropField), typeof(DropSharedFields), typeof(DropLocalFields),
            typeof(IntegrationFields)], typeof(FieldService), typeof(FieldDefinition));

    public static void AddServices(IServiceCollection services) => services.AddScoped<FieldService>();
}

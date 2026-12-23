// 维保正式路径和兼容入口共享同一处理器，隐藏路径不参与文档。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.app.Maintenance;

internal sealed record Operation(Type Endpoint, string Method, string Path, string Tag, string Name, string? Alias)
{
    internal bool Public => Path.Contains("/integration/");
    internal string Group => Path.Split("/maintenance/")[1].Split('/')[0];
    internal bool Config => Group.EndsWith("-configs", StringComparison.Ordinal);
    internal bool Direct => !Public && Group == "logs" && (Method is "POST" or "PUT" || Method == "GET" && Path.Contains("{id}"));
}

public static partial class ModuleManifest
{
    public static ModuleDefinition Define() => new("maintenance", true, ["user"],
        Operations.SelectMany(o => (o.Alias == null ? new[] { o.Path } : new[] { o.Path, o.Alias }).Select(path => o.Method + " " + path)).ToArray(),
        Operations.Select(o => o.Endpoint).ToArray(), typeof(RecordService), typeof(RecordKind));
    public static void AddServices(IServiceCollection services) => services.AddScoped<RecordService>();
}

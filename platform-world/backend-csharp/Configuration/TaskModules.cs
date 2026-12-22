// 仅在启动时选择正式模块。配置文件热更新不能更换路由、存储或授权模式。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.Configuration;

internal sealed record TaskModules(bool Fields, bool Plans)
{
    internal static TaskModules Read(IConfigurationRoot config, bool shared)
    {
        bool Flag(string key)
        {
            var source = ConfigurationSources.Read(config, key);
            if (config.GetSection(key).GetChildren().Any() || !bool.TryParse(source.Value ?? "false", out var enabled))
                throw new ConfigurationFailure("module_enabled_invalid", key, source.Source);
            return enabled;
        }
        var modules = new TaskModules(Flag("Modules:Task:Enabled"), Flag("Modules:PlanWorkflow:Enabled"));
        if ((modules.Plans && !modules.Fields) || (modules.Fields && (!shared ||
                !string.IsNullOrEmpty(config["Database:ConnectionString"]))))
            throw new ConfigurationFailure("task_dependency_invalid", "Modules:Task:Enabled", "Configuration");
        return modules;
    }

    internal IReadOnlyList<ModuleDefinition> Register(IServiceCollection services)
    {
        var modules = new List<ModuleDefinition> { app.User.ModuleManifest.Define() };
        if (Fields)
        {
            modules.Add(app.TaskFields.ModuleManifest.Define());
            app.TaskFields.ModuleManifest.AddServices(services);
        }
        if (Plans)
        {
            modules.Add(app.Plan.Workflow.ModuleManifest.Define());
            app.Plan.Workflow.ModuleManifest.AddServices(services);
        }
        return ModuleRegistry.Validate(modules);
    }
}

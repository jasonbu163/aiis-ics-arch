// 仅在启动时选择正式模块。配置文件热更新不能更换路由、存储或授权模式。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.Configuration;

internal sealed record TaskModules(bool Fields, bool Plans, bool Performance,
    bool Service, bool UserManagement, bool Project, bool SystemDictionary, bool Scheduling, bool Quality, bool Maintenance, bool ControlAgent, bool SchemaMaintenance, bool Observation, bool Energy, bool Acquisition)
{
    internal bool Full => Performance || Service || UserManagement || Project || SystemDictionary || Scheduling || Quality || Maintenance || ControlAgent || SchemaMaintenance || Observation || Energy || Acquisition;

    internal static TaskModules Read(IConfigurationRoot config, bool shared, bool runtime = false)
    {
        bool Flag(string key)
        {
            var source = ConfigurationSources.Read(config, key);
            if (config.GetSection(key).GetChildren().Any() || !bool.TryParse(source.Value ?? "false", out var enabled))
                throw new ConfigurationFailure("module_enabled_invalid", key, source.Source);
            return enabled;
        }
        var modules = new TaskModules(Flag("Modules:Task:Enabled"), Flag("Modules:PlanWorkflow:Enabled"),
            Flag("Modules:Performance:Enabled"),
            Flag("Modules:Service:Enabled"),
            Flag("Modules:UserManagement:Enabled"),
            Flag("Modules:Project:Enabled"),
            Flag("Modules:SystemDictionary:Enabled"),
            Flag("Modules:Scheduling:Enabled"),
            Flag("Modules:Quality:Enabled"), Flag("Modules:Maintenance:Enabled"),
            Flag("Modules:ControlAgent:Enabled"),
            Flag("Modules:SchemaMaintenance:Enabled"),
            Flag("Modules:Observation:Enabled"),
            Flag("Modules:Energy:Enabled"),
            Flag("Modules:Acquisition:Enabled"));
        if (config["SharedDev:Isolation"] == "LocalBusinessDevelopment" &&
            (!modules.Service || modules.ControlAgent || modules.SchemaMaintenance))
            throw new ConfigurationFailure("local_modules_invalid", "Modules", "Configuration");
        if (config["SharedDev:Isolation"] == "LocalBusinessDevelopment")
            modules = modules with { Observation = true, Energy = true };
        if (modules.Energy && !modules.Observation)
            throw new ConfigurationFailure("energy_dependency_invalid", "Modules:Observation:Enabled", "Configuration");
        if (modules.Full && (!shared || !runtime && config["SharedDev:Isolation"] is not ("FullApiDevelopment" or "FullApiVerification" or "LocalBusinessDevelopment")))
            throw new ConfigurationFailure("full_api_isolation_required", "SharedDev:Isolation", "Configuration");
        if (modules.Acquisition) _ = Flag("Modules:Acquisition:Adopted");
        if (modules.Scheduling) _ = Flag("Modules:Scheduling:Adopted");
        if (modules.Performance && (!modules.Plans ||
                !runtime && config["SharedDev:Isolation"] is not ("FullApiDevelopment" or "FullApiVerification" or "LocalBusinessDevelopment")))
            throw new ConfigurationFailure("performance_dependency_invalid", "Modules:Performance:Enabled", "Configuration");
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
        if (Performance)
        {
            modules.Add(app.Performance.ModuleManifest.Define());
            app.Performance.ModuleManifest.AddServices(services);
        }
        if (Service)
        {
            modules.Add(app.Service.ModuleManifest.Define());
        }
        if (UserManagement)
        {
            modules.Add(app.User.Management.ModuleManifest.Define());
            app.User.Management.ModuleManifest.AddServices(services);
        }
        if (Project)
        {
            modules.Add(app.Project.ModuleManifest.Define());
            app.Project.ModuleManifest.AddServices(services);
        }
        if (SystemDictionary)
        {
            modules.Add(app.SystemDictionary.ModuleManifest.Define());
            app.SystemDictionary.ModuleManifest.AddServices(services);
        }
        if (Scheduling)
        {
            modules.Add(app.Scheduling.ModuleManifest.Define());
            app.Scheduling.ModuleManifest.AddServices(services);
        }
        if (Quality)
        {
            modules.Add(app.Quality.ModuleManifest.Define());
            app.Quality.ModuleManifest.AddServices(services);
        }
        if (Maintenance)
        {
            modules.Add(app.Maintenance.ModuleManifest.Define());
            app.Maintenance.ModuleManifest.AddServices(services);
        }
        if (ControlAgent)
        {
            modules.Add(app.ControlAgent.ModuleManifest.Define());
            app.ControlAgent.ModuleManifest.AddServices(services);
        }
        if (SchemaMaintenance)
        {
            modules.Add(app.SchemaMaintenance.ModuleManifest.Define());
            app.SchemaMaintenance.ModuleManifest.AddServices(services);
        }
        if (Observation)
        {
            modules.Add(app.Observation.ModuleManifest.Define());
            app.Observation.ModuleManifest.AddServices(services);
        }
        if (Energy)
        {
            modules.Add(app.Energy.ModuleManifest.Define());
            app.Energy.ModuleManifest.AddServices(services);
        }
        if (Acquisition)
        {
            modules.Add(app.Acquisition.ModuleManifest.Define());
            app.Acquisition.ModuleManifest.AddServices(services);
        }
        return ModuleRegistry.Validate(modules);
    }
}

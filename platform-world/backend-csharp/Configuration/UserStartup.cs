// User 启动只解析配置，不打开数据库，不读取 Plan 选项。
namespace AIIS.Backend.Configuration;

internal static class UserStartup
{
    internal static bool Enabled(IConfigurationRoot config)
    {
        const string key = "Modules:User:Enabled";
        var value = ConfigurationSources.Read(config, key);
        return bool.TryParse(value.Value ?? "false", out var enabled) ? enabled :
            throw new ConfigurationFailure("user_enabled_invalid", key, value.Source);
    }

    internal static void RejectAnonymousPlan(IConfigurationRoot config)
    {
        const string key = "Modules:Plan:Enabled";
        if (config.GetSection(key).GetChildren().Any() || !bool.TryParse(ConfigurationSources.Native(config, key) ?? "false", out var plan) || plan)
            throw new ConfigurationFailure("disable_plan_for_user", key, ConfigurationSources.Read(config, key).Source);
    }

    internal static string Register(WebApplicationBuilder builder, bool shared, TaskModules modules)
    {
        RejectAnonymousPlan(builder.Configuration);
        if (!builder.Environment.IsDevelopment())
            throw new ConfigurationFailure("development_required", "Environment", "Host");
        if (!shared)
            throw new ConfigurationFailure("shared_mode_required", "Modules:User:Store", "Configuration");
        return SharedDevStartup.Register(builder, modules);
    }
}

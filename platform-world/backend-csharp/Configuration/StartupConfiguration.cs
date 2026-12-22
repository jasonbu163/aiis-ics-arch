// 原生选项绑定和日志创建前校验，诊断不携带配置值或异常正文。
using Microsoft.Extensions.Options;
using AIIS.Backend.Infrastructure.Logging;
namespace AIIS.Backend.Configuration;

internal static class StartupConfiguration
{
    public static string Apply(WebApplicationBuilder builder, out TaskModules modules)
    {
        BackendLogging.ValidateDirectory(ConfigurationSources.Native(builder.Configuration, "LoggingOptions:Directory") ?? "logs");

        ConfigurationSources.ValidateHost(builder.Configuration, builder.Environment);
        var shared = SharedDevStartup.Selected(builder.Configuration);
        if (!UserStartup.Enabled(builder.Configuration))
            throw new ConfigurationFailure("user_required", "Modules:User:Enabled", "Configuration");
        modules = TaskModules.Read(builder.Configuration, shared);
        return UserStartup.Register(builder, shared, modules.Fields);
    }

    internal static void ValidateNative(IConfigurationRoot config)
    {
        const string plan = "Modules:Plan:Enabled";
        if (ConfigurationSources.Native(config, plan) is string enabled && !bool.TryParse(enabled, out _))
            throw new ConfigurationFailure("plan_enabled_invalid", plan, "Configuration");
        foreach (string key in new[] { "Database:CommandTimeoutSeconds", "Database:ConnectionTimeoutSeconds" })
            if (ConfigurationSources.Native(config, key) is string timeout && (!int.TryParse(timeout, out int seconds) || seconds != 5))
                throw new ConfigurationFailure("database_configuration_invalid", key, "Configuration");
    }

    public static string? InvalidKey(WebApplication app)
    {
        try
        {
            _ = app.Services.GetRequiredService<IOptions<DatabaseOptions>>().Value;
            return null;
        }
        catch (OptionsValidationException ex) when (ex.OptionsType == typeof(DatabaseOptions) &&
            ex.Failures.SequenceEqual(["database_configuration_invalid"]))
        {
            return "Database:ConnectionString";
        }
    }
}

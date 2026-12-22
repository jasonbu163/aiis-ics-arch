// 原生选项绑定和日志创建前校验，诊断不携带配置值或异常正文。
using Microsoft.Extensions.Options;
using AIIS.Backend.Infrastructure.Logging;
namespace AIIS.Backend.Configuration;

internal static class StartupConfiguration
{
    public static string Apply(WebApplicationBuilder builder)
    {
        BackendLogging.ValidateDirectory(ConfigurationSources.Native(builder.Configuration, "LoggingOptions:Directory") ?? "logs");
        ValidateNative(builder.Configuration);
        ConfigurationSources.ValidateHost(builder.Configuration, builder.Environment);
        return ConfigurationSources.Read(builder.Configuration, "Database:ConnectionString").Source;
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

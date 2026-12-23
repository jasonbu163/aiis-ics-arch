// 原生选项绑定和日志创建前校验，诊断不携带配置值或异常正文。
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
        return UserStartup.Register(builder, shared, modules);
    }
}

// 仅识别现有数据库 Options 的已知失败，诊断不携带配置值或异常正文。
using Microsoft.Extensions.Options;
namespace AIIS.Backend.Configuration;

internal static class StartupConfiguration
{
    public static string? InvalidKey(WebApplication app)
    {
        foreach (string key in new[] { "Database:CommandTimeoutSeconds", "Database:ConnectionTimeoutSeconds" })
        {
            try
            {
                if (app.Configuration.GetValue(key, 5) != 5) return key;
            }
            catch (InvalidOperationException ex) when (ex.InnerException is ArgumentException or FormatException or OverflowException)
            {
                return key;
            }
        }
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

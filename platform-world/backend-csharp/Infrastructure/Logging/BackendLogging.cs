// 开发终端文本，其余 stdout 与文件均为 JSON Lines + 10MiB/5 文件滚动；不输出异常正文或 SQL 参数。
using AIIS.Backend.Configuration;
using Serilog;
using Serilog.Events;
using Serilog.Formatting.Compact;
namespace AIIS.Backend.Infrastructure.Logging;

public static class BackendLogging
{
    internal static void InvalidBootstrap()
    {
        using var logger = new LoggerConfiguration().WriteTo.Console(new CompactJsonFormatter()).CreateLogger();
        logger.Error("{event} {errorKey} {configurationKey} {environment} {source}",
            "configuration_invalid", "native_configuration_invalid", "Configuration", "Unknown", "Bootstrap");
    }

    internal static void ValidateDirectory(string directory)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(directory)) throw new ArgumentException();
            Directory.CreateDirectory(directory);
            // 文件接收器可能吞掉打开失败。独占探测写权限，关闭即删，不触碰已有日志。
            using var probe = new FileStream(Path.Combine(directory, Path.GetRandomFileName()),
                FileMode.CreateNew, FileAccess.Write, FileShare.None, 1, FileOptions.DeleteOnClose);
        }
        catch (Exception error) when (error is ArgumentException or IOException or UnauthorizedAccessException or NotSupportedException)
        {
            throw new ConfigurationFailure("log_directory_invalid", "LoggingOptions:Directory", "Configuration");
        }
    }

    internal static void Invalid(WebApplicationBuilder builder, ConfigurationFailure error)
    {
        var development = builder.Environment.IsDevelopment();
        var settings = error.Code == "log_directory_invalid"
            ? ConsoleLogger(new LoggerConfiguration(), development)
            : Configure(new LoggerConfiguration(), builder.Configuration["LoggingOptions:Directory"] ?? "logs", development);
        using var logger = settings.CreateLogger();
        var environment = development ? "Development" : builder.Environment.IsProduction() ? "Production" :
            builder.Environment.IsStaging() ? "Staging" : "Other";
        logger.Error("{event} {errorKey} {configurationKey} {environment} {source}",
            "configuration_invalid", error.Code, error.Key, environment, error.SourceName);
    }

    internal static void Started(WebApplication app, string source)
    {
        foreach (var address in app.Urls)
        {
            if (app.Environment.IsDevelopment())
                app.Logger.LogInformation("{event} DatabaseSource={DatabaseSource} API={API} Swagger={Swagger}",
                    "backend_started", source, address + "/api/v1", address + "/docs");
            else
                app.Logger.LogInformation("{event} DatabaseSource={DatabaseSource} API={API}",
                    "backend_started", source, address + "/api/v1");
        }
    }

    public const long FileLimit = 10 * 1024 * 1024;
    public const int RetainedFiles = 5;
    private static LoggerConfiguration ConsoleLogger(LoggerConfiguration logger, bool development)
    {
        logger.MinimumLevel.Information()
        .MinimumLevel.Override("Microsoft", LogEventLevel.Fatal).MinimumLevel.Override("System", LogEventLevel.Fatal)
        .Enrich.FromLogContext();
        if (development)
            logger.WriteTo.Console(outputTemplate: "[{Level:u3}] {Message:lj}{NewLine}");
        else
            logger.WriteTo.Console(new CompactJsonFormatter());
        return logger;
    }

    public static LoggerConfiguration Configure(LoggerConfiguration logger, string directory, bool development = false)
    {
        return ConsoleLogger(logger, development).WriteTo.File(new CompactJsonFormatter(), Path.Combine(directory, "backend-.jsonl"), rollingInterval: RollingInterval.Day, fileSizeLimitBytes: FileLimit, rollOnFileSizeLimit: true, retainedFileCountLimit: RetainedFiles, shared: true);
    }
}

// 开发终端文本，其余 stdout 与文件均为 JSON Lines + 10MiB/5 文件滚动；不输出异常正文或 SQL 参数。
using Serilog;
using Serilog.Events;
using Serilog.Formatting.Compact;
namespace AIIS.Backend.Infrastructure.Logging;

public static class BackendLogging
{
    public const long FileLimit = 10 * 1024 * 1024;
    public const int RetainedFiles = 5;
    public static LoggerConfiguration Configure(LoggerConfiguration logger, string directory, bool development = false)
    {
        logger.MinimumLevel.Information()
        .MinimumLevel.Override("Microsoft", LogEventLevel.Fatal).MinimumLevel.Override("System", LogEventLevel.Fatal)
        .Enrich.FromLogContext();
        if (development)
            logger.WriteTo.Console(outputTemplate: "[{Level:u3}] {Message:lj}{NewLine}");
        else
            logger.WriteTo.Console(new CompactJsonFormatter());
        return logger.WriteTo.File(new CompactJsonFormatter(), Path.Combine(directory, "backend-.jsonl"), rollingInterval: RollingInterval.Day, fileSizeLimitBytes: FileLimit, rollOnFileSizeLimit: true, retainedFileCountLimit: RetainedFiles, shared: true);
    }
}

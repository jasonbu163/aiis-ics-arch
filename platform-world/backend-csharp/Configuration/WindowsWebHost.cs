// Windows 自包含包只公开 wwwroot 的前端资源，业务及探针继续走原管线。
using Microsoft.Extensions.FileProviders;

namespace AIIS.Backend.Configuration;

internal static class WindowsWebHost
{
    // 自包含运行时随包交付，即使漏拷 wwwroot 或未设配置变量也不进入开发入口。
    internal static bool Packaged => OperatingSystem.IsWindows() &&
        (File.Exists(Path.Combine(AppContext.BaseDirectory, "coreclr.dll")) ||
         Directory.Exists(Path.Combine(AppContext.BaseDirectory, "wwwroot")));

    internal static void Use(WebApplication app, string root)
    {
        var web = Path.Combine(root, "wwwroot");
        if (!File.Exists(Path.Combine(web, "index.html"))) throw new InvalidOperationException();
        // 目录包只允许一层 assets。启动前拒绝可把读取引向包外的联接和符号链接。
        foreach (var directory in new[] { web, Path.Combine(web, "assets") })
        {
            if (File.GetAttributes(directory).HasFlag(FileAttributes.ReparsePoint) ||
                Directory.EnumerateFileSystemEntries(directory).Any(entry =>
                    File.GetAttributes(entry).HasFlag(FileAttributes.ReparsePoint)))
                throw new UnauthorizedAccessException();
        }
        var files = new PhysicalFileProvider(web);
        app.Lifetime.ApplicationStopped.Register(files.Dispose);
        PathString[] reserved = ["/api", "/health", "/ready", "/docs", "/openapi", "/openapi.json", "/swagger"];
        app.MapWhen(c => !reserved.Any(p => c.Request.Path.StartsWithSegments(p)), site =>
        {
            site.Use(async (context, next) =>
            {
                var request = context.Request;
                var path = request.Path.Value!;
                if (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method))
                {
                    var asset = request.Path.StartsWithSegments("/assets");
                    if (!asset && !path.Contains('.') && !path.Contains('\\') && !path.Contains('%') &&
                        request.GetTypedHeaders().Accept?.Any(a => a.MediaType.Equals("text/html") && a.Quality != 0) == true)
                        request.Path = "/index.html";
                    if (request.Path == "/index.html" || path is "/icons.svg" or "/favicon.svg" ||
                        asset && path.LastIndexOf('/') == "/assets".Length && !path.Contains('\\') &&
                        Path.GetExtension(path) is ".js" or ".css" or ".svg")
                    {
                        await next(context);
                        return;
                    }
                }
                context.Response.StatusCode = 404;
            });
            site.UseStaticFiles(new StaticFileOptions { FileProvider = files });
        });
    }
}

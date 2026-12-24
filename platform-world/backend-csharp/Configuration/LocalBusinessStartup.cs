// 本机源码入口在创建默认宿主前分流，避免读取普通 HOME 下的 User Secrets。
using System.Text.Json.Nodes;
using Microsoft.Extensions.Configuration.Json;
namespace AIIS.Backend.Configuration;

internal static class LocalBusinessStartup
{
    internal const string Selector = ".local-business.json";

    internal static bool Selected() =>
        Directory.EnumerateFileSystemEntries(Directory.GetCurrentDirectory(), Selector).Any();

    internal static bool Daily(string[] args, bool redirected)
    {
        if (redirected) throw new ArgumentException();
        if (args.SequenceEqual(["--local-mode=daily"])) return true;
        if (args.Any(arg => !arg.StartsWith("--", StringComparison.Ordinal) || !arg.Contains('=') ||
            arg.StartsWith("--local-", StringComparison.OrdinalIgnoreCase))) throw new ArgumentException();
        return false;
    }

    internal static WebApplicationBuilder Create(string[] args)
    {
        var root = Directory.GetCurrentDirectory();
        var environment = Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT") ??
            Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");
        if (environment != "Development" || !root.EndsWith("/platform-world/backend-csharp", StringComparison.Ordinal) ||
            !File.Exists("AIIS.Backend.Api.csproj") || !File.Exists("Program.cs") ||
            !AppContext.BaseDirectory.StartsWith(root + "/bin/", StringComparison.Ordinal) ||
            AppContext.BaseDirectory.Contains("/publish/")) throw new ArgumentException();
        var daily = Daily(args, Console.IsInputRedirected);
        var builder = WebApplication.CreateEmptyBuilder(new WebApplicationOptions
        {
            ContentRootPath = root, EnvironmentName = environment
        });
        builder.WebHost.UseKestrelCore();
        builder.Services.AddRouting();
        var config = builder.Configuration;
        config.AddEnvironmentVariables("ASPNETCORE_").AddEnvironmentVariables("DOTNET_")
            .AddJsonFile("appsettings.json", false, false)
            .AddJsonFile("appsettings.Development.json", true, false);
        var home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
            ".local/share/aiis/ARCH-BE-025-r5");
        var path = Path.Combine(home, ".microsoft/usersecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json");
        var bytes = LocalPrivateFile.Read(path, privateRoot: home);
        using var stream = new MemoryStream(bytes);
        config.AddJsonStream(stream).AddEnvironmentVariables().AddCommandLine(args);
        if (config["environment"] != environment ||
            config["contentRoot"] is string contentRoot && contentRoot != root) throw new ArgumentException();
        var payload = LocalBusinessInput.Load(Path.Combine(root, Selector));
        Validate(config, payload);
        payload["daily"] = daily;
        LocalQuerySettings.Load(config, payload);
        return builder;
    }

    internal static void Validate(IConfigurationRoot config, JsonObject payload)
    {
        var expected = payload["base"]!.AsObject();
        var secrets = config.Providers.OfType<JsonStreamConfigurationProvider>().Single();
        foreach (var pair in config.AsEnumerable())
        {
            var prefix = pair.Key.Split(':')[0];
            if (!new[] { "Auth", "Modules", "SharedDev", "Database", "UserDatabase", "local-mode", "local-check" }
                    .Contains(prefix, StringComparer.OrdinalIgnoreCase)) continue;
            foreach (var source in config.Providers.Where(p => p.TryGet(pair.Key, out _)))
            {
                if (source == secrets && (expected.ContainsKey(pair.Key) ||
                    pair.Key.StartsWith("SharedDev:", StringComparison.Ordinal))) continue;
                if (source is JsonConfigurationProvider { Source.Path: "appsettings.json" } &&
                    source.TryGet(pair.Key, out var value) && (pair.Key, value) is
                    ("Modules:Task:Enabled" or "Modules:PlanWorkflow:Enabled" or "Modules:User:Enabled", "False") or
                    ("Auth:PermissionMode", "actions") or ("Auth:SupervisorPermissionsJson", "[\"user.read\"]") or
                    ("Auth:OperatorPermissionsJson", "[]")) continue;
                if (source is Microsoft.Extensions.Configuration.CommandLine.CommandLineConfigurationProvider &&
                    pair.Key == "local-mode") continue;
                throw new ArgumentException();
            }
        }
        if (config["SharedDev:Isolation"] != "LocalBusinessDevelopment" ||
            config["Auth:PermissionMode"] != "actions" || payload.ContainsKey("daily") ||
            expected.Any(p => !secrets.TryGet(p.Key, out var value) || value != p.Value!.GetValue<string>()))
            throw new ArgumentException();
    }
}

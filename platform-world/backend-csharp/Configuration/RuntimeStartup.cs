// 部署模式只接收包外文件。连接和密钥不注册进通用 IConfiguration。
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Logging;
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.Configuration;

internal static class RuntimeStartup
{
    internal static WebApplicationBuilder Create(string[] args, string path, bool container)
    {
        if (!container && args.Length != 0 || LocalBusinessStartup.Selected()) throw new ArgumentException();
        ContainerStartup.Validate(container, path);
        var keys = Environment.GetEnvironmentVariables().Keys.Cast<string>()
            .Where(key => key != "ASPNETCORE_HTTP_PORTS" || Environment.GetEnvironmentVariable(key) != "");
        var name = ContainerStartup.EnvironmentName(container, Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT"),
            Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"), keys);
        var builder = WebApplication.CreateEmptyBuilder(new WebApplicationOptions
        {
            ContentRootPath = AppContext.BaseDirectory, EnvironmentName = name
        });
        builder.WebHost.UseKestrelCore();
        builder.Services.AddRouting();
        builder.Configuration["Urls"] = container ? "http://0.0.0.0:18108" : "http://127.0.0.1:18108";
        builder.Configuration["LoggingOptions:Directory"] = Path.Combine(AppContext.BaseDirectory, "logs");
        BackendLogging.ValidateDirectory(builder.Configuration["LoggingOptions:Directory"]!);
        return builder;
    }

    private static JsonObject Read(string path)
    {
        ContainerStartup.CheckFile(path);
        return JsonNode.Parse(File.ReadAllBytes(path), documentOptions:
            new JsonDocumentOptions { AllowDuplicateProperties = false })!.AsObject();
    }

    internal static TaskModules Register(WebApplicationBuilder builder, string path)
    {
        var directory = Path.GetDirectoryName(path)!;
        var ca = Path.Combine(directory, "ca.pem");
        ContainerStartup.CheckFile(ca);
        var doc = Read(path);
        var config = builder.Configuration;
        var target = Parse(doc, config, ca, out var modules, out var signing);
        var profiles = doc["Profiles"]!.AsObject();
        if (profiles.Count > 0)
        {
            if (!modules.Observation || profiles.Count != 1 || profiles["Observation"]!.GetValue<string>() != "observation.json")
                throw new ArgumentException();
            var catalog = LocalObservationCatalog.Project(Read(Path.Combine(directory, "observation.json")), false);
            LocalQuerySettings.SetRuntimeProfile(catalog, doc["Runtime"]!["Database"]!.GetValue<string>(),
                doc["Runtime"]!["ServerUuid"]!.GetValue<string>());
        }
        builder.Services.AddSingleton(new UserPermissions("actions", config["Auth:SupervisorPermissionsJson"],
            config["Auth:OperatorPermissionsJson"], _ => { }, modules));
        SharedDevStartup.AddServices(builder.Services, target, signing);
        return modules;
    }

    private static void Keys(JsonObject obj, string required, string optional = "")
    {
        var names = required.Split(' ');
        if (names.Any(k => obj[k] == null) ||
            obj.Any(p => p.Value == null || !names.Contains(p.Key) && !optional.Split(' ', StringSplitOptions.RemoveEmptyEntries).Contains(p.Key)))
            throw new ArgumentException();
    }

    internal static SharedDatabase Parse(JsonObject doc, ConfigurationManager config, string ca,
        out TaskModules modules, out byte[] signing)
    {
        Keys(doc, "Runtime Modules Auth BusinessTimeZone Profiles");
        if (doc["BusinessTimeZone"]!.GetValue<string>() != Common.Time.BusinessTime.Zone)
            throw new ArgumentException();
        config["BusinessTimeZone"] = Common.Time.BusinessTime.Zone;
        config["SharedDev:Isolation"] = "Runtime";
        var input = doc["Modules"]!.AsObject();
        Keys(input, "User Task PlanWorkflow Performance Service UserManagement Project SystemDictionary Scheduling Quality Maintenance Acquisition Observation Energy");
        foreach (var (name, value) in input)
        {
            var flags = value!.AsObject();
            Keys(flags, name is "Scheduling" or "Acquisition" ? "Enabled Adopted" : "Enabled");
            foreach (var (key, flag) in flags)
                config[$"Modules:{name}:{key}"] = flag!.GetValue<bool>().ToString();
        }
        modules = TaskModules.Read(config, true, runtime: true);
        if (!UserStartup.Enabled(config) || !modules.Service) throw new ArgumentException();
        var auth = doc["Auth"]!.AsObject();
        Keys(auth, "PermissionMode SupervisorPermissionsJson OperatorPermissionsJson");
        if (auth["PermissionMode"]!.GetValue<string>() != "actions") throw new ArgumentException();
        foreach (var item in auth) config["Auth:" + item.Key] = item.Value!.GetValue<string>();
        var runtime = doc["Runtime"]!.AsObject();
        Keys(runtime, "ConnectionString Database Account ServerUuid SigningKeyBase64 BindingKeyBase64", "AccessMode");
        string Get(string key) => runtime[key]!.GetValue<string>();
        signing = Convert.FromBase64String(Get("SigningKeyBase64"));
        var binding = Convert.FromBase64String(Get("BindingKeyBase64"));
        if (signing.Length < 32 || binding.Length < 32 || CryptographicOperations.FixedTimeEquals(signing, binding))
            throw new ArgumentException();
        var daily = (runtime["AccessMode"]?.GetValue<string>() ?? "ReadOnly") switch
        {
            "ReadOnly" => false, "Daily" => true, _ => throw new ArgumentException()
        };
        return new SharedDatabase(Get("ConnectionString"), Get("Database"), Get("Account"),
            Guid.ParseExact(Get("ServerUuid"), "D"), "Runtime", daily, binding, ca);
    }

    internal static async Task<bool> Ready(SharedDatabase target, TaskModules modules, ILogger logger, CancellationToken ct)
    {
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(ct);
        limit.CancelAfter(TimeSpan.FromSeconds(7));
        var stage = "connection";
        try
        {
            await using var connection = new MySql.Data.MySqlClient.MySqlConnection(target.Connection);
            await connection.OpenAsync(limit.Token);
            stage = "target_grants_auth_schema";
            await target.Verify(connection, limit.Token, preflight: true);
            stage = "module_schema";
            await SharedSchema.VerifyModules(connection, modules, limit.Token);
            stage = "administrator_required";
            using var command = connection.CreateCommand();
            command.CommandText = "SELECT EXISTS(SELECT 1 FROM users WHERE role='admin' AND is_active=1)";
            if (Convert.ToInt32(await command.ExecuteScalarAsync(limit.Token)) != 1) throw new InvalidOperationException();
            return true;
        }
        catch (Exception)
        {
            logger.LogWarning("{event} {stage}", "runtime_unavailable", stage);
            return false;
        }
    }
}

// 共享模式只接受开发 User Secrets 中的专属目标和密钥，拒绝跨来源拼接。
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration.Json;
using Microsoft.IdentityModel.Tokens;
using System.Security.Cryptography;
namespace AIIS.Backend.Configuration;

internal static class SharedDevStartup
{
    internal static bool Selected(IConfigurationRoot config)
    {
        const string store = "Modules:User:Store";
        if (config.GetSection(store).GetChildren().Any())
            throw new ConfigurationFailure("shared_mode_invalid", store, "Configuration");
        var values = config.Providers.Count(p => p.TryGet(store, out _));
        if (values == 0 && !config.GetSection("SharedDev").Exists()) return false;
        if (values != 1 || config[store] != "SharedDev" || !UserStartup.Enabled(config))
            throw new ConfigurationFailure("shared_mode_invalid", store, "Configuration");
        return true;
    }

    internal static string Register(WebApplicationBuilder builder, TaskModules modules)
    {
        IConfigurationRoot config = builder.Configuration;
        try
        {
            string[] keys = ["ConnectionString", "Database", "Account", "ServerUuid", "SigningKeyBase64",
                "BindingKeyBase64", "AllowLogoutInsert", "Isolation"];
            var section = config.GetSection("SharedDev");
            if (section.Value != null || section.GetChildren().Any(c =>
                    !keys.Contains(c.Key, StringComparer.OrdinalIgnoreCase) || c.GetChildren().Any()))
                throw new ArgumentException();
            var secrets = config.Providers.OfType<JsonConfigurationProvider>().Single(p => p.Source.Path == "secrets.json");
            string Read(string name, string? fallback = null)
            {
                var path = "SharedDev:" + name;
                if (config.Providers.Any(p => p != secrets && p.TryGet(path, out _))) throw new ArgumentException();
                return secrets.TryGet(path, out var value) ? value ?? throw new ArgumentException() :
                    fallback ?? throw new ArgumentException();
            }
            var signing = Convert.FromBase64String(Read("SigningKeyBase64"));
            var binding = Convert.FromBase64String(Read("BindingKeyBase64"));
            if (signing.Length < 32 || binding.Length < 32 || CryptographicOperations.FixedTimeEquals(signing, binding) ||
                !string.IsNullOrEmpty(config["Auth:SigningKeyBase64"]) ||
                !string.IsNullOrEmpty(config["UserDatabase:ConnectionString"]) ||
                !string.IsNullOrEmpty(config["UserDatabase:InstanceId"])) throw new ArgumentException();
            var isolation = Read("Isolation", "None");
            var apiUrl = isolation switch
            {
                "FullApiDevelopment" => "http://127.0.0.1:18128",
                "FullApiVerification" => "http://127.0.0.1:18129",
                _ => null
            };
            if (apiUrl != null ? config["Urls"] != apiUrl :
                modules.Fields != (isolation is "TaskPlanDevelopment" or "TaskPlanVerification")) throw new ArgumentException();
            var target = new SharedDatabase(Read("ConnectionString"), Read("Database"), Read("Account"),
                Guid.ParseExact(Read("ServerUuid"), "D"), isolation, bool.Parse(Read("AllowLogoutInsert", "false")), binding);
            var mode = config["Auth:PermissionMode"];
            if (mode is not ("actions" or "legacy")) throw new ArgumentException();
            var services = builder.Services;
            services.AddSingleton(new UserPermissions(mode, config["Auth:SupervisorPermissionsJson"],
                config["Auth:OperatorPermissionsJson"], Console.Error.WriteLine, modules));
            services.AddSingleton(target);
            services.AddDbContext<SharedContext>(options => options.UseMySQL(target.Connection, mysql => mysql.CommandTimeout(5)));
            services.AddScoped<SharedAccounts>();
            services.AddScoped<IAccountStore>(sp => sp.GetRequiredService<SharedAccounts>());
            services.AddScoped<IRevocations>(sp => sp.GetRequiredService<SharedAccounts>());
            ModuleManifest.AddSessions(services, new SymmetricSecurityKey(signing), TimeProvider.System, shared: true);
            return "UserSecrets";
        }
        catch (Exception)
        {
            throw new ConfigurationFailure("shared_configuration_invalid", "SharedDev", "Configuration");
        }
    }
}

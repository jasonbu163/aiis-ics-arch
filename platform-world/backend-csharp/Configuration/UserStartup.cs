// User 启动只解析配置，不打开数据库，不读取 Plan 选项。
using AIIS.Backend.app.User;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
namespace AIIS.Backend.Configuration;

internal static class UserStartup
{
    internal static bool Enabled(IConfigurationRoot config)
    {
        const string key = "Modules:User:Enabled";
        var value = ConfigurationSources.Read(config, key);
        return bool.TryParse(value.Value ?? "false", out var enabled) ? enabled :
            throw new ConfigurationFailure("user_enabled_invalid", key, value.Source);
    }

    internal static string Register(WebApplicationBuilder builder, bool shared = false, bool fields = false)
    {
        var config = builder.Configuration;
        string key = "Modules:Plan:Enabled";
        try
        {
            if (config.GetSection(key).GetChildren().Any() || !bool.TryParse(ConfigurationSources.Native(config, key) ?? "false", out var plan) || plan)
                throw new ConfigurationFailure("disable_plan_for_user", key, ConfigurationSources.Read(config, key).Source);
            if (!builder.Environment.IsDevelopment())
                throw new ConfigurationFailure("development_required", "Environment", "Host");
            if (shared) return SharedDevStartup.Register(builder, fields);
            key = "UserDatabase:InstanceId";
            if (!Guid.TryParseExact(config[key], "D", out var instance) || instance == Guid.Empty) throw new ArgumentException();
            key = "UserDatabase:ConnectionString";
            var target = new AuthDatabase(config[key] ?? "", instance, "web");
            var source = ConfigurationSources.Read(config, key).Source;
            key = "Auth:SigningKeyBase64";
            var bytes = Convert.FromBase64String(config[key] ?? "");
            if (bytes.Length < 32) throw new ArgumentException();
            key = "Auth:PermissionMode";
            var mode = config[key];
            if (mode is not ("actions" or "legacy")) throw new ArgumentException();
            key = "Auth:SupervisorPermissionsJson";
            var supervisor = config[key];
            _ = new UserPermissions(mode, supervisor, "[]", _ => { });
            key = "Auth:OperatorPermissionsJson";
            var permissions = new UserPermissions(mode, supervisor, config[key], Console.Error.WriteLine);
            var services = builder.Services;
            services.AddSingleton(permissions);
            services.AddSingleton(target);
            services.AddDbContext<AuthContext>(options => options.UseMySQL(target.Connection, mysql => mysql.CommandTimeout(5)));
            services.AddScoped<PersistentAccounts>();
            services.AddScoped<IAccountStore>(sp => sp.GetRequiredService<PersistentAccounts>());
            services.AddScoped<IRevocations>(sp => sp.GetRequiredService<PersistentAccounts>());
            ModuleManifest.AddSessions(services, new SymmetricSecurityKey(bytes), TimeProvider.System);
            return source;
        }
        catch (Exception error) when (error is not ConfigurationFailure)
        {
            throw new ConfigurationFailure("user_configuration_invalid", key, ConfigurationSources.Read(config, key).Source);
        }
    }
}

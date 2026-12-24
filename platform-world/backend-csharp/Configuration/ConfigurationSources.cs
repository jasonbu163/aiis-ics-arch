// 按框架提供程序顺序识别有效来源，保留显式 null 与缺项的区别。
using Microsoft.Extensions.Configuration.EnvironmentVariables;
using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Configuration.CommandLine;
using Microsoft.Extensions.Configuration.Json;
using AIIS.Backend.Common.Time;
namespace AIIS.Backend.Configuration;

internal sealed class ConfigurationFailure(string code, string key, string sourceName) : Exception
{
    public string Code => code;
    public string Key => key;
    public string SourceName => sourceName;
}

internal static class ConfigurationSources
{
    internal static string? Native(IConfigurationRoot root, string key) => Read(root, key).Value;

    internal static (string? Value, string Source) Read(IConfigurationRoot root, string key)
    {
        foreach (var provider in root.Providers.Reverse())
        {
            if (!provider.TryGet(key, out var value)) continue;
            return (value ?? "", provider switch
            {
                CommandLineConfigurationProvider => "CommandLine",
                EnvironmentVariablesConfigurationProvider => "EnvironmentVariables",
                JsonStreamConfigurationProvider or JsonConfigurationProvider { Source.Path: "secrets.json" } => "UserSecrets",
                JsonConfigurationProvider => "AppSettings",
                _ => "Configuration"
            });
        }
        return (null, "Configuration");
    }

    internal static void ValidateHost(IConfigurationRoot config, IHostEnvironment host)
    {
        foreach (var key in new[] { "DOTNET_ENVIRONMENT", "ASPNETCORE_ENVIRONMENT" })
            if (Environment.GetEnvironmentVariable(key) is string name && !name.Equals(host.EnvironmentName, StringComparison.OrdinalIgnoreCase))
                throw new ConfigurationFailure("environment_invalid", key, "EnvironmentVariables");
        if (config["BusinessTimeZone"] != BusinessTime.Zone)
            throw new ConfigurationFailure("business_timezone_invalid", "BusinessTimeZone", "Configuration");
        if (config.GetSection("Kestrel:Endpoints").Exists())
            throw new ConfigurationFailure("loopback_binding_required", "Kestrel:Endpoints", "Configuration");
        var urls = Read(config, "Urls");
        if (urls.Value != null) CheckUrls(urls.Value, urls.Source);
    }

    private static bool Port(string? value, out ushort port) =>
        ushort.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out port) && port > 0;

    internal static string CheckUrls(string urls, string source)
    {
        foreach (var url in urls.Split(';'))
        {
            var match = Regex.Match(url, @"\Ahttp://127\.0\.0\.1(?::([0-9]+))?\z", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            if (!match.Success || (match.Groups[1].Success && !Port(match.Groups[1].Value, out _)))
                throw new ConfigurationFailure("loopback_binding_required", "Urls", source);
        }
        return urls;
    }
}

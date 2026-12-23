// user 域权限：按当前角色实时求值，区分旧版 system 和动作授权。
using System.Text.Json;
namespace AIIS.Backend.Common.Auth;

public sealed class UserPermissions
{
    private readonly bool legacy, fields;
    private readonly Dictionary<string, string> domains = new() { ["system"] = "user" };
    private readonly Dictionary<string, string> actions = new();

    internal UserPermissions(string? mode, string? supervisorJson, string? operatorJson, Action<string> warn,
        Configuration.TaskModules modules) : this(mode, supervisorJson, operatorJson, warn, modules.Fields, modules) { }
    private readonly HashSet<string> supervisor;
    private readonly HashSet<string> operatorKeys;

    public UserPermissions(string? mode, string? supervisorJson, string? operatorJson, Action<string> warn, bool fields = false)
        : this(mode, supervisorJson, operatorJson, warn, fields, null) { }

    private UserPermissions(string? mode, string? supervisorJson, string? operatorJson, Action<string> warn, bool fields,
        Configuration.TaskModules? modules)
    {
        if (fields)
        {
            domains.Add("plan", "plan");
            domains.Add("performance", "performance");
        }
        if (modules?.Project == true) domains.Add("project", "project");
        if (modules?.SystemDictionary == true) domains.Add("system-dict", "system.dictionary");
        if (modules?.Quality == true) domains.Add("quality", "quality");
        if (modules?.Maintenance == true)
        {
            domains.Add("maintenance", "maintenance.records");
            domains.Add("auxiliary", "maintenance.stop_records");
        }
        if (modules?.Scheduling == true)
            foreach (var key in new[] { "scheduling.read", "scheduling.write", "scheduling.config" }) actions.Add(key, key);
        if (modules?.Observation == true)
        {
            actions.Add("equipment-observation-read", "equipment.read");
            actions.Add("monitor-observation-read", "monitor.read");
        }
        if (modules?.Energy == true)
        {
            actions.Add("energy-consumption-read", "energy.consumption.read");
            actions.Add("energy-price-read", "energy.pricing.read");
            actions.Add("energy-price-manage", "energy.pricing.write");
        }
        if (modules?.ControlAgent == true)
        {
            actions.Add("control-agent-read", "control_agent.scopes.read");
            if (mode == "legacy") actions.Add("control-agent", "");
        }
        if (mode is not ("legacy" or "actions")) throw new ArgumentException("invalid_permission_mode");
        this.fields = fields;
        legacy = mode == "legacy";
        supervisor = Parse(supervisorJson);
        operatorKeys = Parse(operatorJson);
        if (!operatorKeys.IsSubsetOf(supervisor)) throw new ArgumentException("invalid_permission_subset");
        if (!legacy) operatorKeys.ExceptWith(["user.write", "plan.write"]);
        else if (supervisor.Any(key => !domains.ContainsKey(key) && !actions.ContainsKey(key))) warn("unknown_legacy_permission");
    }

    private HashSet<string> Parse(string? json)
    {
        string[]? keys;
        try { keys = JsonSerializer.Deserialize<string[]>(json ?? "null"); }
        catch (JsonException) { throw new ArgumentException("invalid_permission_array"); }
        if (keys is null || keys.Any(string.IsNullOrWhiteSpace)) throw new ArgumentException("invalid_permission_array");
        var result = keys.ToHashSet(StringComparer.Ordinal);
        if (!legacy)
        {
            foreach (var key in keys)
            {
                if (!actions.ContainsValue(key) && !domains.Values.Any(d => key == d + ".read" || key == d + ".write"))
                    throw new ArgumentException("unknown_action");
                if (key.EndsWith(".write", StringComparison.Ordinal) || key.EndsWith(".config", StringComparison.Ordinal))
                    result.Add(key[..key.LastIndexOf('.')] + ".read");
            }
        }
        return result;
    }

    public bool Allows(string role, bool write = false)
    {
        var key = legacy ? "system" : write ? "user.write" : "user.read";
        return Granted(role, key);
    }

    private bool Granted(string role, string key) => role switch
    {
        "admin" => true,
        "supervisor" => supervisor.Contains(key),
        "operator" => operatorKeys.Contains(key),
        _ => false
    };

    internal bool TaskAllowed(string role, string module, bool write) =>
        fields && module is "plan" or "performance" && !(write && role == "operator" && module == "plan") &&
        Granted(role, legacy ? module : module + (write ? ".write" : ".read"));

    public string? Denied(string role, string legacyKey, bool write)
    {
        if (role == "admin") return null;
        if (domains.TryGetValue(legacyKey, out var domain))
        {
            var key = legacy ? legacyKey : domain + (write ? ".write" : ".read");
            return Granted(role, key) ? null : key;
        }
        if (!actions.TryGetValue(legacyKey, out var action)) return legacyKey;
        var required = legacy ? legacyKey : action;
        return Granted(role, required) ? null : required;
    }

    public string[] Capabilities(string role)
    {
        List<string> keys = [];
        foreach (var (legacyKey, domain) in domains)
        {
            if (Denied(role, legacyKey, false) == null) keys.Add(domain + ".read");
            if (!(role == "operator" && domain is "user" or "plan") && Denied(role, legacyKey, true) == null)
                keys.Add(domain + ".write");
        }
        foreach (var (key, action) in actions)
            if (action.Length != 0 && Denied(role, key, false) == null) keys.Add(action);
        return keys.Order(StringComparer.Ordinal).ToArray();
    }
}

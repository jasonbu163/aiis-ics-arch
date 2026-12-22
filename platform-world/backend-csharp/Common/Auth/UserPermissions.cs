// user 域权限：按当前角色实时求值，区分旧版 system 和动作授权。
using System.Text.Json;
namespace AIIS.Backend.Common.Auth;

public sealed class UserPermissions
{
    private readonly bool legacy, fields;
    private readonly HashSet<string> supervisor;
    private readonly HashSet<string> operatorKeys;

    public UserPermissions(string? mode, string? supervisorJson, string? operatorJson, Action<string> warn, bool fields = false)
    {
        if (mode is not ("legacy" or "actions")) throw new ArgumentException("invalid_permission_mode");
        this.fields = fields;
        legacy = mode == "legacy";
        supervisor = Parse(supervisorJson);
        operatorKeys = Parse(operatorJson);
        if (!operatorKeys.IsSubsetOf(supervisor)) throw new ArgumentException("invalid_permission_subset");
        if (!legacy) operatorKeys.ExceptWith(["user.write", "plan.write"]);
        else if (supervisor.Any(key => key != "system" && !(fields && key is "plan" or "performance"))) warn("unknown_legacy_permission");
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
                if (key is not ("user.read" or "user.write") &&
                    !(fields && key is "plan.read" or "plan.write" or "performance.read" or "performance.write"))
                    throw new ArgumentException("unknown_action");
                if (key.EndsWith(".write", StringComparison.Ordinal)) result.Add(key[..^5] + "read");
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

    public string[] Capabilities(string role)
    {
        List<string> keys = [];
        if (fields)
            foreach (string module in new[] { "performance", "plan" })
            {
                if (TaskAllowed(role, module, false)) keys.Add(module + ".read");
                if (TaskAllowed(role, module, true)) keys.Add(module + ".write");
            }
        if (Allows(role)) keys.Add("user.read");
        if (role != "operator" && Allows(role, true)) keys.Add("user.write");
        return keys.ToArray();
    }
}

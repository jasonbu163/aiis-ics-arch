// user 域权限：按当前角色实时求值，区分旧版 system 和动作授权。
using System.Text.Json;
namespace AIIS.Backend.Common.Auth;

public sealed class UserPermissions
{
    private readonly bool legacy;
    private readonly HashSet<string> supervisor;
    private readonly HashSet<string> operatorKeys;

    public UserPermissions(string? mode, string? supervisorJson, string? operatorJson, Action<string> warn)
    {
        if (mode is not ("legacy" or "actions")) throw new ArgumentException("invalid_permission_mode");
        legacy = mode == "legacy";
        supervisor = Parse(supervisorJson);
        operatorKeys = Parse(operatorJson);
        if (!operatorKeys.IsSubsetOf(supervisor)) throw new ArgumentException("invalid_permission_subset");
        if (!legacy) operatorKeys.Remove("user.write");
        else if (supervisor.Any(key => key != "system")) warn("unknown_legacy_permission");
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
            if (result.Any(key => key is not ("user.read" or "user.write"))) throw new ArgumentException("unknown_action");
            if (result.Contains("user.write")) result.Add("user.read");
        }
        return result;
    }

    public bool Allows(string role, bool write = false)
    {
        var key = legacy ? "system" : write ? "user.write" : "user.read";
        return role switch
        {
            "admin" => true,
            "supervisor" => supervisor.Contains(key),
            "operator" => operatorKeys.Contains(key),
            _ => false
        };
    }

    public string[] Capabilities(string role) => !Allows(role) ? [] :
        role != "operator" && Allows(role, true) ? ["user.read", "user.write"] : ["user.read"];
}

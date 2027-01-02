// 本机业务入口只读取显式选定的非秘密配置，复用旧管道的模块和权限边界。
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace AIIS.Backend.Configuration;

internal static class LocalBusinessInput
{
    private static readonly string[] Keys = [
        "API_PERMISSION_MODE", "SUPERVISOR_API_PERMISSIONS_JSON", "OPERATOR_API_PERMISSIONS_JSON",
        "SCHEDULING_ADOPTED", "PLC_FACTS_V2_ENABLED", "OBSERVATION_ENABLED", "OBSERVATION_PROFILE_FILE"
    ];

    internal static JsonObject Load(string selectorPath)
    {
        var selector = Parse(LocalPrivateFile.Read(selectorPath));
        var backend = Directory.GetParent(selectorPath)!;
        var source = selector["source"]!.GetValue<string>();
        var compatibility = source == "compatibility";
        if (compatibility || source == "env")
        {
            if (selector.Count != 1 || Keys.Any(k => Environment.GetEnvironmentVariable(k) != null))
                throw new ArgumentException();
            var directory = compatibility ? Path.Combine(backend.Parent!.FullName, "backend-python") : backend.FullName;
            selector = Compatibility(LocalPrivateFile.Read(Path.Combine(directory, ".env"), !compatibility));
        }
        else if (source != "native" ||
                 selector.Any(p => p.Key is not ("source" or "permissionMode" or "supervisorPermissions" or
                     "operatorPermissions" or "schedulingAdopted" or "plcFactsV2Enabled" or "observationEnabled" or
                     "observationProfileFile")))
            throw new ArgumentException();

        if (selector["permissionMode"]!.GetValue<string>() != "actions") throw new ArgumentException();
        JsonObject settings = new()
        {
            ["Modules:User:Store"] = "SharedDev",
            ["Modules:Scheduling:Adopted"] = selector["schedulingAdopted"]!.GetValue<bool>() ? "true" : "false",
            ["Modules:Acquisition:Adopted"] = selector["plcFactsV2Enabled"]!.GetValue<bool>() ? "true" : "false",
            ["Auth:PermissionMode"] = "actions"
        };
        foreach (var name in "User Task PlanWorkflow Performance Service UserManagement Project SystemDictionary Scheduling Quality Maintenance Acquisition".Split(' '))
            settings[$"Modules:{name}:Enabled"] = "true";
        JsonObject result = new() { ["base"] = settings };
        foreach (var role in new[] { "Supervisor", "Operator" })
        {
            HashSet<string> seen = new(StringComparer.Ordinal);
            List<string> grants = [];
            JsonArray extra = [];
            foreach (var item in selector[role.ToLowerInvariant() + "Permissions"]!.AsArray())
            {
                var key = item!.GetValue<string>();
                if (string.IsNullOrWhiteSpace(key) || !seen.Add(key)) throw new ArgumentException();
                if (key is "equipment.read" or "monitor.read" or "energy.consumption.read" or "energy.pricing.read" or "energy.pricing.write")
                    extra.Add(key);
                else if (key != "control_agent.scopes.read")
                    grants.Add(JsonSerializer.Serialize(key)); // 未知动作由宿主 UserPermissions 统一拒绝。
            }
            settings[$"Auth:{role}PermissionsJson"] = "[" + string.Join(", ", grants) + "]";
            result[role] = extra;
        }

        var enabled = selector["observationEnabled"]!.GetValue<bool>();
        var path = selector.ContainsKey("observationProfileFile") ? selector["observationProfileFile"]!.GetValue<string>() : null;
        if (enabled && path != null)
        {
            try
            {
                if (!Path.IsPathFullyQualified(path) || Path.GetFullPath(path) != path ||
                    path.StartsWith(backend.Parent!.Parent!.FullName + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                    throw new ArgumentException();
                result["profile"] = LocalObservationCatalog.Project(Parse(LocalPrivateFile.Read(path)), compatibility);
            }
            catch (Exception) { /* 仅目录降级，宿主报告受限；不转发含路径或机器凭据的异常。 */ }
        }
        return result;
    }

    private static JsonObject Parse(byte[] bytes) =>
        JsonNode.Parse(bytes, documentOptions: new JsonDocumentOptions { AllowDuplicateProperties = false })!.AsObject();

    // 仅支持单行字面量。跳过非白名单值，不将整份 .env 解码为字符串或装入 IConfiguration。
    internal static JsonObject Compatibility(byte[] bytes)
    {
        static ReadOnlySpan<byte> Trim(ReadOnlySpan<byte> value) => value[Ascii.Trim(value)];
        Dictionary<string, string> selected = new(StringComparer.Ordinal);
        ReadOnlySpan<byte> input = bytes;
        foreach (var range in input.Split((byte)'\n'))
        {
            var line = Trim(input[range]);
            if (line.IsEmpty || line[0] == '#') continue;
            if (line.StartsWith("export "u8) || line.StartsWith("export\t"u8)) line = Trim(line[7..]);
            var equals = line.IndexOf((byte)'=');
            var name = Trim(equals < 0 ? line : line[..equals]);
            if (name.Length > 2 && name[0] == '\'' && name[^1] == '\'') name = name[1..^1];
            // 不允许跨行引号把值中的文本伪装成独立授权键。
            var raw = equals < 0 ? default : Trim(line[(equals + 1)..]);
            if (!raw.IsEmpty && (raw[0] == 39 || raw[0] == 34) && raw[1..].IndexOf(raw[0]) < 0)
                throw new ArgumentException();
            if (name.Length > 40 || !Ascii.IsValid(name)) continue;
            var key = Encoding.ASCII.GetString(name);
            if (!Keys.Contains(key, StringComparer.OrdinalIgnoreCase)) continue;
            if (equals < 0 || !Keys.Contains(key)) throw new ArgumentException();
            var value = new UTF8Encoding(false, true).GetString(raw);
            if (value.Contains('$')) throw new ArgumentException();
            if (value.StartsWith('\'') || value.StartsWith('"'))
            {
                int end = value.LastIndexOf(value[0]);
                if (end == 0 || value[(end + 1)..].Trim() is { Length: > 0 } tail && !tail.StartsWith('#'))
                    throw new ArgumentException();
                value = value[1..end];
            }
            else if (value.IndexOf(" #", StringComparison.Ordinal) is var comment && comment >= 0)
                value = value[..comment].TrimEnd();
            selected.Add(key, value);
        }
        bool Flag(string key) => selected.GetValueOrDefault(key, "false").ToLowerInvariant() switch
        {
            "true" or "1" => true, "false" or "0" => false, _ => throw new ArgumentException()
        };
        return new JsonObject
        {
            ["permissionMode"] = selected[Keys[0]],
            ["supervisorPermissions"] = JsonNode.Parse(selected[Keys[1]]),
            ["operatorPermissions"] = JsonNode.Parse(selected[Keys[2]]),
            ["schedulingAdopted"] = Flag(Keys[3]),
            ["plcFactsV2Enabled"] = Flag(Keys[4]),
            ["observationEnabled"] = Flag(Keys[5]),
            ["observationProfileFile"] = selected.GetValueOrDefault(Keys[6], "")
        };
    }
}

// 部署入口只允许固定监听。镜像标记用于防误配，不替代宿主安全边界。
using System.Runtime.InteropServices;
using System.Security.AccessControl;
using System.Security.Principal;
namespace AIIS.Backend.Configuration;

internal static class ContainerStartup
{
    private const string Marker = "/etc/aiis-csharp-container";
    internal static bool Marked => OperatingSystem.IsLinux() && File.Exists(Marker);

    internal static async Task<int> Probe()
    {
        if (!Marked) return 1;
        try
        {
            using var client = new HttpClient(new HttpClientHandler { UseProxy = false, AllowAutoRedirect = false })
                { Timeout = TimeSpan.FromSeconds(9) };
            using var result = await client.GetAsync("http://127.0.0.1:18108/ready");
            return result.StatusCode == System.Net.HttpStatusCode.OK ? 0 : 1;
        }
        catch (Exception) { return 1; }
    }

    internal static string EnvironmentName(bool container, string? dotnet, string? aspnet, IEnumerable<string> keys)
    {
        if (dotnet != aspnet || !(dotnet == "Production" || container && dotnet == "Development"))
            throw new ArgumentException();
        foreach (var key in keys)
        {
            var name = key.ToUpperInvariant();
            if (name.StartsWith("ASPNETCORE_")) name = name[11..];
            else if (name.StartsWith("DOTNET_")) name = name[7..];
            if (name.Split(["__", ":"], StringSplitOptions.None)[0] is
                "URLS" or "HTTP_PORTS" or "HTTPS_PORTS" or "KESTREL" or "HOSTINGSTARTUPASSEMBLIES" or
                "CONTENTROOT" or "WEBROOT" or "RUNTIME" or "MODULES" or "AUTH" or "PROFILES" or
                "BUSINESSTIMEZONE" or "SHAREDDEV" or "DATABASE" or "USERDATABASE" or "CONNECTIONSTRINGS" or
                "LOGGINGOPTIONS" or "LOCAL-MODE" or "LOCAL-CHECK" or "API_PERMISSION_MODE" or
                "SUPERVISOR_API_PERMISSIONS_JSON" or "OPERATOR_API_PERMISSIONS_JSON" or
                "SCHEDULING_ADOPTED" or "PLC_FACTS_V2_ENABLED" or "OBSERVATION_ENABLED" or "OBSERVATION_PROFILE_FILE")
                throw new ArgumentException();
        }
        return dotnet;
    }

    internal static void Validate(bool container, string path)
    {
        if (container)
        {
            if (!OperatingSystem.IsLinux() || !Marked || AppContext.BaseDirectory != "/app/" ||
                path != "/run/pw/runtime.json" || geteuid() == 0) throw new ArgumentException();
            CheckLinux(Marker, 0, 0x8124); // root 0444 普通文件
        }
        else if (Marked || !OperatingSystem.IsWindows() || path.StartsWith(@"\\") ||
                 !Path.IsPathFullyQualified(path) || Path.GetFullPath(path) != path ||
                 Path.GetFileName(path) != "runtime.json" ||
                 path.StartsWith(AppContext.BaseDirectory, StringComparison.OrdinalIgnoreCase))
            throw new ArgumentException();
        var directory = new DirectoryInfo(Path.GetDirectoryName(path)!);
        for (var parent = directory; parent != null; parent = parent.Parent)
            if (parent.Attributes.HasFlag(FileAttributes.ReparsePoint)) throw new UnauthorizedAccessException();
        if (OperatingSystem.IsWindows()) CheckWindows(directory.GetAccessControl());
        else CheckLinux(directory.FullName, geteuid(), 0x41c0); // 0700
    }

    internal static void CheckFile(string path)
    {
        var file = new FileInfo(path);
        if (file.Attributes.HasFlag(FileAttributes.ReparsePoint)) throw new UnauthorizedAccessException();
        if (OperatingSystem.IsWindows()) CheckWindows(file.GetAccessControl());
        else CheckLinux(path, geteuid(), 0x8100, 0x8180); // 0400 / 0600
        if (file.Length is <= 0 or > 1048576) throw new ArgumentException();
    }

    [System.Runtime.Versioning.SupportedOSPlatform("windows")]
    private static void CheckWindows(FileSystemSecurity acl)
    {
        using var identity = WindowsIdentity.GetCurrent();
        bool Trusted(IdentityReference? owner) => owner is SecurityIdentifier sid &&
            (sid == identity.User || sid.IsWellKnown(WellKnownSidType.BuiltinAdministratorsSid) ||
             sid.IsWellKnown(WellKnownSidType.LocalSystemSid));
        if (!Trusted(acl.GetOwner(typeof(SecurityIdentifier)))) throw new UnauthorizedAccessException();
        var rules = acl.GetAccessRules(true, true, typeof(SecurityIdentifier)).Cast<FileSystemAccessRule>();
        if (!rules.Any() || rules.Any(r => r.AccessControlType == AccessControlType.Allow && !Trusted(r.IdentityReference)))
            throw new UnauthorizedAccessException();
    }

    // Linux statx 固定 ABI。拒绝链接、特殊文件及其他属主。
    [StructLayout(LayoutKind.Explicit, Size = 256)]
    private struct Status
    {
        [FieldOffset(0)] internal uint Mask;
        [FieldOffset(16)] internal uint Links;
        [FieldOffset(20)] internal uint Owner;
        [FieldOffset(28)] internal ushort Mode;
    }
    [DllImport("libc")] private static extern uint geteuid();
    [DllImport("libc")] private static extern int statx(int fd, string path, int flags, uint mask, out Status status);
    private static void CheckLinux(string path, uint owner, params ushort[] modes)
    {
        if (statx(-100, path, 0x100, 15, out var info) != 0 || (info.Mask & 15) != 15 ||
            info.Owner != owner || !modes.Contains(info.Mode) || (info.Mode & 0xf000) == 0x8000 && info.Links != 1)
            throw new UnauthorizedAccessException();
    }
}

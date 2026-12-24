// 已核本机是 macOS arm64。使用 Darwin stat64 与无跟随打开，未知 ABI 拒绝。
using Microsoft.Win32.SafeHandles;
using System.Runtime.InteropServices;
namespace AIIS.Backend.Configuration;

internal static class LocalPrivateFile
{
    [StructLayout(LayoutKind.Explicit, Size = 144)]
    private struct Status
    {
        [FieldOffset(0)] internal int Device;
        [FieldOffset(4)] internal ushort Mode;
        [FieldOffset(6)] internal ushort Links;
        [FieldOffset(8)] internal ulong Inode;
        [FieldOffset(16)] internal uint Owner;
        [FieldOffset(48)] internal long Modified;
        [FieldOffset(56)] internal long ModifiedNs;
        [FieldOffset(64)] internal long Changed;
        [FieldOffset(72)] internal long ChangedNs;
        [FieldOffset(96)] internal long Size;
    }

    [DllImport("libc")] private static extern uint geteuid();
    [DllImport("libc")] private static extern int lstat(string path, out Status status);
    [DllImport("libc")] private static extern int fstat(SafeFileHandle file, out Status status);
    [DllImport("libc")] private static extern int open(string path, int flags);

    internal static byte[] Read(string path, bool ownerOnly = true, string? privateRoot = null)
    {
        if (!OperatingSystem.IsMacOS() || RuntimeInformation.ProcessArchitecture != Architecture.Arm64 ||
            !Path.IsPathFullyQualified(path) || Path.GetFullPath(path) != path) throw new ArgumentException();
        var uid = geteuid();
        for (var parent = Path.GetDirectoryName(path); parent != null; parent = Path.GetDirectoryName(parent))
        {
            if (lstat(parent, out var dir) != 0 || (dir.Mode & 0xf000) != 0x4000 ||
                privateRoot != null && parent.StartsWith(privateRoot, StringComparison.Ordinal) &&
                    (dir.Owner != uid || (dir.Mode & 0x3f) != 0)) throw new UnauthorizedAccessException();
        }
        if (lstat(path, out var before) != 0 || before.Owner != uid || before.Links != 1 ||
            (before.Mode & 0xf000) != 0x8000 || (before.Mode & (ownerOnly ? 0x3f : 0x12)) != 0 ||
            before.Size is <= 0 or > 1048576) throw new UnauthorizedAccessException();
        // O_NOFOLLOW_ANY | O_NONBLOCK | O_CLOEXEC
        using var handle = new SafeFileHandle(open(path, 0x20000000 | 4 | 0x1000000), true);
        if (handle.IsInvalid || fstat(handle, out var opened) != 0 || !before.Equals(opened))
            throw new UnauthorizedAccessException();
        using var file = new FileStream(handle, FileAccess.Read);
        var bytes = new byte[before.Size];
        file.ReadExactly(bytes);
        if (fstat(handle, out var after) != 0 || !before.Equals(after) ||
            lstat(path, out var current) != 0 || !before.Equals(current)) throw new UnauthorizedAccessException();
        return bytes;
    }
}

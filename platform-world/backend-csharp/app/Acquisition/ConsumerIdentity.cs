// 消费服务授权仅接受独立合成凭证及其精确消费范围，用户票据不参与。
using System.Text;
using System.Text.Json;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using static AIIS.Backend.app.Acquisition.Rules;
namespace AIIS.Backend.app.Acquisition;

internal sealed record Headers(string? Authorization, string? Consumer, string? Delivery, string? Lease, string? Generation, bool Duplicate)
{
    internal static Headers Read(IHeaderDictionary h)
    {
        string[] names = ["Authorization", "X-Consumer-Id", "X-Delivery-Id", "X-Consumer-Lease-Id", "X-Consumer-Lease-Generation"];
        string? Get(int i) => h[names[i]].FirstOrDefault();
        return new(Get(0), Get(1), Get(2), Get(3), Get(4), names.Any(n => h[n].Count > 1));
    }
    internal void Verify(Row item, DateTime now, string? worker = null)
    {
        if (Lease == null || Generation == null) throw Conflict("lease_required");
        var identity = Uuid(Lease);
        var gen = Sequence(Generation);
        if (item.Text("lease_id") != identity || item.Long("lease_generation") != gen || item.Time("lease_expires_at") <= now ||
            worker != null && item.Text("worker_id") != worker) throw Conflict("lease_stale");
    }
}

internal sealed record Grant(string Consumer, string Plc, int Db)
{
    internal void Check(string plc, int db)
    {
        if (Plc != plc || Db != db) throw Scope();
    }
}

internal sealed class CredentialSource(IConfiguration configuration)
{
    private static Failure Required() => new("authentication_required", 401);
    internal Grant Authorize(Headers headers, string consumer, string permission)
    {
        if (headers.Duplicate) throw new Failure();
        var parts = headers.Authorization?.Split(' ', 2);
        if (parts == null || parts.Length != 2 || !parts[0].Equals("bearer", StringComparison.OrdinalIgnoreCase) ||
            !Regex.IsMatch(parts[1], @"\A[A-Za-z0-9_~.+/=-]{32,256}\z")) throw Required();
        var digest = SHA256.HashData(Encoding.ASCII.GetBytes(parts[1]));
        bool known = false;
        Grant? match = null;
        try
        {
            var path = configuration["Modules:Acquisition:CredentialsFile"];
            if (string.IsNullOrEmpty(path) || !Path.IsPathFullyQualified(path) || !File.Exists(path) ||
                new FileInfo(path) is { Length: > 1048576 } or { LinkTarget: not null } ||
                !OperatingSystem.IsWindows() && ((int)File.GetUnixFileMode(path) & 63) != 0) throw Unavailable();
            var doc = Parse(File.ReadAllBytes(path));
            doc.Keys("grants");
            var entries = doc.GetProperty("grants");
            if (entries.GetArrayLength() > 1024) throw Unavailable();
            var seen = new HashSet<(string, string)>();
            foreach (var entry in entries.EnumerateArray())
            {
                entry.Keys("consumerId", "plcId", "dbNumber", "permissions", "sha256");
                var hash = entry.String("sha256");
                var grant = new Grant(Uuid(entry.String("consumerId")), Id(entry.String("plcId")), entry.Number());
                var rights = entry.GetProperty("permissions").EnumerateArray().Select(x => x.GetString()).ToList();
                if (!Regex.IsMatch(hash, "^[0-9a-f]{64}$") || !seen.Add((hash, grant.Consumer)) || rights.Count is < 1 or > 7 ||
                    rights.Distinct().Count() != rights.Count || rights.Any(x => x is not ("create" or "read" or "run" or "lease" or "pending" or "ack" or "target"))) throw Unavailable();
                if (!CryptographicOperations.FixedTimeEquals(digest, Convert.FromHexString(hash))) continue;
                known = true;
                if (grant.Consumer == consumer && rights.Contains(permission)) match = grant;
            }
        }
        catch (Exception) { throw Unavailable(); }
        return match ?? throw (known ? Scope() : Required());
    }

    internal static string Delivery(string consumer, long seq)
    {
        var bytes = Encoding.UTF8.GetBytes($"aiis:acq-consumer:v1:{consumer}:{seq}");
        var hash = SHA1.HashData([.. Guid.Parse("6ba7b811-9dad-11d1-80b4-00c04fd430c8").ToByteArray(true), .. bytes]);
        hash[6] = (byte)((hash[6] & 15) | 80);
        hash[8] = (byte)((hash[8] & 63) | 128);
        return new Guid(hash.AsSpan(0, 16), true).ToString();
    }

    internal static byte[] Fingerprint(string operation, JsonElement body)
    {
        var fields = body.EnumerateObject().OrderBy(p => p.Name, StringComparer.Ordinal).ToDictionary(p => p.Name, p => p.Value);
        var json = JsonSerializer.SerializeToUtf8Bytes(new object[] { operation, fields }, new JsonSerializerOptions
        { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
        return SHA256.HashData(json);
    }
}

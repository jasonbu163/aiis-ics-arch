// 仅显式私有文件提供设备、表计和读取范围。目标核验按库名与实例，不绑定迁移版本。
using System.Text.Json;
using System.Text.Json.Nodes;
using AIIS.Backend.Infrastructure.Persistence;

namespace AIIS.Backend.app.Observation;

internal sealed class ObservationProfile
{
    internal JsonObject Document {get;}
    internal IReadOnlyDictionary<string,JsonObject> Meters {get;}
    internal IReadOnlyDictionary<string,JsonObject> Devices {get;}

    internal static ObservationProfile Load(IConfiguration configuration)
    {
        try
        {
            if(configuration["SharedDev:Isolation"] is "LocalBusinessDevelopment" or "Runtime")
                return AIIS.Backend.Configuration.LocalQuerySettings.Profile ?? throw new InvalidOperationException();
            var path=configuration["Observation:ProfileFile"];
            if(string.IsNullOrWhiteSpace(path)|| !Path.IsPathFullyQualified(path))throw new InvalidOperationException();
            var file=new FileInfo(path);
            if(file.Length>1048576 || file.LinkTarget!=null ||
                file.FullName.StartsWith(Path.GetFullPath(AppContext.BaseDirectory),StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException();
            var doc=JsonNode.Parse(File.ReadAllText(path))!.AsObject();
            return new ObservationProfile(doc);
        }
        catch(Exception){throw new InvalidOperationException("observation_profile_invalid");}
    }

    internal ObservationProfile(JsonObject document)
    {
        Document=document;
        foreach(var key in new[]{"target","devices","producers","historyRules","groupSettings","readScopes"})
            if(document[key]==null)throw new InvalidOperationException();
        if(document.ExceptBy(new[]{"target","devices","producers","historyRules","groupSettings","readScopes","meters","meterReadScopes"},p=>p.Key).Any())throw new InvalidOperationException();
        Meters=Catalog("meters","meterId");
        Devices=Catalog("devices","equipmentId");
        foreach(var row in Devices.Values)
            foreach(var key in new[]{"staleAfterSeconds","futureToleranceSeconds"})
                if(row[key]?.GetValue<int>() is not (>=1 and <=86400))throw new InvalidOperationException();
        foreach(var role in document["readScopes"]!.AsObject())AllowedDevices(role.Key);
        if(document.ContainsKey("meterReadScopes"))
            foreach(var role in document["meterReadScopes"]!.AsObject())AllowedMeters(role.Key);
        _=document["target"]!.AsObject();
        foreach(var key in new[]{"producers","historyRules","groupSettings"})_=document[key]!.AsArray();
    }

    private Dictionary<string,JsonObject> Catalog(string key,string id)
    {
        var rows=(Document[key]?.AsArray()??[]).Select(x=>x!.AsObject()).ToDictionary(x=>x[id]!.GetValue<string>(),StringComparer.Ordinal);
        foreach(var (name,row) in rows)
            if(name.Trim()!=name || name.Length is 0 or >64 || name.Any(char.IsControl) ||
                row["nameZh"]?.GetValue<string>().Length is not (>=1 and <=128) ||
                row["nameEn"]?.GetValue<string>().Length is not (>=1 and <=128))
                throw new InvalidOperationException();
        return rows;
    }

    internal HashSet<string> AllowedMeters(string role)=>Allowed("meterReadScopes",role,Meters);
    internal HashSet<string> AllowedDevices(string role)=>Allowed("readScopes",role,Devices);
    private HashSet<string> Allowed(string key,string role,IReadOnlyDictionary<string,JsonObject> catalog)
    {
        HashSet<string> result=new(StringComparer.Ordinal);
        if(Document[key] is JsonObject map && map.ContainsKey(role))
            foreach(var item in map[role]!.AsArray())
            {
                string id=item!.GetValue<string>();
                if(!catalog.ContainsKey(id)||!result.Add(id))throw new InvalidOperationException();
            }
        return result;
    }

    internal async Task VerifyTarget(SharedContext db,CancellationToken ct)
    {
        var target=Document["target"]!;
        await using var cmd=(await db.Open(ct)).CreateCommand();
        cmd.CommandText="SELECT @@server_uuid,DATABASE()";
        await using var reader=await cmd.ExecuteReaderAsync(ct);
        if(!await reader.ReadAsync(ct)||reader.GetString(0).ToLowerInvariant()!=target["serverUuid"]?.GetValue<string>() ||
            reader.GetString(1)!=target["schema"]?.GetValue<string>())throw new InvalidOperationException("observation_target_invalid");
    }
}

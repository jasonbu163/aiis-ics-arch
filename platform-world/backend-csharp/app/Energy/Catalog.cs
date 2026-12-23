// 私有表计为初始目录，数据库中的显式覆写优先；登记删除保留原身份。
using System.Text.Json.Nodes;
using System.Security.Cryptography;
using System.Text;
using AIIS.Backend.app.Observation;
using static AIIS.Backend.app.Energy.Values;
namespace AIIS.Backend.app.Energy;

internal sealed partial class EnergyStore
{
    private const string Source="energy_write_sources",Meter="energy_meters",Group="energy_sampling_groups",
        Metric="energy_metric_configs",Curve="energy_curve_group_configs",Receipt="energy_ingest_receipts",Sample="energy_consumption_main";
    private static object SourceData(Row r)=>new {sourceKey=r.Text("source_key"),name=r.Text("name"),enabled=r.Flag("enabled"),createdAt=r.Wire("created_at"),updatedAt=r.Wire("updated_at")};
    private async Task<Row> EnabledSource(string key,bool write)
    {
        var row=await One($"SELECT * FROM {Source} WHERE source_key=@p0"+(write?" FOR UPDATE":""),SourceKey(key));
        if(row==null||row["deleted_at"]!=null||!row.Flag("enabled"))throw new Invalid("source_not_enabled",403);
        return row;
    }
    internal async Task<object> Sources(Input input)
    {
        int n=input.Op.Number;
        if(n==28)return (await Rows($"SELECT * FROM {Source} WHERE deleted_at IS NULL ORDER BY source_key")).Select(SourceData);
        var b=input.Body;
        var key=SourceKey(n==41?b.Str("sourceKey"):input.Query["sourceKey"]);
        var changes=b.Data();
        if(n==41)
        {
            var identity="\uE000"+Convert.ToHexStringLower(SHA256.HashData(Encoding.ASCII.GetBytes(key)))[..63];
            changes["storageIdentity"]=identity;
            changes["createdAt"]=changes["updatedAt"]=await Now();
            await Insert(Source,changes);
            if(await One($"SELECT id FROM {Receipt} WHERE producer_id=@p0 AND target='energy' LIMIT 1",identity)!=null)throw Invalid.Conflict();
        }
        else
        {
            var row=await One($"SELECT * FROM {Source} WHERE source_key=@p0 AND deleted_at IS NULL FOR UPDATE",key)??throw Invalid.Missing();
            if(n==22)
            {
                await Execute($"UPDATE {Source} SET enabled=0,deleted_at=CURRENT_TIMESTAMP(6),updated_at=CURRENT_TIMESTAMP(6) WHERE source_key=@p0",key);
                return new {sourceKey=key,deleted=true};
            }
            if(changes.Count==0||changes.TryGetValue("enabled",out var enabled)&&enabled==null)throw new Invalid();
            if(changes.All(x=>Equals(x.Value,x.Key=="enabled"?row.Flag("enabled"):row.Text("name"))))return SourceData(row);
            changes["updatedAt"]=await Now();
            await Update(Source,changes,"source_key=@p0",key);
        }
        return SourceData((await One($"SELECT * FROM {Source} WHERE source_key=@p0 FOR UPDATE",key))!);
    }
    private static object GroupData(Row r)=>new {groupKey=r.Text("group_key"),nameZh=r.Text("name_zh"),nameEn=r.Text("name_en"),sortOrder=r.Long("sort_order"),enabled=r.Flag("enabled")};
    private async Task RequireGroup(string key)
    {
        if((await One($"SELECT enabled FROM {Group} WHERE group_key=@p0 FOR UPDATE",key))?.Flag("enabled")!=true)throw new Invalid("sampling_group_unavailable");
    }
    internal async Task<object> Groups(Input input)
    {
        if(input.Op.Number==27)return (await Rows($"SELECT * FROM {Group} ORDER BY sort_order,group_key")).Select(GroupData);
        var add=input.Op.Number==40;
        var key=Id(add?input.Body.Str("groupKey"):input.Query["groupKey"]);
        if(add)await Insert(Group,input.Body.Data());
        else
        {
            if(input.Body.Count==0||input.Body.Any(x=>x.Value==null))throw new Invalid();
            if(await One($"SELECT * FROM {Group} WHERE group_key=@p0 FOR UPDATE",key)==null)throw Invalid.Missing();
            await Update(Group,input.Body.Data(),"group_key=@p0",key);
        }
        return GroupData((await One($"SELECT * FROM {Group} WHERE group_key=@p0 FOR UPDATE",key))!);
    }
    private sealed record MeterInfo(string MeterId,string NameZh,string NameEn,string[] ReadRoles);
    private static MeterInfo MeterData(Row r)=>new(r.Text("meter_id")!,r.Text("name_zh")!,r.Text("name_en")!,r.Json<string[]>("read_roles"));
    private static MeterInfo Legacy(ObservationProfile profile,string key)
    {
        var meter=profile.Meters[key];
        var roles=profile.Document["meterReadScopes"]?.AsObject().Where(x=>profile.AllowedMeters(x.Key).Contains(key)).Select(x=>x.Key).Order(StringComparer.Ordinal).ToArray()??[];
        return new(key,meter.Str("nameZh"),meter.Str("nameEn"),roles);
    }
    private async Task<Dictionary<string,MeterInfo>> Catalog(ObservationProfile profile)
    {
        var all=profile.Meters.Keys.ToDictionary(k=>k,k=>Legacy(profile,k));
        foreach(var row in await Rows($"SELECT * FROM {Meter}"))all[row.Text("meter_id")!]=MeterData(row);
        return all;
    }
    private async Task<HashSet<string>> Scope(ObservationProfile profile,Input input,string? selected=null)
    {
        var scope=(await Catalog(profile)).Values.Where(m=>m.ReadRoles.Contains(input.Role)).Select(m=>m.MeterId).ToHashSet();
        if(selected==null)return scope;
        if(!scope.Contains(selected))throw Invalid.Denied();
        return [selected];
    }
    internal async Task<object> Meters(Input input,ObservationProfile profile)
    {
        if(input.Op.Method=="GET")
        {
            var all=(await Catalog(profile)).Values.OrderBy(m=>m.MeterId,StringComparer.Ordinal);
            if(input.Op.Number==25)return all;
            return all.Where(m=>m.ReadRoles.Contains(input.Role)).Select(m=>new {m.MeterId,m.NameZh,m.NameEn});
        }
        var b=input.Body;
        var key=Id(b.Str("meterId"));
        var add=input.Op.Number==38;
        if(add&&!b.ContainsKey("readRoles"))b["readRoles"]=new JsonArray("admin");
        if(b.Count<2||b.Any(x=>x.Value==null))throw new Invalid();
        var changes=b.Data();
        if(b["readRoles"] is JsonArray roles)
            changes["readRoles"]=System.Text.Json.JsonSerializer.Serialize(roles.Select(x=>x?.GetValue<string>()??throw new Invalid()).Distinct().Order(StringComparer.Ordinal));
        if(add)
        {
            if(profile.Meters.ContainsKey(key))throw Invalid.Conflict();
            changes["createdAt"]=changes["updatedAt"]=await Now();
            await Insert(Meter,changes);
        }
        else
        {
            if(profile.Meters.ContainsKey(key))
            {
                var legacy=Legacy(profile,key);
                await Execute($"INSERT INTO {Meter}(meter_id,name_zh,name_en,read_roles,created_at,updated_at) VALUES(@p0,@p1,@p2,@p3,CURRENT_TIMESTAMP(6),CURRENT_TIMESTAMP(6)) ON DUPLICATE KEY UPDATE meter_id=meter_id",
                    key,legacy.NameZh,legacy.NameEn,System.Text.Json.JsonSerializer.Serialize(legacy.ReadRoles));
            }
            var current=await One($"SELECT * FROM {Meter} WHERE meter_id=@p0 FOR UPDATE",key)??throw Invalid.Missing();
            changes.Remove("meterId");
            var old=MeterData(current);
            if(changes.All(p=>p.Key switch
            {
                "readRoles"=>System.Text.Json.JsonSerializer.Serialize(old.ReadRoles)==(string?)p.Value,
                "nameZh"=>old.NameZh==(string?)p.Value,
                "nameEn"=>old.NameEn==(string?)p.Value,
                _=>false
            }))return old;
            changes["updatedAt"]=await Now();
            await Update(Meter,changes,"meter_id=@p0",key);
        }
        return MeterData((await One($"SELECT * FROM {Meter} WHERE meter_id=@p0 FOR UPDATE",key))!);
    }
}

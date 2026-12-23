// 登记身份只取来源键，逻辑删除保留历史与回执。
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace AIIS.Backend.app.Observation;
internal sealed partial class ObservationService
{
    private static string Digest(string text)=>Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(text)));
    internal static string Storage(string key)=>"obsreg_"+Digest(key)[..57];
    private static string SourceKey(string key)=>Regex.IsMatch(key,@"\A[A-Za-z0-9_.-]{1,64}\z")?key:throw new ObservationError();
    private async Task<HashSet<string>> CheckProfile()
    {
        var identities=profile.Devices.Keys.Concat(profile.Document["producers"]!.AsArray().Select(x=>Key(x!,"producerId")))
            .Where(x=>Regex.IsMatch(x,@"\Aobsreg_[0-9a-f]{57}\z")).ToHashSet();
        foreach(var id in identities)
            if(await One($"SELECT source_key FROM {Sources} WHERE storage_identity=@p0",id)!=null)throw new ObservationError("configuration_conflict",503);
        return identities;
    }
    private async Task<object> Source()
    {
        var identities=await CheckProfile();
        const string query="SELECT source_key,name,enabled,created_at,updated_at FROM "+Sources+" WHERE deleted_at IS NULL";
        if(Op==79)return await Rows(query+" ORDER BY source_key");
        var key=SourceKey(Op==90?Key(Body,"sourceKey"):Need("sourceKey") switch{"%2E"=>".","%2E%2E"=>"..",var k=>k});
        if(Op==90)
        {
            var id=Storage(key);
            if(identities.Contains(id))throw new ObservationError("configuration_conflict",409);
            var now=await Now();
            await Exec($"INSERT INTO {Sources} (source_key,storage_identity,name,enabled,created_at,updated_at) VALUES (@p0,@p1,@p2,@p3,@p4,@p4)",key,id,Value(Body["name"]),Value(Body["enabled"])??true,now);
            foreach(var table in new[]{Latest,History,Receipts})
                if(await One($"SELECT id FROM {table} WHERE {(table==Receipts?"producer_id":"equipment_id")}=@p0 LIMIT 1 FOR SHARE",id)!=null)
                    throw new ObservationError("configuration_conflict",409);
        }
        else
        {
            var old=await One(query+" AND source_key=@p0 FOR UPDATE",key)??throw new ObservationError("not_found",404);
            if(Op==66)
            {
                await Exec($"UPDATE {Sources} SET deleted_at=@p0,updated_at=@p0,enabled=0 WHERE source_key=@p1",await Now(),key);
                return new{sourceKey=key,deleted=true};
            }
            if(Body.Count==0||Body.ContainsKey("enabled")&&Body["enabled"]==null)throw new ObservationError();
            var row=Merge(old,Body);
            if(!JsonNode.DeepEquals(row,old))await Exec($"UPDATE {Sources} SET name=@p0,enabled=@p1,updated_at=@p2 WHERE source_key=@p3",Value(row["name"]),On(row),await Now(),key);
        }
        return (await One(query+" AND source_key=@p0",key))!;
    }
    private async Task<object?> Public()
    {
        await CheckProfile();
        if(Op==147)return await Submit();
        var key=SourceKey(Need("sourceKey"));
        var target=Need("target");
        if(target is not ("latest" or "history"))throw new ObservationError();
        var source=await One($"SELECT * FROM {Sources} WHERE source_key=@p0 AND deleted_at IS NULL",key);
        if(Op==144)
        {
            if(source==null||!On(source))throw new ObservationError("source_not_enabled",403);
            return new{definitions=await Rows($"""
                SELECT m.source_group_key AS group_key,m.metric_key,m.value_type,m.unit FROM {Metrics} m
                JOIN {Groups} g ON g.group_key=m.source_group_key JOIN {Slots} s ON s.metric_key=m.metric_key AND s.group_key=g.group_key
                WHERE g.enabled=1 AND s.enabled=1 AND s.target=@p0 ORDER BY g.group_key,m.metric_key
                """,target)};
        }
        var task=Q("taskNo") is string raw?TaskNo(raw):null;
        if(source==null)throw new ObservationError("not_found",404);
        var row=await One($"SELECT task_no,observed_at,quality,local_values FROM {(target=="latest"?Latest:History)} WHERE equipment_id=@p0 AND (@p1 IS NULL OR task_no=@p1) ORDER BY observed_at DESC,task_no,id DESC LIMIT 1",Key(source,"storageIdentity"),task);
        if(row==null)return null;
        JsonObject items=[];
        foreach(var (group,metric,value) in Values(row,await Maps(target)))
            (items[group]??=new JsonObject())[Key(metric,"metricKey")]=value?.DeepClone();
        return new{sourceKey=key,target,taskNo=row["taskNo"],observedAt=row["observedAt"],quality=row["quality"],items};
    }
}

// 设备授权先于样本筛选。管理员可回看已删除来源，普通读取只显示有效登记。
using System.Text.Json;
using System.Text.Json.Nodes;
namespace AIIS.Backend.app.Observation;

internal sealed partial class ObservationService
{
    private async Task<Dictionary<(string,string),JsonObject>> Maps(string target)=>
        (await Rows($"SELECT s.slot_no,s.group_key,m.* FROM {Slots} s JOIN {Metrics} m ON m.metric_key=s.metric_key WHERE s.target=@p0",target))
            .ToDictionary(x=>(Key(x,"groupKey"),Slot(x)));

    private static IEnumerable<(string,JsonObject,JsonNode?)> Values(JsonObject row,Dictionary<(string,string),JsonObject> maps)
    {
        foreach(var (group,slots) in row["localValues"]!.AsObject())
            foreach(var (slot,value) in slots!.AsObject())
                if(maps.TryGetValue((group,slot),out var metric))yield return (group,metric,value);
    }

    private static JsonObject Projection(JsonObject row)=>new()
    {
        ["sourceKey"]=Key(row,"sourceKey"),["sourceName"]=row["name"]?.DeepClone(),["sourceDeleted"]=row["deletedAt"]!=null
    };
    private async Task<object> Read()
    {
        await CheckProfile();
        var options=Op is 77 or 140;
        var include=options?Q("includeDeleted")=="true":Op is 67 or 68 or 69 or 80 or 130 or 131 or 132 or 141;
        if(include&&input.Role!="admin")throw new ObservationError("forbidden",403);
        var sources=(await Rows($"SELECT * FROM {Sources} "+(include?"":"WHERE deleted_at IS NULL ")+"ORDER BY source_key")).ToDictionary(x=>Key(x,"storageIdentity"));
        var allowed=profile.AllowedDevices(input.Role);
        if(options)
        {
            var result=allowed.Order(StringComparer.Ordinal).Select(k=>Pick(profile.Devices[k],"equipmentId","nameZh","nameEn")).ToList();
            foreach(var (id,row) in sources)
            {
                var name=row["name"]?.ToString()??Key(row,"sourceKey");
                result.Add(Merge(new(){["equipmentId"]=id,["nameZh"]=name,["nameEn"]=name},Projection(row)));
            }
            return result;
        }
        allowed.UnionWith(sources.Keys);
        var equipment=Q("equipmentId");
        var task=Q("taskNo") is string raw?TaskNo(raw):null;
        var history=Op>=130;
        var target=history?"history":"latest";
        var table=history?History:Latest;
        var maps=await Maps(target);
        async Task<JsonObject> Sample(JsonObject row,bool details)
        {
            var result=Pick(row,"equipmentId","taskNo","observedAt","quality","remark","createdAt","updatedAt");
            result["id"]=Key(row,"id");
            result["groupKeys"]=JsonSerializer.SerializeToNode(row["localValues"]!.AsObject().Select(x=>x.Key));
            JsonArray items=[];
            foreach(var (group,metric,value) in Values(row,maps))
            {
                var item=Pick(metric,"metricKey","nameZh","nameEn","valueType","unit","decimals");
                item["groupKey"]=group;item["value"]=value?.DeepClone();items.Add(item);
            }
            result["values"]=items;
            var source=sources.GetValueOrDefault(Key(row,"equipmentId"));
            if(source!=null)result=Merge(result,Projection(source));
            if(history)result["reviewMark"]=row["reviewMark"]?.DeepClone();
            if(details)
            {
                var receipt=await One($"SELECT source_refs,mapping_id,mapping_revision,producer_id FROM {Receipts} WHERE id=@p0",Key(row,"ingestReceiptId"));
                result=Merge(result,Pick(receipt??[],"sourceRefs","mappingId","mappingRevision","producerId"));
                if(source!=null)result["producerId"]=null;
            }
            return result;
        }
        if(Op is 69 or 80 or 132 or 141)
        {
            var id=Need("record_id");
            var query=$"SELECT * FROM {table} WHERE id=@p0";
            var row=await One(query+(Op is 80 or 141?" FOR UPDATE":""),id);
            if(row==null||!allowed.Contains(Key(row,"equipmentId")))throw new ObservationError("not_found",404);
            if(Body.Any(p=>!JsonNode.DeepEquals(row[p.Key],p.Value)))
            {
                var merged=Merge(row,Body);
                if(history)await Exec($"UPDATE {History} SET remark=@p0,review_mark=@p1,updated_at=@p2 WHERE id=@p3",Value(merged["remark"]),Value(merged["reviewMark"]),await Now(),id);
                else await Exec($"UPDATE {Latest} SET remark=@p0,updated_at=@p1 WHERE id=@p2",Value(merged["remark"]),await Now(),id);
                row=(await One(query,id))!;
            }
            return await Sample(row,true);
        }
        if(equipment!=null)
        {
            if(!allowed.Contains(equipment))throw new ObservationError("forbidden",403);
            allowed=[equipment];
        }
        if(Op is 71 or 72 or 78)return await LatestCards(equipment!,task,sources.ContainsKey(equipment!),maps);
        List<object?> args=[];
        string Arg(object? value){args.Add(value);return "@p"+(args.Count-1);}
        var scope=allowed.Count==0?"FALSE":"equipment_id IN ("+string.Join(",",allowed.Select(Arg))+")";
        var where=scope;
        if(task!=null)where+=" AND task_no="+Arg(task);
        if(Op is >=134 and <=137)return await HistoryCurves(scope,where,args,maps);
        if(Q("groupKey") is {Length:>0} groupKey)where+=" AND JSON_CONTAINS_PATH(local_values,'one',"+Arg(PathOf(Identifier(groupKey)))+")";
        if(history)where+=Range(args);
        if(Op is 138 or 139)
        {
            if(Q("category") is {Length:>0} category)
            {
                var groups=await Rows($"SELECT DISTINCT source_group_key FROM {Metrics} WHERE category=@p0",category);
                where+=AnyPath(groups.Select(x=>Arg(PathOf(Key(x,"sourceGroupKey")))));
            }
            if(Q("metricKey") is {Length:>0} key)where+=AnyPath(maps.Where(x=>Key(x.Value,"metricKey")==key).Select(x=>Arg(PathOf(x.Key.Item1,x.Key.Item2))));
        }
        var page=long.Parse(Q("page")??"1");var size=long.Parse(Q("pageSize")??"20");
        var count=await One($"SELECT COUNT(*) AS total FROM {table} WHERE {where}",args.ToArray());
        var total=long.Parse(Key(count!,"total"));
        List<JsonObject> items=[];
        foreach(var row in await Rows($"SELECT * FROM {table} WHERE {where} ORDER BY observed_at DESC,id DESC LIMIT @p{args.Count} OFFSET @p{args.Count+1}",[..args,size,(page-1)*size]))
            items.Add(await Sample(row,false));
        return new{items,total,page,pageSize=size,totalPages=(total+size-1)/size};
    }
    private static string PathOf(params string[] keys)=>"$"+string.Concat(keys.Select(x=>"."+Quote(x)));
    private static string AnyPath(IEnumerable<string> paths)
    {
        var tests=paths.Select(p=>"JSON_CONTAINS_PATH(local_values,'one',"+p+")").ToList();
        return tests.Count==0?" AND FALSE":" AND ("+string.Join(" OR ",tests)+")";
    }
    private string Range(List<object?> args)
    {
        string filter="";
        DateTime? from=Q("from") is {Length:>0} start?Stamp(start):null;
        DateTime? to=Q("to") is {Length:>0} end?Stamp(end):null;
        if(to<from)throw new ObservationError("invalid_time_range");
        if(from!=null){filter+=" AND observed_at>=@p"+args.Count;args.Add(from);}
        if(to!=null){filter+=" AND observed_at<=@p"+args.Count;args.Add(to);}
        return filter;
    }
}

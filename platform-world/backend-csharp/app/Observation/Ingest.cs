// 登记写入按来源串行，回执、快照与槽位首次使用在同一事务提交。
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
namespace AIIS.Backend.app.Observation;
internal sealed partial class ObservationService
{
    private const string Version="aiis.observation-write/v1";
    private static string Quote(string text)
    {
        StringBuilder result=new("\"");
        foreach(char c in text)result.Append(c switch
        {
            '"'=>"\\\"", '\\'=>"\\\\",'\b'=>"\\b",'\f'=>"\\f",'\n'=>"\\n",'\r'=>"\\r",'\t'=>"\\t",
            <' '=>"\\u"+((int)c).ToString("x4"),_=>c.ToString()
        });
        return result.Append('"').ToString();
    }
    private static string DecimalText(string raw)
    {
        var parts=raw.TrimStart('-').ToLowerInvariant().Split('e');
        var places=parts[0].Split('.');
        var digits=string.Concat(places).TrimStart('0');
        int exp=places.Length==2?-places[1].Length:0;
        if(parts.Length==2)
        {
            if(!int.TryParse(parts[1],out var power)||power is <-10000 or >10000)throw new ObservationError("metric_type");
            exp+=power;
        }
        if(digits.Length>256||Math.Abs(exp)>1000)throw new ObservationError();
        if(digits.Length==0)return "0";
        var index=digits.Length+exp;
        var value=exp>=0?digits+new string('0',exp):index<=0?"0."+new string('0',-index)+digits:digits.Insert(index,".");
        if(exp<0)value=value.TrimEnd('0').TrimEnd('.');
        return raw.StartsWith('-')?"-"+value:value;
    }
    internal static string Canonical(JsonNode? node)=>node switch
    {
        JsonObject obj=>"{"+string.Join(",",obj.OrderBy(p=>p.Key,StringComparer.Ordinal).Select(p=>Quote(p.Key)+":"+Canonical(p.Value)))+"}",
        JsonArray array=>"["+string.Join(",",array.Select(Canonical))+"]",
        null=>"null",
        _ when node.GetValueKind()==JsonValueKind.String=>Quote(node.ToString()),
        _ when node.GetValueKind()==JsonValueKind.Number=>DecimalText(node.ToJsonString()),
        _=>node.ToJsonString()
    };
    private static string Kind(JsonNode? value)
    {
        if(value?.GetValueKind()==JsonValueKind.Number)
        {
            var number=Canonical(value);
            if(long.TryParse(number,out _)||ulong.TryParse(number,out _)||
                double.TryParse(number,NumberStyles.Float,CultureInfo.InvariantCulture,out var real)&&double.IsFinite(real)&&
                DecimalText(real.ToString("R",CultureInfo.InvariantCulture))==number)return "number";
        }
        if(value?.GetValueKind()==JsonValueKind.String)return "string";
        if(value?.GetValueKind() is JsonValueKind.True or JsonValueKind.False)return "boolean";
        throw new ObservationError("metric_type");
    }

    private async Task<object> Submit()
    {
        if(!Body.Select(x=>x.Key).ToHashSet().SetEquals(["sourceKey","target","taskNo","observedAt","items"]))throw new ObservationError();
        if(Body["sourceKey"]?.GetValueKind()!=JsonValueKind.String)throw new ObservationError();
        var sourceKey=SourceKey(Key(Body,"sourceKey"));
        var target=Body["target"]?.ToString();
        if(target is not("latest" or "history"))throw new ObservationError();
        if(Body["taskNo"]?.GetValueKind()!=JsonValueKind.String)throw new ObservationError("invalid_task");
        var taskNo=TaskNo(Key(Body,"taskNo"));
        var when=Stamp(Body["observedAt"]?.ToString()??"");
        var observedAt=Wire(when);
        if(Body["items"] is not JsonObject items||items.Count==0)throw new ObservationError("values");
        foreach(var (group,map) in items)
        {
            Identifier(group);
            if(map is not JsonObject metrics)throw new ObservationError("values");
            foreach(var (key,value) in metrics){Identifier(key);Kind(value);}
        }
        if(items.All(x=>x.Value!.AsObject().Count==0))throw new ObservationError("values");
        Body["taskNo"]=taskNo;Body["observedAt"]=observedAt;
        var digest=Digest(Canonical(Body));
        var eventId="obsreg1_"+Digest(Canonical(new JsonArray(Version,sourceKey,target,taskNo,observedAt)));
        var source=await One($"SELECT * FROM {Sources} WHERE source_key=@p0 FOR UPDATE",sourceKey);
        if(source==null||!On(source)||source["deletedAt"]!=null)throw new ObservationError("source_not_enabled",403);
        var id=Key(source,"storageIdentity");
        object Result(string outcome,string receiptId,string recordId)=>new{sourceKey,target,taskNo,observedAt,outcome,receiptId,recordId};
        var prior=await One($"SELECT id,outcome,result_record_id,contract_version,result_version,LOWER(HEX(request_digest)) AS digest FROM {Receipts} WHERE target=@p0 AND producer_id=@p1 AND event_id=@p2 FOR UPDATE",target,id,eventId);
        if(prior!=null)
        {
            if(Key(prior,"contractVersion")!=Version||Key(prior,"resultVersion")!="r1"||Key(prior,"digest")!=digest)
                throw new ObservationError("event_conflict",409);
            return Result(Key(prior,"outcome"),Key(prior,"id"),Key(prior,"resultRecordId"));
        }
        var now=await Now();
        if(when>now.AddSeconds(30))throw new ObservationError("invalid_observed_at");
        var old=target=="latest"?await One($"SELECT id,observed_at FROM {Latest} WHERE equipment_id=@p0 AND task_no=@p1 FOR UPDATE",id,taskNo):null;
        var last=old==null?DateTime.MinValue:Stamp(Key(old,"observedAt"));
        if(last==when)throw new ObservationError("sample_conflict",409);
        var outcome=last>when?"stale":"stored";
        JsonObject local=[];
        foreach(var (group,map) in items.OrderBy(x=>x.Key,StringComparer.Ordinal))
        {
            if(await One($"SELECT group_key FROM {Groups} WHERE group_key=@p0 AND enabled=1 FOR SHARE",group)==null)
                throw new ObservationError("metric_scope");
            foreach(var (key,value) in map!.AsObject().OrderBy(x=>x.Key,StringComparer.Ordinal))
            {
                var slot=await One($"""
                    SELECT s.slot_no,m.value_type FROM {Slots} s JOIN {Metrics} m ON s.metric_key=m.metric_key AND m.source_group_key=s.group_key
                    WHERE s.target=@p0 AND s.group_key=@p1 AND s.metric_key=@p2 AND s.enabled=1 FOR UPDATE
                    """,target,group,key)??throw new ObservationError("metric_scope");
                if(Key(slot,"valueType")!=Kind(value))throw new ObservationError("metric_type");
                (local[group]??=new JsonObject())[Slot(slot)]=value!.DeepClone();
                if(outcome=="stored")await Exec($"UPDATE {Slots} SET first_used_at=@p0 WHERE target=@p1 AND group_key=@p2 AND metric_key=@p3 AND first_used_at IS NULL",now,target,group,key);
            }
        }
        await Exec($"INSERT INTO {Receipts} (target,producer_id,event_id,request_digest,outcome,processed_at,contract_version,result_version) VALUES (@p0,@p1,@p2,UNHEX(@p3),@p4,@p5,@p6,'r1')",target,id,eventId,digest,outcome,now,Version);
        async Task<string> LastId()=>Key((await One("SELECT LAST_INSERT_ID() AS id"))!,"id");
        var receipt=await LastId();
        var sampleKey=Digest(Canonical(new JsonArray(id,eventId)));
        string record;
        if(old==null)
        {
            await Exec($"INSERT INTO {(target=="latest"?Latest:History)} (equipment_id,task_no,observed_at,quality,source_sample_key,ingest_receipt_id,local_values,created_at,updated_at) VALUES (@p0,@p1,@p2,'unknown',UNHEX(@p3),@p4,@p5,@p6,@p6)",id,taskNo,when,sampleKey,receipt,local.ToJsonString(),now);
            record=await LastId();
        }
        else
        {
            record=Key(old,"id");
            if(outcome=="stored")await Exec($"UPDATE {Latest} SET observed_at=@p0,quality='unknown',source_sample_key=UNHEX(@p1),ingest_receipt_id=@p2,local_values=@p3,updated_at=@p4 WHERE id=@p5",when,sampleKey,receipt,local.ToJsonString(),now,record);
        }
        await Exec($"UPDATE {Receipts} SET result_record_id=@p0 WHERE id=@p1",record,receipt);
        return Result(outcome,receipt,record);
    }
}

// 登记来源行锁串行化相同时刻的事件。先验证整包，再写入回执、样本和首次使用时间。
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Globalization;
using AIIS.Backend.app.Observation;
using static AIIS.Backend.app.Energy.Values;
namespace AIIS.Backend.app.Energy;
internal sealed partial class EnergyStore
{
    private const string Contract="aiis.energy-registered/v1";
    private sealed record Part(string Meter,string Group,string Quality,DateTime? Start,DateTime? End,JsonObject Values);
    private static string Order(string key)=>Convert.ToHexString(Encoding.UTF8.GetBytes(key));
    private static readonly JsonSerializerOptions Plain=new(){Encoder=System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping};
    internal static string NormalNumber(string raw)
    {
        var pieces=raw.TrimStart('-').Split('e','E');
        var digits=pieces[0].Replace(".","").TrimStart('0');
        if(digits.Length>256||pieces.Length>1&&!int.TryParse(pieces[1],out _))throw new Invalid();
        var scale=(pieces[0].Contains('.')?pieces[0].Split('.')[1].Length:0L)-(pieces.Length>1?int.Parse(pieces[1]):0);
        if(Math.Abs(scale)>1000)throw new Invalid();
        if(digits.Length==0)return "0";
        var sign=raw.StartsWith('-')?"-":"";
        if(scale<=0)return sign+digits+new string('0',(int)-scale);
        var padded=digits.PadLeft((int)scale+1,'0');
        return sign+padded.Insert(padded.Length-(int)scale,".").TrimEnd('0').TrimEnd('.');
    }
    internal static string Canonical(JsonNode? node)=>node switch
    {
        null=>"null",
        JsonObject obj=>"{"+string.Join(",",obj.OrderBy(k=>Order(k.Key),StringComparer.Ordinal).Select(x=>JsonSerializer.Serialize(x.Key,Plain)+":"+Canonical(x.Value)))+"}",
        _ when node.GetValueKind()==JsonValueKind.Number=>NormalNumber(node.ToJsonString()),
        _=>node.ToJsonString(Plain)
    };
    private static JsonNode Scalar(JsonNode? node)
    {
        if(node?.GetValueKind()!=JsonValueKind.Number)throw new Invalid("metric_type");
        var raw=NormalNumber(node.ToJsonString());
        if(long.TryParse(raw,out _)||ulong.TryParse(raw,out _))return JsonNode.Parse(raw)!;
        if(!double.TryParse(raw,NumberStyles.Float,CultureInfo.InvariantCulture,out var d)||!double.IsFinite(d)||
            NormalNumber(d.ToString("R",CultureInfo.InvariantCulture))!=raw)throw new Invalid("metric_type");
        return JsonValue.Create(d)!;
    }
    private static List<Part> Parts(JsonObject body,JsonObject canonical)
    {
        var result=new List<Part>();
        if(body["items"] is not JsonObject items||items.Count==0)throw new Invalid("values");
        foreach(var (group,meters) in items)
        {
            Id(group);
            if(meters is not JsonObject bag||bag.Count==0)throw new Invalid("values");
            foreach(var (meter,node) in bag)
            {
                Id(meter);var item=node.Object();
                item.Only("values","quality","intervalStartAt","intervalEndAt");
                if(item["values"] is not JsonObject values||values.Count==0)throw new Invalid("values");
                foreach(var (metric,value) in values){Id(metric);Scalar(value);}
                var quality=item.Opt("quality")??"unknown";
                if(quality is not ("good" or "bad" or "unknown"))throw new Invalid("quality");
                DateTime? start=null,end=null;
                if(item.ContainsKey("intervalStartAt")||item.ContainsKey("intervalEndAt"))
                {
                    start=Time(item.Opt("intervalStartAt"),"invalid_time_range");end=Time(item.Opt("intervalEndAt"),"invalid_time_range");
                    if(start>=end)throw new Invalid("invalid_time_range");
                }
                result.Add(new(meter,group,quality,start,end,values));
                canonical[meter]??=new JsonObject();
                canonical[meter]![group]=new JsonObject{["values"]=values.DeepClone(),["quality"]=quality,
                    ["intervalStartAt"]=start==null?null:Stamp(start.Value),["intervalEndAt"]=end==null?null:Stamp(end.Value)};
            }
        }
        return result.OrderBy(x=>Order(x.Meter),StringComparer.Ordinal).ThenBy(x=>Order(x.Group),StringComparer.Ordinal).ToList();
    }
    internal async Task<object> Ingest(Input input,ObservationProfile profile)
    {
        var b=input.Body;
        b.Only("sourceKey","target","observedAt","taskNo","items");
        if(b.Str("target")!="energy"||!b.ContainsKey("items")||!b.ContainsKey("observedAt"))throw new Invalid();
        var key=SourceKey(b.Str("sourceKey"));var observed=Time(b.Opt("observedAt"));var stamp=Stamp(observed);
        var task=b["taskNo"]==null?null:TaskNumber(b.Opt("taskNo"));
        var canonical=new JsonObject();
        var parts=Parts(b,canonical);
        var request=new JsonObject{["sourceKey"]=key,["target"]="energy",["observedAt"]=stamp,["items"]=canonical};
        if(task!=null)request["taskNo"]=task;
        var digest=SHA256.HashData(Encoding.UTF8.GetBytes(Canonical(request)));
        var source=await EnabledSource(key,true);
        var producer=source.Text("storage_identity");var eventId="energyreg1_"+stamp;
        var previous=await One($"SELECT * FROM {Receipt} WHERE target='energy' AND producer_id=@p0 AND event_id=@p1 FOR UPDATE",producer,eventId);
        if(previous!=null)
        {
            if(previous.Text("contract_version")!=Contract||previous.Text("result_version")!="r1"||
                !digest.SequenceEqual((byte[])previous["request_digest"]!))throw new Invalid("event_conflict",409);
            return new {sourceKey=key,target="energy",observedAt=stamp,outcome=previous.Text("outcome"),receiptId=previous.Text("id"),records=previous.Json<JsonObject>("result_detail")["records"]};
        }
        var catalog=await Catalog(profile);
        var configs=new Dictionary<(string,string,string),Row>();
        foreach(var p in parts)
        {
            if(!catalog.ContainsKey(p.Meter))throw new Invalid("metric_scope");
            var interval=false;
            foreach(var metric in p.Values.Select(x=>x.Key).OrderBy(Order,StringComparer.Ordinal))
            {
                var r=await One($"SELECT * FROM {Metric} WHERE {MetricKey} FOR UPDATE",p.Meter,p.Group,metric);
                if(r==null||!r.Flag("enabled"))throw new Invalid("metric_scope");
                configs[(p.Meter,p.Group,metric)]=r;
                interval|=r.Text("measurement_mode")=="interval";
            }
            if(interval!=(p.Start!=null))throw new Invalid("invalid_time_range");
        }
        var now=await Now();
        var receipt=await Insert(Receipt,new(){["target"]="energy",["producerId"]=producer,["eventId"]=eventId,["requestDigest"]=digest,
            ["outcome"]="stored",["processedAt"]=now,["contractVersion"]=Contract,["resultVersion"]="r1"});
        var records=new List<object>();
        foreach(var p in parts)
        {
            var slots=new JsonObject();
            foreach(var (metric,value) in p.Values)
            {
                var config=configs[(p.Meter,p.Group,metric)];
                slots[config.Long("slot_no").ToString("D2")]=Scalar(value);
                if(config["first_used_at"]==null)await Execute($"UPDATE {Metric} SET first_used_at=@p3 WHERE {MetricKey}",p.Meter,p.Group,metric,now);
            }
            var record=await Insert(Sample,new(){["meterId"]=p.Meter,["groupKey"]=p.Group,["observedAt"]=observed,
                ["intervalStartAt"]=p.Start,["intervalEndAt"]=p.End,["quality"]=p.Quality,["taskNo"]=task,["localValues"]=slots.ToJsonString(),
                ["ingestReceiptId"]=receipt,["createdAt"]=now,["updatedAt"]=now});
            records.Add(new {meterId=p.Meter,groupKey=p.Group,recordId=record.ToString()});
        }
        await Execute($"UPDATE {Receipt} SET result_detail=@p0 WHERE id=@p1",JsonSerializer.Serialize(new {records}),receipt);
        return new {sourceKey=key,target="energy",observedAt=stamp,outcome="stored",receiptId=receipt.ToString(),records};
    }
}

// 按同一事务快照核对任务边界。缺测、倒表、间隔冲突均报告原因，禁止补零。
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Numerics;
using static AIIS.Backend.app.Energy.Values;
namespace AIIS.Backend.app.Energy;
internal sealed partial class EnergyStore
{
    // binary64 最小非零十进制读数可以到 1e-324。定标后相减、求和，输出时再验证可表示性。
    private const int Scale=324;
    private static BigInteger? Reading(JsonNode? value)
    {
        if(value?.GetValueKind()!=JsonValueKind.Number)return null;
        var pieces=NormalNumber(value.ToJsonString()).Split('.');
        return BigInteger.Parse(pieces[0]+(pieces.Length==1?"":pieces[1]).PadRight(Scale,'0'));
    }
    private static JsonNode? WireNumber(BigInteger? n)
    {
        if(n==null)return null;
        var text=BigInteger.Abs(n.Value).ToString().PadLeft(Scale+1,'0');
        var token=(n<0?"-":"")+text.Insert(text.Length-Scale,".").TrimEnd('0').TrimEnd('.');
        if(!long.TryParse(token,out _)&&!ulong.TryParse(token,out _)&&double.TryParse(token,out var d)&&double.IsFinite(d)&&NormalNumber(d.ToString("R",System.Globalization.CultureInfo.InvariantCulture))==token)
            return JsonValue.Create(d);
        return Scalar(JsonNode.Parse(token));
    }
    internal sealed record ReadingAt(DateTime Time,DateTime? Start,DateTime? End,bool Good,BigInteger? Number)
    {
        internal bool Valid=>Start<End;
        internal bool Overlaps(DateTime a,DateTime b)=>Valid&&Start<b&&End>a;
    }
    private static ReadingAt Decode(Row row,string slot)=>new(row.Time("observed_at"),row["interval_start_at"] as DateTime?,row["interval_end_at"] as DateTime?,
        row.Text("quality")=="good",Reading(row.Json<JsonObject>("local_values")[slot]));
    internal static (string? Reason,BigInteger? Amount) Total(string mode,string? unit,ReadingAt[] rows,DateTime a,DateTime b,JsonObject rules)
    {
        if(mode=="instantaneous")return ("instantaneous_not_usage",null);
        if(string.IsNullOrEmpty(unit))return ("unit_unknown",null);
        if(mode=="cumulative")
        {
            if(rows.Length==0||rows[0].Time!=a||rows[^1].Time!=b)return ("boundary_missing",null);
            if(rules["continuityConfirmed"]?.GetValue<bool>()!=true)return ("continuity_unknown",null);
            if(rules["maxGapSeconds"] is not JsonValue limit||!limit.TryGetValue<long>(out var seconds)||seconds<=0)return ("gap_rule_unknown",null);
            ReadingAt? previous=null;
            foreach(var item in rows)
            {
                if(!item.Good||item.Number==null)return ("bad_or_missing_sample",null);
                if(previous!=null)
                {
                    if(item.Time==previous.Time&&item.Number!=previous.Number)return ("same_time_conflict",null);
                    if((item.Time-previous.Time).TotalSeconds>seconds)return ("sample_gap",null);
                    if(item.Number<previous.Number)return ("counter_decreased",null);
                }
                previous=item;
            }
            return (null,rows[^1].Number-rows[0].Number);
        }
        if(mode!="interval")return ("mode_unknown",null);
        var cursor=a;var total=BigInteger.Zero;
        foreach(var r in rows.Where(x=>x.Start<b&&x.End>a).OrderBy(x=>x.Start).ThenBy(x=>x.End))
        {
            if(r.Start<a||r.End>b)return ("cross_boundary",null);
            if(!r.Good||r.Number==null||!r.Valid)return ("bad_or_missing_sample",null);
            if(r.Start<cursor)return ("interval_overlap",null);
            if(r.Start>cursor)return ("interval_gap",null);
            cursor=r.End!.Value;total+=r.Number.Value;
        }
        return cursor!=b?("interval_gap",null):(null,total);
    }
    private static Row Statistics(Row config,List<Row> own,List<Row>? other,DateTime a,DateTime b)
    {
        var byTask=other!=null;
        var slot=config.Long("slot_no").ToString("D2");
        var rows=own.Select(r=>Decode(r,slot)).ToArray();
        var mode=config.Text("measurement_mode")!;var unit=config.Text("unit");
        var data=config.Pick("meterId","groupKey","metricKey","measurementMode","unit");
        var last=rows.Length==0?[]:rows.Where(x=>x.Time==rows[^1].Time).ToArray();
        var state=last.Length==0?"missing":last.Any(r=>!r.Good||r.Number==null)?"incomplete":last.Any(r=>r.Number!=last[0].Number)?"conflict":"known";
        data["latest"]=state=="known"?WireNumber(last[0].Number):null;
        data["latestObservedAt"]=last.Length==0||byTask&&state!="known"?null:Stamp(last[0].Time);
        if(!byTask){data["quantityKey"]=config.Text("quantity_key");data["latestState"]=state;}
        string? reason=null;
        if(byTask)
        {
            if(string.IsNullOrEmpty(unit))data["unit"]=null;
            if(mode=="instantaneous")reason="instantaneous_not_usage";
            else if(string.IsNullOrEmpty(unit))reason="unit_unknown";
            else if(mode=="cumulative")
            {
                a=rows[0].Time;b=rows[^1].Time;
                if(a==b)reason="insufficient_samples";
                else if(other!.Any(r=>r.Time("observed_at")>=a&&r.Time("observed_at")<=b))reason="task_boundary";
            }
            else
            {
                var intervals=rows.Where(x=>x.Number!=null&&x.Valid).ToArray();
                if(intervals.Length==0)reason="bad_or_missing_sample";
                else
                {
                    a=intervals.Min(r=>r.Start!.Value);b=intervals.Max(r=>r.End!.Value);
                    if(other!.Select(x=>Decode(x,slot)).Any(x=>x.Number!=null&&x.Overlaps(a,b)))reason="task_boundary";
                    else if(rows.Any(x=>x.Number!=null?!x.Valid:x.Overlaps(a,b)))reason="bad_or_missing_sample";
                }
            }
        }
        BigInteger? amount=null;
        if(reason==null)(reason,amount)=Total(mode,unit,rows,a,b,config.Json<JsonObject>("rules"));
        try{data["amount"]=WireNumber(amount);}
        catch(Invalid)when(byTask){reason="amount_out_of_range";data["amount"]=null;}
        data["reason"]=reason;data["state"]=mode=="instantaneous"?"reading":reason!=null?"incomplete":byTask?"observed":"complete";
        data["from"]=byTask&&reason!=null?null:Stamp(a);
        data["to"]=byTask&&reason!=null?null:Stamp(b);
        return data;
    }
    internal async Task<object> Usage(Input input)
    {
        var q=input.Query;var taskNo=TaskNumber(q.Get("taskNo"));var items=new List<Row>();
        var args=new List<object>{taskNo};var where="task_no=@p0";
        foreach(var (k,col) in new[]{("meterId","meter_id"),("groupKey","group_key")})
            if(q.Get(k) is {} value){where+=$" AND {col}=@p{args.Count} AND LENGTH({col})=LENGTH(@p{args.Count})";args.Add(Id(value));}
        var metric=q.Get("metricKey");if(metric!=null)Id(metric);
        var own=await Rows($"SELECT * FROM {Sample} WHERE {where} ORDER BY meter_id,group_key,observed_at,id",[..args]);
        foreach(var group in own.GroupBy(r=>(r.Text("meter_id"),r.Text("group_key"))))
        {
            var (meter,key)=group.Key;
            var configs=await Rows($"SELECT * FROM {Metric} WHERE meter_id=@p0 AND group_key=@p1 ORDER BY metric_key",meter,key);
            var other=await Rows($"SELECT * FROM {Sample} WHERE meter_id=@p0 AND group_key=@p1 AND (task_no IS NULL OR task_no<>@p2) "+
                "AND (observed_at BETWEEN @p3 AND @p4 OR (interval_start_at<@p5 AND interval_end_at>@p6))",
                meter,key,taskNo,group.First()["observed_at"],group.Last()["observed_at"],group.Max(x=>x["interval_end_at"] as DateTime?),group.Min(x=>x["interval_start_at"] as DateTime?));
            foreach(var config in configs)
            {
                if(metric!=null&&config.Text("metric_key")!=metric)continue;
                var slot=config.Long("slot_no").ToString("D2");
                if(group.Any(r=>Decode(r,slot).Number!=null))items.Add(Statistics(config,group.ToList(),other,default,default));
            }
        }
        return new {taskNo,items};
    }
}

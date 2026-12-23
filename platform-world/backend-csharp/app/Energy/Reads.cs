// 公开投影只含读数，后台查询按表计授权并附原始核查信息。
using AIIS.Backend.app.Observation;
using System.Text.Json;
using System.Text.Json.Nodes;
using static AIIS.Backend.app.Energy.Values;
namespace AIIS.Backend.app.Energy;
internal sealed partial class EnergyStore
{
    private async Task<Row> SampleData(Row row,bool external,Dictionary<(string,string),Dictionary<string,Row>> cache)
    {
        var key=(row.Text("meter_id")!,row.Text("group_key")!);
        if(!cache.TryGetValue(key,out var configs))
        {
            configs=(await Rows($"SELECT * FROM {Metric} WHERE meter_id=@p0 AND group_key=@p1",key.Item1,key.Item2))
                .ToDictionary(x=>x.Long("slot_no").ToString("D2"));
            cache.Add(key,configs);
        }
        var data=row.Pick("meterId","groupKey","quality");
        data["observedAt"]=row.Wire("observed_at");
        var local=row.Json<JsonObject>("local_values");
        if(!external||row["interval_start_at"]!=null&&row["interval_end_at"]!=null)
        {
            data["intervalStartAt"]=row.Wire("interval_start_at");
            data["intervalEndAt"]=row.Wire("interval_end_at");
        }
        if(external)
        {
            data["values"]=local.Where(p=>configs.ContainsKey(p.Key)&&p.Value?.GetValueKind()==JsonValueKind.Number)
                .ToDictionary(p=>configs[p.Key].Text("metric_key")!,p=>p.Value);
        }
        else
        {
            data["id"]=row.Text("id");data["remark"]=row.Text("remark");data["reviewMark"]=row.Text("review_mark");
            data["createdAt"]=row.Wire("created_at");data["updatedAt"]=row.Wire("updated_at");
            data["values"]=local.Where(p=>configs.ContainsKey(p.Key)).Select(p=>{
                var value=configs[p.Key].Pick("metricKey","nameZh","nameEn","unit","measurementMode");value["value"]=p.Value;return value;
            }).ToList();
        }
        return data;
    }
    internal async Task<object?> Read(Input input,ObservationProfile profile)
    {
        var n=input.Op.Number;var q=input.Query;
        var cache=new Dictionary<(string,string),Dictionary<string,Row>>();
        string? meter=q.Get("meterId"),group=q.Get("groupKey");
        if(n==43&&meter=="")meter=null;
        var where="1=1";var args=new List<object>();
        string Bind(object x){args.Add(x);return "@p"+(args.Count-1);}
        if(!input.Op.Public)
        {
            var scope=await Scope(profile,input,meter);
            if(n==51)
            {
                var id=long.Parse(q["identity"]);
                var row=await One($"SELECT * FROM {Sample} WHERE id=@p0 FOR UPDATE",id)??throw Invalid.Missing();
                if(!scope.Contains(row.Text("meter_id")!))throw Invalid.Missing();
                var changes=input.Body.Data();
                if(changes.Any(p=>!Equals(row[JsonNamingPolicy.SnakeCaseLower.ConvertName(p.Key)],p.Value)))
                {
                    changes["updatedAt"]=await Now();
                    await Update(Sample,changes,"id=@p0",id);
                    row=(await One($"SELECT * FROM {Sample} WHERE id=@p0 FOR UPDATE",id))!;
                }
                return await SampleData(row,false,cache);
            }
            where=scope.Count==0?"1=0":"s.meter_id IN ("+string.Join(",",scope.Select(Bind))+")";
        }
        else if(meter!=null)where+=" AND s.meter_id="+Bind(Id(meter));
        if(group!=null&&(input.Op.Public||n==47||group!=""))where+=" AND s.group_key="+Bind(input.Op.Public?Id(group):group);
        DateTime? start=q.Get("from") is {} a&&(a!=""||n is not (43 or 49))?Time(a):null;
        DateTime? end=q.Get("to") is {} b&&(b!=""||n is not (43 or 49))?Time(b):null;
        if(start>end||start!=null&&start==end&&n is 47 or 50)throw new Invalid("invalid_time_range");
        if(n==50)
        {
            var config=await One($"SELECT * FROM {Metric} WHERE {MetricKey}",meter,group,q["metricKey"])??throw Invalid.Missing();
            var window=config.Text("measurement_mode")=="interval"?"interval_start_at<@p3 AND interval_end_at>@p2":"observed_at BETWEEN @p2 AND @p3";
            var samples=await Rows($"SELECT * FROM {Sample} WHERE meter_id=@p0 AND group_key=@p1 AND {window} ORDER BY observed_at,id",meter,group,start,end);
            return Statistics(config,samples,null,start!.Value,end!.Value);
        }
        if(start!=null)where+=" AND s.observed_at>="+Bind(start.Value);
        if(end!=null)where+=" AND s.observed_at<="+Bind(end.Value);
        if(n==47)
        {
            where+=$" AND EXISTS(SELECT 1 FROM {Metric} c WHERE c.meter_id=s.meter_id AND c.group_key=s.group_key"+
                (q.Get("metricKey") is {} metric?" AND c.metric_key="+Bind(metric):"")+")";
            var r=await One($"SELECT * FROM {Sample} s WHERE {where} ORDER BY s.observed_at DESC,s.id DESC LIMIT 1",[..args]);
            return r==null?null:new {meterId=r.Text("meter_id"),groupKey=r.Text("group_key"),observedAt=r.Wire("observed_at")};
        }
        var items=new List<Row>();var page=input.Page;var pageSize=input.Size;
        long total=0;List<Row> rows;
        if(n==52)
            rows=await Rows($"SELECT * FROM (SELECT s.*,ROW_NUMBER() OVER(PARTITION BY meter_id,group_key ORDER BY observed_at DESC,id DESC) AS rn FROM {Sample} s WHERE {where}) t WHERE rn=1 ORDER BY meter_id,group_key",[..args]);
        else
        {
            total=(await One($"SELECT COUNT(*) AS n FROM {Sample} s WHERE {where}",[..args]))!.Long("n");
            rows=await Rows($"SELECT * FROM {Sample} s WHERE {where} ORDER BY observed_at DESC,id DESC LIMIT "+Bind(pageSize)+" OFFSET "+Bind((page-1L)*pageSize),[..args]);
        }
        foreach(var row in rows)items.Add(await SampleData(row,input.Op.Public,cache));
        return n==52?new {items}:new {items,total,page,pageSize,totalPages=(total+pageSize-1)/pageSize};
    }
}

// 指标首次使用后冻结计量语义。曲线按旧版单表计及新版逐项表计投影。
using AIIS.Backend.app.Observation;
using System.Text.Json;
using System.Text.Json.Nodes;
using static AIIS.Backend.app.Energy.Values;
namespace AIIS.Backend.app.Energy;
internal sealed partial class EnergyStore
{
    private const string MetricKey="meter_id=@p0 AND group_key=@p1 AND metric_key=@p2";
    private static Row MetricData(Row r)
    {
        var d=r.Pick("meterId","groupKey","metricKey","slotNo","nameZh","nameEn","valueType","quantityKey","measurementMode","unit","decimals","listOrder");
        d["enabled"]=r.Flag("enabled");d["listVisible"]=r.Flag("list_visible");d["rules"]=r.Json<JsonObject>("rules");d["firstUsedAt"]=r.Wire("first_used_at",true);
        return d;
    }
    private static void Rules(JsonObject rules)
    {
        rules.Only("maxGapSeconds","continuityConfirmed");
        if(rules.ContainsKey("continuityConfirmed")&&rules["continuityConfirmed"]?.GetValueKind() is not (JsonValueKind.True or JsonValueKind.False)||
            rules.ContainsKey("maxGapSeconds")&&(rules["maxGapSeconds"] is not JsonValue v||!v.TryGetValue<long>(out var n)||n<=0))throw new Invalid();
    }
    internal async Task<object> Metrics(Input input,ObservationProfile profile)
    {
        var n=input.Op.Number;var q=input.Query;var b=input.Body;
        var meter=q.Get("meterId")??q.Get("meter_id")??b.Opt("meterId");
        var group=q.Get("groupKey")??q.Get("group_key")??b.Opt("groupKey");
        if(n==42)
        {
            Id(meter);Id(group);
            await EnabledSource(q["sourceKey"],false);
            List<Row> rows=(await Catalog(profile)).ContainsKey(meter!)?await Rows($"SELECT * FROM {Metric} WHERE meter_id=@p0 AND group_key=@p1 AND enabled ORDER BY metric_key",meter,group):[];
            return new {definitions=rows.Select(r=>r.Pick("metricKey","valueType","quantityKey","measurementMode","unit"))};
        }
        var scope=await Scope(profile,input,meter);
        if(n is 26 or 46)
        {
            var rows=await Rows($"SELECT * FROM {Metric} ORDER BY meter_id,group_key,slot_no,metric_key");
            return rows.Where(r=>scope.Contains(r.Text("meter_id")!)&&(group==null||r.Text("group_key")==group)).Select(MetricData);
        }
        var key=Id(q.Get("metricKey")??q.Get("metric_key")??b.Str("metricKey"));
        Id(group);Id(meter);
        if(b.ContainsKey("rules"))Rules(b["rules"].Object());
        if(n==39)
        {
            Id(b.Str("quantityKey"));
            if(!b.ContainsKey("rules"))b["rules"]=new JsonObject();
            await RequireGroup(group!);
            await Insert(Metric,b.Data());
        }
        else
        {
            var row=await One($"SELECT * FROM {Metric} WHERE {MetricKey} FOR UPDATE",meter,group,key)??throw Invalid.Missing();
            if(b.Count==0||b.Any(p=>p.Value==null&&p.Key is not ("unit" or "decimals" or "listOrder")))throw new Invalid();
            if(row["first_used_at"]!=null)
                foreach(var field in new[]{"slotNo","valueType","quantityKey","measurementMode","unit"})
                    if(b.ContainsKey(field)&&b[field]?.ToString()!=row.Text(JsonNamingPolicy.SnakeCaseLower.ConvertName(field)))throw new Invalid("metric_in_use",409);
            await Update(Metric,b.Data(),MetricKey,meter,group,key);
        }
        return MetricData((await One($"SELECT * FROM {Metric} WHERE {MetricKey} FOR UPDATE",meter,group,key))!);
    }
    private static HashSet<string> Bound(JsonArray series)=>series.Select(x=>x.Object().Str("meterId")).ToHashSet();
    private static Row Project(Row row,bool v2)
    {
        var data=row.Pick("curveGroupKey","titleZh","titleEn","groupKey","sortOrder");
        data["enabled"]=row.Flag("enabled");
        var series=row.Json<JsonArray>("series");
        if(!v2)
        {
            data["meterId"]=Bound(series).Single();
            foreach(var item in series)item.Object().Remove("meterId");
        }
        data["series"]=series;
        return data;
    }
    internal async Task<object> Curves(Input input,ObservationProfile profile)
    {
        int n=input.Op.Number;
        var v2=n is 24 or 29 or 37 or 45;
        var scope=await Scope(profile,input);
        if(input.Op.Method=="GET")
        {
            var selected=input.Query.Get("meterId");
            if(selected!=null&&!scope.Contains(selected))throw Invalid.Denied();
            var rows=await Rows($"SELECT * FROM {Curve}"+(n is 44 or 45?" WHERE enabled":"")+" ORDER BY sort_order,curve_group_key");
            return rows.Where(r=>{
                var meters=Bound(r.Json<JsonArray>("series"));
                return meters.Count>0&&meters.IsSubsetOf(scope)&&(selected==null||meters.Contains(selected))&&(v2||meters.Count==1);
            }).Select(r=>Project(r,v2)).ToList();
        }
        var b=input.Body;var add=input.Op.Method=="POST";
        if(b.Count==0)throw new Invalid();
        var key=Id(add?b.Str("curveGroupKey"):input.Query["curveGroupKey"]);
        var prev=new HashSet<string>();string? oldGroup=null;
        if(!add)
        {
            var old=await One($"SELECT * FROM {Curve} WHERE curve_group_key=@p0 FOR UPDATE",key)??throw Invalid.Missing();
            prev=Bound(old.Json<JsonArray>("series"));oldGroup=old.Text("group_key");
            if(v2&&!prev.IsSubsetOf(scope)||!v2&&prev.Count!=1)throw Invalid.Missing();
            if(!prev.IsSubsetOf(scope))throw Invalid.Denied();
            foreach(var (name,value) in Project(old,v2))if(name!="curveGroupKey"&&!b.ContainsKey(name))b[name]=JsonSerializer.SerializeToNode(value);
        }
        foreach(var t in new[]{"titleZh","titleEn"})b[t]=b.Str(t).Trim();
        if(b.Str("titleZh")==""&&b.Str("titleEn")=="")throw new Invalid();
        var group=Id(b.Str("groupKey"));var series=b["series"].Array();
        if(!v2)
        {
            var meter=Id(b.Str("meterId"));b.Remove("meterId");
            foreach(var item in series)item.Object()["meterId"]=meter;
        }
        var bound=Bound(series);
        if(!bound.IsSubsetOf(scope))throw Invalid.Denied();
        var entries=series.Select(x=>x.Object()).Select(x=>(Meter:Id(x.Str("meterId")),Key:Id(x.Str("metricKey")),On:x["enabled"]!.GetValue<bool>())).ToList();
        if(!entries.Any(e=>e.On)||entries.DistinctBy(e=>(e.Meter,e.Key)).Count()!=entries.Count)throw new Invalid("curve_items");
        if(oldGroup!=group||!bound.IsSubsetOf(prev))await RequireGroup(group);
        var units=new HashSet<(string?,string)>();var modes=new HashSet<string?>();
        foreach(var e in entries.OrderBy(x=>x.Meter,StringComparer.Ordinal).ThenBy(x=>x.Key,StringComparer.Ordinal))
        {
            var r=await One($"SELECT * FROM {Metric} WHERE {MetricKey} FOR UPDATE",e.Meter,group,e.Key);
            if(r?.Text("value_type")!="number")throw new Invalid("curve_items");
            if(e.On){units.Add((r.Text("quantity_key"),r.Text("unit")??""));modes.Add(r.Text("measurement_mode"));}
        }
        if(units.Count!=1)throw new Invalid("curve_units");
        if(bound.Count>1&&modes.Count!=1)throw new Invalid("curve_measurement_modes");
        if(add)await Insert(Curve,b.Data());
        else await Update(Curve,b.Data(),"curve_group_key=@p0",key);
        return Project((await One($"SELECT * FROM {Curve} WHERE curve_group_key=@p0 FOR UPDATE",key))!,v2);
    }
}

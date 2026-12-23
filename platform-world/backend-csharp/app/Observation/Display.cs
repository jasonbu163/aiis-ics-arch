// 卡片与曲线使用真实快照、历史采样及配置映射，缺值与未采样分开。
using System.Text.Json.Nodes;
namespace AIIS.Backend.app.Observation;

internal sealed partial class ObservationService
{
    private string Label(JsonObject row,string key="name")=>Key(row,key+(input.English?"En":"Zh"));
    private async Task<object> LatestCards(string equipmentId,string? task,bool registered,Dictionary<(string,string),JsonObject> maps)
    {
        var rows=await Rows($"SELECT task_no,observed_at,quality,local_values FROM {Latest} WHERE equipment_id=@p0 AND (@p1 IS NULL OR task_no=@p1) ORDER BY observed_at DESC,task_no",equipmentId,task);
        var sample=rows.FirstOrDefault();
        var tied=rows.Count>1&&Key(rows[0],"observedAt")==Key(rows[1],"observedAt");
        if(Op==78)return new{equipmentId,mostRecentTaskNo=sample?["taskNo"],tied,tasks=rows.Select(x=>Pick(x,"taskNo","observedAt"))};
        var page=Need("pageKey");
        if(page is not("production" or "cleaning" or "temperature" or "drive"))throw new ObservationError();
        if(task!=null&&sample==null)throw new ObservationError("not_found",404);
        var seconds=registered?60:profile.Devices[equipmentId]["staleAfterSeconds"]!.GetValue<int>();
        var stale=sample!=null&&await Now()-Stamp(Key(sample,"observedAt"))>TimeSpan.FromSeconds(seconds);
        var metrics=(await Rows($"SELECT m.* FROM {Metrics} m JOIN {Groups} g ON m.source_group_key=g.group_key WHERE g.enabled=1")).ToDictionary(x=>Key(x,"metricKey"));
        var values=sample==null?[]:Values(sample,maps).ToDictionary(x=>Key(x.Item2,"metricKey"),x=>x.Item3);
        List<object> cards=[];
        foreach(var config in await Rows($"SELECT * FROM {Cards} WHERE page_key=@p0 AND enabled=1 ORDER BY sort_order,card_key",page))
        {
            List<object> items=[];
            foreach(var entry in config["items"]!.AsArray())
            {
                var metricKey=Key(entry!,"metricKey");
                if(!On(entry!)||!metrics.TryGetValue(metricKey,out var m))continue;
                var present=values.TryGetValue(metricKey,out var value);
                items.Add(new{metricKey,label=Label(m),value,valueType=m["valueType"],unit=m["unit"],decimals=m["decimals"],
                    sourceGroupKey=m["sourceGroupKey"],observedAt=sample?["observedAt"],dataState=present?stale?"stale":"fresh":"missing",quality=sample?["quality"]});
            }
            if(items.Count>0)cards.Add(new{cardKey=config["cardKey"],title=Label(config,"title"),items});
        }
        return new{equipmentId,taskNo=sample?["taskNo"],taskState=sample==null?"none":"sampled",tied,observedAt=sample?["observedAt"],cards};
    }

    private async Task<object> HistoryCurves(string scope,string where,List<object?> args,Dictionary<(string,string),JsonObject> maps)
    {
        var category=Need("category");
        if(category is not("temperature" or "drive" or "cleaning"))throw new ObservationError();
        var metrics=maps.Values.Where(m=>Key(m,"valueType")=="number").ToDictionary(m=>Key(m,"metricKey"));
        var visible=(await Rows($"SELECT * FROM {Groups} WHERE enabled=1")).ToDictionary(x=>Key(x,"groupKey"));
        List<(JsonObject config,JsonNode item,JsonObject metric)> definitions=[];
        foreach(var config in await Rows($"SELECT * FROM {Curves} WHERE category=@p0 AND enabled=1 ORDER BY sort_order,curve_group_key",category))
            foreach(var item in config["series"]!.AsArray())
                if(On(item!)&&metrics.TryGetValue(Key(item!,"metricKey"),out var m)&&visible.ContainsKey(Key(m,"groupKey")))
                    definitions.Add((config,item!,m));
        if(Op is 136 or 137)
        {
            var hasCurves=definitions.Count!=0;
            object? anchor=null;
            List<JsonObject> recentTasks=[];
            if(hasCurves)
            {
                var paths=definitions.Select(x=>PathOf(Key(x.metric,"groupKey"),Slot(x.metric))).Distinct().ToArray();
                string Numeric(int start)=>" AND ("+string.Join(" OR ",paths.Select((_,i)=>$"JSON_TYPE(JSON_EXTRACT(local_values,@p{start+i})) IN ('INTEGER','DOUBLE','DECIMAL')"))+")";
                const string order=" ORDER BY observed_at DESC,id DESC LIMIT ";
                var row=await One($"SELECT equipment_id,task_no,observed_at FROM {History} WHERE {where}"+Numeric(args.Count)+order+"1",[..args,..paths]);
                if(row!=null)
                {
                    var id=Key(row,"equipmentId");var stamp=Key(row,"observedAt");
                    anchor=new{equipmentId=id,taskNo=row["taskNo"],observedAt=stamp,from=Wire(Stamp(stamp).AddHours(-8)),to=stamp};
                    recentTasks=(await Rows($"SELECT task_no,observed_at FROM {History} WHERE equipment_id=@p0"+Numeric(1)+order+"100",[id,..paths])).DistinctBy(x=>Key(x,"taskNo")).ToList();
                }
            }
            return new{anchor,recentTasks,hasCurves};
        }
        if(Need("from")==""||Need("to")=="")throw new ObservationError();
        where+=Range(args);
        var rows=definitions.Count==0?[]:await Rows($"SELECT id,observed_at,local_values FROM {History} WHERE {where} ORDER BY observed_at,id",args.ToArray());
        var equipmentId=Need("equipmentId");
        List<object> groups=[];
        foreach(var current in definitions.GroupBy(x=>x.config))
        {
            List<object> series=[];
            foreach(var (_,item,m) in current)
            {
                var groupKey=Key(m,"groupKey");var slot=Slot(m);
                var points=rows.Select(row=>{
                    var values=row["localValues"]![groupKey]?.AsObject();
                    return new{recordId=Key(row,"id"),observedAt=row["observedAt"],present=values?.ContainsKey(slot)==true,value=values?[slot]};
                });
                var rule=profile.Document["historyRules"]!.AsArray().FirstOrDefault(x=>Key(x!,"equipmentId")==equipmentId&&Key(x!,"groupKey")==groupKey);
                series.Add(new{groupKey,groupLabel=Label(visible[groupKey]),metricKey=m["metricKey"],label=Label(m),points,
                    lineStyle=item["lineStyle"]?.ToString()??"solid",intervalSeconds=rule?["intervalSeconds"]});
            }
            groups.Add(new{curveGroupKey=current.Key["curveGroupKey"],title=Label(current.Key,"title"),unit=current.Last().metric["unit"],series});
        }
        return new{equipmentId,taskNo=Q("taskNo"),groups};
    }
}

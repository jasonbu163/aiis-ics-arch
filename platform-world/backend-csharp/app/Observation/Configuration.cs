// 配置按固定模型列写入，历史已用槽位与曲线约束在同一事务中核验。
using System.Text.Json.Nodes;
using System.Text.Json;
namespace AIIS.Backend.app.Observation;

internal sealed partial class ObservationService
{
    private static readonly Dictionary<string,string[]> Columns=new()
    {
        [Groups]=["groupKey","category","nameZh","nameEn","enabled","sortOrder"],
        [Metrics]=["metricKey","sourceGroupKey","category","nameZh","nameEn","valueType","unit","decimals"],
        [Slots]=["target","groupKey","slotNo","metricKey","enabled","listVisible","listOrder"],
        [Cards]=["cardKey","pageKey","titleZh","titleEn","enabled","sortOrder","items"],
        [Curves]=["curveGroupKey","category","titleZh","titleEn","enabled","sortOrder","series"]
    };
    private static string Col(string key)=>"`"+JsonNamingPolicy.SnakeCaseLower.ConvertName(key)+"`";
    private static object? Value(JsonNode? node)=>node?.GetValueKind() switch
    {
        null=>null,JsonValueKind.True=>true,JsonValueKind.False=>false,JsonValueKind.Number=>long.Parse(node.ToString()),
        JsonValueKind.String=>node.ToString(),_=>node.ToJsonString()
    };
    private async Task<object> Config()
    {
        switch(Op)
        {
            case 70:return await Rows($"SELECT * FROM {Cards} WHERE @p0 IS NULL OR page_key=@p0 ORDER BY sort_order,card_key",Q("pageKey") is ""?null:Q("pageKey"));
            case 73:return await Rows($"SELECT * FROM {Metrics} ORDER BY metric_key");
            case 74:return await Rows($"SELECT * FROM {Groups} ORDER BY sort_order,group_key");
            case 75:
                var target=Q("target");var group=Q("groupKey");
                if(target is not(null or "latest" or "history"))throw new ObservationError();
                if(group!=null)Identifier(group);
                var items=await Rows($"SELECT * FROM {Slots} WHERE (@p0 IS NULL OR target=@p0) AND (@p1 IS NULL OR group_key=@p1) ORDER BY target,group_key,slot_no",target,group);
                return new{items,remaining=target!=null&&group!=null?100-items.Count:(int?)null};
            case 76:return new{target=Need("target"),items=await Rows($"SELECT s.*,m.* FROM {Slots} s JOIN {Metrics} m ON m.metric_key=s.metric_key WHERE s.target=@p0 ORDER BY s.list_order IS NULL,s.list_order,s.group_key,s.metric_key",Need("target"))};
            case 133:
                var curves=await Rows($"SELECT * FROM {Curves} WHERE @p0 IS NULL OR category=@p0 ORDER BY sort_order,curve_group_key",Q("category") is ""?null:Q("category"));
                foreach(var curve in curves)Styles(curve,null);
                return curves;
        }
        var table=Op switch{81 or 86=>Cards,82 or 87=>Metrics,83 or 88=>Groups,84 or 89=>Slots,142 or 143=>Curves,_=>throw new ObservationError()};
        var create=Op is 86 or 87 or 88 or 89 or 143;
        var names=Columns[table];
        var ids=names.Take(table==Slots?3:1).ToArray();
        var args=ids.Select(k=>create?Value(Body[k]):Need(table switch{Metrics=>"metric_key",Slots=>JsonNamingPolicy.SnakeCaseLower.ConvertName(k),_=>"key"})).ToArray();
        string where=string.Join(" AND ",ids.Select((k,i)=>Col(k)+"=@p"+i));
        var query=$"SELECT * FROM {table} WHERE {where}";
        JsonObject? old=create?null:await One(query+" FOR UPDATE",args)??throw new ObservationError("not_found",404);
        if(!create&&Body.Count==0&&table is Groups or Slots)throw new ObservationError();
        if(Body.Any(p=>p.Value==null&&p.Key is not("decimals" or "unit" or "listOrder")))throw new ObservationError();
        var row=Merge(old??[],Body);
        if(table==Curves)Styles(row,old);
        if(table is Curves or Cards)await Display(row,table==Curves);
        if(table==Metrics||table==Groups)await ValidateMetric(row,old,table);
        if(table==Slots&&create&&await One($"SELECT metric_key FROM {Metrics} WHERE metric_key=@p0 AND source_group_key=@p1 FOR SHARE",Key(row,"metricKey"),Key(row,"groupKey"))==null)
            throw new ObservationError("metric_scope");
        // 已迁移的存量槽位表没有 list_visible 数据库默认值，按 ORM 新建默认值显式赋值。
        if(table==Slots&&create)row["listVisible"]=false;
        var fields=names.Where(k=>Body.ContainsKey(k)||table==Slots&&create&&k=="listVisible").ToArray();
        var values=fields.Select(k=>Value(row[k])).ToArray();
        if(create)await Exec($"INSERT INTO {table} ({string.Join(",",fields.Select(Col))}) VALUES ({string.Join(",",fields.Select((_,i)=>"@p"+i))})",values);
        else if(fields.Length>0)await Exec($"UPDATE {table} SET {string.Join(",",fields.Select((k,i)=>Col(k)+"=@p"+(i+args.Length)))} WHERE {where}",[..args,..values]);
        return (await One(query,args))!;
    }

    private static void Styles(JsonObject row,JsonObject? old)
    {
        foreach(var item in row["series"]!.AsArray())
            item!["lineStyle"]??=old?["series"]?.AsArray().FirstOrDefault(x=>Key(x!,"metricKey")==Key(item,"metricKey"))?["lineStyle"]?.ToString()??"solid";
    }

    private async Task Display(JsonObject row,bool curve)
    {
        var items=row[curve?"series":"items"]!.AsArray();
        var keys=items.Select(x=>Key(x!,"metricKey")).ToHashSet();
        if(keys.Count!=items.Count||!curve&&items.Count(x=>On(x!))>10)throw new ObservationError("display_items");
        HashSet<string?> units=[];
        foreach(var key in keys.Order(StringComparer.Ordinal))
        {
            var metric=await One($"SELECT * FROM {Metrics} WHERE metric_key=@p0"+(curve?" FOR UPDATE":""),key)??throw new ObservationError("display_items");
            if(!curve)continue;
            if(Key(metric,"category")!=Key(row,"category")||Key(metric,"valueType")!="number")throw new ObservationError("curve_items");
            if(items.Any(x=>Key(x!,"metricKey")==key&&On(x!)))units.Add(metric["unit"]?.ToString());
        }
        if(units.Count>1)throw new ObservationError("curve_units");
    }

    private async Task ValidateMetric(JsonObject row,JsonObject? old,string table)
    {
        var group=Identifier(Key(row,table==Groups?"groupKey":"sourceGroupKey"));
        if(table==Metrics)
        {
            Identifier(Key(row,"metricKey"));Identifier(Key(row,"category"));
            if(old==null&&await One($"SELECT group_key FROM {Groups} WHERE group_key=@p0 AND category=@p1",group,Key(row,"category"))==null)
                throw new ObservationError("metric_scope");
        }
        if(old==null)return;
        bool Changed(string k)=>!JsonNode.DeepEquals(old[k],row[k]);
        if(table==Groups?!Changed("category"):!Changed("valueType")&&!Changed("unit"))return;
        var keys=table==Groups?(await Rows($"SELECT metric_key FROM {Metrics} WHERE source_group_key=@p0 ORDER BY metric_key FOR UPDATE",group)).Select(x=>Key(x,"metricKey")).ToHashSet():new HashSet<string>{Key(row,"metricKey")};
        foreach(var key in keys)
            if(await One($"SELECT metric_key FROM {Slots} WHERE metric_key=@p0 AND first_used_at IS NOT NULL LIMIT 1 FOR UPDATE",key)!=null)
                throw new ObservationError("metric_in_use",409);
        foreach(var curve in await Rows($"SELECT * FROM {Curves} FOR UPDATE"))
        {
            var series=curve["series"]!.AsArray();
            if(!series.Any(x=>keys.Contains(Key(x!,"metricKey"))))continue;
            if(table==Groups)throw new ObservationError("metric_in_use",409);
            if(Changed("valueType")&&Key(row,"valueType")!="number")throw new ObservationError("curve_items",409);
            if(Changed("unit")&&On(curve)&&series.Any(x=>On(x!)&&keys.Contains(Key(x!,"metricKey"))))
                foreach(var other in series.Where(x=>On(x!)&&!keys.Contains(Key(x!,"metricKey"))))
                    if(!JsonNode.DeepEquals((await One($"SELECT unit FROM {Metrics} WHERE metric_key=@p0",Key(other!,"metricKey")))?["unit"],row["unit"]))
                        throw new ObservationError("curve_units");
        }
        if(table==Groups)await Exec($"UPDATE {Metrics} SET category=@p0 WHERE source_group_key=@p1",Key(row,"category"),group);
    }
}

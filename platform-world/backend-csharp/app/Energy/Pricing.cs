// 项目按键顺序加锁，再锁小时元数据；未提供的分项与备注保持不变。
using System.Globalization;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using MySql.Data.MySqlClient;
using static AIIS.Backend.app.Energy.Values;
namespace AIIS.Backend.app.Energy;

internal sealed partial class EnergyStore
{
    private const string Items="energy_price_items",Hours="energy_price_hour_meta",Prices="energy_price_item_hours";
    private static Invalid PriceError(string reason,int status=422)=>new("energy.pricing_"+reason,status);
    internal static decimal Exact(string raw)
    {
        var match=Regex.Match(raw,@"\A([+-]?)([0-9]*)(?:\.([0-9]*))?(?:[Ee]([+-]?[0-9]+))?\z");
        var digits=match.Groups[2].Value+match.Groups[3].Value;
        if(!match.Success||digits.Length==0)throw new Invalid("invalid_price");
        digits=digits.TrimStart('0');
        if(digits.Length==0)return 0m;
        if(match.Groups[1].Value=="-"||!int.TryParse(match.Groups[4].Success?match.Groups[4].Value:"0",out var exponent))throw new Invalid("invalid_price");
        long scale=(long)match.Groups[3].Value.Length-exponent;
        if(digits.Length-scale>6)throw new Invalid("invalid_price");
        if(scale-(digits.Length-digits.TrimEnd('0').Length)>4)throw new Invalid("invalid_price_precision");
        if(!decimal.TryParse(raw,NumberStyles.Float,CultureInfo.InvariantCulture,out var n)||n>999999.9999m)throw new Invalid("invalid_price");
        return n;
    }
    private static Row Item(Row r)
    {
        var data=r.Pick("itemKey","nameZh","nameEn","sortOrder");
        data["unit"]=r.Text("unit")??"";data["enabled"]=r.Flag("enabled");return data;
    }
    private static Row Value(Row r)=>new()
    {
        ["price"]=r["price"],["remark"]=r.Text("remark"),["observedAt"]=r.Wire("observed_at",true),
        ["updatedAt"]=r.Wire("updated_at",true),["operator"]=r.Text("operator")
    };
    private static object Hour(IEnumerable<Row> rows)
    {
        var first=rows.First();
        return new {hourStart=first.Wire("hour_start",true),remark=first.Text("hour_remark"),values=rows.ToDictionary(r=>r.Text("item_key")!,Value)};
    }
    private async Task<object> SaveItem(Input input)
    {
        var b=input.Body;var add=input.Op.Number==62;
        var key=add?b.Str("itemKey"):input.Query["itemKey"].Trim();
        var values=b.Data();
        if(add)
        {
            if(b["nameZh"]==null&&b["nameEn"]==null)throw Input.Validation("value_error","Value error, pricing_name_required",["body"],b);
            try{await Insert(Items,values);}
            catch(MySqlException ex)when(ex.Number==1062){throw PriceError("item_exists",409);}
        }
        else
        {
            var row=await One($"SELECT * FROM {Items} WHERE item_key=@p0 FOR UPDATE",key)??throw PriceError("item_missing");
            if(values.Any(x=>x.Key is "enabled" or "sortOrder"&&x.Value==null)||
                values.GetValueOrDefault("nameZh",row["name_zh"])==null&&values.GetValueOrDefault("nameEn",row["name_en"])==null)throw PriceError("item_invalid");
            if(b.Opt("unit") is {} unit&&unit!=row.Text("unit")&&await One($"SELECT item_key FROM {Prices} WHERE item_key=@p0 LIMIT 1 FOR UPDATE",key)!=null)
                throw PriceError("unit_in_use");
            await Update(Items,values,"item_key=@p0",key);
        }
        return Item((await One($"SELECT * FROM {Items} WHERE item_key=@p0 FOR UPDATE",key))!);
    }
    private static string? Remark(JsonObject b,int max)
    {
        var text=b.Opt("remark");
        if(text?.EnumerateRunes().Count()>max)throw new Invalid();
        return string.IsNullOrEmpty(text)?null:text;
    }
    private async Task<object> SaveHour(Input input,DateTime now)
    {
        var b=input.Body;
        var observed=b.Opt("observedAt") is {} raw?Time(raw,price:true):now;
        if(observed>now)throw Input.Validation("value_error","future_observed_at",["body","observedAt"],observed.AddHours(-8).ToString("yyyy-MM-dd'T'HH:mm:ss.FFFFFF")+ "+00:00");
        var hour=new DateTime(observed.Year,observed.Month,observed.Day,observed.Hour,0,0);
        var items=new SortedDictionary<string,(decimal Price,string? Remark,bool Provided)>(StringComparer.Ordinal);
        foreach(var (field,v) in b["items"].Object())
        {
            var key=field.Trim();
            if(key.Length==0||key.EnumerateRunes().Count()>128||items.ContainsKey(key))throw new Invalid();
            var item=v.Object();item.Only("price","remark");
            decimal price;
            try{price=Exact(item["price"]?.ToString()??"");}
            catch(Invalid ex){throw Input.Validation("value_error","Value error, "+ex.Message,["body","items",key,"price"],item["price"]);}
            items.Add(key,(price,Remark(item,500),item.ContainsKey("remark")));
        }
        if(items.Count==0)throw new Invalid();
        var names=string.Join(",",items.Keys.Select((_,i)=>"@p"+i));
        var locked=await Rows($"SELECT * FROM {Items} WHERE item_key IN ({names}) ORDER BY item_key FOR UPDATE",[..items.Keys]);
        if(locked.Count!=items.Count)throw PriceError("item_missing");
        if(locked.Any(r=>!r.Flag("enabled")))throw PriceError("item_disabled");
        await Execute($"INSERT INTO {Hours}(hour_start) VALUES(@p0) ON DUPLICATE KEY UPDATE hour_start=hour_start",hour);
        var saved=await Now();
        if(b.ContainsKey("remark"))await Execute($"UPDATE {Hours} SET remark=@p0,updated_at=@p1 WHERE hour_start=@p2",Remark(b,2000),saved,hour);
        foreach(var (key,v) in items)
            await Execute($"INSERT INTO {Prices}(item_key,hour_start,price,remark,observed_at,operator,created_at,updated_at) VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p6) "+
                "ON DUPLICATE KEY UPDATE price=@p2,observed_at=@p4,operator=@p5,updated_at=@p6"+(v.Provided?",remark=@p3":""),key,hour,v.Price,v.Remark,observed,input.Actor,saved);
        return Hour(await Rows($"SELECT h.remark AS hour_remark,p.* FROM {Hours} h JOIN {Prices} p USING(hour_start) WHERE h.hour_start=@p{items.Count} AND p.item_key IN ({names}) FOR UPDATE",[..items.Keys,hour]));
    }
    private async Task<object> HourList(Input input)
    {
        var args=new List<object>();var filter="1=1";
        if(input.Query.Get("date") is {} raw)
        {
            if(!DateTime.TryParseExact(raw,"yyyy-MM-dd",CultureInfo.InvariantCulture,DateTimeStyles.None,out var date))
                throw Input.Validation("value_error","invalid_date",["query","date"],raw);
            args.Add(date);filter="hour_start>=@p0";
            if(date<DateTime.MaxValue.Date){args.Add(date.AddDays(1));filter+=" AND hour_start<@p1";}
        }
        var columns=await Rows($"SELECT * FROM {Items} i WHERE i.enabled OR EXISTS(SELECT 1 FROM {Prices} p WHERE p.item_key=i.item_key AND {filter}) ORDER BY sort_order,item_key",[..args]);
        var total=(await One($"SELECT COUNT(*) AS n FROM {Hours} WHERE {filter}",[..args]))!.Long("n");
        var page=input.Page;var pageSize=input.Size;
        var rows=await Rows($"SELECT h.remark AS hour_remark,p.* FROM (SELECT * FROM {Hours} WHERE {filter} ORDER BY hour_start DESC LIMIT @p{args.Count} OFFSET @p{args.Count+1}) h "+
            $"JOIN {Prices} p USING(hour_start) ORDER BY h.hour_start DESC,p.item_key",[..args,pageSize,(page-1L)*pageSize]);
        return new {columns=columns.Select(Item),items=rows.GroupBy(r=>r.Time("hour_start")).Select(Hour),total,page,pageSize};
    }
    internal async Task<object> Pricing(Input input,DateTime now)
    {
        switch(input.Op.Number)
        {
            case 59:return (await Rows($"SELECT * FROM {Items} ORDER BY sort_order,item_key")).Select(Item);
            case 60:case 62:return await SaveItem(input);
            case 61:case 65:return await SaveHour(input,now);
            case 58:case 64:return await HourList(input);
        }
        var rows=await Rows($"SELECT i.item_key,i.name_zh,i.name_en,i.unit,p.price,p.remark,p.observed_at,p.updated_at,p.operator FROM {Items} i "+
            $"LEFT JOIN (SELECT item_key,MAX(hour_start) AS hour_start FROM {Prices} WHERE observed_at<=@p0 GROUP BY item_key) last_hour USING(item_key) "+
            $"LEFT JOIN {Prices} p ON p.item_key=i.item_key AND p.hour_start=last_hour.hour_start WHERE i.enabled ORDER BY i.sort_order,i.item_key",now);
        return rows.Select(r=>{
            var value=Value(r);
            value["itemKey"]=r.Text("item_key");value["nameZh"]=r.Text("name_zh");value["nameEn"]=r.Text("name_en");value["unit"]=r.Text("unit")??"";
            return value;
        });
    }
}

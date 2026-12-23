// 目录键、报文和时间边界。价格按精确十进制处理，能耗事实保留微秒。
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Globalization;
namespace AIIS.Backend.app.Energy;

internal sealed class Invalid(string key="invalid_request",int status=422,object? detail=null):Exception(key)
{
    internal int Status=>status;
    internal object? Detail=>detail;
    internal static Invalid Missing()=>new("not_found",404);
    internal static Invalid Conflict()=>new("configuration_conflict",409);
    internal static Invalid Denied()=>new("forbidden",403);
    internal static Invalid Unavailable()=>new("not_ready",503);
}
internal static class Values
{
    internal static string Id(string? s)
    {
        if(string.IsNullOrEmpty(s)||s.Trim()!=s||s.EnumerateRunes().Count()>64||s.EnumerateRunes().Any(c=>Rune.GetUnicodeCategory(c)
            is UnicodeCategory.Control or UnicodeCategory.Format or UnicodeCategory.PrivateUse or UnicodeCategory.OtherNotAssigned))throw new Invalid();
        return s;
    }
    internal static string TaskNumber(string? s)=>s!=null&&s.All(char.IsAscii)&&Regex.IsMatch(s.Trim().ToUpperInvariant(),@"\A[A-Z0-9_.-]{1,50}\z")?s.Trim().ToUpperInvariant():throw new Invalid("invalid_task");
    internal static string SourceKey(string? s)=>s!=null&&Regex.IsMatch(s,@"\A[A-Za-z0-9_.-]{1,64}\z")?s:throw new Invalid();
    internal static string Stamp(DateTime time,bool shortTime=false)=>time.ToString(shortTime&&time.Ticks%TimeSpan.TicksPerSecond==0?
        "yyyy-MM-dd'T'HH:mm:ss'+08:00'":"yyyy-MM-dd'T'HH:mm:ss.ffffff'+08:00'",CultureInfo.InvariantCulture);
    internal static DateTime Time(string? s,string reason="invalid_observed_at",bool price=false)
    {
        var m=Regex.Match(s??"",@"\A([0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2})(:[0-9]{2})?(?:\.([0-9]+))?(Z|[+-][0-9]{2}:[0-9]{2})\z");
        var fraction=m.Groups[3].Value; var offset=m.Groups[4].Value;
        if(!m.Success||!m.Groups[2].Success&&(!price||fraction!="")||fraction.Length>6&&(price||fraction.Skip(6).Any(c=>c!='0'))||
            !DateTime.TryParseExact(m.Groups[1].Value+(m.Groups[2].Success?m.Groups[2].Value:":00"),"yyyy-MM-dd'T'HH:mm:ss",CultureInfo.InvariantCulture,DateTimeStyles.None,out var local))throw new Invalid(reason);
        var minutes=0;
        if(offset!="Z")
        {
            var h=int.Parse(offset[1..3]);var mm=int.Parse(offset[4..]);
            if(h>23||mm>59)throw new Invalid(reason);
            minutes=(h*60+mm)*(offset[0]=='-'?-1:1);
        }
        try
        {
            var value=local.AddMinutes(480-minutes).AddTicks(int.Parse(fraction.PadRight(6,'0')[..6])*10);
            return value.Year<1000?throw new Invalid(reason):value;
        }
        catch(ArgumentOutOfRangeException){throw new Invalid(reason);}
    }
    internal static string Str(this JsonObject o,string key)=>o[key] is JsonValue v&&v.TryGetValue<string>(out var s)?s:throw new Invalid();
    internal static string? Opt(this JsonObject o,string key)=>o[key]==null?null:o.Str(key);
    internal static string? Get(this Dictionary<string,string> q,string key)=>q.GetValueOrDefault(key);
    internal static JsonObject Object(this JsonNode? node)=>node as JsonObject??throw new Invalid();
    internal static JsonArray Array(this JsonNode? node)=>node as JsonArray??throw new Invalid();
    internal static void Only(this JsonObject o,params string[] keys)
    {
        if(o.Any(x=>!keys.Contains(x.Key)))throw new Invalid();
    }
    internal static Row Data(this JsonObject body)
    {
        var row=new Row();
        foreach(var (key,v) in body)
            row[key]=v?.GetValueKind() switch
            {
                null=>null,JsonValueKind.String=>v.GetValue<string>(),JsonValueKind.Number=>v.GetValue<long>(),
                JsonValueKind.True=>true,JsonValueKind.False=>false,_=>v.ToJsonString()
            };
        return row;
    }
}

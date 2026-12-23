// 按请求共享已核验连接。参数化数据，标识符限模块内部映射。
using System.Data.Common;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Time;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.Observation;

internal sealed partial class ObservationService(SharedContext db,IConfiguration configuration,ILogger<ObservationService> logger)
{
    private const string Sources="observation_write_sources",Groups="observation_metric_groups",Metrics="observation_metric_configs",
        Slots="observation_metric_slot_bindings",Cards="equipment_card_configs",Curves="monitor_curve_group_configs",
        Latest="equipment_main",History="monitor_main",Receipts="observation_ingest_receipts";
    private ObservationInput input=null!;
    private ObservationProfile profile=null!;
    private CancellationToken ct;
    private string? Q(string key)=>input.Q(key);
    private string Need(string key)=>input.Need(key);
    private int Op=>input.Op;
    private JsonObject Body=>input.Body;
    private static string Wire(DateTime value)=>BusinessTime.Format(value).Insert(19,value.ToString(".ffffff",CultureInfo.InvariantCulture));
    private static string Key(JsonNode row,string name)=>row[name]!.ToString();
    private static bool On(JsonNode row,string key="enabled")=>row[key]?.GetValue<bool>()==true;
    private static string Slot(JsonNode row)=>Key(row,"slotNo").PadLeft(2,'0');
    private static JsonObject Pick(JsonObject row,params string[] keys)=>new(keys.Select(k=>KeyValuePair.Create(k,row[k]?.DeepClone())));
    private static JsonObject Merge(JsonObject row,JsonObject other)
    {
        var copy=row.DeepClone().AsObject();
        foreach(var (key,val) in other)copy[key]=val?.DeepClone();
        return copy;
    }
    internal static string Identifier(string key)
    {
        if(key.Trim()!=key||key.EnumerateRunes().Count() is <1 or >64||Regex.IsMatch(key,@"\p{C}"))throw new ObservationError();
        return key;
    }
    internal static string TaskNo(string task)
    {
        var value=task.Trim().ToUpperInvariant();
        if(task.Any(x=>x>127)||!Regex.IsMatch(value,@"\A[A-Z0-9_.-]{1,50}\z"))throw new ObservationError("invalid_task");
        return value;
    }
    internal static DateTime Stamp(string text)
    {
        var match=Regex.Match(text,@"\A(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(\.\d{1,6}0*)?(Z|[+-]\d\d:\d\d)\z");
        if(!match.Success||!DateTimeOffset.TryParse(match.Groups[1].Value+match.Groups[2].Value.TrimEnd('0').TrimEnd('.')+match.Groups[3].Value,
            CultureInfo.InvariantCulture,DateTimeStyles.None,out var instant))throw new ObservationError("invalid_observed_at");
        var value=BusinessTime.Shanghai(instant.UtcDateTime);
        return value.Year<1000?throw new ObservationError("invalid_observed_at"):value;
    }
    private async Task<DbCommand> Command(string sql,object?[] args)
    {
        var cmd=(await db.Open(ct)).CreateCommand();
        cmd.Transaction=db.Database.CurrentTransaction?.GetDbTransaction();
        cmd.CommandText=sql;
        for(int i=0;i<args.Length;i++)cmd.Parameters.Add(new MySqlParameter("@p"+i,args[i]??DBNull.Value));
        return cmd;
    }
    private async Task Exec(string sql,params object?[] args)
    {
        await using var cmd=await Command(sql,args);
        await cmd.ExecuteNonQueryAsync(ct);
    }
    private async Task<DateTime> Now()
    {
        await using var cmd=await Command("SELECT CURRENT_TIMESTAMP(6)",[]);
        return (DateTime)(await cmd.ExecuteScalarAsync(ct))!;
    }
    private async Task<List<JsonObject>> Rows(string sql,params object?[] args)
    {
        await using var cmd=await Command(sql,args);
        await using var reader=await cmd.ExecuteReaderAsync(ct);
        List<JsonObject> result=[];
        while(await reader.ReadAsync(ct))
        {
            JsonObject row=[];
            for(int i=0;i<reader.FieldCount;i++)
            {
                var key=Regex.Replace(reader.GetName(i),"_([a-z])",m=>m.Groups[1].Value.ToUpperInvariant());
                var value=reader.GetValue(i);
                row[key]=value switch
                {
                    DBNull=>null,DateTime date=>Wire(date),
                    _ when key is "enabled" or "listVisible"=>Convert.ToBoolean(value),
                    _ when key is "series" or "items" or "localValues" or "sourceRefs"=>JsonNode.Parse(value.ToString()!),
                    _=>JsonSerializer.SerializeToNode(value)
                };
            }
            result.Add(row);
        }
        return result;
    }
    private async Task<JsonObject?> One(string sql,params object?[] args)=>(await Rows(sql,args)).SingleOrDefault();

    internal async Task<object?> Run(ObservationInput request,CancellationToken cancel)
    {
        input=request;ct=cancel;
        profile=ObservationProfile.Load(configuration);
        await profile.VerifyTarget(db,ct);
        await using var tx=await db.Database.BeginTransactionAsync(ct);
        object? data=Op switch
        {
            66 or 79 or 85 or 90=>await Source(),
            70 or >=73 and <=76 or >=81 and <=84 or >=86 and <=89 or 133 or 142 or 143=>await Config(),
            144 or 145 or 146 or 147=>await Public(),
            _=>await Read()
        };
        try{await tx.CommitAsync(ct);}
        catch(MySqlException){throw new ObservationError("commit_unknown",503);}
        if(Op==147)logger.LogInformation("observation.registered_ingest {target} {source_key}",Body["target"],Body["sourceKey"]);
        return data;
    }
}

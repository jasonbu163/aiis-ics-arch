// 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
using System.Data.Common;
using System.Text.Json;
using System.Text;
namespace AIIS.Backend.app.Energy;

internal sealed partial class EnergyStore(DbConnection db, DbTransaction transaction, CancellationToken ct)
{
    private DbCommand Command(string sql, params object?[] args)
    {
        var command = db.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = sql;
        for (int i = 0; i < args.Length; i++)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = "@p" + i;
            parameter.Value = args[i] switch
            {
                null => DBNull.Value,
                DateOnly day => day.ToDateTime(TimeOnly.MinValue),
                TimeOnly clock => clock.ToTimeSpan(),
                _ => args[i]!
            };
            command.Parameters.Add(parameter);
        }
        return command;
    }

    internal async Task<List<Row>> Rows(string sql,params object?[] args)
    {
        await using var cmd=Command(sql,args);
        await using var r=await cmd.ExecuteReaderAsync(ct);
        var rows=new List<Row>();
        while(await r.ReadAsync(ct))
        {
            var row=new Row();
            for(int i=0;i<r.FieldCount;i++)row[r.GetName(i).ToLowerInvariant()]=r.IsDBNull(i)?null:r.GetValue(i);
            rows.Add(row);
        }
        return rows;
    }
    internal async Task<Row?> One(string sql,params object?[] args)=>(await Rows(sql,args)).SingleOrDefault();
    internal async Task Execute(string sql,params object?[] args)
    {
        await using var cmd=Command(sql,args);
        await cmd.ExecuteNonQueryAsync(ct);
    }
    internal async Task<DateTime> Now()=> (await One("SELECT CURRENT_TIMESTAMP(6) AS moment"))!.Time("moment");
    internal async Task<long> Insert(string table,Row values)
    {
        var cols=values.Keys.Select(k=>"`"+JsonNamingPolicy.SnakeCaseLower.ConvertName(k)+"`");
        await Execute($"INSERT INTO {table}({string.Join(",",cols)}) VALUES({string.Join(",",values.Keys.Select((k,i)=>"@p"+i))})",[..values.Values]);
        return (await One("SELECT LAST_INSERT_ID() AS id"))!.Long("id");
    }
    internal async Task Update(string table,Row changes,string where,params object?[] keys)
    {
        if(changes.Count==0)return;
        var sets=changes.Keys.Select((k,i)=>"`"+JsonNamingPolicy.SnakeCaseLower.ConvertName(k)+"`=@p"+(i+keys.Length));
        await Execute($"UPDATE {table} SET {string.Join(",",sets)} WHERE "+where,[..keys,..changes.Values]);
    }
}
internal sealed class Row:Dictionary<string,object?>
{
    internal string? Text(string key)=>this[key] is byte[] bytes?Encoding.UTF8.GetString(bytes):this[key]?.ToString();
    internal long Long(string key)=>Convert.ToInt64(this[key]);
    internal bool Flag(string key)=>Convert.ToBoolean(this[key]);
    internal DateTime Time(string key)=>(DateTime)this[key]!;
    internal string? Wire(string key,bool shortTime=false)=>this[key]==null?null:AIIS.Backend.app.Energy.Values.Stamp(Time(key),shortTime);
    internal T Json<T>(string key)=>JsonSerializer.Deserialize<T>(Text(key)!)!;
    internal Row Pick(params string[] fields)
    {
        var result=new Row();
        foreach(var f in fields)result[f]=this[JsonNamingPolicy.SnakeCaseLower.ConvertName(f)];
        return result;
    }
}

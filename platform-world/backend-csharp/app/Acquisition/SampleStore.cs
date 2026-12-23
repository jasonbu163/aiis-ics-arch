// 行锁顺序为登记、流、消费绑定。事件由历史表触发器原子生成，提交前复核序号与失效时刻。
using System.Security.Cryptography;
using System.Text.Json;
using static AIIS.Backend.app.Acquisition.Rules;
namespace AIIS.Backend.app.Acquisition;

internal sealed partial class FactStore
{
    private const string Streams = "acq_consumption_streams";
    private const string Events = "acq_consumption_events";
    private const string Consumers = "acq_consumers";
    private const string Deliveries = "acq_consumer_deliveries";
    private async Task<Row> LockStream(string plc, int db)
    {
        await Execute($"INSERT INTO {Streams}(plc_id,db_number,last_seq,floor_seq) VALUES(@p0,@p1,0,0) ON DUPLICATE KEY UPDATE last_seq=last_seq", Key(plc), db);
        return (await One($"SELECT * FROM {Streams} WHERE plc_id=@p0 AND db_number=@p1 FOR UPDATE", Key(plc), db))!;
    }

    internal async Task<object> Upload(Sample sample, CredentialSource credentials, Headers headers)
    {
        var plc = Key(sample.Plc);
        var generation = Key(sample.Generation);
        var instance = Key(sample.Instance);
        var identity = Key(sample.Identity);
        var db = sample.Db;
        var type = (await One($"SELECT source_type FROM {Registry} WHERE plc_id=@p0 AND instance_id=@p1 AND source_generation=@p2 FOR SHARE",
            plc, instance, generation))?.Text("source_type") ?? throw Scope();
        var stream = await LockStream(sample.Plc, db);
        var binding = await One($"SELECT * FROM {Consumers} WHERE target_plc=@p0 AND target_db=@p1 AND target_generation=@p2 FOR UPDATE", plc, db, generation);
        if (binding != null) await CheckTarget(binding, sample, credentials, headers, type);
        var now = await Now();
        var max = sample.Points.Max(p => p.Observed);
        var expiry = sample.Points.Min(p => p.Expiry);
        if (max > now.AddMinutes(5)) throw new Failure();
        if (expiry <= now) throw new Failure("expired_unconfirmed", 410);
        var prior = await Rows($"SELECT id,instance_id,sample_id,content_hash,expires_at,ingest_contract FROM {History} WHERE instance_id=@p0 AND " +
            "(sample_id=@p1 OR (plc_id=@p2 AND db_number=@p3 AND source_generation=@p4 AND source_seq=@p5)) FOR UPDATE",
            instance, identity, plc, db, generation, sample.Seq);
        long historyId;
        var last = stream.Long("last_seq");
        if (prior.Count > 0)
        {
            if (prior.Any(r => r.Text("ingest_contract") is not (null or "plc-facts/v2" or "plc-facts/v3"))) throw Unavailable();
            if (prior.Count != 1 || prior[0].Text("sample_id") != sample.Identity || !CryptographicOperations.FixedTimeEquals((byte[])prior[0]["content_hash"]!, sample.Hash))
                throw Conflict("sample_content_conflict");
            historyId = prior[0].Long("id");
        }
        else
        {
            if (last >= long.MaxValue - 1) throw Unavailable();
            last++;
            await Execute($"UPDATE {Streams} SET last_seq=@p0 WHERE plc_id=@p1 AND db_number=@p2", last, plc, db);
            await Execute("SET @'acq006_append_seq' = @p0, @'acq006_append_hash' = @p1", last, sample.Hash);
            try
            {
                await Execute($"INSERT INTO {History}(instance_id,sample_id,plc_id,db_number,group_id,config_revision,source_generation,source_type," +
                    "source_seq,ingest_contract,points_json,content_hash,sampled_at,stored_at,expires_at) VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7,@p8,@p9,@p10,@p11,@p12,@p13,@p14)",
                    instance, identity, plc, db, Key(sample.Group), Key(sample.Config), generation, type, sample.Seq, sample.Contract, sample.Stored, sample.Hash, max, now, expiry);
                historyId = (await One("SELECT LAST_INSERT_ID() AS id"))!.Long("id");
            }
            finally { await Execute("SET @'acq006_append_seq' = NULL, @'acq006_append_hash' = NULL"); }
        }
        var ev = await One($"SELECT * FROM {Events} WHERE history_id=@p0 FOR SHARE", historyId);
        if (ev == null || ev.Text("plc_id") != sample.Plc || ev.Long("db_number") != db || ev.Text("instance_id") != sample.Instance ||
            ev.Text("sample_id") != sample.Identity || ev.Text("source_generation") != sample.Generation || ev.Time("expires_at") != expiry ||
            ev.Long("event_seq") > last || ev.Long("event_seq") < (prior.Count == 0 ? last : stream.Long("floor_seq") + 1)) throw Unavailable();
        if (prior.Count == 0) await Advance(sample);
        if (expiry <= await Now()) throw new Failure("expired_unconfirmed", 410);
        return new { contractVersion = sample.Contract, instanceId = sample.Instance, sampleId = sample.Identity, status = "committed", outcome = prior.Count == 0 ? "created" : "duplicate" };
    }

    private async Task Advance(Sample sample)
    {
        const string eligible = "instance_id<>VALUES(instance_id) OR source_generation<>VALUES(source_generation) OR source_seq<VALUES(source_seq)";
        string[] columns = ["point_name", "data_type", "value_json", "quality", "reason", "observed_at", "expires_at", "sample_id", "source_seq", "source_generation", "instance_id"];
        var update = string.Join(",", columns.Select(c => $"{c}=IF({eligible},VALUES({c}),{c})"));
        foreach (var batch in sample.Points.OrderBy(p => Convert.ToHexString(Key(p.Id)!), StringComparer.Ordinal).Chunk(128))
        {
            var args = new List<object?>();
            var groups = new List<string>();
            foreach (var p in batch)
            {
                var start = args.Count;
                var value = p.Value.ValueKind == JsonValueKind.Null ? null : p.Type is "REAL" or "LREAL" ? JsonSerializer.Serialize(p.Value.GetRawText()) : p.Value.GetRawText();
                args.AddRange([Key(sample.Plc),sample.Db,Key(p.Id),p.Name,p.Type,value,p.Quality,p.Reason,p.Observed,p.Expiry,
                    Key(sample.Identity),sample.Seq,Key(sample.Generation),Key(sample.Instance)]);
                groups.Add("(" + string.Join(",", Enumerable.Range(start, 14).Select(i => "@p" + i)) + ")");
            }
            await Execute($"INSERT INTO {Latest}(plc_id,db_number,point_id,{string.Join(",", columns)}) VALUES {string.Join(",", groups)} ON DUPLICATE KEY UPDATE " + update, [.. args]);
        }
    }
}

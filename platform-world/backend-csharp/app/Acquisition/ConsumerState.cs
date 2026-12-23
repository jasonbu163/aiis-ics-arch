// 流的起点、消费游标和投递快照分别持久化；读 next 不推进游标。
using System.Text.Json;
using static AIIS.Backend.app.Acquisition.Rules;
using static AIIS.Backend.app.Acquisition.CredentialSource;
using Data = System.Collections.Generic.Dictionary<string, object?>;
namespace AIIS.Backend.app.Acquisition;

internal sealed partial class FactStore
{
    private static Data Target(Row item, long? seq = null)
    {
        var data = new Data
        {
            ["kind"] = "plc-facts-v2",
            ["instanceId"] = item.Text("target_instance"),
            ["plcId"] = item.Text("target_plc"),
            ["dbNumber"] = item.Long("target_db"),
            ["sourceGeneration"] = item.Text("target_generation")
        };
        if (seq.HasValue) { data["sampleId"] = Delivery(item.Text("consumer_id")!, seq.Value); data["sourceSeq"] = seq.ToString(); }
        return data;
    }
    private static Data Created(Row item) => new()
    {
        ["consumerId"] = item.Text("consumer_id"),
        ["startAt"] = item.Wire("start_at"),
        ["startSeq"] = item.Text("start_seq"),
        ["lastConfirmedSeq"] = item.Text("start_mode") == "now" ? item.Text("start_seq") : "0",
        ["desiredState"] = "paused",
        ["excludedHistory"] = new { count = item.Text("excluded_count"), firstEventSeq = item.Text("excluded_first_seq"), lastEventSeq = item.Text("excluded_last_seq") }
    };
    private static void Running(Row item) { if (item.Text("desired_state") != "running") throw Conflict("paused"); }
    private static object Lease(Row item) => new
    {
        leaseId = item.Text("lease_id"),
        leaseGeneration = item.Text("lease_generation"),
        expiresAt = item.Wire("lease_expires_at"),
        renewAfterAt = Stamp(item.Time("lease_expires_at").AddSeconds(-15))
    };
    private static object Pending(Row item, Row delivery) => new
    {
        deliveryId = delivery.Text("delivery_id"),
        eventSeq = delivery.Text("event_seq"),
        configVersion = delivery.Text("config_version"),
        configHash = Convert.ToHexStringLower((byte[])delivery["config_hash"]!),
        serializerVersion = delivery.Text("serializer_version"),
        bodySha256 = Convert.ToHexStringLower((byte[])delivery["body_hash"]!),
        target = Target(item, delivery.Long("event_seq"))
    };
    private async Task<bool> Active(Row i) => await One($"SELECT plc_id FROM {Registry} WHERE source_type='external' AND plc_id=@p0 AND instance_id=@p1 AND source_generation=@p2",
        i["target_plc"], i["target_instance"], i["target_generation"]) != null;
    private static Failure Gap(Row item, long seq) => new("gap", 410, new { eventSeq = seq.ToString(), lastConfirmedSeq = item.Text("last_confirmed_seq") });
    private async Task<(long Seq, Row? Sample)> First(Row item, DateTime now)
    {
        var plc = item["plc_id"]; var db = item["db_number"]; var cursor = item.Long("last_confirmed_seq");
        var stream = await One($"SELECT * FROM {Streams} WHERE plc_id=@p0 AND db_number=@p1", plc, db);
        if (stream == null || cursor < stream.Long("floor_seq") || cursor > stream.Long("last_seq")) throw Gap(item, cursor + 1);
        var head = stream.Long("last_seq");
        var retained = item.Text("start_mode") == "retained";
        var filter = " WHERE plc_id=@p0 AND db_number=@p1 AND event_seq>@p2 AND event_seq<=@p3";
        const string excluded = "event_seq<=@p4 AND expires_at<=@p5";
        var args = new object?[] { plc, db, cursor, head, item["start_seq"], item["start_at"] };
        var ev = await One($"SELECT * FROM {Events}" + filter + (retained ? " AND NOT (" + excluded + ")" : "") + " ORDER BY event_seq LIMIT 1", retained ? args : args[..4]);
        var seq = ev?.Long("event_seq") ?? head + 1;
        long skipped = retained ? (await One($"SELECT COUNT(*) AS n FROM {Events}" + filter + " AND " + excluded + " AND event_seq<@p6", [.. args, seq]))!.Long("n") : 0;
        if (seq != cursor + skipped + 1) throw Gap(item, cursor + 1 + (ev == null ? 0 : skipped));
        if (ev == null) return (0, null);
        if (ev.Time("expires_at") <= now) throw Gap(item, seq);
        var row = await One($"SELECT * FROM {History} WHERE id=@p0 AND plc_id=@p1 AND db_number=@p2 AND instance_id=@p3 AND sample_id=@p4 AND source_generation=@p5 AND expires_at>@p6",
            ev["history_id"], plc, db, ev["instance_id"], ev["sample_id"], ev["source_generation"], now);
        return (seq, row ?? throw Gap(item, seq));
    }

    private async Task<object> Create(Grant grant, JsonElement body)
    {
        body.Keys("plcId", "dbNumber", "startMode", "target");
        var plc = Id(body.String("plcId")); var db = body.Number(); var mode = body.String("startMode");
        if (mode is not ("now" or "retained") || !body.TryGetProperty("target", out var target)) throw new Failure();
        target.Keys("kind", "instanceId", "sourceGeneration", "plcId", "dbNumber");
        if (target.String("kind") != "plc-facts-v2") throw new Failure();
        var dest = Id(target.String("plcId")); var number = target.Number();
        var generation = Id(target.String("sourceGeneration")); var instance = Id(target.String("instanceId"));
        grant.Check(plc, db);
        if (dest == plc) throw new Failure("invalid_target", 422);
        var binding = await One($"SELECT * FROM {Registry} WHERE plc_id=@p0 FOR UPDATE", Key(dest));
        Row? source = null;
        foreach (var pair in new[] { (plc, db), (dest, number) }.OrderBy(x => Convert.ToHexString(Key(x.Item1)!), StringComparer.Ordinal))
        {
            var stream = await LockStream(pair.Item1, pair.Item2);
            if (pair.Item1 == plc) source = stream;
        }
        var existing = await One($"SELECT * FROM {Consumers} WHERE consumer_id=@p0 FOR UPDATE", grant.Consumer);
        if (existing != null)
        {
            grant.Check(existing.Text("plc_id")!, (int)existing.Long("db_number"));
            if (existing.Text("start_mode") != mode || !JsonElement.DeepEquals(target, JsonSerializer.SerializeToElement(Target(existing)))) throw Conflict("operation_conflict");
            return Created(existing);
        }
        if (binding == null || binding.Text("source_type") != "external" || binding.Text("instance_id") != instance || binding.Text("source_generation") != generation)
            throw new Failure("invalid_target", 422);
        if (await One($"SELECT consumer_id FROM {Consumers} WHERE target_plc=@p0 AND target_db=@p1 AND target_generation=@p2 FOR UPDATE", Key(dest), number, Key(generation)) != null)
            throw Conflict("target_in_use");
        foreach (var table in new[] { Events, History })
            if (await One($"SELECT plc_id FROM {table} WHERE plc_id=@p0 AND db_number=@p1 AND source_generation=@p2 LIMIT 1 FOR SHARE", Key(dest), number, Key(generation)) != null)
                throw Conflict("target_in_use");
        var start = source!.Long("last_seq"); var now = await Now();
        var excluded = mode == "retained" ? await One($"SELECT COUNT(*) AS n,MIN(event_seq) AS lo,MAX(event_seq) AS hi FROM {Events} WHERE plc_id=@p0 AND db_number=@p1 AND event_seq<=@p2 AND expires_at<=@p3",
            Key(plc), db, start, now) : null;
        await Execute($"INSERT INTO {Consumers}(consumer_id,plc_id,db_number,start_mode,start_at,start_seq,last_confirmed_seq,excluded_count,excluded_first_seq,excluded_last_seq,target_plc,target_db,target_instance,target_generation,desired_state,lease_generation) " +
            "VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7,@p8,@p9,@p10,@p11,@p12,@p13,'paused',0)",
            grant.Consumer, Key(plc), db, mode, now, start, mode == "retained" ? source.Long("floor_seq") : start, excluded?.Long("n") ?? 0, excluded?["lo"], excluded?["hi"], Key(dest), number, Key(instance), Key(generation));
        return Created((await One($"SELECT * FROM {Consumers} WHERE consumer_id=@p0 FOR UPDATE", grant.Consumer))!);
    }
}

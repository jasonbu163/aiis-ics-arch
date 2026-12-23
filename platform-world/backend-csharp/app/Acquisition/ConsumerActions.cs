// 消费租约及投递确认均在消费者行锁内变更。重放时复用已保存的成功响应。
using System.Text.Json;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using static AIIS.Backend.app.Acquisition.Rules;
using static AIIS.Backend.app.Acquisition.CredentialSource;
namespace AIIS.Backend.app.Acquisition;

internal sealed partial class FactStore
{
    private async Task CheckTarget(Row item, Sample sample, CredentialSource credentials, Headers headers, string type)
    {
        if (sample.Contract == "plc-facts/v3") throw Scope();
        try
        {
            var id = item.Text("consumer_id")!;
            credentials.Authorize(headers, id, "target").Check(item.Text("plc_id")!, (int)item.Long("db_number"));
            if (type != "external") throw Scope();
            Running(item);
            var now = await Now();
            headers.Verify(item, now);
            if (headers.Consumer != id || headers.Delivery != sample.Identity) throw Conflict("delivery_mismatch");
            var row = await Receipt(id, sample.Identity);
            if (row == null || row["confirmed_at"] != null || item.Text("target_instance") != sample.Instance ||
                row.Long("event_seq") != sample.Seq || !CryptographicOperations.FixedTimeEquals((byte[])row["body_hash"]!, sample.Hash)) throw Conflict("pending_conflict");
            if ((await First(item, now)).Seq != sample.Seq) throw Conflict("delivery_out_of_order");
        }
        catch (Failure ex) { throw new Failure("acquisition_consumer." + ex.Message, ex.Status); }
    }
    private Task<Row?> Receipt(string id, string delivery) => One($"SELECT * FROM {Deliveries} WHERE consumer_id=@p0 AND delivery_id=@p1 FOR UPDATE", id, delivery);
    private Task<Row?> Unconfirmed(string id) => One($"SELECT * FROM {Deliveries} WHERE consumer_id=@p0 AND confirmed_at IS NULL FOR UPDATE", id);
    private async Task<object> Status(Row item, DateTime now)
    {
        var pending = await Unconfirmed(item.Text("consumer_id")!);
        var state = pending != null ? "pending" : item.Long("last_confirmed_seq") > (item.Text("start_mode") == "now" ? item.Long("start_seq") : 0) ? "confirmed" : "idle";
        if (await Active(item)) { try { await First(item, now); } catch (Failure e) when (e.Status == 410) { state = "blocked"; } }
        else state = "blocked";
        var result = Created(item);
        result["plcId"] = item.Text("plc_id");
        result["dbNumber"] = item.Long("db_number");
        result["startMode"] = item.Text("start_mode");
        result["desiredState"] = item.Text("desired_state");
        result["lastConfirmedSeq"] = item.Text("last_confirmed_seq");
        result["target"] = Target(item);
        result["lease"] = item["lease_id"] != null && item.Time("lease_expires_at") > now ? Lease(item) : null;
        result["pending"] = pending != null ? Pending(item, pending) : null;
        result["status"] = state;
        return result;
    }
    private async Task<object> Next(Row item, DateTime now, Headers headers, bool full)
    {
        Running(item);
        headers.Verify(item, now);
        var id = item.Text("consumer_id")!;
        var pending = await Unconfirmed(id);
        var (seq, sample) = await First(item, now);
        if (pending != null && pending.Long("event_seq") != seq) throw Gap(item, pending.Long("event_seq"));
        if (sample == null) return new { status = "empty" };
        return new { status = "ready", eventSeq = seq.ToString(), deliveryId = Delivery(id, seq), target = Target(item, seq), sample = Detail(sample, full) };
    }
    private async Task<object> Mark(Row item, DateTime now, Headers headers, string delivery, JsonElement body)
    {
        body.Keys("eventSeq", "configVersion", "configHash", "serializerVersion", "bodySha256", "target");
        var seq = Sequence(body.String("eventSeq"));
        var version = Id(body.String("configVersion")); var serializer = Id(body.String("serializerVersion"));
        byte[] Hash(string key) => Regex.IsMatch(body.String(key), @"\A[a-f0-9]{64}\z") ? Convert.FromHexString(body.String(key)) : throw new Failure();
        var hash = Hash("configHash"); var data = Hash("bodySha256");
        if (!body.TryGetProperty("target", out var target) || target.ValueKind != JsonValueKind.Object) throw new Failure();
        target.Keys("kind", "instanceId", "plcId", "dbNumber", "sourceGeneration", "sampleId", "sourceSeq");
        if (target.String("kind") != "plc-facts-v2") throw new Failure();
        Id(target.String("instanceId")); Id(target.String("plcId")); Id(target.String("sourceGeneration")); target.Number();
        Uuid(target.String("sampleId")); Sequence(target.String("sourceSeq"));
        headers.Verify(item, now);
        var id = item.Text("consumer_id")!;
        if (delivery != Delivery(id, seq) || !JsonElement.DeepEquals(target, JsonSerializer.SerializeToElement(Target(item, seq)))) throw Conflict("delivery_mismatch");
        var row = await Receipt(id, delivery);
        if (row != null)
        {
            var existing = Pending(item, row);
            var json = JsonSerializer.SerializeToElement(existing);
            if (body.EnumerateObject().Any(k => !JsonElement.DeepEquals(k.Value, json.GetProperty(k.Name)))) throw Conflict("pending_conflict");
            return existing;
        }
        Running(item);
        var first = await First(item, now);
        if (!await Active(item)) throw Conflict("target_not_active");
        if (first.Seq != seq || await Unconfirmed(id) != null) throw Conflict("delivery_out_of_order");
        await Execute($"INSERT INTO {Deliveries}(consumer_id,delivery_id,event_seq,config_version,config_hash,serializer_version,body_hash,created_at) VALUES(@p0,@p1,@p2,@p3,@p4,@p5,@p6,@p7)",
            id, delivery, seq, version, hash, serializer, data, now);
        return Pending(item, (await Receipt(id, delivery))!);
    }
    private async Task<object> ChangeLease(Row item, JsonElement body, Headers headers, DateTime now)
    {
        body.Keys("operationId", "workerId", "action");
        var worker = Id(body.String("workerId")); var action = body.String("action");
        if (action == "acquire")
        {
            Running(item);
            if (item["lease_id"] != null && item.Time("lease_expires_at") > now) throw Conflict("lease_occupied");
            if (item.Long("lease_generation") == long.MaxValue) throw Unavailable();
            item["lease_id"] = Guid.NewGuid().ToString();
            item["lease_generation"] = item.Long("lease_generation") + 1;
            item["worker_id"] = Key(worker);
        }
        else if (action is "renew" or "release") headers.Verify(item, now, worker);
        else throw new Failure();
        item["lease_expires_at"] = action == "release" ? now : now.AddSeconds(30);
        var result = Lease(item);
        if (action == "release") item["lease_id"] = item["lease_expires_at"] = item["worker_id"] = null;
        await Execute($"UPDATE {Consumers} SET lease_id=@p0,lease_generation=@p1,worker_id=@p2,lease_expires_at=@p3 WHERE consumer_id=@p4",
            item["lease_id"], item["lease_generation"], item["worker_id"], item["lease_expires_at"], item["consumer_id"]);
        return result;
    }
    private async Task<object> Ack(Row item, JsonElement body, Headers headers, DateTime now, string delivery)
    {
        body.Keys("operationId", "httpStatus", "code", "contractVersion", "instanceId", "sampleId", "status", "outcome");
        if (body.Number("httpStatus") != 200 || body.Number("code") != 200 || body.String("contractVersion") != "plc-facts/v2" ||
            body.String("status") != "committed" || body.String("outcome") is not ("created" or "duplicate")) throw new Failure();
        var instance = Id(body.String("instanceId")); var sample = Uuid(body.String("sampleId"));
        headers.Verify(item, now);
        var id = item.Text("consumer_id")!;
        var row = await Receipt(id, delivery);
        if (row == null || instance != item.Text("target_instance") || sample != delivery) throw Conflict("receipt_mismatch");
        if (row["confirmed_at"] == null)
        {
            var first = await First(item, now);
            if (!await Active(item)) throw Conflict("target_not_active");
            if (first.Seq != row.Long("event_seq")) throw Conflict("delivery_out_of_order");
            await Execute($"UPDATE {Deliveries} SET confirmed_at=@p0 WHERE consumer_id=@p1 AND delivery_id=@p2", now, id, delivery);
            await Execute($"UPDATE {Consumers} SET last_confirmed_seq=@p0 WHERE consumer_id=@p1", first.Seq, id);
            row["confirmed_at"] = now;
        }
        return new { status = "confirmed", deliveryId = delivery, lastConfirmedSeq = row.Text("event_seq"), confirmedAt = row.Wire("confirmed_at") };
    }
    internal async Task<object> Consume(Grant grant, string op, JsonElement body, Headers headers, string? delivery, bool full)
    {
        if (op == "create") return await Create(grant, body);
        var id = grant.Consumer;
        var item = await One($"SELECT * FROM {Consumers} WHERE consumer_id=@p0 FOR UPDATE", id) ?? throw new Failure("not_found", 404);
        grant.Check(item.Text("plc_id")!, (int)item.Long("db_number"));
        var now = await Now();
        if (op == "status") return await Status(item, now);
        if (op == "next") return await Next(item, now, headers, full);
        if (op == "pending") return await Mark(item, now, headers, Uuid(delivery), body);
        var operation = Uuid(body.String("operationId"));
        var digest = Fingerprint(op == "ack" ? "ack:" + Uuid(delivery) : op, body);
        var saved = await One("SELECT * FROM acq_consumer_operations WHERE consumer_id=@p0 AND operation_id=@p1 FOR UPDATE", id, operation);
        if (saved != null)
        {
            if (!CryptographicOperations.FixedTimeEquals((byte[])saved["fingerprint"]!, digest)) throw Conflict("operation_conflict");
            return JsonSerializer.Deserialize<JsonElement>(saved.Text("result")!);
        }
        object result;
        if (op == "run-state")
        {
            body.Keys("operationId", "desiredState");
            var desiredState = body.String("desiredState");
            if (desiredState is not ("running" or "paused")) throw new Failure();
            await Execute($"UPDATE {Consumers} SET desired_state=@p0 WHERE consumer_id=@p1", desiredState, id);
            result = new { desiredState };
        }
        else if (op == "lease") result = await ChangeLease(item, body, headers, now);
        else result = await Ack(item, body, headers, now, delivery!);
        await Execute("INSERT INTO acq_consumer_operations(consumer_id,operation_id,fingerprint,result) VALUES(@p0,@p1,@p2,@p3)", id, operation, digest, JsonSerializer.Serialize(result));
        return result;
    }
}

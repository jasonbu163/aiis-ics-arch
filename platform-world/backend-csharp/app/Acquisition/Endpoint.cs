// 采集请求按原始字节处理。用户授权与消费服务授权互不替代。
using AIIS.Backend.Common.Errors;
using FastEndpoints;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Auth;
using AIIS.Backend.Infrastructure.Persistence;
using System.Text.Json;
using static AIIS.Backend.app.Acquisition.Rules;
namespace AIIS.Backend.app.Acquisition;

public abstract class AcquisitionEndpoint : EndpointWithoutRequest<object>
{
    private Operation Current => ModuleManifest.Operations.Single(o => o.Endpoint == GetType());
    public override void Configure()
    {
        var op = Current;
        switch (op.Method)
        {
            case "GET": Get(op.Path); break;
            case "POST": Post(op.Path); break;
            case "PATCH": Patch(op.Path); break;
            case "PUT": Put(op.Path); break;
        }
        if (!op.Admin && !(Config?["SharedDev:Isolation"] is "LocalBusinessDevelopment" or "Runtime" &&
                op.Method == "GET" && op.Path.StartsWith("/api/v1/acquisition-data/", StringComparison.Ordinal)))
            AllowAnonymous();
        Options(o => o.WithTags(op.Tag));
    }
    public override async System.Threading.Tasks.Task HandleAsync(CancellationToken ct)
    {
        var op = Current;
        // 本机模式没有可证明的细分授权，实时和历史均仅限本端管理员。
        if ((op.Admin || Config?["SharedDev:Isolation"] is "LocalBusinessDevelopment" or "Runtime") &&
            HttpContext.Features.Get<Session>()?.Account.Role != "admin")
        {
            await Send.ResultAsync(Results.Json(new { detail = "权限不足，需要管理员权限" }, statusCode: 403)); return;
        }
        try
        {
            var data = await Resolve<AcquisitionService>().Run(op, HttpContext.Request, ct);
            await Send.ResultAsync(Results.Json(new { code = 200, message = "success", data }));
        }
        catch (Exception ex) when (!ct.IsCancellationRequested && !HttpContext.Response.HasStarted)
        {
            var failure = ex as Failure ?? Unavailable();
            var code = failure.Status;
            var message = failure.Message.Contains('.') ? failure.Message : op.Prefix + "." + failure.Message;
            if (code == 401) HttpContext.Response.Headers.WWWAuthenticate = "Bearer";
            Resolve<ILogger<AcquisitionService>>().LogWarning("acquisition {Operation} {Status} {Reason} {ExceptionType}", op.Id, code, message, ex.GetType().Name);
            await Send.ResultAsync(Results.Json(new { code, message, data = failure.Details, errorCode = message }, statusCode: code));
        }
    }
}

internal sealed class AcquisitionService(SharedContext context, IConfiguration configuration, ILogger<AcquisitionService> logger)
{
    internal static async Task<byte[]> Body(HttpRequest request, bool sample, bool v3, CancellationToken ct)
    {
        var media = (request.ContentType ?? "").ToLowerInvariant().Split(';', StringSplitOptions.TrimEntries);
        if (sample && (media[0] != "application/json" || media.Skip(1).Any(v => v is not ("charset=utf-8" or "charset=\"utf-8\"")) ||
            request.Headers.ContentEncoding.Any(v => v?.ToLowerInvariant() != "identity"))) throw new Failure("media_type", 415);
        using var memory = new MemoryStream();
        var buffer = new byte[16384];
        int count;
        while ((count = await request.Body.ReadAsync(buffer, ct)) != 0)
        {
            if (memory.Length + count > (v3 ? 1048576 : 524288)) throw new Failure("payload_too_large", 413);
            memory.Write(buffer, 0, count);
        }
        return memory.ToArray();
    }
    internal static void ValidateQuery(string mode,Dictionary<string,string> q)
    {
        if (mode == "latest" && (!q.ContainsKey("plcId") || !q.ContainsKey("dbNumber"))) throw new Failure();
        if (mode is "latest" or "history" or "browse" && q.TryGetValue("dbNumber",out var text))
        {
            if (!ApiInput.Integer(text,out var number) || number is < 1 or > 65535) throw new Failure();
            q["dbNumber"] = number.ToString(System.Globalization.CultureInfo.InvariantCulture);
        }
    }
    internal async Task<object> Run(Operation op, HttpRequest request, CancellationToken ct)
    {
        var mode = op.Admin ? op.Id.Split('_')[0] : op.Consumer ? op.Id[13..].Replace('_', '-') : op.Id.Split('_')[^1];
        var q = request.Query.ToDictionary(x => x.Key, x => x.Value.Last()!);
        if (request.Query.Any(x => x.Value.Count > 1 && (!op.Consumer || mode == "next" && x.Key == "fullSample"))) throw new Failure();
        ValidateQuery(mode, q);
        int Page(string key, int fallback, int max) => !q.TryGetValue(key, out var value) ? fallback :
            ApiInput.Integer(value, out var n) && n > 0 && n <= max ? (int)n : throw new Failure();
        var paged = mode is "history" or "browse" or "sources";
        int page = paged ? Page("page", 1, int.MaxValue) : 1, size = paged ? Page("pageSize", 50, 100) : 50;
        var headers = Headers.Read(request.Headers);
        if (configuration["Modules:Acquisition:Adopted"]?.ToLowerInvariant() != "true") throw Unavailable();
        var credentials = new CredentialSource(configuration);
        string? Route(string name) => request.RouteValues[name]?.ToString();
        var grant = op.Consumer ? credentials.Authorize(headers, Uuid(Route("consumerId")), mode switch
        { "status" or "next" => "read", "run-state" => "run", _ => mode }) : null;
        var raw = op.Method == "GET" ? [] : await Body(request, mode == "sample", op.V3, ct);
        if (op.V3 && mode == "sample" && (headers.Consumer != null || headers.Delivery != null || headers.Lease != null || headers.Generation != null)) throw new Failure();
        var sample = mode == "sample" ? Sample.Read(raw, op.V3) : null;
        JsonElement body = default;
        if (sample == null && op.Method != "GET")
        {
            body = Parse(raw);
            if (body.ValueKind != JsonValueKind.Object) throw new Failure();
        }
        var full = mode == "next" && q.GetValueOrDefault("fullSample") switch { null or "false" => false, "true" => true, _ => throw new Failure() };
        var connection = await context.Open(ct);
        await using var tx = await connection.BeginTransactionAsync(ct);
        var store = new FactStore(connection, tx, ct);
        await store.Verify(mode == "options" && q.GetValueOrDefault("view") == "history" ? "history_options" : mode);
        object result;
        if (grant != null) result = await store.Consume(grant, mode, body, headers, Route("deliveryId"), full);
        else if (sample != null) result = await store.Upload(sample, credentials, headers);
        else if (mode == "sources") result = await store.Sources(page, size);
        else if (op.Admin) result = await store.Register(body, mode == "register");
        else if (mode == "capabilities") result = new { contractVersion = "plc-facts/v3", maxPoints = 1024, maxBodyBytes = 1048576, samplePath = "/api/v1/integration/plc-facts/v3/samples" };
        else result = await store.Query(mode, q, Route("id"), await store.Now(), page, size);
        if (op.Method != "GET")
        {
            try { await tx.CommitAsync(ct); }
            catch (Exception) { throw new Failure("commit_outcome_unknown", 503); }
            logger.LogInformation("acquisition {Operation} committed", op.Id);
        }
        return result;
    }
}

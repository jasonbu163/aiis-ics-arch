# Energy group-first registered ingest v2

[中文](README.zh-CN.md) · [OpenAPI](openapi.json) · [Synthetic batch](examples/batch.json)

Historical contract for the pre-cutover group-first `/v2` operation. [Current group-first contract and cutover](../energy-registered-ingest/README.md)

POST `/api/v1/integration/energy/registered-samples/v2` with UTF-8 `application/json` from an approved internal network. Use an enabled registered `sourceKey`. The operation requires no Bearer token. The [v1 endpoint](../energy-registered-ingest-v1/README.md) uses `items[meterId][groupKey]`. On v2 use `items[groupKey][meterId]`.

Keep `sourceKey`, `target: "energy"`, `observedAt`, optional `taskNo`, and `items`. Each leaf contains `values`, optional `quality`, and interval endpoints when the metric needs them. Existing source registration, strict parsing and the 65,536-byte limit apply. Default quality is `unknown`. Time normalization, interval semantics and the receipt response follow v1.

Submit all meter and group samples for one source and observed instant as one batch. The two entrypoints use one normalized request digest and receipt identity. Either can replay an equivalent submission, including a v1 receipt from before upgrade. Both return the same `receiptId` and meter/group `recordId` values. Sending different content at the same instant, including a second partial batch, returns HTTP 409. When the commit result is unknown, retry the equivalent original batch. On application rollback, transpose the groups and meters to v1 and retry with the original source, time and task attribution.

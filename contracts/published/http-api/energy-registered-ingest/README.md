# Energy registered batch ingest

[OpenAPI](openapi-be016-r1.json) · [Synthetic discovery and write](example-be016-r1.json) · [Earlier snapshot](openapi-pw-api-r2.json)

## Discover writable metrics

`GET /api/v1/integration/energy/consumption/metric-definitions?sourceKey=demo&meterId=m1&groupKey=power`

Use only on a controlled network. All shown parameters are required. No token is needed. The copyable `sourceKey` checks enabled registration in this domain only. Identical filters return the same definitions across enabled sources. Credentials do not change results.

Returns enabled numeric metrics for the specified meter and group in `metricKey` order. An unknown meter returns an empty list. Disabling the group preserves existing writable metrics. Modes are cumulative, instantaneous and interval. Provide both interval bounds if and only if selected metrics include interval mode.

Read `data.definitions`. No matches yield an empty array. Units may be null. Writes recheck configuration. Missing, duplicate, unknown or invalid parameters return 422. Unknown, deleted or disabled sources return 403. Unavailability returns 503.

**Machine endpoints retired.** Stop old deliveries, reconcile outstanding receipts, register observation and energy sources separately, refresh SMA or third-party catalogs and rebuild payloads. Do not replay events across contracts. Existing data and receipts are retained.

## Registration and ingest

[中文](README.zh-CN.md) · [Previous OpenAPI](openapi.json) · [Synthetic batch and receipt](examples/batch.json) · [Cutover specification](../../../../plans/ARCH-ENERGY-010-registered-ingest-route-cutover/spec.md)

Send UTF-8 `application/json` (up to 65,536 bytes) to `POST /api/v1/integration/energy/consumption/registered-samples` from the approved internal network. Use a case-sensitive, enabled `sourceKey` from [administrator source registration](../energy-registered-ingest-v1/README.md#register-a-sender). This operation requires no Bearer token.

Include `sourceKey`, `target: "energy"`, `observedAt`, optional `taskNo`, and `items[groupKey][meterId]`. Each meter entry contains a nonempty `values` map of configured metrics to finite numbers. Omit `quality` or use null for `unknown`. Other values are `good` and `bad`. Include increasing `intervalStartAt` and `intervalEndAt` when a metric requires an interval. Use offset timestamps with no nonzero digits beyond microseconds. A task number is trimmed, uppercased and must match `[A-Z0-9_.-]{1,50}`. Omitting it or passing null leaves samples unassigned.

Submit a source's readings at the same capture instant together. One transaction writes one receipt and all samples. The success envelope contains one `receiptId` and one `recordId` per meter and group, ordered by UTF-8 meter key then group key. Equivalent retries return the same identifiers and Shanghai timestamps. Different content for the same source and capture instant, including changed task attribution, returns 409. See OpenAPI for source, input, size, media type and availability errors. For a 503 with unknown commit outcome, retry the equivalent batch.

## Registered format cutover and rollback (registered sources only)

1. Inventory senders, queued requests and pending acknowledgments. Coordinate work in the approved maintenance window. Preserve original source, capture instant, task attribution and readings.
2. Transpose meter-first bodies to `items[groupKey][meterId]`. Senders already using the group-first `/v2` route retain the body and switch to the current registered path. The retired `/v2` returns 404 after cutover.
3. Replay equivalent queued requests through the original path. Either predecessor release's receipt is reused. Check receipt and sample history before resuming delivery.
4. If rolling back, restore the predecessor application and its matching sender paths and payloads together. Keep stored samples and receipts and replay equivalent original requests.

See [public reads](../energy-public-reads-v1/README.md).

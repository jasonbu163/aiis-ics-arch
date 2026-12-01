# Energy registered batch ingest

[中文](README.zh-CN.md) · [OpenAPI](openapi.json) · [Synthetic batch and receipt](examples/batch.json) · [Cutover specification](../../../../plans/ARCH-ENERGY-010-registered-ingest-route-cutover/spec.md)

Send UTF-8 `application/json` (up to 65,536 bytes) to `POST /api/v1/integration/energy/registered-samples` from the approved internal network. Use a case-sensitive, enabled `sourceKey` from [administrator source registration](../energy-registered-ingest-v1/README.md#register-a-sender). This operation requires no Bearer token.

Include `sourceKey`, `target: "energy"`, `observedAt`, optional `taskNo`, and `items[groupKey][meterId]`. Each meter entry contains a nonempty `values` map of configured metrics to finite numbers. Omit `quality` or use null for `unknown`. Other values are `good` and `bad`. Include increasing `intervalStartAt` and `intervalEndAt` when a metric requires an interval. Use offset timestamps with no nonzero digits beyond microseconds. A task number is trimmed, uppercased and must match `[A-Z0-9_.-]{1,50}`. Omitting it or passing null leaves samples unassigned.

Submit a source's readings at the same capture instant together. One transaction writes one receipt and all samples. The success envelope contains one `receiptId` and one `recordId` per meter and group, ordered by UTF-8 meter key then group key. Equivalent retries return the same identifiers and Shanghai timestamps. Different content for the same source and capture instant, including changed task attribution, returns 409. See OpenAPI for source, input, size, media type and availability errors. For a 503 with unknown commit outcome, retry the equivalent batch.

## Cutover and rollback

1. Inventory senders, queued requests and pending acknowledgments. Coordinate work in the approved maintenance window. Preserve original source, capture instant, task attribution and readings.
2. Transpose meter-first bodies to `items[groupKey][meterId]`. Senders already using the group-first `/v2` route retain the body and switch to the original path. The retired `/v2` returns 404 after cutover.
3. Replay equivalent queued requests through the original path. Either predecessor release's receipt is reused. Check receipt and sample history before resuming delivery.
4. If rolling back, restore the predecessor application and its matching sender paths and payloads together. Keep stored samples and receipts and replay equivalent original requests.

The separately configured [machine Bearer surface](../equipment-observation-v2/README.md) and [public reads](../energy-public-reads-v1/README.md) retain their contracts. This cutover uses the existing energy tables.

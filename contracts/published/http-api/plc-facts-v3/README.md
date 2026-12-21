# PLC facts v3

[中文](README.zh-CN.md) · [OpenAPI](openapi.json) · [Request schema](schema.json) · [Synthetic vectors](vectors.json) · [v2 field rules](../plc-facts-v2/README.md)

## Before sending

Move all readers to services that enforce the full-sample guard before enabling v3 writes. On startup, restart, target change and reconnect, call `GET /api/v1/integration/plc-facts/v3/capabilities` on the same origin before the first send. Require HTTP 200, code 200 and all four data values in the capabilities vector. This checks service and schema readiness only. Reject cross-target redirects. On timeout, missing route, malformed response, mismatch or subsequent route loss, pause v3 for that target and retain the queue until a fresh probe succeeds. Never probe by POST or downgrade a frozen sample. Independent v2 bindings can continue.

## One complete DB sample

`POST /api/v1/integration/plc-facts/v3/samples` takes UTF-8 application/json, 1–1024 unique point IDs and at most 1048576 raw bytes including whitespace, even when chunked. Use the ordinary development endpoint without consumer headers. Register plcId, instanceId and sourceGeneration first. Consumer-bound targets remain protected. The sender must check membership against its acquisition configuration.

Use v2 strict JSON, identifier byte limits, sequence, expiry and point rules. Reject duplicate keys and nonfinite numbers. Use +08:00 observation times. Good values must fit the declared PLC type, including finite binary32 REAL or binary64 LREAL. Bad values require null and a nonempty reason. Runtime validation supplements the structural schema. Vector timestamps are fixed for parser tests. For a new synthetic stream use fresh times and identities before freezing bytes.

## Confirmation and replay

Require HTTP 200, code 200, message `success`, matching contractVersion, instanceId and sampleId, status `committed` and outcome `created` or `duplicate`. Keep original bytes and target on uncertain commit or invalid receipt. Both versions share uniqueness on (instanceId, sampleId) and (instanceId, plcId, dbNumber, sourceGeneration, sourceSeq). Within validity, identical retries require registration and event checks. Changed bytes or sequence collisions return 409. Errors use `plc_facts_v3.*`. Handle 410 expiry, 413 size, 415 media and 422 validation without splitting or discarding the sample.

## Reading

[History detail](../plc-facts-v2/openapi-full-sample-r1.json) and [authorized next](../acquisition-consumers-v1/openapi-full-sample-r1.json) require `fullSample=true` for v3. Otherwise expect 409 `full_sample_required` without cursor advance. Require ingestContract in negotiated samples. Null means unrecorded. Missing fields or ignored parameters cannot establish support. Use a history ID for a single round. Latest combines valid points across rounds and versions, even after history expiry. It has no 512-point cutoff or negotiation. Fail explicitly on client overflow. Browse pages are separate observations.

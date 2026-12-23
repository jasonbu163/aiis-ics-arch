# PW integration guide

[中文](pw-api-integration-guide.zh-CN.md) · [HTTP conventions](pw-api-standard.md) · [Operation index](pw-api-index.md) · [Integration guide](pw-api-integration-guide.md)

The examples use Python as the baseline. The 51 Integration operations in the [isolated C# candidate](../platform-world/backend-csharp/README.md) require their modules to be enabled. Owner acceptance and field adoption are pending. Use separate identities and credentials for each backend. Submit each write once. Reconcile uncertain outcomes without resubmitting to the other backend.

Verify module adoption, data structures, time and trusted-network restrictions first. No public exposure. Examples use synthetic identities and selected HTTP 200 response fields. Replace clocks and identifiers for an authorized test. Send UTF-8 JSON with `Content-Type: application/json` for writes. Omit Authorization except where specified. A Swagger padlock cannot express conditional access. A missing static security declaration and explicit `security: []` are distinct. Neither waives registration or adoption.

## DAA

Use v2 by default for up to 512 points per sample. Opt into [Full DB upload v3](published/http-api/plc-facts-v3/README.md) for 1–1024 points with a limit of 1,048,576 UTF-8 request bytes including whitespace.

Under an approved write pause, add nullable `acq_plc_facts_history.ingest_contract`, upgrade all readers, then enable v3 writes. Before sending after start, restart, target change or reconnect, call same-origin `GET /api/v1/integration/plc-facts/v3/capabilities`. Check HTTP 200, code 200 and all four capabilities. Ready confirms service and schema readiness only. Ordinary producers still need registration and cannot write to consumer-bound targets. On probe failure pause and retain the queue without splitting or downgrading samples.

History detail and authorized next require `fullSample=true` for v3. Otherwise expect 409 `full_sample_required` with no cursor movement. Negotiated responses must include `ingestContract`, null if unrecorded. Reconcile one round by history ID. Latest can merge rounds and exceed 512 points. Use `POST /api/v1/integration/plc-facts/v3/samples` with `contractVersion=plc-facts/v3` for v3. Examples below use v2.

For the v2 example, enable PLC_FACTS_V2_ENABLED in the adopted environment. In Swagger use Acquisition - Sources (admin user Bearer) to register plcId, instanceId and a fresh sourceGeneration. Keep sourceType on the registration and dbNumber on the sample. Acquisition - Data - Integration accepts one complete PLC/DB sample (1–512 points). Ordinary ingestion and the five Acquisition - Data GETs need no Bearer.

`POST /api/v1/integration/plc-facts/samples`

```json
{"contractVersion":"plc-facts/v2","instanceId":"daa-a","sampleId":"s-01","plcId":"PLC-A","dbNumber":21,"sourceGeneration":"gen-a","sourceSeq":"1","points":[{"pointId":"demo_counter","dataType":"INT","value":42,"quality":"good","observedAt":"2026-11-11T17:00:00+08:00"}]}
```

```json
{"code":200,"message":"success","data":{"contractVersion":"plc-facts/v2","instanceId":"daa-a","sampleId":"s-01","status":"committed","outcome":"created"}}
```

Under `/api/v1/acquisition-data` discover PLC/DB with GET /options, check /latest and /latest/browse, then /history and /history/{id} by sample identity and value. After timeout replay identical bytes only while registration and retention hold. Verify committed and created/duplicate plus identifiers. Stop on 403 takeover or 409 collision.

## SMA

For a dedicated external target grant the service Bearer access to the consumer, PLC/DB and operations. Under `/api/v1/acquisition-consumers/{consumerId}` PUT the binding (now or retained), PUT /run-state running and POST /lease to acquire. Read next without advancing.

```http
GET /api/v1/acquisition-consumers/11111111-1111-4111-8111-111111111111/next
Authorization: Bearer <consumer-token>
X-Consumer-Lease-Id: 22222222-2222-4222-8222-222222222222
X-Consumer-Lease-Generation: 1
```

```json
{"code":200,"message":"success","data":{"status":"empty"}}
```

On empty wait. For an event PUT /pending/{deliveryId} with frozen config and body hash. POST the sample to the DAA path above with all three headers above plus X-Consumer-Id and X-Delivery-Id. Set sampleId=deliveryId and sourceSeq=eventSeq. Only after a matching committed created/duplicate receipt POST /pending/{deliveryId}/ack with current lease headers. GET consumer status after ambiguous 503, preserve operation identity and bytes. Stop on stale lease or 410 gap.

## MES

Check enabled keys with GET `/api/v1/integration/task-field-configs?module=plan` and module=performance. Check the task number first. Send writable values in items.

`POST /api/v1/integration/plans/upsert`

```json
{"taskNo":"TEST-01"}
```

```json
{"code":200,"data":{"outcome":"created","plan":{"taskNo":"TEST-01","productionStatus":"new"}}}
```

Under `/api/v1/integration`, GET /plans?productionStatus=new, POST /performances/upsert with the same taskNo and explicit productionStatus. Omission sets running even on updates and can reopen completed work. GET /quality/field-config before POST /quality/results/upsert with taskNo and enabled items. Reconcile all three by GET under /plans, /performances and /quality/results with suffix `/by-taskno/{taskNo}`, especially before retrying unknown commits. Compare status and synchronized fields. Old GET /plans/by-task/{taskNo}, /performances/by-task/{taskNo}, /quality, /quality/by-task/{taskNo} and POST /quality/upsert remain hidden aliases. The private GET /api/v1/quality/results/by-task/{taskNo} is hidden too.

## Third parties

Stop old deliveries, reconcile outstanding receipts, register enabled observation and energy sources separately, refresh definitions and rebuild payloads. Never transfer old machine events automatically. Source keys identify registrations and provide no authentication. Paths below use `/api/v1/integration`.

| Retired | HTTP | Successor |
| --- | --- | --- |
| GET /metric-definitions | 404 | GET /observations/metric-definitions |
| POST /equipment/latest-snapshots | 404 | POST /observations (target=latest) |
| POST /monitor/history-samples | 404 | POST /observations (target=history) |
| GET /energy/metric-definitions | 404 | GET /energy/consumption/metric-definitions |
| POST /energy/consumption/samples | 405 | POST /energy/consumption/registered-samples |
| POST /energy/samples (hidden) | 405 | POST /energy/consumption/registered-samples |

GET /energy/consumption/samples stays visible and GET /energy/samples stays hidden. For observation discover by sourceKey and target. latest replaces a snapshot, history appends. Check /observations/latest with the same filters. For usage discover by GET /energy/consumption/metric-definitions?sourceKey=demo&meterId=m1&groupKey=power. Example for an interval metric:

`POST /api/v1/integration/energy/consumption/registered-samples`

```json
{"sourceKey":"demo","target":"energy","observedAt":"2026-11-18T10:15:00+08:00","taskNo":"TEST-01","items":{"power":{"m1":{"values":{"kwh":2.5},"intervalStartAt":"2026-11-18T10:00:00+08:00","intervalEndAt":"2026-11-18T10:15:00+08:00"}}}}
```

```json
{"code":200,"data":{"outcome":"stored","receiptId":"1","records":[{"meterId":"m1","groupKey":"power","recordId":"1"}]}}
```

Match receipt and history by meter, group and observed time. Retry only equivalent batches for unknown commits, resolve 409 before proceeding. Prices use /energy/pricing/hours without usage registration. Maintenance integration permits trusted credential-free reads and creates. Configurations are read-only here. Use authorized administration for changes. Check duplicates before any repeat create. Scheduling requires SCHEDULING_ADOPTED=true. See the six methods under Scheduling - Configuration, Records, Shifts and Teams with suffix “ - Integration”.

[plc-facts-v2](published/http-api/plc-facts-v2/README.md) · [acquisition-consumers-v1](published/http-api/acquisition-consumers-v1/README.md) · [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.md) · [quality-results-v1](published/http-api/quality-results-v1/README.md) · [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.md) · [energy-registered-ingest](published/http-api/energy-registered-ingest/README.md) · [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) · [scheduling-v1](published/http-api/scheduling-v1/README.md)

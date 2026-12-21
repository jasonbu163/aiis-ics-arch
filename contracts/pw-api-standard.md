# PW HTTP API conventions

[中文](pw-api-standard.zh-CN.md) · [HTTP conventions](pw-api-standard.md) · [Operation index](pw-api-index.md) · [Integration guide](pw-api-integration-guide.md)

## Operation template

Use one card per operation and adopted version. Fill both backend columns, mark unsupported operations explicitly and link the route, serializer and example. These are documentation conventions. Existing behavior takes precedence.

| Record on every card | Python | C# Plan |
| --- | --- | --- |
| Method, versioned resource, parameter location | Plural noun under /api/v1, path identity, query filters, JSON body for changes. Explicit actions such as /upsert remain. | Collection POST and GET, detail GET by path id. No upsert. |
| Unique operationId, English Tag and order | Copy operationId verbatim. One Tag per operation, sort full names alphabetically, suffix external groups with “ - Integration”. | Use one English Tag per operation, sorted alphabetically by full name. Preserve the unique C# operationId from JSON. |
| Access and adoption | Record user grants, trusted network, registration, consumer credentials and enabled modules separately. | Anonymous when Plan enabled. No login. |
| Required camelCase, omission, null | Task upsert requires taskNo. Omitted business values persist. Explicit null clears only nullable values. Performance integration status defaults to running even on updates. | Flat, case sensitive, reject unknown or duplicate keys. Only remark admits null. Six required fields below. |
| Numeric precision and time | Task custom numbers accept up to 12 fractional places ignoring trailing zeros, round to 5 with ties away from zero, reject over 10 integer digits after rounding. | Decimal inputs accept numbers or strings, reject excess nonzero precision. Output weight/thickness/width as strings with 4/3/2 places. Calendar time to seconds. |
| Pagination and ordering | Plan starts at page 1, pageSize 20 (1–100), createdAt/id descending by default. Acquisition history defaults to 50. | Same Plan defaults, fixed descending order. Offset beyond Int32 returns 422. |
| HTTP and business response | Check status, code and data, then outcome. Task errors include errorCode and details. Timestamp varies by contract. | Success code 200, message success, data, timestamp. Errors add errorCode, null data and optional errors. |
| Retry and idempotency | Reconcile task.commit_unknown by taskNo. Upsert can change state. Never replay a maintenance create blindly. | On 503 plan_write_outcome_unknown search by coilNo and confirm exact identity before retry. Duplicates yield 409. |
| Version, alias, retirement | Record snapshot, hidden aliases, removal status and successor. Check target adoption before cutover. | Verify Program and manifest at the chosen revision. No Python aliases. |

Python example card identity for GET /api/v1/acquisition-data/history uses operationId plc_facts_v2_history and Tag Acquisition - Data. Quality custom numbers allow 10 integer and 4 fractional digits. Manual Quality creation succeeds with HTTP 201 and code 200.

## Time windows

Business timestamps use Asia/Shanghai and `+08:00`. Encode the plus as `%2B` in query strings. Envelope timestamp, where present here, is Unix milliseconds. Only these Python GETs offer `endInclusive=true`:

- `/api/v1/plans`, `/api/v1/performances`, `/api/v1/quality/results` accept either or both createdFrom and createdTo with explicit offset or Z.
- `/api/v1/acquisition-data/history` requires both from and to with +08:00 for a range of at most seven days. Omit both for up to 50 recent unexpired samples.

When `endInclusive` is omitted or `false`, the range is half-open `[start, end)`. Adjacent windows count the shared boundary once. For equal or reversed bounds, Plan and Performance return HTTP 200 with an empty page, while Quality and acquisition history return HTTP 422. With `endInclusive=true`, all four include the exact endpoint, match only that instant for equal bounds and return HTTP 422 for reversed bounds. A whole-second endpoint includes .000000 but excludes .000001 after it. Adjacent closed windows share the boundary. Integration Plan and Quality remain half-open. C# has no such filter.

## Worked examples

C# serves [Swagger UI](http://127.0.0.1:18108/docs) only in Development. In all environments `GET /openapi.json` and `GET /openapi/v1.json` return the same v1 document. These operations are anonymous. Disabling Plan and restarting leaves only Service.

| Tag | HTTP | operationId |
| --- | --- | --- |
| Plan | GET `/api/v1/plans` | `AIISBackendappPlanEndpointsListPlansEndpoint` |
| Plan | GET `/api/v1/plans/{id}` | `AIISBackendappPlanEndpointsGetPlanEndpoint` |
| Plan | POST `/api/v1/plans` | `AIISBackendappPlanEndpointsCreatePlanEndpoint` |
| Service | GET `/health` | `GetServiceHealth` |

Synthetic C# requests with no Authorization. Use Content-Type application/json on POST. Success bodies below show selected fields. For a fresh coil, HTTP 200 returns PlanOut in data. Read its id before requesting a page.

```http
POST /api/v1/plans
Content-Type: application/json

{"coilNo":"EXAMPLE-001","grade":"G","spec":"S","weight":"1.2300","thickness":"0.123","width":"10.00"}
```

```json
{"code":200,"message":"success","data":{"id":1,"coilNo":"EXAMPLE-001","weight":"1.2300"}}
```

`GET /api/v1/plans?coilNo=EXAMPLE-001&page=1&pageSize=20` → HTTP 200

```json
{"code":200,"data":{"items":[{"id":1,"coilNo":"EXAMPLE-001"}],"total":1,"page":1,"pageSize":20,"totalPages":1}}
```

`GET /api/v1/plans?pageSize=101` → HTTP 422

```json
{"code":422,"message":"plan_invalid_request","data":null,"errorCode":"plan_invalid_request","timestamp":1800000000000,"errors":[{"field":"pageSize","rule":"pagination_range"}]}
```

[C# Plan](../platform-world/backend-csharp/README.md) · [PlanQueryIn](../platform-world/backend-csharp/app/Plan/Contracts/PlanQueryIn.cs) · [DTO](../platform-world/backend-csharp/app/Plan/Contracts/) · [Python Task](published/http-api/generic-task-workflow-v2/README.md) · [Quality](published/http-api/quality-results-v1/README.md) · [PLC](published/http-api/plc-facts-v2/README.md)

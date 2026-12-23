# PW HTTP API conventions

[中文](pw-api-standard.zh-CN.md) · [HTTP conventions](pw-api-standard.md) · [Operation index](pw-api-index.md) · [Integration guide](pw-api-integration-guide.md)

## Operation template

Use one card per operation and adopted version. Fill both backend columns, mark unsupported operations explicitly and link the route, serializer and example. These are documentation conventions. Existing behavior takes precedence.

| Record on every card | Python | C# Plan example |
| --- | --- | --- |
| Method, versioned resource, parameter location | Plural noun under /api/v1, path identity, query filters, JSON body for changes. Explicit actions such as /upsert remain. | GET by id or by-taskno. POST /plans/upsert for writes. |
| Unique operationId, English Tag and order | Copy operationId verbatim. One Tag per operation, sort full names alphabetically, suffix external groups with “ - Integration”. | The six field and seven Plan operations use Python IDs and tags and are included in the 240-operation total. |
| Access and adoption | Record user grants, trusted network, registration, consumer credentials and enabled modules separately. | User sessions and module grants. Token-free Integration on trusted loopback. |
| Required camelCase, omission, null | Task upsert requires taskNo. Omitted business values persist. Explicit null clears only nullable values. Performance integration status defaults to running even on updates. | Require taskNo. Preserve omitted fields. Validate explicit null by field. |
| Numeric precision and time | Task custom numbers accept up to 12 fractional places ignoring trailing zeros, round to 5 with ties away from zero, reject over 10 integer digits after rounding. | Apply Task numeric rules. Shanghai time with microseconds. |
| Pagination and ordering | Plan starts at page 1, pageSize 20 (1–100), createdAt/id descending by default. Acquisition history defaults to 50. | Same Plan defaults with sortOrder. |
| HTTP and business response | Check status, code and data, then outcome. Task errors include errorCode and details. Timestamp varies by contract. | Task envelopes with millisecond timestamp. |
| Retry and idempotency | Reconcile task.commit_unknown by taskNo. Upsert can change state. Never replay a maintenance create blindly. | Reconcile task.commit_unknown by taskNo before further action. No automatic retry. |
| Version, alias, retirement | Record snapshot, hidden aliases, removal status and successor. Check target adoption before cutover. | Hidden by-task alias and three retired actions returning 410. |

Python example card identity for GET /api/v1/acquisition-data/history uses operationId plc_facts_v2_history and Tag Acquisition - Data. Quality custom numbers allow 10 integer and 4 fractional digits. Manual Quality creation succeeds with HTTP 201 and code 200.

## Time windows

Business timestamps use Asia/Shanghai and `+08:00`. Encode the plus as `%2B` in query strings. Envelope timestamp, where present here, is Unix milliseconds. Only these Python GETs offer `endInclusive=true`:

- `/api/v1/plans`, `/api/v1/performances`, `/api/v1/quality/results` accept either or both createdFrom and createdTo with explicit offset or Z.
- `/api/v1/acquisition-data/history` requires both from and to with +08:00 for a range of at most seven days. Omit both for up to 50 recent unexpired samples.

When `endInclusive` is omitted or `false`, the range is half-open `[start, end)`. Adjacent windows count the shared boundary once. For equal or reversed bounds, Plan and Performance return HTTP 200 with an empty page, while Quality and acquisition history return HTTP 422. With `endInclusive=true`, all four include the exact endpoint, match only that instant for equal bounds and return HTTP 422 for reversed bounds. A whole-second endpoint includes .000000 but excludes .000001 after it. Adjacent closed windows share the boundary. Integration Plan and Quality remain half-open. The C# candidate supports these bounds on all four routes.

## Worked examples

The isolated C# candidate with all modules enabled covers 240 public operations in 54 groups, including 51 Integration operations. The API uses SharedDev exclusively and refuses DDL when tables are missing. Owner acceptance is pending. Frontends, live databases and field devices remain unchanged.

Use a Bearer token from the same backend. This synthetic example is for isolated development only.

```http
POST /api/v1/plans/upsert
Content-Type: application/json
Authorization: Bearer <access>

{"taskNo":"EXAMPLE-001","priority":5}
```

`GET /api/v1/plans/by-taskno/EXAMPLE-001` → HTTP 200

`GET /api/v1/plans?pageSize=101` → HTTP 422

[C# Plan](../platform-world/backend-csharp/README.md) · [Workflow](../platform-world/backend-csharp/app/Plan/Workflow/) · [Task](../platform-world/backend-csharp/app/Task/) · [Python Task](published/http-api/generic-task-workflow-v2/README.md) · [Quality](published/http-api/quality-results-v1/README.md) · [PLC](published/http-api/plc-facts-v2/README.md)

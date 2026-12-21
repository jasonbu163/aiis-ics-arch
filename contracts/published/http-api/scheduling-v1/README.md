# Scheduling Integration API v1

> The group name below belongs to the snapshot. In current Swagger, use Scheduling - Configuration - Integration (GET /effective-config), Scheduling - Records - Integration (POST /records, GET /records, GET /records/{id}), Scheduling - Shifts - Integration (GET /current-shift) and Scheduling - Teams - Integration (GET /teams). [HTTP conventions](../../../pw-api-standard.md) · [Operation index](../../../pw-api-index.md) · [Integration guide](../../../pw-api-integration-guide.md)

[中文](README.zh-CN.md) · [OpenAPI](openapi.json) · [Push example](examples/push.json)

The public routes under `/api/v1/integration/scheduling` use Shanghai business days and appear in Swagger as `Integration - Scheduling`. Once `SCHEDULING_ADOPTED` is enabled, any caller that can reach the service can read and push records without an authorization header, API key, or cookie. Public responses omit contact phone numbers and audit-user identifiers. User operations and configuration management continue to use the private API.

| Operation |
| --- |
| `POST /records` |
| `GET /records?startDate=2026-12-14&endDate=2026-12-14&page=1&pageSize=20` |
| `GET /records/{id}` |
| `GET /effective-config?date=2026-12-14` |
| `GET /teams` |
| `GET /current-shift?at=2026-12-15T02:30:00%2B08:00` |

List date bounds are inclusive, `source` is exact, and `pageSize` runs from 1 to 100. Records sort by descending business date and ID. `effective-config` returns a null version in a coverage gap, plus enabled field definitions and any applicable enabled shifts. The write service picks the effective version. The caller may send `versionId` to reject stale configuration. Send distinct enabled `shiftCode` values within one record and an enabled `teamId` per shift. `items` uses the defined case-sensitive keys. Put whole-record values in record `items` and per-shift values in each shift's `items`.

The server fixes `source=integration` for every public push. All callers share the `externalRef` namespace. Use a stable, globally unique reference and retry with the same reference and equivalent body. The success envelope includes `code: 200`, `message`, `timestamp` in milliseconds, and typed `data`. POST returns `data.id` and `data.created`. An equivalent replay returns the same ID with `created: false`. Object key order and shift array order do not affect the original request fingerprint. A changed payload with the same reference returns 409. Replay detection runs before dynamic configuration validation. New requests validate the current configuration and commit the record and shifts together.

Time-of-day shift definitions are Shanghai local clocks. Recorded start and end serialize with `+08:00`. A shift crossing midnight belongs to its start date. Point queries accept an offset-aware timestamp and return all matching snapshots using `start <= at < end`. A migrated shift with unknown times cannot match an instant.

Unknown records return 404. Conflicting replays and absent or stale versions return 409. HTTP 422 has two documented response shapes. Invalid parameters or request bodies return a `detail` array with field locations. Domain validation such as a reversed date range or an unavailable team returns `code`, `message`, `errorCode: scheduling.invalid`, and `data: null`. Other domain failures use the same envelope with their documented error keys. An unadopted module returns 503.

## Example without credentials

Run this example from this directory against the adopted isolated service. Check the date, version, shifts, teams and external reference first.

```sh
curl --json @examples/push.json http://127.0.0.1:18321/api/v1/integration/scheduling/records
```

Read the returned ID at `GET /records/{id}` to see `data.source=integration`. Two callers that send the same reference and equivalent body receive the same ID.

## Cutover for previous callers

Historical Web, migrated and machine-specific sources keep their original values. A reference in a former machine source is independent of the `integration` namespace, so resending after cutover may add a record. Reconcile historical receipts first and submit only outstanding work. Historical records already stored with `source=integration` follow the replay rules above.

Network reachability and adoption for a formal deployment require separate approval. See the [backend Scheduling guide](../../../../platform-world/backend-python/app/scheduling/README.md) for adoption and cutover.

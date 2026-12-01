# Maintenance Records Integration API v1

[中文](README.zh-CN.md) · [OpenAPI](openapi.json) · [Approved scope](../../../../plans/ARCH-MAINT-001-maintenance-records/spec.md)

Each record type is independent. Requests use `Authorization: Bearer <machine-token>`. The backend receives `MAINTENANCE_MACHINE_GRANTS` as a private JSON object keyed by the lowercase SHA-256 hex digest of each high-entropy token. Each grant has a stable `source` of 1–64 ASCII letters, numbers, dots, underscores or hyphens and optional `read` and `create` arrays of record types. An empty object disables machine access. Web creates use `web`. The server owns `source` and preserves it through later edits. A read grant includes web records and all enabled fields for the granted record type.

| Operation | Path under `/api/v1/integration/maintenance` |
| --- | --- |
| Field definitions | `GET /field-configs?recordType=<type>`, with read or create access to that type |
| Paginated records | `GET /<type>?page=1&pageSize=20&source=sma`, with read access |
| Record by ID | `GET /<type>/{id}`, with read access |
| New record | `POST /<type>`, with create access |

Types are `stop-records`, `fault-logs`, and `maintenance-logs`. Field values go in `items` keyed by the configured stable field keys. Get enabled definitions before sending custom values. For stops and faults, business timestamps carry an offset and responses use Shanghai `+08:00`. For maintenance logs, dates are date-only and the configured `maintenanceId` must already exist. List bounds `from` and `to` are inclusive, applying to start time, occurrence time or last maintenance date respectively. Page sizes are 1–100.

A successful POST returns HTTP 200 with the Core success envelope containing `data.id`. Read that ID back through the matching GET endpoint with read access. Every successful POST creates a record. If a response is lost, check the list and record contents before deciding whether to submit again. Invalid/missing credentials return 401, missing grants 403, missing detail 404 and invalid data 422.

Examples use fixture data. [Stop POST](examples/stop.json) · [Fault POST](examples/fault.json) · [Log POST](examples/maintenance.json)

The private stop URL remains `/api/v1/stop-records` under its existing `auxiliary` permission. The maintenance and item paths keep their existing authority and response forms. Public and private records share Swagger groups; each operation indicates its audience. See the approved scope for migration and adoption gates.

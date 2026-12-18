# Maintenance Records Integration API v1

**Breaking change on the same v1 paths.** Send `equipmentCode` on creation. Use an enabled `maintenanceType` for the optional project and log `id` for identity. Remove top-level `maintenanceId`, `maintenanceName`, `maintenanceCode` from writes and response handling. Remove `maintenanceId` and `equipmentName` from list and business-key filters. These obsolete inputs, including snake_case equivalents, return 422. Keys within custom `items` still follow field definitions. Private `/maintenance/items` and `/items` return 404.

Pre-change Git HEAD `91e0fd692dfa23f5585270d619714415dad4f328` + uncommitted ARCH-MAINT-005 r4 (openapi.json SHA-256 `f006e0a08abbed3d6555504296d57eafc86405ad190d07322972bb24a4827d1b`).

[中文](README.zh-CN.md) · [OpenAPI](openapi.json) · [Record scope](../../../../plans/ARCH-MAINT-001-maintenance-records/spec.md) · [Status and type scope](../../../../platform-world/plans/ARCH-MAINT-002-stop-status-and-types/spec.md)

Maintenance integration endpoints require no authentication. Any reachable client can read enabled field definitions and records (including web entries) and create records. Restrict exposure to trusted networks. The server assigns `web` to web entries and `integration` to integration entries and preserves the source on edit. Custom fields must be enabled and writable via API.

| Operation | Path under `/api/v1/integration/maintenance` |
| --- | --- |
| Field definitions | `GET /field-configs?recordType=<type>` |
| Enabled type options | `GET /type-configs?recordType=<type>` |
| Paginated records | `GET /<resource>?page=1&pageSize=20&source=integration` |
| Record by ID | `GET /<resource>/{id}` |
| New record | `POST /<resource>` |

Types are `stop-records`, `fault-logs`, and `maintenance-logs`. Field values go in `items` keyed by the configured stable field keys. Get enabled definitions before sending custom values. For stops and faults, business timestamps carry an offset and responses use Shanghai `+08:00`. For maintenance logs, dates are date-only. List bounds `from` and `to` are inclusive, applying to start time, occurrence time or last maintenance date respectively. Page sizes are 1–100.

Resources are `stop-records`, `fault-logs` and `logs`. Keep `recordType=maintenance-logs` for configuration. The old `/maintenance-logs` list, detail and POST remain hidden aliases.

Top-level `lineCode` is 1–64 trimmed characters and required for stops. Optional `taskNo` is trimmed, accepts 1–50 ASCII letters, digits, dots, underscores or hyphens and is uppercased. Omit optional codes or use null. Blank codes return 422.

Use `GET /<resource>/by-linecode/{lineCode}` and `GET /<resource>/by-taskno/{taskNo}` on all three resources, plus `GET /fault-logs/by-equipmentcode/{equipmentCode}` for faults and `GET /logs/by-equipmentcode/{equipmentCode}` for maintenance logs. Example `GET /logs/by-taskno/TASK-001`. These support `source`, `from`, `to`, `page` and `pageSize`. For multiple codes or codes containing slashes use list parameters, e.g. `GET /fault-logs?lineCode=LINE-01&taskNo=TASK-001&equipmentCode=FEED-01`. Match complete codes, intersect filters before counting, then sort by business time and ID descending. Default page 1, size 20. No matches return 200 with zero `data.total` and empty `data.items`.

For a stop, `endTime` omitted or null produces `active`. An end time at or after `startTime` produces `completed`. An earlier end time returns 422. The optional POST `status` input is accepted for legacy clients. List and detail return the status derived from the record's end time, including older records.

Discover `stopType` and `maintenanceType` for new records through `GET /type-configs` with `recordType=stop-records` or `maintenance-logs`, respectively. The success envelope contains `data.recordType` and `data.items`, ordered by `sortOrder` then `code`. Each item has `code`, `labelZh`, `labelEn`, and `sortOrder`. Submit the exact configured code. Unknown, wrong-category and disabled types return 422. Omission and null keep their previous semantics. Known legacy aliases still map to their stable code, including `routine` to `daily`. Check actual caller values before adopting the migration.

A successful POST returns HTTP 200 with the Core success envelope containing `data.id`. Read that ID back through the matching GET endpoint. Every successful POST creates a record. If a response is lost, check the list and record contents before deciding whether to submit again. Missing records return 404 and invalid data returns 422.

The examples assume no required custom fields. Check field definitions and write access before submitting. [Stop POST](examples/stop.json) · [Fault POST](examples/fault.json) · [Log POST](examples/maintenance.json)

Public Swagger tags end in ` - Integration`.

### Log equipment and due dates

Send a top-level `equipmentCode` (1–64 characters after trimming, repeats allowed, no registration). Blank, null or overlength inputs return 422. Historical equipment codes may be null. `GET /logs?equipmentCode=FEED-01&status=warning&page=1&pageSize=20` uses exact matching. Business-key log routes also accept status.

The server ignores supplied values of `nextDate` and `status` after input validation. Add `cycleDays` (0–2147483647, zero means same day) to `lastDate` (YYYY-MM-DD). Out-of-range dates return 422. Missing inputs give null and pending. Reads and filters compare the result with the Shanghai calendar date without saving. Negative days mean overdue, 0–7 warning, 8 or more normal. For a log dated 2026-11-30 with an interval of seven days, a read on that date gives 2026-12-07 and warning.

### Quick entry and manual fault records

1. Administrators maintain projects in Configuration Management using the existing `maintenanceType` codes. Check `GET /type-configs?recordType=maintenance-logs` first. [Quick entry](examples/maintenance.json) sends only equipment code, project, date and operator to `POST /logs`. Use daily or replace it with an enabled project such as lubrication. Read `GET /logs/{id}` with the returned `data.id`. Without an interval, the due date is null and status is pending. Each POST creates a separate log. The integration API allows omission of the project.
2. Stop records retain their existing workflow. Operators can manually archive a resolved fault. No record is generated automatically. In Field Management, administrators select fault logs and add [four string fields](examples/fault-fields.json), all optional, enabled, visible in the list, editable on the web and writable via API. Preserve existing definitions. The example is not installed automatically. The keys are `operator`, `faultCause`, `correctiveAction` and `handlingResult`.
3. Check keys and permissions with `GET /field-configs?recordType=fault-logs`. Send the [archive example](examples/fault-archive.json) to `POST /fault-logs` with all four values inside `items`. Read `data.items` via `GET /fault-logs/{id}`. The original fault example still works without this setup.

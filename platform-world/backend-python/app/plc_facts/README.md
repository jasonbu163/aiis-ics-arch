# PLC facts owner

## ARCH-ACQ-004 r3 source management

The runtime profile contains only `target`, with the existing `schemaRevision` field retained for diagnostics. An active administrator registers one row per PLC with `plcId`, `instanceId`, `sourceGeneration` and the display label `sourceType`. Samples match only the three identifiers; DB is supplied with each sample. Realtime reads require current registration; unexpired history remains readable independently. [Management OpenAPI](../../../../contracts/published/http-api/plc-facts-v2/openapi-acquisition-sources-r4.json) · [Migration and recovery](../../scripts/plc_facts_maintenance/README.md#r3-single-table-migration-and-recovery)

The exact revision rule for older releases applied to those cutovers. Current runtime reads use the [dependencies below](#read-dependencies). Explicit maintenance can still require an exact revision. Observation reads evidence internally under its own safeguards.

The sample POST and five GETs require no Bearer in development; management requires an active administrator. Registration is not device authentication. Web copies the three identifiers from the saved row. A takeover needs version checking, explicit confirmation and a new generation for that PLC. Reconcile the old queue first; history is not rewritten.

Confirmed deletion removes the source row and stops its uploads without deleting history. It also removes that row's retired-generation list; after facts and latest values disappear, an old generation may no longer be detectable. Use a never-used generation when registering the PLC again.

## v2 sample endpoint

`ARCH-BE-012 r4` adds one PLC/DB sample write, per-point latest values, history and detail. `PLC_FACTS_V2_ENABLED` defaults to `False` and `PLC_FACTS_V2_PROFILE_FILE` defaults to empty. The following is the historical `5f7a9c1e3b25` predecessor format, used only as explicit import input by frozen r2 tooling before r3 migration.

```json
{
  "target": {"alias": "dev-example", "serverUuid": "00000000-0000-4000-8000-000000000001", "schema": "fixture_schema", "schemaRevision": "5f7a9c1e3b25"},
  "instances": [{"instanceId": "external-a", "sourceType": "external"}],
  "sources": [{"plcId": "PLC-A", "instanceId": "external-a", "sourceGeneration": "gen-a", "dbNumbers": [21]}],
  "readScopes": {"admin": [{"plcId": "PLC-A", "dbNumbers": [21]}]}
}
```

The predecessor used `instances` and `sources`; r3 checks the three identifiers against the database. Any sender may omit group and configuration revision or send null. The backend stores historical source type at ingestion. Older rows with unverified source type use null.

The predecessor's `readScopes` is retained as pre-migration reconciliation material. See the [v2 contract](../../../../contracts/published/http-api/plc-facts-v2/README.md).

To preserve the original decimal precision, both v2 JSON value fields internally store `good` REAL and LREAL values as validated numeric text. Reads validate it by `dataType` and emit a JSON number. Other point types retain their JSON types. This representation preserves negative zero and scientific notation without expanding very small exponents.

`2c4e6a8b0d12` introduced the tables, and `4e6a8b0d2f14` named them. The r3 head is `7b9d1f3a5c7e`. Each `plc_facts_history` row stores one complete sample and each `plc_facts_latest` row stores one latest point. At that earlier stage, the profile and database revision had to match exactly. The [v1 contract](../../../../contracts/published/http-api/plc-facts-v1/README.md) documents the retired routes, seven tables and maintenance commands. BE-010 credentials use their own scope and must match their target revision. See [ARCH-ACQ-003](../../../../plans/ARCH-ACQ-003-acquisition-data-optional-filters/spec.md) and [v2 maintenance](../../scripts/plc_facts_maintenance/README.md).

## Stable reading and delivery state

`da6c32f8a701` tracks the committed order for each PLC/DB and preserves expiry gap metadata. Service-authenticated consumers choose a starting position, use a lease, register pending work, and advance only by ACK. The backend does not duplicate point values or POST bodies. See the [consumer contract](../../../../contracts/published/http-api/acquisition-consumers-v1/README.md).

`ACQ_CONSUMPTION_CREDENTIALS_FILE` points to an owner-only private JSON file outside the repository. An empty setting grants no access. The file holds `grants` entries containing a lowercase hex `sha256` digest of a high-entropy Bearer, `consumerId`, exact `plcId` and `dbNumber`, and a `permissions` array. Permissions are `create`, `read`, `run`, `lease`, `pending`, `ack` and `target`. Restart the backend to reload the file. The regular acquisition profile retains its existing format.

The successor migration requires an inspected maintenance target. Pause writes and cleanup, isolate old and direct writers, and wait for in-flight transactions. For a separately approved target, the maintenance operator provides `ACQ_CONSUMPTION_EXPECTED_SCHEMA`, `ACQ_CONSUMPTION_EXPECTED_SERVER_UUID`, and `ACQ_CONSUMPTION_WINDOW_CONFIRMED` (`<schema>:<serverUuid>`). These confirm the inspected maintenance window. Deployment still requires database privilege isolation. The migration keeps existing facts, latest values and registration, installs database guards, then fixes a cutoff for backfill. Reconcile the index and verify the guards and exact revision before resuming writes on the successor profile. The new expiry path retains event evidence. After interruption keep writers stopped, inspect the target, guards and partial objects, then rerun after resolving conflicts. Recovery must not clear facts or replace the migration with Alembic stamp.

## ARCH-ACQ-007 runtime layout

After the approved table-name cutover, the source uses `acq_plc_source_registry`, `acq_plc_facts_history` and `acq_plc_facts_latest` plus the six existing consumption tables. Sample writes, source changes, v3 capability checks, consumption and evidence keep full checks for all nine InnoDB tables, key constraints and active consumption. A stale profile revision or an unrelated later database migration leaves compatible layouts available. Writes and successful duplicate receipts require a matching consumption event. Explicit cleanup confirms the actual Alembic revision. [Cutover and recovery](../../scripts/plc_facts_maintenance/README.md#arch-acq-007-table-name-cutover)

## Read dependencies

The [runtime guard](crud/sync_v2_maintenance.py) verifies the configured instance UUID, schema, MySQL 8.4 and UTC+08:00 clock. Each read checks the required InnoDB tables, columns and primary keys. A global Alembic revision alone cannot establish compatibility. Routes below are relative to `/api/v1`.

| GET | Required data |
| --- | --- |
| `/admin/acquisition-sources` | Registration fields and revision. Requires an active administrator. |
| `/acquisition-data/options` | Current registrations and both the history and latest branches. A failed branch cannot yield a partial list. |
| `/acquisition-data/options?view=history` | Unexpired history only. |
| `/acquisition-data/latest` and `/acquisition-data/latest/browse` | Current registration and latest points within the current instance and generation. |
| `/acquisition-data/history` | Unexpired summaries and `points_json` for counts. |
| `/acquisition-data/history/{id}?fullSample=true` | Full history including `ingest_contract`. |

If only `ingest_contract` is missing, the detail, v3 capability probe and protected writes reject the request. The other reads can still succeed. Check `operation`, `stage` and `reason` in sanitized logs and use the [recovery guide](../../../docs/python-typescript-operations.md). Never infer write readiness from a list response.

## Complete v3 samples

Follow the [maintenance steps](../../scripts/plc_facts_maintenance/README.md#history-contract-column) first. Replace all read services before enabling [v3 discovery and writes](../../../../contracts/published/http-api/plc-facts-v3/README.md). Runtime checks the actual layout, target and Shanghai clock independently of unrelated migrations. A missing required column returns 503 for the operations that depend on it. v2 keeps 512 points and 524288 bytes. v3 allows 1024 points and 1048576 bytes. Both share identities, events and transaction boundaries. Consumer targets require authorized v2 writes.

History detail and authorized next require `fullSample=true` for v3 or return 409. Explicit requests include `ingestContract`, with null for unrecorded versions. Latest merges unexpired points from the active source and generation and can exceed the per-sample limit. Use a history ID to reconcile a complete sample.

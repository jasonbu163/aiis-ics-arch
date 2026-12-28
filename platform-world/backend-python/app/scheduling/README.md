# Scheduling

[简体中文](README.zh-CN.md) · [Public API](../../../../contracts/published/http-api/scheduling-v1/README.md)

The registry mounts user operations under `/api/v1/scheduling`. Grant `scheduling.read`, `scheduling.write`, and `scheduling.config` through the platform role policy. The legacy `auxiliary` permission does not grant access to Scheduling. Day-to-day reads and writes depend on the schema and business constraints, and do not gate on the global Alembic revision number.

## Explicit adoption

Confirm the target, backup, and migration path in the database maintenance window. The Scheduling migration adds six tables and the default `workContent` field. The manifest defaults to enabled. Restrict anonymous reads and writes before upgrading. TS controls its menu independently with `VITE_SCHEDULING_ADOPTED`. Publish a version for the intended date with an authorized user.

## Legacy Scheduling retirement

The old APIs return HTTP 404. The old bookmark opens Scheduling subject to page access. Successor revision `d8d7570f46c3` drops the three legacy tables. Run it online with `-x scheduling_retire_target=SCHEMA:UUID`. Dropping nonempty tables also requires approval and `-x scheduling_retire_rows=delete`. Verify a backup, drain legacy writes and check dependencies before applying the revision.

For legacy data that must be retained, use `uv run python -m scripts.scheduling_migration.main --help` for read-only inventory and approved backfill before retiring those tables. The command reports when the old tables have been retired. Restoring legacy records requires separate authorization and a verified backup.

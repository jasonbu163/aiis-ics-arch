# Maintenance records

[HTTP conventions](../../../../contracts/pw-api-standard.md) · [Operation index](../../../../contracts/pw-api-index.md) · [Integration guide](../../../../contracts/pw-api-integration-guide.md)

[中文](README.zh-CN.md) · [Integration contract](../../../../contracts/published/http-api/maintenance-records-v1/README.md)

Maintenance owns stop records, fault logs and maintenance logs. Each type stores and validates its own custom fields. The StopRecord model has a single mapping, exported through the maintenance manifest. Old imports through the auxiliary model package identify the same class.

Teams and shifts belong to Scheduling. Private maintenance uses user Bearer. In legacy mode stops use auxiliary and faults/logs use maintenance. In actions mode use maintenance.stop_records for stops and maintenance.records for faults/logs, each with .read or .write. Swagger Tags do not grant permissions. Disable maintenance to remove its stop, fault and maintenance routes. Private record lists include the enabled `fieldDefinitions` so the authorized page can render fields. Admin configuration uses `/maintenance/field-configs`.

Maintenance integration endpoints require no authentication. Any reachable client can read enabled field definitions and records (including web entries) and create records. Restrict exposure to trusted networks. The server assigns `web` to web entries and `integration` to integration entries and preserves the source on edit. Custom fields must be enabled and writable via API. The additive revision `63ee9a7124d0` preserves existing records and their time representations. Actual database and service adoption require a separately approved target.

Stop status follows the saved time range. No end time means `active`. An end time at or after the start means `completed`. Older records are interpreted at read time, including status filters. A private update retains the previous end time when omitted and clears it when explicitly null. The stored duration follows the existing write contract.

Apply the additive Alembic revision `b3a950e71c24` before using type settings. It creates `maintenance_type_definitions` with bilingual defaults and preserves the ledger tables. Administrators use `/maintenance/type-configs?recordType=stop-records|maintenance-logs`. Codes are immutable and unique without regard to case inside their category. Existing aliases are reserved. The corresponding business list supplies `typeOptions`, including disabled options, while the public discovery endpoint supplies enabled options only. Audit existing caller codes before adoption. Roll back the application while retaining the table and business rows. The former UI may show only the raw code for a new type.

Before the migration, private lists can still show existing records with raw codes and empty type options. Type configuration and writes that assign a type return HTTP 503 until the table is ready.

Migration `a14c802e71b5` adds ledger codes with non-unique indexes. Resolve custom key conflicts before upgrading. Private CRUD uses `/maintenance/{stop-records,fault-logs,logs}` with hidden legacy paths and unchanged permissions.

### Breaking change and recovery

Create each log with a repeatable equipment code. Projects use the maintenanceType dictionary. Omitting the code on update preserves it, including a missing historical value. The server computes due dates and current Shanghai status. See the integration contract for the four optional manual fault archive fields. Both item CRUD paths are retired.

For MySQL upgrades and downgrades set `MAINT_RETIRE_EXPECTED_SCHEMA` and `MAINT_RETIRE_EXPECTED_SERVER_UUID` from independently verified target records. Stop writes and hot reload. Verify the instance, database, grants, time zone, scripts and callers. Take a consistent full backup, record its checksum and source version, restore separately, compare and rehearse. Before upgrading from `f68a51bd2390` to `c716ab3d90ef`, recheck structure and cross-schema dependencies. Require zero maintenance rows and zero non-null maintenance_logs.maintenance_id values. Stop and report on any data, dependency, drift or insufficient privileges. Never detach records automatically. Global metadata visibility is checked during migration. Refer insufficient access to the authorized maintainer. Compare retained keys, values, times, JSON, configuration and the non-unique equipment index.

Before the first DDL statement, the migration checks views, triggers, routines and events. It stops for references to `maintenance`, `maintenance_logs` or `maintenance_id` in the target schema and for target-qualified references from other schemas. Positional inserts depend on column count and order. Review dynamic SQL, external scripts and indirect calls manually while writes are paused.

Safe downgrade to `f68a51bd2390` restores an empty table, original indexes and an all-null nullable column without a foreign key. On MySQL DDL failure keep writes paused, inspect revision and structure and avoid retries or stamp. For partial DDL or unsafe downgrade, protect subsequent changes and verify an independent restore before an approved paired application and database rollback.

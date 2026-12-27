# AIIS ICS Architecture Backend

[Fresh installation without a proxy on Mac, Windows 11 and Linux](../deployment/install.md)

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](../deployment/sources.md)

Production with external MySQL, select one pair with CRUD by default · [Win11](../deployment/windows/external.md) · [Linux](../deployment/linux-prod.md)

**Local MySQL browsing.** When running host source with `uv run run.py` on loopback (`127.0.0.1`, `::1` or `localhost`) outside testing, set the connection once with `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD` and `MYSQL_DATABASE`. Process monitoring, equipment status, energy consumption and acquisition browsing can omit `PW_TARGET_JSON` or leave it empty. Keep the applicable `OBSERVATION_ENABLED` and `PLC_FACTS_V2_ENABLED` flags, permissions and private `OBSERVATION_SCOPES_JSON` (observation document without target). Docker, production, packaged and test entrypoints keep their target requirements.

**Explicit targets.** Use `PW_TARGET_JSON={"serverUuid":"<approved UUID>","schema":"<approved database>"}` for registered uploads, energy and PLC writes and protected runtime operations. The original four fields including `alias` and `schemaRevision` remain valid. Maintenance keeps its full binding. Empty objects no longer qualify. Each module prefers its own `OBSERVATION_PROFILE_FILE` (full document) or `PLC_FACTS_V2_PROFILE_FILE` (four-field target only). Invalid active settings fail closed. Browsing grants no write capability.

Energy and PLC check the connected database and any explicit UUID. Pure observation browsing checks a supplied schema against configuration without querying the instance. An unbound read cannot detect a replacement instance or a misconfigured main database. Restrict account access to the intended database. Stop the service, verify the instance, database and grants independently, then restart after changing configuration. Never reuse another site's UUID or grants. Restore the four-field binding and original scopes before reverting code.

[Windows 11 installation · Python + TS and C# + JS on one database](../deployment/windows/shared.md) · Install once and run one pair at a time. Both default to single-schema CRUD.

[Windows single-host operations · Python + TS / JS](../deployment/windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

[Python and C# backend configuration](../docs/backend-configuration-guide.md)

Use v2 by default for up to 512 points per sample. Opt into [Full DB upload v3](../../contracts/published/http-api/plc-facts-v3/README.md) for 1–1024 points with a limit of 1,048,576 UTF-8 request bytes including whitespace.

[HTTP conventions](../../contracts/pw-api-standard.md) · [Operation index](../../contracts/pw-api-index.md) · [Integration guide](../../contracts/pw-api-integration-guide.md)

Chinese version: [README.zh-CN.md](README.zh-CN.md)

This directory is the reusable FastAPI/SQLAlchemy Core. It owns authentication, system administration, module discovery, schema maintenance and project-neutral business APIs. Consuming projects add business modules without editing the Core composition root.

## Core modules

~~~text
app/
├── user/             # authentication and account APIs
├── system/           # dictionary APIs
├── control_agent/    # backend-side CA authorization contract
├── schema_maintenance/
├── equipment_observation/  # device status, process history and meter data
├── plc_facts/        # acquisition and consumers
├── auxiliary/        # legacy compatibility. Teams and shifts belong to scheduling
├── maintenance/      # stop, fault and maintenance records
├── energy/           # unique price owner
├── aiis_demo/        # opt-in reference module
└── module_registry.py
~~~

Every ordinary module opts in with app/<module>/manifest.py. enabled=False hides its API routes; Registry discovery never creates tables. user and control_agent remain explicit security/runtime boundaries in app/router.py.

Both backends use the same MySQL database and tables in each environment. Keep no permanent second database. Only explicitly approved Python Alembic migrations may change the shared schema. C# uses EF Core to map existing tables without automatic creation, migration or a separate migration chain. The existing schema-maintenance actions `initialize` and `upgrade` create whole missing tables directly from SQLAlchemy metadata without calling Alembic. They cannot substitute for shared database migrations. Existing authorizations for isolated use and non-DDL maintenance remain unchanged.

The old collector status, monitor history and PLC DB-block raw/latest endpoints have retired. For process history, use [equipment_observation](app/equipment_observation/README.md) with `monitor-observation-read` and the configured device scope. HMI and customer-specific rules/data remain in consuming projects. Public modules may own reusable domain Models / Schemas / Services / CRUD and business APIs; [energy](app/energy/README.md) owns prices and scheduling owns teams and shifts and maintenance owns stop, fault and maintenance records, without customer data or rules.

## Runtime boundaries

- FastAPI request handlers call async Service/CRUD layers and never poll a PLC.
- DAA owns local PLC acquisition. DAA-010 r8 subsequently covered controlled v2 reporting on macOS with a pre-created profile directory. Native Windows, full Stage C and field adoption remain separate. The frozen control-agent remains unchanged but its old direct-database snapshot path is incompatible with an upgraded schema. Field Flow is an independent field-process runtime under its own scope.
- Celery, Redis, Beat, Flower and Python Worker runtime are not dependencies of this Core.
- The Core baseline is the single `d4e6f8a0b2c4` Alembic root for fourteen Core tables. Its upgrade operations and
  fourteen-table SQLAlchemy metadata subset are mechanically checked by `tests/test_core_migration_baseline.py`; private project
  repositories retain their own historical migration graphs. The `a6c8e0f2b4d6` successor adds only `energy_prices`;
  `b8d0f2a4c6e8` adds only `energy_price_hours`, bringing the price-only fixture to sixteen tables. The reintegration and sample successors are described below. Prepare schema explicitly before runtime adoption.

## Facts and business integration as of 2026-12-22

[BE-009 facts](../../contracts/published/http-api/plc-facts-v1/README.md) and [BE-010 typed business integration](../../contracts/published/http-api/business-integration-v1/README.md) received Owner acceptance on 2026-11-05 (r1 and r2). The routes have since retired. Isolated MySQL checks do not establish target adoption.

The API-only `plc_facts` owner exposes v2 and v3 sample ingestion and acquisition reads. The source successor `3d5f7a9c1e23` retires the seven v1 facts and two old snapshot tables; it preserves v2 and Projection metadata. BE-010 adds four owner business/receipt tables and bounded 13-table/41-column time compatibility, with the source order `f6a8c0e2b4d6` → `0a2c4e6f8b10` → `1b3d5f7a9c20`. Schema existence is not target adoption. Isolated synthetic time adoption did not convert real history. See the [facts maintenance guide](scripts/plc_facts_maintenance/README.md), [business-time adoption guide](scripts/business_time_adoption/README.md) and owning task records; this README does not authorize running those operations.

## Local checks

~~~bash
uv sync
uv run python -m compileall -q app core database projection scripts tests main.py build.py
uv run pytest -q
~~~

Static migration checks may run `uv run alembic heads`, `uv run alembic history` and offline SQL rendering with
placeholder settings. Do not run migrations against a real database as part of a source-only check. Use a separately
approved non-production database task for schema work.

The approved `ARCH-DOCKER-001` smoke builds this image from the backend source and reuses it for the one-shot
`alembic upgrade head` service and the API service. It connects only to the Compose `mysql:3306` service on a
disposable MySQL `8.4.6` volume; the smoke env is ignored and must be removed after every run.

## Host-source startup

[Daily startup](../docs/python-typescript-development.md) · [Docker](../deployment/python-typescript/README.md) · [Standalone package](../deployment/standalone/python-typescript/README.md) · [Troubleshooting](../docs/python-typescript-operations.md)

For Python + TS with a ready database, check `.env` and run `uv run run.py` here. Use the [development guide](../docs/python-typescript-development.md) for new databases and account setup. Neither Alembic nor normal API startup creates login accounts. The bootstrap switches apply to explicit maintenance only.

A healthy process can still reject a particular read. When a PLC view returns 503, consult [read dependencies](app/plc_facts/README.md#read-dependencies). Verify the active profile, target, clock and required layout. Unrelated changes to the global revision do not require profile edits. Back up and approve changes to affected tables before migration.

`uv run run.py` keeps hot reload enabled and shows readable text in the terminal. API logs still go to
`logs/api.log` and `logs/api-error.log` as JSON Lines under the configured `LOG_DIR`. Set `LOG_LEVEL=DEBUG`
to see individual loaded and skipped modules.

## Packaging

main.py is the reload-disabled application entry; run.py is the local development entry. build.py is an optional PyInstaller source package path and never copies a real .env, data dump or customer input. See BUILD.md.

## Single-host Docker entry

[Python + TS](../deployment/python-typescript/docker-compose.prod.yml) and [Python + JS](../deployment/python-javascript/docker-compose.prod.yml) share this Dockerfile. Follow the [Windows guide](../deployment/windows.md) to mount `PW_ENV_FILE` read-only at `/app/.env` and write logs to `PW_LOG_DIR`. Startup does not migrate. Account bootstrap defaults to off.

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](../deployment/linux-dev.md) · `mysql:3306`. Source and production use independent databases.

## Role API permissions

The default is `API_PERMISSION_MODE=legacy`. Both modes use the two arrays below. Login returns `data.user.capabilities` and GET `/api/v1/auth/me` returns `data.capabilities`. These actions reflect role limits on enabled modules. Page IDs, row and field rules, equipment scopes, scheduling canWrite, machine credentials and admin checks still apply independently. Reload capabilities on session refresh. Aliases retain the same authorization in either mode.

### Actions mode

Set `API_PERMISSION_MODE=actions` explicitly. Both arrays accept only the actions below. Ordinary manifests declare `action_permissions`. User and Control Agent remain explicitly registered. Write and config each imply read within the same domain, independently of each other. Expand both sets, check that Operator is a subset of Supervisor, then filter disabled modules. Unknown modes, mixed legacy keys, case mismatches and wildcards stop startup. Empty arrays grant no business actions.

| Legacy key | Actions key or domain |
| --- | --- |
| plan, performance, quality, project | Same domains with .read and .write. Plan writes require Admin or an authorized Supervisor. Task field reads follow module. |
| system, system-dict | user and system.dictionary each have .read and .write. User management writes require Admin or an authorized Supervisor. Supervisors manage Operators only. Self and target restrictions remain. |
| auxiliary, maintenance | maintenance.stop_records and maintenance.records each have .read and .write. The latter covers only faults and logs. |
| scheduling.read, scheduling.write, scheduling.config | Same keys. Viewing versions still requires config. |
| energy-price-read, energy-price-manage | energy.pricing.read, energy.pricing.write. Pricing item management remains admin-only. |
| equipment-observation-read, monitor-observation-read, energy-consumption-read | equipment.read, monitor.read, energy.consumption.read. There is no ordinary write action for energy-consumption-manage. |
| control-agent-read | control_agent.scopes.read. A legacy control-agent grant alone confers no scope read. Token issuance remains admin-only. |

Compare each role before migrating. Migrating energy-price-manage, scheduling.write or scheduling.config without the matching read grant adds domain reads. Avoid automatic conversion. To roll back, restore legacy and both original arrays together and restart. Neither mode requires database changes.

### Legacy mode

`SUPERVISOR_API_PERMISSIONS_JSON` grants API permission keys to supervisor accounts;
`OPERATOR_API_PERMISSIONS_JSON` grants them to operator accounts. Each is a JSON array of non-blank
strings and defaults to `[]` (no configured grants). Keys match exactly and are case-sensitive: they are
backend permission keys, not frontend pageIds, URLs or arbitrary module names. Duplicate keys are deduplicated;
`*` is an unknown key, not a wildcard. Only these two roles use the arrays; unknown roles fail closed.

~~~dotenv
SUPERVISOR_API_PERMISSIONS_JSON='["monitor-observation-read","control-agent-read"]'
OPERATOR_API_PERMISSIONS_JSON='["monitor-observation-read"]'
~~~

Operator's **original configured keys must be a subset of supervisor's original keys**. Both arrays must
explicitly contain each operator grant; supervisor is never automatically granted a missing key. This is
checked before unknown/disabled filtering, so even an unknown or disabled operator-only key prevents startup.
Admin needs no array and bypasses `require_permissions()`; authentication, parameter validation, user-management
actor/target rules and CA gate-token rules still apply. Empty arrays
do not change authenticated-only APIs or admin-only guards. Granting one key never implies another key.

| Key | Current API surface and boundary |
| --- | --- |
| `system` | Explicit user-management reads and writes; independent actor/target restrictions remain. It is not all system-module access. |
| `system-dict` | System dictionary queries **and maintenance** share this key. |
| `monitor-observation-read` | Process history within the configured device scope. The old `monitor` grant has retired. |
| `control-agent-read` | CA action-scope catalog queries. |
| `control-agent` | Gate-token issuance permission guard; does not remotely execute device actions and retains independent role restrictions. |
| `energy-price-read` | Energy price project, current and history GET. |
| `energy-price-manage` | Energy price writes. Project configuration also requires admin. |
| `equipment-temperature-read` | Historical permission for retired temperature sample routes. |
| `equipment-temperature-ingest` | Historical permission for retired temperature sample routes. |
| `aiis_demo` | Default-disabled reference manifest; a configured grant warns and is ignored. The array does not enable it. |

`schema_maintenance` has no configurable permission key: it uses an admin-only guard. CA authorization verify
uses its gate-token contract. These independent boundaries cannot be replaced by the arrays.

Ordinary modules declare `enabled` and `permissions` in `app/<module>/manifest.py`. `enabled=False` removes
that manifest's whole route group and OpenAPI entries on restart/full process reload. All roles, including
admin, receive the normal 404 for its absent exclusive paths. It does not drop tables/data, prevent model
metadata imports or change Alembic. `user/auth` and `control_agent` remain explicitly mounted and have no
ordinary-module switch. Frontend and backend switches are independent. Where several owners declare one key,
any enabled owner makes it available; it is disabled only when all ordinary owners are off. Explicit user/CA
boundary permissions count as available owners.

Configuration is parsed, checked and filtered once per API composition, including `create_app(testing=True)`.
Requests consume that application's effective policy; changes require restart/full process reload.

| Condition | Result |
| --- | --- |
| Missing variable or `[]` | Valid, no grants for that role. |
| Empty string, invalid JSON, non-array, non-string or blank member | Startup fails with variable/member position; configuration contents are not echoed. |
| Operator key missing from supervisor | Startup fails and identifies the missing key and both variables. |
| Unknown permission | `WARNING`, reason `unknown_permission`; key ignored, startup continues. |
| Key owned only by disabled modules | `WARNING`, reason `disabled_module`, with owner names; key ignored, startup continues. |
| Active retired `ROLE_API_PERMISSIONS_JSON`, even `{}` or empty | Startup fails with a migration instruction. Commented lines do not count. |

Warnings identify the variable and permission, and modules where applicable. They occur at composition, not
on every request. Ignored permissions cannot grant access. A login 401 indicates authentication failure;
an authenticated caller missing a permission receives 403; an unregistered disabled-module path receives 404.

### Configuration source and migration

Settings keeps the existing source precedence: explicit Settings initialization, process environment, the
single runtime `.env`, then file secrets/defaults. Source execution reads `platform-world/backend-python/.env`; packaged execution
reads `.env` beside the executable. Docker uses the env mounted at `/app/.env` by its selected entry. Process
environment overrides dotenv for new arrays. An active old key in either source is rejected even when new
keys coexist; there is no compatibility merge or old/new priority. The three public example files use safe
empty arrays. Real `.env`, `.env.docker.dev` and `.env.docker.prod` are not automatically migrated.

Before restarting, manually migrate the configuration used by your selected entry:

1. Review the old object and keep each role's members unchanged. For example:

   ~~~dotenv
   ROLE_API_PERMISSIONS_JSON='{"supervisor":["monitor-observation-read","control-agent-read"],"operator":["monitor-observation-read"]}'
   ~~~

2. Remove/comment the old assignment in dotenv and remove it from the process environment; write the two
   arrays shown above. Confirm operator is a subset, and review permission names and module `enabled` states.
3. Restart/reload the backend and check startup diagnostics. Invalid input or hierarchy now fails before
   service readiness instead of silently becoming empty grants/403 at request time. Unknown/disabled keys
   now warn and are filtered. Valid equivalent migration preserves the same role grants.

`main.py` composes the app before dispatching `--maintenance schema` or `--maintenance bootstrap-users`;
these entries therefore also fail before the maintenance action for blocking configuration errors, while
unknown/disabled warnings allow dispatch to continue. This does not mean direct scripts or Alembic CLI use
the same API validation. Maintenance/database operations still require their own authorization.

Bootstrap remains an explicit account-maintenance action: these arrays neither create/delete accounts nor
change passwords. Keep using the [host-source initialization tutorial](../docs/python-typescript-development.md).

## Configuration reference

These tables describe the historical 69-key BE003 configuration surface. Public examples omit retired v1 and Projection runner settings; current defaults are described below. Source defaults come from Settings; required fields fail configuration loading when absent. Template values show distinct public host/dev/prod values, merging equal entries; passwords/secrets are shown only as placeholder. Templates are not local effective configuration. Use True/False for booleans, single or double quotes for strings, and outer single quotes with inner double quotes for JSON arrays.

### App/API

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `APP_NAME` | Application display name. (str) | Required; no source default | `AIIS ICS Architecture` |
| `APP_VERSION` | Application version reported by API metadata. (str) | Required; no source default | `1.0.0` |
| `APP_DESCRIPTION` | Application description in API metadata. (str) | `'AIIS ICS Architecture Core Backend'` | `AIIS ICS Architecture Core Backend` |
| `API_V1_PREFIX` | Prefix for versioned API routes. (str) | Required; no source default | `/api/v1` |
| `BACKEND_HOST` | Uvicorn bind address; container serving normally uses 0.0.0.0. (str) | `'127.0.0.1'` | `127.0.0.1` / `0.0.0.0` |
| `BACKEND_PORT` | Uvicorn listening port, positive integer. (int) | `8000` | `8000` |
| `BACKEND_WORKERS` | Production Uvicorn worker count; development and packaged entry force one. (int) | `1` | `1` / `4` |

### Runtime

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `DEBUG` | Enable diagnostic error detail; disable for production. (bool) | Required; no source default | `True` / `False` |
| `TESTING` | Use the separate MySQL test database. (bool) | `False` | `False` |
| `BACKEND_MOCK_ENABLED` | Allow module Service mock providers or explicit sample seeds. (bool) | `False` | `False` |
| `TZ` | Process timezone; restart to apply, without changing database timezone. (str) | `'Asia/Shanghai'` | `Asia/Shanghai` |

### Auth/permissions

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `JWT_SECRET_KEY` | JWT signing secret; replace the public placeholder and keep private. (str) | Required; no source default | placeholder |
| `JWT_ALGORITHM` | JWT signing and verification algorithm, normally HS256. (str) | Required; no source default | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access-token lifetime in minutes. (int) | Required; no source default | `120` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh-token lifetime in days. (int) | Required; no source default | `7` |
| `API_PERMISSION_MODE` | Permission mode, legacy or actions. | `legacy` | `legacy` |
| `SUPERVISOR_API_PERMISSIONS_JSON` | Supervisor API permission keys as a JSON string array; default [] grants none. (str) | `'[]'` | `[]` |
| `OPERATOR_API_PERMISSIONS_JSON` | Operator API permission keys as a JSON string array; must be a supervisor subset. (str) | `'[]'` | `[]` |

### Logging

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `LOG_DIR` | Directory for JSON Lines log files. (str) | `'logs'` | `logs` |
| `LOG_LEVEL` | Log threshold such as DEBUG, INFO, WARNING or ERROR. (str) | `'INFO'` | `INFO` |
| `LOG_MAX_BYTES` | Maximum log-file size before rotation, in bytes. (int) | `10 * 1024 * 1024` | `10485760` |
| `LOG_BACKUP_COUNT` | Number of rotated log backups retained. (int) | `5` | `5` |

In backend modules, use `common.log` to record a structured event in one of two ways. Choose a stable event
name such as `task.saved` and put values that vary by occurrence in structured fields such as `task_no`.

- Use `log_event(...)` when the event name is enough for the development terminal.
- Use `logger.bind(...).info(...)` when the development terminal should also show a key detail such as the task number.

These examples show two ways to record the same event. Choose one per occurrence.

```python
from common.log import log_event, logger

task_no = "TASK-001"

# Development terminal: INFO: task.saved
log_event("INFO", "task.saved", task_no=task_no, result="success")

# Development terminal: INFO: Task TASK-001 saved
logger.bind(event="task.saved", task_no=task_no, result="success").info(
    "Task {} saved", task_no
)
```

Both forms write `event`, `task_no` and `result` under `record.extra` in `api.log`. Filter by
`record.extra.event` to find the event regardless of the displayed message.

Show a field in the development terminal when it helps decide what to check next, such as which module failed,
which record to inspect, or which error to investigate. For routine status events, the event name is usually
enough. Keep the full context in the structured log.

Examples from existing calls. The suggested terminal fields describe what to include if a debugging need arises.

- [`schema_maintenance_status_checked`](app/schema_maintenance/services/async_schema.py) is a routine status check.
  The event name is enough for the terminal. Keep table lists and warnings in the file.
- [`business_integration_rejected`](common/integration/http.py) covers multiple modules and rejection causes.
  Show `module`, HTTP `status`, and `error_code` when diagnosing integration failures.
- [`plan_performance_linked`](app/plan/services/async_service.py) can show `plan_id`, `performance_id`, and
  `action` when verifying which plan and performance records were linked and how.

### Database routing

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `PRIMARY_DATABASE` | Primary database selector: mysql, postgresql, sqlite or mssql. (str \| None) | `None` | `mysql` |
| `DATABASE_TYPE` | Legacy database selector used when PRIMARY_DATABASE is empty. (str) | `'mysql'` | `mysql` |
| `MYSQL_ENABLED` | Permit selecting MySQL as the primary database. (bool) | `True` | `True` |
| `POSTGRES_ENABLED` | Permit selecting PostgreSQL as the primary database. (bool) | `False` | `False` |
| `SQLITE_ENABLED` | Permit selecting SQLite as the primary database. (bool) | `False` | `False` |
| `MSSQL_ENABLED` | Permit selecting SQL Server as the primary database. (bool) | `False` | `False` |

### Database connections

Database examples below follow source, legacy Python-JS Dev and production template order. Both current Dev pairs use generated connections.

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `MYSQL_HOST` | MySQL host shared by application and root maintenance connections. (str) | Required; no source default | `127.0.0.1` / `mysql` / `mysql` |
| `MYSQL_PORT` | MySQL TCP port shared by application and root maintenance connections. (int) | Required; no source default | `3307` / `3306` / `3306` |
| `MYSQL_USER` | MySQL application account. (str) | Required; no source default | `devuser` / `appuser` |
| `MYSQL_PASSWORD` | MySQL application password; keep private. (str) | Required; no source default | placeholder |
| `MYSQL_DATABASE` | Primary MySQL application database name. (str) | Required; no source default | `aiis_ics_architecture` |
| `MYSQL_ROOT_USER` | MySQL account for root maintenance connections, not application requests. (str) | Required; no source default | `root` |
| `MYSQL_ROOT_PASSWORD` | MySQL root maintenance password; keep private. (str) | Required; no source default | placeholder |
| `POSTGRES_HOST` | PostgreSQL host, required when selected. (str \| None) | `None` | `localhost` / `postgres` |
| `POSTGRES_PORT` | PostgreSQL TCP port, required when selected. (int \| None) | `None` | `5432` |
| `POSTGRES_USER` | PostgreSQL application account, required when selected. (str \| None) | `None` | `devuser` / `appuser` |
| `POSTGRES_PASSWORD` | PostgreSQL application password; keep private. (str \| None) | `None` | placeholder |
| `POSTGRES_DATABASE` | PostgreSQL application database name, required when selected. (str \| None) | `None` | `aiis_ics_architecture` |
| `SQLITE_DATABASE_PATH` | SQLite database file path. (str) | `'./data/aiis_ics_architecture.sqlite3'` | `./data/aiis_ics_architecture.sqlite3` |
| `MSSQL_HOST` | SQL Server host. (str) | `'host.docker.internal'` | `host.docker.internal` |
| `MSSQL_PORT` | SQL Server TCP port. (int) | `1433` | `1433` |
| `MSSQL_USER` | SQL Server application account. (str) | `'sa'` | `sa` |
| `MSSQL_PASSWORD` | SQL Server application password; keep private. (str) | `''` | placeholder |
| `MSSQL_DATABASE` | SQL Server application database name. (str) | `'aiis_ics_architecture'` | `aiis_ics_architecture` |
| `MSSQL_DRIVER` | Installed ODBC driver name for SQL Server. (str) | `'ODBC Driver 18 for SQL Server'` | `ODBC Driver 18 for SQL Server` |
| `MSSQL_TRUST_SERVER_CERTIFICATE` | Trust the SQL Server certificate without certificate validation. (bool) | `True` | `True` |

### Bootstrap

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `ADMIN_BOOTSTRAP_ENABLED` | Enable this account only for the explicit bootstrap maintenance action. (bool) | `False` | `False` |
| `ADMIN_BOOTSTRAP_USERNAME` | Username to locate or create during bootstrap. (str) | `'admin'` | `admin` |
| `ADMIN_BOOTSTRAP_PASSWORD` | Non-empty bootstrap password when enabled; keep private. (str) | `''` | `""` |
| `ADMIN_BOOTSTRAP_NAME` | Display name for a newly created bootstrap account. (str) | `'Administrator'` | `Administrator` |
| `ADMIN_BOOTSTRAP_ROLE` | Role assigned to a newly created bootstrap account. (str) | `'admin'` | `admin` |
| `ADMIN_BOOTSTRAP_RESET_PASSWORD` | Allow explicit bootstrap to reset an existing password and reactivate the account. (bool) | `False` | `False` |
| `SUPERVISOR_BOOTSTRAP_ENABLED` | Enable this account only for the explicit bootstrap maintenance action. (bool) | `False` | `False` |
| `SUPERVISOR_BOOTSTRAP_USERNAME` | Username to locate or create during bootstrap. (str) | `'supervisor'` | `supervisor` |
| `SUPERVISOR_BOOTSTRAP_PASSWORD` | Non-empty bootstrap password when enabled; keep private. (str) | `''` | `""` |
| `SUPERVISOR_BOOTSTRAP_NAME` | Display name for a newly created bootstrap account. (str) | `'Supervisor'` | `Supervisor` |
| `SUPERVISOR_BOOTSTRAP_ROLE` | Role assigned to a newly created bootstrap account. (str) | `'supervisor'` | `supervisor` |
| `SUPERVISOR_BOOTSTRAP_RESET_PASSWORD` | Allow explicit bootstrap to reset an existing password and reactivate the account. (bool) | `False` | `False` |
| `OPERATOR_BOOTSTRAP_ENABLED` | Enable this account only for the explicit bootstrap maintenance action. (bool) | `False` | `False` |
| `OPERATOR_BOOTSTRAP_USERNAME` | Username to locate or create during bootstrap. (str) | `'operator'` | `operator` |
| `OPERATOR_BOOTSTRAP_PASSWORD` | Non-empty bootstrap password when enabled; keep private. (str) | `''` | `""` |
| `OPERATOR_BOOTSTRAP_NAME` | Display name for a newly created bootstrap account. (str) | `'Operator'` | `Operator` |
| `OPERATOR_BOOTSTRAP_ROLE` | Role assigned to a newly created bootstrap account. (str) | `'operator'` | `operator` |
| `OPERATOR_BOOTSTRAP_RESET_PASSWORD` | Allow explicit bootstrap to reset an existing password and reactivate the account. (bool) | `False` | `False` |


### Entry and side-effect notes

Source execution reads this directory's `.env`; dev/prod Docker entries supply their selected env as
`/app/.env`, and packaged execution reads beside the executable. Review process environment overrides and
remove any active retired permission variable there before restarting yourself. Editing these files alone
does not prove that a running service has loaded them. Env comments are English; this reference has a
[Chinese counterpart](README.zh-CN.md#配置逐项说明).

`PRIMARY_DATABASE` takes precedence over the compatible `DATABASE_TYPE`; recognized aliases include
`postgres`/`pg` and `sqlserver`/`sql_server`. The selected engine must have its corresponding `*_ENABLED`
flag on. These flags permit selection, do not start databases, and do not route each request to all engines.
The normal async/sync application sessions use that primary database. MySQL root maintenance uses
`MYSQL_ROOT_USER`/`MYSQL_ROOT_PASSWORD` with `MYSQL_HOST`/`MYSQL_PORT`, not the ordinary application account;
these settings are not the Docker image's root-account provisioning authority. Drivers and external database
availability remain deployment prerequisites. Database-only's empty-volume initialization does not update
accounts in an existing volume.

`TESTING=True` switches MySQL application URLs to the separate test database (source default name
`aiis_ics_architecture_test`), not a universal sandbox for every engine. Database tests can create/clear
that database and require an explicitly isolated approved target; use `no_db` tests for static checks.
The public templates keep TESTING and business mock mode off. The old Projection runner is not assembled.
`TZ` configures process time only; it does not migrate database timestamps or the database server timezone.

All 18 bootstrap fields above apply only to explicit `main.py --maintenance bootstrap-users`, never ordinary
startup/login or Alembic. Each role's ENABLED defaults off; enabled accounts require a non-empty PASSWORD.
A missing account is created using USERNAME/PASSWORD/NAME/ROLE. Existing accounts are left alone unless
RESET_PASSWORD is true; reset changes the password, reactivates the account, and fills name/role only if absent.
It does not replace an existing non-empty role/name. Keep reset off after the intended maintenance action.
Grant arrays neither create accounts nor update their passwords. Maintenance is a database write requiring its
own operational authorization; its entry first performs the permission configuration checks documented above.

Process reads require `monitor-observation-read`, device reads require `equipment-observation-read`, and meter reads require `energy-consumption-read`, each with its configured device or meter scope. Review and remove a retired `monitor` grant during approved maintenance. This change adds no replacement grants automatically.

Explicit successor `6d2e8c4a1b70` follows `7cb6e40f3d19` and retires the fixed three-price sources and compatibility metadata. See the [module adoption instructions](app/energy/README.md) for the structural migration and separately approved data cleanup.

## Public module admission

See the [v1 Python module contract](app/MODULE_CONTRACT.md) for dependencies, exports, errors and conflict checks. The explicit d2f4a6b8c0e2 successor adds 42 tables to the protected sixteen (58 in the reintegration fixture); HR remains disabled, and imports/GETs do not seed or apply schema. Real MySQL/Docker/runtime actions remain separately gated.

## Complete temperature sample pilot

Historical record of the earlier implementation. The routes, configuration and table layouts below describe that release.

The [equipment module](app/equipment/README.md) adds independent async POST/GET `/equipment/temperature-samples`. It owns exact complete per-sample values and delivery receipts, with separate read/ingest permissions and one fail-closed module-local scope. Explicit e4f6a8b0c2d4 adds two tables after d2 (60 in the BE003 fixture); the original 58-table reintegration subset and old temperature-control/Projection/frontend data sources remain unchanged. `settings.resolve_env_file() -> Path` is public only for path selection; other private Settings remain private. Database/Docker and real adoption require their own concrete approval.

### Module-local temperature scope

| Key | Purpose/type | Source default | Public template value |
| --- | --- | --- | --- |
| `EQUIPMENT_TEMPERATURE_PILOT_ID` | One exact business equipment key for the new sample APIs; empty/invalid denies every caller including admin. Module-local BaseSettings, restart to adopt. (str) | `''` | `''` |

At the BE003 checkpoint this additional key brought each public env example to 69 assignments; the original eleven English section headings and all prior values/grants are preserved. Synthetic documentation uses `temperature-pilot-01`. Source, frozen and Docker dotenv paths follow the existing public path helper; process environment overrides dotenv, explicit injected config overrides process env. This setting neither grants permissions nor alters old GET behavior. The dedicated [MySQL entry](tests_mysql/test_equipment_temperature.py) only prepares gated disposable verification and never runs through the shared destructive conftest.


## HTTP mapping business observations

Historical record of the earlier implementation. The routes, configuration and table layouts below describe that release.

Equipment, performance and monitor own separate HTTP observation domains. Each module requires one exact,
case-sensitive business equipment key: `EQUIPMENT_MAPPING_INGEST_ID`, `PERFORMANCE_MAPPING_INGEST_ID` and
`MONITOR_MAPPING_INGEST_ID`. Empty scopes deny every caller, including admin. Public examples leave them empty.
POST requires active admin and the independent ingest permission; GET uses the matching read permission.
`equipment-mapping-ingest/read`, `performance-mapping-ingest/read` and `monitor-curve-ingest/read` do not grant
legacy module CRUD, page access or one another. BE003 temperature keeps its own temperature scope and permissions.

The explicit successor `f6a8c0e2b4d6` adds three module receipts, one production observation watermark and nullable
HTTP keys on seven existing business tables (64-table complete fixture). Legacy rows retain NULL equipment keys,
existing row values, whole-second timestamps and numeric defaults; no identity backfill, cleanup, seed or automatic DDL occurs.
The two equipment timestamp columns use `CURRENT_TIMESTAMP(3)` instead of `now()` to match `DATETIME(3)`;
future inserts that omit timestamp may receive milliseconds. A lossless downgrade restores the seconds default. New binary
coil/zone keys use full `VARBINARY(200)` comparison. The original five migrations and sync Services are retained.
Deploying schema and running disposable MySQL/browser proofs require separate concrete approval; source checks
are not runtime adoption. Downgrade refuses HTTP data, nullable legacy measurements or fractional seconds that
cannot be restored without loss. Normal business fallback preserves accepted data and selects the legacy source.

HTTP observations use timezone-bearing UTC millisecond source times, strict camelCase JSON and stable sampleId.
Omitted measurements persist NULL; explicit null is rejected. Numeric fields preserve their declared decimal scale;
FLOAT fields use bounded binary32 normalization (relative error <=1e-6, absolute error <=max(1e-6,abs(input)*1e-6));
nonzero underflow is rejected. Receipts and business changes commit together, with bounded named-unique race
recovery. Unknown commits return retryable failure; retry the same sampleId. No PLC provenance is invented.


## Anonymous business integration source

Historical record of the earlier implementation. The routes, configuration and table layouts below describe that release.

Historical description of the eight retired operations. [ARCH-BE-010 r2](../../plans/ARCH-BE-010-anonymous-business-integration/spec.md) originally wired eight typed anonymous POST routes to owner-local async Service/CRUD and existing business tables. [The closed provider](../../contracts/published/http-api/business-integration-v1/README.md) defines strict JSON numbers, typed success/failure envelopes, both digests, presence/units and permanent minimal receipts. Existing JWT/admin/permission/scope and owner-local business time boundaries stay intact. Producer/source declarations are admission claims, not authentication.

All module switches default off, device/producer scopes empty and storage profiles `unadopted`. Default old entrypoints use the original time path without reading adoption evidence or probing a target; admitted new requests return 503 before the database dependency. `shanghai-v1` requires an explicit valid external adopted manifest plus a matching per-transaction UUID/schema/revision/clock probe. Unknown profiles, retained file paths with unadopted, missing/invalid evidence or wrong targets reject writes. A profile string alone never enables writing.

| Key | Purpose/type | Source default | Public example |
| --- | --- | --- | --- |
| `EQUIPMENT_INTEGRATION_ADOPTION_FILE` | Absolute external equipment business-time evidence path; empty means unadopted. (str) | empty | `""` |
| `PERFORMANCE_INTEGRATION_ADOPTION_FILE` | Absolute external production/process evidence path, including manual time bases. (str) | empty | `""` |
| `MONITOR_INTEGRATION_ADOPTION_FILE` | Absolute external business-curve evidence path; independent of v2 facts. (str) | empty | `""` |

The fixed compatibility profile covers 13 old tables / 41 calendar columns. Aware values preserve their instant; naive values require explicit finite basis evidence. Pure DATE/durations, old UTC wire/fingerprints/JSON results and manual zero priority retain their semantics. The four new tables use explicit Shanghai DATETIME(3) times and no automatic UTC defaults. The unique source migration chain is f6 → BE009 `0a2c4e6f8b10` (71 application tables) → BE010 `1b3d5f7a9c20` (75). Migration source does not establish an adopted database. Nonempty integration tables prohibit destructive downgrade.

[The finite read-only tool](scripts/business_time_adoption/README.md) produces candidates only. Actual historical investigation/conversion, writer isolation, backup/recovery, target adoption, database/Docker/B and deployment remain separately approved operations; unknown or unclassifiable mixed history keeps G-T closed. This source state does not prove any business row is persisted in a real target.

## PLC facts v2 and retirement

[plc_facts](app/plc_facts/README.md) defaults to disabled. Ordinary sample POST and five GETs need no Bearer after adoption. Register the stream first. A consumer-bound target also requires a service Bearer, both lease headers, X-Consumer-Id and X-Delivery-Id. The historical v1 provider contract remains published for its fixed old source only.

`3d5f7a9c1e23` follows `2c4e6a8b0d12` and is forward-only. Its online MySQL migration requires the explicitly checked `ACQ_RETIREMENT_EXPECTED_SERVER_UUID` and `ACQ_RETIREMENT_EXPECTED_SCHEMA` environment values, the complete expected table set, nine empty InnoDB tables, and no visible dependencies. It takes a bounded write lock on those tables before rechecking and dropping them. External preflight must establish complete dependency visibility, exclusive maintenance and a restoration record; the migration cannot prove those external facts. A partial or uncertain DDL state requires the recovery procedure in the [approved task](../../plans/ARCH-ACQ-002-legacy-projection-retirement/spec.md); a revision-registration-only retry requires confirmed evidence and an unchanged protected-data audit. Source changes alone do not establish database migration or adoption.

The successor `4e6a8b0d2f14` renames the two facts tables and adds nullable history metadata. Its target, maintenance window, staged recovery and exact-source adoption procedure are defined by [ARCH-ACQ-003 r2](../../plans/ARCH-ACQ-003-acquisition-data-optional-filters/spec.md).

## Current equipment, process and energy entry points

The `equipment_observation` module serves current device, process and meter observations via `equipment_main`, `monitor_main` and `energy_consumption_main`. The retired archive queries and old device/process/energy routes are absent from current source. Target adoption is recorded in the task. [Retirement specification](../../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

**Machine endpoints retired.** Stop old deliveries, reconcile outstanding receipts, register observation and energy sources separately, refresh SMA or third-party catalogs and rebuild payloads. Do not replay events across contracts. Existing data and receipts are retained. [Registered observations](../../contracts/published/http-api/observation-write-sources-v1/README.md) · [Registered energy](../../contracts/published/http-api/energy-registered-ingest/README.md)

Equipment and process observations share the `observation_metric_*` configuration tables and write receipts to `observation_ingest_receipts`. Meter samples use `energy_ingest_receipts` independently. The migration preserves existing IDs and retry results.

## Generic task workflow v2 candidate

The [Plan and Performance v2 candidate](../../contracts/published/http-api/generic-task-workflow-v2/README.md) uses current field definitions, partial writes and ordinary paginated plan reads. A valid automatic performance report synchronizes the same-number plan in one transaction when present. Plan, Performance and Task own the HTTP routes and configuration. R1 dispatch and action data remain available for historical reconciliation and the [v1 contract](../../contracts/published/http-api/generic-task-workflow-v1/README.md) remains available for existing clients.

The forward-only candidate `ae20b4d6f831` follows `9d1f3a5c7e20`. It requires the exact target and reviewed timezone/dependency/history evidence. It creates field-configuration usage evidence and updates task constraints. MySQL DDL may commit in stages. Follow the [task cutover proposal](../../plans/ARCH-TASK-001-generic-plan-performance/tasks.md) before any data or service operation. PLC Facts, equipment observation and business-time adoption still require matching target profiles and valid evidence.

Generic task integration uses the project's trusted network boundary. The r1 task integration profile and dispatch/producer admission are historical. Login roles still apply to frontend APIs, and configuration changes require admin.

## Task quality results

The Quality module stores structured results in `quality_main` and manages definitions in `quality_field_config`. The explicit Alembic successor `f0a2b4c6d8e1` introduces those tables. The Web UI uses the private quality API for manual creation and editing. Authorized integrations use the public trusted-network API for ingestion and queries. Edge programs handle file parsing. See the [quality results HTTP contract](../../contracts/published/http-api/quality-results-v1/README.md).

The former coil-inspection and defect endpoints are retired in the source. Existing inspection and defect tables remain registered and their data stays in place. SPC endpoints retain their existing behavior. Before deploying this change, verify external API callers and how they will access any retained legacy records.

## Scheduling

The standalone [Scheduling module](app/scheduling/README.md) requires explicit adoption and retains a legacy migration and compatibility path.

# Python + TS operations and troubleshooting

[Windows single-host operations · Python + TS / JS](../deployment/windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

[中文](python-typescript-operations.zh-CN.md) · [Development](python-typescript-development.md) · [Docker](../deployment/python-typescript/README.md) · [Standalone](../deployment/standalone/python-typescript/README.md)

For the [Windows quick guide](../deployment/docs/windows.md#daily-operations), restore `$site`, `@db` and `@c` from that section. Use `PW_BACKEND_IMAGE` and `PW_PRIVATE_VOLUME` in `compose.env` for `$image` and `$vol` in the private configuration steps. Select a fresh name when replacing a volume.

## Check a running deployment

Identify the active project, release, published ports and database first. Perform only authorized checks. A working login page alone verifies static delivery.

| Environment | Browser | Health | Database from Python |
| --- | --- | --- | --- |
| Host development | `http://127.0.0.1:5191/login` | `http://127.0.0.1:8000/health` | `127.0.0.1:3307` |
| Docker development | Same default browser and API ports | Direct backend `/health` | `mysql:3306` |
| Production from source | `http://127.0.0.1:18081/login` | Web `/api/v1/health` | Private `mysql:3306` |
| Standalone container Web | `http://127.0.0.1:18080/login` | Web `/api/v1/health` | Site endpoint in `backend/.env` |

1. Check the configured address. With Nginx, refresh a nested route and request a deliberately absent file under `/assets/`. Expect a working SPA and a 404 with `Cache-Control: no-store` respectively.
2. Confirm HTTP 200 from health. The container Nginx template rewrites `/api/v1/health` to `/health`. Use the direct API health address with Vite. Health does not query MySQL.
3. Sign in as the intended role. Compare the HTTP status, business `code` and `errorCode` or `error_code`. Check a known record in an authorized module and verify the site and time range. Avoid test writes to a shared database.
4. For acquisition, check the PLC and DB selectors, realtime list, history summary and a full detail separately. An administrator can also check Source Configuration. Only test an adopted integration.

## Locate the fault

| Symptom | Next check |
| --- | --- |
| Refused connection or 502 | Check process and port, Vite `VITE_PROXY_TARGET` or Nginx `backend:8000`. After backend replacement check upstream resolution. |
| Login works but menus are missing | Check the role, page grants and adopted modules in the actual build. Restart Vite after env changes. Rebuild static assets after public input changes. |
| 401 or 403 | Check the active login origin and account for 401. For 403 check permissions and PLC scope. Keep credentials private. |
| Health succeeds but many queries fail | Verify database identity and reachability **from Python**, current account grants and the latest applicable migration. Check whether container settings override the host profile. |
| Only one acquisition view returns 503 | Use the [read dependency table](../backend-python/app/plc_facts/README.md#read-dependencies). Check which request failed before planning a migration. |
| Empty list or malformed response | A successful empty result means no matches for the current filters. A failed request gives no count. Check filters, expiry, server version and payload completeness. |
| Save interrupted or receipt inconsistent | For source registration use [Check registry](../../docs/acquisition-data-guide.md#web-recovery). Keep the input and avoid another submission. |

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](../deployment/linux-dev.md)

## Logs

For host development use the API terminal and `backend-python/logs/api.log` or `api-error.log` under the configured log directory. For source Docker run the relevant pair from `platform-world/deployment/`. Keep any port overrides used at startup.

```sh
node dev.mjs status
node dev.mjs logs
```

```powershell
docker compose @c ps
docker compose @c logs --tail 50 backend frontend
```

For standalone check `logs/backend/` and the [site commands](../deployment/standalone/python-typescript/README.md#start-offline). Correlate Shanghai time, endpoint and status with `acquisition_read_failed` and `plc_facts_target_not_ready`. Record operation, stage and sanitized reason where available. Exclude tokens, database identifiers, raw SQL, samples and full configuration from support messages.

## Update and recover

- **Frontend**. Save the working files and build inputs. Publish new hashed assets first and `index.html` last. Retain the old assets for open sessions and rollback. Keep the mounted directory in place. If its identity changes, recreate the Web container with the correct mount. Verify deep links and cache headers again.
- **Backend or configuration**. Save the current image reference and private settings securely. Verify API and schema compatibility, roll out the matching version, check the proxy and repeat the read checks. For standalone keep `--no-build --pull never`. Recreate services when replacing mounted files or changing mappings. Restore the previous compatible set if the checks fail.
- **Database**. Back up before the approved migration and rehearse recovery in isolation. Follow the [acquisition maintenance guide](../backend-python/scripts/plc_facts_maintenance/README.md) for affected tables. Preserve writes made after the backup. If compatibility is unclear stop the cutover and escalate. Never use `down -v`, edit revision rows or restore over live data to clear an error.

## Private configuration and access

Use [source deployment](../deployment/python-typescript/README.md#production) variables and place approved private files up to 1 MiB in `$site/profiles/`. The application uses the main connection. Check the [anonymous routes](../deployment/README.md) before starting.

| Host file → container | Application settings | Check and failure symptom |
| --- | --- | --- |
| `task.json` → `/run/pw/task.json` | `TASK_INTEGRATION_ENABLED`, `TASK_INTEGRATION_PROFILE_FILE` | [get_profile](../backend-python/app/task/eligibility.py) checks mapping eligibility. Failure blocks that eligibility. Generic plans remain separate. |
| `obs.json` → `/run/pw/obs.json` | `OBSERVATION_PROFILE_FILE` | Overrides `OBSERVATION_SCOPES_JSON` for business scopes and rules. Invalid input blocks affected operations. Neither setting grants rights by default. Database registrations and meter roles remain active. |
| PLC facts | Main connection | No target file. Keep source, generation, business target and credential checks. |
| `consumers.json` → `/run/pw/consumers.json` | `ACQ_CONSUMPTION_CREDENTIALS_FILE` | [get_grants](../backend-python/app/plc_facts/consumption_config.py) checks digest, consumer, PLC, DB and permissions. Missing configuration or incorrect credentials block access. |

Docker Desktop can expose broad NTFS permissions. Copy only to a fresh Linux volume, even for an empty directory. Verify UID 0, directory 700, files 400 and a read-only volume. Reject links, missing or malformed files and escaped paths. Source mode requires private files outside the checkout.

```powershell
docker run --rm --network none --mount "type=bind,src=$site/profiles,dst=/input,readonly" -v "${vol}:/out" $image sh -ec 'chmod 700 /out; for f in /input/*.json; do [ -e "$f" ] || continue; test -f "$f" && test ! -L "$f" || exit 1; install -m 400 "$f" /out/; done'
docker compose @c run --rm --no-deps backend sh -ec 'id -u; find /run/pw -exec stat -c "%u %a %n" {} +; grep " /run/pw ro," /proc/mounts'
```

Historical defaults are `PERFORMANCE_INTEGRATION_ENABLED=false`, `PERFORMANCE_INTEGRATION_EQUIPMENT_IDS_JSON=[]`, `PERFORMANCE_INTEGRATION_PRODUCER_IDS_JSON=[]`, `PERFORMANCE_INTEGRATION_STORAGE_PROFILE=unadopted` and empty `PERFORMANCE_INTEGRATION_ADOPTION_FILE`. Only prepare `adoption.json` → `/run/pw/adoption.json` and verify `shanghai-v1` for separately approved historical adoption. Verify generic performance through the [registered routes](../backend-python/app/performance/api/routes.py) by writing and reading by task number. Omitting productionStatus reopens as running.

Browsers use user JWTs and consumers use service credentials. Review each public write method, including Integration, against the [API index](../../contracts/pw-api-index.md). Source keys do not authenticate callers. Deny by default at trusted ingress by origin, path and method. Allow only registered reporting clients and authorized callers. Restrict local access and prevent gateway bypass. Block site exposure without isolation. Freeze writes before rotating to a fresh volume, change `PW_PRIVATE_VOLUME` and recreate both services. To disable, clear paths and switches and use an empty volume. After the rollback window and approval remove only detached dedicated volumes and restricted staging copies.

## Empty database migration checks

The [entry point](../backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py) holds an exclusive lock and runs Alembic one revision at a time. Expect `completed` at each step. Stop on contention, nonempty schema, insufficient grants, unwritable evidence or failed stage. `D` is the DBA-registered database, `U` the server UUID and `O` the approved operation ID. The entry point supplies historical inputs from verified conditions. Never inject recovery or confirmation values.

| Prefix or revision | Target and confirmation source |
| --- | --- |
| `ACQ_RETIREMENT`, `ACQ_FACTS`, `ACQ_REGISTRY` | D/U, `ACQ_FACTS_OPERATION_ID=O`. `7b9d1f3a5c7e` checks all OLD_TABLES before `ACQ_REGISTRY_R3_EMPTY_CONFIRMED=1`. |
| `TASK_CUTOVER`, `TASK_R2` | D/U/O, `TASK_R2_HISTORY_TIME_VERIFIED=Asia/Shanghai`. |
| `OBS_RETIREMENT`, `ACQ_CONSUMPTION`, `OBS_RECEIPT` | D/U, `WINDOW_CONFIRMED=D:U`. |
| `ACQ_TABLE_NAMES`, `ENERGY_PRICE_RETIRE` | D/U, `WINDOW_CONFIRMED` / `WRITE_WINDOW` = `D:U:down_revision` (`a1c307f8d2e4` / `6d2e8c4a1b70`). |
| `OBS_WRITE`, `QUALITY`, `ENERGY_WRITE`, `ENERGY_METER`, `ENERGY_CURVE`, `ENERGY_TASK_USAGE`, `ENERGY_SAMPLING_GROUP`, `MAINT_RETIRE` | D/U. |
| `ENERGY_PRICING` | D/U, `WRITE_WINDOW=D:U:UTC` (historical price key only, Shanghai session unchanged). |
| `ENERGY_CURVE_MULTI_METER` (`e8c6b2a4d019`) | D/U, `WINDOW_CONFIRMED=D:U:upgrade`, `EVIDENCE_FILE=/evidence/PW001.json`. |
| `e4122104c101` | `context.config.attributes['plc_facts_maintenance']` → `database=D`, `server_uuid=U`, `writes_paused=True`. |

`-x obs_r10_writers_quiesced=yes` / `-x scheduling_retire_target=D:U` require the same verified write freeze.

## Application replacement and recovery

Keep original private inputs, image ID, compatible Nginx configuration and immutable dist. Prepare a separate candidate configuration with the same project and endpoint, a unique PW_BACKEND_IMAGE and a separate PW_DIST_DIR. Verify its digest and schema compatibility before freezing writers. Use the same PowerShell deployment directory and variables. Run the last block only for an authorized rollback.

```powershell
$next = @('--env-file',"$site/candidate.env")
# Manual DBA installation only, instead of the line above:
# $next = @('-p',$p,'--env-file',"$site/candidate.env",'-f','python-typescript/docker-compose.prod.yml','-f',"$root/app-network.yml")
docker compose @next config --quiet
docker compose @c stop frontend backend
docker compose @next up -d --no-build --pull never --force-recreate --wait backend frontend
docker compose @next images
Invoke-RestMethod http://127.0.0.1:18081/api/v1/health
```

```powershell
docker compose @next stop frontend backend
docker compose @c up -d --no-build --pull never --force-recreate --wait backend frontend
docker compose @c images
```

Before reopening, check the build name, image IDs, mounts, login, grants, records and Shanghai time. Correlate JSONL stdout and restricted log files by request and status. Verify rotation against LOG_MAX_BYTES and LOG_BACKUP_COUNT. Reconcile uncertain responses by independent GET and database key before any further write. Retain encrypted consistent backups of only the new database with version and checksums. Restore to a fresh exclusive instance and volume and compare schema, counts, key records and approved application reads and writes. Preserve post-backup changes separately. Stop if reconciliation fails.

## Source MySQL maintenance

API startup never migrates the database. Python and C# installations sharing a schema use the matching Python Alembic migration chain.

**Isolated empty-schema test on Mac.** The Mac source checkout and uv connected to a temporary MySQL 8.4.6 instance over loopback. The initial `./db.sh status` returned `empty`. One `./db.sh init` completed 40/40 migrations to `e4122104c101` in about 79 seconds. Checks confirmed 77 tables, 3 triggers, a locked migration account and revocation of temporary grants. A follow-up status check using a restricted read-only account returned `at_target`.

These figures describe that revision and environment only. The test used temporary memory-backed storage. Persistence across restarts, remote TLS, existing-database upgrades and full native Windows initialization remain unverified by this test. Assess other environments separately using the steps below.

1. **Select the site.** Ask the DBA to verify the instance, schema, port mapping and source independently. Reuse external databases or have the DBA create an empty schema. For host development, see [database preparation](python-typescript-development.md). Host loopback `127.0.0.1:3307` may map to internal 3306. Loopback always refers to the executing machine. Keep Docker Dev on its existing dev.sh, dev.ps1 or dev.mjs path. Reach `mysql:3306` only from that private network. Use the paired installer and maintenance image on first install, original up for existing sites and a separately approved same-network, same-version process for upgrades. Keep the [Prod installer](../deployment/docs/prod.md) and its checks. An approved Mac container may use `host.docker.internal:3307`. Never rewrite addresses, open ports or change targets automatically. Check Dev mounts and reload before pulling into any active directory.
2. **Prepare the operator host.** On Mac, Linux or supported Windows prepare matching uv, source, .python-version (currently 3.13), platform packages and .venv from pyproject.toml and uv.lock with a separate `uv sync --locked`. Stop on missing prerequisites. Never install at runtime or switch to system Python. Windows 10/11 and Server may run status, first admin and the supported single upgrade when prerequisites hold. Native full init is deferred. Use an authorized Mac/Linux host with private directories, hard links and directory sync, or stop if the database is local-only. No Node, Docker, WSL or API secret is required.
3. **Configure access.** Use MYSQL_HOST, MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD in a private `platform-world/backend-python/.env` or supply all five in the process to bypass the file. Process values win. Remove empty overrides, testing, recovery and bootstrap flags. Override only within one site and confirm changed target fields with `SAME-SITE` after verification. For every non-loopback destination provision a CA trusted by this Python interpreter and verify the DNS or IP SAN. Keychain installation alone proves nothing. Stop on unknown CA, name mismatch, missing TLS or required extra client certificates.
4. **Choose one action** from the backend directory. Bare invocation and help show usage. Independent shortcuts in deployment are `./db.sh status`, `.\db.ps1 status` and `node db.mjs status`. Replace status only with the authorized action.

```sh
uv run --offline --no-sync --no-python-downloads python scripts/maintenance/db.py status
```

- **status** uses an approved reader, application, bootstrap or in-window maintenance identity. Compare the endpoint, actual database, source and server port with independent records before typing `YES`. Metadata and revision only. Results include empty, unknown, upgrade_candidate, at_target and unsupported. A nonempty schema with a confirmed missing version table under schema-wide SELECT is unsupported. Insufficient visibility returns unknown for DBA review. A restricted bootstrap user may see the revision but lack acquisition metadata. Have the DBA verify completion without extending that account. Invisible objects cannot prove emptiness. Connectivity cannot prove write privileges.
- **init** requires an empty compatible MySQL 8.x schema from 8.0.29. **upgrade** at e4122104c101 needs no backup or write. Only MySQL 8.4 at c716ab3d90ef can advance one step. Enter an optional temporary username and hidden password for this connection only. Blank username keeps configured credentials. Require restricted direct access with no root, cross-schema, grant option, role or wildcard origin. Init requires literal schema SELECT, SHOW VIEW, TRIGGER, EVENT, CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE. Escape underscores literally. ALL alone fails historical parsing. Confirm binlog trigger policy. Upgrade needs access to the nine acquisition tables, indexes and activation, history TRIGGER, ALTER, CREATE, INSERT and version SELECT, UPDATE.
- **Before writing**, verify the site, drain writers and prevent reconnection. For init have the DBA attest the new schema has no routines or external dependencies and remains isolated. For upgrade stop ingest, consumers, cleanup and direct writes, verify a matching backup and isolated recovery evidence. Type `YES /absolute/path/identity.txt` for automatic comparison of the existing deployment database name and UUID. Use `YES NO-REGISTRATION` only without an existing registration and with independent evidence. Stop for unsupported registrations. The lock excludes concurrent maintenance only. Securely archive the operation ID, private evidence and completed steps before temporary storage expires. Init runs 40 revisions. Upgrade verifies history identifiers, content hashes and NULL extension values. For interruption, drift or unknown versions review the [acquisition manual](../backend-python/scripts/plc_facts_maintenance/README.md).
- **Revoke and provision.** On success or failure have the DBA lock the temporary user, end sessions, revoke temporary rights and check three trigger definitions, source and DEFINER. Keep a locked definer with SELECT and TRIGGER on acq_plc_facts_history, SELECT on acq_consumption_activation and acq_consumption_streams and INSERT on acq_consumption_events. Keep writes paused until confirmed. After revocation optionally use **bootstrap-users** with a non-DDL application or restricted user with SELECT and INSERT on users and SELECT on alembic_version. Choose this or the original installer once. Enter 3–20 ASCII letters, digits, dots, underscores or hyphens and a hidden 12–20 character password with letters and digits, at most 72 UTF-8 bytes, without whitespace, quotes, backslashes or control characters. Create the first administrator or verify an active administrator of the same name. Handle failures at the account step only. Keep legacy `main.py --maintenance schema` and explicit account commands with their original arguments and images.
- **Separate hosts.** The API keeps its address, application credentials, JWT and normal startup. If application credentials are API-only, retire the Mac identity after revocation. Run optional bootstrap and final status from an authorized location or obtain equivalent DBA verification. Never copy application secrets. Web uses a [same-origin HTTPS proxy](../deployment/frontend/nginx/nginx-native.conf) for /api/v1/ without database secrets. Maintenance TLS does not change API trust. Stop if API requirements cannot be met. Obtain approval before resuming clients, checking login and reads and allowing writes.
- **Failure.** On nonzero exit preserve the stage and last verified revision. DDL may commit implicitly. Never retry, stamp, automatically downgrade or overwrite the original database. Without new writes, separately authorize restoration to an independent target, verify and switch back with compatible applications and settings. Freeze and reconcile new or uncertain writes before planning repairs.

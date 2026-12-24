# Python + TS operations and troubleshooting

[Windows single-host operations · Python + TS / JS](../deployment/windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

[中文](python-typescript-operations.zh-CN.md) · [Development](python-typescript-development.md) · [Docker](../deployment/python-typescript/README.md) · [Standalone](../deployment/standalone/python-typescript/README.md)

For the [Windows quick guide](../deployment/windows.md#daily-operations), restore `$site`, `@db` and `@c` from that section. Use `PW_BACKEND_IMAGE` and `PW_PRIVATE_VOLUME` in `compose.env` for `$image` and `$vol` in the private configuration steps. Select a fresh name when replacing a volume.

## Check a running deployment

Identify the active project, release, published ports and database first. Perform only authorized checks. A working login page alone verifies static delivery.

| Environment | Browser | Health | Database from Python |
| --- | --- | --- | --- |
| Host development | `http://127.0.0.1:5191/login` | `http://127.0.0.1:8000/health` | `127.0.0.1:3307` |
| Docker development | Same default browser and API ports | Direct backend `/health` | `host.docker.internal:3307` |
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

The [Docker dev template](../deployment/python-typescript/docker-compose.dev.yml) explicitly disables task integration, observation, PLC facts and the projection runner. It clears host profile and consumption credential paths. For enabled acquisition use the configured host Python service. Review [container profile limitations](../deployment/README.md#assemble-the-site-directory) before adopting an integration in production.

## Logs

For host development use the API terminal and `backend-python/logs/api.log` or `api-error.log` under the configured log directory. For source Docker run the relevant pair from `platform-world/deployment/`. Keep any port overrides used at startup.

```sh
docker compose -f python-typescript/docker-compose.dev.yml ps
docker compose -f python-typescript/docker-compose.dev.yml logs --tail 50 backend frontend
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

For manual deployment reuse the PowerShell variables from [source deployment](../deployment/python-typescript/README.md#production). Place only approved files below in `$site/profiles/` on the host. Follow each loader's schema using independently registered target values. Limit each file to 1 MiB. Code defaults to empty paths and disabled switches. The production example pre-fills the first three paths. Set switches and container paths only for approved capabilities.

| Host file → container | Application settings | Check and failure symptom |
| --- | --- | --- |
| `task.json` → `/run/pw/task.json` | `TASK_INTEGRATION_ENABLED`, `TASK_INTEGRATION_PROFILE_FILE` | [get_profile](../backend-python/app/task/eligibility.py) checks mapping eligibility. Failure blocks that eligibility. Generic plans remain separate. |
| `obs.json` → `/run/pw/obs.json` | `OBSERVATION_ENABLED`, `OBSERVATION_PROFILE_FILE` | [get_profile](../backend-python/app/equipment_observation/profile.py) checks equipment, monitoring and energy targets and scope. Missing or mismatched targets block dependent operations. |
| `plc.json` → `/run/pw/plc.json` | `PLC_FACTS_V2_ENABLED`, `PLC_FACTS_V2_PROFILE_FILE` | [load_profile](../backend-python/app/plc_facts/v2_config.py) checks source and target. Diagnose 503 separately for registration, v2/v3, consumption and browsing. |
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

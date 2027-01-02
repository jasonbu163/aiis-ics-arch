# Windows 11 · Existing MySQL, one pw_ics database

Before a Python installation or update, check [public routes and isolation](../docs/configuration.md#before-upgrading-python) and [effective grants](../docs/permissions.md). Keep the previous image and matching configuration for rollback.

[Storage, compatibility and recovery](../docs/storage.md)

[Fresh installation without a proxy on Mac, Windows 11 and Linux](../docs/install.md)

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](../docs/dev.md)

[Production page and API grants, key list and rollback](../docs/permissions.md)

[中文](external.zh-CN.md) · [Separate self-contained installation](shared.md)

Use `external.ps1` for an existing Windows MySQL instance. Docker runs the maintenance tool and applications. Windows owns MySQL, backups and recovery. Skip `pw.ps1 install`. Use one operator, PowerShell 7.4+, Docker Desktop Linux desktop-linux with Compose !reset and !override, Git, Node 22.19.0, pnpm 11.11.0 and a clean approved checkout without spaces. Allow build dependencies. Continue only on success.

The two Win11 field deployments covered Python + TS with native Windows MySQL. They establish no field result for C# + JS or the new file layout. See [daily commands](#win11-ops) · [current and legacy paths](../docs/configuration.md#env-paths) · [Win11 field notes](../docs/troubleshooting.md#win11-external).

Both production pairs default to single-schema CRUD using pw_ics_app. Deploy either independently. On Windows use local `mysql -u root -p` at the password prompt. No remote root is needed. Keep both dedicated accounts and the existing empty database.

For a verified initialized database on another application host, use `.\external.ps1 attach -DbHost db.example.internal` with the approved UUID and application password. This verifies identity, revision and active admin only. Never attach a partial migration. Skip to section 4 or 5.

## 0. Choose the starting point and prepare Windows

The installer prompts for credentials and generates private site settings and the selected `app.env` or `runtime.json`. No local `.env.external` is required. From `platform-world/deployment/windows/`, use each component’s `.env.prod` as described in [configuration](../docs/configuration.md). C# also needs `ca.pem`.

| Current state | Where to continue |
|---|---|
| First install with a verified empty schema | Follow sections 0–2 for tools, source-restricted accounts and `.\external.ps1 check`. Success saves local site settings. In section 3 coordinate temporary grants, `.\external.ps1 init-db` and revocation with the DBA. |
| New application host for a verified, fully initialized database | Use `.\external.ps1 attach -DbHost db.example.internal` with the actual host and the verification above. Continue to section 4 or 5 on success. |
| Local initialization and revocation complete, pair still absent | Go to section 4 or 5. If the first `deploy` failed in frontend tests, resolve the build problem and confirm the pair is absent before resuming at `deploy`. Stop on `Checkout changed` and compare commits and migration files. |
| Pair already created | See [section 7](#win11-ops) for status, startup and updates, section 6 for branding and section 8 for LAN and rollback details. |

Keep the original Windows user, checkout and `%LOCALAPPDATA%\AIIS\PW-External`. Never edit `external.json`, drop the database or rerun initialization to repair an application failure.

### Checkout and tools

Start Docker Desktop with Linux containers. In PowerShell 7 adjust the path below. Use your existing origin (GitHub or Gitee mirror). On a new host first clone the approved main repository.

```powershell
Set-Location D:\ics-system\aiis-ics-arch
$changes = git status --short
if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Check local changes' }
git switch main
if ($LASTEXITCODE -ne 0) { throw 'Check main' }
git pull --ff-only origin main
if ($LASTEXITCODE -ne 0) { throw 'Check origin/main' }
git log -1 --oneline
git status --short
$PSVersionTable.PSVersion
node -v
pnpm -v
docker version
docker compose version
docker context show
Set-Location .\platform-world\deployment\windows
```

Expect a clean checkout. Stop and preserve local changes if any. Verify the commit, Docker Client and Server, and desktop-linux context. Run subsequent scripts in this windows directory. The installer reads `deployment/.env.external.example` and `deployment/python-typescript/app.env.example` and generates private host settings. Never copy a development .env or pass passwords on the command line.

### Optional mirrors for mainland China

**Docker Hub**. Use approved mirrors only. In Docker Desktop → Settings → Docker Engine back up the original JSON. Merge this key at the top level, preserving existing settings. Append to an existing array without duplicating the key. [Docker configuration](https://docs.docker.com/docker-hub/image-library/mirror/) · [DaoCloud service and limits](https://github.com/DaoCloud/public-image-mirror).

```json
{
  "registry-mirrors": ["https://docker.m.daocloud.io"]
}
```

When a Docker restart is safe, choose Apply & Restart. Wait for the engine and test the exact Python image pinned in the Dockerfile.

```powershell
docker info | Select-String "Registry Mirrors" -Context 0,5
docker pull python:3.11-slim@sha256:db3ff2e1800a8581e2c48a27c3995339d47bdf046da21c7627accd3d51053a93
```

Look for the mirror address, matching digest and a successful or up-to-date pull. Restore the original JSON and restart to revert. This covers Docker Hub (Python and Nginx) only. The uv image on ghcr.io, Python packages and pnpm are separate.

The project defaults to Chinese mirrors. No global pnpm change is needed. Keep existing settings. Use `$env:PW_SOURCE = 'official'` in this PowerShell session for official dependencies. Docker Hub still follows the engine settings above. See [source, Dev and Prod instructions](../docs/sources.md).

## 1. Inspect the target

In MySQL Workbench as DBA check the existing instance.

On a fresh server run only the first SELECT below and skip to the source address and creation steps in this section. For existing accounts use their actual Host when inspecting grants. The two `SHOW GRANTS` examples with `%` apply only to existing legacy wildcard accounts.

```sql
SELECT VERSION(), @@server_uuid, @@port, @@partial_revokes,
       TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW()) AS offset_seconds,
       @@log_bin, @@log_bin_trust_function_creators;
SHOW FULL TABLES FROM pw_ics;
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='pw_ics';
SHOW GRANTS FOR 'pw_ics_mig'@'%';
SHOW GRANTS FOR 'pw_ics_app'@'%';
```

Other databases may coexist. Only pw_ics must be empty (no tables, views, routines, triggers or events). The runtime check accepts MySQL 8 from 8.0.17 and full initialization requires 8.0.29 or later, including 8.0.45 and 8.4.x. Require offset 28800 and partial_revokes=0. The DBA must rule out external dependencies and prevent concurrent writes or cross-schema DDL involving pw_ics during initialization. Schema grants limit visibility. Existing upgrades retain their dependency audits.

If the migrator has global grants, confirm no active sessions and run the first two statements in section 2 immediately to lock and revoke. The check command can identify the client before trigger trust is enabled. See section 3 before init-db.

Adjust the checkout path. Enter the existing app password. The default host.docker.internal:3306 must match the MySQL certificate SAN for C#. If needed, use `check -DbHost db.example.internal -Port 3306` from the first check onward.

```powershell
Set-Location D:\ics-system\aiis-ics-arch\platform-world\deployment\windows
.\external.ps1 check
```

The first check builds the Python image. A wildcard account will be rejected after printing the client. Confirm the actual source IPv4 seen by MySQL with the DBA. Limit network access to that source.

### Identify the source IP on new hosts or when client shows localhost

Exclude unrelated local connections first. Run these lines together in the same PowerShell window to identify the Docker source using a short TCP connection.

```powershell
docker run -d --rm python:3.11-slim@sha256:db3ff2e1800a8581e2c48a27c3995339d47bdf046da21c7627accd3d51053a93 python -c "import socket,time; s=socket.create_connection(('host.docker.internal',3306)); time.sleep(8)"
Start-Sleep -Seconds 2
Get-NetTCPConnection -LocalPort 3306 -State Established | Select-Object LocalAddress,LocalPort,RemoteAddress,RemotePort
```

Replace SOURCE_IP throughout with 127.0.0.1 only if confirmed by RemoteAddress for that connection. Use the actual address elsewhere and consult the DBA if unclear. Keep host.docker.internal as the destination.

### If the schema or accounts do not exist yet

Skip existing objects. After confirming the source, the DBA runs only the missing statements with private replacement passwords. Source-bound accounts skip wildcard renaming in section 2 and continue with its final check.

```sql
CREATE DATABASE pw_ics CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'pw_ics_mig'@'SOURCE_IP' IDENTIFIED BY '<MIGRATOR_PASSWORD>' ACCOUNT LOCK;
CREATE USER 'pw_ics_app'@'SOURCE_IP' IDENTIFIED BY '<APP_PASSWORD>';
GRANT SELECT, INSERT, UPDATE, DELETE ON `pw\_ics`.* TO 'pw_ics_app'@'SOURCE_IP';
```

## 2. Existing dedicated wildcard accounts only

Replace SOURCE_IP everywhere. Check ownership, sessions and grants before changing accounts. Skip steps already completed. The database-level underscore is escaped literally. Passwords are preserved.

```sql
ALTER USER 'pw_ics_mig'@'%' ACCOUNT LOCK;
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_mig'@'%';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_app'@'%';
RENAME USER 'pw_ics_app'@'%' TO 'pw_ics_app'@'SOURCE_IP',
            'pw_ics_mig'@'%' TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT, INSERT, UPDATE, DELETE ON `pw\_ics`.* TO 'pw_ics_app'@'SOURCE_IP';
```

**Empty schema confirmation.** Once accounts are ready, run `.\external.ps1 check` in PowerShell with the same host and port. Skip a repeat if the check succeeded and the target and grants are unchanged. Expect the correct UUID, pw_ics, tables 0 and Verified application connection. Keep %LOCALAPPDATA%\AIIS\PW-External private. Never copy Mac development credentials.

## 3. Initialize once

Keep two windows open. A is the DBA’s MySQL console. B is PowerShell 7 in `deployment/windows/`. This table gives the order only. Follow the detailed steps below once.

| Order | Window | When to proceed |
|---|---|---|
| 1 | B → A | After `check`, verify the schema, UUID, source and empty state. Pause writes. The DBA records initial values, handles trigger restrictions if needed, grants temporary target-only privileges and unlocks the migrator. |
| 2 | B | Run `init-db`, verify the displayed target, confirm `INIT pw_ics` and supply each of the three passwords at its prompt. |
| 3 | A | On `DBA: lock migrator` begin cleanup without waiting for admin creation. Even on interruption or failure, confirm migration has ended, immediately restore temporary global settings, lock the account, resolve residual sessions and revoke temporary privileges. |
| 4 | A + B | Only after complete migration and verification of all three trigger definers, grant the table rights below while keeping the account locked. Confirm an active admin and site readiness before deploying. |

Pause target writes. If log_bin=1 and log_bin_trust_function_creators=0, the DBA must assess the impact on all databases, record the prior value and run `SET GLOBAL log_bin_trust_function_creators = 1;` only during an approved window. Otherwise stop if the change is required. Scripts never set global variables. Do not grant SUPER.

Grant temporary rights only on the target schema.

```sql
GRANT SELECT, SHOW VIEW, TRIGGER, EVENT, CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE
  ON `pw\_ics`.* TO 'pw_ics_mig'@'SOURCE_IP';
ALTER USER 'pw_ics_mig'@'SOURCE_IP' ACCOUNT UNLOCK;
```

```powershell
.\external.ps1 init-db
```

Verify UUID and enter `INIT pw_ics`, migrator password, app password and 12–20 character admin password. Avoid single quotes, backslashes, dollar signs and newlines in the app password. Never pass passwords on the command line.

Success prints `pw_ics ready. Existing admin passwords are never reset.` If you see `Database already initialized`, stop repeating init-db and verify the state below. The original admin password is unchanged.

**On success, failure or interruption**, confirm the operation ended, immediately restore any temporary global setting as described below, lock the account, close verified residual sessions and revoke.

If changed from 0 to 1 for this window, the DBA immediately restores and verifies the prior value with `SET GLOBAL log_bin_trust_function_creators = 0;` even on failure.

```sql
ALTER USER 'pw_ics_mig'@'SOURCE_IP' ACCOUNT LOCK;
SELECT ID,HOST FROM information_schema.processlist WHERE USER='pw_ics_mig';
-- DBA must terminate confirmed residual sessions and verify zero connections.
```

Continue only after the session list is empty.

```sql
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_mig'@'SOURCE_IP';
SHOW GRANTS FOR 'pw_ics_mig'@'SOURCE_IP';
```

Only after all 40 revisions through e4122104c101 and confirmation of three triggers owned by the migrator, restore the following definer privileges. Keep the account locked.

```sql
SELECT version_num FROM pw_ics.alembic_version;
SELECT username, role, is_active FROM pw_ics.users WHERE username='admin';
SELECT TRIGGER_NAME, DEFINER FROM information_schema.triggers
 WHERE trigger_schema='pw_ics' AND event_object_table='acq_plc_facts_history';
```

Require exactly one revision e4122104c101 and three triggers acq006_history_append, acq006_history_immutable and acq006_history_expiry, all owned by pw_ics_mig@SOURCE_IP. Only then grant the following rights. Before deploying also require one admin row with role admin and is_active=1.

```sql
GRANT SELECT, TRIGGER ON pw_ics.acq_plc_facts_history TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT ON pw_ics.acq_consumption_activation TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT ON pw_ics.acq_consumption_streams TO 'pw_ics_mig'@'SOURCE_IP';
GRANT INSERT ON pw_ics.acq_consumption_events TO 'pw_ics_mig'@'SOURCE_IP';
SHOW GRANTS FOR 'pw_ics_mig'@'SOURCE_IP';
```

**Identify the last completed step first.** After a preflight failure, have the DBA confirm zero DDL, an empty target and no unresolved local migration evidence before resolving the cause and rescheduling initialization. Use `.\external.ps1 bootstrap` only if migration success is recorded locally, the site is still pending and only admin creation failed. Existing passwords are preserved. For partial DDL, power loss or uncertain state, keep `external.json`, migration logs and evidence volumes. Freeze writes and reconcile with the DBA. No retry, drop, stamp, manual patch or replay on another pair. This entrypoint does not upgrade existing databases.

## 4. Python + TS

```powershell
.\external.ps1 deploy python-ts
if ($LASTEXITCODE -ne 0) { throw 'Deployment failed' }
.\external.ps1 start python-ts
if ($LASTEXITCODE -ne 0) { throw 'Start failed' }
.\external.ps1 status
docker ps
```

After verifying the status below, sign in with the original admin credentials at the actual Web binding (default [18081](http://127.0.0.1:18081/login)). Check plans and performances. No PLC profiles are needed for generic performance.

`Created python-ts` confirms container creation. `python-ts api/web false false` before startup means both are stopped. After a successful `start`, run `status` again and expect `python-ts api/web true true`. These flags show running state only. Verify HTTP health and login separately. A failure at `test:modules` means `install` and `check:modules` passed. Preserve the site and database and inspect the test failure. The summary reports the stage, error codes and recognized relative paths and lines. Reproduce locally for full output.

```powershell
Push-Location ..\..\frontend-typescript
try {
  pnpm install --frozen-lockfile
  if ($LASTEXITCODE -eq 0) { pnpm test:modules }
} finally { Pop-Location }
```

For Python image build failures in section 1, run `docker build --progress=plain -t pw-python-prod ../../backend-python` from windows to identify the download stage. Keep raw logs local and remove credentials, tokens, connection strings and private paths before sharing.

## 5. Alternative production deployment · C# + JS

Skip section 4 if deploying only C#. Put the public issuing CA at %LOCALAPPDATA%\AIIS\PW-External\ca.pem. Require a matching server SAN and VerifyFull. Drain and stop the other site first if running.

```powershell
.\external.ps1 deploy csharp-js
.\external.ps1 start csharp-js
.\external.ps1 status
```

Open [18082](http://127.0.0.1:18082/login). Daily keeps the existing business write allowlist. Only for optional read-only verification use `deploy csharp-js -ReadOnly` with a separate source-bound pw_ics_ro, REQUIRE SSL and single-schema SELECT. Existing read-only sites retain their mode. Python tooling handles maintenance and deployment checks only.

## 6. Replace the production logo or system name

Use the existing frontend files. Source development reads `.env`, Docker development reads `.env.dev`, and external production reads branding and page grants from the local frontend `.env.prod` with legacy fallback. Leave backend env files, base.env and MySQL unchanged. Use `frontend-typescript` for Python + TS and `frontend-javascript` for C# + JS.

Run from the windows directory in section 0. This example uses a transparent logo.png in Downloads. Keep the demo SVG and edit existing production values in place.

```powershell
$front = '..\..\frontend-typescript'
Copy-Item "$env:USERPROFILE\Downloads\logo.png" "$front\src\assets\brand\logo.png"
if (!(Test-Path "$front\.env.prod")) {
    Copy-Item "$front\.env.prod.example" "$front\.env.prod"
}
notepad "$front\.env.prod"
```

Save these active lines without a leading comment marker. Optional bilingual names, subtitles and glow settings are listed in the template.

```dotenv
VITE_BRAND_LOGO_FILE=logo.png
VITE_BRAND_LOGO_ALIGN=center
```

Use a bare PNG, JPEG, WebP or trusted SVG filename. Only the selected local image is copied. Branding is public. Never include secrets. Custom images and production env files are Git-ignored. For a first deploy continue with section 4 or 5. Omitted component keys retain their last applied values. To restore defaults, explicitly set the desired example values, verify the artwork and rebuild Web.

For an existing deployment first pull the update-web tooling into a clean checkout. Drain writes, check status and stop any active pair before updating. Use the intended pair below and continue only after each command succeeds.

```powershell
.\external.ps1 status
.\external.ps1 stop
.\external.ps1 update-web python-ts
if ($LASTEXITCODE -ne 0) { throw 'Web update failed' }
.\external.ps1 start python-ts
```

Replace python-ts with csharp-js for C# + JS. The update builds the current Git frontend with local branding and reuses the backend image. Both containers are replaced. A failed build leaves the old files intact. Do not repeat deploy, check or init-db. After starting, hard-refresh the login page with Ctrl+F5 and check the expanded sidebar. The favicon is separate.

<a id="win11-ops"></a>
## 7. Daily operations

Use the original operator account and PowerShell 7 in `platform-world/deployment/windows/`. On an installed site check `status` first, then choose by purpose. Substitute `csharp-js` for C# + JS. Both `stop` and `status` take no pair.

| Task | Command |
|---|---|
| Inspect running flags, bindings, current and previous releases | `.\external.ps1 status` |
| Stop the active pair, leaving external MySQL running | `.\external.ps1 stop` |
| Start an existing pair with its installed release | `.\external.ps1 start python-ts` |
| Update frontend code, Logo, titles or role page access | `.\external.ps1 update-web python-ts` |
| Update backend code or API action grants | `.\external.ps1 update-backend python-ts` |
| Change only bindings or ports, reusing assets and images | `.\external.ps1 update-ports python-ts` |
| Update both components, or content and bindings together | `.\external.ps1 update python-ts` |
| Restore the previous applications and bindings, leaving data intact | `.\external.ps1 rollback python-ts` |

- **Restart.** Pause upstream traffic and reconcile pending writes, then run `stop`, `start python-ts` and `status` in order. Sign in again after switching pairs. Submit each business operation once and reconcile uncertain outcomes before proceeding. Never replay across pairs.
- **Apply changes.** Verify the approved checkout and [site settings](../docs/configuration.md#env-paths). Pulling or restarting alone keeps the installed release. Prepare the switch in section 8 and select one update command. Before rollback check `previous` and review its grants. The DBA owns external backup and recovery.
- **Verify.** Confirm status, actual bindings and applicable endpoints in section 8. Use Ctrl+F5 to refresh login and branding, then check [page and API permissions](../docs/permissions.md) with the relevant role. Any write check needs a separately approved test order. See also [Linux production](../docs/linux-prod.md).

## 8. LAN access, direct API, updates and rollback

Configure before first deploy (skip status if no site exists) or use this section directly for an existing external MySQL site. Keep the operator, checkout and site directory. Do not repeat check, init-db or deploy. Pulling or restarting alone preserves legacy bindings.

| Pair | Local settings | Web | Direct API |
|---|---|---|---|
| python-ts | `../../frontend-typescript/.env.prod` + `../../backend-python/.env.prod` | 18081 | 18108 |
| csharp-js | `../../frontend-javascript/.env.prod` + `../../backend-csharp/.env.prod` | 18082 | 18109 |

1. Pull the approved code in the deployment directory and identify the server IPv4. For C# + JS substitute the directory, pair and ports from the table.

```powershell
Set-Location D:\ics-system\aiis-ics-arch\platform-world\deployment\windows
git pull --ff-only origin main
.\external.ps1 status
ipconfig
$envFile = '..\..\frontend-typescript\.env.prod'
if (!(Test-Path $envFile)) { Copy-Item "$envFile.example" $envFile }
notepad $envFile
notepad ..\..\backend-python\.env.prod
```

2. Edit only the required bindings below. Existing Web-only sites without direct API publishing may continue to omit both `BACKEND_*` keys. Replace the example IP with the server NIC address. The default 127.0.0.1 is local only. For a specific binding use that address locally too. To keep loopback and LAN together use 0.0.0.0 on the desired services, which binds all IPv4 interfaces. Clients use the actual address. Choose distinct available ports.

```dotenv
# frontend/.env.prod
FRONTEND_BIND_IP=192.168.1.100
FRONTEND_HOST_PORT=18081
# backend/.env.prod
BACKEND_BIND_IP=192.168.1.100
BACKEND_HOST_PORT=18108
```

The installer leaves firewall rules alone. Allow only trusted clients to reach these TCP ports. Web still proxies `/api/v1/`. Keep MySQL private and HTTP off the public Internet. Use TLS across untrusted networks. See [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/).

If needed, adjust this elevated PowerShell example for the NIC, active profile and approved client IPs. The example publishes both Web and direct API. For Web-only access use just `-LocalPort 18081`. Review wider existing rules. See [Windows Firewall](https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule).

```powershell
New-NetFirewallRule -DisplayName 'PW Python TS LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalAddress 192.168.1.100 -LocalPort 18081,18108 -RemoteAddress 192.168.1.20,192.168.1.21 -Profile Private,Domain
```

3. Pause upstream traffic and drain writes. Leave the selected pair running or stop the other active pair first. Choose one update from the [daily commands](#win11-ops). New sites still use deploy and start as above.

Single-component updates preserve bindings. Only update and update-ports apply endpoint changes. Backend builds stop for separate compatibility review if migration files changed. Each update prepares both containers before a short switch and health check. A stopped pair also starts briefly for checks and returns to stopped. Use `.\external.ps1 start python-ts` when needed.

A build failure leaves the old version in place. A failed switch attempts recovery. Use `.\external.ps1 status` to inspect api/web, endpoints, versions and previous. For Interrupted switch follow the rollback prompt. If power loss left external.lock in the site directory, confirm no installer is running before moving the stale lock. Each pair supports one previous release after its first update. Rollback leaves Git, local env and data unchanged. Review settings before the next update. Historical containers, images and version directories are retained. Protect current and previous dependencies and avoid global prune.

4. On an approved client open `http://192.168.1.100:18081/login` using the actual Web address. Expect HTTP 200 through the same-origin proxy. Run the second check only for a published direct API that allows this client, also expecting 200. For timeouts see [LAN troubleshooting](../docs/troubleshooting.md#win11-external).

```powershell
curl.exe -i http://192.168.1.100:18081/api/v1/health
# Published direct API only
curl.exe -i http://192.168.1.100:18108/health
```

Configure the origin in each agent and check existing upload and mapping targets. Third parties use `http://192.168.1.100:18108/api/v1` according to the API contract. Health checks confirm connectivity only. Credentials, authorization and module settings still apply. Never replay uncertain writes.

```dotenv
DAA_BACKEND_BASE_URL=http://192.168.1.100:18108
SMA_BACKEND_BASE_URL=http://192.168.1.100:18108
```

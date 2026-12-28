# Windows 11 · Existing MySQL, one pw_ics database

Before a Python installation or update, check [public routes and isolation](../docs/configuration.md#before-upgrading-python) and [effective grants](../docs/permissions.md). Keep the previous image and matching configuration for rollback.

[Storage, compatibility and recovery](../docs/storage.md)

[Fresh installation without a proxy on Mac, Windows 11 and Linux](../docs/install.md)

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](../docs/dev.md)

[Production page and API grants, key list and rollback](../docs/permissions.md)

[中文](external.zh-CN.md) · [Separate self-contained installation](shared.md)

Use external.ps1 only. Docker runs the maintenance tool and applications. Windows owns MySQL, backups and recovery. Do not use pw.ps1 install. Physical Windows verification is pending. Use one operator, PowerShell 7.4+, Docker Desktop Linux desktop-linux with Compose !reset and !override, Git, Node 22.19.0, pnpm 11.11.0 and a clean approved checkout without spaces. Allow build dependencies. Continue only on success.

Both production pairs default to single-schema CRUD using pw_ics_app. Deploy either independently. On Windows use local `mysql -u root -p` at the password prompt. No remote root is needed. Keep both dedicated accounts and the existing empty database.

For a verified initialized database on another application host, use `.\external.ps1 attach -DbHost db.example.internal` with the approved UUID and application password. This verifies identity, revision and active admin only. Never attach a partial migration. Skip to section 4 or 5.

## 0. Choose the starting point and prepare Windows

The installer prompts for credentials and generates private site settings and the selected `app.env` or `runtime.json`. No local `.env.external` is required. From `platform-world/deployment/windows/`, optional [overrides](../docs/permissions.md) use `../python-typescript/.env.prod` for Python ports and API grants, `../csharp-javascript/.env.prod` for C# ports and `../../backend-csharp/.env.docker.prod` for C# API grants. For C# also prepare `ca.pem`. Page grants belong in the selected frontend’s `.env.production`.

- **Initialized locally, grants cleaned up, first deploy failed in frontend tests.** Update the checkout below and go to section 4. Keep the Windows user, checkout and site directory. Never rerun init-db, edit external.json or drop the database. Deployment across commits checks migration file changes. Stop and inspect differences on Checkout changed.
- **First application deployment**. For a new empty schema complete sections 0–3, including the DBA grants and revocation. For a verified initialized database on a new host, prepare the host and use `attach` instead. Continue with section 4 for Python + TS or section 5 for C# + JS.
- **Already deployed.** Go to section 8 for LAN access, independent API ports, updates and rollback. For branding see section 6. For daily operation see section 7. Deploy creates each pair once.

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

On a fresh server run only the first SELECT below and skip to the source address and creation steps in this section. For existing accounts use their actual Host when inspecting grants.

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

Repeat check. Expect the correct UUID, tables 0 and Verified application connection. Keep %LOCALAPPDATA%\AIIS\PW-External private. Never copy Mac development credentials.

## 3. Initialize once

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

If migration success is recorded locally and only admin creation failed, run `.\external.ps1 bootstrap`. Existing passwords are preserved. On partial DDL or uncertain status preserve external.json, logs and evidence volumes. Stop and reconcile with the DBA. No reinstall, stamp, patch, retry or upgrade.

## 4. Python + TS

```powershell
.\external.ps1 deploy python-ts
if ($LASTEXITCODE -ne 0) { throw 'Deployment failed' }
.\external.ps1 start python-ts
if ($LASTEXITCODE -ne 0) { throw 'Start failed' }
.\external.ps1 status
docker ps
```

Sign in as admin at [18081](http://127.0.0.1:18081/login). Check plans and performances. No PLC profiles are needed for generic performance.

Expect Created python-ts and then python-ts api/web true true. Use the original admin password. Failure at test:modules means install and check:modules passed. Keep the registry and database intact. Summaries report the step, recognized errors and relative source locations. Reproduce locally for full output.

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

Use the existing frontend files. Source development reads `.env`, Docker development reads `.env.docker.dev`, and external production reads branding and page grants from the local frontend `.env.production` only. Leave backend env files, base.env and MySQL unchanged. Use `frontend-typescript` for Python + TS and `frontend-javascript` for C# + JS.

Run from the windows directory in section 0. This example uses a transparent logo.png in Downloads. Keep the demo SVG and edit existing production values in place.

```powershell
$front = '..\..\frontend-typescript'
Copy-Item "$env:USERPROFILE\Downloads\logo.png" "$front\src\assets\brand\logo.png"
if (!(Test-Path "$front\.env.production")) {
    Copy-Item "$front\.env.production.example" "$front\.env.production"
}
notepad "$front\.env.production"
```

Save these active lines without a leading comment marker. Optional bilingual names, subtitles and glow settings are listed in the template.

```dotenv
VITE_BRAND_LOGO_FILE=logo.png
VITE_BRAND_LOGO_ALIGN=center
```

Use a bare PNG, JPEG, WebP or trusted SVG filename. Only the selected local image is copied. Branding is public. Never include secrets. Custom images and production env files are Git-ignored. For a first deploy continue with section 4 or 5. Remove overrides and rebuild to restore defaults.

For an existing deployment first pull the update-web tooling into a clean checkout. Drain writes, check status and stop any active pair before updating. Use the intended pair below and continue only after each command succeeds.

```powershell
.\external.ps1 status
.\external.ps1 stop
.\external.ps1 update-web python-ts
if ($LASTEXITCODE -ne 0) { throw 'Web update failed' }
.\external.ps1 start python-ts
```

Replace python-ts with csharp-js for C# + JS. The update builds the current Git frontend with local branding and reuses the backend image. Both containers are replaced. A failed build leaves the old files intact. Do not repeat deploy, check or init-db. After starting, hard-refresh the login page with Ctrl+F5 and check the expanded sidebar. The favicon is separate.

## 7. Daily operations

For an installed Python + TS pair, drain writes first and run individual commands as needed.

```powershell
.\external.ps1 status
.\external.ps1 stop
.\external.ps1 start python-ts
```

Deploy once per pair. Drain requests, stop, start the selected pair and sign in again. Never replay uncertain writes. Loopback is the default. See section 8 for LAN access. External backups belong to the DBA. See [Linux production](../docs/linux-prod.md).

## 8. LAN access, direct API, updates and rollback

Configure before first deploy (skip status if no site exists) or use this section directly for an existing external MySQL site. Keep the operator, checkout and site directory. Do not repeat check, init-db or deploy. Pulling or restarting alone preserves legacy bindings.

| Pair | Local settings | Web | Direct API |
|---|---|---|---|
| python-ts | `../python-typescript/.env.prod` | 18081 | 18108 |
| csharp-js | `../csharp-javascript/.env.prod` | 18082 | 18109 |

1. Pull the approved code in the deployment directory and identify the server IPv4. For C# + JS substitute the directory, pair and ports from the table.

```powershell
Set-Location D:\ics-system\aiis-ics-arch\platform-world\deployment\windows
git pull --ff-only origin main
.\external.ps1 status
ipconfig
$envFile = '..\python-typescript\.env.prod'
if (!(Test-Path $envFile)) { Copy-Item "$envFile.example" $envFile }
notepad $envFile
```

2. Edit only these four keys. Replace the example IP with the server NIC address. The default 127.0.0.1 is local only. For a specific binding use that address locally too. To keep loopback and LAN together use 0.0.0.0 on the desired services, which binds all IPv4 interfaces. Clients use the actual address. Choose distinct available ports.

```dotenv
FRONTEND_BIND_IP=192.168.1.100
FRONTEND_HOST_PORT=18081
BACKEND_BIND_IP=192.168.1.100
BACKEND_HOST_PORT=18108
```

The installer leaves firewall rules alone. Allow only trusted clients to reach these TCP ports. Web still proxies `/api/v1/`. Keep MySQL private and HTTP off the public Internet. Use TLS across untrusted networks. See [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/).

If needed, adjust this elevated PowerShell example for the NIC, active profile and approved client IPs. Review wider existing rules. See [Windows Firewall](https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule).

```powershell
New-NetFirewallRule -DisplayName 'PW Python TS LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalAddress 192.168.1.100 -LocalPort 18081,18108 -RemoteAddress 192.168.1.20,192.168.1.21 -Profile Private,Domain
```

3. Pause upstream traffic and drain writes. Leave the selected pair running or stop the other active pair first. Choose one command. New sites still use deploy and start as above.

| Change | Command |
|---|---|
| Bindings only, reuse assets and images | `.\external.ps1 update-ports python-ts` |
| Frontend or logo | `.\external.ps1 update-web python-ts` |
| Backend | `.\external.ps1 update-backend python-ts` |
| Both components | `.\external.ps1 update python-ts` |
| Restore previous pair and ports | `.\external.ps1 rollback python-ts` |

Updates read the current commit and pair .env.prod. Branding and page grants use frontend .env.production. Python API grants also use `../python-typescript/.env.prod`. Keep existing port entries when changing grants. Omitted bindings retain the installed values. C# continues to use `backend-csharp/.env.docker.prod`. Backend builds stop for separate compatibility review if migration files changed. Each update prepares both containers before a short switch and health check. A stopped pair also starts briefly for checks and returns to stopped. Use `.\external.ps1 start python-ts` when needed.

A build failure leaves the old version in place. A failed switch attempts recovery. Use `.\external.ps1 status` to inspect api/web, endpoints, versions and previous. For Interrupted switch follow the rollback prompt. If power loss left external.lock in the site directory, confirm no installer is running before moving the stale lock. Each pair supports one previous release after its first update. Rollback leaves Git, local env and data unchanged. Review settings before the next update. Historical containers, images and version directories are retained. Protect current and previous dependencies and avoid global prune.

4. From another approved host open `http://192.168.1.100:18081/login` and expect HTTP 200 from both endpoints.

```powershell
curl.exe -i http://192.168.1.100:18081/api/v1/health
curl.exe -i http://192.168.1.100:18108/health
```

Configure the origin in each agent and check existing upload and mapping targets. Third parties use `http://192.168.1.100:18108/api/v1` according to the API contract. Health checks confirm connectivity only. Credentials, authorization and module settings still apply. Never replay uncertain writes.

```dotenv
DAA_BACKEND_BASE_URL=http://192.168.1.100:18108
SMA_BACKEND_BASE_URL=http://192.168.1.100:18108
```

# Windows Docker deployment with Python and TS or JS

Only single-site prepare accepts `--task ARCH-PW-026 --round 01` ([task and optional round](configuration.md#compose-project-names)). COMPOSE_PROJECT_NAME in compose.env defaults to `aiis-ics-arch-prod`. This example gives `aiis-ics-arch-prod-pw026-01`. Append `-db` for the db.env project and append `_default` to that database project for PW_DB_NETWORK. Follow the [manual conflict checks](storage.md#manual-compose-before-first-build-and-startup) before build and startup. Keep using the original files.

[Fresh installation without a proxy on Mac, Windows 11 and Linux](install.md)

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](dev.md)

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](sources.md)

[中文](windows.zh-CN.md) · [Deployment index](../README.md) · [Optional modules and permissions](../../docs/python-typescript-operations.md#private-configuration-and-access)

Choose **TS** for a new project. For JS change only `$variant = 'ts'` to `$variant = 'js'` in step 1. Both use the same Python production image, initialization procedure and operations. Install once per environment. Switching frontends does not require a new database.

Browser → `127.0.0.1:18081` → Nginx → `backend:8000` → `mysql:3306`. Only Web publishes a loopback port. This GitHub source installation creates a dedicated MySQL 8.4.6 container and empty volume. **Leave the existing Windows MySQL installation untouched.** Do not enter an old IP, schema or development port. An empty schema on a shared instance cannot meet the migration requirements.

## 1. Prepare once

Use a clean checkout of the reviewed commit. Check `git rev-parse HEAD` and `git status --short`. Use local Docker Desktop (Linux containers, Compose with `!reset` and `--wait`), Node 22.19, pnpm 11.11.0 and PowerShell 7.4+. Host Python is unnecessary. Confirm approval to create the instance, migrate, grant temporary privileges and create the administrator.

In a clean PowerShell, go to **`platform-world/deployment`** in the repository. Clear conflicting Compose, PW, MYSQL, FRONTEND and VITE overrides. Run each block separately and stop on error. Use a fresh private directory outside the checkout and a free port 18081. Never overwrite existing configuration.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$variant = 'ts'
$ui = @{ts='../frontend-typescript'; js='../frontend-javascript'}[$variant]
$root = Join-Path $HOME 'PW-Production'
$site = Join-Path $root 'site'
New-Item -ItemType Directory $root | Out-Null
icacls $root /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(OI)(CI)F"
docker context show
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
node init-db.mjs prepare $variant $site
Copy-Item "$ui/.env.example" "$ui/.env"
Copy-Item "$ui/.env.production.example" "$ui/.env.production"
```

[Prepare](../init-db.mjs) creates local files only. Protect `$site`. Keep it out of Git and do not share rendered settings.

| File | First installation checks |
| --- | --- |
| `db.env` | Random database name and root password, plus the database project derived from the application name. Default `PW_TRUST_CREATORS=OFF`. MySQL enables binary logging by default. **Obtain separate DBA approval before setting `PW_TRUST_CREATORS=ON` before first startup.** Otherwise stop here. This relaxes trigger creation restrictions across restarts. Never apply it to an existing instance. |
| `compose.env` | Application project, image, logs, private volume and Web port. If occupied, change only `FRONTEND_HOST_PORT` and adjust the URLs below. Keep the loopback binding. |
| `app.env` | Generated from the [container template](../python-typescript/app.env.example) and mounted read-only for Python. Contains a random JWT key and application password. Set API grants here for this workflow. Keep generated database settings and bootstrap disabled. |
| Frontend `.env` and `.env.production` | Public settings only. Use `/api/v1` with mocks and demos off. Supervisor and operator page grants start empty. The menu uses `VITE_SCHEDULING_ADOPTED`. Review [Python exposure](configuration.md#before-upgrading-python) separately. |

## 2. Build and verify the empty database

```powershell
pnpm --dir $ui install --frozen-lockfile
pnpm --dir $ui check:access --mode production
pnpm --dir $ui build
docker compose --env-file "$site/compose.env" config --quiet
docker compose --env-file "$site/db.env" config --quiet
docker compose --env-file "$site/compose.env" build backend
docker compose --env-file "$site/db.env" up -d --wait mysql
docker compose --env-file "$site/db.env" exec mysql mysql -uroot -p
```

Enter `MYSQL_ROOT_PASSWORD` from `db.env` at the password prompt. Run the following in MySQL and record the UUID in the first column.

```sql
SELECT @@server_uuid, @@version, TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW()),
       @@log_bin, @@log_bin_trust_function_creators;
SHOW DATABASES;
exit
```

Verify version 8.4.6, offset 28800 and either binary logging disabled or trust set to 1. Expect exactly four system schemas plus the new database in `db.env`. Confirm MySQL is the sole network member. Keep other clients and writers disconnected throughout migration.

## 3. Initialize once

Now fill `ADMIN_BOOTSTRAP_USERNAME` (blank defaults to `admin`) and `ADMIN_BOOTSTRAP_PASSWORD` (required) in this site's `$site/compose.env` following the [initial login rules](configuration.md#initial-administrator). Add missing keys manually for a previously prepared, still empty site. Never repeat prepare. Leave initialized sites unchanged. After success clear the password before starting the application and retain other settings. No password file is created.

```powershell
$uuid = Read-Host 'Verified MySQL server UUID'
node init-db.mjs init $variant $site $uuid
```

Enter the verified UUID. The helper runs the image's `--maintenance schema` on the private network and checks 40 Alembic revisions through `e4122104c101`. Historical migrations temporarily require target-schema SELECT, SHOW VIEW, TRIGGER, EVENT and target schema DDL/DML. The helper locks migrator and revokes temporary privileges. The locked trigger definer keeps only necessary grants on four tables. pwapp gets target schema CRUD only. `--maintenance bootstrap-users` creates only the selected administrator.

Require `Temporary grants revoked` and `Admin created`. Retain `identity.txt`, `migration.jsonl` and the `<database>-evidence` volume. On failure or power loss keep the instance isolated. Never resume in place, stamp or start the app. The DBA should use the step 2 socket connection, verify UUID and subnet in `identity.txt`, stop any remaining migration process, lock `'migrator'@'<subnet/netmask>'`, terminate its sessions, run `REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'migrator'@'<subnet/netmask>'` and verify lock, grants and sessions. Preserve the trigger definer. DDL may have committed partially. Preserve evidence and recover using a new project and volume.

## 4. Start and sign in

```powershell
docker compose --env-file "$site/compose.env" up -d --no-build --wait
docker compose --env-file "$site/compose.env" ps
Invoke-RestMethod http://127.0.0.1:18081/api/v1/health
```

Both services must be healthy. Open [login](http://127.0.0.1:18081/login) with the initial credentials. Change the password immediately. Find that account under Users to verify database access. Health alone does not query MySQL.

A fresh site has no field data. Acquisition, observation and task integrations require separate [private profiles, sources and permissions](../../docs/python-typescript-operations.md#private-configuration-and-access). An empty volume connects no equipment. Set up a trusted reverse proxy, TLS and source restrictions before external access. Never expose the backend or database directly.

## Daily operations

In every new PowerShell return to `platform-world/deployment`. Set these variables first. The last command shows recent logs.

```powershell
$site = Join-Path $HOME 'PW-Production/site'
$db = @('--env-file', "$site/db.env")
$c = @('--env-file', "$site/compose.env")
docker compose @c logs --tail 50 backend frontend
```

Pause writers. Stop the application before its dedicated database.

```powershell
docker compose @c stop frontend backend
docker compose @db stop mysql
```

Start Docker Desktop and then resume in this order. Preserve project names, directories, volumes and networks. Database grants depend on the original subnet. Avoid `down`, network recreation and volume deletion.

```powershell
docker compose @db up -d --wait
docker compose @c up -d --no-build --wait
```

Before upgrades back up the new database, private configuration, image and dist and test recovery. To switch frontends build the other dist in a fresh checkout, copy `compose.env` and adjust the frontend directory in `COMPOSE_FILE`. Preserve the backend, database, project name and networks. Pause writes, recreate the application and sign in again. Review schema changes separately. For [replacement and recovery](../../docs/python-typescript-operations.md#application-replacement-and-recovery) use `$next = @('--env-file', "$site/candidate.env")` for the quick installation. Keep the two initialization procedures separate.

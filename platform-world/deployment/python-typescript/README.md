# Docker development and production for Python + TS

For a new manual single-site application set `COMPOSE_PROJECT_NAME=aiis-ics-arch-prod` in the private parameter file. An isolated task could use `aiis-ics-arch-prod-pw026-01`. Confirm the effective name and resources with the [manual conflict checks](../docs/storage.md#manual-compose-before-first-build-and-startup). When reusing an external or registered database create only the application group and preserve its database and network. Existing sites and custom DBA stacks keep their original parameters.

## Mac with an existing migrated database-only bind

Start in `platform-world/deployment/`. Follow the [Python upgrade checks](../docs/configuration.md#before-upgrading-python). Run `node database-only.mjs status` and verify the registered project, mount, UUID, network and published port against the existing site. Keep the original instance. Do not run create, rebuild, prepare, init, migrations or bootstrap to attach an application.

Before a read-only comparison on either side, disable mock and demo login and rule out bootstrap, background writes, scheduled cleanup and token blacklist changes. Have the owner sign in manually once per independent session, allowing only necessary session effects. After login use only same-origin reads. Compare business responses and displayed values with identical filters, Shanghai time windows and samples. Stop if evidence is missing or side effects cannot be bounded.

If comparing against [host source](../../docs/python-typescript-development.md), use the [18-key example](../../backend-python/.env.example) and approved credentials at `127.0.0.1:3307`. Start `uv run run.py` in `backend-python` and `pnpm dev` in `frontend-typescript`. Read a known record, stop the applications and leave MySQL running.

1. Use these settings only for the registered bind on the same Mac with Docker Desktop and a verified loopback publication on port 3307. Other deployments authorized for internal access keep `mysql:3306`. Never switch routes automatically.
2. Prepare a private `app.env` from the [application example](app.env.example). Keep the database name, application credentials, private JWT key and both role grants. Replace only `MYSQL_HOST=host.docker.internal` and `MYSQL_PORT=3307` without appending duplicate keys. Keep connections and secrets in this file alone.
3. For a new application project copy the [deployment example](.env.prod.example) to `python-typescript/.env.prod`. Replace the Windows sample paths with absolute Mac paths. Set a unique project, `PW_BACKEND_IMAGE`, `PW_ENV_FILE` (the private app file), `PW_LOG_DIR`, `PW_DB_NETWORK` (existing network) and `PW_PRIVATE_VOLUME` (existing profile volume, no MySQL data). Set `PW_DIST_DIR` to the built TS dist or omit it for the default. Publish only the loopback Web port. Existing sites keep their original parameters, including a generated `compose.env` where applicable.
4. Build the Python image and TS dist (`pnpm --dir ../frontend-typescript build`) from the same release. Validate the combined model without displaying secrets.

```sh
docker compose --env-file python-typescript/.env.prod -f python-typescript/docker-compose.prod.yml -f docker-compose.app-private.yml config --quiet
```

The overlay clears `extra_hosts`. `config --quiet` checks configuration only. Before startup, run one read-only probe with the actual backend image and private configuration in a temporary backend container on both default and the registered database network. Verify host resolution, instance UUID, schema, application account and exact source, schema grants and Shanghai time zone. On missing evidence, mismatch or denial including MySQL 1130, stop and remove temporary resources without rerouting or extending grants. Only Nginx publishes a loopback Web port.

With deployment approval, use the same flags with `up -d --wait` for a new application project. For an existing stopped project use its original files and `start`. Check Web login and an authorized record. The [managed installer](../docs/permissions.md) reads Python API grants from `.env.prod` and generates its own app file. The fresh installation below needs separate approval.

[Storage, compatibility and recovery](../docs/storage.md)

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](../docs/sources.md)

Production with external MySQL, select one pair with CRUD by default · [Win11](../windows/external.md) · [Linux](../docs/linux-prod.md)

[Windows single-host operations · Python + TS / JS](../windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

[中文](README.zh-CN.md) · [Deployment overview](../README.md) · [Host development](../../docs/python-typescript-development.md) · [Operations](../../docs/python-typescript-operations.md)

Run the Bash examples from `platform-world/deployment/` in the checkout. Confirm the Docker context, project, ports, volume and authorized target first. Stop on any failure. For a host with only a delivery package use the [standalone guide](../standalone/python-typescript/README.md).

## Docker development

> **Use Docker Dev only on a trusted LAN.** Vite source and the API are published on all IPv4 interfaces (`0.0.0.0`) by default. Restrict firewall sources and prevent public access. For local use only, set `DEV_BIND_IP=127.0.0.1` in `platform-world/backend-python/.env.dev` before startup or upgrade.

[Docker Dev](../docs/dev.md) shares one internal MySQL with C# + JS. From `platform-world/deployment` run `node dev.mjs create python-ts` once on a new site, `node dev.mjs up python-ts` on an initialized site or `node dev.mjs switch python-ts` to switch. Check `node dev.mjs status` and sign in at `http://127.0.0.1:5191/login`.

## Production

**Start with the [Windows quick guide](../docs/windows.md)** and select `ts`. The following DBA-led alternative uses separate settings. Skip it if you used the quick guide.

Use fresh directories, project, credentials and an empty database for a Windows x64 source deployment. Proceed only through authorized steps and stop at any error or uncertain identity. This procedure makes no claim of site adoption. Leave previous stacks and databases untouched and out of recovery. Run each block separately in one PowerShell 7.4+ session.

### 1. Verify the release

After Mac development and independent verification both pass, the Owner reviews the tested file list, digests and working tree changes, commits and syncs through GitHub, then provides the full SHA and digest list. Exclude private env, profiles, databases, logs, dist and images. No configuration or images need to travel from the Mac. Use a fresh shell without Compose, PW, MYSQL, FRONTEND or VITE variable overrides.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$sha = Read-Host 'Approved 40-character commit SHA'
$url = Read-Host 'Approved GitHub clone URL'
if ($sha -notmatch '^[a-fA-F0-9]{40}$') { throw 'Invalid SHA' }
$p = 'pw' + [guid]::NewGuid().ToString('N').Substring(0,12)
$root = Join-Path $HOME $p
New-Item -ItemType Directory $root | Out-Null
icacls $root /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(OI)(CI)F"
Set-Location $root
git clone -c core.autocrlf=false --no-checkout $url source
Set-Location source
git checkout --detach $sha
if ((git rev-parse HEAD) -ne $sha -or (git status --porcelain)) { throw 'Wrong source' }
Set-Location platform-world/deployment
docker context show
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
docker compose run --help | Select-String 'env-from-file'
node -v
pnpm -v
```

Use `Get-FileHash -Algorithm SHA256 <path>` on every listed file. Require local Docker Desktop / WSL2 Linux x86_64, Compose supporting `--env-from-file` and `!reset/!override`, Node 22.19.0 and pnpm 11.11.0. Record `$p` and verify that its container, volume, network and image names and loopback port 18081 are free. Choose fresh resources on collision.

### 2. Create an exclusive instance

For an existing or shared server follow [Windows external MySQL](../windows/external.md) or [Linux production](../docs/linux-prod.md). **This section provisions a new MySQL 8.4.6 container and fresh volume.** Use local database-only below without publishing MySQL or connecting to any previous stack.

In restricted `$root/db.env` the DBA sets `MYSQL_DATABASE` (replace pwexample throughout with a random new name), strong random `MYSQL_ROOT_PASSWORD` and `TZ=Asia/Shanghai`. Set `MYSQL_PORT=3306`, `MYSQL_USER=unused`, `MYSQL_PASSWORD=unused` only for base interpolation. The override must remove both auto-user variables and every port. Check the example subnet is free and adjust grants alongside any subnet change. Require approval of trigger trust at provisioning. Never alter an existing instance's security policy.

**Windows requires separate approval of the trigger trust policy.** Only the isolated Mac verification may add `--log-bin-trust-function-creators=ON` at initial creation of a new dedicated MySQL 8.4.6 instance or an equally isolated restore instance. It relaxes function and trigger creation checks, survives revocation and restarts with the same configuration, and ends when the instance is retired. Never change it dynamically or persistently on existing instances. Record both actual variables from the identity query below at first startup and after restart. The Windows override below omits this option. With binary logging on and trust off, stop before grants or migration and obtain a separately approved site plan.

```powershell
$net = "${p}-dbnet"
@"
services:
  mysql:
    environment:
      MYSQL_USER: !reset null
      MYSQL_PASSWORD: !reset null
      MYSQL_ROOT_HOST: localhost
    ports: !reset []
networks:
  default:
    name: $net
    internal: true
    ipam:
      config:
        - subnet: 172.30.248.0/28
"@ | Set-Content -Encoding utf8NoBOM "$root/db-only.yml"
$db = @('-p',"${p}db",'--env-file',"$root/db.env",'-f','docker-compose.database-only.yml','-f','docker-compose.database-only.prod.yml','-f',"$root/db-only.yml")
$m = (docker compose @db config --format json | ConvertFrom-Json).services.mysql
if ($m.ports -or $m.environment.MYSQL_USER -or $m.environment.MYSQL_PASSWORD) { throw 'Unsafe database settings' }
Remove-Variable m
docker compose @db up -d --wait mysql
docker network inspect $net --format '{{.Internal}} {{json .Containers}}'
docker inspect "${p}db-mysql" --format '{{json .HostConfig.PortBindings}} {{json .Mounts}}'
docker compose @db exec mysql mysql --protocol=socket -uroot -p
```

Verify only mysql, internal true, no published ports and a fresh exclusive volume at `/var/lib/mysql`. The DBA uses a separate management connection only for identity, grants, structure and session checks and account administration. Keep admin credentials out of application and migration containers.

```sql
SELECT VERSION(), @@hostname, @@port, @@server_uuid,
       TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()), @@log_bin, @@log_bin_trust_function_creators;
SHOW DATABASES;
SELECT User,Host,account_locked FROM mysql.user;
SELECT ID,USER,HOST,DB,COMMAND FROM information_schema.PROCESSLIST;
SELECT TABLE_NAME FROM information_schema.tables WHERE table_schema='pwexample';
SELECT TRIGGER_NAME FROM information_schema.triggers WHERE trigger_schema='pwexample';
SELECT ROUTINE_NAME FROM information_schema.routines WHERE routine_schema='pwexample';
SELECT EVENT_NAME FROM information_schema.events WHERE event_schema='pwexample';
```

Independently register mysql:3306, UUID, schema, accounts and network. Require version 8.4.6 before any suffix, Shanghai offset 28800, trigger creation permitted, four system schemas and one empty target only. Extra schemas, unknown accounts or sessions, any object or missing identity evidence block grants and migration. Freeze writers through revocation. First create an unprivileged migrator and locked runtime user. Save random passwords only in a private vault.

```sql
CREATE USER 'pwmigrate'@'172.30.248.0/255.255.255.240' IDENTIFIED BY RANDOM PASSWORD;
CREATE USER 'pwapp'@'172.30.248.0/255.255.255.240' IDENTIFIED BY RANDOM PASSWORD ACCOUNT LOCK;
SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240';
```

Enter `exit` to return to PowerShell. Reopen the socket client in a separate DBA terminal with the same project variables before granting. Preserve literal passwords when quoting env files. Stop on any parsing discrepancy.

```powershell
@"
services:
  backend:
    extra_hosts: !reset []
    networks: [dbnet]
  frontend:
    networks: [default, dbnet]
networks:
  dbnet:
    external: true
    name: $net
"@ | Set-Content -Encoding utf8NoBOM "$root/app-network.yml"
```

### 3. Configure and build on Windows

```powershell
$site = "$root/site"
$vol = "${p}-private"
$ev = "${p}-evidence"
$image = "${p}-backend:$sha"
New-Item -ItemType Directory -Path $site,"$site/logs","$site/profiles" | Out-Null
icacls $site /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(OI)(CI)F"
Copy-Item python-typescript/app.env.example "$site/app.env"
Copy-Item ../frontend-typescript/.env.example ../frontend-typescript/.env
Copy-Item ../frontend-typescript/.env.production.example ../frontend-typescript/.env.production
@"
PW_ENV_FILE=$($site.Replace('\','/'))/app.env
PW_LOG_DIR=$($site.Replace('\','/'))/logs
PW_BACKEND_IMAGE=$image
PW_PRIVATE_VOLUME=$vol
FRONTEND_BIND_IP=127.0.0.1
FRONTEND_HOST_PORT=18081
"@ | Set-Content -Encoding utf8NoBOM "$site/compose.env"
$c = @('-p',$p,'--env-file',"$site/compose.env",'-f','python-typescript/docker-compose.prod.yml','-f',"$root/app-network.yml")
```

Set individual `MYSQL_HOST=mysql, MYSQL_PORT=3306, MYSQL_DATABASE=pwexample, MYSQL_USER=pwapp, MYSQL_PASSWORD` values in `$site/app.env` to the application connection above. Omit root and maintenance credentials. Generate a fresh `JWT_SECRET_KEY` with at least 32 random bytes using a password manager. Keep `BACKEND_HOST=0.0.0.0`, `BACKEND_PORT=8000`, `LOG_DIR=logs` and disable DEBUG, TESTING, Mock and every bootstrap. The example grants plan read only. Extend each list from the approved matrix. Use action keys. Empty lists grant nothing in that list. Operator must be a supervisor subset and admin-only pages cannot be delegated.

```dotenv
# site/app.env
SUPERVISOR_API_PERMISSIONS_JSON='["plan.read"]'
OPERATOR_API_PERMISSIONS_JSON='["plan.read"]'
# ../frontend-typescript/.env
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["plan.list"]'
VITE_SCHEDULING_ADOPTED=true
```

Replace existing lines. The scheduling menu is independent of Python. Vite precedence increases from `.env → .env.local → .env.production → .env.production.local → process`. Use only the two example copies. Require `VITE_API_BASE_URL=/api/v1`, `VITE_FRONTEND_MOCK_ENABLED=false`, `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false` and no secrets in public inputs. This stack mounts dist and uses neither the Vite dev proxy nor standalone Web Dockerfile arguments.

The production bundle exposes only API, timeout, branding, page access, scheduling and mock settings. Only the Vite development server uses `VITE_PROXY_TARGET`. Check the dist for this key and development URLs before startup.

```powershell
$env:DOCKER_DEFAULT_PLATFORM = 'linux/amd64'
pnpm --dir ../frontend-typescript install --frozen-lockfile
pnpm --dir ../frontend-typescript check:modules
pnpm --dir ../frontend-typescript check:access --mode production
pnpm --dir ../frontend-typescript test:modules
pnpm --dir ../frontend-typescript build
Get-FileHash ../frontend-typescript/dist/index.html
docker volume create $vol
docker volume create $ev
docker compose @c config --quiet
docker compose @c config --format json | ConvertFrom-Json | Select-Object -ExpandProperty services | ForEach-Object { $_.backend.volumes; $_.frontend.volumes; $_.frontend.ports }
docker compose @c build backend
docker compose @c pull frontend
docker compose @c config --images
docker compose @c config --images | ForEach-Object { docker image inspect $_ --format '{{.Os}}/{{.Architecture}} {{.Id}}' }
```

Require linux/amd64 on both images and the exact Nginx digest in [Compose](docker-compose.prod.yml). Prepare and check private volume permissions per the [operations guide](../../docs/python-typescript-operations.md). Keep unused settings empty and off.

### 4. Initialize, start and verify

Fill `$site/maintenance.env` from the DBA's independent record and approved change ticket. Connect as migrator. `PW_EXPECTED_ACCOUNT` is the full MySQL `CURRENT_USER()`, including the grant host. Never derive expected values from a connection just opened. Set `PW_WRITES_PAUSED=1` only after all writers are disabled. Use a unique operation ID and fresh evidence path.

`PW_EXPECTED_PORT` is the client endpoint, `PW_EXPECTED_SERVER_PORT` is `@@port` (3306 here). Use 1–48 alphanumeric characters for the database and `[A-Za-z0-9][A-Za-z0-9._-]{0,63}` for the operation ID.

```dotenv
MYSQL_HOST=mysql
MYSQL_PORT=3306
MYSQL_DATABASE=pwexample
MYSQL_USER=pwmigrate
MYSQL_PASSWORD=REPLACE
PW_EXPECTED_HOST=mysql
PW_EXPECTED_PORT=3306
PW_EXPECTED_SERVER_PORT=3306
PW_EXPECTED_DATABASE=pwexample
PW_EXPECTED_ACCOUNT=pwmigrate@172.30.248.0/255.255.255.240
PW_EXPECTED_SERVER_UUID=REPLACE
PW_OPERATION_ID=PW001
PW_WRITES_PAUSED=1
ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE=/evidence/PW001.json
```

Verify a single chain of 40 revisions from `d4e6f8a0b2c4` to `e4122104c101`. Review the [historical requirements](../../docs/python-typescript-operations.md) and stop on any mismatch. Mount the evidence volume only for one-shot maintenance.

```powershell
docker compose @c run --rm --no-deps backend alembic history
docker run --rm --network none -v "${ev}:/evidence" $image chmod 700 /evidence
```

Repeat every step 2 check from the independent DBA terminal immediately before granting. Only the two registered accounts may have been added. Require no writers and USAGE only for the migrator. Retain redacted grants before, during and after. Limit temporary grants to the target schema. Never grant ALL, grant option, roles or other privileges. Keep the DBA on watch with an agreed deadline. Terminate and revoke immediately on timeout.

```powershell
function Invoke-PwAdmin([string]$Sql) {
    $Sql | docker compose @db exec -T mysql sh -ec 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -N -B'
    if ($LASTEXITCODE) { throw 'DBA command failed' }
}
function Close-PwMigration {
    Invoke-PwAdmin "ALTER USER 'pwmigrate'@'172.30.248.0/255.255.255.240' ACCOUNT LOCK;"
    try {
        $ids = Invoke-PwAdmin "SELECT ID FROM information_schema.PROCESSLIST WHERE USER='pwmigrate';"
        foreach ($id in $ids) { Invoke-PwAdmin "KILL CONNECTION $([long]$id);" }
    } finally {
        Invoke-PwAdmin "REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pwmigrate'@'172.30.248.0/255.255.255.240';"
        Invoke-PwAdmin "SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240'; SELECT account_locked FROM mysql.user WHERE User='pwmigrate'; SELECT COUNT(*) FROM information_schema.PROCESSLIST WHERE USER='pwmigrate'; SELECT TRIGGER_NAME,EVENT_OBJECT_TABLE,DEFINER FROM information_schema.triggers WHERE trigger_schema='pwexample';"
    }
}
try {
    Invoke-PwAdmin "GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE ON pwexample.* TO 'pwmigrate'@'172.30.248.0/255.255.255.240'; GRANT SELECT,SHOW VIEW,TRIGGER,EVENT ON pwexample.* TO 'pwmigrate'@'172.30.248.0/255.255.255.240'; SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240';"
    if ((Read-Host 'DBA verified identity, isolation and exact grants? Type YES') -cne 'YES') { throw 'Stop' }
    docker compose @c run --name "${p}-migrate" --rm --no-deps --env-from-file "$site/maintenance.env" -v "${ev}:/evidence" backend python main.py --maintenance schema
    if ($LASTEXITCODE) { throw 'Migration failed' }
} finally {
    Close-PwMigration
}
```

If the terminal disappears or the deadline expires, the independent DBA stops only the running migration container with `docker stop "${p}-migrate"` and executes the lock, session termination, revocation and verification SQL above separately. Never replay the grant block. Keep an unreachable instance isolated and revoke first on recovery. Require only USAGE, locked Y and zero sessions. Even after failure or interruption check actual DEFINERs, retaining the locked identity and only necessary privileges on existing trigger objects. Account for `plc_facts_history` before its rename. Preserve failed volumes, logs and evidence without resuming. Missing revocation evidence blocks startup.

Only after reaching head and confirming that all three acq006 triggers have the migrator as DEFINER, apply these minimal grants from the independent DBA connection. Never drop the definer.

```sql
GRANT SELECT,TRIGGER ON pwexample.acq_plc_facts_history TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
GRANT SELECT ON pwexample.acq_consumption_streams TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
GRANT SELECT ON pwexample.acq_consumption_activation TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
GRANT INSERT ON pwexample.acq_consumption_events TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240';
```

Require no effective global privileges, schema DDL, roles or sessions. Test the original migration credentials from the same source. Require explicit account-lock rejection. A network error proves nothing. Record the result before granting runtime access.

```powershell
docker compose @c run --rm --no-deps --env-from-file "$site/maintenance.env" backend python -c "from database import sync_engine; from sqlalchemy.exc import OperationalError; exec('try: sync_engine.connect()\nexcept OperationalError as e: assert e.orig.args[0] == 3118, e.orig.args[0]\nelse: raise SystemExit(1)'); print('locked')"
```

```sql
GRANT SELECT,INSERT,UPDATE,DELETE ON pwexample.* TO 'pwapp'@'172.30.248.0/255.255.255.240';
ALTER USER 'pwapp'@'172.30.248.0/255.255.255.240' ACCOUNT UNLOCK;
SHOW GRANTS FOR 'pwapp'@'172.30.248.0/255.255.255.240';
```

```powershell
docker run --rm --network none -v "${ev}:/evidence:ro" $image sha256sum /evidence/PW001.json
```

Require exit 0 and retained evidence. DBA checks that `SELECT version_num FROM alembic_version` returns exactly one target head and compares tables, columns, indexes, constraints, defaults, time semantics and `ingest_contract` against module models and migrations. Retain evidence and digest. Lock the migrator and rotate its password while preserving trigger definer rights. Remove the one-shot maintenance file. On failure assume partial DDL commits. Preserve the failed state and start over on a new exclusive instance and volume. Never resume in place, clear data, stamp, patch tables or edit the version.

Independently compare the runtime account query below with the DBA record. Then temporarily edit `$site/app.env` with `ADMIN_BOOTSTRAP_ENABLED=True`, a chosen `ADMIN_BOOTSTRAP_USERNAME` and a strong random `ADMIN_BOOTSTRAP_PASSWORD`. Keep `ADMIN_BOOTSTRAP_RESET_PASSWORD=False` and other bootstrap switches off.

```powershell
docker compose @c run --rm --no-deps backend python -c "from database import sync_engine; c=sync_engine.connect(); print(c.exec_driver_sql('SELECT DATABASE(),@@server_uuid,CURRENT_USER(),VERSION()').one()); print(c.exec_driver_sql('SHOW GRANTS').all()); c.close()"
```

```powershell
docker compose @c run --rm --no-deps backend python main.py --maintenance bootstrap-users
docker compose @c run --rm --no-deps backend python main.py --maintenance bootstrap-users
```

Expect `created` then `exists`, without reset or elevation. Immediately disable bootstrap, clear its password and save. Ensure no maintenance credentials remain and only approved sources can reach the service.

```powershell
docker compose @c up -d --no-build --force-recreate --wait backend frontend
docker compose @c ps
docker inspect "${p}-backend-python" "${p}-frontend-typescript" --format '{{json .Mounts}}'
Invoke-RestMethod http://127.0.0.1:18081/api/v1/health
Start-Process http://127.0.0.1:18081/login
```

Require both services healthy, only loopback Web published, read-only dist, nginx.conf, app env and private volume, and writable logs. Health does not query MySQL. Sign in as admin and create a supervisor and operator under User Management. Check each menu, direct URL, denied API and authorized read/write, refresh deep links and reconcile by business key. Restart with volumes retained and recheck original passwords, permissions, records and Shanghai times. On first deployment without a predecessor, stop on failure with `docker compose @c stop frontend backend`, preserve and reconcile new writes and follow [recovery](../../docs/python-typescript-operations.md). Never redirect to the previous stack or dual write.

With the runtime user verify acquisition, consumption and protected-write rejection. After restart or restore to a fresh exclusive instance, recheck definers, minimal grants and the same operations. Never restore temporary global grants.

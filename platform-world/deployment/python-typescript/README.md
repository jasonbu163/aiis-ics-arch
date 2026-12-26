# Docker development and production for Python + TS

Production with external MySQL, select one pair with CRUD by default · [Win11](../windows/external.md) · [Linux](../linux-prod.md)

[Windows single-host operations · Python + TS / JS](../windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

[中文](README.zh-CN.md) · [Deployment overview](../README.md) · [Host development](../../docs/python-typescript-development.md) · [Operations](../../docs/python-typescript-operations.md)

Run the Bash examples from `platform-world/deployment/` in the checkout. Confirm the Docker context, project, ports, volume and authorized target first. Stop on any failure. For a host with only a delivery package use the [standalone guide](../standalone/python-typescript/README.md).

## Docker development

The TS stack runs only Python and Vite. Start with a ready host MySQL. Python reads database credentials and the database name from the read-only `../backend-python/.env` mount. Inside Docker it reaches the published port via `host.docker.internal:${MYSQL_HOST_PORT:-3307}`. For custom ports align host `MYSQL_PORT` and Compose interpolation variable `MYSQL_HOST_PORT`. This stack skips the JS dev database at `mysql:3306`, its volume and automatic migrations. Do not start another MySQL for this stack.

```sh
test -f ../frontend-typescript/.env.docker.dev || cp ../frontend-typescript/.env.docker.dev.example ../frontend-typescript/.env.docker.dev
docker compose -f python-typescript/docker-compose.dev.yml config --quiet
```

Vite uses the Docker development file and forwards to `http://backend:8000`. Task, observation and PLC integrations requiring private host files are disabled in this stack. Use the host Python API when those sources are required. To coexist with host services prefix the command with `DEV_FRONTEND_HOST_PORT=15191 DEV_BACKEND_HOST_PORT=18000` and check the login page and `/health` on the respective ports. Both paths still write to the same development database.

The [development template](docker-compose.dev.yml) fixes container ports at 5191 and 8000. Check `../backend-python/.env`, the [frontend Docker example](../../frontend-typescript/.env.docker.dev.example) and MySQL health before an authorized start. For parallel use export both port overrides in the same shell for subsequent commands.

```sh
docker compose -f python-typescript/docker-compose.dev.yml up -d --build --wait
docker compose -f python-typescript/docker-compose.dev.yml ps
```

Open `http://127.0.0.1:5191/login` and check `http://127.0.0.1:8000/health` separately. Substitute 15191 and 18000 for parallel use. Sign in and read a known, authorized record. Pause with `docker compose -f python-typescript/docker-compose.dev.yml stop` and resume with `up -d --wait` using the same file. Rebuild after dependency or image definition changes. Leave the shared database running.

Changes to the frontend container environment require recreating the frontend. Check `VITE_PROXY_TARGET=http://backend:8000` inside the Docker development file. Host Vite uses `http://127.0.0.1:8000` instead.

## Production

**Start with the [Windows quick guide](../windows.md)** and select `ts`. The following DBA-led alternative uses separate settings. Skip it if you used the quick guide.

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

**Require a new exclusive MySQL 8.4.6 instance and fresh volume.** A new schema on a shared or prior business instance is insufficient. An installed service or a remote IP requires independent proof of the same freshness, exclusivity and isolation. Otherwise stop. Use local database-only below without publishing MySQL or connecting to any previous stack.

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
Copy-Item ../backend-python/.env.docker.prod.example "$site/app.env"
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

Set individual `MYSQL_HOST=mysql, MYSQL_PORT=3306, MYSQL_DATABASE=pwexample, MYSQL_USER=pwapp, MYSQL_PASSWORD` values in `$site/app.env` to the application connection above. Keep the required keys `MYSQL_ROOT_USER=""` and `MYSQL_ROOT_PASSWORD=""` empty and omit maintenance secrets. Generate a fresh `JWT_SECRET_KEY` with at least 32 random bytes using a password manager. Keep `BACKEND_HOST=0.0.0.0`, `BACKEND_PORT=8000`, `LOG_DIR=logs` and disable DEBUG, TESTING, Mock and every bootstrap. The example grants plan read only. Extend each list from the approved matrix. Default legacy uses module keys, actions uses action keys. Empty lists grant nothing in that list. Operator must be a supervisor subset and admin-only pages cannot be delegated.

```dotenv
# site/app.env
API_PERMISSION_MODE=actions
SUPERVISOR_API_PERMISSIONS_JSON='["plan.read"]'
OPERATOR_API_PERMISSIONS_JSON='["plan.read"]'
SCHEDULING_ADOPTED=true
# ../frontend-typescript/.env
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["plan.list"]'
VITE_SCHEDULING_ADOPTED=true
```

Replace existing lines. Turn scheduling off on both sides if unused. Mismatch can hide pages or yield 503. Vite precedence increases from `.env → .env.local → .env.production → .env.production.local → process`. Use only the two example copies. Require `VITE_API_BASE_URL=/api/v1`, `VITE_FRONTEND_MOCK_ENABLED=false`, `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false` and no secrets in public inputs. This stack mounts dist and uses neither the Vite dev proxy nor standalone Web Dockerfile arguments.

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

Repeat every step 2 check from the independent DBA terminal immediately before granting. Only the two registered accounts may have been added. Require no writers and USAGE only for the migrator. Retain redacted grants before, during and after. The four global privileges can read other databases and manage triggers and events. Restrict them to this exclusive window. Never grant ALL, grant option, roles or other privileges. Keep the DBA on watch with an agreed deadline. Terminate and revoke immediately on timeout.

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
    Invoke-PwAdmin "GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE ON pwexample.* TO 'pwmigrate'@'172.30.248.0/255.255.255.240'; GRANT SELECT,SHOW VIEW,TRIGGER,EVENT ON *.* TO 'pwmigrate'@'172.30.248.0/255.255.255.240'; SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240';"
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

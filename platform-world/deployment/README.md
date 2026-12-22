
# Initialization and Local Verification

Chinese version: [中文](README.zh-CN.md)

[Python + TS](#python-and-typescript) · [TS standalone delivery](standalone/python-typescript/README.md) · [Site requirements](#standalone-delivery)

The Python backend supports the [TypeScript frontend](#python-and-typescript) and the existing JavaScript frontend. Their development stacks use different database entrypoints.

| Entry | Runtime environment files | Services |
| --- | --- | --- |
| `python-typescript/docker-compose.dev.yml` | `../backend-python/.env`, `../frontend-typescript/.env.docker.dev` | Python and TS with hot reload and the host development database. |
| `python-typescript/docker-compose.prod.yml` | `../backend-python/.env.docker.prod` | Python and Nginx with prebuilt TS dist and a separate production or external MySQL instance. |
| `python-javascript/docker-compose.dev.yml` | `../backend-python/.env.docker.dev`, `../frontend-javascript/.env.docker.dev` | Python backend and JavaScript frontend with hot reload, plus MySQL. |
| `docker-compose.database-only.yml` | `../backend-python/.env` | MySQL only, with the independent volume `aiis-ics-arch-database-only_mysql_data`. |
| `docker-compose.database-only.yml` + `docker-compose.database-only.prod.yml` | `--env-file ../backend-python/.env.docker.prod` | Independent production MySQL with volume `aiis-ics-arch-database-only-prod_mysql_data`. |
| `python-javascript/docker-compose.prod.yml` | `../backend-python/.env.docker.prod` | Python backend and Nginx. Nginx serves the prebuilt JavaScript frontend `dist`, and the backend connects to a separate MySQL instance. |

Docker builds, lifecycle operations and database writes require separately approved runtime scope.

## Deployment combinations

| Combination | Support status | Compose entry |
| --- | --- | --- |
| `python-javascript` | Current | [dev](python-javascript/docker-compose.dev.yml), [prod](python-javascript/docker-compose.prod.yml) |
| `python-typescript` | [Local Docker checks](#python-and-typescript) | [dev](python-typescript/docker-compose.dev.yml), [prod](python-typescript/docker-compose.prod.yml), [standalone](standalone/python-typescript/compose.yml) |
| `csharp-javascript` | Planned | — |
| `csharp-typescript` | Planned | — |

## Python and TypeScript

Use host source for daily development. Choose one workflow below before running commands. Clients using the same Python service share business data. Browser sessions remain separate per origin.

### Host source and shared development database

[First setup, daily startup and existing database upgrades](../docs/python-typescript-development.md). Browser `5191` → Python `8000` → development MySQL `3307`. Reuse a ready database.

### Docker development

[Python + TS hot reload](python-typescript/README.md#docker-development) starts only the application services and uses the development database published by the host. Its default ports 5191 and 8000 overlap with host development. Skip the separate MySQL and shutdown steps for the JS stack below.

### Production and standalone delivery

| Available environment | Guide | Default entry |
| --- | --- | --- |
| Deployment host with source | [Build, separate production database and initialization](python-typescript/README.md#production) | Web 80 and API 8000 |
| Delivery folder outside the checkout | [Package, transfer and start offline](standalone/python-typescript/README.md) | Only Web at `127.0.0.1:18080` |
| Running installation | [Routine checks, troubleshooting and rollback](../docs/python-typescript-operations.md) | Actual published ports |

Python + TS Docker development, production and standalone packages have had isolated local startup checks. Verify the selected release, target host, native Nginx, IIS and site recovery separately.

## Python + JavaScript compatibility

The commands, container names and manual test order below apply to the existing Python + JS combination. Use the guides above for TS.

## Command working directory

Run the following examples from `platform-world/deployment/`. To check the database-only configuration from the repository root, run `docker compose -f platform-world/deployment/docker-compose.database-only.yml config --quiet`. From the root, use root-relative values for explicit `--env-file` options, such as `platform-world/backend-python/.env.docker.dev`. Paths inside Compose resolve relative to the Compose file.

| Entry | Service | Container name in the default project |
| --- | --- | --- |
| database-only | `mysql` | `aiis-ics-arch-database-only-mysql` |
| dev | `backend` | `aiis-ics-arch-dev-backend-python` |
| dev | `frontend` | `aiis-ics-arch-dev-frontend-javascript` |
| prod | `backend` | `aiis-ics-arch-prod-backend-python` |
| prod | `frontend` | `aiis-ics-arch-prod-frontend-javascript` |

Compose commands use service keys. These five container names use the active Compose project as their prefix and each named service runs as a single instance.

For AW checks, see [Field Flow Studio](../../automation-world/field-flow-studio/README.md).

## Optional facts/business integrations

Standard startup leaves field integrations disabled. Follow the [v2 and v3 acquisition guide](../../docs/acquisition-data-guide.md) for current deployments. The v1 material covers historical versions. Verify target identity, registration, permissions and consumption state separately after schema preparation. Leave unused integrations disabled.

Use the owning [facts maintenance](../backend-python/scripts/plc_facts_maintenance/README.md) and [business-time adoption](../backend-python/scripts/business_time_adoption/README.md) guides and exact task-approved target evidence for any future operation. DAA upload and SMA delivery are not connected by this startup guide. This section adds navigation and boundaries only; it authorizes no additional command or database action.

## Manual test order

For Python + TS use the [host procedure](../docs/python-typescript-development.md) or [container guide](python-typescript/README.md). The following switch between Python + JS stacks assumes disposable, dedicated test projects. Keep shared databases and live services running. Choose separate test ports when they overlap.

For `uv run run.py` + `pnpm dev` with database-only, follow [host-source development](#host-source-development-with-database-only). Use the [existing MySQL restart procedure](#restart-an-existing-mysql-database) to reuse an initialized database.

Start with [single-host deployment](#single-host-deployment): prepare files/dist, start database-only, wait for MySQL healthy, initialize the schema and application account, then start prod and check the homepage/health/login. Use a reviewed test database, and stop after any failed command.

To test [full dev](#source-development-stack) afterwards, stop prod and database-only with their explicit `-f` paths and `down` (without `-v`), then follow the dev section. Dev uses its own database volume; prod-created users are not present there. For a dev login test, temporarily configure the desired bootstrap user in ../backend-python/.env.docker.dev, then run the documented bootstrap profile command; disable the flag afterwards. Always specify `-f`; there is no default root Compose entry.

## Prerequisites

- Python and `uv` compatible with `../backend-python/`.
- Node.js and `pnpm` compatible with `../frontend-javascript/`.
- No checked-in `.env`, customer input, generated output or real connection address.

## Sequence

```bash
cd ../backend-python
uv sync
uv run python -m compileall -q app core database projection scripts tests main.py build.py
uv run pytest -q -m no_db

cd ../frontend-javascript
pnpm install
pnpm build

```

Use a project-owned non-production environment only when a separately approved runtime task requires it. Database migration execution, Docker lifecycle, PLC collection, packaging and Git/GitHub actions are outside this baseline.

## Host-source development with database-only

Use this path when MySQL runs in `docker-compose.database-only.yml` while the backend and frontend run with `uv` and `pnpm` on the host. Start in `platform-world/deployment/`. Run lifecycle and database-write commands only against the approved development database; stop after any failure.

1. If absent, copy `../backend-python/.env.example` to `../backend-python/.env` and `../frontend-javascript/.env.example` to `../frontend-javascript/.env`; preserve existing files. Configure the database name, non-root MySQL user/password, root password and JWT secret in `../backend-python/.env`. Use `MYSQL_HOST=127.0.0.1` and `MYSQL_PORT=3307` (or the actual published port). Stop a conflicting full dev stack first; its database volume and users are separate.
2. Start MySQL and wait until `ps` reports healthy. Skip startup if the intended database-only service is already healthy.

   ```bash
   docker compose -f docker-compose.database-only.yml config --quiet
   docker compose -f docker-compose.database-only.yml up -d mysql
   docker compose -f docker-compose.database-only.yml ps
   ```
3. Install backend dependencies. Run Alembic for a new database or a separately approved schema upgrade.

   ```bash
   cd ../backend-python
   uv sync
   uv run alembic upgrade head
   ```
4. To create application accounts when needed, configure them in `../backend-python/.env` using the following prefixes. For each desired account, temporarily set `<PREFIX>_BOOTSTRAP_ENABLED=True`, choose `<PREFIX>_BOOTSTRAP_USERNAME`, a non-empty strong `<PREFIX>_BOOTSTRAP_PASSWORD`, and `<PREFIX>_BOOTSTRAP_NAME`. Keep `<PREFIX>_BOOTSTRAP_RESET_PASSWORD=False` for initial creation; leave unneeded accounts disabled.

   | Prefix         | Default username | `<PREFIX>_BOOTSTRAP_ROLE` |
   | -------------- | ---------------- | --------------------------- |
   | `ADMIN`      | `admin`        | `admin`                   |
   | `SUPERVISOR` | `supervisor`   | `supervisor`              |
   | `OPERATOR`   | `operator`     | `operator`                |

   From `../backend-python/`, explicitly run:


   ```bash
   uv run python main.py --maintenance bootstrap-users
   ```

   **Alembic creates tables; neither `uv run run.py` nor `pnpm dev` creates login accounts. Setting ENABLED only allows this maintenance command to act.** Source execution reads `../backend-python/.env`, not `.env.docker.dev` or `.env.docker.prod`; exported process variables can override file values. MySQL connection accounts and application login accounts in `users` are separate.

   With all three enabled and absent, expect these summaries (custom usernames appear instead when configured):

   ```text
   target=admin_user status=created username=admin role=admin
   target=supervisor_user status=created username=supervisor role=supervisor
   target=operator_user status=created username=operator role=operator
   ```

   Repeating with RESET_PASSWORD=False preserves existing users and reports `status=exists`; disabled entries report `status=skipped reason=bootstrap_disabled`. RESET_PASSWORD=True resets an existing password and reactivates the account, reporting `status=password_reset`; use it only for an intentional reset. After success, set the enabled flags back to False, clear bootstrap passwords, and keep reset flags False. Already-created accounts remain available.
5. Start the API from `../backend-python/`:

   ```bash
   uv run python run.py
   ```

   In another terminal in `platform-world/deployment/`, configure `../frontend-javascript/.env` with `VITE_API_BASE_URL=/api/v1`, `VITE_PROXY_TARGET=http://127.0.0.1:8000` (match the backend port), `VITE_FRONTEND_MOCK_ENABLED=false` and `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`, then run:

   ```bash
   pnpm --dir ../frontend-javascript install --frozen-lockfile
   pnpm --dir ../frontend-javascript dev
   ```

   Open the URL printed by Vite and log in with an initialized application account. If the API was already running against the same database, account creation normally requires no API restart. Restart the backend after changing its connection settings.

For login HTTP 401, first check the bootstrap result and whether the API and maintenance command use the same database and environment overrides; then check the entered credentials. A 401 alone does not prove the user is missing. If maintenance reports missing tables, verify the migration target and successful completion; if it reports a connection failure, check MySQL health and the published host port. Frontend role/page settings do not create backend accounts.

### Restart an existing MySQL database

Run these commands from `platform-world/deployment/` in the Docker context that owns the existing database. For a stopped container that only needs to resume, use `docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml start mysql`. To apply a new container name, use an approved brief downtime window and follow the steps below. Stop if a command fails or a project or volume check differs from the expected result.

1. Confirm MySQL belongs to project `aiis-ics-arch-database-only` and mounts `aiis-ics-arch-database-only_mysql_data` at `/var/lib/mysql`. Use the container ID from the first command in place of `MYSQL_CONTAINER_ID` in the second command. If the first command prints no ID, stop and verify the Docker context and Compose project name.

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps -a -q mysql
   docker inspect --format '{{json .Mounts}}' MYSQL_CONTAINER_ID
   ```

2. Run plain `down` to retain the named volume. Check that the volume still exists before starting MySQL. The `-v` and `--volumes` options delete the named volume.

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml down
   docker volume inspect --format '{{.Name}}' aiis-ics-arch-database-only_mysql_data
   ```

3. Start MySQL and wait for `ps` to show `healthy`. Check that the container is named `aiis-ics-arch-database-only-mysql`, inspect the new container ID as in step 1, and read a known record through the application.

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml up -d mysql
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps mysql
   ```

An existing database reuses its schema and accounts. Run migrations for an approved schema upgrade and account initialization when accounts are needed.

## Source-development stack

The development stack uses the fixed project name `aiis-ics-arch-dev`, MySQL `8.4.6`, source hot reload, a separate migration service, and a default-off bootstrap profile.

```bash
cp ../backend-python/.env.docker.dev.example ../backend-python/.env.docker.dev
cp ../frontend-javascript/.env.docker.dev.example ../frontend-javascript/.env.docker.dev
# Replace only the local development placeholders; keep all bootstrap flags false.

docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml config --quiet
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml build backend frontend
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml up -d mysql
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml up migration
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml up -d backend frontend

# Optional default-off proof: all three bootstrap users must be skipped.
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml \
  --profile bootstrap run --rm bootstrap

# Stop after testing; retain the database volume and runtime env files.
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml \
  down --remove-orphans
```

The Vite `/api` proxy forwards the original path to the backend. Use the backend's direct `/health` endpoint for health checks; authenticated API paths can prove proxy reachability without adding a second health route.

## Single-host deployment

Run these commands from `platform-world/deployment/`, after separate approval for runtime builds, lifecycle operations and database writes. Docker Desktop must use Linux containers. On native Linux, use a reachable database DNS/IP rather than assuming `host.docker.internal` exists.

Dev and database-only both publish port 3307. Dev and prod both publish port 8000. Stop conflicting entries or override host ports. Each MySQL instance uses its own data directory. For an existing database-only volume, follow [the MySQL restart procedure](#restart-an-existing-mysql-database).

### Prepare files and frontend

Copy templates only when runtime files are absent. macOS/Linux:

```bash
[ -f ../backend-python/.env ] || cp ../backend-python/.env.example ../backend-python/.env
[ -f ../backend-python/.env.docker.prod ] || cp ../backend-python/.env.docker.prod.example ../backend-python/.env.docker.prod
mkdir -p ../backend-python/logs/production
pnpm --dir ../frontend-javascript install --frozen-lockfile
VITE_API_BASE_URL=/api/v1 VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false pnpm --dir ../frontend-javascript build
test -f ../frontend-javascript/dist/index.html
```

Windows PowerShell:

```powershell
if (!(Test-Path ../backend-python/.env)) { Copy-Item ../backend-python/.env.example ../backend-python/.env }
if (!(Test-Path ../backend-python/.env.docker.prod)) { Copy-Item ../backend-python/.env.docker.prod.example ../backend-python/.env.docker.prod }
New-Item -ItemType Directory -Force ../backend-python/logs/production | Out-Null
pnpm --dir ../frontend-javascript install --frozen-lockfile
$env:VITE_API_BASE_URL = '/api/v1'
$env:VITE_FRONTEND_MOCK_ENABLED = 'false'
$env:VITE_LOGIN_DEMO_ACCOUNTS_ENABLED = 'false'
pnpm --dir ../frontend-javascript build
if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
Get-Item ../frontend-javascript/dist/index.html
```

Confirm each step succeeds before continuing. VITE settings are public build values; review both VITE_SUPERVISOR_PAGE_ACCESS_JSON and VITE_OPERATOR_PAGE_ACCESS_JSON in the shared ../frontend-javascript/.env (operator must be a subset of supervisor), and never include secrets. Host dev/build share this file; existing mode/local files and process variables override it by Vite precedence. Docker dev uses .env.docker.dev. Preserve and migrate old role arrays; comment the retired VITE_ROLE_PAGE_ACCESS_JSON line instead of keeping it active. Run pnpm --dir ../frontend-javascript check:access --mode production before building; unknown, disabled or admin-only pageIds fail explicitly. Nginx serves dist and does not build it or mount source/node_modules.

The demo account flag only enables fill-only examples on the Vite development server, including Docker dev. Every `pnpm build` excludes the examples and their prefill data. This also applies to the standalone frontend Dockerfile if a build argument requests `true`. Both `pnpm preview` and prod Nginx serve the existing static result. Keep the delivery commands above explicit.

Set the MySQL database, non-root application user/password and root password in `../backend-python/.env`. Host-source backend uses `127.0.0.1:3307`. On first empty-volume startup the MySQL image creates the configured database and application account. Editing env for an existing volume does not update its accounts/passwords.

Set an independent JWT secret, `BACKEND_HOST=0.0.0.0`, `BACKEND_PORT=8000` and `LOG_DIR=logs` in `../backend-python/.env.docker.prod`; keep mocks/Projection runner off. To reuse database-only on Docker Desktop, use `MYSQL_HOST=host.docker.internal`, `MYSQL_PORT=3307` and matching database/application credentials. For external MySQL use deployment-owned reachable host/port and have the database administrator provision the database/account/grants first. Do not use container-local `localhost` for external databases.

Override ports through shell variables such as `MYSQL_HOST_PORT`, `BACKEND_HOST_PORT` and `FRONTEND_HOST_PORT`. The prod file bind does not participate in Compose interpolation; writing host-port variables only into backend env will not configure Compose ports.

### Explicit initialization and startup

These single-line commands work in Bash and PowerShell. Skip database-only commands for an existing external MySQL. Check `ps` for healthy database status; stop and resolve failures before continuing with writes.

```text
docker compose -f docker-compose.database-only.yml config --quiet
docker compose -f docker-compose.database-only.yml up -d mysql
docker compose -f docker-compose.database-only.yml ps
docker compose -f python-javascript/docker-compose.prod.yml config --quiet
docker compose -f python-javascript/docker-compose.prod.yml build backend
docker compose -f python-javascript/docker-compose.prod.yml run --rm backend alembic upgrade head
```

Migrate only the approved target, using the arch Core migration graph (current single root `d4e6f8a0b2c4`), without importing project migration history. Schema creation does not create a web-login account.

For an initial administrator, temporarily set `ADMIN_BOOTSTRAP_ENABLED=True`, choose `ADMIN_BOOTSTRAP_USERNAME` and a strong `ADMIN_BOOTSTRAP_PASSWORD` in prod env, retaining `ADMIN_BOOTSTRAP_RESET_PASSWORD=False` and keeping other bootstrap flags off:

```text
docker compose -f python-javascript/docker-compose.prod.yml run --rm backend python main.py --maintenance bootstrap-users
```

After confirming `status=created` or the expected `status=exists`, disable ENABLED and clear the password. Resetting an existing password requires explicit RESET_PASSWORD enablement; disable it afterwards. Application accounts live in users; web login uses them, not MySQL credentials. The default disabled flags only skip account creation.

```text
docker compose -f python-javascript/docker-compose.prod.yml up -d backend frontend
docker compose -f python-javascript/docker-compose.prod.yml ps
docker compose -f python-javascript/docker-compose.prod.yml logs --tail 50 backend frontend
```

Check `http://127.0.0.1/`, `http://127.0.0.1:8000/health` and the Nginx proxy at `http://127.0.0.1/api/v1/health`, then validate application login and `/api/v1/auth/me`. Adjust URLs for overridden ports. `config --quiet` is configuration validation only; record health, proxy and login results after actual execution.

### Restart, updates and troubleshooting

- Configure Docker Desktop to start at login separately. `unless-stopped` applies only to existing prod containers that were not manually stopped; it cannot launch Desktop. Database-only has no automatic restart policy. After Desktop restarts, explicitly `up -d mysql`, wait for healthy, then run `docker compose -f python-javascript/docker-compose.prod.yml up -d backend frontend`. If backend has not recovered, restart it after the database becomes healthy. `depends_on` does not guarantee Compose health ordering on daemon restart.
- Prod `.env.docker.prod` is a file bind: ordinary in-place edits require backend restart to reread it. If an editor atomically replaces the file or mounts change, use `up -d --force-recreate backend` to rebind it. Changes to dev `env_file` need `up -d --force-recreate` for affected services; restart alone does not refresh container environment variables. Existing database credentials do not change with env edits.
- Backend source/dependency changes require build backend and then `up -d backend`. Frontend changes require rebuilding dist, checking index.html and refreshing. If the whole dist directory was replaced, use `up -d --force-recreate frontend`. Retain the previous reviewed dist in a deployment-owned backup location; restore and rebind it on failure. Do not commit backups.
- Missing bind path: confirm env is a file, logs/dist are directories and Docker Desktop can share the repository directory. Missing index.html fails startup explicitly. For 403, check readability/build success and match the mount target to Nginx `/usr/share/nginx/html/current`.
- Database failures or proxy 502: check MySQL health and host/port relative to the caller, then backend logs/health. Nginx uses Compose service `backend:8000`; do not hardcode customer container names.

Keep real env, logs, dist and runtime ignored. Stop prod with `docker compose -f python-javascript/docker-compose.prod.yml down`. Roll back using the previous reviewed prod image/dist; always retain database volumes.

## Standalone delivery

Use the [Python + TS packaging and offline guide](standalone/python-typescript/README.md) for TS files. The build and assembly examples below use Python + JS. Native proxies, manifests, logs and recovery apply to both combinations. Native templates have had static checks. Verify each target separately. Obtain approval before building, importing images, starting or stopping services, modifying a host or database, or switching traffic.

| Host | Web | Python FastAPI |
| --- | --- | --- |
| Linux / Windows Pro or Enterprise with Linux containers | Container Nginx | Same Compose network, `backend:8000` |
| Linux | Native Nginx | Local or remote Linux container |
| Windows Server | Native Nginx or IIS | Separate approved Linux container host. WSL2 and local Linux stack excluded |

### Build and reuse

On the build host in [frontend-javascript](../frontend-javascript/README.md), use the project pnpm version and lockfile. Review effective production inputs including shell overrides. Run `pnpm install --frozen-lockfile`, `pnpm check:access --mode production` and `pnpm build` in sequence. Keep all VITE values public.

- `VITE_API_BASE_URL=/api/v1` keeps requests same-origin. Changing this value requires rebuilding and checking CORS, cookies and HTTPS.
- `VITE_SUPERVISOR_PAGE_ACCESS_JSON` and `VITE_OPERATOR_PAGE_ACCESS_JSON` list enabled non-admin-only leaf pageId values. Operator must be a subset of supervisor. `[]` grants no pages. Resolve unknown, disabled, malformed, admin-only or retired inputs before building. Test API permissions, actions and data scope separately.
- Keep `VITE_SCHEDULING_ADOPTED=false` until adoption evidence, schema, permissions and backend `SCHEDULING_ADOPTED=true` are confirmed. Then rebuild with true and test each role.
- Set `VITE_FRONTEND_MOCK_ENABLED=false` and `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`. Mock changes the request source. Production excludes dev demo controls and prefill data. Verify against real APIs with isolated accounts.

Rebuild when source, dependencies or build inputs change. Reuse across customers only with identical frontend version, public inputs, modules, page scope and compatible matching API contracts. Proxy targets, DNS, certificates, database connections and compatible backend settings can change independently. No frontend runtime config loader is required.

### Assemble the site directory

1. Copy [compose.yml](standalone/python-javascript/compose.yml), [port override](standalone/python-javascript/compose.backend-port.yml) and [.env.example](standalone/python-javascript/.env.example) together. Copy the example to `site.env` for Compose interpolation only. Replace image tags with verified local tags. Clear conflicting shell variables. Use a unique project name per site in every command.
2. Privately fill `backend/.env` from the [production example](../backend-python/.env.docker.prod.example). Set `BACKEND_HOST=0.0.0.0`, `BACKEND_PORT=8000`, reachable external MySQL host/port, non-root application credentials, a private JWT_SECRET_KEY and explicit SUPERVISOR_API_PERMISSIONS_JSON and OPERATOR_API_PERMISSIONS_JSON per startup policy. Keep optional modules off. Restrict reads to operators and service identity. Mount read-only at `/app/.env`. Precreate writable `logs/backend/` for `/app/logs` with `LOG_DIR=logs`. The [image](../backend-python/Dockerfile) contains config and migrations. Leave config intact and MySQL external, without a data bind. Approve initialization and migrations separately.
3. On the Web host copy the contents of `dist/` into `wwwroot/`. Confirm `wwwroot/index.html` and assets are readable by the service. Container mode binds this directory at `/usr/share/nginx/html/current` and a copy of [nginx.conf](../frontend-javascript/nginx.conf) from `nginx/nginx.conf` at `/etc/nginx/conf.d/default.conf`, both read-only. Backend-only hosts can omit these two binds' source files. Keep credentials, adoption files and backups outside the Web root, source, images and public archive.

Only for approved and verified [performance adoption](../backend-python/app/performance/integration_config.py) with `shanghai-v1`, separately bind a valid private adoption file read-only, e.g. `private/adoption.json` to `/run/pw/adoption.json`, and set PERFORMANCE_INTEGRATION_ADOPTION_FILE to the absolute container path. Maintenance evidence is command-specific.

**Blocked in this image.** These loaders derive repository boundary `/` from backend directory `/app`, so absolute paths can all be rejected. Keep settings empty and functions off pending a separate fix and runtime test. Consumption credentials also require a readable regular file within size limits and `st_mode & 0o077 == 0`. Never relax checks.

- [TASK_INTEGRATION_PROFILE_FILE](../backend-python/app/task/eligibility.py)
- [OBSERVATION_PROFILE_FILE](../backend-python/app/equipment_observation/profile.py)
- [PLC_FACTS_V2_PROFILE_FILE](../backend-python/app/plc_facts/v2_config.py)
- [ACQ_CONSUMPTION_CREDENTIALS_FILE](../backend-python/app/plc_facts/consumption_config.py)

### Offline operation after approval

From the assembled directory use a [Compose](https://docs.docker.com/reference/compose-file/services/) version supporting pull_policy and create_host_path. Compare archive SHA-256 before `docker image load -i images.tar`, then compare each `docker image inspect IMAGE` OS/architecture, ID and tag against the manifest. Stop on missing or mismatched tags. The Python image must provide its health check and Nginx must support sh. Choose one mode.

**Container Web.** Only loopback Web is published by default. Use an approved edge proxy or change PW_WEB_IP and PW_WEB_PORT with access controls. External Web servers cannot use Compose DNS directly.

```sh
docker compose --env-file site.env -p pw-site-a -f compose.yml config --quiet
docker compose --env-file site.env -p pw-site-a -f compose.yml up -d --no-build --pull never
```

**Native Web.** Set PW_BACKEND_IP and PW_BACKEND_PORT in site.env, e.g. 127.0.0.1 and 18000 locally. For remote Web use only a specific private interface and restrict sources to the proxy using Docker-aware firewall or network policy. Check listeners for conflicts and test both allowed and excluded origins. Stop if unrestricted. Missing values fail interpolation. The merged model still includes frontend, so always select backend.

```sh
docker compose --env-file site.env -p pw-api-a -f compose.yml -f compose.backend-port.yml config backend
docker compose --env-file site.env -p pw-api-a -f compose.yml -f compose.backend-port.yml up -d --no-build --pull never backend
```

- [Native Nginx](frontend/nginx/nginx-native.conf) goes inside http with mime.types. Replace 192.0.2.10:18000, listen, name and root. Linux can include /etc/nginx/conf.d/pw.conf and manage via systemd. On [Windows](https://nginx.org/en/docs/windows.html) include conf/pw.conf from nginx.conf with forward slashes such as C:/pw/wwwroot. Run from the installation prefix. This beta console application requires an approved supervisor for unattended boot and crash recovery. Test with `nginx -t` before `nginx -s reload`.
- Install IIS Static Content, Default Document, [URL Rewrite and ARR](https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing). Enable proxy in server ARR settings after assessing other sites. Point the site at wwwroot, grant pool identity read access and place [web.config](frontend/iis/web.config) there. Replace both upstream addresses. Check delegated sections on 500.19. Keep site and pool auto-start enabled. Verify [cache policy](https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/clientcache) for index revalidation and year-long hashed assets.

Terminate HTTPS at Web or an approved gateway. Site operators own DNS, port bindings, chain trust, key ACLs and renewal. HTTP examples require a restricted link. Encrypt before crossing untrusted networks. Strip untrusted forwarding headers and verify the original scheme and host at each hop. Nginx sends its own scheme, so upstream TLS offload may require a reviewed proxy adjustment before use.

### Manifest and updates

Fill one record per release. Keep verified previous packages, images, site settings and private configuration backups. Exclude keys and credentials.

```text
site / date (+08:00) / target OS / CPU =
frontend version / source ref / archive SHA-256 / public inputs summary =
Python image: name / version / platform / digest / image ID / archive SHA-256 =
Nginx image: name / version / platform / digest / image ID / archive SHA-256 =
native Web / modules / versions =
each config template: path / version / SHA-256 =
API contract version / OpenAPI SHA-256 =
Alembic revision / verified schema constraints / compatible combinations =
```

Alembic revision supports traceability and explicit maintenance only. Check actual schema and constraints without a global revision gate on startup or requests.

- **Frontend** — Check API, modules and roles. Keep the bound directory and web.config. Copy assets first, replace index.html last, retain previous hashes for open tabs. Test version, deep links and login. Restore the complete previous bundle on failure. No normal restart. Recreate frontend under the same project if replacing the bound directory.
- **Backend** — Check API against current frontend, settings and schema. Recreate backend with the new tag in the approved window. Check health, authentication and reads/writes. Reload Nginx if the backend IP changed. Restore old image only if schema and new writes remain compatible.
- **Settings** — Review differences and ACLs. Restart backend after in-place env edits. Recreate affected services after atomic bind replacement or mapping changes. Validate Web settings before reload. Restore old files and bindings on failure. Rebuild for VITE changes.
- **Database or combined** — Confirm target identity, recoverable backup, migration and transition compatibility, write pause and increment capture. Apply separately approved compatible schema first, validate backend and permissions, then switch frontend. Incompatible combinations need a coordinated maintenance window. Preserve and reconcile new writes before rollback. Approve structural rollback, recovery or compensation separately. Never overwrite new data with an old backup.

### Operations and evidence

[Python](../backend-python/common/log.py) writes production JSONL to stdout and files. LOG_MAX_BYTES=10485760 and LOG_BACKUP_COUNT=5 allow about 60 MiB per sink including the active file. Budget normal and error sinks per process plus both containers' json-file streams (10m × 5 each, including Nginx). Check service write access and restrict operator reads.

Rotate native access/error logs daily or by size under /var/log/nginx or Windows prefix/logs using logrotate or a scheduled task, then [reopen](https://nginx.org/en/docs/control.html) with `nginx -s reopen`. For IIS check the configured site directory (typically %SystemDrive%\inetpub\logs\LogFiles\W3SVC{ID}), set daily rollover and schedule expired archive cleanup. Budget peak daily bytes × retention days plus rotation headroom. Alert before free space falls below one peak day. Review request logging before use, exclude sensitive queries, tokens and bodies, and redact evidence.

Correlate request time and site with Web status and proxy logs. Check missing index, host file types, daemon-visible paths and service ACLs. For 502 check upstream DNS, listener, firewall, container health, application logs and external database reachability with the app identity. Check log directory ownership and disk space for missing logs.

Record versions, environment, time, redacted results, failures and open conditions at each level. Static review covers Compose rendering, XML, routes, caches, paths and links only. Each following level requires separate approval. Common probes include home, SPA refresh, login, missing /assets/ file returning 404, API error passthrough and /api/v1/health reaching /health ahead of the general /api/v1/ proxy.

1. Dedicated Docker project, network, ports, test database and accounts. Test both modes offline without build/pull, platform, missing files, source restrictions, common probes, live static update and rollback, rotation and unattended reboot including engine startup.
2. Linux native Nginx. Record config test, identity, reads, upstream, common probes, logs and recovery.
3. Physical Windows Server. Test Nginx and IIS independently with exact OS and components, ACLs, certificates, remote proxy, common probes and unattended recovery.
4. Recheck [BE-015 r2](../plans/ARCH-BE-015-pw-api-standardization/tasks.md) formal integration, handoff, QA and Owner decision before freezing matching bundles, images, templates and API. Exclude isolated candidates. Test admin, supervisor and operator pages/actions, /api/v1/auth/me capabilities, direct denials, anonymous and machine boundaries, supported old/new paths and authorization modes, MAINT-002 through 006 including 006 retirements. Verify actual host, TLS, database compatibility, configuration, images, rollback and administrator retest before explicit Owner acceptance.

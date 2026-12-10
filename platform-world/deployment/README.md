
# Initialization and Local Verification

Chinese version: [中文](README.zh-CN.md)

PW deploys the FastAPI backend from `backend-python` and the Vue 3/Vite frontend from `frontend-javascript`. Choose the Compose entry for your work.

| Entry | Runtime environment files | Services |
| --- | --- | --- |
| `python-javascript/docker-compose.dev.yml` | `../backend-python/.env.docker.dev`, `../frontend-javascript/.env.docker.dev` | Python backend and JavaScript frontend with hot reload, plus MySQL. |
| `docker-compose.database-only.yml` | `../backend-python/.env` | MySQL only, with the independent volume `aiis-ics-arch-database-only_mysql_data`. |
| `python-javascript/docker-compose.prod.yml` | `../backend-python/.env.docker.prod` | Python backend and Nginx. Nginx serves the prebuilt JavaScript frontend `dist`, and the backend connects to a separate MySQL instance. |

Docker builds, lifecycle operations and database writes require separately approved runtime scope.

## Deployment combinations

| Combination | Support status | Compose entry |
| --- | --- | --- |
| `python-javascript` | Current | [dev](python-javascript/docker-compose.dev.yml), [prod](python-javascript/docker-compose.prod.yml) |
| `python-typescript` | Planned | — |
| `csharp-javascript` | Planned | — |
| `csharp-typescript` | Planned | — |

Create directories for the planned combinations when their configurations are available.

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

The general application/database startup below does not enable new anonymous integrations. [PLC facts v1](../../contracts/published/http-api/plc-facts-v1/README.md) and [business integration v1](../../contracts/published/http-api/business-integration-v1/README.md) passed bounded isolated MySQL verification, while Owner acceptance and actual target adoption remain pending. Keep their default-off/empty-scope/unadopted state unless a separate operation is approved. A normal schema upgrade alone is not facts-source or business-time adoption and does not migrate real historical timestamps.

Use the owning [facts maintenance](../backend-python/scripts/plc_facts_maintenance/README.md) and [business-time adoption](../backend-python/scripts/business_time_adoption/README.md) guides and exact task-approved target evidence for any future operation. DAA upload and SMA delivery are not connected by this startup guide. This section adds navigation and boundaries only; it authorizes no additional command or database action.

## Manual test order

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

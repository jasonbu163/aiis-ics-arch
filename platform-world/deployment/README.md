# Initialization and Local Verification

[Storage, compatibility and recovery](storage.md)

[Fresh installation without a proxy on Mac, Windows 11 and Linux](install.md)

[Production page and API grants, key list and rollback](permissions.md)

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](sources.md)

Production with external MySQL, select one pair with CRUD by default · [Win11](windows/external.md) · [Linux](linux-prod.md)

**[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](linux-dev.md)**

[Windows 11 installation · Python + TS and C# + JS on one database](windows/shared.md) · Install once and run one pair at a time. Both default to single-schema CRUD.

[JS and C# on Windows x64](windows-csharp.md) covers self-contained ZIP builds, integrity checks, external configuration and rollback. Native Windows validation needs separate approval.

[Windows single-host operations · Python or C# with TS / JS](windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

**[Windows installation and daily operations · Python + TS / JS](windows.md)**

Chinese version: [中文](README.zh-CN.md)

[Python + TS](#python-and-typescript) · [TS standalone delivery](standalone/python-typescript/README.md) · [Site requirements](#standalone-delivery)

Python-TS and C#-JS share one internal Docker Dev database. Source and production use independent databases. Python-JS remains a separate legacy option.

| Entry | Runtime environment files | Services |
| --- | --- | --- |
| `dev.mjs` + `docker-compose.dev.yml` | `.env.dev` / `.env.docker.dev` | [Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](linux-dev.md) |
| `python-typescript/docker-compose.prod.yml` | [`PW_ENV_FILE`](python-typescript/.env.prod.example) | Python and Nginx with prebuilt TS dist. First migration requires the exclusive database-only network and privilege procedure below. |
| `python-javascript/docker-compose.dev.yml` | `../backend-python/.env.docker.dev`, `../frontend-javascript/.env.docker.dev` | Python backend and JavaScript frontend with hot reload, plus MySQL. |
| `database-only.mjs` | `runtime/platform-world/database-only/db.env` | New database, loopback port 3307 by default. |
| `docker-compose.database-only.yml` | `../backend-python/.env` | MySQL only, with the independent volume `aiis-ics-arch-database-only_mysql_data`. |
| `docker-compose.database-only.yml` + [private](docker-compose.database-only.private.yml) | `db.env` | Private network for fresh installations, no published database port. The [legacy port mapping](docker-compose.database-only.prod.yml) is unsuitable for first initialization. |
| `python-javascript/docker-compose.prod.yml` | [`PW_ENV_FILE`](python-javascript/.env.prod.example) | Python and Nginx with prebuilt JS dist. Same first initialization as TS. |

Docker builds, lifecycle operations and database writes require separately approved runtime scope.

## Deployment combinations

The operations entry has separate evidence. Python + TS and Python + JS were rehearsed separately on Mac. Both C# combinations await PowerShell, the application and Python maintenance images and matching manifests for runtime checks. Native Windows and site validation remain open. Standalone delivery uses external MySQL with approved Python Alembic migrations only.

| Combination | Support status | Compose entry |
| --- | --- | --- |
| `python-javascript` | Current | [dev](python-javascript/docker-compose.dev.yml), [prod](python-javascript/docker-compose.prod.yml) |
| `python-typescript` | [Local Docker checks](#python-and-typescript) | [dev](python-typescript/docker-compose.dev.yml), [prod](python-typescript/docker-compose.prod.yml), [standalone](standalone/python-typescript/compose.yml) |
| `csharp-javascript` | Accepted isolated Linux ARM64 rehearsal. Windows x64 native ZIP cross-built and checked only | [dev](csharp-javascript/docker-compose.dev.yml), [prod](csharp-javascript/docker-compose.prod.yml), [native ZIP](windows-csharp.md) |
| `csharp-typescript` | Frontend build and static orchestration checked. Combined runtime pending | [Operations](windows/README.md) |

## Python and TypeScript

Use host source for daily development. Choose one workflow below before running commands. Clients using the same Python service share business data. Browser sessions remain separate per origin.

### Host source and shared development database

[First setup, daily startup and existing database upgrades](../docs/python-typescript-development.md). Browser `5191` → Python `8000` → development MySQL `3307`. Reuse a ready database.

### Docker development

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](linux-dev.md) · `node dev.mjs create python-ts` → `node dev.mjs switch csharp-js`

### Production and standalone delivery

| Available environment | Guide | Default entry |
| --- | --- | --- |
| Deployment host with source | [Windows installation and daily operations · Python + TS / JS](windows.md) | Web `127.0.0.1:18081` |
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
| Python-JS (legacy) | `backend` | `aiis-ics-arch-dev-backend-python` |
| Python-JS (legacy) | `frontend` | `aiis-ics-arch-dev-frontend-javascript` |
| prod | `backend` | `<id>app-backend-python` |
| prod | `frontend` | `<id>app-frontend-javascript` |

Compose commands use service keys. These five container names use the active Compose project as their prefix and each named service runs as a single instance.

For AW checks, see [Field Flow Studio](../../automation-world/field-flow-studio/README.md).

## Optional facts/business integrations

Standard startup leaves field integrations disabled. Follow the [v2 and v3 acquisition guide](../../docs/acquisition-data-guide.md) for current deployments. The v1 material covers historical versions. Verify target identity, registration, permissions and consumption state separately after schema preparation. Leave unused integrations disabled.

Use the owning [facts maintenance](../backend-python/scripts/plc_facts_maintenance/README.md) and [business-time adoption](../backend-python/scripts/business_time_adoption/README.md) guides and exact task-approved target evidence for any future operation. DAA upload and SMA delivery are not connected by this startup guide. This section adds navigation and boundaries only; it authorizes no additional command or database action.

## Manual test order

For Python + TS use the [host procedure](../docs/python-typescript-development.md) or [container guide](python-typescript/README.md). The following switch between Python + JS stacks assumes disposable, dedicated test projects. Keep shared databases and live services running. Choose separate test ports when they overlap.

For `uv run run.py` + `pnpm dev` with database-only, follow [host-source development](#host-source-development-with-database-only). Use the [existing MySQL restart procedure](#restart-an-existing-mysql-database) to reuse an initialized database.

Verify [single-host deployment](#single-host-deployment) and preserve its network and volumes. Use separate development projects and ports for [full dev](#source-development-stack). Never reuse production credentials.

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

For a new database follow [Storage, compatibility and recovery](storage.md). The following steps apply only to existing named volumes.

Use this path when MySQL runs in `docker-compose.database-only.yml` while the backend and frontend run with `uv` and `pnpm` on the host. Start in `platform-world/deployment/`. Run lifecycle and database-write commands only against the approved development database; stop after any failure.

1. If absent, copy `../backend-python/.env.example` to `../backend-python/.env` and `../frontend-javascript/.env.example` to `../frontend-javascript/.env`; preserve existing files. Configure the database name, non-root MySQL user/password, root password and JWT secret in `../backend-python/.env`. Use `MYSQL_HOST=127.0.0.1` and `MYSQL_PORT=3307` (or the actual published port). Stop a conflicting full dev stack first; its database volume and users are separate.
2. Follow [Restart an existing MySQL database](#restart-an-existing-mysql-database) to verify project, container, original volume and mount first. Stop on missing or mismatched state. Reuse a healthy server or use start for a stopped container. Never use create or up to replace missing data.
3. Run `uv sync --frozen` from `../backend-python`. Daily restarts require no migration. Use the [controlled maintenance entry](storage.md#compatibility-and-failure-handling) only for an authorized empty schema after checking UUID, schema and version. Direct Alembic bypasses this check. Separately approved upgrades containing da6c32f8a701 require a DBA check for MySQL 8.x at least 8.0.29 before any DDL. Stop otherwise.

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

Use the original Docker context from `platform-world/deployment/`. On failure, missing or empty storage or identity mismatch, stop and preserve state. Check the original registration and backups.

1. Confirm MySQL belongs to project `aiis-ics-arch-database-only` and mounts `aiis-ics-arch-database-only_mysql_data` at `/var/lib/mysql`. Use the container ID from the first command in place of `MYSQL_CONTAINER_ID` in the second command. If the first command prints no ID, stop and verify the Docker context and Compose project name.

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps -a -q mysql
   docker inspect --format '{{json .Mounts}}' MYSQL_CONTAINER_ID
   ```

2. Confirm the original volume exists. Have the DBA verify its UUID and integrity. After excluding other writers, start only the original stopped container. Schedule renaming, rebuilding or changing mounts separately with a write pause, backup and recovery plan.

   ```text
   docker volume inspect --format '{{.Name}}' aiis-ics-arch-database-only_mysql_data
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml start mysql
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps mysql
   ```

3. Confirm healthy status, UUID, mount and a known business record before reopening access.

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

Choose TS or JS in the [Windows guide](windows.md). Prepare configuration, build, verify the MySQL UUID, initialize, start and sign in. Both production files use the [private application network](docker-compose.app-private.yml). The old JS fixed `.env.docker.prod` mount, public port 8000 and direct Alembic command have been retired from this procedure. Do not apply the new files directly to an existing installation.

For a DBA-led manual installation see the [detailed TS procedure](python-typescript/README.md#production). Choose one path only.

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

Generic performance needs no legacy file. Add the private paths below only for enabled integrations.

**Python + TS source deployment.** Follow the [read-only Linux volume procedure](../docs/python-typescript-operations.md). Verify older images separately before enabling these loaders.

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

- [JS + C# · Same-origin deployment and recovery](csharp-javascript/README.md)

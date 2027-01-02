# Host source and independent MySQL

[中文](database-only.zh-CN.md) · [Deployment](../README.md) · [Configuration](configuration.md) · [Troubleshooting](troubleshooting.md)

Start in `platform-world/deployment/` with a Mac/Linux shell or PowerShell 7 on Win11. Choose **one** database for each application. Never switch automatically, write twice or reuse a session across backends.

| What you have | Next step |
| --- | --- |
| Authorized external database | Check host, port, database, UUID, permissions and schema with the DBA. Set the actual target in [source settings](configuration.md). Skip local MySQL commands. |
| Registered local database | Run `node database-only.mjs status`. Verify [storage and identity](storage.md) before `node database-only.mjs up` if stopped. Confirm health and a known record before resuming. |
| Empty site needing a local database | Check [tools](install.md), exclusive storage and port. With approval run `node database-only.mjs create 3307` once. Default bind, optional `--storage volume` at creation only. Expect a loopback MySQL with an empty schema and local root. Have a DBA prepare restricted accounts and arrange authorized initialization separately. |
| Unmanaged legacy volume | Use [the original container](#restart-an-existing-mysql-database) only. |

For Python + TS use the [host guide](../../docs/python-typescript-development.md). For C# + JS use the [dedicated source entry](../../backend-csharp/README.md). For Python + JS use the steps below with your chosen target. Stop source processes with Ctrl+C. After all clients stop and writes are accounted for, `node database-only.mjs stop` retains the managed data and registration. Rebuild or recovery requires a separate plan.

## Command working directory

Run examples from `platform-world/deployment/`. Compose resolves internal paths relative to the Compose file. Use the actual project and service names for your site.

For AW checks, see [Field Flow Studio](../../../automation-world/field-flow-studio/README.md).

## Manual test order

For Python + TS use the [host procedure](../../docs/python-typescript-development.md) or [container guide](../python-typescript/README.md).

For `uv run run.py` + `pnpm dev` with database-only, follow [host-source development](#host-source-development-with-database-only). For registered bind mounts or named volumes, run `node database-only.mjs status` and use `node database-only.mjs up` only if stopped. Only legacy unmanaged named volumes use the [original restart procedure](#restart-an-existing-mysql-database).

[Verify production separately using dedicated credentials](prod.md)

## Host-source development with database-only

For Python + JS, start from the deployment directory. Use only the approved database. Stop on failure.

1. If absent, copy `../backend-python/.env.example` to `../backend-python/.env` and `../frontend-javascript/.env.example` to `../frontend-javascript/.env`; preserve existing files. Configure the database name, non-root MySQL user/password and JWT secret in `../backend-python/.env`. Only for local MySQL use `MYSQL_HOST=127.0.0.1` and `MYSQL_PORT=3307` (or the actual published port).
2. Skip this step for external MySQL. For a registered database run `node database-only.mjs status`. Reuse a healthy instance. If stopped, verify the registration and run `node database-only.mjs up`. For an older unmanaged named volume, follow [the original restart procedure](#restart-an-existing-mysql-database). Stop if the identity or mount differs.
3. Run `uv sync --frozen` from `../backend-python`. Daily restarts require no migration. `database-only.mjs` manages the MySQL instance. For an approved empty-schema initialization or upgrade from source, see the [maintenance commands](../README.md#mysql-maintenance) and verify the target, grants and supported versions in the [source maintenance guide](../../docs/python-typescript-operations.md#source-mysql-maintenance). Direct Alembic calls bypass these checks. If an upgrade includes da6c32f8a701, the DBA must confirm MySQL 8.x at least 8.0.29 before any DDL. See [compatibility and failure handling](storage.md#compatibility-and-failure-handling).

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
   uv run run.py
   ```

   In another terminal in `platform-world/deployment/`, configure `../frontend-javascript/.env` with `VITE_API_BASE_URL=/api/v1`, `VITE_PROXY_TARGET=http://127.0.0.1:8000` (match the backend port), `VITE_FRONTEND_MOCK_ENABLED=false` and `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`, then run:

   ```bash
   pnpm --dir ../frontend-javascript install --frozen-lockfile
   pnpm --dir ../frontend-javascript dev
   ```

   Open the URL printed by Vite and log in with an initialized application account. If the API was already running against the same database, account creation normally requires no API restart. Restart the backend after changing its connection settings.

For login HTTP 401, first check the bootstrap result and whether the API and maintenance command use the same database and environment overrides; then check the entered credentials. A 401 alone does not prove the user is missing. If maintenance reports missing tables, verify the migration target and successful completion; if it reports a connection failure, check MySQL health and the published host port. Frontend role/page settings do not create backend accounts.

### Restart an existing MySQL database

**Only for legacy unmanaged named volumes.** For registered bind mounts and named volumes, use `node database-only.mjs status` and, if stopped, `node database-only.mjs up`. Skip the steps below.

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

For a planned stop of this verified legacy container, stop writers first and use `docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml stop mysql`. Keep the container and volume.

## Optional facts/business integrations

Field routes may be reachable on startup. Follow the [v2 and v3 acquisition guide](../../../docs/acquisition-data-guide.md) for current deployments. The v1 material covers historical versions. Verify target identity, registration, permissions and consumption state separately after schema preparation. Block unused routes at the gateway and prevent bypass.

Use the owning [facts maintenance](../../backend-python/scripts/plc_facts_maintenance/README.md) and [business-time adoption](../../backend-python/scripts/business_time_adoption/README.md) guides and exact task-approved target evidence for any future operation. DAA upload and SMA delivery are not connected by this startup guide. This section adds navigation and boundaries only; it authorizes no additional command or database action.

## Prerequisites

The remaining checks apply only to isolated Python + JS source validation. They require no local database. Start a fresh shell in `platform-world/deployment/`.

- Python and `uv` compatible with `../backend-python/`.
- Node.js and `pnpm` compatible with `../frontend-javascript/`.
- No checked-in `.env`, customer input, generated output or real connection address.

## Sequence

Use isolated placeholder settings. `no_db` skips shared database setup. The full suite can create a database and users, grant privileges, drop tables and recreate them. Use only a separately approved isolated MySQL instance and verify that `TEST_MYSQL_DATABASE` differs from `MYSQL_DATABASE`.

```bash
cd ../backend-python
uv sync --frozen
uv run python -m compileall -q app core database projection scripts tests main.py run.py settings.py build.py
uv run pytest -q -m no_db

cd ../frontend-javascript
pnpm install
pnpm build

```

Use a project-owned non-production environment only when a separately approved runtime task requires it. Database migration execution, Docker lifecycle, PLC collection, packaging and Git/GitHub actions are outside this baseline.

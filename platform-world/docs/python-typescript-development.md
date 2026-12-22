# Python + TS on a development machine

[中文](python-typescript-development.zh-CN.md) · [Docker development](../deployment/python-typescript/README.md#docker-development) · [Operations](python-typescript-operations.md)

Use the repository root as the starting directory for each block. Use uv with the backend lockfile, Node 22.19.0 and pnpm 11.11.0. The TS browser client connects through Python. Only Python needs database credentials.

## Daily start with a ready database

1. Confirm which instance owns port 3307. If using the repository's MySQL service, check its status below. Reuse a healthy service. If the expected container is stopped, an authorized operator can run `docker compose -f platform-world/deployment/docker-compose.database-only.yml start mysql` and check again. If it is missing, confirm the project and volume before creating anything.

```sh
docker compose -f platform-world/deployment/docker-compose.database-only.yml ps -a mysql
```

2. In terminal A start the API. Skip this if the intended process already owns port 8000. Open `http://127.0.0.1:8000/health` and expect HTTP 200.

```sh
cd platform-world/backend-python
uv run run.py
```

3. In terminal B start Vite. A port conflict stops startup so the expected login origin stays fixed.

```sh
cd platform-world/frontend-typescript
pnpm dev --host 127.0.0.1 --strictPort
```

4. Visit [login](http://127.0.0.1:5191/login), sign in with an application account and open an authorized list with a known record. In the browser check that `/api/v1` requests go through 5191 and return the expected business result. Health only checks the process. Saving changes here writes to the shared development database.

Stop only processes you started, using Ctrl+C in B then A. Keep shared MySQL running. Use a different port pair for [parallel Docker development](../deployment/python-typescript/README.md#docker-development).

## First checkout

Preserve existing files. When reusing an existing database, obtain the matching private settings from its operator. Skip provisioning and migrations for a ready database.

```sh
test -f platform-world/backend-python/.env || cp platform-world/backend-python/.env.example platform-world/backend-python/.env
test -f platform-world/frontend-typescript/.env || cp platform-world/frontend-typescript/.env.example platform-world/frontend-typescript/.env
(cd platform-world/backend-python && uv sync --frozen)
pnpm --dir platform-world/frontend-typescript install --frozen-lockfile
```

- [Python example](../backend-python/.env.example) → `backend-python/.env`. Set `MYSQL_HOST=127.0.0.1`, `MYSQL_PORT=3307`, database, non-root user, passwords and a private `JWT_SECRET_KEY`. Replace placeholders. Leave bootstrap switches off.
- [TS example](../frontend-typescript/.env.example) → `frontend-typescript/.env`. Check `VITE_APP_PORT=5191`, `VITE_API_BASE_URL=/api/v1` and `VITE_PROXY_TARGET=http://127.0.0.1:8000`. Set `VITE_FRONTEND_MOCK_ENABLED=false` and `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`. Configure [page access](../frontend-typescript/README.md) per role. Do not put secrets in Vite.
- Shell values can override files. Restart the affected development process after changes. In an existing environment continue with daily startup.

## New empty database only

Confirm approval, a free port, project `aiis-ics-arch-database-only` and its dedicated volume. [The template](../deployment/docker-compose.database-only.yml) publishes port 3307 by default without limiting the bind address. Restrict access to development clients. For a custom port set `MYSQL_HOST_PORT` in the Compose shell and the same `MYSQL_PORT` in the backend file. Wait for a healthy database before the schema command.

```sh
cd platform-world/deployment
docker compose -f docker-compose.database-only.yml config --quiet
docker compose -f docker-compose.database-only.yml up -d --wait mysql
docker compose -f docker-compose.database-only.yml ps mysql
```

After confirming the target is empty, apply the approved schema. Stop on errors and keep the volume for diagnosis.

```sh
cd platform-world/backend-python
uv run python main.py --maintenance schema
```

### First web account

Only when needed, temporarily set `ADMIN_BOOTSTRAP_ENABLED=True`, `ADMIN_BOOTSTRAP_USERNAME` and a strong `ADMIN_BOOTSTRAP_PASSWORD` in the backend file. Keep `ADMIN_BOOTSTRAP_RESET_PASSWORD=False`.

```sh
cd platform-world/backend-python
uv run python main.py --maintenance bootstrap-users
```

Check for `created` or the expected `exists`. Disable bootstrap and clear the bootstrap password immediately, including after failure. Existing MySQL users and web accounts are separate. Resume daily startup.

## Existing database upgrade

Check the release and required changes, identify the instance and schema, and prepare a restorable backup. Use the approved migration plan and any module-specific maintenance window. Never initialize a replacement volume or edit `alembic_version` to resolve a 503. See [upgrade and recovery](python-typescript-operations.md).

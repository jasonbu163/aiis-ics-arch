# Docker development and production for Python + TS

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

The [production template](docker-compose.prod.yml) publishes Web port 80 and backend port 8000 by default without a loopback restriction. Limit bindings and firewall access for the site. For Web-only publishing see [standalone delivery](../standalone/python-typescript/README.md).

When hosting MySQL locally, use separate Compose projects for the application and MySQL. Browsers reach Nginx on port 80 by default. Nginx forwards `/api/v1` to `backend:8000`. The Python container connects through the published MySQL host port. The application project has no `mysql` service and container-local `127.0.0.1` points back to the container.

| Scenario | MySQL endpoint for Python | Database project and volume |
| --- | --- | --- |
| Host development / TS Docker development | `127.0.0.1:3307` / `host.docker.internal:3307` | Existing development project with `aiis-ics-arch-database-only_mysql_data` |
| Dedicated production host | `host.docker.internal:3307` | `aiis-ics-arch-database-only-prod` with `aiis-ics-arch-database-only-prod_mysql_data` |
| Production alongside development | `host.docker.internal:13307` | Same production project as above. Assign free application ports too. |
| Existing external MySQL | Actual DNS/IP and port | The operator supplies a database, account and grants. Skip local MySQL provisioning. |

### 1. Prepare production files

Install Docker Engine with a Compose plugin supporting `!reset` and `!override` (Linux containers on Docker Desktop). The build host needs the project versions of Node and pnpm. Run commands from `platform-world/deployment/`. The examples use Bash. PowerShell users can prepare the same paths and run the same Compose commands. Verify the Docker context, ports and intended database first. Resolve each failure before proceeding.

```sh
test -f ../backend-python/.env.docker.prod || cp ../backend-python/.env.docker.prod.example ../backend-python/.env.docker.prod
mkdir -p ../backend-python/logs/production
test -f ../frontend-typescript/.env || cp ../frontend-typescript/.env.example ../frontend-typescript/.env
test -f ../frontend-typescript/.env.production || cp ../frontend-typescript/.env.production.example ../frontend-typescript/.env.production
```

In the private `.env.docker.prod` based on the [production example](../../backend-python/.env.docker.prod.example), set `MYSQL_HOST` and `MYSQL_PORT`. Choose a production `MYSQL_DATABASE`, non-root `MYSQL_USER`, separate `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` and `JWT_SECRET_KEY`. Replace all applicable placeholders, restrict file access and keep `BACKEND_HOST=0.0.0.0`, `BACKEND_PORT=8000` and `LOG_DIR=logs`. Disable debugging, mocks and account bootstrap. Both Python production stacks mount this file. Check consumers before changing it. Keep credentials private, check for shell overrides of the same variables or `COMPOSE_PROJECT_NAME`, and avoid printing full Compose configuration with secrets.

**Choose the database before startup.** On a machine already using 3307 for development set `MYSQL_HOST=host.docker.internal` and `MYSQL_PORT=13307` in `../backend-python/.env.docker.prod` after checking that port is free. Keep the development files unchanged. With an external database skip step 2. For optional integrations check [private file constraints](../README.md#assemble-the-site-directory) first.

### 2. Start the independent production database

Use the base file together with the [production override](../docker-compose.database-only.prod.yml). The override removes the development `.env` and passes only the database name, user, two passwords and timezone from `--env-file` to MySQL. The image creates the database and user on first start with an empty volume. Changing the file does not update existing accounts or passwords. Keep development project names, volumes and credentials separate.

```sh
docker compose --env-file ../backend-python/.env.docker.prod -f docker-compose.database-only.yml -f docker-compose.database-only.prod.yml config --quiet
docker compose --env-file ../backend-python/.env.docker.prod -f docker-compose.database-only.yml -f docker-compose.database-only.prod.yml up -d --wait mysql
docker compose --env-file ../backend-python/.env.docker.prod -f docker-compose.database-only.yml -f docker-compose.database-only.prod.yml ps mysql
```

Confirm `healthy` and the published port. The production override maps `MYSQL_PORT` to container port 3306 and ignores the development `MYSQL_HOST_PORT`. It binds to host `127.0.0.1` by default. Python + TS sets `host.docker.internal:host-gateway`. On native Linux, if the gateway cannot reach host loopback, set `MYSQL_BIND_IP` in the database command shell to the reachable host bridge address. Restrict firewall sources, verify connectivity and keep MySQL off the public internet.

### 3. Build and check database connectivity

For parallel operation, set these variables in the application terminal. Skip this block on a dedicated host using the default ports.

```sh
export FRONTEND_HOST_PORT=127.0.0.1:18081
export BACKEND_HOST_PORT=127.0.0.1:18001
```

Review TS branding, grants and scheduling. Check the effective values of `VITE_API_BASE_URL=/api/v1`, `VITE_FRONTEND_MOCK_ENABLED=false` and `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`. Frontend build variables are public. Keep secrets out of them. Nginx mounts `dist` and its [configuration](../../frontend-typescript/nginx.conf) read-only.

```sh
pnpm --dir ../frontend-typescript install --frozen-lockfile
pnpm --dir ../frontend-typescript check:access --mode production
pnpm --dir ../frontend-typescript build
test -f ../frontend-typescript/dist/index.html
docker compose -f python-typescript/docker-compose.prod.yml config --quiet
docker compose -f python-typescript/docker-compose.prod.yml build backend
docker compose -f python-typescript/docker-compose.prod.yml run --rm --no-deps backend python -c "from database import sync_engine; c=sync_engine.connect(); print(c.exec_driver_sql('SELECT DATABASE(), @@hostname, @@server_uuid').one()); c.close()"
```

Check the database name, hostname and instance UUID against the intended server. Keep these identifiers out of shared logs. The application mounts the production file read-only at `/app/.env`. Keep the same port settings for subsequent commands. Compose reads these published ports from its environment. Editing only the backend mount has no effect on port publication.

### 4. Initialize, start and verify

Run maintenance only after verifying the target and obtaining approval. For a new empty schema, run the command below. Skip it for a ready database. Back up an older database and follow its approved Alembic migration plan. Routine startup does not create tables.

```sh
docker compose -f python-typescript/docker-compose.prod.yml run --rm --no-deps backend python main.py --maintenance schema
```

To create the initial web administrator, temporarily set `ADMIN_BOOTSTRAP_ENABLED=True`, `ADMIN_BOOTSTRAP_USERNAME` and a strong `ADMIN_BOOTSTRAP_PASSWORD` in the production file. Keep `ADMIN_BOOTSTRAP_RESET_PASSWORD=False`. After the following command reports `created` or the expected `exists`, disable the flag and clear the bootstrap password. Skip initialization for existing accounts.

```sh
docker compose -f python-typescript/docker-compose.prod.yml run --rm --no-deps backend python main.py --maintenance bootstrap-users
```

```sh
docker compose -f python-typescript/docker-compose.prod.yml up -d --wait backend frontend
docker compose -f python-typescript/docker-compose.prod.yml ps
```

Both services should be `healthy`. Check `http://127.0.0.1:8000/health` and `http://127.0.0.1/api/v1/health`, then sign in with a web account at `http://127.0.0.1/login` and read a known record. For the parallel example use API port 18001 and Web port 18081. Health checks do not query MySQL. Verify database connectivity separately. A missing asset should return 404 with `Cache-Control: no-store`.

### 5. Operations and recovery

- Use `docker compose -f python-typescript/docker-compose.prod.yml stop` and the application startup command above for routine stops and starts. Running `down` on the application project leaves MySQL running. After a host restart, restore MySQL using step 2 and wait for health first. For database maintenance use both original files and the same project name. Keep the volume and never run `down -v` against persistent data.
- Before upgrading, save the verified image, TS dist, Nginx and private settings. Rebuild changed components, run `docker compose -f python-typescript/docker-compose.prod.yml up -d --force-recreate --wait backend frontend` to refresh mounts and verify login. Before restoring the previous matching image and files, check schema compatibility.
- Before migration, use site-approved MySQL tools for a consistent backup. Record the database name and version. Store encrypted backups outside both the repository and the volume. Rehearse recovery with a separate project, empty volume and distinct port. Verify tables, accounts, records and application reads and writes before approved cutover. Never substitute an empty volume for the original.
- For connection failures verify the project, port, bind address and account in step 2, then repeat the query in step 3. For 502 responses or UI errors run `docker compose -f python-typescript/docker-compose.prod.yml logs --tail 50 backend frontend` and inspect mounts, `dist/index.html` and `backend:8000`.

See [operations and troubleshooting](../../docs/python-typescript-operations.md) for upgrade, rollback and acquisition checks.

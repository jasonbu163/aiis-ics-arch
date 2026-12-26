# Python + TS development with Docker on Linux

[中文](linux-dev.zh-CN.md) · [Deployment overview](README.md) · [Existing development database](python-typescript/README.md)

**Follow sections 1–5 once. Use section 6 for daily operations.** Start on a fresh dedicated development machine. Docker manages MySQL 8.4.6 and its persistent volume. The [initializer](init-db.mjs) creates tables and the administrator. Verify the target and enter the LAN IPv4 address and database UUID. No manual DDL or grants are needed. Static checks only, Linux runtime verification is pending.

## 1. Check the host and clone

Use Linux Bash, Git, Node 22.19, curl, iproute2, local Docker Engine and Compose with `!reset`, `!override` and `--wait` (2.24.4+). Python, uv, pnpm and MySQL run in containers. Use the same user and a clean Bash session without overrides such as DOCKER_HOST, COMPOSE_*, PW_*, MYSQL_*, DEV_*, FRONTEND_*, VITE_* and LAN_IP. **Run one block at a time. Stop on any error.**

```bash
git --version
node --version
docker context show
docker context inspect --format '{{.Endpoints.docker.Host}}'
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
ip -br -4 addr
ss -ltn '( sport = :8000 or sport = :5191 )'
docker ps --format '{{.Names}} {{.Ports}}'
```

Confirm a local Unix socket, Linux containers and free ports 8000 and 5191. Note the IPv4 address of the trusted interface. Use an isolated development LAN only. HTTP exposes passwords and tokens in transit and Vite serves source code. Restrict TCP 5191 to approved clients in an upstream ACL or Docker forwarding chain first. A host INPUT rule or bind address alone is insufficient. If unavailable, use 127.0.0.1 for local access only. No public access, port forwarding or production data.

```bash
cd "$HOME"
git clone https://github.com/jasonbu163/aiis-ics-arch.git pw-dev
cd "$HOME/pw-dev/platform-world/deployment"
git rev-parse HEAD
git status --short
```

Match HEAD to the approved commit and check for a clean tree. Stay in `platform-world/deployment`. Stop if target directories, private settings or unidentified resources already exist. Preserve them.

## 2. Generate settings once

Enter one host IPv4 address such as `192.168.10.20`. Avoid CIDR, port numbers and 0.0.0.0. Use a plain absolute private path without quotes, dollar signs or spaces.

```bash
umask 077
site="$HOME/pw-dev-site"
node init-db.mjs prepare ts "$site"
cp -n ../frontend-typescript/.env.docker.dev.example ../frontend-typescript/.env.docker.dev
read -rp 'Trusted LAN IPv4: ' lan
grep -E '^(PW_DB_NETWORK|PW_ENV_FILE)=' "$site/compose.env" > "$site/dev.env"
id=$(sed -n 's/^MYSQL_DATABASE=//p' "$site/db.env")
printf 'COMPOSE_PROJECT_NAME=%sdev\nLAN_IP=%s\n' "$id" "$lan" >> "$site/dev.env"
cat > "$site/dev.yml" <<'YAML'
services:
  backend:
    environment:
      MYSQL_HOST: mysql
      MYSQL_PORT: "3306"
    volumes:
      - type: bind
        source: ${PW_ENV_FILE:?Missing app.env}
        target: /app/.env
        read_only: true
        bind:
          create_host_path: false
  frontend:
    ports: !override
      - "${LAN_IP:?Missing LAN_IP}:5191:5191"
YAML
docker ps -a --filter "name=$id"
docker volume ls --filter "name=$id"
docker network ls --filter "name=$id"
docker image ls "$id-backend:initial"
```

Expect no matches in the last four listings. Protect `$site` outside the repository. Never commit or share settings. Obtain permission for the new instance, migrations, temporary grants and admin creation.

| File | Purpose |
| --- | --- |
| `db.env` | Dedicated project, random database name and root password. The [database template](docker-compose.database-only.yml) with the [private override](docker-compose.database-only.private.yml) removes the 3307 publication. |
| `compose.env`, `app.env` | Use the former only for maintenance image preparation. Mount the latter read-only for Python with its random JWT secret and pwapp password. Leave bootstrap disabled. |
| `dev.env`, `dev.yml` | Combine the [dev template](python-typescript/docker-compose.dev.yml), [private network attachment](docker-compose.app-private.yml) and local override. Python uses mysql:3306 in place of the host address. Vite replaces its loopback mapping. |
| `../frontend-typescript/.env.docker.dev` | Public values only. Keep `/api/v1` and `http://backend:8000`. Leave mocks and demo accounts off. |

## 3. Define commands and verify the empty database

**Run this first block in every new Bash session** to restore database and application commands.

```bash
cd "$HOME/pw-dev/platform-world/deployment"
site="$HOME/pw-dev-site"
db=(docker compose --env-file "$site/db.env")
dev=(docker compose --env-file "$site/dev.env" -f python-typescript/docker-compose.dev.yml -f docker-compose.app-private.yml -f "$site/dev.yml")
id=$(sed -n 's/^MYSQL_DATABASE=//p' "$site/db.env")
lan=$(sed -n 's/^LAN_IP=//p' "$site/dev.env")
```

Binlogging defaults to on. The next block's first line relaxes trigger creation restrictions on this new instance across restarts. **Obtain separate DBA approval before proceeding.** Protect the private backup in the same directory. Build only the maintenance backend image and leave the production stack stopped.

```bash
sed -i.bak 's/^PW_TRUST_CREATORS=OFF$/PW_TRUST_CREATORS=ON/' "$site/db.env"
"${db[@]}" config --quiet
"${dev[@]}" config --quiet
docker compose --env-file "$site/compose.env" build backend
"${db[@]}" up -d --wait mysql
"${db[@]}" ps
docker network inspect "${id}db_default" --format '{{.Internal}} {{range .Containers}}{{.Name}}{{end}}'
"${db[@]}" exec -T mysql sh -ec 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot -NB' <<'SQL'
SELECT @@server_uuid, @@version, TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()),
       @@log_bin, @@log_bin_trust_function_creators;
SHOW DATABASES;
SQL
```

Expect healthy MySQL with no published host port and true with only this MySQL on the network. Record the first column UUID. Verify 8.4.6, Shanghai offset 28800, last two columns 1 and 1 (or binlogging off), four system databases and only the new database. Keep the empty instance exclusive with writes paused and no other clients.

## 4. Initialize once

Enter the verified UUID.

```bash
read -rp 'Verified MySQL UUID: ' uuid
node init-db.mjs init ts "$site" "$uuid"
```

Require both `Temporary grants revoked` and `Admin created`. The helper verifies the new empty database on the expected volume and passes `PW_EXPECTED_*` (host, port, database, UUID and account), `PW_WRITES_PAUSED=1` and `PW_OPERATION_ID`. A disposable container runs `--maintenance schema` and verifies 40 Alembic migrations through `e4122104c101`. Historical migrations temporarily need target DDL/DML and target-schema SELECT, SHOW VIEW, TRIGGER and EVENT. After revocation, locked migrator retains only the four table grants needed as definer of three triggers. pwapp receives target CRUD only. Only the one-time `--maintenance bootstrap-users` enables admin creation.

**On failure or power loss**, isolate the instance. Do not start the app, rerun blindly, stamp or delete volumes. Preserve `identity.txt`, `migration.jsonl` if available, data and `<database>-evidence` volumes. The DBA uses `"${db[@]}" exec mysql mysql -uroot -p` with the db.env password at the prompt, verifies the UUID and identity file subnet, stops remaining migration processes, locks the matching migrator, disconnects sessions, revokes temporary grants and rechecks grants, locks and sessions. Preserve the trigger definer. DDL may have committed partially. Recover with a separately approved fresh project and volume.

## 5. Start hot reload and sign in over the LAN

```bash
"${dev[@]}" up -d --build --wait
"${dev[@]}" ps
curl -fsS http://127.0.0.1:8000/health
curl -fsS -o /dev/null "http://$lan:5191/login"
printf 'http://%s:5191/login\n' "$lan"
```

Expect two healthy services, 5191 only on the chosen IPv4 address, 8000 only on 127.0.0.1 and both probes successful. Open the printed URL on another allowed computer, for example `http://192.168.10.20:5191/login`, and verify access is blocked from unauthorized sources. Sign in as `admin` with the password from `$site/initial-admin.txt`, change it immediately and securely remove the file. Verify admin in user management and successful same-origin `/api/v1` requests in browser Network to confirm database reads. Health checks only test processes. Optional task, observation and PLC integrations default to off.

## 6. Daily operations and troubleshooting

In a new terminal run the first block of section 3 first. Pause writes, stop the app before the dedicated database and keep volumes.

```bash
"${dev[@]}" stop frontend backend
"${db[@]}" stop mysql
```

Verify original containers, network and data volume before restarting. Investigate missing resources without reinitializing.

```bash
"${db[@]}" ps -a
"${dev[@]}" ps -a
```

Once confirmed, start the database before the app.

```bash
"${db[@]}" up -d --no-recreate --wait mysql
"${dev[@]}" up -d --no-build --wait
"${dev[@]}" logs --tail 50 backend frontend
```

- If unreachable, check the interface address, port mappings and allowed sources. To disable LAN access run `"${dev[@]}" stop frontend`, set LAN_IP in dev.env to 127.0.0.1, rerun section 3's first block and the start block above, then verify the old URL is unreachable.
- If login fails, check the Vite proxy, backend logs, private mysql network and pwapp settings. Use `"${db[@]}" logs --tail 50 mysql` for database logs. Redact before sharing. Keep 3306 and 8000 off the LAN.
- Source changes normally reload automatically. For dependencies or image changes, review lockfiles and existing dependency volumes before rebuilding with section 5. Follow [upgrade and recovery](../docs/python-typescript-operations.md) for schema changes. Never update with `down -v`.

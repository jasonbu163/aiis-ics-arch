# Same-origin JS and C# site

[Storage, compatibility and recovery](../docs/storage.md)

> **Use Docker Dev only on a trusted LAN.** Vite source and the API are published on all IPv4 interfaces (`0.0.0.0`) by default. Restrict firewall sources and prevent public access. For local use only, set `DEV_BIND_IP=127.0.0.1` in `platform-world/backend-csharp/.env.dev` before startup or upgrade.

[Docker Dev](../docs/dev.md) shares one internal database with Python + TS. From `platform-world/deployment` use `node dev.mjs create csharp-js` once on a new site, `node dev.mjs up csharp-js` on an initialized site or `node dev.mjs switch csharp-js` to switch. Check `node dev.mjs status` and sign in at `http://127.0.0.1:5190/login`.

## Manual production deployment

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](../docs/sources.md)

Production with external MySQL, select one pair with CRUD by default · [Win11](../windows/external.md) · [Linux](../docs/linux-prod.md)

Run from the repository root using a POSIX shell, Docker Engine for Linux, Compose v2, Node 22, pnpm 11.11.0, curl and an approved existing MySQL private network. Loopback only. External access, TLS termination for the site and field cutover need separate approval.

[Deployment](../README.md) · [C#](../../backend-csharp/README.md) · [Authorized empty database procedure](../python-typescript/README.md)

## 1. Build the client in isolation

Use a new version for every build. Copy only reviewed source and public assets. Customize only the public values below. Select page keys from JS manifests with operator access a subset of supervisor access. Match scheduling adoption on both sides. Page settings cannot grant API rights.

```sh
set -eu
VERSION=r3-local1
D=platform-world/deployment/csharp-javascript
OUT="$PWD/.local/ARCH-BE-021/$VERSION"
mkdir -p "$OUT"
mkdir "$OUT/client"
(cd platform-world/frontend-javascript && cp -R index.html vite.config.js package.json pnpm-lock.yaml pnpm-workspace.yaml public scripts src "$OUT/client/")
(
cd "$OUT/client"
env -i PATH="$PATH" HOME="$HOME" sh -eu <<'BUILD'
export VITE_API_BASE_URL=/api/v1 VITE_REQUEST_TIMEOUT=10000 VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false VITE_SCHEDULING_ADOPTED=false
export VITE_SUPERVISOR_PAGE_ACCESS_JSON='[]' VITE_OPERATOR_PAGE_ACCESS_JSON='[]'
export VITE_SYSTEM_NAME_ZH_CN=AIIS VITE_SYSTEM_NAME_EN_US=AIIS VITE_SYSTEM_SUBTITLE_ZH_CN='' VITE_SYSTEM_SUBTITLE_EN_US=''
export VITE_BRAND_LOGO_FILE=demo-organization-logo.svg VITE_BRAND_LOGO_ALIGN=center VITE_BRAND_GLOW_LEFT=light VITE_BRAND_GLOW_CENTER=accent VITE_BRAND_GLOW_RIGHT=accent
pnpm install --frozen-lockfile
pnpm check:modules
pnpm check:access --mode production
pnpm build
BUILD
)
export PW_DIST_DIR="$OUT/client/dist"
```

## 2. Site administrator setup

Prepare absolute directories and the registered network on a controlled host. Replace the sample paths, network, projects and versioned image references. Stage and verify the indicated images. Use the reviewed image for production. Keep other stacks’ environment files and DBA credentials out of this stack.

```sh
unset COMPOSE_ENV_FILES COMPOSE_FILE COMPOSE_PROFILES
export COMPOSE_DISABLE_ENV_FILE=1
export PW_RUNTIME_DIR=/srv/pw/private PW_LOG_DIR=/srv/pw/logs PW_DB_NETWORK=pw-db
export PW_BACKEND_IMAGE="pw-api:$VERSION"
PROD_PROJECT=pw-csharp-prod
prod() { docker compose -p "$PROD_PROJECT" -f "$D/docker-compose.prod.yml" "$@"; }
prod config --quiet
docker pull nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10
docker build --build-arg PW_SOURCE="${PW_SOURCE:-cn}" -t "$PW_BACKEND_IMAGE" platform-world/backend-csharp
docker image inspect --format '{{.Id}} {{.Config.User}}' "$PW_BACKEND_IMAGE"
```

Create runtime.json outside the package from the [example](runtime.example.json) using a restricted editor. Keep secrets out of commands, UI, environment variables and logs. Both directories belong to the container app user (check id -u in the image), mode 0700. Mount the private directory read-only and allow writes to logs. No symlinks. Set private files to 0400 under the same owner and verify UID mapping on the host.

- Have the DBA independently verify instance, port, schema and CURRENT_USER(). Supply only certificate-matching Server, Port, Database, User ID and Password in ConnectionString. Register Database, ServerUuid and source-restricted Account separately. Place only the trusted database CA in ca.pem alongside the file. The image uses VerifyFull, SSL_CERT_FILE=/run/pw/ca.pem and SSL_CERT_DIR=/etc/aiis-empty-certs (an empty root-owned directory). Do not override these trust sources. Check Shanghai time and migrated schema. ReadOnly needs only SELECT. Explicit Daily requires SELECT, INSERT, UPDATE, DELETE on the target schema only. Exclude root, global privileges, DDL, delegation and other schemas. Preserve existing users. A missing administrator requires separately authorized Python bootstrap-users with reset disabled.
- Generate two independent Base64 values of at least 32 random bytes each in a secret manager for SigningKeyBase64 and BindingKeyBase64. Keep Asia/Shanghai. Configure Modules and adoption flags as approved. Auth uses actions with two JSON array strings granting nothing by default. Writes and logout require Daily. The server limits everyday routes and blocks machine writes, control and schema operations.
- Profiles can stay empty. Site-specific observation configuration then remains unavailable without simulated values. When authorized, place the reviewed observation.json alongside the config and set `"Profiles":{"Observation":"observation.json"}`.

In the macOS Docker Desktop check, host directories could appear as Linux UID 0. Keep permission checks intact. On native Linux use the app-owned protected directories above. Only for an approved local Desktop test with new dedicated volumes, use the following setup. Check name availability first. Provision files over stdin through a controlled local helper in the private volume with the ownership and modes above. Only the Docker daemon interprets these absolute paths. Never open VM paths from the host. Stop on unsupported mounts or mismatched ownership.

```sh
private="$PROJECT-private"
logs="$PROJECT-logs"
for name in "$private" "$logs"; do
  if docker volume inspect "$name" >/dev/null 2>&1; then exit 1; fi
  docker volume create --label "owner=$PROJECT" "$name"
  test "$(docker volume inspect -f '{{.Labels.owner}}' "$name")" = "$PROJECT"
done
docker run --pull=never --rm --network none --user 0 -v "$private:/run/pw" -v "$logs:/app/logs" --entrypoint sh "$PW_BACKEND_IMAGE" -ec 'chmod 700 /run/pw /app/logs && chown app:app /run/pw /app/logs'
export PW_RUNTIME_DIR="$(docker volume inspect -f '{{.Mountpoint}}' "$private")"
export PW_LOG_DIR="$(docker volume inspect -f '{{.Mountpoint}}' "$logs")"
```

## 3. Run sequentially and recover


```sh
prod up -d --no-build --wait
prod ps
curl -fsS http://127.0.0.1:18082/api/v1/health
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18082/api/v1/auth/me
```

Open http://127.0.0.1:18082 in a browser. Anonymous me should return 401. After login check plans, refresh and role denial. The Web endpoint hides docs and readiness. /health indicates liveness only. Readiness is checked inside the container. On failure check prod ps and restricted logs for mounts, UID, CA, certificate name, instance and grants. Never print expanded settings.

Before updating record the image ID, configuration version and hashes of dist and nginx.conf. Confirm schema compatibility and drain requests. Rebuild backend changes under a new tag and build JS changes into a fresh directory. After rotation or upgrading, update the paths and image and run `prod up -d --no-build --force-recreate --wait`. Sign in again. On failure use `prod down`, restore the previous compatible image, proxy, dist and configuration, then repeat production startup and checks. Never downgrade the database automatically, resubmit to another backend or retry writes with unknown outcomes. Stop with `prod down` without removing external networks or data.

# Python + TS standalone delivery

[中文](README.zh-CN.md) · [Source deployment](../../python-typescript/README.md) · [Site requirements](../../python-javascript/README.md#standalone-delivery) · [Operations](../../../docs/python-typescript-operations.md)

Prepare images, TS static files and templates on a build machine. The site runs Docker Compose from a separate folder with preloaded images. It needs no checkout, Node or uv. MySQL runs separately. The default publishes only Web at `127.0.0.1:18080`.

## Build a package

Use a new Bash shell in `platform-world/deployment/`. Confirm approval, target OS and CPU architecture, Docker context and the source version. Use a clean directory outside the checkout. Substitute your own unique release tag and path. Complete the [production frontend settings](../../python-typescript/README.md#production) first. Set public inputs explicitly and check shell overrides. Build for the destination platform.

```sh
set -eu
SITE="$HOME/pw-ts-site-a"
VERSION=site-a-001
mkdir "$SITE"
mkdir -p "$SITE/wwwroot" "$SITE/nginx" "$SITE/backend" "$SITE/logs/backend"
pnpm --dir ../frontend-typescript install --frozen-lockfile
pnpm --dir ../frontend-typescript check:access --mode production
pnpm --dir ../frontend-typescript build
test -s ../frontend-typescript/dist/index.html
cp -R ../frontend-typescript/dist/. "$SITE/wwwroot/"
cp ../frontend-typescript/nginx.conf "$SITE/nginx/nginx.conf"
cp standalone/python-typescript/compose.yml standalone/python-typescript/compose.backend-port.yml "$SITE/"
cp standalone/python-typescript/.env.example "$SITE/site.env"
cp python-typescript/app.env.example "$SITE/backend/.env.example"
```

On the authorized build host use the same shell. The Web reference below matches the [production Compose file](../../python-typescript/docker-compose.prod.yml). Check it again when changing release. Record the source revision, frontend build inputs, image IDs, tags and platform in the release manifest.

```sh
WEB=nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10
docker build -t "pw-backend:$VERSION" ../backend-python
docker pull "$WEB"
docker image tag "$(docker image inspect --format '{{.Id}}' "$WEB")" "pw-nginx:$VERSION"
docker image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' "pw-backend:$VERSION" "pw-nginx:$VERSION"
docker image save -o "$SITE/images.tar" "pw-backend:$VERSION" "pw-nginx:$VERSION"
cd "$SITE"
shasum -a 256 images.tar compose.yml compose.backend-port.yml site.env nginx/nginx.conf backend/.env.example > SHA256SUMS
find wwwroot -type f -exec shasum -a 256 {} + >> SHA256SUMS
```

Ship the complete folder, including the hidden example file, and transmit the verified checksum list through a trusted channel. Include only templates for private settings. Keep actual credentials, logs, backups and database volumes outside the package. Use `sha256sum` in place of `shasum -a 256` where appropriate.

Before transfer check the folder layout. `site.env` holds public image tags and bindings. Set it for the site after verifying the package. Create the private `backend/.env` only on the target.

```text
pw-ts-site-a/
├── compose.yml
├── compose.backend-port.yml
├── site.env
├── images.tar
├── SHA256SUMS
├── backend/.env.example
├── logs/backend/
├── nginx/nginx.conf
└── wwwroot/
    ├── index.html
    └── assets/
```

## Prepare the site

Start a new shell in the delivered folder. Use a new staging folder for updates so a running site keeps its existing configuration. Verify checksums against the approved manifest before loading. Compare the imported image IDs and platforms with the manifest. Stop on any difference.

```sh
shasum -a 256 -c SHA256SUMS
docker image load -i images.tar
docker image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' pw-backend:site-a-001 pw-nginx:site-a-001
mkdir -p logs/backend
test -s wwwroot/index.html
test -f backend/.env || (umask 077 && cp backend/.env.example backend/.env)
```

1. In `site.env` set `PW_BACKEND_IMAGE=pw-backend:site-a-001` and `PW_WEB_IMAGE=pw-nginx:site-a-001` to the actual imported tags. Keep `PW_WEB_IP=127.0.0.1` and `PW_WEB_PORT=18080` for a local reverse proxy. These are Compose variables. Check that the shell does not override them.
2. In `backend/.env` set `BACKEND_HOST=0.0.0.0`, `BACKEND_PORT=8000`, `LOG_DIR=logs`, the approved MySQL host, port, database, application credentials, private JWT key and permissions. Replace placeholders and disable debug, mock and bootstrap. Apply the [Python isolation and upgrade checks](../../docs/configuration.md#before-upgrading-python) before starting. Allow the service to read the private file and write `logs/backend/`. See [private profile limitations](../../python-javascript/README.md#assemble-the-site-directory).
3. Use a MySQL endpoint reachable **from the container**. With a separately provisioned [database-only production instance](../../python-typescript/README.md#production), use its published port. On Docker Desktop verify `host.docker.internal`. This standalone template does not add a Linux host gateway alias. On Linux provide a reachable restricted address or DNS name and check the MySQL binding and firewall. Container loopback points to the container itself. Never assume `mysql:3306` exists.
4. Check the target before any initialization. The query below prints the database, server name and instance UUID in the local terminal. Compare with the approved instance and record only redacted results. For an existing database follow its migration plan.

```sh
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml config --quiet
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml run --rm --no-deps --pull never backend python -c "from database import sync_engine; c=sync_engine.connect(); print(c.exec_driver_sql('SELECT DATABASE(), @@hostname, @@server_uuid').one()); c.close()"
```

Only for an approved **new empty database**, use the same `run --rm --no-deps --pull never backend` prefix with `python main.py --maintenance schema`. For a first web account follow the [bootstrap settings](../../python-typescript/README.md#4-initialize-start-and-verify) in the site's `backend/.env` and run `python main.py --maintenance bootstrap-users` with that prefix. Disable bootstrap and clear its password immediately.

## Start offline

For container Web run the following from the site folder. Keep the same project name and files for subsequent commands.

```sh
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml up -d --no-build --pull never --wait
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml ps
curl -fsS http://127.0.0.1:18080/api/v1/health
curl -sSI http://127.0.0.1:18080/assets/missing-check.js
```

Wait for backend health and a running frontend. Retry the checks once startup finishes. Expect HTTP 200 for health and HTTP 404 with `Cache-Control: no-store` for the missing asset. Open `http://127.0.0.1:18080/login`, sign in, refresh a deep link and read a known record. If needed use `docker compose --env-file site.env -p pw-ts-site-a -f compose.yml logs --tail 50 backend frontend`. Pause with the same project and `stop`. Resume with the offline startup command.

For **native Web** use the [backend port override](compose.backend-port.yml) and [native proxy instructions](../../python-javascript/README.md#offline-operation-after-approval) instead of starting both containers. Keep the TS `wwwroot/`. Follow the [update and rollback procedure](../../../docs/python-typescript-operations.md) when replacing a running version.

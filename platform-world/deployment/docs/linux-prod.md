# Linux Docker production · Python + TS or C# + JS

Before a Python installation or update, check [public routes and isolation](configuration.md#before-upgrading-python) and [effective grants](permissions.md). Keep the previous image and matching configuration for rollback.

[Storage, compatibility and recovery](storage.md)

[Fresh installation without a proxy on Mac, Windows 11 and Linux](install.md)

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](dev.md)

[Production page and API grants, key list and rollback](permissions.md)

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](sources.md)

[中文](linux-prod.zh-CN.md) · [DBA instructions and SQL](../windows/external.md)

Either pair is a standalone production site. Both default to single-schema CRUD with pw_ics_app. Existing business permissions remain in force. Only migrations use pw_ics_mig. Docker never manages the external MySQL service.

For first installation, prepare an application account and grants for the actual container source. The launcher reads [the external template](../.env.external.example), takes the host and port from `check` or `attach`, and prompts for passwords. It generates private site settings and the selected `app.env` or `runtime.json`. No local `.env.external` is required. For optional port and [role overrides](permissions.md), use `python-typescript/.env.prod` for Python ports and API grants, or `csharp-javascript/.env.prod` for C# ports and `../backend-csharp/.env.docker.prod` for C# API grants. For C# also prepare `ca.pem`. Set public page grants in the selected frontend’s `.env.production`.

Run from platform-world/deployment in a clean checkout with Bash, Git, Docker Engine on the local default Unix socket, Compose supporting !reset and !override, Node 22.19.0, pnpm 11.11.0 and build network access. Use one operator and protect ~/.local/share/aiis/pw-external with mode 0700. See [.env.external.example](../.env.external.example). Replace the host and port with a container-reachable endpoint. Stop on any failure.

## Database preparation

For an already initialized database, authorize the new client source, verify the supplied UUID and enter the application password. Run only this command on the new application host, then deploy. Never attach an uncertain migration.

```bash
bash linux-prod.sh attach db.example.internal 3306
```

For an empty pw_ics only, follow the [DBA steps](../windows/external.md) for MySQL 8 (8.0.29 or later for full initialization, including 8.0.45), Shanghai clock, trigger policy, target-only grants and cleanup. Other schemas may coexist. Run check, then obtain temporary privileges during an approved write pause. Confirm INIT pw_ics at the prompt.

```bash
bash linux-prod.sh check db.example.internal 3306
# DBA opens the migration window here
bash linux-prod.sh init-db
```

On all outcomes lock the migrator, clear residual sessions and revoke temporary grants. Restore only the necessary trigger definer grants after success. Use bootstrap only for an admin failure following recorded migration success. Never replay partial DDL.

## Deploy one application

Python + TS uses the production image and static assets. Sign in as admin at [18081](http://127.0.0.1:18081/login).

```bash
bash linux-prod.sh deploy python-ts
bash linux-prod.sh start python-ts
```

C# + JS uses Daily and VerifyFull. Place the public issuing CA in ca.pem in the private site directory and match the server SAN. For optional verification append --read-only to deploy and provide a separate SELECT-only pw_ics_ro. Python maintenance tooling is needed for setup checks only. Sign in at [18082](http://127.0.0.1:18082/login).

```bash
bash linux-prod.sh deploy csharp-js
bash linux-prod.sh start csharp-js
```

Deploy each pair once. Use `bash linux-prod.sh status` and drain outstanding writes before `bash linux-prod.sh stop`. Start only one pair at a time and sign in again. Never replay uncertain writes. Loopback by default. Use a trusted reverse proxy, TLS and source restrictions before external access. Manage upgrades and backups independently. Linux host verification is pending.


## Change a deployed logo

From platform-world/deployment put the image at `../frontend-typescript/src/assets/brand/logo.png` and set `VITE_BRAND_LOGO_FILE=logo.png` in `../frontend-typescript/.env.production`. If missing, first copy .env.production.example from that directory. Keep source .env, Docker development .env.docker.dev and backend settings unchanged. See [section 6 of the guide](../windows/external.md) for options and reset. For C# + JS use frontend-javascript and csharp-js.

Drain writes and stop on any failure. This builds the current Git frontend with local branding and reuses the backend image.

```bash
bash linux-prod.sh stop
bash linux-prod.sh update-web python-ts
bash linux-prod.sh start python-ts
```

## LAN access, direct API, updates and rollback

Configure before first deploy (skip status if no site exists) or use this section directly for an existing external MySQL site. Keep the operator, checkout and site directory. Do not repeat check, init-db or deploy. Pulling or restarting alone preserves legacy bindings.

| Pair | Local settings | Web | Direct API |
|---|---|---|---|
| python-ts | `python-typescript/.env.prod` | 18081 | 18108 |
| csharp-js | `csharp-javascript/.env.prod` | 18082 | 18109 |

1. Pull the approved code in the deployment directory and identify the server IPv4. For C# + JS substitute the directory, pair and ports from the table.

```bash
# platform-world/deployment
git pull --ff-only origin main
bash linux-prod.sh status
ip -4 address
f=python-typescript/.env.prod
test -f "$f" || cp "$f.example" "$f"
vi "$f"
```

2. Edit only these four keys. Replace the example IP with the server NIC address. The default 127.0.0.1 is local only. For a specific binding use that address locally too. To keep loopback and LAN together use 0.0.0.0 on the desired services, which binds all IPv4 interfaces. Clients use the actual address. Choose distinct available ports.

```dotenv
FRONTEND_BIND_IP=192.168.1.100
FRONTEND_HOST_PORT=18081
BACKEND_BIND_IP=192.168.1.100
BACKEND_HOST_PORT=18108
```

The installer leaves firewall rules alone. Allow only trusted clients to reach these TCP ports. Web still proxies `/api/v1/`. Keep MySQL private and HTTP off the public Internet. Use TLS across untrusted networks. See [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/).

Check [Docker forwarding rules](https://docs.docker.com/engine/network/packet-filtering-firewalls/) in addition to UFW.

3. Pause upstream traffic and drain writes. Leave the selected pair running or stop the other active pair first. Choose one command. New sites still use deploy and start as above.

| Change | Command |
|---|---|
| Bindings only, reuse assets and images | `bash linux-prod.sh update-ports python-ts` |
| Frontend or logo | `bash linux-prod.sh update-web python-ts` |
| Backend | `bash linux-prod.sh update-backend python-ts` |
| Both components | `bash linux-prod.sh update python-ts` |
| Restore previous pair and ports | `bash linux-prod.sh rollback python-ts` |

Updates read the current commit and pair .env.prod. Branding and page grants use frontend .env.production. Python API grants also use `python-typescript/.env.prod`. Keep existing port entries when changing grants. Omitted bindings retain the installed values. C# continues to use `backend-csharp/.env.docker.prod`. Backend builds stop for separate compatibility review if migration files changed. Each update prepares both containers before a short switch and health check. A stopped pair also starts briefly for checks and returns to stopped. Use `bash linux-prod.sh start python-ts` when needed.

A build failure leaves the old version in place. A failed switch attempts recovery. Use `bash linux-prod.sh status` to inspect api/web, endpoints, versions and previous. For Interrupted switch follow the rollback prompt. If power loss left external.lock in the site directory, confirm no installer is running before moving the stale lock. Each pair supports one previous release after its first update. Rollback leaves Git, local env and data unchanged. Review settings before the next update. Historical containers, images and version directories are retained. Protect current and previous dependencies and avoid global prune.

4. From another approved host open `http://192.168.1.100:18081/login` and expect HTTP 200 from both endpoints.

```bash
curl -i http://192.168.1.100:18081/api/v1/health
curl -i http://192.168.1.100:18108/health
```

Configure the origin in each agent and check existing upload and mapping targets. Third parties use `http://192.168.1.100:18108/api/v1` according to the API contract. Health checks confirm connectivity only. Credentials, authorization and module settings still apply. Never replay uncertain writes.

```dotenv
DAA_BACKEND_BASE_URL=http://192.168.1.100:18108
SMA_BACKEND_BASE_URL=http://192.168.1.100:18108
```

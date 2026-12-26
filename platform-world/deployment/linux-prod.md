# Linux Docker production · Python + TS or C# + JS

[中文](linux-prod.zh-CN.md) · [DBA instructions and SQL](windows/external.md)

Either pair is a standalone production site. Both default to single-schema CRUD with pw_ics_app. Existing business permissions remain in force. Only migrations use pw_ics_mig. Docker never manages the external MySQL service.

Run from platform-world/deployment in a clean checkout with Bash, Git, Docker Engine on the local default Unix socket, Compose supporting !reset and !override, Node 22.19.0, pnpm 11.11.0 and build network access. Use one operator and protect ~/.local/share/aiis/pw-external with mode 0700. See [.env.external.example](.env.external.example). Replace the host and port with a container-reachable endpoint. Stop on any failure.

## Database preparation

For an already initialized database, authorize the new client source, verify the supplied UUID and enter the application password. Run only this command on the new application host, then deploy. Never attach an uncertain migration.

```bash
bash linux-prod.sh attach db.example.internal 3306
```

For an empty pw_ics only, follow the [DBA steps](windows/external.md) for MySQL 8 (8.0.17 or later, including 8.0.45), Shanghai clock, trigger policy, target-only grants and cleanup. Other schemas may coexist. Run check, then obtain temporary privileges during an approved write pause. Confirm INIT pw_ics at the prompt.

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

Deploy each pair once. Use `bash linux-prod.sh status` and drain outstanding writes before `bash linux-prod.sh stop`. Start only one pair at a time and sign in again. Never replay uncertain writes. Loopback only. Use a trusted reverse proxy, TLS and source restrictions before external access. Manage upgrades and backups independently. Linux host verification is pending.


## Change a deployed logo

From platform-world/deployment put the image at `../frontend-typescript/src/assets/brand/logo.png` and set `VITE_BRAND_LOGO_FILE=logo.png` in `../frontend-typescript/.env.production`. If missing, first copy .env.production.example from that directory. Keep source .env, Docker development .env.docker.dev and backend settings unchanged. See [section 6 of the guide](windows/external.md) for options and reset. For C# + JS use frontend-javascript and csharp-js.

Drain writes and stop on any failure. Only the installed frontend snapshot is rebuilt, retaining containers and database.

```bash
bash linux-prod.sh stop
bash linux-prod.sh update-web python-ts
bash linux-prod.sh start python-ts
```

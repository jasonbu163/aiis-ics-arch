# Docker Dev on Mac, Windows 11 and Linux

[Storage, compatibility and recovery](storage.md). Only new sites use create. Retain legacy .local/pw-dev and volumes with up. New sites default to a dedicated bind with lower_case_table_names=1. To select a named volume on first creation, append `--storage volume`. Both pairs prepare their images before database creation.

[Fresh installation without a proxy on Mac, Windows 11 and Linux](install.md)

[中文](linux-dev.zh-CN.md) · [Deployment](README.md) · [Package sources](sources.md) · [Permission keys](permissions.md)

Python-TS and C#-JS take turns using one Compose MySQL 8.4.6 service. Each checkout has a private project, network, credentials and data directory. Starting either pair first runs Python Alembic and creates admin. MySQL has no published host port.

## First start

Install Git, Node.js 22.19 and Docker Compose 2.24.4+ or v5 with `up --wait`. The containers supply MySQL, Python, .NET and pnpm. On a machine without a proxy, review the [Docker Hub mirror instructions](sources.md). Enter `platform-world/deployment` from the repository root. Resolve port conflicts before starting.

| System | Setup | Start Python-TS |
| --- | --- | --- |
| Mac | Docker Desktop, desktop-linux, Terminal | `./dev.sh create python-ts` |
| Windows 11 | Docker Desktop, Linux containers, PowerShell 7 | `.\dev.ps1 create python-ts` |
| Linux | Local Docker Engine, default context, Docker access for the current user | `./dev.sh create python-ts` |

The Node commands work on all three systems. To start with C#-JS use csharp-js in the first command.

```sh
node dev.mjs create python-ts
node dev.mjs status
```

Wait for mysql, backend and frontend to become healthy. Sign in as admin with the password from `runtime/platform-world/dev/initial-admin.txt` under the repository root. Change the password after first login. The file retains only the initial password. Sign in again after switching.

| Pair | Login | Direct API check |
| --- | --- | --- |
| Python-TS | http://127.0.0.1:5191/login | http://127.0.0.1:8000/health |
| C#-JS | http://127.0.0.1:5190/login | http://127.0.0.1:18108/ready |

## Settings and updates

- Optionally copy [.env.dev.example](.env.dev.example) to `.env.dev` here to change the address or ports. Loopback is the default. For a trusted LAN, set DEV_BIND_IP to the host IPv4 address and restrict Web and API access in the firewall. Vite serves source files. Keep it off public networks.
- Each frontend uses its own `.env.docker.dev` for branding and page grants. The launcher copies the example if missing. Compose sets /api/v1 and the internal proxy for the active backend.
- Under backend-python or backend-csharp, the launcher reads SUPERVISOR_API_PERMISSIONS_JSON, OPERATOR_API_PERMISSIONS_JSON and SCHEDULING_ADOPTED from `.env.docker.dev` or its example. C# also reads ACQUISITION_ADOPTED. Both use actions mode. Dev generates connection settings and keys and ignores database overrides in these files. Only admin is created automatically.
- Repeat up after settings changes. Both frontends and Python reload source. Rebuild after C# source, dependency or Dockerfile changes. Builds default to Chinese mirrors. Set PW_SOURCE=official in the current shell before rebuilding to use upstream sources. See [shell examples](sources.md).

## Daily use

Run commands as needed. Both switch and up build missing images before replacing the application pair. Stop retains data. Rebuild replaces the selected application images and preserves MySQL.

```sh
node dev.mjs switch csharp-js
node dev.mjs switch python-ts
node dev.mjs rebuild csharp-js
node dev.mjs logs
node dev.mjs stop
node dev.mjs up csharp-js
```

Use the launcher for the Dev overlays. Keep `runtime/platform-world/dev/` and Docker volumes private and together. Do not share or copy the state between hosts or run down -v. Retry failed downloads after fixing connectivity. For an incomplete initialization, preserve the instance and inspect migration output and migration.jsonl if available. Do not rerun migrations blindly. Existing databases require a separate backup and upgrade for schema changes.

## Existing environments

Keep the Python maintenance image identified in identity.txt. A read-only container without networking checks app.env and effective Python overrides using Settings. Keep API_V1_PREFIX at /api/v1. Missing containers, images or private state block up, switch and rebuild. Follow [storage and recovery](storage.md) to check the original registration and backups. Never use create, raw Compose up or fresh keys as recovery.

For an old Dev stack using a host database, external network or separate Linux site, stop conflicting applications through their original launcher or select different ports. New Dev starts empty and leaves previous data in place. Legacy Python-JS remains separate.

[Source development](../docs/python-typescript-development.md) and production ([Windows](windows/external.md), [Linux](linux-prod.md)) continue to use database-only or external MySQL with independent initialization, upgrades and backups. Keep production data and credentials outside Dev.

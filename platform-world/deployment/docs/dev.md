# Docker Dev on Mac, Windows 11 and Linux

> **Use Docker Dev only on a trusted LAN.** New sites publish Vite source and the API on all IPv4 interfaces (`0.0.0.0`) by default. Restrict firewall sources and prevent public access. For local use only, set `DEV_BIND_IP=127.0.0.1` in `platform-world/backend-python/.env.dev` or `platform-world/backend-csharp/.env.dev` for the selected pair before startup or upgrade.

To publish on one interface, enter its host IPv4 address. File settings take precedence over shell variables. Existing sites retain omitted bindings according to [component and legacy precedence](configuration.md#env-paths). Explicitly empty bindings in component files are rejected. Review addresses and ports before publishing again. New-site defaults apply when no prior value is available. Apply changes with `up` for the current pair.

The loopback URLs below work for loopback and all-interface bindings. For one interface, use its address locally too. Other machines need a reachable host IPv4 and the published port, subject to routing and firewall rules. Never browse to `0.0.0.0`.

New sites default to `aiis-ics-arch-dev`. For example, `node dev.mjs create python-ts --task ARCH-PW-022 --round 01 --storage volume` produces `aiis-ics-arch-dev-pw022-01`. Both pairs, dev.sh and dev.ps1 accept the same options. Only create accepts ARCH-PW-001 through ARCH-PW-999 with an optional explicit round 01–99. Both pairs share one random schema and one project. Later commands reuse registration. Rounds do not bypass one site per checkout, directory locks or exclusive ports. Serialize operations and preserve the original site on conflict.

[Storage, compatibility and recovery](storage.md). Only new sites use create. Retain legacy .local/pw-dev and volumes with up. New sites default to a dedicated bind with lower_case_table_names=1. To select a named volume on first creation, append `--storage volume`. Both pairs prepare their images before database creation.

[Fresh installation without a proxy on Mac, Windows 11 and Linux](install.md)

[中文](dev.zh-CN.md) · [Deployment](../README.md) · [Package sources](sources.md) · [Permission keys](permissions.md)

Choose `python-ts` or `csharp-js`. Both take turns using one internal MySQL 8.4.6 per checkout. No env file or SQL credentials are required in advance. First creation generates the database name and root password in `db.env`, puts the matching name, application credentials and JWT key in `app.env`, then initializes the database, applies Python Alembic migrations and creates the `pwapp` MySQL account and the application administrator. MySQL has no published host port.

For custom credentials, set `ADMIN_BOOTSTRAP_USERNAME` and `ADMIN_BOOTSTRAP_PASSWORD` in `platform-world/backend-python/.env.dev` or `platform-world/backend-csharp/.env.dev` for the selected pair before `create` using the [initial login rules](configuration.md#initial-administrator). The default username is `admin`. A missing or empty password generates a random password in `runtime/platform-world/dev/initial-admin.txt` under the repository root, including with a custom username. Explicit passwords produce no extra file. Creation continues automatically into startup. Manually clear the password in `.env.dev` on the success prompt. The launcher leaves the file unchanged. Preserve the site on failure and never repeat initialization.

## First start

Install Git, Node.js 22.19 and Docker Compose 2.24.4+ or v5 with `up --wait`. The containers supply MySQL, Python, .NET and pnpm. On a machine without a proxy, review the [registry instructions](sources.md). Resolve port conflicts before starting.

From the repository root, run `cd platform-world/deployment`. Choose just one way to create the site. Run the script for your system in the table or the Node creation command below it. To start with C# + JS, replace `python-ts` with `csharp-js` in your chosen command.

| System | Setup | Start Python-TS |
| --- | --- | --- |
| Mac | Docker Desktop, desktop-linux, Terminal | `./dev.sh create python-ts` |
| Windows 11 | Docker Desktop, Linux containers, PowerShell 7 | `.\dev.ps1 create python-ts` |
| Linux | Local Docker Engine, default context, Docker access for the current user | `./dev.sh create python-ts` |
| Linux Desktop | Current user's desktop-linux, Linux containers | `node dev.mjs create python-ts` |

Native Linux requires `unix:///var/run/docker.sock`. Linux Desktop requires the current account’s `~/.docker/desktop/docker.sock`. Mac retains `~/.docker/run/docker.sock` and Windows retains the `dockerDesktopLinuxEngine` named pipe. Only Linux amd64 or arm64 containers are supported. New sites record engine ID, endpoint and platform in private `engine.json`. Preserve the original engine and storage on older sites.

The Node commands work on all three systems. If you ran a script from the table, run only the second line, `node dev.mjs status`, to check the site.

```sh
node dev.mjs create python-ts
node dev.mjs status
```

Wait for mysql, backend and frontend to become healthy. Sign in with the initial credentials and change the password immediately. The random password file never tracks changes. Sign in again after switching.

| Pair | Login | Direct API check |
| --- | --- | --- |
| Python-TS | http://127.0.0.1:5191/login | http://127.0.0.1:8000/health |
| C#-JS | http://127.0.0.1:5190/login | http://127.0.0.1:18108/ready |

## Settings and updates

- Optionally create `.env.dev` in each selected frontend and backend source directory. Follow [configuration and upgrade rules](configuration.md#env-paths) without replacing existing files.
- The frontend owns its Web port, brand and pages. Compose fixes /api/v1 and the internal proxy. No source files are generated. Login recovery and recover only start registered containers and ignore pending edits.
- The selected backend also takes `SUPERVISOR_API_PERMISSIONS_JSON` and `OPERATOR_API_PERMISSIONS_JSON` from `.env.dev`. Each role starts empty. On update omit a key to keep its grants or use `[]` to revoke them. Only sites that used historical Python grant overrides need to [review the legacy grants](permissions.md).
- Generated files stay under `runtime/platform-world/dev/`. The launcher uses the [application template](../python-typescript/app.env.example) and keeps MySQL root credentials in `db.env`. Leave generated files untouched. Review [Python isolation](configuration.md#before-upgrading-python) before startup. C# uses `../backend-csharp/.env.dev` (see [example](../../backend-csharp/.env.dev.example)) for role actions, `SCHEDULING_ADOPTED` and `ACQUISITION_ADOPTED`.
- Repeat up after settings changes. Both frontends and Python reload source. Rebuild after C# source, dependency or Dockerfile changes. Builds default to Chinese mirrors. Set PW_SOURCE=official in the current shell before rebuilding to use upstream sources. See [shell examples](sources.md).

## Daily use

For existing Python + TS sites on Fangde Linux, see the [stop, pull and startup commands](../linux-dev.md#settings-and-updates) and [login recovery results after reboot](troubleshooting.md#fangde).

Use `node dev.mjs status` for service state and `node dev.mjs logs` for logs. Both check the local site, project and mounts without starting helper containers or querying MySQL. `stop` still verifies registered data identity and stops containers by verified ID.

An initialized, registered site can use its usual startup command after a Docker Engine ID change alone if the original context, endpoint, platform, private network and storage still match. After MySQL exits (including code 255), the launcher attempts one start only with verified original data, a negative OOM flag and an empty state error. Stop on failed health, online UUID or version checks. Do not repeat `create`.

To start an initialized site run `node dev.mjs up python-ts` or `node dev.mjs up csharp-js`. For the same complete pair, `up` lets Compose reuse unchanged containers and recreate services when configuration or images change. Changes to private C# runtime settings still replace the pair. Use `rebuild` for changes that require a new image. `stop` retains data. `rebuild` replaces the selected application images and preserves MySQL and credentials. Sign in again after switching.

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

Follow [storage and recovery](storage.md) to verify the original registration, database ownership and backups. Keep the Python maintenance image identified in `identity.txt`. A read-only container without networking checks `app.env` and effective Python settings using Settings. Keep `API_V1_PREFIX` at `/api/v1`.

| Missing item or mismatch | What to do |
|---|---|
| Only a frontend or backend container is missing | Once the original database, storage, credentials and settings pass verification, use `up` for the current pair to recreate application containers. Login recovery and `recover` can only start existing containers. |
| An application image tag for the current pair is missing | When `up` detects a missing tag it attempts a build, which may need network access to package sources. Use `rebuild` for dependency or Dockerfile changes. |
| Missing original MySQL container, data mount, maintenance image or required private files, or a database identity mismatch | Stop and verify the original resources before restoring them. Never use `create`, direct Compose startup or regenerated keys as recovery. |

Keep retired Python + JS sites on the original release and preserve their data and credentials. New Dev starts empty. Never reuse the old volumes. For legacy sites with conflicting ports, choose different ports or use the original launcher to stop the affected applications after approval.

[Source development](../../docs/python-typescript-development.md) and production ([Windows](../windows/external.md), [Linux](linux-prod.md)) continue to use database-only or external MySQL with independent initialization, upgrades and backups. Keep production data and credentials outside Dev.

## Reuse three application images on first creation

Only for a new Python + TS site. Confirm database authorization, ports and access first. Keep the original checkout, local engine, architecture and original `PW_SOURCE` (default cn). From deployment, check the current commit with `git rev-parse HEAD` and the maintenance, python and typescript roles under one prefix with `docker image ls --no-trunc 'pw-prepare-*'`. Confirm local MySQL 8.4.6 too. Stop without a trusted original build record. The tag locates a directory, global source and platform. It cannot prove the commit, actual feeds, download parameters or a signature.

In a disposable terminal set `PW_PREPARED_COMMIT` (original 40-digit Git commit) and `PW_PREPARED_MAINTENANCE`, `PW_PREPARED_PYTHON`, `PW_PREPARED_TYPESCRIPT` (three distinct full IDs, each `sha256:` plus 64 lowercase hex digits) from that record. Use shell `export` or PowerShell `$env:`. Never populate approval values automatically from live tags. Run once.

```sh
node dev.mjs create python-ts --use-prepared
```

dev.sh and dev.ps1 forward the same arguments. Existing storage, task and round options still apply. Bind is the default. The original commit must be locally available and equal to HEAD or an ancestor. Checks cover recipes, dependencies, locks, maintenance source and migrations. Read-only containers use the exact IDs with no network or site mounts to compare files. Frontend runtime source mounts are outside the image comparison. Download-only changes in this update, known equivalent feed substitutions and mixed sources allow reuse. Base layer tags and Buildx are unnecessary. Compose must support create with --pull never, --no-build and --no-recreate and start with --wait.

Close the disposable terminal afterwards. A failed reuse never falls back to building. After registration preserve the site and migration evidence on failure. Never rerun create or delete volumes. After success use stop/up normally. Explicit rebuild still builds from source. [Fangde troubleshooting](troubleshooting.md#fangde)

## Restore original containers at login

[Quick steps](../linux-dev.md#linux-desktop-login-recovery). Only the original Linux Docker Desktop user can enroll a healthy Python + TS named-volume site. Mac, Windows and native Linux continue using ordinary up.

Login and `node dev.mjs recover python-ts` share the daily database, mount, TLS, online UUID and health checks. They start existing MySQL, backend and frontend services in order without pulls, builds or initialization. Use `node dev.mjs up python-ts` for missing applications or changed settings. Login never switches C# + JS back automatically.

`node dev.mjs recovery enable` selects manual recovery only. Use `node dev.mjs stop` to persist a stop request. External stops do not change that intent. See [login troubleshooting](troubleshooting.md#login-recovery-troubleshooting).

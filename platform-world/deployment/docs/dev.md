# Docker Dev on Mac, Windows 11 and Linux

> **Use Docker Dev only on a trusted LAN.** Vite source and the API are published on all IPv4 interfaces (`0.0.0.0`) by default. Restrict firewall sources and prevent public access. For local use only, set `DEV_BIND_IP=127.0.0.1` in `platform-world/deployment/.env.dev` before startup or upgrade.

To publish on one interface, enter its host IPv4 address. Keep existing explicit settings. The file takes precedence over shell variables. A missing file, missing key or empty value uses the new default, so publishing again with `up`, `switch` or `rebuild` after an upgrade may broaden access. When updating only role permissions on the same Python pair, omitted addresses and ports retain their verified bindings. Apply changes with `up` for the current pair.

The loopback URLs below work for loopback and all-interface bindings. For one interface, use its address locally too. Other machines need a reachable host IPv4 and the published port, subject to routing and firewall rules. Never browse to `0.0.0.0`.

New sites default to `aiis-ics-arch-dev`. For example, `node dev.mjs create python-ts --task ARCH-PW-022 --round 01 --storage volume` produces `aiis-ics-arch-dev-pw022-01`. Both pairs, dev.sh and dev.ps1 accept the same options. Only create accepts ARCH-PW-001 through ARCH-PW-999 with an optional explicit round 01–99. Both pairs share one random schema and one project. Later commands reuse registration. Rounds do not bypass one site per checkout, directory locks or exclusive ports. Serialize operations and preserve the original site on conflict.

[Storage, compatibility and recovery](storage.md). Only new sites use create. Retain legacy .local/pw-dev and volumes with up. New sites default to a dedicated bind with lower_case_table_names=1. To select a named volume on first creation, append `--storage volume`. Both pairs prepare their images before database creation.

[Fresh installation without a proxy on Mac, Windows 11 and Linux](install.md)

[中文](dev.zh-CN.md) · [Deployment](../README.md) · [Package sources](sources.md) · [Permission keys](permissions.md)

Choose `python-ts` or `csharp-js`. Both take turns using one internal MySQL 8.4.6 per checkout. No env file or SQL credentials are required in advance. First creation generates the database name and root password in `db.env`, puts the matching name, application credentials and JWT key in `app.env`, then initializes the database, applies Python Alembic migrations and creates the `pwapp` MySQL account and the application administrator. MySQL has no published host port.

For custom credentials, set `ADMIN_BOOTSTRAP_USERNAME` and `ADMIN_BOOTSTRAP_PASSWORD` in `platform-world/deployment/.env.dev` before `create` using the [initial login rules](configuration.md#initial-administrator). The default username is `admin`. A missing or empty password generates a random password in `runtime/platform-world/dev/initial-admin.txt` under the repository root, including with a custom username. Explicit passwords produce no extra file. Creation continues automatically into startup. Manually clear the password in `.env.dev` on the success prompt. The launcher leaves the file unchanged. Preserve the site on failure and never repeat initialization.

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

- No `.env.dev` is required by default. In `platform-world/deployment/`, add only the settings you need to that file using the [example](../.env.dev.example). Preserve existing bindings and never copy over a local file.
- Each frontend uses its own `.env.docker.dev` for branding and page grants. The launcher copies the example if missing. Compose sets /api/v1 and the internal proxy for the active backend.
- Python + TS also takes `SUPERVISOR_API_PERMISSIONS_JSON` and `OPERATOR_API_PERMISSIONS_JSON` from `.env.dev`. Each role starts empty. On update omit a key to keep its grants or use `[]` to revoke them. [Migrate active overrides](permissions.md) before upgrading.
- Generated files stay under `runtime/platform-world/dev/`. The launcher uses the [application template](../python-typescript/app.env.example) and keeps MySQL root credentials in `db.env`. Leave generated files untouched. Review [Python isolation](configuration.md#before-upgrading-python) before startup. C# uses `../backend-csharp/.env.docker.dev` or its [example](../../backend-csharp/.env.docker.dev.example) for role actions, `SCHEDULING_ADOPTED` and `ACQUISITION_ADOPTED`.
- Repeat up after settings changes. Both frontends and Python reload source. Rebuild after C# source, dependency or Dockerfile changes. Builds default to Chinese mirrors. Set PW_SOURCE=official in the current shell before rebuilding to use upstream sources. See [shell examples](sources.md).

## Daily use

Use `node dev.mjs status` for service state and `node dev.mjs logs` for logs. Both check the local site, project and mounts without starting helper containers or querying MySQL. `stop` still verifies registered data identity and stops containers by verified ID.

An initialized, registered site can use its usual startup command after a Docker Engine ID change alone if the original context, endpoint, platform, private network and storage still match. After MySQL exits with code 255, the launcher attempts one start only with verified original data, a negative OOM flag and an empty state error. Stop on failed health, online UUID or version checks. Do not repeat `create`.

To start an initialized site run `node dev.mjs up python-ts` or `node dev.mjs up csharp-js`. For the same complete pair without login recovery registration, `up` lets Compose reuse unchanged containers and recreate services when configuration or images change. Changes to private C# runtime settings still replace the pair. Use `rebuild` for changes that require a new image. `stop` retains data. `rebuild` replaces the selected application images and preserves MySQL and credentials. Sign in again after switching.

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

[Enrollment, verification and removal commands](../linux-dev.md#linux-desktop-login-recovery). Optional for a fully registered Python + TS named-volume site on local Linux Docker Desktop under the original user and checkout, including a site created from prepared images. Mac, Windows, native Linux, bind and other deployment paths keep existing procedures. First enrollment verifies the original site and requires all three services to be healthy. Trust the checkout and LAN and check the firewall first. Login executes code and reopens existing addresses.

The user XDG item runs at graphical sign-in. Enable Desktop startup at sign-in first. The launcher waits about two minutes for Desktop, then rechecks under the site lock. Each service has about 150 seconds to become healthy, with separate CLI and inspection timeouts. It starts only stopped original containers in MySQL, Python, TS order, skips healthy services and leaves running services intact on failure. Both recovery paths avoid pulling, building and initialization.

`recovery status` displays registration, intent, login item and recent result offline. For live checks use `node dev.mjs status`. Always use `node dev.mjs stop` for deliberate stops. External stops do not change intent. Manual mode preserves intent. Successful explicit recovery or update to Python + TS resumes running intent. With recovery registered, up, rebuild and switch still replace applications, suspending recovery until successful refresh. C# + JS stays selected across logins. See [troubleshooting](troubleshooting.md#login-recovery-troubleshooting).

Automatic recovery saves `autoBlocked: true` before starting the first container and clears it after all three services pass health and identity checks. Failure, interruption or an unknown startup result blocks retries on duplicate triggers and subsequent logins, even after another exit 255. This flag is independent of `run` intent. Changing modes or disabling and enabling again leaves it in place. After troubleshooting, successful explicit recovery or a successful update to Python + TS clears it. Normal successful login recovery remains enabled for the next reboot.

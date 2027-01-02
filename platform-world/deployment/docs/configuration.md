# Which settings take effect?

[中文](configuration.zh-CN.md) · [Deployment](../README.md) · [Permissions](permissions.md) · [Troubleshooting](troubleshooting.md)

## Component files and upgrades

Choose `backend-python` with `frontend-typescript`, or `backend-csharp` with `frontend-javascript` under `platform-world/`. Refer to the adjacent examples. Source uses `.env`. C# requires explicit `{"source":"env"}` selection and dedicated User Secrets. Standalone Vite production builds retain `.env.production`. Custom `--mode dev` or `--mode prod` loads the corresponding deployment filename. Keep frontend values public.

| File | Backend directory | Frontend directory |
|---|---|---|
| `.env.dev` | Shared `DEV_BIND_IP`, Python `DEV_BACKEND_HOST_PORT` or C# `DEV_CSHARP_HOST_PORT`, API actions. Both bootstrap fields come from one file. C# keeps scheduling and acquisition flags. | TS `DEV_FRONTEND_HOST_PORT` or JS `DEV_JS_HOST_PORT`, pages, branding, timeout, mocks, demos and scheduling. Compose fixes same-origin `/api/v1` and the internal proxy. |
| `.env.prod` | `BACKEND_BIND_IP`, `BACKEND_HOST_PORT` and API actions. | `FRONTEND_BIND_IP`, `FRONTEND_HOST_PORT`, branding and pages. Production forces same-origin, disables mocks and demos and retains production timeout and scheduling. |

<a id="env-paths"></a>
### Existing sites and component files

Paths are relative to `platform-world/`. On a managed Win11 site, check the script checkout with `git rev-parse --short HEAD` and the installed application with `.\external.ps1 status` in `deployment/windows/`. These versions can differ. The legacy column uses `6c8e078`, a revision used on both Win11 hosts. **Keep using the left column with older scripts.** Current scripts also accept those files, so upgrades require no advance moves.

| Legacy input | Preferred file today | What belongs there |
|---|---|---|
| `deployment/.env.dev` | `backend-python/.env.dev` or `backend-csharp/.env.dev` | Each pair's `DEV_BIND_IP`, backend port and initial login. The old API grants apply only to Python. |
| Web ports in `deployment/.env.dev` and each frontend's `.env.docker.dev` | `frontend-typescript/.env.dev` or `frontend-javascript/.env.dev` | The matching host port, branding, pages and Dev options. Compose supplies the internal proxy and ports. |
| `deployment/python-typescript/.env.prod` or `deployment/csharp-javascript/.env.prod` | Separate `.env.prod` files in the matching frontend and backend directories | For managed external MySQL, put `FRONTEND_*` bindings in the frontend, `BACKEND_*` bindings in the backend and previous Python API grants in Python. |
| Each frontend's `.env.production` | Adjacent `.env.prod` | Copy only managed Prod branding and page grants. Standalone Vite builds still use `.env.production`. |
| `backend-csharp/.env.docker.dev` and `backend-csharp/.env.docker.prod` | Adjacent `.env.dev` and `.env.prod` | C# API grants and the existing Dev module switches. |

1. **Review each site.** Before an optional move, keep private copies of the original inputs and artwork. Transfer only effective values. Put a shared IP in each applicable backend. Retain pair files, image settings and private paths used by manual Compose. Keep other machines' settings, site credentials and generated files out of the new files.
2. **Resolve each key.** Explicit component settings win. Omitting a previously applied component key retains its last successful value for that site and pair. Other keys use valid legacy input, then verified installed values, then new-site defaults. If a legacy key first appears or returns after an omission and conflicts with the site, confirm that key in its component file. Grants are compared by effective actions. Removing an explicit `[]` later cannot revive old grants.
3. **Apply the change.** Use `up` for existing Dev sites and retain the site's `component-env.json`. For managed Prod, [choose the update by scope](../windows/external.md#win11-ops). Stop and start keep the installed release. Rollback restores the prior version's settings. Web-only proxy sites may omit a direct API mapping. Before rebuilding Web, recover all branding and artwork. Supply any missing fields when prompted. A file of comments cannot restore branding. Explicitly blank subtitles are valid.

## Before upgrading Python

Deploy the matching backend, launchers, templates and images together. An older backend can interpret omitted permission mode as legacy. Compare [effective actions by role](permissions.md) and back up the previous settings, private files and bindings before replacement.

**Restrict the [complete method and path list](../../backend-python/README.md#anonymous-routes) first.** Scheduling, PLC facts and observation (including energy) are enabled by manifest. Old false or absent switches and missing or stale targets no longer isolate anonymous scheduling reads and writes, acquisition browsing, capabilities and reports, or public observation and energy reads. Restrict callers by network or gateway and prevent direct access, or disable the corresponding manifest. If isolation cannot be guaranteed, stop the upgrade.

All business traffic including automatic reports uses the main application connection. Pause writers and verify instance, schema, least privilege, Shanghai time, required structure and source registrations independently. Test reads before authorizing writes. To roll back, stop writes, reconcile outcomes and restore matching code, scripts, images, permissions, settings and bindings before retesting. Never replay an uncertain write or change databases to resolve it.

## Compose project names

New Dev uses `aiis-ics-arch-dev`. Standalone databases use `aiis-ics-arch-database-only-bind` or `aiis-ics-arch-database-only-volume`. See [Dev tasks and rounds](dev.md) and [storage exclusion](storage.md). Single-site Prod uses `aiis-ics-arch-prod`. Append `-db` for a new private database. Keep existing random, fixed and custom names, explicit `-p` workflows, managed Prod and standalone packages on their original entry points. Never rename to take ownership.

Only Dev `create` and single-site Prod `prepare` accept `--task ARCH-PW-NNN` (001–999) and an optional `--round NN` (01–99). For example, `--task ARCH-PW-026 --round 01` on Prod yields `aiis-ics-arch-prod-pw026-01`. Rounds do not increment automatically. Keep the ARCH-PW-018 registration, UUID, network and mount intact. Check [manual ownership](storage.md#manual-compose-before-first-build-and-startup) before using Compose.

## Files by workflow

| Entry | Runtime environment files | Services |
| --- | --- | --- |
| [Docker Dev](dev.md) for both pairs | Use the component files above for `.env.dev` | The launcher generates `db.env` and `app.env` and initializes the development database on first creation. |
| [Single-site Prod setup (ts or js)](windows.md) | `SITE/compose.env` generated by `init-db.mjs prepare ts SITE` | New empty instance only. Supply an administrator password before `init`. No random fallback. |
| [Manual Python + TS Prod](../python-typescript/README.md) | [`python-typescript/.env.prod`](../python-typescript/.env.prod.example) → `PW_ENV_FILE` → private [`app.env`](../python-typescript/app.env.example) | For an existing database-only network set `PW_DB_NETWORK` and use the [private overlay](../docker-compose.app-private.yml). Keep the original database. |
| Managed external MySQL on [Windows](../windows/external.md) or [Linux](linux-prod.md) | Use the component files above for `.env.prod` | The installer prompts for credentials and generates the runtime configuration. Use `attach` for an initialized database on a new host. |
| `database-only.mjs` | `runtime/platform-world/database-only/db.env` | Managed database on loopback port 3307 by default. Keep the existing registration for bind mounts. |
| `docker-compose.database-only.yml` | `PW_DB_ENV_FILE` → `db.env` (legacy bare Compose still defaults to `../backend-python/.env`, so check for users before cleanup) | MySQL only, with the independent volume `aiis-ics-arch-database-only_mysql_data`. |
| `docker-compose.database-only.yml` + [private](../docker-compose.database-only.private.yml) | `db.env` | Private network for fresh installations, no published database port. The [legacy port mapping](../docker-compose.database-only.prod.yml) is unsuitable for first initialization. |
| `python-javascript/docker-compose.prod.yml` | [`PW_ENV_FILE`](../python-javascript/.env.prod.example) | Python and Nginx with prebuilt JS dist. Same first initialization as TS. |

## Precedence and activation

Keep secrets in private files outside version control. Stop on missing credentials or a target mismatch. Relative paths below start at `platform-world/deployment/` unless specified.

| Input | What wins and when |
| --- | --- |
| Python source | Copy [the example](../../backend-python/.env.example) only if `../backend-python/.env` is absent. Set MySQL host, port, schema, application credentials and JWT key. Exported settings override file values, including empty overrides. Supply required values explicitly and restart the process. |
| [C# business source](../../backend-csharp/README.md) | Set protected `SharedDev` values in dedicated User Secrets only. Reject conflicting overrides. Match database, account and UUID. Use VerifyFull with a trusted CA for external hosts. API stays on `127.0.0.1:18108`. For ordinary settings use CLI, environment, Secrets, development JSON then base JSON in descending order. Restart after edits. |
| TS / JS standard Vite | Set public values in the frontend directory. Process environment wins over mode-specific files, then generic `.env` files (.local wins within a level). Empty values can mask defaults. Verify proxy and API path before restarting dev or rebuilding dist. Use the dedicated C# launcher instructions for isolated input. |
| [Docker Dev](dev.md) | Defaults for new sites `0.0.0.0`, Python/TS `8000/5191`, C#/JS `18108/5190`. Trusted LAN only. Use `127.0.0.1` for local access. |
| [Independent database](storage.md) | Manager generates database settings at creation. Never edit those to reset an existing account. In legacy base Compose a missing or empty `PW_DB_ENV_FILE` selects the backend file and `MYSQL_HOST_PORT` defaults to 3307. Supply explicit private paths for approved new manual setups. Private overlays clear inherited env_file. |
| Single-site and manual Python Prod | Operator checks generated `compose.env`, `db.env` and `app.env` or supplies the pair's private `.env.prod` for manual Compose. Shell values override `--env-file` interpolation. Clear conflicts. Missing or empty `PW_ENV_FILE` fails. The backend reads the referenced file mounted at `/app/.env`. Apply through the site's update process and verify after recreation. |
| Managed external MySQL | The installer targets `pw_ics` with `pw_ics_app` for applications and `pw_ics_mig` for maintenance. Operator supplies credentials interactively. Installer writes private Python `app.env` or C# `runtime.json`. Deploy or update using the site's guide. Endpoint keys come from each component’s optional `.env.prod`, independently of shell. New loopback Web/API ports are `18081/18108` for Python and `18082/18109` for C#. Blank bindings fail. Missing file retains prior ports. Both pairs retain omitted bindings. Review [role inputs](permissions.md) separately. |

Never put credentials in `VITE_*`.

## Initial administrator

**First Dev setup.** During `create`, the selected backend's `.env.dev` supplies both fields below if either is active there. A missing password is never taken from another file. Only when both keys are absent does the launcher fall back to `deployment/.env.dev`. A blank username defaults to `admin`. Use 3–20 English letters, digits, underscores, dots or hyphens. Passwords must include English letters and digits and fit 12–20 characters and at most 72 UTF-8 bytes.

Single-site Prod `init` reads these fields from the site's `compose.env`. For managed Win11 with external MySQL, `external.ps1 init-db` prompts for the administrator password. Use distinct application credentials per site and keep them separate from MySQL accounts.

```dotenv
ADMIN_BOOTSTRAP_USERNAME=admin
ADMIN_BOOTSTRAP_PASSWORD=
```

Use one `KEY=value` per line. Surround the entire value with single quotes to pass `$` or `#` literally. Avoid duplicate keys, whitespace, inline comments, escapes, embedded quotes and backticks. Never reference these keys in other settings. Restrict the file to its owner (`chmod 600` on Mac/Linux, private ACL on Windows). Never commit or dump `docker compose config --environment`. Plaintext remains locally readable until cleared. Clear the password immediately after setup and change it at first login. Scripts leave the input file intact. Daily operations, pair switches and editing or removing these keys never create or reset users. Pair-specific `.env.prod`, shell variables and other sites supply no fallback. Managed installations still prompt for credentials.

Dev generates a random password only when absent or blank at creation. Read `runtime/platform-world/dev/initial-admin.txt` privately. Explicit passwords create no copy. Single-site Prod refuses a missing or blank password. For source use [bootstrap-users](database-only.md#host-source-development-with-database-only) separately.

Docker builds, lifecycle operations and database writes require separately approved runtime scope.

The Python Dev image uses `Dockerfile.dev.dockerignore` to admit only Dockerfile.dev, pyproject.toml and uv.lock. Compose mounts source read-only and runs `run.py` with the image’s virtual environment. Python Prod and the Python maintenance image for both pairs use `backend-python/Dockerfile`, the adjacent `.dockerignore` and `main.py`. PyInstaller also uses `main.py`.

# Initialization and Local Verification

**Platform World deployment guides**

Chinese version: [中文](README.zh-CN.md)

| Goal | First use | Existing installation |
| --- | --- | --- |
| Prepare a machine | [Install tools](docs/install.md) | [Check sources and proxies](docs/sources.md) |
| Docker Dev on Mac, Win11 or Linux | [Create an isolated site](docs/dev.md#first-start) | [Start, switch or stop](docs/dev.md#daily-use) · [Linux Desktop login recovery](linux-dev.md#linux-desktop-login-recovery) |
| Host source | [Choose external or local MySQL](docs/database-only.md) | [Check storage](docs/storage.md) and reuse the configured database |
| Source MySQL maintenance | [Prerequisites and Mac empty-schema results](../docs/python-typescript-operations.md#source-mysql-maintenance) | [Status and maintenance commands](#mysql-maintenance) |
| Production | [Choose host, database and package](docs/prod.md) | [Return to the original installer](docs/prod.md) |
| Win11 with external MySQL | [Initialize or attach](windows/external.md) | [Daily commands](windows/external.md#win11-ops) · [Field notes from two Win11 sites](docs/troubleshooting.md#win11-external) |
| Check a change | [Current and legacy paths](docs/configuration.md#env-paths) · [Permissions](docs/permissions.md) | [Troubleshooting](docs/troubleshooting.md) |

If ownership, mount, UUID, version or port differs, stop. Preserve the original site. Never reinitialize to repair it. Dev shares its unpublished MySQL between pairs in turn. Source and production select databases independently. Sign in again after switching. Verify the actual project name, exposure and readiness on each host.

> **Use Docker Dev only on a trusted LAN.** Vite source and the API are published on all IPv4 interfaces (`0.0.0.0`) by default. Restrict firewall sources and prevent public access. For local use only, set `DEV_BIND_IP=127.0.0.1` in `platform-world/backend-python/.env.dev` or `platform-world/backend-csharp/.env.dev` for the selected pair before startup or upgrade.

Docker Dev accepts Mac, Windows 11 and Linux Desktop or native Linux Engine. [Prepare images separately](docs/sources.md) before setup. Linux Desktop support applies only to Dev.

<a id="mysql-maintenance"></a>
## Source MySQL maintenance

Prepare the backend uv environment and `MYSQL_*` connection settings using the [operations guide](../docs/python-typescript-operations.md#source-mysql-maintenance). In `platform-world/deployment/`, choose one command. All three invoke the same Python tool. The `status` action connects to the target for a read-only check.

| Mac / Linux | Windows PowerShell | Hosts with Node.js |
|---|---|---|
| [`./db.sh status`](db.sh) | [`.\db.ps1 status`](db.ps1) | [`node db.mjs status`](db.mjs) |

One isolated empty schema was initialized on Mac. Replace `status` only with an approved action. Use `init` for an empty schema, `upgrade` for a supported upgrade or `bootstrap-users` for the first administrator. Full native Windows initialization remains deferred. Keep using the respective installers for first-time Docker Dev and managed Prod setup.

## Deployment combinations

The operations entry has separate evidence. Python + TS and Python + JS were rehearsed separately on Mac. Both C# combinations await PowerShell, the application and Python maintenance images and matching manifests for runtime checks. Windows field verification of the unified operations entry remains open. The Win11 guide covers two Python + TS deployments through the separate external MySQL entry. Standalone delivery uses external MySQL with approved Python Alembic migrations only.

| Combination | Support status | Compose entry |
| --- | --- | --- |
| `python-typescript` | [Local Docker checks](#python-and-typescript) | [dev](python-typescript/docker-compose.dev.yml), [prod](python-typescript/docker-compose.prod.yml), [standalone](standalone/python-typescript/compose.yml) |
| `csharp-javascript` | Accepted isolated Linux ARM64 rehearsal. Windows x64 native ZIP cross-built and checked only | [dev](csharp-javascript/docker-compose.dev.yml), [prod](csharp-javascript/docker-compose.prod.yml), [native ZIP](docs/windows-csharp.md) |
| `python-javascript` | [Host development and compatible production](python-javascript/README.md) | [Prod](python-javascript/docker-compose.prod.yml), [standalone](standalone/python-javascript/compose.yml) |
| `csharp-typescript` | Frontend build and static orchestration checked. Combined runtime pending | [Operations](windows/README.md) |

| Entry | Compose files in load order |
| --- | --- |
| [Docker Dev](docs/dev.md) | On Mac, Win11 and Linux, `dev.sh` and `dev.ps1` call `dev.mjs`, also available directly via Node. [docker-compose.dev.yml](docker-compose.dev.yml) → storage (skip for legacy sites) → the Dev file above for Python + TS or C# + JS when running the app. |
| [Managed database-only](docs/database-only.md) | `database-only.mjs` loads [docker-compose.database-only.yml](docker-compose.database-only.yml) → [docker-compose.database-only.bind.yml](docker-compose.database-only.bind.yml) (dedicated environment and loopback port for both storage modes) → storage. |
| [Storage for both entries](docs/storage.md) | Choose either [docker-compose.bind.yml](docker-compose.bind.yml) (verified directory, no automatic creation) or [docker-compose.volume.yml](docker-compose.volume.yml) (registered external volume). Append [docker-compose.bind-case.yml](docker-compose.bind-case.yml) for the MySQL command and label only on sites registered under the new bind policy. |
| [Legacy database](docs/database-only.md#restart-an-existing-mysql-database) | Use the database-only base file alone for status, start and stop of the verified legacy container. |
| [Production database](docs/prod.md) | Database-only base → [docker-compose.database-only.private.yml](docker-compose.database-only.private.yml) (private network, no published ports) or [docker-compose.database-only.prod.yml](docker-compose.database-only.prod.yml) (configured host port). After `database-only.prod`, the manual Python + TS PowerShell example adds `db-only.yml` to clear the MySQL port mapping and use an internal network. |
| [Manual Python Prod](docs/prod.md) | Combination’s Prod file → [docker-compose.app-private.yml](docker-compose.app-private.yml) to join the private database network. The Python + TS PowerShell example uses its generated `app-network.yml` instead of app-private. |
| [Managed Windows](windows/README.md) | Database-only base → `database-only.prod` → `windows/database.yml` (internal network, no published MySQL ports) → `windows/database-tls.yml` if `s.tls` is set. Python app → combination’s Prod file → app-private → `windows/application.yml` → optional port override. The build manifest stays unchanged. |
| [Linux with external MySQL](docs/prod.md) | `linux-prod.sh` calls `windows/external.mjs`. Skip local database files. |

## Python and TypeScript

For manual Python + TS Prod on Mac Docker Desktop with a registered local database-only bind, [verify the mount and loopback publication](python-typescript/README.md#mac-with-an-existing-migrated-database-only-bind). Source uses `127.0.0.1:3307`. Change only the private `app.env` endpoint to `host.docker.internal:3307` for manual Mac Prod. Internal deployments keep `mysql:3306`. With app-private applied, pass the dual-network read-only probe before startup and a separate login. Stop on mismatch or denial.

Use host source for daily development. Choose one workflow below before running commands. Clients using the same Python service share business data. Browser sessions remain separate per origin.

### Host source and shared development database

[First setup, daily startup and existing database upgrades](../docs/python-typescript-development.md). Browser `5191` → Python `8000` → development MySQL `3307`. Reuse a ready database.

### Docker development

[Docker Dev guide](docs/dev.md)

### Production and standalone delivery

[Production and standalone delivery](docs/prod.md#production-and-standalone-delivery)

## Python + JavaScript compatibility

Use [host source](docs/database-only.md#host-source-development-with-database-only) for development or [the compatibility guide](python-javascript/README.md) for production. The separate Python + JS Docker Dev stack has retired. Keep existing sites on their original version with their configuration and data. Never attach their volumes to unified Dev.

## Section links

<a id="compose-project-names"></a>

[Compose project names](docs/configuration.md#compose-project-names)

<a id="manual-compose-before-first-build-and-startup"></a>

[Manual Compose before first build and startup](docs/storage.md#manual-compose-before-first-build-and-startup)

<a id="before-upgrading-python"></a>

[Before upgrading Python](docs/configuration.md#before-upgrading-python)

<a id="command-working-directory"></a>

[Command working directory](docs/database-only.md#command-working-directory)

<a id="optional-factsbusiness-integrations"></a>

[Optional facts/business integrations](docs/database-only.md#optional-factsbusiness-integrations)

<a id="manual-test-order"></a>

[Manual test order](docs/database-only.md#manual-test-order)

<a id="prerequisites"></a>

[Prerequisites](docs/database-only.md#prerequisites)

<a id="sequence"></a>

[Sequence](docs/database-only.md#sequence)

<a id="host-source-development-with-database-only"></a>

[Host-source development with database-only](docs/database-only.md#host-source-development-with-database-only)

<a id="restart-an-existing-mysql-database"></a>

[Restart an existing MySQL database](docs/database-only.md#restart-an-existing-mysql-database)

<a id="single-host-deployment"></a>

[Single-host deployment](docs/prod.md#single-host-deployment)

<a id="standalone-delivery"></a>

[Standalone delivery](python-javascript/README.md#standalone-delivery)

<a id="build-and-reuse"></a>

[Build and reuse](python-javascript/README.md#build-and-reuse)

<a id="assemble-the-site-directory"></a>

[Assemble the site directory](python-javascript/README.md#assemble-the-site-directory)

<a id="offline-operation-after-approval"></a>

[Offline operation after approval](python-javascript/README.md#offline-operation-after-approval)

<a id="manifest-and-updates"></a>

[Manifest and updates](python-javascript/README.md#manifest-and-updates)

<a id="operations-and-evidence"></a>

[Operations and evidence](python-javascript/README.md#operations-and-evidence)

The 12 guide pairs moved to `docs/`. For old bookmarks, prefix the filename with `docs/` and keep the section fragment. Run commands in the directories specified by each guide.

Maintainers can find these tests relative to the deployment root

- `tests/bootstrap.test.mjs`
- `tests/dev.test.mjs`
- `tests/sources.test.mjs`

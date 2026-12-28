# Choose a production workflow

[中文](prod.zh-CN.md) · [Deployment](../README.md) · [Configuration](configuration.md) · [Troubleshooting](troubleshooting.md)

For an existing site, identify the original release, installer, database and private files first. Return to that guide for daily start, stop and updates. Never repeat initialization. For a new site choose one row. Read [upgrade checks](configuration.md#before-upgrading-python) before exposing Python.

| Host and database | Workflow |
| --- | --- |
| Linux shell or Windows 11 PowerShell, external MySQL | [Linux](linux-prod.md) or [Windows](../windows/external.md), Python + TS or C# + JS. On a new host with a fully initialized external database, go directly to `attach` to verify the approved UUID and active administrator. Only for an approved new empty target, run `check` first, then `init-db` with DBA assistance. Stop if initialization was interrupted or ownership is unclear. Deploy and start the chosen application. |
| Windows, dedicated new MySQL | [Single-site Python with TS or JS](windows.md) or [managed installation](../windows/README.md). Keep their credentials and procedures separate. For a managed time-shared installation see [shared](../windows/shared.md). |
| Mac Docker Desktop with a registered bind | [Manual Python + TS](../python-typescript/README.md#mac-with-an-existing-migrated-database-only-bind). Confirm the original mount and probe both networks before startup. |
| Existing database or packaged site | [C# + JS Compose](../csharp-javascript/README.md), [Windows x64 native ZIP](windows-csharp.md), [TS offline](../standalone/python-typescript/README.md) or [JS compatibility](../python-javascript/README.md#standalone-delivery). Use the matching artifact and runtime configuration. |

Start in `platform-world/deployment/` unless the guide specifies the package directory. Confirm health, expected ports, login and an authorized sample. Stop on mismatch. Freeze writes and reconcile unknown outcomes before rollback.

## Single-host deployment

Choose TS or JS in the [Windows guide](windows.md). Prepare configuration, build, verify the MySQL UUID, initialize, start and sign in. Both production files use the [private application network](../docker-compose.app-private.yml). The old JS fixed `.env.docker.prod` mount, public port 8000 and direct Alembic command have been retired from this procedure. Do not apply the new files directly to an existing installation.

For a DBA-led manual installation see the [detailed TS procedure](../python-typescript/README.md#production). Choose one path only.

## Production and standalone delivery

| Available environment | Guide | Default entry |
| --- | --- | --- |
| Fresh dedicated Windows instance | [Windows installation and daily operations · Python + TS / JS](windows.md) | Web `127.0.0.1:18081` |
| Delivery folder outside the checkout | [Package, transfer and start offline](../standalone/python-typescript/README.md) | Only Web at `127.0.0.1:18080` |
| Running installation | [Routine checks, troubleshooting and rollback](../../docs/python-typescript-operations.md) | Actual published ports |

Python + TS Docker development, production and standalone packages have had isolated local startup checks. Verify the selected release, target host, native Nginx, IIS and site recovery separately.

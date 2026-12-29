# PW storage, compatibility and recovery

**Database-only configuration.** For an approved new site use the manager’s private `db.env` or the dedicated private overlay. The base Compose file retains its historical `../backend-python/.env` fallback for existing unmanaged sites only. For separate bare-template provisioning set `PW_DB_ENV_FILE` to an absolute private `db.env` path in the Compose interpolation environment. Include only MySQL initialization values (database, root password, approved app user/password if needed) and TZ. Never pass JWTs or the Python example. Bind, private and legacy prod overlays reset env_file and select explicit database values. A missing root password never authorizes creation. Preserve old containers, mounts and credentials and use their original start command.

[中文](storage.zh-CN.md) · [Installation](install.md) · [Chinese and official sources](sources.md) · [Version policy](../mysql-policy.json)

## Manual Compose before first build and startup

Serialize operations. Preparing files does not check Docker. Repeat these checks before the first build and before up.

1. Confirm the destination with `docker context show`. With the actual flags inspect name, containers, networks, volumes, mounts, ports and images in `docker compose … config --format json` privately. Never share rendered secrets. Match name against the original COMPOSE_PROJECT_NAME or registered -p and rule out shell overrides.
2. Run `docker ps -a`, `docker network ls` and `docker volume ls` with `--filter label=com.docker.compose.project=PROJECT`, then without filters to catch unlabelled names, stopped containers and orphan volumes. Check dedicated tags with `docker image ls`. Cover both the application and any new database project. Verify exclusive ports and directories.
3. Reuse only registered dependencies and verified outputs of this operation. Raw Compose lacks controller safeguards. Stop on conflict, failed checks or uncertain ownership. Use the original site or a separately isolated round. Never clean up, overwrite or fall back to random names.

## First choice and inspection

New Dev and database-only sites on all three platforms default to bind. Optionally append `--storage bind` to create. Only new binds initialize with `--lower-case-table-names=1` and retain it across starts, switches and rebuilds. Use lowercase table names. Column collations still govern value comparisons. Ordinary Mac storage needs no separate disk image. The launcher probes sharing, exclusive creation, case behavior, space and mysql user access on the same filesystem. Reserve each directory for one instance. Never use a host mysqld or another engine on it. Site and directory locks and overlap checks cannot prevent external writes that bypass the launcher. Host and guest file locks may be independent. Investigate active operations before handling a stale .lock.

Fix failed sharing or permission probes first. Only on a confirmed empty new site can you instead choose `node dev.mjs create python-ts --storage volume`, `node dev.mjs create csharp-js --storage volume` or `node database-only.mjs create 3307 --storage volume`. No automatic fallback occurs. The project owns PROJECT_mysql_data in Docker. Both modes mount /var/lib/mysql. Back up the volume separately. A repository copy omits its data.

Inspect your registration from the deployment directory. For database-only replace dev with database-only. Verify project identity before substituting its name for PROJECT. Only for volume mode substitute the registered name for VOLUME in the last command.

```sh
node -e "const {project,mode,data,uuid,lowerCaseTableNames}=require('../../runtime/platform-world/dev/storage.json'); console.log({project,mode,data,uuid,lowerCaseTableNames})"
docker inspect --format '{{json .Mounts}}' PROJECT-mysql
docker volume inspect --format '{{.Name}}' VOLUME
```

Compare registration, actual mount, startup arguments, UUID, network and SQL values. Older bind registrations without mode follow the original checks. Legacy Dev volumes, original Compose, external databases and explicit volumes retain their original arguments. Never rewrite registration, change case settings or interchange physical data directories between 0 and 1. Restart a new bind only with its original directory, identity and policy. The older rehearsal below requires 0 and a case-sensitive path and cannot be used for 1. Cross-mode recovery and migration require separate approval.

## Select an entry point

Run from `platform-world/deployment`. Use Node 22.19.0, pnpm 11.11.0, Git and Docker Compose 2.24.4+ or v5. Use Docker Desktop Linux containers with desktop-linux on Mac and Windows 11, PowerShell 7.4+ on Windows, and local default Engine on Linux including Debian-based Fangde. Builds default to Chinese mirrors. Select PW_SOURCE=official in the current shell if needed. Docker Hub follows engine settings. Keep lockfiles and integrity checks. Keep source and storage options out of application env files.

| Entry | First and routine use |
| --- | --- |
| [Python-TS source](../../docs/python-typescript-development.md) | node sources.mjs install python-ts uses the uv and pnpm locks. Configure an independent DB application account and start as documented. |
| [C#-JS source](../../backend-csharp/README.md) | node sources.mjs install csharp-js. Use the project .NET SDK, separate secrets, verified TLS, client origin and approved access mode. |
| [Python-TS Dev](dev.md) | node dev.mjs create python-ts starts with a private MySQL and no published DB port. |
| [C#-JS Dev](dev.md) | node dev.mjs create csharp-js uses Python for initialization too. Choose one create command. |
| [Python-TS Prod](linux-prod.md) | On a new host with a fully initialized external database, go directly to `attach` to verify the approved UUID and active administrator. Only for an approved new empty target, run `check` first, then `init-db` with DBA assistance. Stop if initialization was interrupted or ownership is unclear. Deploy and start at the site. |
| [C#-JS Prod](../windows/external.md) | Take turns on the same external DB. Check CA, SAN, origin and grants. Windows and Linux support separate updates for either pair. |
| [Windows x64 Native Prod](windows-csharp.md) | Keep the self-contained ZIP, same-origin web and external settings. Drain and stop the old process before starting a verified version. Restore the prior folder and configuration on failure. |
| database-only | For a confirmed new site and free port, run node database-only.mjs create 3307. It creates a project named by storage mode, empty schema and local root, binding only to 127.0.0.1. The DBA must provision separate source-restricted migration and application accounts. |

Stop source processes with Ctrl+C. Reinstall from locks or restore verified source. Use `node dev.mjs switch csharp-js` or `switch python-ts`, `node dev.mjs stop`, `node dev.mjs up python-ts` and `node dev.mjs rebuild csharp-js` as applicable. For database-only use `node database-only.mjs status`, `stop`, `up` or `rebuild`. Verify storage.json, actual bind source or volume, UUID, ports and a known record. Drain Prod writes before update-web, update-backend or rollback. Verify direct API, anonymous rejection, login, branding, grants and records. Rollback restores the previous application pair without downgrading MySQL. Sign in after switching and reconcile uncertain writes first.

## Persistent resources

Paths below are relative to runtime/platform-world at the repository root. Restrict directories to the operator and store encrypted backups independently. Delete only after retirement, restore testing and separate authorization.

| Resource | Creation, access and retention |
| --- | --- |
| dev/mysql and database-only/mysql | Separate full /var/lib/mysql mounts. Only the corresponding mysqld writes. No sharing, links or cross-version mounts. |
| db.env and storage.json under each site | Launcher-managed private settings. Keep image ID, platform, network, UUID and credentials. DBA access uses the local container socket. Applications must never use root. |
| Dev app.env, identity.txt, ready, pair, initial-admin.txt (random password only), migration.jsonl, ca.pem and csharp-keys.json | Managed at setup and switch. Mount application settings and CA read-only. Rotate the initial password. Retain the -tls volume for private keys and the project's C# settings, logs, Python logs and migration evidence volumes. Keep data, keys, network and accounts together. |
| Source and Prod | Keep local .env, User Secrets and logs private. External sites use ~/.local/share/aiis/pw-external on Linux or %LOCALAPPDATA%/AIIS/PW-External on Windows. external.json records current and previous versions by pair. Keep assets, settings and source digests per version. APIs read private settings and write logs or dedicated log volumes. Preserve existing upload locations and ACLs. Keep private and writable logs outside native ZIPs. The DBA owns external database files. |

Caches, node_modules and .venv are rebuildable. Keep secrets outside Git, image contexts, ZIPs, frontends and routine logs. Git ignore cannot protect a deleted checkout or git clean -fdx. Never use down -v. Keep legacy .local/pw-dev together with its original volumes and use up. Follow the [original Compose restart procedure](database-only.md#restart-an-existing-mysql-database) only for unmanaged legacy named-volume database-only installations. Never use create on old sites, copy credentials implicitly or adopt an empty directory.

Keep legacy Dev runtime.json and ca.pem in the original cs_private volume. The launcher checks identity, account, CA and both keys before switching to C#. Restore missing state from a trusted backup while preserving the current pair. A legacy site that never configured C# needs separately authorized first provisioning. Keep csharp-keys.json for new sites. Never regenerate missing keys to bypass checks.

After initialization both new and legacy Dev require their original MySQL container, image, private network, TLS volume and data mount (registered bind or named volume). The launcher uses Compose start on the verified container. A missing container, foreign volume owner, linked site, mismatched network, identity, certificate, credentials or JWT key blocks startup. Preserve the active pair. Stop the conflicting writer using its own approved procedure and restore the original objects and private files from verified backups. If anything is missing, request a separate recovery review before resuming. Do not run Compose up to replace a missing container.

### Control and recovery for existing sites

Dev stop, status and logs and database-only stop and status verify local identity and actual objects before operating by container ID. Dev status reports service names, state and health. Database-only status reports state and, while running, SQL verification and health when verified, without printing the database name. Logs show the last 50 lines from each application, or MySQL when no application exists. Restrict access to sensitive logs. Diagnostics and shutdown remain available when health, disk capacity or application settings fail if ownership is established. A fresh bind registration is pending until it receives a UUID. Only verified diagnostics and shutdown are available in that state. Never edit registration to bypass a check.

For a new managed site, run `node database-only.mjs create [PORT] [--storage volume|bind] [--database NAME]`. The defaults are 3307, bind and `aiis_ics_architecture`. For example, `node database-only.mjs create 3307 --database plant_demo` initializes only that empty business schema. Options can appear in either order, once each. Use 1–64 lowercase ASCII letters, digits or underscores, starting with a letter. Do not use `mysql`, `sys`, `information_schema` or `performance_schema`. Shell history may retain the name. Review grants separately because underscores can act as wildcards.

Only create accepts the name. The launcher checks `db.env` against `storage.json`, the rendered model when applicable and the actual container. Older managed records without a name accept only the default, without backfill. Keep the compatible launcher for custom names. Do not edit records or use it to adopt unmanaged Compose sites. No import, rename or application switch occurs.

Status and stop never start MySQL. A stopped instance has no SQL verification. For running instances the launcher checks the selected database and UUID over the local socket. Failed checks block readiness and pending registration cannot be resumed by up or rebuild. A failed preflight leaves a running instance alone. Explicit stop or failed verification after a new start can still request a normal stop by verified ID when SQL is unavailable. Verification and shutdown are reported separately. On identity conflicts or unconfirmed shutdown, inspect manually without forcing a stop or retrying automatically.

Up starts the original container. Rebuild checks the original object, configuration, network, sole mount and loopback port before replacing the container. It preserves the directory, port and UUID. Drain writes and back up first, then check the actual port, UUID and a known record. Plan port changes and credential rotation separately. Direct edits to db.env block control. Stop on missing containers, linked or missing private files, identity conflicts or unexpected mounts. Check trusted registration and verified backups, then restore the original private files, permissions and objects before retrying. When ownership is uncertain, an authorized operator must independently verify the container ID and mount. Never guess a project name, run down -v or raw up, rewrite UUIDs or repeat initialization.

## Compatibility and failure handling

For an already registered standalone bind site, the manager also recognizes `aiis-ics-arch-database-only-bind`. New sites default to this name. Explicit `--storage volume` uses `aiis-ics-arch-database-only-volume` with exclusive external volume `aiis-ics-arch-database-only-volume_mysql_data`. Both share runtime/platform-world/database-only and its lock. Stopping or changing ports cannot enable a second create. Stop on occupied ports. Existing random names follow their registrations. Later commands reject storage options. Keep the legacy volume project `aiis-ics-arch-database-only` stopped when sharing port 3307. Check the registration with `node database-only.mjs status`, then use `node database-only.mjs up` or `node database-only.mjs stop`. Never rename containers or edit registrations individually.

- Managed images use exactly mysql:8.4.6. Tests check raw Compose literals. The external baseline is 8.0.45. A connection proves authentication only. Verify PyMySQL, aiomysql and C# MySql.Data authentication, TLS and grants without assuming legacy plugins. The 8.x runtime check starts at 8.0.17 for utf8mb4_0900_bin. Review JSON, enforced CHECK, generated columns and indexes per module. Use strict SQL mode, consistent lowercase table names and Shanghai +08:00 sessions. Individual patches remain subject to testing.
- The authorized empty-schema entry is `python main.py --maintenance schema` in the maintenance image, called by Dev setup or external init-db. Direct Alembic bypasses the helper. Full empty initialization requires at least 8.0.29 for [CREATE TRIGGER IF NOT EXISTS](https://dev.mysql.com/doc/relnotes/mysql/8.0/en/news-8-0-29.html). Versions 8.0.17–28 cannot run that chain. Audit pending upgrades individually. Paths containing da6c32f8a701 require 8.0.29 too. Check UUID, schema, port, origin, partial_revokes=0 and binary log policy. Lock and revoke the migrator after use, retaining only required definer grants per [DBA instructions](../windows/external.md). Runtime checks remain module-specific.
- Confirm file sharing, case sensitivity, locking, UID/GID and write access. Use 0700 or Windows ACLs restricted to the owner, SYSTEM and Administrators. The 1 GiB floor excludes growth and three copies. New bind probes accept either verified case behavior on Mac. Verify Windows 11 and Fangde separately. Never use chmod 777 or an empty fallback volume.
- For missing directories, conflicting state, wrong identity, occupied volumes or insufficient space, stop that project, preserve evidence and recover original network, image, credentials, grants and path. Fix mounts or capacity before rechecking. Following interruptions inspect committed revisions and triggers with the DBA. Never retry uncertain writes or overwrite a target.

## Phase one synthetic rehearsal only

Real migrations require separate approval after phase one acceptance. On an authorized Mac use a fresh, case-sensitive .local/ARCH-PW-009/case directory and a reviewed Python maintenance image. Use the backend uv interpreter from deployment. Replace IMAGE with its full sha256 ID and SOURCE with the basename printed by the first step. Repeat independently with the dev layout.

```sh
python -B python-typescript/verify_empty_mysql.py --role dev --image IMAGE --scenario success --layout database-only
python -B python-typescript/rehearse_storage.py preflight SOURCE SOURCE-bind
python -B python-typescript/rehearse_storage.py rehearse SOURCE SOURCE-bind
```

If engine pools are exhausted, reserve a free test subnet before passing `--subnet 10.246.94.0/24` or `--subnet 10.246.95.0/24`. Reserve 10.246.103.0/24 for Dev web. Unexpected options, failed steps, missing private state or UUID mismatches block startup. Verify registration and recover trusted backups. Never fabricate completed steps.

Only registered stopped 8.4.6 samples qualify. Review the redacted inventory. Check exclusive use and clean exit, take a cold backup, verify the digest and restore independently. Compare UUID, version, schema, indexes, counts, checksums, accounts, grants, trigger definers and time zone. Use only the registered internal network with no published port. Test restore and candidate with super_read_only. Verify anonymous rejection, admin login, Plan fields and timestamps through the application account, repeat the fingerprint, stop the candidate and recheck the original mount. Keep original volume, private, cold.tar, cold.sha256 and registration on failure. After diagnosis use a fresh suffix such as SOURCE-bind2. If writes occurred or their outcome is unknown, isolate both copies, reconcile keys, commit times and logs, establish authority and obtain a new recovery decision before switching. For a new UUID after logical restore, verify identity, accounts, certificates, definers, data and network before separately approved registration. This tool never opens a writable candidate or migrates real installations.

[Deployment](../README.md)

## Linux Desktop recovery registration

[Login recovery](../linux-dev.md#linux-desktop-login-recovery) uses original named volumes only. Preserve the private `runtime/platform-world/dev/` under the original checkout, owned by the original user with directories 700 and files 600. Protect mode, intent and identity fingerprints in `recovery.json` and the Shanghai timestamp, stage, started services and guidance in `recovery-result.json`. Disabling retains records. The per-site login item lives under autostart in the user XDG configuration directory.

Routine Dev starts and stops tolerate an engine ID change alone and retain the original registration. Only first enrollment, explicit recovery or login recovery refreshes it after a change. User socket, platform, all three containers and images, private network, mounts, ports, exclusive volume token, TLS pair and stored UUID must match. After MySQL health, online UUID, version and mount checks, it backs up to `engine.previous.json` and atomically replaces `engine.json`. Interruption between registrations requires manual review. Never edit registration, restore an old ID blindly, remove volumes or repeat create. Before reverting code run `node dev.mjs recovery disable` and preserve verified records, backups, containers and data.

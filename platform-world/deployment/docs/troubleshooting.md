# Where to stop and what to check

[中文](troubleshooting.zh-CN.md) · [Deployment](../README.md) · [Configuration](configuration.md) · [Storage](storage.md)

Record the stage, exit code and redacted error only. Never share full configurations, credentials, tokens or business records.

| Symptom | Check first and return to the guide |
| --- | --- |
| Dev engine unavailable | Check `docker context show` and start the original engine. Clear conflicting DOCKER_HOST, DOCKER_DEFAULT_PLATFORM, BUILDX_BUILDER and BUILDKIT_HOST. Avoid socket links and same-name sites on other engines. |
| Older Desktop | Desktop 4.8, Engine 20.10 and Buildx 0.8.2 await field tests. Compose ls alone cannot establish startup support. Check the docker driver, endpoint and platform with `docker buildx inspect desktop-linux` (default for native). If --builder, --load, --platform or Compose wait support is missing, request compatible tools and recheck. |
| Preparation failed | AUTH 401 only confirms an authentication challenge. Check DNS, certificates and proxy. Wait for 429 limits to clear, check permissions for 403 and sync for missing packages. Stop on digest, architecture or tag conflicts. Retry creation only before registration. If bind probing fails, a new site can select a dedicated volume. |
| Download fails | Check package source, proxy and engine registry separately. Resume [preparation](sources.md) only after verification. Never bypass checksums. |
| Port busy or LAN unavailable | Compare actual address and port with [Dev](dev.md) or [Prod](prod.md), then routing and firewall. Use a reachable host IP, never `0.0.0.0` in the browser. Stop if the port owner is unknown. |
| Project conflict | Match context, labels and stopped resources against [ownership checks](storage.md#manual-compose-before-first-build-and-startup). Never rename or take over. |
| Wrong or missing mount | Match the original directory or volume, UUID and version with [registration](storage.md). Stop before starting a replacement. |
| Database unready | Check [target](database-only.md), health, network, TLS, account and schema in order. Do not infer lost data from HTTP status. |
| Initialization interrupted | Preserve stage and migration evidence. Return to [Dev](dev.md) or the [original installer](prod.md). Do not repeat setup or delete volumes. |
| Login fails | Check [administrator creation](configuration.md#initial-administrator), API target and session. A 401 alone does not establish a missing user. |
| Access denied | Compare [page visibility and API actions](permissions.md) with the current role, then check database grants separately. Never grant broad access as a workaround. |

For [runtime operations](../../docs/python-typescript-operations.md), freeze writes on uncertainty. Require a verified target, approval, backup and rollback plan for recovery, migration or retirement. Avoid global cleanup and repeated retries.

<a id="win11-external"></a>
## Win11 · Two deployments with external MySQL

Both Win11 hosts used `6c8e078` with `external.ps1`, Python + TS Prod and native Windows MySQL 8.0.45. The field checks recorded 40 migration steps, revision `e4122104c101`, 77 tables and 3 triggers. These figures identify those installations only. Follow the applicable launcher for later releases. Routine operation needs no manual table count. Both deployments predate component-specific settings.

| Field observation | Next action |
|---|---|
| Domestic site · Python base image metadata timed out | Identify the failing domain. Docker Hub mirrors cover that registry only. Check uv on GHCR, Python packages and host pnpm separately. Where official sources are reachable, set `$env:PW_SOURCE = 'official'` in the current PowerShell session per the [source guide](sources.md). No global pnpm change is required. |
| Domestic site · Database ready, frontend `test:modules` failed | Dependency installation had passed. Inspect Windows paths and failing tests. Preserve the database and site. Follow [installation section 4](../windows/external.md) and resume at `deploy` only after confirming the pair is absent. |
| Domestic site · Local access succeeded, hotspot or LAN clients timed out | Compare the Web binding in `status` with the actual URL. Test Web `/api/v1/health` first. Access reportedly returned after a firewall profile adjustment. Use `Get-NetConnectionProfile` on each host to identify the active adapter. Check inbound profile, ports, allowed sources and hotspot isolation. Keep the firewall enabled and avoid copying another host’s network category. |
| Overseas site · Replacing an older Python + JS deployment | Inventory the old applications, occupied ports, database dependencies and rollback materials. Preserve existing business databases, accounts and data. Initialize only a verified empty target. New installations leave legacy records in place. |
| Overseas site · Command or `$mysqlBin` unavailable in a new window | Check `$PSVersionTable.PSVersion` in PowerShell 7.4+. After tool installation reopen the terminal, use `Get-Command mysql.exe` to check PATH or specify the actual full path again in this window. Verify the working directory and session variables. |
| Overseas site · Application connection verified, migrator still unprepared | `check` tests the application account. Follow the [two-window sequence in section 3](../windows/external.md) for temporary privileges, lock state and cleanup. Check for DDL and outstanding evidence first. Consider `bootstrap` only for an isolated admin creation failure. |

**Checks common to both sites**

- `host.docker.internal` is the container’s destination on the host. If `client` shows `localhost`, verify the TCP source and the account matched by `CURRENT_USER()`. Restrict the source per section 1. Never guess the address or broaden access to `%`.
- A created pair can show `false false` before startup. Follow the [daily commands](../windows/external.md#win11-ops), then verify running state, HTTP and login in order. Maintain [settings](configuration.md#env-paths) per host. The domestic site published branding and grants. The overseas site confirmed admin login. Verify supervisor and operator [pages and API actions](permissions.md) separately at each site. These records do not cover acquisition or device integration.

<a id="fangde"></a>
## Fangde V5 Linux Desktop field notes

The operator reported these results on a Linux Docker Desktop host (`desktop-linux`) running Python + TS with a named MySQL volume. See the [Fangde procedure](../linux-dev.md#settings-and-updates) for routine updates and post-reboot checks.

| Scenario | Field result |
|---|---|
| Original containers exited with code 255 after shutdown | After updating to `49b8d83`, the operator ran `node dev.mjs recover python-ts`. All three containers kept their IDs and returned to healthy status. |
| Routine stop, pull and startup | After `./dev.sh stop`, the command `git pull --ff-only origin main` reported that the checkout was already up to date. `./dev.sh up python-ts` reused the original containers and database. All three services were healthy. |
| Reboot and graphical login by the original user on 2026-12-29 | Docker Desktop started automatically. Enrollment showed `mode=auto`, `run=true`, `pair=python-ts`, `updating=false`, `autoBlocked=false` and `valid=true`. The last result showed `last.action=login`, `last.stage=complete` and `last.ok=true`. A separate live check reported `running healthy` for MySQL, backend and frontend. |

Recovery requires the original user to sign in to the graphical desktop. New sites default to bind mounts. Login recovery currently supports only the named-volume combination above. Check application sign-in and data access separately from service health.

### Installation and build troubleshooting

Retain only redacted stage, domain, package and error type.

| Symptom | Minimal check | Field observation | Limits and recovery order |
| --- | --- | --- | --- |
| Compose 2.5 missing flags, old formatted info errors, no docker.service | `docker context show`, Server in `docker version`, `docker info`, `docker compose create --help` | Opening Desktop as the current user made desktop-linux available. User-level Compose 5.6 recognized the flags. | Native Linux uses default. Leave system sockets alone. Verify actual builder support separately for Desktop 4.8, Engine 20.10 and Buildx 0.8.2. |
| Hub timeout, configured mirror absent in engine, DaoCloud 401 | Check Registry Mirrors on the selected engine and `docker image ls --digests --no-trunc`. | Direct pulls of all four base images succeeded. A short name with no digest can be checked against origin RepoDigests and the same full ID. | 401 confirms only an authentication challenge. Distinguish verified base images, BuildKit cache and three finished application images. Verify digest, identity and architecture before replacing missing items. |
| uv fails on different packages, pnpm downloaded 0 or repeated retries | Check the actual tarball host separately from the host OS, ordinary containers and build network. Distinguish EAI_AGAIN, connection timeout and cancellation. | Taobao CDN and Tencent feeds had resolution failures on the default network. One host-network download succeeded before batch failure. | Ping, npm view, version notices and optional cross-platform packages cannot establish installation. Check DNS and artifact location, then adjust [download options](sources.md) individually. |
| Host results vary for one package | Compare response and integrity for the same package across feeds. | Taobao once failed while official npm returned 200. TS succeeded with host, official npm and original concurrency. Both Python images succeeded with domestic feeds, uv concurrency 1 and 120 seconds. | No single cause or future availability established. Keep TLS and locks. Close the disposable terminal to reset. |
| All tags present but still building, old tool rejects flag | Check Git commit, `node dev.mjs` help, original checkout, engine and build record. | Ordinary prepare still builds. The older tool rejected --use-prepared. | Only new sites may explicitly reuse via [Dev](dev.md). Web/API default to all IPv4 interfaces. Restrict access first. Preserve data and evidence after registration failure. Never repeat creation. Use up after success. |

## Login recovery troubleshooting

1. In `platform-world/deployment`, run `node dev.mjs recovery status` for enrollment and the last result. Use `node dev.mjs status` for live health.
2. For Desktop readiness timeout on Fangde, run `systemctl --user is-active docker-desktop`. An inactive graphical session target can leave an enabled service inactive. Login attempts to start the user service. If needed, launch Desktop manually and verify `docker context show` reports `desktop-linux`. Use the terminal if the old dashboard requests docker-compose-v1.
3. Docker can reassign stale addresses and EndpointIDs after exit 255. For `updating: true` or `autoBlocked: true`, confirm the previous operation ended, review logs, correct the fault and run `node dev.mjs up python-ts`. Success clears the pause without deleting registration or repeating enrollment. Use `node dev.mjs recover python-ts` to resume existing containers only.
4. Investigate UUID, volume or TLS mismatches, OOM, state errors and lock conflicts. Keep data and locks intact and avoid repeating create. See the [quick guide](../linux-dev.md#linux-desktop-login-recovery) for login setup.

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

<a id="fangde"></a>
## Fangde V5 Linux Desktop field notes

Work down the table. Retain only redacted stage, domain, package and error type. Earlier operator reports do not establish database creation or service startup.

| Symptom | Minimal check | Field observation | Limits and recovery order |
| --- | --- | --- | --- |
| Compose 2.5 missing flags, old formatted info errors, no docker.service | `docker context show`, Server in `docker version`, `docker info`, `docker compose create --help` | Opening Desktop as the current user made desktop-linux available. User-level Compose 5.6 recognized the flags. | Native Linux uses default. Leave system sockets alone. Verify actual builder support separately for Desktop 4.8, Engine 20.10 and Buildx 0.8.2. |
| Hub timeout, configured mirror absent in engine, DaoCloud 401 | Check Registry Mirrors on the selected engine and `docker image ls --digests --no-trunc`. | Direct pulls of all four base images succeeded. A short name with no digest can be checked against origin RepoDigests and the same full ID. | 401 confirms only an authentication challenge. Distinguish verified base images, BuildKit cache and three finished application images. Verify digest, identity and architecture before replacing missing items. |
| uv fails on different packages, pnpm downloaded 0 or repeated retries | Check the actual tarball host separately from the host OS, ordinary containers and build network. Distinguish EAI_AGAIN, connection timeout and cancellation. | Taobao CDN and Tencent feeds had resolution failures on the default network. One host-network download succeeded before batch failure. | Ping, npm view, version notices and optional cross-platform packages cannot establish installation. Check DNS and artifact location, then adjust [download options](sources.md) individually. |
| Host results vary for one package | Compare response and integrity for the same package across feeds. | Taobao once failed while official npm returned 200. TS succeeded with host, official npm and original concurrency. Both Python images succeeded with domestic feeds, uv concurrency 1 and 120 seconds. | No single cause or future availability established. Keep TLS and locks. Close the disposable terminal to reset. |
| All tags present but still building, old tool rejects flag | Check Git commit, `node dev.mjs` help, original checkout, engine and build record. | Ordinary prepare still builds. The older tool rejected --use-prepared. | Only new sites may explicitly reuse via [Dev](dev.md). Web/API default to all IPv4 interfaces. Restrict access first. Preserve data and evidence after registration failure. Never repeat creation. Use up after success. |

## Login recovery troubleshooting

Run `node dev.mjs recovery status` first and review mode, intent, stage, time and started services. Keep original data and records. Never edit registration, repeat create, remove volumes or bypass checks.

- A GUI error about docker-compose-v1 needs no V1 installation. Sign in as the original user and check Desktop startup. For an enrolled site you intend to run, use `node dev.mjs recover python-ts`.
- Exit 255 permits one attempt only without OOM or state errors. On errors or timeout inspect original logs and disk before another attempt. Healthy services remain up. Check original addresses and port conflicts without broadening exposure.
- For ID drift verify `docker context show`, user socket, networks, volumes, containers and UUID. Missing registration, identity failures, interrupted updates and lock conflicts require operator and backup review. Never force a lock or adopt matching names.
- Check directory permissions, login item conflicts and absolute Node and Docker paths. Restore trusted paths before [enrolling again](../linux-dev.md#linux-desktop-login-recovery). Disable works offline. Have the owner review conflicting entries. Check actual services after any failed stop.

For `autoBlocked: true`, inspect the last result and container logs and confirm the previous process has ended. Forced interruption can leave a site lock or stale result. Never force the lock. Verify the database, mounts and ports and resolve the fault before running `node dev.mjs recover python-ts`. Check all three services and `autoBlocked: false`. A failed login startup will not retry automatically.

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

1. In `platform-world/deployment`, run `node dev.mjs recovery status` for enrollment and the last result. Use `node dev.mjs status` for live health.
2. For Desktop readiness timeout on Fangde, run `systemctl --user is-active docker-desktop`. An inactive graphical session target can leave an enabled service inactive. Login attempts to start the user service. If needed, launch Desktop manually and verify `docker context show` reports `desktop-linux`. Use the terminal if the old dashboard requests docker-compose-v1.
3. Docker can reassign stale addresses and EndpointIDs after exit 255. For `updating: true` or `autoBlocked: true`, confirm the previous operation ended, review logs, correct the fault and run `node dev.mjs up python-ts`. Success clears the pause without deleting registration or repeating enrollment. Use `node dev.mjs recover python-ts` to resume existing containers only.
4. Investigate UUID, volume or TLS mismatches, OOM, state errors and lock conflicts. Keep data and locks intact and avoid repeating create. See the [quick guide](../linux-dev.md#linux-desktop-login-recovery) for login setup.

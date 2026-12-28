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

# Python + JavaScript production compatibility

For a new manual single-site application set `COMPOSE_PROJECT_NAME=aiis-ics-arch-prod` in the private parameter file. An isolated task could use `aiis-ics-arch-prod-pw026-01`. Confirm the effective name and resources with the [manual conflict checks](../docs/storage.md#manual-compose-before-first-build-and-startup). When reusing an external or registered database create only the application group and preserve its database and network. Existing sites and custom DBA stacks keep their original parameters.

[中文](README.zh-CN.md) · [Deployment index](../README.md)

For new Docker Dev sites choose [Python + TS or C# + JS](../docs/dev.md). For Python + JS use [host source](../docs/database-only.md#host-source-development-with-database-only). Keep any retired development site on the original release with its private files and volumes. Do not connect those volumes to unified Dev.

- **New dedicated Windows production site.** Follow the [Windows procedure](../docs/windows.md) with `$variant = 'js'`. Build in `frontend-javascript`. Preparation generates `db.env`, `compose.env` and `app.env`. Web defaults to `http://127.0.0.1:18081/login` and uses same-origin `/api/v1`. Sign in and check an authorized record.
- **Manual production.** Use [Compose](docker-compose.prod.yml), the built JS dist and [Nginx](../../frontend-javascript/nginx.conf). Set the paths in the [Compose example](.env.prod.example), with `PW_ENV_FILE` pointing to the private [application settings](../python-typescript/app.env.example). For the [private network overlay](../docker-compose.app-private.yml) also set `PW_DB_NETWORK`.
- **Offline site.** Follow [standalone delivery](#standalone-delivery) with the [JS template](../standalone/python-javascript/compose.yml).

For an existing site, check the original project, mounts, network and ports. Use the [daily procedure](../docs/windows.md) for a matching Windows installation. Never repeat initialization or overwrite the existing settings.

## Standalone delivery

Use the [Python + TS packaging and offline guide](../standalone/python-typescript/README.md) for TS files. The build and assembly examples below use Python + JS. Native proxies, manifests, logs and recovery apply to both combinations. Native templates have had static checks. Verify each target separately. Obtain approval before building, importing images, starting or stopping services, modifying a host or database, or switching traffic.

| Host | Web | Python FastAPI |
| --- | --- | --- |
| Linux / Windows Pro or Enterprise with Linux containers | Container Nginx | Same Compose network, `backend:8000` |
| Linux | Native Nginx | Local or remote Linux container |
| Windows Server | Native Nginx or IIS | Separate approved Linux container host. WSL2 and local Linux stack excluded |

### Build and reuse

On the build host in [frontend-javascript](../../frontend-javascript/README.md), use the project pnpm version and lockfile. Review effective production inputs including shell overrides. Run `pnpm install --frozen-lockfile`, `pnpm check:access --mode production` and `pnpm build` in sequence. Keep all VITE values public.

- `VITE_API_BASE_URL=/api/v1` keeps requests same-origin. Changing this value requires rebuilding and checking CORS, cookies and HTTPS.
- `VITE_SUPERVISOR_PAGE_ACCESS_JSON` and `VITE_OPERATOR_PAGE_ACCESS_JSON` list enabled non-admin-only leaf pageId values. Operator must be a subset of supervisor. `[]` grants no pages. Resolve unknown, disabled, malformed, admin-only or retired inputs before building. Test API permissions, actions and data scope separately.
- Enable `VITE_SCHEDULING_ADOPTED` only after checking the manifest, schema, access and network isolation. Rebuild and test each role. This menu does not secure the API.
- Set `VITE_FRONTEND_MOCK_ENABLED=false` and `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`. Mock changes the request source. Production excludes dev demo controls and prefill data. Verify against real APIs with isolated accounts.

Rebuild when source, dependencies or build inputs change. Reuse across customers only with identical frontend version, public inputs, modules, page scope and compatible matching API contracts. Proxy targets, DNS, certificates, database connections and compatible backend settings can change independently. No frontend runtime config loader is required.

### Assemble the site directory

1. Copy [compose.yml](../standalone/python-javascript/compose.yml), [port override](../standalone/python-javascript/compose.backend-port.yml) and [.env.example](../standalone/python-javascript/.env.example) together. Copy the example to `site.env` for Compose interpolation only. Replace image tags with verified local tags. Clear conflicting shell variables. Use a unique project name per site in every command.
2. Privately fill `backend/.env` from the [production example](../python-typescript/app.env.example). Set `BACKEND_HOST=0.0.0.0`, `BACKEND_PORT=8000`, reachable external MySQL host/port, non-root application credentials, a private JWT_SECRET_KEY and explicit SUPERVISOR_API_PERMISSIONS_JSON and OPERATOR_API_PERMISSIONS_JSON per startup policy. Apply [Python isolation checks](../docs/configuration.md#before-upgrading-python). Restrict reads to operators and service identity. Mount read-only at `/app/.env`. Precreate writable `logs/backend/` for `/app/logs` with `LOG_DIR=logs`. The [image](../../backend-python/Dockerfile) contains config and migrations. Leave config intact and MySQL external, without a data bind. Approve initialization and migrations separately.
3. On the Web host copy the contents of `dist/` into `wwwroot/`. Confirm `wwwroot/index.html` and assets are readable by the service. Container mode binds this directory at `/usr/share/nginx/html/current` and a copy of [nginx.conf](../../frontend-javascript/nginx.conf) from `nginx/nginx.conf` at `/etc/nginx/conf.d/default.conf`, both read-only. Backend-only hosts can omit these two binds' source files. Keep credentials, adoption files and backups outside the Web root, source, images and public archive.

Generic performance needs no legacy file. Add the private paths below only for enabled integrations.

**Python + TS source deployment.** Follow the [read-only Linux volume procedure](../../docs/python-typescript-operations.md). Verify older images separately before enabling these loaders.

- [TASK_INTEGRATION_PROFILE_FILE](../../backend-python/app/task/eligibility.py)
- [OBSERVATION_PROFILE_FILE](../../backend-python/app/equipment_observation/profile.py)
- [ACQ_CONSUMPTION_CREDENTIALS_FILE](../../backend-python/app/plc_facts/consumption_config.py)

### Offline operation after approval

From the assembled directory use a [Compose](https://docs.docker.com/reference/compose-file/services/) version supporting pull_policy and create_host_path. Compare archive SHA-256 before `docker image load -i images.tar`, then compare each `docker image inspect IMAGE` OS/architecture, ID and tag against the manifest. Stop on missing or mismatched tags. The Python image must provide its health check and Nginx must support sh. Choose one mode.

**Container Web.** Only loopback Web is published by default. Use an approved edge proxy or change PW_WEB_IP and PW_WEB_PORT with access controls. External Web servers cannot use Compose DNS directly.

```sh
docker compose --env-file site.env -p pw-site-a -f compose.yml config --quiet
docker compose --env-file site.env -p pw-site-a -f compose.yml up -d --no-build --pull never
```

**Native Web.** Set PW_BACKEND_IP and PW_BACKEND_PORT in site.env, e.g. 127.0.0.1 and 18000 locally. For remote Web use only a specific private interface and restrict sources to the proxy using Docker-aware firewall or network policy. Check listeners for conflicts and test both allowed and excluded origins. Stop if unrestricted. Missing values fail interpolation. The merged model still includes frontend, so always select backend.

```sh
docker compose --env-file site.env -p pw-api-a -f compose.yml -f compose.backend-port.yml config backend
docker compose --env-file site.env -p pw-api-a -f compose.yml -f compose.backend-port.yml up -d --no-build --pull never backend
```

- [Native Nginx](../frontend/nginx/nginx-native.conf) goes inside http with mime.types. Replace 192.0.2.10:18000, listen, name and root. Linux can include /etc/nginx/conf.d/pw.conf and manage via systemd. On [Windows](https://nginx.org/en/docs/windows.html) include conf/pw.conf from nginx.conf with forward slashes such as C:/pw/wwwroot. Run from the installation prefix. This beta console application requires an approved supervisor for unattended boot and crash recovery. Test with `nginx -t` before `nginx -s reload`.
- Install IIS Static Content, Default Document, [URL Rewrite and ARR](https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing). Enable proxy in server ARR settings after assessing other sites. Point the site at wwwroot, grant pool identity read access and place [web.config](../frontend/iis/web.config) there. Replace both upstream addresses. Check delegated sections on 500.19. Keep site and pool auto-start enabled. Verify [cache policy](https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/clientcache) for index revalidation and year-long hashed assets.

Terminate HTTPS at Web or an approved gateway. Site operators own DNS, port bindings, chain trust, key ACLs and renewal. HTTP examples require a restricted link. Encrypt before crossing untrusted networks. Strip untrusted forwarding headers and verify the original scheme and host at each hop. Nginx sends its own scheme, so upstream TLS offload may require a reviewed proxy adjustment before use.

### Manifest and updates

Fill one record per release. Keep verified previous packages, images, site settings and private configuration backups. Exclude keys and credentials.

```text
site / date (+08:00) / target OS / CPU =
frontend version / source ref / archive SHA-256 / public inputs summary =
Python image: name / version / platform / digest / image ID / archive SHA-256 =
Nginx image: name / version / platform / digest / image ID / archive SHA-256 =
native Web / modules / versions =
each config template: path / version / SHA-256 =
API contract version / OpenAPI SHA-256 =
Alembic revision / verified schema constraints / compatible combinations =
```

Alembic revision supports traceability and explicit maintenance only. Check actual schema and constraints without a global revision gate on startup or requests.

- **Frontend** — Check API, modules and roles. Keep the bound directory and web.config. Copy assets first, replace index.html last, retain previous hashes for open tabs. Test version, deep links and login. Restore the complete previous bundle on failure. No normal restart. Recreate frontend under the same project if replacing the bound directory.
- **Backend** — Check API against current frontend, settings and schema. Recreate backend with the new tag in the approved window. Check health, authentication and reads/writes. Reload Nginx if the backend IP changed. Restore old image only if schema and new writes remain compatible.
- **Settings** — Review differences and ACLs. Restart backend after in-place env edits. Recreate affected services after atomic bind replacement or mapping changes. Validate Web settings before reload. Restore old files and bindings on failure. Rebuild for VITE changes.
- **Database or combined** — Confirm target identity, recoverable backup, migration and transition compatibility, write pause and increment capture. Apply separately approved compatible schema first, validate backend and permissions, then switch frontend. Incompatible combinations need a coordinated maintenance window. Preserve and reconcile new writes before rollback. Approve structural rollback, recovery or compensation separately. Never overwrite new data with an old backup.

### Operations and evidence

[Python](../../backend-python/common/log.py) writes production JSONL to stdout and files. LOG_MAX_BYTES=10485760 and LOG_BACKUP_COUNT=5 allow about 60 MiB per sink including the active file. Budget normal and error sinks per process plus both containers' json-file streams (10m × 5 each, including Nginx). Check service write access and restrict operator reads.

Rotate native access/error logs daily or by size under /var/log/nginx or Windows prefix/logs using logrotate or a scheduled task, then [reopen](https://nginx.org/en/docs/control.html) with `nginx -s reopen`. For IIS check the configured site directory (typically %SystemDrive%\inetpub\logs\LogFiles\W3SVC{ID}), set daily rollover and schedule expired archive cleanup. Budget peak daily bytes × retention days plus rotation headroom. Alert before free space falls below one peak day. Review request logging before use, exclude sensitive queries, tokens and bodies, and redact evidence.

Correlate request time and site with Web status and proxy logs. Check missing index, host file types, daemon-visible paths and service ACLs. For 502 check upstream DNS, listener, firewall, container health, application logs and external database reachability with the app identity. Check log directory ownership and disk space for missing logs.

Record versions, environment, time, redacted results, failures and open conditions at each level. Static review covers Compose rendering, XML, routes, caches, paths and links only. Each following level requires separate approval. Common probes include home, SPA refresh, login, missing /assets/ file returning 404, API error passthrough and /api/v1/health reaching /health ahead of the general /api/v1/ proxy.

1. Dedicated Docker project, network, ports, test database and accounts. Test both modes offline without build/pull, platform, missing files, source restrictions, common probes, live static update and rollback, rotation and unattended reboot including engine startup.
2. Linux native Nginx. Record config test, identity, reads, upstream, common probes, logs and recovery.
3. Physical Windows Server. Test Nginx and IIS independently with exact OS and components, ACLs, certificates, remote proxy, common probes and unattended recovery.
4. Recheck [BE-015 r2](../../plans/ARCH-BE-015-pw-api-standardization/tasks.md) formal integration, handoff, QA and Owner decision before freezing matching bundles, images, templates and API. Exclude isolated candidates. Test admin, supervisor and operator pages/actions, /api/v1/auth/me capabilities, direct denials, anonymous and machine boundaries, supported old/new paths and authorization modes, MAINT-002 through 006 including 006 retirements. Verify actual host, TLS, database compatibility, configuration, images, rollback and administrator retest before explicit Owner acceptance.

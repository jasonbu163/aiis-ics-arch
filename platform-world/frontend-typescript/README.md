# PW TypeScript frontend

[Fresh installation without a proxy on Mac, Windows 11 and Linux](../deployment/docs/install.md)

Use this directory’s [Docker Dev](.env.dev.example) and [managed Prod](.env.prod.example) examples for optional `.env.dev` and `.env.prod` values. See [configuration](../deployment/docs/configuration.md). Custom Vite `--mode dev/prod` overlaps these filenames. Keep secrets out.

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](../deployment/docs/sources.md)

[Windows single-host operations · Python + TS / JS](../deployment/windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

[中文](README.zh-CN.md) · [Module handbook](src/app/README.md) · [Source index](CODE_INDEX.md) · [Plan](PLAN.md)

An independent Vue 3, TypeScript, Vite and Ant Design Vue client. Development uses the existing Python API. The frontend needs no database settings. The JavaScript client and current deployment keep their existing entrypoints.

[Daily startup](../docs/python-typescript-development.md) · [Docker](../deployment/python-typescript/README.md) · [Standalone package](../deployment/standalone/python-typescript/README.md) · [Troubleshooting](../docs/python-typescript-operations.md)

## First run

Use Node 22.19.0 and pnpm 11.11.0 from this directory. Preserve existing local settings.

```sh
pnpm install --frozen-lockfile
test -f .env || cp .env.example .env
pnpm dev --host 127.0.0.1 --strictPort
```

Open [login](http://127.0.0.1:5191/login) with an authorized backend account. The default `VITE_API_BASE_URL=/api/v1` uses the Vite proxy for `/api` to `VITE_PROXY_TARGET=http://127.0.0.1:8000`. The page can load without the backend, but login and business requests need it. Real edits, saves and deletions affect that service. Browser login state is separate per port.

If the login page loads but requests fail, check the active proxy and `http://127.0.0.1:8000/health`, then open a known record. For a failed acquisition read or uncertain source change use [Web recovery](../../docs/acquisition-data-guide.md#web-recovery). Do not repeat an unconfirmed write.

## Project page configuration

- Both `VITE_SUPERVISOR_PAGE_ACCESS_JSON` and `VITE_OPERATOR_PAGE_ACCESS_JSON` require JSON arrays of valid page IDs. The sample grants no pages to non-admin users. To grant the plan list to both roles, use `'["plan.list"]'` for each. Operator grants must be a subset of supervisor grants. Admin-only pages are excluded. API authorization still applies.
- Enable `VITE_SCHEDULING_ADOPTED=true` only when backend support and permissions are ready. The legacy shift entry and quality detail bookmarks preserve access checks and redirects. The old dashboard and example module remain disabled.
- The [environment sample](.env.example) documents port, timeout, names, subtitles, logo and glow settings. Place logos under `src/assets/brand/`. Never expose secrets in Vite variables. Restart or rebuild after changes.
- Only use `VITE_FRONTEND_MOCK_ENABLED=true` in isolation. It affects selected API facades, and other requests can still reach real services. `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=true` separately enables development login hints. Keep both disabled for delivery.
- The UI supports English and Chinese, light and dark themes, and Shanghai business time. Collapse the sidebar on small screens. Wide tables scroll within their panels.

## Environment files

| Use | File and settings |
| --- | --- |
| Host development | Copy [.env.example](.env.example) to `.env`. Port 5191 proxies to `127.0.0.1:8000`. |
| Docker development | Optional local `.env.dev`. The proxy uses `backend:8000`. |
| Production static build | Copy [.env.production.example](.env.production.example) to `.env.production` to override API prefix, demo and mock flags. Review roles, branding and scheduling inherited from `.env`. |

Process variables take precedence over files. Check launch overrides before switching. The two development files are independent. Changes in JS settings do not propagate automatically. The standalone Dockerfile builds from explicit public build arguments and excludes local environment files.

## Validation and delivery

```sh
pnpm typecheck
pnpm check:modules
pnpm check:access --mode development
pnpm check:access --mode production
pnpm test:modules
pnpm build
```

The module tests also compile [invalid calls and Vue listeners](tests/type-contract/invalid.vue) separately. Each marked line must produce a type error. Run `node --test tests/type-contract.test.mjs` to check only this contract.

The Node registry check includes candidate scheduling routes. The runtime flag controls registration. The build verifies modules, TypeScript and Vue templates before producing `dist/`. Serve its contents at the site root. Fall back to `/index.html` for SPA routes, return 404 for missing assets and proxy `/api/v1/` unchanged to Python. The Vite proxy only applies in development. Adapt the `backend` hostname in the [Nginx example](nginx.conf) to the target. See [Python + TS deployment](../deployment/README.md#python-and-typescript) for development, production and standalone Compose files. A static preview only verifies the client.

In the [Windows deployment](../deployment/docs/windows.md) Nginx publishes container port 80 on loopback port 18081 and proxies to `backend:8000`. Missing files under `/assets/` return 404 with `no-store`. Hashed assets are cached for one year. Python connects to MySQL. Use `/api/v1` in the frontend and keep database credentials out of Vite variables. The [production guide](../deployment/README.md#production-and-standalone-delivery) covers independent database-only deployment, parallel ports and startup checks.

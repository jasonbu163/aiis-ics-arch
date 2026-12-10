# AIIS ICS Architecture Frontend (JavaScript)

The application uses Ant Design Vue 4.2.6 with the PW theme and shared controls.

Chinese version: [README.zh-CN.md](README.zh-CN.md)

Energy statistics appear under **Energy Management** at `/monitor/consumption` with the existing page grant `monitor.energy`. Energy prices remain at `/auxiliary/price` with the existing page grant `auxiliary.price`. The old `/monitor/energy` URL is retired. A deployment still using `monitor.consumption` requires explicit owner review and grant migration. The page grant adds no API permission, meter scope or management access. [Retirement specification](../../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

The price page shows configured items in current cards, the entry form and daily history. Administrators maintain definitions under **Energy Management → Configuration → Pricing Items**. Missing prices display as a dash. [Pricing API](../../contracts/published/http-api/energy-pricing-v1/README.md)

This is the JavaScript Vue 3 + Vite Core frontend template. It contains login, the authenticated shell, system pages, the generic Plan/Performance pages and shared infrastructure. Consuming projects add business modules under src/app/<module>/.

## Stable boundaries

- src/app/moduleRegistry.js is the single manifest/locale discovery and validated assembly entrypoint.
- src/router/index.js and src/locales/index.js consume its active routes and bilingual messages.
- src/layouts/ contains shell structure only; business page behavior stays in its module.
- src/api/ contains auth/request/mock-mode infrastructure; business API facades belong to their module.
- The sidebar uses manifest navigation and the same access provider as route/default filtering. Required system remains enabled; optional modules can opt out of all four consumers.

## Commands

~~~bash
pnpm install
pnpm dev
pnpm check:modules
pnpm test:modules
pnpm build
~~~

Use pnpm only. Vite reads .env at process start; restart the process after environment changes. VITE_* values are public browser configuration and must not contain secrets.

## Project page configuration

Host `pnpm dev` and `pnpm build` share the Git-ignored `.env`; `.env.production` is not required.
Docker dev keeps `.env.docker.dev`; copy the matching example and adjust project values. Vite reads `.env`,
`.env.local`, `.env.[mode]`, `.env.[mode].local` at startup (later files override earlier ones); existing
process variables have priority. Default modes are development for dev and production for build. Existing
mode/local files still follow this precedence.

```dotenv
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","performance.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["performance.list"]'
```

Arrays contain manifest `meta.pageId` values. Operator must be a subset of supervisor. `[]` grants no pages;
admin is built in and is not configured in env. Only enabled valid leaf pages can be granted. Duplicates,
unknown/disabled/admin-only pages, malformed JSON and missing arrays fail explicitly; unknown roles deny access.
These grants control menus, routes and default entry; backend API authorization is still required.
Module `enabled` controls assembly; `navigation` and leaf `visible` control menus. Module `order` sorts groups;
leaf `navigation.order` sorts entries inside a group. Plan is 20, performance 30, system 80; dashboard and aiis_demo stay disabled. An authorized plan list is the first entry, otherwise the existing accessible-page fallback applies. Retired dashboard and coil-performance pageIds must be removed from active grants during the separately approved cutover.

Migrate the old `VITE_ROLE_PAGE_ACCESS_JSON` object's supervisor/operator arrays unchanged into the two new
variables, preserving membership, order and all other settings. Keep the historical JSON in the README history section; the local env files now contain only active configuration and usage comments.
An active legacy key fails with an explicit migration error. Missing legacy roles migrate to `[]`; invalid
objects, extra roles or conflicting new/old sources require review instead of silent clearing.
Preserve old grants for modules not yet migrated: dev/build reports unknown pageIds until those modules are
migrated or the Owner explicitly adjusts grants.

```bash
pnpm check:access --mode development
pnpm check:access --mode production
```

These commands share the effective-env validation used by dev/build. `pnpm check:modules` validates only
module contracts without reading env; bare invocation of either checker only shows help. Restart dev after
env changes. Rebuild dist for delivery; restarting Nginx alone cannot change compiled grants. Review API
addresses and disable mocks for production. Production builds omit demo accounts. Use fixture builds only in isolated testing.

## Environment variables

Both tracked examples contain public defaults. Local `.env` / `.env.docker.dev` stay Git ignored; do not
copy an entire real env file into documentation or commit it. The entries below describe current readers,
not backend credentials or API authorization. Vite values are read at startup and embedded into browser
bundles where consumed. Restart dev after changes; rebuild the production `dist` after changes to consumed
build values. Updating env or restarting Nginx cannot rewrite an existing bundle.

| Key | Purpose and scope |
| --- | --- |
| `VITE_API_BASE_URL` | Browser HTTP API base URL, read by `src/config/api.js`. Default `/api/v1` sends same-origin requests: Vite proxies them in development and the existing Nginx configuration proxies them in deployment. An absolute URL is a browser-reachable address, not a container-only hostname. |
| `VITE_PROXY_TARGET` | Destination of Vite's development `/api` proxy in `vite.config.js`. Host and Docker dev use different network contexts; configure a target reachable by the Vite process. This value does not configure the production Nginx upstream. |
| `VITE_APP_PORT` | Vite development server port; absent/unparseable values fall back to `5190`. It does not configure Nginx's listening port. |
| `VITE_REQUEST_TIMEOUT` | HTTP request timeout in milliseconds; default `10000`, read by the API configuration. |
| `VITE_FRONTEND_MOCK_ENABLED` | Exact `true` selects local frontend diagnostic API mocks; other values use the real API facade. Mock results do not verify backend behavior. Keep false for delivery. |
| `VITE_SUPERVISOR_PAGE_ACCESS_JSON` | JSON array of enabled, non-admin leaf `meta.pageId` grants for supervisor. `[]` grants no pages. The array does not change module `enabled` or backend permissions. |
| `VITE_OPERATOR_PAGE_ACCESS_JSON` | JSON array of operator pageId grants; must be a subset of supervisor. Unknown/disabled/admin-only pages and invalid arrays prevent dev/build. Admin is built in and has no env grant array. |
| `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED` | Exact `true` enables fill-only examples on the Vite development server, including Docker dev. Every `pnpm build` omits the examples and their prefill data regardless of the flag. `pnpm preview` and Nginx serve that result. |
| `VITE_SYSTEM_NAME_ZH_CN` / `VITE_SYSTEM_NAME_EN_US` | Optional per-language system names, applied through global `common.systemTitle` to the login hero title, Logo alt and browser title. Trim independently; missing/blank values retain that language's original default. |
| `VITE_SYSTEM_SUBTITLE_ZH_CN` / `VITE_SYSTEM_SUBTITLE_EN_US` | Optional per-language login hero descriptions through `login.subtitle`. Trim independently; missing/blank hides the whole row and its spacing, with no language/name fallback. Examples show an active demo signature; source and standalone Dockerfile defaults are empty. |
| `VITE_OPEN_BROWSER` (optional, absent from these four files) | Exact `true` opens the browser when the Vite dev server starts; absent/other values leave it closed. This development-only setting is read by `vite.config.js`. |

When adding a public configuration key during development, update both corresponding tracked examples and
existing local `.env` / `.env.docker.dev` active keys together, preserving every existing user value.
Optional keys may remain empty when their empty-value behavior is documented; required or validated keys
need valid project values or an approved safe default. This is a development maintenance rule, not a runtime
env-file synchronizer. The application does not rewrite env files. Existing optional `VITE_OPEN_BROWSER`
is not backfilled by this change. Replace existing assignments when copying snippets; do not append duplicate keys.

### System name and optional login description

Company/organization identity uses the Logo; the system name uses the current language's
`common.systemTitle`. Both tracked examples provide this directly usable public demo; the two description
values intentionally show the same signature in either language:

```dotenv
VITE_SYSTEM_NAME_ZH_CN="AIIS ICS Architecture"
VITE_SYSTEM_NAME_EN_US="AIIS ICS Architecture"
VITE_SYSTEM_SUBTITLE_ZH_CN="Powered by AIIS ICS Architecture"
VITE_SYSTEM_SUBTITLE_EN_US="Powered by AIIS ICS Architecture"
```

The existing local `.env` and `.env.docker.dev` keep their project names and now contain this optional
empty block, so their descriptions remain hidden:

```dotenv
VITE_SYSTEM_SUBTITLE_ZH_CN=
VITE_SYSTEM_SUBTITLE_EN_US=
```

Replace the corresponding existing assignments to try the demo; do not append duplicate keys or replace
a real env file wholesale. Clear either description value to hide that language's row. The source/i18n and
standalone Dockerfile description defaults remain empty; the example demo is an explicit sample choice.

Each system name is trimmed independently. Missing, empty or whitespace-only names retain that language's
existing default (`AIIS ICS Architecture`); the other language's setting is never borrowed. Names are
plain text, including internal spaces and punctuation. Global i18n applies the values once; the login
hero title, shared Logo alt and browser tab title consume `common.systemTitle`.
The title follows language switches, persisted language refreshes, login and logout without page-name suffixes.
Before JavaScript initializes, the HTML title remains the static default. No additional name UI is added to the shell.

The optional `VITE_SYSTEM_SUBTITLE_ZH_CN` / `VITE_SYSTEM_SUBTITLE_EN_US` descriptions use
`login.subtitle` only below the login hero title. Each is trimmed independently; its source default is empty;
missing, empty or whitespace-only values remove that language's entire description row and its spacing.
There is no fallback to another language, the system name or a slogan. Internal spaces and punctuation
(including `@ { } | < >`) remain plain text. The standalone Dockerfile passes both descriptions
through ARG/ENV with empty defaults.

These are public build-time values. For host dev, restart Vite after changes. For Docker dev, changes to
its `env_file` require recreating the relevant container through the existing process to reload the
environment; a simple container restart does not reload env_file values. For production, rebuild `dist`
and deliver it through the existing process. Updating env or restarting Nginx alone cannot change bundles.
The standalone `Dockerfile` passes names/descriptions through build ARG/ENV; the name defaults remain
neutral and the description defaults empty. Production continues serving host-prebuilt dist. Configuration
maintenance happens during development; application startup does not automatically modify local env files.

### Brand Logo configuration

The login page and authenticated shell share `BrandLogo.vue` and now consume these five keys through
`src/config/brand.js`. The component preserves the image's natural aspect ratio with contain sizing,
left/center/right alignment, and ResizeObserver layout updates. It uses the existing theme glow tokens;
light theme hides the glow and dark theme displays it. No global theme changes are required.

| Key | Supported values and fallback |
| --- | --- |
| `VITE_BRAND_LOGO_FILE` | A filename from bundled `src/assets/brand/*`, default `demo-organization-logo.svg`. Trim surrounding whitespace. Missing/unknown files and invalid paths/URLs fall back to the neutral demo SVG; only packaged local assets are resolved. |
| `VITE_BRAND_LOGO_ALIGN` | `left`, `center`, `right`; default `center`. Whitespace/case normalize, invalid values use the default. |
| `VITE_BRAND_GLOW_LEFT` | Left segment: `light`, `high-light`, `accent`, `none`; default `light`. |
| `VITE_BRAND_GLOW_CENTER` | Center segment: the same four modes; default `accent`. |
| `VITE_BRAND_GLOW_RIGHT` | Right segment: the same four modes; default `accent`. |

Glow values normalize whitespace/case. Historical misspelling `hight-light` is accepted as `high-light`.
`light` is a white glow, `high-light` a stronger white glow, `accent` uses the theme accent color, and `none`
is transparent. The three regions are configured independently. The image alt text comes from the current
language's `common.systemTitle`. The public fallback contains only a generic demo identity, no customer logo.

To use a project Logo, place a reviewed asset under `src/assets/brand/`, set its filename, restart dev or
rebuild dist. A name containing a path separator, traversal or URL is rejected; copying an image only into
`dist` does not register it with the source glob. Existing local brand settings are preserved; a configured
file absent from this Core checkout intentionally displays the demo. Public examples and standalone Dockerfile
ARG/ENV defaults use the neutral asset, center alignment and light/accent/accent glow. Docker dev without these
keys uses the same source defaults. Production Nginx still serves the prebuilt host dist.

### Historical role configuration

These are the Owner-provided old pageId-only JSON objects, moved from local env comments. They are historical
references and are **not read by the current application**. The active configuration still uses only the two
new arrays. The earlier module test used an intersection of these grants with then-enabled pages. The historical 20/14 objects below are unchanged. ARCH-TASK-001 retires the old dashboard and coil-performance pageIds; active project grants must be reviewed against the current registry at cutover. Do not restore these objects as an active legacy variable or copy unsupported
grants into a working project configuration without reviewing module availability.

Host development / production build (`.env`) history:

```json
{
  "supervisor": [
    "dashboard.home",
    "plan.list",
    "performance.list",
    "performance.split",
    "performance.print",
    "performance.quality",
    "performance.efficiency",
    "monitor.temperature",
    "monitor.energy",
    "equipment.production-parameters",
    "equipment.drive",
    "equipment.temperature",
    "auxiliary.stop",
    "auxiliary.shift",
    "auxiliary.price",
    "maintenance.log",
    "quality.list",
    "quality.control",
    "quality.spc",
    "system.user"
  ],
  "operator": [
    "dashboard.home",
    "plan.list",
    "performance.list",
    "performance.split",
    "performance.print",
    "performance.quality",
    "performance.efficiency",
    "quality.list",
    "quality.control",
    "quality.spc",
    "equipment.production-parameters",
    "equipment.drive",
    "equipment.temperature",
    "maintenance.log"
  ]
}
```

Docker development (`.env.docker.dev`) history:

```json
{}
```

## Module handbook

Read [src/app/README.md](src/app/README.md) before creating a module. It documents the minimum manifest, API facade, mock, locale and route shape and the permission/menu boundary.

## Verification

The source-only checks use the Node contract matrix and pnpm build (including prebuild manifest validation). Adding/removing modules requires a dev restart or production rebuild. These checks do not start Docker, connect to a backend database, access PLC devices or publish a release.

The approved `ARCH-DOCKER-001` frontend image runs a fixed Node/pnpm lockfile build stage and copies its dist into
an Nginx runtime image. The runtime has no source or `node_modules` bind mount and proxies `/api/v1` to the Compose
`backend` service; it is a disposable MySQL smoke surface, not a production release artifact.

## Prebuilt dist deployment

The deployment [`docker-compose.prod.yml`](../deployment/python-javascript/docker-compose.prod.yml) uses pinned Nginx with this directory's existing `nginx.conf` and mounts `dist` read-only at `/usr/share/nginx/html/current`. Build with the checked-in pnpm lockfile before startup; a missing `dist/index.html` fails startup explicitly. Use `/api/v1` and explicitly disable mocks and demo accounts in the delivery command. The frontend Dockerfile uses the same build exclusion for demo accounts, including when its build argument is set to `true`. Prod uses the host-built dist. See [deployment preparation](../deployment/README.md#single-host-deployment).


## Business observation source selection

The four equipment status pages display configured cards from scoped latest snapshots. Temperature, drive and
cleaning monitoring display configured curves from separately retained process samples; energy samples are
independent of tasks. Administrators configure stable metric keys, labels, cards and curves. Missing values remain
missing, including chart gaps; a real zero remains a value. The current pages do not use a URL
`dataSource=legacy|http` switch or default to legacy data. Existing historical contracts and the original energy
statistics retain their own documented boundaries.

The source-independent [v2 machine contract](../../contracts/published/http-api/equipment-observation-v2/README.md)
defines authorized HTTP ingestion for SMA, third parties and other programs; it does not claim that a particular
SMA or PLC has been integrated. See the [r10 guide](../../docs/equipment-status-process-monitoring.md#r10-guide) for
configuration, display, history and access.

The [Plan and Performance candidate](../../contracts/published/http-api/generic-task-workflow-v2/README.md) uses current field definitions and the existing list routes. Both pages display Shanghai business times and remember column widths locally. Administrators open the standalone local field pages at `/plan/local-fields` and `/performance/local-fields` from the sidebar under Plan Management or Performance Management. The Shared Field Management entries under Plan and Performance both open the same standalone page and use the same shared configuration. Performance detail can open ordinary plan creation when no plan exists.

See the [Plan and Performance User Guide](../docs/generic-plan-performance-guide.md) for operations and API simulations, or the [field settings quick guide (Chinese)](FIELD_SETTINGS_GUIDE.zh-CN.md).

## Quality Management

The Quality list shows structured task results. Authorized users can create one result per task number and edit fields that permit manual entry. Old inspection links resolve to the Quality list through its existing access check. The hidden `quality.control` page ID maintains compatibility with existing grant lists. Administrators manage definitions under Local Field Management, and both lists use the shared local column-width preferences. [Quality HTTP contract](../../contracts/published/http-api/quality-results-v1/README.md)

In **Energy Management → Configuration → Write registration**, administrators manage source keys, names and enabled state with the existing user session. Meter metrics remain in their own tab. [Energy ingest contract](../../contracts/published/http-api/energy-registered-ingest-v1/README.md)

**Energy Management → Configuration** opens on **Sampling Groups**. The card order is Sampling Groups, Meters, Meter Metric Configuration, Curve Settings, Write Registration, and Price Item Configuration. Enabled groups are offered for new metric and applicable curve references.

In **Energy Management → Configuration → Curve settings**, administrators configure one meter and sampling group per chart. **Energy Statistics** can use a saved group or query by meter. It uses the first enabled series for the summary. [Energy curve groups](../../contracts/published/http-api/energy-curve-groups-v1/README.md)

With filters blank, **Energy Statistics** shows up to 20 recent samples from the readable meter and sampling group with the most recent capture time. The chart header identifies the meter. Hover over the reading to preview usage and capture time, or click to pin the details. Auto refresh is off when the page opens. Enable it to refresh every five seconds while viewing recent samples. A fixed history range pauses it.

The Maintenance menu owns stop records, fault logs, maintenance logs and admin-only field management. The old stop bookmark `/auxiliary/stop` and `auxiliary.stop` page grant still apply. Fault logs use `maintenance.fault`. Scheduling remains under Auxiliary Management.

# AIIS ICS Architecture Frontend (JavaScript)

[Fresh installation without a proxy on Mac, Windows 11 and Linux](../deployment/docs/install.md)

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](../deployment/docs/sources.md)

[Windows single-host operations · Python + TS / JS](../deployment/windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

The application uses Ant Design Vue 4.2.6 with the PW theme and shared controls.

Chinese version: [README.zh-CN.md](README.zh-CN.md)

Energy statistics appear under **Energy Management** at `/monitor/consumption` with the existing page grant `monitor.energy`. Energy prices remain at `/auxiliary/price` with the existing page grant `auxiliary.price`. The old `/monitor/energy` URL is retired. A deployment still using `monitor.consumption` requires explicit owner review and grant migration. The page grant adds no API permission, meter scope or management access. [Retirement specification](../../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

The price page shows configured items in current cards, the entry form and daily history. Administrators maintain definitions under **Energy Management → Configuration → Pricing Items**. Missing prices display as a dash. [Pricing API](../../contracts/published/http-api/energy-pricing-v1/README.md)

This is the JavaScript Vue 3 + Vite Core frontend template. It contains login, the authenticated shell, system pages, the generic Plan/Performance pages and shared infrastructure. Consuming projects add business modules under src/app/<module>/.

## Native local development with C#

After approval to switch, stop the old joint launcher before using the same ports. From `platform-world/frontend-javascript` with the locked dependencies installed, copy [the example](.local-business.json.example) to `.local-business.json` once. Set `supervisor` and `operator` to arrays of public Registry page IDs, with operator grants a subset of supervisor grants. Empty arrays grant no role pages. Set `schedulingAdopted` to a Boolean. Copy only these public values manually if reusing existing JS settings. Never add credentials or backend settings.

Run `pnpm dev` without VITE_ process overrides and open http://127.0.0.1:5190 manually. Only `/api/v1` goes to http://127.0.0.1:18108. Start [C#](../backend-csharp/README.md) independently. An offline backend produces a proxy error. This source mode ignores dotenv files and disables mocks and demo accounts. Invalid selections, conflicting options and busy ports fail startup. The selector is ignored by Git, builds, preview and the existing container layout.

Restart after edits. To disable, stop Vite, move the selector outside the project and restart to restore regular Vite settings. Sign in again after switching. Logout and saves can commit real changes. Switching back cannot undo them.

## Stable boundaries

- src/app/moduleRegistry.js is the single manifest/locale discovery and validated assembly entrypoint.
- src/router/index.js and src/locales/index.js consume its active routes and bilingual messages.
- src/layouts/ contains shell structure only; business page behavior stays in its module.
- src/api/ contains auth/request/mock-mode infrastructure; business API facades belong to their module.
- The sidebar uses manifest navigation and the same access provider as route/default filtering. Required system remains enabled; optional modules can opt out of all four consumers.

## PW interface conventions

Use the [shared design principles](../../.codex/skills/frontend-ui/DESIGN.md#scope-and-theme-ownership) and [engineering guidance](../../.codex/skills/frontend-ui/FRAMEWORK.md#3-主题控制链) through the [frontend-ui guide](../../.codex/skills/frontend-ui/SKILL.md#3-文档路由). This Vue 3 + Vite + JavaScript application keeps its Ant Design Vue 4.2.6 components, theme and locale provider. For new projects, follow the [AIIS initialization decision](../../.codex/skills/aiis/INIT.md#1-初始化决策) and [template selection](../../.codex/skills/frontend-ui/FRAMEWORK.md#21-可运行模板与初始化流程). The industrial Vue default uses [TypeScript](../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-ts/README.md). Use the [JavaScript template](../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/README.md) when JavaScript is explicitly chosen or approved for retention, and the [legacy maintenance guidance](../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移) for existing Element Plus screens.

### Theme, shell and verification

- [PW theme tokens](src/styles/theme.css) define the light `#00738A` and dark `#65D3E4` primary fills. The foreground uses `--primary-on-solid`, hover uses `--primary-light`, pressed uses `--primary-dark`, subtle selection uses `--primary-subtle`, and keyboard focus uses `--focus-ring`.
- The [sign-in page](src/pages/login/index.vue) uses a shared theme background and a 32 CSS px shell radius. The logo, localized name and optional description sit vertically on the left and the form on the right. An 18 CSS px shield-check icon leads the title, aligned with the form fields. At narrow widths the brand stacks above the form, long text wraps and the page can scroll. See [brand configuration](#brand-logo-configuration) and [shared sign-in](../../.codex/skills/frontend-ui/DESIGN.md#sign-in).
- The [main layout](src/layouts/MainLayout.vue) centers three equal lines in its 40 × 40 CSS px navigation button. The shared order is clock, theme, fullscreen and language, with 44 × 44 CSS px circular tool buttons. Chinese offers `EN` and English offers `中`. After sign-in enters an authorized page, the top bar and tools move from their measured sign-in positions once over about 420 ms. Navigation, breadcrumbs and account controls fade in. Reduced motion shows the final layout immediately. See [shared controls](src/components/shell/HeaderUtilityCapsule.vue) and [transition](src/components/shell/loginTopbarTransition.js).
- Account for the content scrollbar when aligning the fixed top bar. On wide layouts extend it by 6 CSS px on each side and leave a 14 CSS px initial gap. At 768 CSS px and below match the content width and leave 12 CSS px. The content scrolls independently and keyboard focus hidden behind the top bar is brought back into view. Both glass surfaces use regular rounded corners where continuous corners are unsupported. Reduced transparency and forced colors use a solid surface with content scrolling below the bar. See [shared shell guidance](../../.codex/skills/frontend-ui/DESIGN.md#application-shell-and-navigation).
- The docked sidebar is 236 CSS px wide. Its outer right border spans the independently scrolling accessible menu and brand footer. The footer has no top divider. When collapsed, the floating menu opens from the navigation trigger 10 CSS px below the top bar. Pointer exit schedules collapse after about 180 ms. Escape closes it and returns focus to the trigger. Return to top targets the content scroll area. Follow the [PW layout](src/layouts/MainLayout.vue) for behavior.
- Verify using the site's actual browser viewport, or 1440 × 900 and 1024 × 768 CSS px for desktop and landscape tablet. Use both languages and themes. Also check sign-in at 390 CSS px, with long localized branding and keyboard traversal. Check focus, hover, pressed and selected states, keyboard and touch, fullscreen, sign-in failure and retry, session restoration, and access to dialog titles and footers with long body content. Check enabled text at 4.5:1 or higher and action icons and focus indicators at 3:1 or higher against the rendered surface. Include mobile and portrait tablets for relevant use cases. [Shared acceptance guidance](../../.codex/skills/frontend-ui/DESIGN.md#themes-responsive-behavior-and-acceptance)

### Workspaces, lists and actions

- Follow the [shared workspace layout](../../.codex/skills/frontend-ui/DESIGN.md#page-layout-and-workspaces) with [BaseCard](src/components/common/BaseCard.vue). When switching between at least two accessible workspaces updates the main card, use standalone buttons on a titleless, same-width upper card with no group backing. Align them to the lower card's title and content. Use `card-action-segmented--independent` with the shared large button style. With one accessible workspace, show the main card directly.
- Use [PwListCard](src/components/common/PwListCard.vue) for standard lists, with two sections without dedicated filters and three with filters. Second-section fields, readouts and filter buttons use 32 CSS px height and 12 CSS px corners. Field labels use 13 CSS px type with 20 CSS px line height. Card insets are 24 CSS px, or 16 CSS px at widths up to 600 CSS px. Dedicated filters have 16 CSS px above and below, with 12 CSS px from the divider to results. Search applies the criteria, and Reset restores page defaults and updates results. Keep the last filter group with the right-aligned buttons when wrapping. On the two-row Stop Records filter, line code, status, source and shift lead, followed by stop type, the time range and the buttons.
- Keep the table toolbar outside horizontal scrolling, with a 10 CSS px gap above the header matching the horizontal scroll track below the rows. The toolbar and pagination share a darker background and a minimum height of 40 CSS px. Round only their outer corners. Keep selection counts and available batch actions together on the left even when nothing is selected. Column-width reset stays on the right. On supported compact empty lists, use the 32 CSS px Ant Empty image with a 6 CSS px description gap and 14 CSS px above and below. Retain the table header, reset controls and pagination on successful empty results. Distinguish loading, empty results, denied access and request failures. Plan and Performance keep single-line ellipsis and the overflow title where used, with the full value in details. Lists, charts and metric cards share card insets. Keep full metric values, signs and units readable, and distinguish missing samples from measured zeros.
- Use the [table and local width rules](../../.codex/skills/frontend-ui/DESIGN.md#data-tables-and-local-column-preferences) and [shared local preference utility](src/utils/tableColumnWidths.js). PW uses 16 × 16 CSS px checkboxes with 3 CSS px corners. Center the selection checkboxes and highlight the whole selected row, including fixed columns. Boolean edit fields show state on the control itself. Follow the [action column rules](../../.codex/skills/frontend-ui/DESIGN.md#action-columns-and-row-actions) and [PW width measurement](src/components/common/useTableActionColumn.js). A 48 CSS px single action typically uses an approximately 80 CSS px column.
- Follow the [shared status and help rules](../../.codex/skills/frontend-ui/DESIGN.md#card-header-status-and-help). [ActionButton](src/components/common/ActionButton.vue) uses 40 CSS px for card actions, 32 CSS px for filters and 24 CSS px for row actions. Keep automatic refresh before the rightmost manual refresh where both are available. Use `row-actions` for right-aligned row buttons and `table-actions` for page groups. Details uses a neutral outline, Edit uses subtle teal fill, teal text and an approximately 1 CSS px teal outline, and Delete uses danger text. Use Ant Tooltip in the applicable page host, with `bottomLeft` for title help and `top` for short tool hints. Keep tooltip triggers focusable and named, support hover, focus and touch, and allow Escape to dismiss. See [Plan and Performance](src/app/plan/components/TaskPage.vue).
- [PwPagination](src/components/common/PwPagination.vue) follows the [shared footer sequence](../../.codex/skills/frontend-ui/DESIGN.md#table-footer-and-pagination), with page jump inside navigation when enabled and no size selector for fixed-size lists. Keep empty-state pagination with unavailable navigation disabled. The [maintenance records](src/app/maintenance/views/RecordsPage.vue) use 10, 20, 50 and 100 rows per page, defaulting to 20.

### Business dialogs

- Use Ant Modal with PW's `standard-form-dialog` theme wiring and the [shared dialog rules](../../.codex/skills/frontend-ui/DESIGN.md#business-dialogs-and-feedback). The title matches the main card at 16 CSS px, about 590 weight and 1.35 line height. Compact confirmations use 14 CSS px titles and 36 CSS px footer controls, with a width of 416 or 540 CSS px according to content. Ordinary form footer controls are 40 CSS px and resizable-table toolbar controls are 24 CSS px.
- Keep title and right-aligned footer reachable as the body scrolls. Read-only dialogs offer Close and forms offer Cancel with the existing Save or Confirm action. Destructive confirmation starts on Cancel. When dismissal is allowed, mask, Escape and Cancel close without submitting and restore focus to the trigger or workspace. Close the topmost nested layer first and preserve the parent draft and scroll lock. Follow each page's save-time restrictions. Preserve drafts on failure.
- The [curve settings editor](src/app/monitor/views/observations/admin.vue) puts one basic field on each row and the metric editor across the body, grouping the options and actions for each metric. A dedicated Clear belongs beside the input on the right, with an accessible name that identifies the field. The [task forms](src/app/plan/components/TaskPage.vue) show how it updates the field draft under the existing validation and save rules. Preserve unsaved batch edits if the dialog offers filtering, pagination or refresh. The [batch field editor](src/app/plan/views/shared-fields/index.vue) edits a separate draft and Cancel discards it. [Observation records and metric columns](src/app/equipment/components/observations/RecordList.vue) show the table-dialog wiring.

### Business time and date filters

- Follow the [cross-runtime time contract](../../AGENTS.md#7-时间与时区). Display PW business times in `Asia/Shanghai`, with the default 24-hour format `YYYY-MM-DD HH:mm:ss`. Display fractions of a second for diagnostics or a defined business need and keep storage, API, IPC and log precision intact. Explain the timezone and actual field in page or field help. Label range inputs by business field and granularity, with **Start** and **End** placeholders. Use **Select month**, **Select date** or **Select date and time** for single values and explain empty-input behavior. A calendar-day range includes the entire end date.
- [Plan and Performance](src/app/plan/components/TaskPage.vue), [Task Quality](src/app/quality/views/results/QualityList.vue) and [Acquisition History](src/app/acquisition-data/views/history/index.vue) use Ant Design Vue `RangePicker`. Plan, Performance and Task Quality accept either bound alone. If an end time is provided, send `endInclusive=true` to include the exact instant. Acquisition History requires both bounds for an explicit range, allows equal bounds, permits up to and including seven days, and sends `endInclusive=true`. Clearing the range returns the latest 50 samples. Other consumers can omit the option where the published API defaults to a half-open range. See the [Plan and Performance guide](../docs/generic-plan-performance-guide.md#2-pages-and-permissions) and the published [generic task](../../contracts/published/http-api/generic-task-workflow-v2/README.md), [quality results](../../contracts/published/http-api/quality-results-v1/README.md) and [PLC facts](../../contracts/published/http-api/plc-facts-v2/README.md) contracts.

### Historical design references

Resolve links in historical tasks against the path and version in effect when they were recorded. From the repository root, use `git show <commit>:<directory>/<file>` with either `DESIGN.md` or `DESIGN.zh-CN.md` and the pinned versions below. Use a task's own fingerprints and evidence when it calls for a specific earlier revision.

| Directory | Commit |
| --- | --- |
| `platform-world/frontend-javascript` | `a7c0fddc1ce0e6b0cb4740b94eeedb7944e6c0bb` |
| `frontend-js` | `2b4c529bb2980e8a57655834ea8216c3fcda5173` |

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

Page access and action permissions are separate. Login returns `user.capabilities`. Restored sessions fetch `GET /auth/me` before entering a protected page. The client never grants actions from cached capabilities, and logout clears the session. If capabilities are missing, controlled write actions stay hidden. The backend checks each request.

Creating a missing plan from performance details requires both `plan.list` and `plan.write`. Scheduling changes require both `scheduling.write` and the records response’s `canWrite`. Configuration uses `scheduling.config`. Row, role and field restrictions still apply. Dictionary requests use `/system/dictionaries` and `/system/dictionary-items`. Quality details use `/quality/results/by-taskno/{taskNo}` under the configured API root.

Host `pnpm dev` and `pnpm build` share the Git-ignored `.env`. For [Windows production](../deployment/docs/windows.md), also copy [.env.production.example](.env.production.example) to `.env.production` to override the API prefix, mocks and demos.
[C# + JS Docker Dev](../deployment/linux-dev.md) uses this directory’s `.env.docker.dev`. The launcher copies the [example](.env.docker.dev.example) only when the file is missing. For Python + JS, use [host-source development](../deployment/README.md#host-source-development-with-database-only).

Vite reads `.env`,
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

See the [sign-in page](src/pages/login/index.vue) and [shared BrandLogo](src/components/shell/BrandLogo.vue) for the brand layout and asset wiring.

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

The Python + JS production [Compose file](../deployment/python-javascript/docker-compose.prod.yml) uses pinned Nginx with this directory's existing `nginx.conf` and mounts `dist` read-only at `/usr/share/nginx/html/current`. Build with the checked-in pnpm lockfile before startup; a missing `dist/index.html` fails startup explicitly. Use `/api/v1` and explicitly disable mocks and demo accounts in the delivery command. The frontend Dockerfile uses the same build exclusion for demo accounts, including when its build argument is set to `true`. Prod uses the host-built dist. See [deployment preparation](../deployment/python-javascript/README.md).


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

See the [Plan and Performance User Guide](../docs/generic-plan-performance-guide.md) for operations and API simulations, or the [field settings quick guide (Chinese)](../docs/FIELD_SETTINGS_GUIDE.zh-CN.md).

## Acquisition Data

In Realtime Data, filter by PLC and DB to browse the latest value of each point. Pages can span multiple acquisition cycles. For a single cycle, open Acquisition History, select a Shanghai time range (inclusive end), then open the sample details. Check the sample ID, ingest contract and total. Each page shows up to 100 points.

The page requests `fullSample=true` for details. It has no setting to identify a v2-only server in advance. Missing or null contract metadata is shown as unrecorded and accepts at most 512 points. Only explicit `plc-facts/v3` allows up to 1024. If the version or count check fails, verify the read service and refresh history.

## Quality Management

The Quality list shows structured task results. Authorized users can create one result per task number and edit fields that permit manual entry. Old inspection links resolve to the Quality list through its existing access check. The hidden `quality.control` page ID maintains compatibility with existing grant lists. Administrators manage definitions under Local Field Management, and both lists use the shared local column-width preferences. [Quality HTTP contract](../../contracts/published/http-api/quality-results-v1/README.md)

The [Task Quality variant](src/app/quality/views/results/QualityList.vue) at `/quality/list` uses server-side filtering and pagination. It defaults to 20 rows with localized 10, 20, 50 and 100 rows-per-page labels, and retains the size selector on empty results. Task number and target score absorb surplus width. The opaque actions column stays pinned right and the width reset above the table remains available on empty results. Keep date, page-size and help popups in the page host and Boolean choices anchored to the scrolling dialog body. While saving, keep the form open. Mask, Escape or Cancel discard the draft when dismissal is allowed. On failure, preserve the draft and feedback. Dismissal restores focus and leaving the page cleans up its popup host.

In **Energy Management → Configuration → Write registration**, administrators manage source keys, names and enabled state with the existing user session. Meter metrics remain in their own tab. [Energy ingest contract](../../contracts/published/http-api/energy-registered-ingest-v1/README.md)

**Energy Management → Configuration** opens on **Sampling Groups**. The card order is Sampling Groups, Meters, Meter Metric Configuration, Curve Settings, Write Registration, and Price Item Configuration. Enabled groups are offered for new metric and applicable curve references.

In **Energy Management → Configuration → Curve settings**, administrators choose a sampling group per chart and a meter and metric per series. **Energy Statistics** opens the overview when enabled groups are visible, with one card per group, and also offers individual charts and manual queries. Every chart shares the Shanghai date-time filter. Multi-meter charts show each enabled series in legend order in the statistics popover, with its own reading, sample time, usage and status. Configured single-meter charts summarize their first enabled series. [Energy curve groups](../../contracts/published/http-api/energy-curve-groups-v2/README.md)

With filters blank, manual queries in **Energy Statistics** show up to 20 recent samples from the readable meter and sampling group with the most recent capture time. The legend identifies the meters. Hover over the status button to preview details, or click to pin them. Auto refresh is off when the page opens. Enable it to refresh every five seconds while viewing recent samples. A fixed history range pauses it.

The Maintenance menu owns stop records, fault logs, maintenance logs and admin-only field management. The old stop bookmark `/auxiliary/stop` and `auxiliary.stop` page grant still apply. Fault logs use `maintenance.fault`. Scheduling remains under Auxiliary Management. Operators may archive resolved faults manually. See [configuration and write examples](../../contracts/published/http-api/maintenance-records-v1/README.md) for operator, cause, corrective action and outcome.

Use `/maintenance/log` with the `maintenance.log` page grant. Add one log per maintenance event. Enter an equipment code and choose a maintenance project. The date defaults to today in Shanghai and the operator to the signed-in username. Both are editable. Line, task, content, interval and notes are optional. Distinguish repeats by log ID. Filter by equipment code. Legacy item names and IDs are retired. A missing historical code is displayed explicitly. The form previews the due date and status only with an interval (including zero days), then reloads the server result after saving and at Shanghai midnight.

The [Maintenance Field Management variant](src/app/maintenance/views/FieldsPage.vue) at `/maintenance/fields` uses an admin-only workspace under the authenticated shell. The upper card switches between Stop, Fault and Maintenance. Save widths locally by workspace and field, let the name column absorb spare width and keep horizontal scrolling inside the table. Keep Reset column widths and pagination on empty results. Pagination defaults to 20 with 10, 20, 50 and 100 rows per page. Keep popup layers within the page host and type options above the mask and anchored to the independently scrolling form. Mask and Escape cancel and restore focus when dismissal is available. Validation or save failures keep the draft. Verify widths, paging, popup contrast and cleanup on exit along with the standard viewport checks.

Administrators can manage stop types and maintenance projects at [Configuration Management](src/app/maintenance/views/TypesPage.vue) (`/maintenance/types`). For example, add and enable lubrication with labels 设备润滑 and Equipment lubrication. Operators can then select it in the log. The ledgers use the saved bilingual labels. Disabled types remain available for history and filters, and enabled types are offered when assigning a value. Unknown historical values display their stored code. The stop editor previews status from its time fields, and the list and detail use the API result. Apply [the maintenance migration](../backend-python/app/maintenance/README.md) before using type settings.

## Scheduling

Scheduling contributes calendar, records and configuration routes through the module registry. Set `VITE_SCHEDULING_ADOPTED=true` after backend adoption and access configuration.

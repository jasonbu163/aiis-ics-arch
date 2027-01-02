# AIIS ICS Architecture Code Index

This is a grep-friendly topology index, not a second README. Update it only when
source topology or important entrypoints change.

## Root

- [AW manual workflow](.github/workflows/aw-packaging.yml) · [inactive tag template](.github/templates/aw-packaging.yml.in) — [native build](.github/scripts/aw-packaging/build.py), [package checks](.github/scripts/aw-packaging/packages.py), [source and draft controls](.github/scripts/aw-packaging/release.py), [offline tests](.github/scripts/aw-packaging/test_offline.py) and [delivery guide](docs/multiplatform-build-and-delivery.md).
- SMA pilot tools — [artifact checks](.github/scripts/sma-artifacts.mjs), [synthetic tests](.github/scripts/sma-artifacts.test.mjs) and [build guide](automation-world/semantic-mapping-agent/BUILD.md).
- `platform-world/backend-python/` — FastAPI, SQLAlchemy, Alembic and Core module registry.
- `platform-world/backend-csharp/` — independent C# Plan learning slice; three direct-MySQL APIs, no login; [Development profile](platform-world/backend-csharp/Properties/launchSettings.json); [local source index](platform-world/backend-csharp/CODE_INDEX.md).
- `platform-world/frontend-javascript/` — JavaScript Core web shell, route/locale discovery and system UI.
- `automation-world/field-flow-studio/` — Tauri workflow editor, versioning, selected-node tests and JSON exchange, with legacy CA compatibility entries.
- `automation-world/field-flow-{rust,python,csharp}/` — independent runtime projects. [C++](automation-world/field-flow-cpp/README.md) is planned.
- [Windows PowerShell operations](platform-world/deployment/windows/pw.ps1) — Python or [C# adapter](platform-world/deployment/windows/csharp.mjs) with TS/JS for install, start, stop, update and backup.
- [PW source selection and connectivity](platform-world/deployment/sources.mjs) — [target engine preparation](platform-world/deployment/lib/prepare.mjs), [Dev image reuse](platform-world/deployment/lib/prepared.mjs) and [offline lifecycle checks](platform-world/deployment/tests/prepared.test.mjs), [fresh installation guide](platform-world/deployment/docs/install.md) and [locked Windows packaging](platform-world/backend-csharp/scripts/package-windows.ps1).
- [PW storage](platform-world/deployment/docs/storage.md) — [policy](platform-world/deployment/mysql-policy.json), [registration](platform-world/deployment/lib/storage.mjs), [bind checks](platform-world/deployment/lib/bind.mjs), [new bind policy](platform-world/deployment/docker-compose.bind-case.yml), [exclusive volume](platform-world/deployment/docker-compose.volume.yml), [database-only](platform-world/deployment/database-only.mjs), [offline Settings check](platform-world/deployment/python-typescript/validate_settings.py) and [isolated recovery](platform-world/deployment/python-typescript/rehearse_storage.py).
- [PW Compose project naming](platform-world/deployment/lib/project.mjs) — shared naming rules for Docker Dev, database-only and single-site Prod.
- [Initial administrator](platform-world/deployment/lib/bootstrap.mjs) — Docker Dev and single-site Prod bootstrap inputs and [offline checks](platform-world/deployment/tests/bootstrap.test.mjs).
- [Component environment selection](platform-world/deployment/lib/component-env.mjs) — per-key Docker Dev and managed Prod inputs, [role checks](platform-world/deployment/windows/permissions.mjs) and [configuration guide](platform-world/deployment/docs/configuration.md).
- [Docker Dev](platform-world/deployment/dev.mjs) — [Mac and Linux](platform-world/deployment/dev.sh), [Windows](platform-world/deployment/dev.ps1), [internal MySQL](platform-world/deployment/docker-compose.dev.yml) and [pair switching](platform-world/deployment/linux-dev.md).
- [PW deployment](platform-world/deployment/README.md) — host-source development, database-only and Python + JavaScript production compatibility.
- [Python + TypeScript](platform-world/deployment/README.md#python-and-typescript) — [shared development database](platform-world/deployment/python-typescript/docker-compose.dev.yml), [production dist](platform-world/deployment/python-typescript/docker-compose.prod.yml) and [standalone site](platform-world/deployment/standalone/python-typescript/compose.yml).
- [PW TypeScript frontend](platform-world/frontend-typescript/CODE_INDEX.md) — Vue application, typed registry, module APIs and standalone build.
- [AI World](ai-world/README.md) — planning documentation only.
- `contracts/` — root Core hub for cross-runtime public contracts; source truth remains in code.
- `docs/` — root-PLAN-owned durable cross-repository and process documentation, indexed by a bilingual README pair.
- `plans/` — current root architecture task bundles.

## Backend entrypoints

- [MySQL maintenance](platform-world/backend-python/scripts/maintenance/db.py) — [TLS and grants](platform-world/backend-python/scripts/maintenance/db_connection.py), [shared Alembic steps](platform-world/backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py), [offline checks](platform-world/backend-python/scripts/maintenance/test_db_offline.py), [shell](platform-world/deployment/db.sh), [PowerShell](platform-world/deployment/db.ps1), [Node](platform-world/deployment/db.mjs) and [forwarding tests](platform-world/deployment/tests/db.test.mjs).

- `platform-world/backend-python/main.py` — production/package entrypoint.
- `platform-world/backend-python/run.py` — local reload entrypoint.
- `platform-world/backend-python/settings.py` — environment and database configuration.
- `platform-world/backend-python/core/role_permissions.py` — pure role arrays, hierarchy and manifest-owner grant filtering.
- `platform-world/backend-python/tests/test_role_api_permission_startup.py` — no-DB composition, configuration-source and maintenance-order regressions.
- `platform-world/backend-python/app/module_registry.py` — manifest-based module discovery and router/model registration.
- `platform-world/backend-python/app/router.py` — explicit Core/user/control-agent route boundary.
- `platform-world/backend-python/app/energy/manifest.py` — unique price owner and independent read/manage permissions.
- `platform-world/backend-python/app/energy/api/energy_pricing.py` — current prices, hourly history and writes through private and integration routers mounted by `platform-world/backend-python/app/energy/api/routes.py`.
- `platform-world/backend-python/app/energy/models/energy_pricing.py` / `schemas/energy_price.py` — EnergyPriceItem, EnergyPriceHourMeta and EnergyPriceItemHour persistence and local JSON number contract.
- `platform-world/backend-python/app/energy/crud/async_energy_price.py` — transactional dynamic item-hour queries and writes.
- `platform-world/backend-python/alembic/versions/20261013_1200_a6c8e0f2b4d6_add_public_energy_prices.py` — one-table successor to the unchanged Core root.
- `platform-world/backend-python/tests/test_energy_price_api.py` / `test_energy_price_service.py` / `test_energy_price_migration.py` — no-DB HTTP, transaction, SQL and metadata checks.
- `platform-world/backend-python/app/equipment_observation/` — configurable equipment cards, multi-region history, independent energy statistics, administration and registered-source ingest.
- `platform-world/backend-python/app/equipment_observation/services/write_sources.py` — write registration, legacy identity collision guard and source mapping.
- `platform-world/backend-python/app/equipment_observation/services/registered_ingest.py` — canonical sample identity and transactional registered-source writes.
- `platform-world/backend-python/app/equipment_observation/services/async_metric_definitions.py` — writable metric discovery for enabled observation and energy sources.
- `platform-world/backend-python/alembic/versions/20261120_1600_e9f3b5d7c021_observation_write_sources.py` — guarded single-table source registration.
- `contracts/published/http-api/observation-write-sources-v1/` — token-free observation API and admin registration contract.
- `platform-world/backend-python/app/equipment_observation/models/energy_write_source.py` / `services/energy_write_sources.py` — independent energy registration and source lifecycle.
- `platform-world/backend-python/app/equipment_observation/services/energy_registered_ingest.py` — same-capture-time batch identity, receipt replay and atomic meter samples.
- `platform-world/backend-python/alembic/versions/20261124_2300_b52e9c416a07_energy_write_sources.py` — additive energy registration successor.
- `platform-world/frontend-javascript/src/app/energy/components/EnergyWriteSources.vue` — energy configuration write registration tab.
- `contracts/published/http-api/energy-registered-ingest/` — current group-first registered batch contract and metric discovery.
- `contracts/published/http-api/energy-registered-ingest-v1/` — historical meter-first write contract and current administrator registration reference.
- `contracts/published/http-api/energy-registered-ingest-v2/` — historical `/v2` group-first write contract and shared receipt vectors.
- `platform-world/backend-python/app/equipment_observation/models/energy_sampling_group.py` / `services/energy_sampling_groups.py` — shared bilingual catalog and locked reference validation.
- `platform-world/backend-python/app/equipment_observation/api/energy_sampling_group_contract.py` — strict administrator catalog schema and error responses.
- `platform-world/backend-python/alembic/versions/20261128_1600_2acfa1b798e4_energy_sampling_groups.py` — guarded legacy-key backfill and recovery.
- `platform-world/frontend-javascript/src/app/energy/components/EnergySamplingGroups.vue` — catalog management, filters and compact editor.
- `platform-world/backend-python/tests/test_energy_sampling_groups.py` / `platform-world/backend-python/tests_mysql/test_energy_sampling_groups_mysql.py` — catalog authorization, backfill, transactional locking and receipt tests.
- `platform-world/frontend-javascript/tests/module-registry/energy-sampling-groups.test.mjs` — workspace order, catalog options and bilingual labels.
- `platform-world/backend-python/app/equipment_observation/services/energy_public_reads.py` / `api/energy_public_read_contract.py` — token-free latest and historical sample projection and OpenAPI shapes.
- `platform-world/backend-python/app/equipment_observation/services/async_energy_task_usage.py` — task-attributed usage and boundary checks in one MySQL read view.
- `platform-world/backend-python/tests/test_energy_task_usage.py` / `platform-world/backend-python/tests_mysql/test_energy_task_usage_mysql.py` — usage calculation, contract and isolated MySQL coverage.
- `platform-world/backend-python/tests/test_energy_public_reads.py` / `platform-world/backend-python/tests_mysql/test_energy_public_reads_mysql.py` — isolated HTTP, MySQL, pagination and consumer-example checks.
- `contracts/published/http-api/energy-public-reads-v1/` — read-only integration contract, OpenAPI, and synthetic examples.
- `platform-world/backend-python/app/equipment_observation/models/energy_meter.py` — independent persisted meter definitions and read roles.
- `platform-world/backend-python/app/equipment_observation/services/energy_meters.py` — database catalog, compatibility profile overlay and transactional edits.
- `platform-world/backend-python/app/equipment_observation/api/energy_meter_contract.py` — administrator meter API schema.
- `platform-world/backend-python/alembic/versions/20261125_1100_9e0c5d41b7a2_energy_meters.py` — guarded energy meter migration.
- `platform-world/frontend-javascript/src/app/energy/components/EnergyMeters.vue` — bilingual meter management and role editing.
- `contracts/published/http-api/energy-meters-v1/` — authenticated management API contract and OpenAPI.
- `platform-world/backend-python/app/equipment_observation/models/energy_curve_group.py` — energy curve configuration and ordered meter bindings.
- `platform-world/backend-python/app/equipment_observation/crud/async_energy_curve_groups.py` / `services/async_energy_curve_groups.py` — scoped reads, metric validation and row-locked partial updates.
- `platform-world/backend-python/app/equipment_observation/api/energy_curve_contract.py` — Bearer curve group schemas and documented error envelopes.
- `platform-world/backend-python/alembic/versions/20261125_1400_af6d8b2c4e90_energy_curve_groups.py` — guarded energy curve group successor.
- `platform-world/backend-python/tests/test_energy_curve_groups.py` / `platform-world/backend-python/tests_mysql/test_energy_curve_groups_mysql.py` — isolated HTTP and MySQL migration, scope and concurrency checks.
- `platform-world/frontend-javascript/src/app/energy/components/EnergyCurveGroups.vue` / `views/consumption.vue` — curve management editor and saved or manual statistics.
- `platform-world/frontend-javascript/src/app/energy/components/EnergyCurveStatus.vue` — latest reading and usage details with hover preview and click to pin.
- `platform-world/backend-python/alembic/versions/20261211_1200_e8c6b2a4d019_energy_curve_meter_bindings.py` — guarded curve binding backfill, reconciliation and reversible single-meter conversion.
- `contracts/published/http-api/energy-curve-groups-v2/` — same-sampling-group multi-meter configuration and statistics reads.
- `contracts/published/http-api/energy-curve-groups-v1/` — energy curve configuration and statistics read contract.
- `platform-world/backend-python/tests/test_machine_api_retirement.py` — retired endpoints, source checks, read-only discovery and registered writes.
- `platform-world/backend-python/app/plc_facts/services/observation_evidence.py` — retained r8 task attribution helper; r10 observation ingest does not require PLC evidence.
- `platform-world/backend-python/alembic/versions/20261116_1800_8c0e2a4d6f18_add_equipment_observation.py` — explicit seven-table r8 successor.
- `platform-world/backend-python/alembic/versions/20261117_1200_9d1f3a5c7e20_observation_bundles.py` — guarded r10 bundle, archive and independent energy successor.
- `platform-world/backend-python/alembic/versions/20261118_1645_c9e1a3b5d720_retire_legacy_observation.py` — guarded forward retirement of 18 empty legacy tables; current receipts stay intact.
- `platform-world/backend-python/alembic/versions/20261119_1700_d8f2a4c6b915_observation_receipt_separation.py` — guarded observation table renames and ID-preserving energy receipt separation.
- `platform-world/backend-python/tests/test_observation_receipt_separation.py` / `platform-world/backend-python/tests_mysql/test_observation_receipt_separation_mysql.py` — migration graph, database structure and three-route retry proofs.
- `platform-world/backend-python/tests/test_observation_retirement.py` — source graph, metadata and the 22 retired operations.
- [Historical observation regressions](platform-world/backend-python/tests/historical_observation/README.md) — exact pre-retirement tests and pinned reproduction source.
- `contracts/published/http-api/equipment-observation-v2/` — retired machine discovery and ingest contracts, historical examples and private-profile template.
- `platform-world/backend-python/app/plc_facts/api/v2.py` — sample upload, exact point reads, scoped realtime browsing and sample history.
- `platform-world/backend-python/app/plc_facts/{api,schemas,models}/consumption.py` and `{crud,services}/async_consumption.py` — committed sample stream, fenced consumers, pending deliveries and atomic ACK.
- `platform-world/backend-python/alembic/versions/20261119_1500_da6c32f8a701_acquisition_consumption.py` — guarded forward migration and retained-history indexing.
- `platform-world/backend-python/app/plc_facts/{api,schemas,models}/source_registry.py` and `{crud,services}/async_source_registry.py` — single-table registry, transactional admission, takeover and confirmed deletion.
- `platform-world/backend-python/app/plc_facts/services/sync_source_registry_import.py` / `platform-world/backend-python/scripts/plc_facts_maintenance/source_registry.py` — historical r2 source import and recovery export, used from the frozen predecessor.
- `platform-world/backend-python/alembic/versions/20261113_0800_6a8c0e2b4d16_acquisition_source_registry.py` — historical guarded six-table registry successor.
- `platform-world/backend-python/alembic/versions/20261113_1600_7b9d1f3a5c7e_plc_source_registry_single.py` — guarded one-table registry migration and fact reconciliation.
- `platform-world/backend-python/app/plc_facts/models/v2.py` — `plc_facts_history` stores complete samples; `plc_facts_latest` stores the latest value of each point.
- `platform-world/backend-python/alembic/versions/20261111_1030_4e6a8b0d2f14_finalize_plc_facts_tables.py` — guarded forward migration for the two fact tables and historical source type.
- `platform-world/backend-python/tests/test_acquisition_data_browse.py` / `test_acquisition_facts_migration.py` and `platform-world/backend-python/tests_mysql/test_acquisition_facts_r2.py` — acquisition query, contract, migration and recovery checks.
- [Acquisition development OpenAPI](contracts/published/http-api/plc-facts-v2/openapi-acquisition-dev.json) — current v2 sample uploads and scoped reads without Bearer credentials. [Accepted r2 snapshot](contracts/published/http-api/plc-facts-v2/openapi-acquisition-r2.json)
- `platform-world/backend-python/projection/registry.py` — shared handler descriptors used by current business modules.
- `platform-world/backend-python/alembic/` — single `d4e6f8a0b2c4` Core root migration for fourteen tables plus static parity coverage.
- [Backend scripts](platform-world/backend-python/scripts/README.md) — six tool groups, access requirements and write effects.
- `platform-world/backend-python/Dockerfile` — Python production and shared maintenance image with the backend `.dockerignore` allowlist.
- `platform-world/backend-python/Dockerfile.dev` — dependency image built with `Dockerfile.dev.dockerignore` for the source-mounted development service.

## Frontend entrypoints

- `platform-world/frontend-javascript/src/router/` — router creation, auth guards and active Registry route consumption.
- `platform-world/frontend-javascript/src/app/moduleManifest.js` — pure manifest/locale validation, normalization, sorting and access consumers.
- `platform-world/frontend-javascript/src/app/moduleRegistry.js` — single Vite manifest/locale discovery and active assembly.
- `platform-world/frontend-javascript/src/app/system/` — system and user administration.
- `platform-world/frontend-javascript/src/app/aiis_demo/` — default-disabled offline module example.
- `platform-world/frontend-javascript/src/locales/` — global dictionaries and module locale assembly.
- `platform-world/frontend-javascript/src/styles/` — Core theme tokens and shared layout styles.
- `platform-world/frontend-javascript/src/components/` — shared Core UI components.
- `platform-world/frontend-javascript/src/components/navigation/ModuleNavigation.vue` — generic group/leaf menu and icon fallback.
- `platform-world/frontend-javascript/src/app/plan/` / `platform-world/frontend-javascript/src/app/performance/` — generic task list, detail, field settings and actions; old dashboard is disabled.
- `platform-world/frontend-javascript/src/app/acquisition-data/` — paginated realtime PLC points and DB sample history with optional filters, source labels and sample details.
- `platform-world/frontend-javascript/src/app/{equipment,monitor}/views/observations/` — configurable cards, curves and administrator pages; `equipment/components/observations/RecordList.vue` provides configurable metric columns and separate snapshot and history editors.
- `platform-world/frontend-javascript/src/app/energy/` — energy menu, statistics and configurable hourly prices, meter definitions and sample review; statistics reuse the process time-series chart.
- `platform-world/frontend-javascript/src/app/acquisition-data/views/sources/index.vue` — administrator source list, copyable parameters, confirmed takeover and deletion.
- `platform-world/frontend-javascript/src/utils/tableColumnWidths.js` — shared local column-width preferences keyed by table and field.
- `platform-world/frontend-javascript/src/utils/useFittedTableColumns.js` — fits configured column widths and shares surplus space among flexible data columns.
- `platform-world/frontend-javascript/src/components/common/PwListCard.vue` — shared two- and three-section list layout for headers, filters, table tools, content and pagination.
- `platform-world/frontend-javascript/src/components/common/ClientPaginatedTable.vue` — shared client-side pagination for already-loaded table rows, including empty results and scope changes.
- `platform-world/frontend-javascript/src/components/common/useTableActionColumn.js` — measures header text and visible action groups for the right-pinned Ant table column.
- `platform-world/frontend-javascript/src/components/common/PwPagination.vue` — Ant page controls with the established PW list order.
- `platform-world/frontend-javascript/src/components/common/pwFeedback.js` — app-context Ant messages and confirmations, popup Escape routing, and focus restoration after modal close.
- `platform-world/frontend-javascript/src/components/navigation/navigationIcons.js` — stable Registry icon mapping.
- `platform-world/frontend-javascript/src/components/common/usePwAntPage.js` — PW theme tokens, locale, and page-owned popup host shared by QualityList and the maintenance field pilot.
- `platform-world/frontend-javascript/src/config/systemName.js` — independent bilingual build-time system names and optional login descriptions consumed through global i18n.
- `platform-world/frontend-javascript/src/App.vue` — root view and reactive system-name browser title.
- `platform-world/frontend-javascript/tests/module-registry/system-name.test.mjs` — independent name fallback, optional description and literal-text i18n contracts.
- `platform-world/frontend-javascript/src/config/brand.js` / `brandOptions.js` — bundled Logo discovery and pure alignment/glow options.
- `platform-world/frontend-javascript/src/components/shell/BrandLogo.vue` — shared login/shell image contain sizing and three glow regions.
- `platform-world/frontend-javascript/src/assets/brand/demo-organization-logo.svg` — generic public fallback asset.
- `platform-world/frontend-javascript/tests/module-registry/brand-options.test.mjs` — safe resource, alignment and glow contract matrix.
- `platform-world/frontend-javascript/src/config/pageAccess.js` — shared pure role-array, subset and active-page validation.
- `platform-world/frontend-javascript/scripts/check-page-access.mjs` — effective Vite mode/local/process configuration checker.
- `platform-world/frontend-javascript/tests/module-registry/page-access.test.mjs` — grant failures, role decisions, env precedence and bilingual pilot regression.
- `platform-world/frontend-javascript/scripts/check-module-manifests.mjs` — dependency-free prebuild contract checker.
- `platform-world/frontend-javascript/tests/module-registry/` — pure registry and actual source regression matrix.
- `platform-world/frontend-javascript/Dockerfile` — locked pnpm source build copied into the Nginx runtime image.
- `platform-world/frontend-javascript/Dockerfile.dev` — pinned dependency image for the source-mounted Vite development service.
- `platform-world/frontend-javascript/nginx.conf` — SPA serving and `/api/v1` proxy to the Compose backend service.

Manifest-driven navigation shares the Registry and consumer-supplied page access checks.

## Docker entrypoints

- [Python container settings](platform-world/deployment/python-typescript/app.env.example) — application template for Dev and Prod. Set Python API grants in the backend [Dev](platform-world/backend-python/.env.dev.example) or [managed Prod](platform-world/backend-python/.env.prod.example) file. Set page access in the matching frontend directory. See [current and legacy paths](platform-world/deployment/docs/configuration.md#env-paths) and the [Win11 command reference](platform-world/deployment/windows/external.md#win11-ops).
- [Docker Dev launcher](platform-world/deployment/dev.mjs) — [Python + TS](platform-world/deployment/python-typescript/docker-compose.dev.yml) and [C# + JS](platform-world/deployment/csharp-javascript/docker-compose.dev.yml) share the same private MySQL instance and switch one pair at a time.
- `platform-world/deployment/docker-compose.database-only.yml` — base MySQL 8.4.6 service and original development volume.
- [Isolated MySQL verification](platform-world/deployment/python-typescript/verify_empty_mysql.py) — run an approved fresh-instance migration or refusal scenario against a reviewed production image. [Compose settings](platform-world/deployment/python-typescript/.env.prod.example).
- [Windows installation](platform-world/deployment/docs/windows.md) — [private MySQL](platform-world/deployment/docker-compose.database-only.private.yml), [application network](platform-world/deployment/docker-compose.app-private.yml) and [first initialization](platform-world/deployment/init-db.mjs) for Python with TS or [JS](platform-world/deployment/python-javascript/README.md).
- [Legacy database-only port override](platform-world/deployment/docker-compose.database-only.prod.yml) — separate project, MySQL settings and persistent volume for [Python + TS production](platform-world/deployment/README.md#production-and-standalone-delivery).
- `platform-world/deployment/python-javascript/docker-compose.prod.yml` — image-built backend and Nginx with prebuilt host dist and external MySQL.
- [Standalone Compose](platform-world/deployment/standalone/python-javascript/compose.yml), [backend port override](platform-world/deployment/standalone/python-javascript/compose.backend-port.yml) and [interpolation example](platform-world/deployment/standalone/python-javascript/.env.example) — offline image delivery.
- [Native Nginx](platform-world/deployment/frontend/nginx/nginx-native.conf) and [IIS](platform-world/deployment/frontend/iis/web.config) — standalone Web adapters.

## Field Flow Studio entrypoints

For SMA, FFS and each FF runtime, see the [development guides and code indexes](automation-world/docs/README.md#development-entry-points) · [开发指南与代码索引](automation-world/docs/README.zh-CN.md#开发入口).

- `automation-world/field-flow-studio/src-tauri/src/commands/ca_flow.rs` and `src-tauri/src/domain/ca_flow.rs` — Studio workflow commands and graph types.
- `automation-world/field-flow-studio/src-tauri/src/commands/` — Tauri IPC adapters. The legacy headless collector was retired.
- `automation-world/field-flow-studio/src-tauri/src/domain/` — runtime contracts and state types.
- `automation-world/field-flow-studio/src-tauri/src/services/` — workspace revisions, local TIA drafts, catalog bindings and single-node tests. Legacy CA snapshot services remain separate.
- `automation-world/field-flow-studio/src-tauri/src/infrastructure/` — configuration, PLC/S7, logging and database adapters.
- `automation-world/field-flow-studio/src/app/` — module-local console views and translations.
- `automation-world/field-flow-studio/config/` — sanitized, default-off YAML shape examples.

Database engine settings and YAML upload are deferred to `CA-CONFIG-001`.

## Documentation entrypoints

- [Root ROADMAP](ROADMAP.md) / [中文](ROADMAP.zh-CN.md), [root PLAN](PLAN.md) / [中文](PLAN.zh-CN.md) and [CHANGELOG](CHANGELOG.md) / [中文](CHANGELOG.zh-CN.md) — cross-world design, task status and version history.
- [PW README](platform-world/README.md) / [中文](platform-world/README.zh-CN.md), [PLAN](platform-world/PLAN.md) / [中文](platform-world/PLAN.zh-CN.md) and [deployment](platform-world/deployment/README.md) / [中文](platform-world/deployment/README.zh-CN.md).
- [AIW README](ai-world/README.md) / [中文](ai-world/README.zh-CN.md), [PLAN](ai-world/PLAN.md) / [中文](ai-world/PLAN.zh-CN.md), [docs](ai-world/docs/README.md) / [中文](ai-world/docs/README.zh-CN.md) and [task index](ai-world/plans/README.md) / [中文](ai-world/plans/README.zh-CN.md).
- [Shared contracts](contracts/README.md) / [中文](contracts/README.zh-CN.md) — candidate and published contract entrypoints.
- [AW README](automation-world/README.md) / [中文](automation-world/README.zh-CN.md) and [AW Plan](automation-world/PLAN.md) / [中文](automation-world/PLAN.zh-CN.md) — AW project roles, current tasks and acceptance records.
- [AW documentation](automation-world/docs/README.md) / [中文](automation-world/docs/README.zh-CN.md) — runtime principles, design references and operation guides.
- [FF tasks](automation-world/plans/README.md#field-flow-tasks) / [中文](automation-world/plans/README.zh-CN.md#field-flow-任务) — includes the [ARCH-TOOL-001 r2 baseline](automation-world/plans/ARCH-TOOL-001-field-flow-runner/spec.md) and its r1 history.
- [FF-001 r4 spec](automation-world/plans/FF-001-dual-runtime-demo01/spec.md), [Development handoff](automation-world/plans/FF-001-dual-runtime-demo01/tasks.md) and [QA records](automation-world/plans/FF-001-dual-runtime-demo01/checklist.md) — current dual candidate passed fresh QA2 AC01–AC15; three Rust QA1 defects closed and failure/history retained; Human Owner final acceptance pending.
- [FF-003 r2 scope](automation-world/plans/FF-003-csharp-runtime-demo01/spec.md) — [C# project index](automation-world/field-flow-csharp/CODE_INDEX.md) and [Development evidence](automation-world/plans/FF-003-csharp-runtime-demo01/tasks.md). macOS arm64 checks passed. Native Win10 x64 validation is pending a lab host.
- [FF-002 r1 scope](automation-world/plans/FF-002-user-guide-and-runtime-positioning/spec.md) — Python/Rust user guides, case-development tutorials and Rust BUILD; status `qa_passed`, with Human Owner final acceptance separate.
- [Python/Rust comparison guide](automation-world/docs/field-flow-user-guide.md) / [中文](automation-world/docs/field-flow-user-guide.zh-CN.md) — source-backed entrypoints, runtime lifecycle, methods and case walkthroughs.
- [Rust user guide](automation-world/field-flow-rust/USER_GUIDE.md) and [BUILD](automation-world/field-flow-rust/BUILD.md); [Python user guide](automation-world/field-flow-python/USER_GUIDE.md) — self-contained guides for each independently copyable project.
- [Rust project guide](automation-world/field-flow-rust/README.md), [PLC driver process](automation-world/field-flow-rust/src/driver_process.rs) and [INT response adapter](automation-world/field-flow-rust/src/infrastructure/s7_int_pdu.rs) — repaired queue/IO deadlines, pre-call clock guards and actual started statistics independently verified; formal/isolated full18 and additional protocol/process probes passed.
- [Python project guide](automation-world/field-flow-python/README.md), [runtime](automation-world/field-flow-python/src/field_flow/runtime.py), [demo01](automation-world/field-flow-python/src/field_flow/app/demo01.py) and [INT response adapter](automation-world/field-flow-python/src/field_flow/infrastructure/s7_int_pdu.py) — unchanged independent candidate passed QA2 using verified QA1 formal/isolated evidence and fresh build/unit/gate/CLI checks; [original public API precheck](automation-world/field-flow-python/tests/python_api_preflight.py) failure retained.
- `docs/README.md` / `docs/README.zh-CN.md` — bilingual index and authority boundary for durable project documents.
- `docs/multi-project-pm.md` — canonical multi-project development and governance guide.

## Tools entrypoints

- [Device Simulator](automation-world/device-simulator/README.md) / [中文](automation-world/device-simulator/README.zh-CN.md) — current simulator project. Its [runtime source](automation-world/device-simulator/runtime/) belongs to DS. Whether it replaces a DAA test scenario is verified separately.
- The former root `tools/` is absent from the current tree. Historical task records keep the original paths.

## Documentation rules

README files own stable usage and boundaries; PLAN files own current workstream
indexes; task bundles own scope and verification facts. Do not run global
documentation initialization in this repository.

## ARCH-ENERGY-001 configurable pricing

- `platform-world/backend-python/app/energy/models/energy_pricing.py` and `platform-world/backend-python/app/energy/pricing.py` — project, price and hour metadata models with Shanghai time boundaries.
- `platform-world/backend-python/app/energy/api/energy_pricing.py` / `schemas/energy_pricing.py` / `services/async_energy_pricing.py` — authenticated configuration, current prices and actual history.
- [External energy pricing v1](contracts/published/http-api/energy-pricing-integration-v1/README.md) — trusted-network hourly writes, current prices and hourly history using the shared pricing service.
- `platform-world/backend-python/alembic/versions/20261125_1800_7cb6e40f3d19_configurable_energy_pricing.py` — guarded UTC import, reconciliation and pristine rollback.
- `platform-world/frontend-javascript/src/app/energy/components/EnergyPriceItems.vue` / `api/pricing.js` — project configuration and pricing API facade.
- `platform-world/backend-python/tests_mysql/test_energy_pricing_mysql.py` — isolated migration, concurrency, legacy projection and HTTP-contract regression.

## ARCH-BE-004 hourly price entries

- `platform-world/backend-python/app/energy/models/energy_pricing.py` — EnergyPriceHourMeta and EnergyPriceItemHour replace the legacy hourly snapshot model.
- `platform-world/backend-python/alembic/versions/20261013_1600_b8d0f2a4c6e8_add_energy_price_hours.py` — explicit hours-table successor; preserves the append archive.
- `platform-world/frontend-javascript/src/app/energy/views/price.vue` — dynamic current cards, Shanghai daily history and partial entry.

## Public module admission and reintegration

- `platform-world/backend-python/app/MODULE_CONTRACT.md` / `MODULE_CONTRACT.zh-CN.md` — durable Python v1 module handbook.
- `platform-world/backend-python/app/module_contract.py` — public symbols and bounded legacy compatibility inventory.
- `platform-world/backend-python/app/module_preflight.py` — source dependencies/public symbols and actual route/model conflicts; help-only bare CLI.
- `platform-world/backend-python/app/auxiliary/models/auxiliary.py` — the compatibility import for the Maintenance stop record.
- `platform-world/backend-python/app/{dashboard,energy,hr,maintenance,performance,plan,project,quality,reports}/manifest.py` — opt-in public business slices; HR disabled.
- `platform-world/backend-python/alembic/versions/20261014_1600_d2f4a6b8c0e2_reintegrate_business_module_schema.py` — explicit 42-table successor, no seed.
- `platform-world/backend-python/tests/module_admission_fixtures.py` / `test_module_{contract,dependencies,conflicts,admission}.py` — reconstructable C2/E source profiles and admission matrices.
- `platform-world/backend-python/tests/test_business_module_{reintegration,migration,permissions}.py` / `test_auxiliary_business.py` — F schema/guard/zero-write regressions.
- `platform-world/backend-python/alembic/versions/20261215_1400_d8d7570f46c3_retire_legacy_scheduling.py` / `tests/test_auxiliary_business.py` — guarded retirement of the three legacy Scheduling tables and 404 regression.
- `platform-world/frontend-javascript/src/app/scheduling/views/LegacyEntry.vue` — permission-checked legacy Scheduling bookmark.
- `platform-world/backend-python/tests_mysql/test_module_admission.py` / `test_business_module_reintegration.py` — opt-in disposable MySQL E/F entrypoints; no shared destructive fixtures, execution requires separate approval.

## Automation World Agent foundation

- `automation-world/README.*`, `PLAN.*`, `plans/README.*` — lifecycle owner and unique root task references.
- `automation-world/data-acquisition-agent/` — independent DAA runtime; CU public-source shell, workbench plus PLC/points/storage leaves, one local owner, pure preference/navigation shell and local PLAN; legacy YAML/direct-DB/headless graph retired.
- `automation-world/data-acquisition-agent/src-tauri/src/config/local_bootstrap.rs` — SQLite-only ordinary startup, explicit UI read permission with a process-only deny override, retired-key provenance and the unchanged owned debug validation factory; no resident YAML discovery.
- `automation-world/data-acquisition-agent/src-tauri/src/domain/local_{configuration,sample,runtime}.rs` — configuration/context/envelope v1, sample/manifest v2, stable IDs, group/read budgets and self-describing runtime DTOs.
- `automation-world/data-acquisition-agent/src-tauri/src/domain/{facts_canonical,facts_wire,local_delivery,sample_upload}.rs` — historical v1 wire rules and v2 single-DB sample encoding, receipt validation and configurable target URL.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/{facts_http.rs,local_store/delivery.rs,local_store/sample_upload.rs}` / `services/local_delivery.rs` / `commands/local_delivery.rs` — bounded HTTP, separate v1/v2 ledgers, explicit worker, retry timing and named IPC; DAA-008 retains historical evidence.
- `automation-world/data-acquisition-agent/src/services/factsDelivery.ts` / `components/console/{FactsDeliveryPanel,FactsDeliveryDialog}.vue` — runtime reporting controls, address/path settings, sample records, source confirmation and explicit unresolved-target review.
- `automation-world/data-acquisition-agent/src-tauri/src/{domain/facts_canonical_tests.rs,infrastructure/facts_http_tests.rs,infrastructure/local_store/delivery_tests.rs,services/local_delivery_tests.rs}` / `tests/facts-delivery.test.mjs` — fixed provider vectors, transport substitutes, owned synthetic SQLite transactions/crashes and focused UI contracts; no actual HTTP/DS proof.
- `automation-world/data-acquisition-agent/src-tauri/src/domain/business_time.rs` — centralized Shanghai calendar timestamps, canonical millisecond parsing and retention boundaries; monotonic scheduling remains separate.
- `automation-world/data-acquisition-agent/src-tauri/src/services/local_{configuration,activation,supervisor,scheduler,storage,queries,recovery,startup}.rs` — protected derived configuration/CAS, token activation, PLC actors, admission, bounded history and optional application-start automation.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/` — new config2/runtime4 and legacy runtime2/3 admission, DELETE/EXTRA, serial work, immutable cycles and separate v2 delivery transactions with protected capacity; paired schema READMEs.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/{profile_contract,profile_contract_tests}.rs` — r2 strict original-byte credentials, Unix no-replace sealing and exact-776 native rollback under the real profile lock; schema bounded full ledger postchecks and capacity auxiliary sub-budget; owned new-profile crash/fault evidence only.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/{tia_source,plc_layout,local_decode,managed_s7,local_profile_lock,local_logging,local_fixture}.rs` — full bounded source expansion, verified standard nested layout inference, typed values, persistent S7, OS lock, bounded logs and compile-gated owned fixtures.
- `automation-world/data-acquisition-agent/src-tauri/src/commands/local_{acquisition,validation}.rs` / `src/bin/daa-local-validation.rs` — named local IPC and nondefault debug JSON Lines adapter; no ACK/upload/SQL executor.
- `automation-world/data-acquisition-agent/src/services/localAcquisition.ts` / `src/console/composables/useLocalAcquisitionConsole.ts` — bootstrap-first IPC contract, local edit-base CAS and one runtime refresh owner; normal reload/save no longer query or retry YAML migration.
- `automation-world/data-acquisition-agent/src/components/console/{ConfigRevisionBar,LocalHistoryPanel,LocalLogPanel}.vue` — draft/active/loaded/used version facts and bounded immutable history/events; ordinary pages have no YAML migration fault/retry entry.
- `automation-world/data-acquisition-agent/src/components/console/StartupSettings.vue` — independent next-start collection/reporting switches and accessible contextual help.
- `automation-world/data-acquisition-agent/tests/startup-settings.test.mjs` — synthetic startup-switch IPC and bilingual component rendering checks.
- `automation-world/data-acquisition-agent/src/components/console/LocalSampleDetail.vue` — immutable sample summary, paged point facts and collapsed formatted JSON; upload state is separate from read quality.
- `automation-world/data-acquisition-agent/src/console/sampleDetails.ts` — read-only frozen-context labels, point values and whitespace-only JSON formatting without rewriting stored originals or hashes.
- `automation-world/data-acquisition-agent/src/console/time.ts` — host-independent Shanghai wall-time inputs, second-level views and inclusive millisecond history boundaries.
- `automation-world/data-acquisition-agent/src/console/tableWidths.ts` — history/sample-table column minimums, separate stable local preference keys and restore-default behavior without business configuration writes.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/time_contract_tests.rs` — synthetic-profile tests for read-only admission, schema/time contracts, canonical queries and immutable cycle evidence.
- `automation-world/data-acquisition-agent/tests/time-and-history-preferences.test.mjs` — bounded Node/TypeScript checks for host-independent time boundaries and isolated history-column preferences.
- `automation-world/data-acquisition-agent/src-tauri/src/domain/yaml_migration.rs` / `services/local_yaml_migration.rs` — 私有历史receipt摘要的只读兼容DTO/IPC，retry写前拒绝；旧startup/execute仅测试编译，无设备连接。
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/yaml_migration.rs` / `yaml_migration_tests.rs` — 仅测试编译的历史双来源安全读取/停用转换与保护验证；普通启动不扫描YAML。
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/yaml_migration.rs` — 保留私有receipt/来源前缀及只读摘要；历史原子迁入DML仅测试编译，不执行schema迁移。
- `automation-world/data-acquisition-agent/src/console/composables/useAgentConsoleShell.ts` / `components/console/YamlMigrationNotice.vue` — 纯壳偏好导航与已从普通页面解绑的历史迁入组件；无桥预览无外发/假保存。
- `automation-world/data-acquisition-agent/vite.validation.config.ts` / `src-tauri/tests/fixtures/local-acquisition/` — env-isolated validation build and bounded sanitized parser/layout/transport fixtures.
- `automation-world/data-acquisition-agent/src-tauri/tests/fixtures/source-import-minimal/` — handwritten DB21/UDT three-leaf controlled import pair, independent expected checklist and paired notes; no TIA export or live address proof.
- `automation-world/semantic-mapping-agent/` — local HTTP GET collection and POST mapping, snapshot and configuration SQLite storage, an eight-page CU workspace, and explicit independent runtime controls.
- `automation-world/console-ui/src/ui/components/{ConsoleCard,ConsoleActionButton}.vue` / `src/ui/styles/components.css` — 标题说明、按优先级折叠的标题栏状态、末位刷新插槽、工具栏及 24 px 表格行操作。
- `automation-world/console-ui/src/workbench/{Workbench,PageSamples}.vue` — 常驻主题弹层、两级页面导航、筛选分页与可操作列表状态范例。
- `automation-world/console-ui/src/ui/useTableColumnWidths.ts` — Element Plus 表格列宽的本机记忆、最小宽度和单表恢复。
- `automation-world/semantic-mapping-agent/src/console/uiPreferences.ts` — isolated SMA theme/language preferences; App consumes CU public layout/sidebar/topbar/cards/actions/status and themed Element Plus dialogs without business-state remounts.
- `automation-world/semantic-mapping-agent/tests/cu-integration.test.mjs` — UI preference persistence/fallback, cross-application/business-key isolation and no-HTTP regression; all native business tables reuse SMA tableWidths state/directive.
- `automation-world/semantic-mapping-agent/src-tauri/src/contracts/local_configuration.rs` — finite local configuration, CAS intent, import preview and complete JSON backup DTOs.
- `automation-world/semantic-mapping-agent/src-tauri/src/domain/local_configuration/` — complete graph/type/reference validation, normalized resource transforms and saved-revision pure mapping preview.
- `automation-world/semantic-mapping-agent/src-tauri/src/infrastructure/config_store/mod.rs` — schema-v1 configuration CAS and independent atomic source snapshots; mapping reads pin configuration and selected source snapshots in one SQLite transaction.
- `automation-world/semantic-mapping-agent/src-tauri/src/services/local_configuration/mod.rs` — serialized local configuration use cases, runtime-busy guard and content/revision-bound preview/apply.
- `automation-world/semantic-mapping-agent/src-tauri/src/commands/local_configuration/mod.rs` — thin local configuration/load/change/import/export/saved-preview IPC adapters.
- `automation-world/semantic-mapping-agent/src-tauri/src/{commands,contracts,infrastructure,services}/http_mapping.rs` and `domain/http_mapping/` — source and target IPC, typed point extraction, shared POST evaluator, bounded HTTP transport and single-use confirmation.
- `automation-world/semantic-mapping-agent/src-tauri/src/services/http_scheduler.rs` — GET and POST lanes with bounded queues, per-target limits, measured HTTP concurrency and independent drains.
- `automation-world/semantic-mapping-agent/src-tauri/src/services/http_scheduler/tests.rs` — scheduler drain, manual concurrency reservation and isolated in-flight HTTP load checks.
- `automation-world/semantic-mapping-agent/src-tauri/src/services/http_mapping/{acceptance_tests,fixture}.rs` — disposable SQLite and HTTP fixtures for mixed-source bindings, frozen payloads, atomic latest reads, failure handling and 128-source/384-mapping load.
- `automation-world/semantic-mapping-agent/src/app/http-mapping/` — Fact sources, Fact points, Target API configuration, Value rules, Mapping configuration and Mapping execution.
- `automation-world/semantic-mapping-agent/src/app/configuration-management/` — portable JSON/XLSX exchange, dependency selection, credential exclusions, import preview and legacy file entry.
- `automation-world/semantic-mapping-agent/tests/{configuration-exchange.test.mjs,http-forwarding.browser.cjs}` — workbook and JSON roundtrips plus browser checks of the current eight pages using fixture IPC.
- `automation-world/semantic-mapping-agent/src/app/twin-facts/api/localConfiguration.ts` — native configuration facade with observed revision and explicit import token; no remote/localStorage fallback.
- `automation-world/semantic-mapping-agent/src-tauri/src/{contracts,domain,infrastructure,services,commands}/acquisition.rs` — SMA-008 r3 手工采集回环、类型与映射校验、现有采集 HTTP、会话暂存的单次请求与回读。
- `automation-world/semantic-mapping-agent/src/app/twin-facts/components/{AcquisitionLoopbackPanel,AcquisitionPointsTable}.vue` — 历史回环组件，旧写回入口已撤下。当前 HTTP 来源和点表绑定见 [SMA 代码索引](automation-world/semantic-mapping-agent/CODE_INDEX.zh-CN.md) · [SMA code index](automation-world/semantic-mapping-agent/CODE_INDEX.md).
- `automation-world/semantic-mapping-agent/{src-tauri/tests/acquisition_loopback_tests.rs,tests/acquisition-loopback.browser.cjs}` — 本机原生回环、SQLite 非写入、收据丢失、同字节重试及浏览器交互夹具。
- `automation-world/semantic-mapping-agent/src-tauri/tests/local_configuration_tests.rs` — disposable SQLite CAS/rollback/busy/corruption/reference/limits/profile/process-reopen tests.
- `automation-world/semantic-mapping-agent/tests/local-configuration.test.mjs` — explicit in-memory IPC/store tests for stale editor CAS, no implicit network and JSON/XLSX boundaries.
  - `src/app/twin-facts/store/mappingStartup.ts` — Mapping-only startup state; `src/console/tableWidths.ts` / `time.ts` — stable field column preferences and Shanghai calendar display.
  - `src-tauri/tests/startup_cleanup_tests.rs` / `tests/cleanup.test.mjs` — isolated preference, retirement, file exchange, gate and display regressions.


## ARCH-BE-003 complete temperature sample slice

- `platform-world/backend-python/alembic/versions/20261016_1600_e4f6a8b0c2d4_add_equipment_temperature_samples.py`: two-table explicit d2 successor; no old-row migration.
- `platform-world/backend-python/tests/test_equipment_temperature_migration.py`: historical migration recorder.
- `platform-world/backend-python/tests_mysql/test_equipment_temperature.py`: separately gated disposable MySQL proof outside destructive shared conftest.


## Mapping business HTTP domains

- `platform-world/backend-python/app/performance/mapping_{config,domain,error_codes}.py` — local scopes, strict numbers/source times/presence fingerprints and stable errors.
- `platform-world/backend-python/app/performance/api/{mapping_observations,process_samples,mapping_http}.py` / `schemas/{production_observation_in,process_sample_in,mapping_query}.py` — historical coil production/parent process inputs, no longer registered.
- `platform-world/backend-python/app/performance/services/{async_production_observation,async_process_sample,async_mapping_query}.py` / `crud/{async_production_observation,async_process_sample,async_mapping_ingest}.py` — historical coil performance implementation, no longer registered.
- `platform-world/backend-python/alembic/versions/20261016_1900_f6a8c0e2b4d6_expand_mapping_business_api.py` — sole e4 successor, seven-table nullable HTTP increments, three receipts and observation state, guarded downgrade.
- `platform-world/frontend-javascript/src/components/BusinessDataSourceSelect.vue` / `src/utils/businessDataSource.mjs` — source/equipment URL selection and pure request-generation guard.
- `platform-world/backend-python/tests_mysql/test_mapping_business_api.py` — separately gated BE006/64/f6 disposable MySQL entry, outside shared destructive fixtures.

- `automation-world/data-acquisition-agent/src-tauri/src/domain/source_import.rs` — explicit per-block mapping, immutable lineage/UDT binding, identification and delta preview DTOs.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/tia_source/{parser,reconcile,tests}.rs` — safe declaration boundaries/limited syntax, selected immutable-version reconciliation and preservation tests.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/plc_layout/tests.rs` — prior independent Siemens standard-word oracle and whole-DB/manual-address guards.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/source_import_tests.rs` — owned-temp real-store/engine CAS, atomic rollback, physical archive reuse and old history/receipt preservation tests.
- `automation-world/data-acquisition-agent/src/app/plc/components/SourceImportPanel.vue` — private paged block selection/number table and bounded import/structure dialogs; state remains with the single console owner.
- `automation-world/data-acquisition-agent/src-tauri/tests/fixtures/source-import-multi-db/` — handwritten six-DB/three-UDT inputs, independent structure expectations and prior per-leaf layout oracle; no private source or field-address proof.

## DAA technical names and shared import core

- `automation-world/shared/tia-import-core/src/{lib,model,parser,layout,naming}.rs` — std-only no-I/O catalog/structured-path DTOs and the single bounded TIA parser, expansion, standard layout and deterministic namespace naming algorithm; DAA consumes a local path dependency.
- `automation-world/shared/tia-import-core/src/dependencies.rs` / `tests/dependencies.rs` — additive AST-based UDT dependency plans, unique recursive resolution, explicit duplicate-source choices and located missing/cycle regressions; no I/O or changes to DAA's explicit expansion contract.
- `automation-world/shared/tia-import-core/tests/contract.rs` / `fixtures/{names.db,names.udt,expected-v1.json,daa005-layout-oracle.json}` — independent consumer/name fixtures v1 and exact prior layout-oracle mirror; no real inputs.
- `automation-world/data-acquisition-agent/src-tauri/src/domain/point_naming.rs` / `services/local_point_naming.rs` — optional nameMode/finite preview DTO, pure adapter, single bounded token/digest/ETag cache and atomic selected/edit confirmation through existing Stores.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/tia_source/parser.rs` / `infrastructure/plc_layout.rs` — shared algorithm adapters retaining DAA raw/version/closure proof, manual-address protection, CAS and same-transaction offset/name confirmation.
- `automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/point_naming_tests.rs` — owned Engine/Stores old-JSON/selected/CAS/mode/rollback/history checks and explicit cfg(test) native seed; no product seed endpoint.
- `automation-world/data-acquisition-agent/src/app/plc/components/PointNamePreviewDialog.vue` / `SourceImportPanel.vue` / `views/points/index.vue` — cross-page explicit selection, technical/original name differences, pending/legacy and paged dialogs under the sole owner.
- `automation-world/data-acquisition-agent/tests/point-editing.test.mjs` — real Vue owner/SFC lifecycle tests with isolated IPC doubles: checked-only grouping, save-before-edit CAS requests, preserved conflicts, cancellation and repeat editing; no SQLite/PLC/native operations.
- `automation-world/data-acquisition-agent/tests/sample-details.test.mjs` — immutable sample projections, exact JSON tokens, value/quality distinction, paging/column preferences and bilingual detail rendering without SQLite or PLC access.
- `automation-world/data-acquisition-agent/src-tauri/src/config/mod.rs` — source-owned literal env parsing, process/file/default profile selection and early path/file rejection; ordinary files ignore retired read/YAML keys, while owned validation retains its original contract.

## DS product MVP and finite protocol validation

- `automation-world/device-simulator/src-tauri/src/config/bootstrap.rs` — ordinary desktop source-owned env/profile selection with early validation and unchanged explicit test-automation profile authority; no protocol or runtime policy changes.
- [DS project](automation-world/device-simulator/README.md) / [plan](automation-world/device-simulator/PLAN.md): independent DAA-derived Tauri/Vue product with six pages and explicit validation entry points, with no DAA acquisition/upload/runtime dependency. DEV execution facts belong to the [owning tasks](plans/ARCH-AW-005-ds-g0-prototype-validation/tasks.md); latest independent Verification/Owner status belongs to the [owning checklist](plans/ARCH-AW-005-ds-g0-prototype-validation/checklist.md).
- [Rust composition](automation-world/device-simulator/runtime/src/app.rs), [configuration](automation-world/device-simulator/runtime/src/domain/configuration.rs), [typed codec](automation-world/device-simulator/runtime/src/domain/typed_value.rs), [rules](automation-world/device-simulator/runtime/src/domain/rule.rs), [coverage](automation-world/device-simulator/runtime/src/domain/layout.rs), [image](automation-world/device-simulator/runtime/src/domain/image.rs), [owner](automation-world/device-simulator/runtime/src/services/owner.rs), [lifecycle](automation-world/device-simulator/runtime/src/services/lifecycle.rs): UUID manager, single mutation owner and joint admission/stop truth.
- [Config store](automation-world/device-simulator/runtime/src/infrastructure/config_store/mod.rs), [v1 schema](automation-world/device-simulator/runtime/src/infrastructure/config_store/migrations/0001_initial.sql), [profile lock](automation-world/device-simulator/runtime/src/infrastructure/profile_lock.rs), [configuration service](automation-world/device-simulator/runtime/src/services/configuration.rs), [source import](automation-world/device-simulator/runtime/src/services/source_import.rs), [layout](automation-world/device-simulator/runtime/src/services/layout.rs), [naming](automation-world/device-simulator/runtime/src/services/naming.rs), [apply](automation-world/device-simulator/runtime/src/services/apply.rs): DS-owned SQLite revisions/CAS and shared-core consumers, with explicit stopped loading.
- [Thin desktop host](automation-world/device-simulator/src-tauri/src/lib.rs), [16 command adapters](automation-world/device-simulator/src-tauri/src/commands/mod.rs), [strict DTOs](automation-world/device-simulator/runtime/src/config/workspace.rs), [frontend facade](automation-world/device-simulator/src/services/deviceSimulator.ts), [host state](automation-world/device-simulator/src/console/composables/useDeviceSimulator.ts) and [six page registry](automation-world/device-simulator/src/console/sections.ts): normal IPC and dirty-close workflow; source/build evidence is distinct from native verification.
- [Source import panel](automation-world/device-simulator/src/app/simulator/components/SourceImportPanel.vue), [IPC health](automation-world/device-simulator/src/console/ipcStatus.ts), [feedback tests](automation-world/device-simulator/tests/import-feedback.test.mjs): Rust-owned automatic UDT links and explicit ambiguity resolution through the existing import command; business validation is separate from bridge availability.
- [Native C bridge](automation-world/device-simulator/native/bridge/ds_s7_bridge.cpp), [ABI header](automation-world/device-simulator/native/bridge/ds_s7_bridge.h), [CMake](automation-world/device-simulator/native/CMakeLists.txt), [automatic Cargo build](automation-world/device-simulator/runtime/build.rs), [native FFI](automation-world/device-simulator/runtime/src/infrastructure/native_ffi.rs), [clock](automation-world/device-simulator/runtime/src/infrastructure/clock.rs), [logging](automation-world/device-simulator/runtime/src/infrastructure/logging.rs): finite Snap7 protocol/IO/join adapter, no C++ business image.
- [Owner tests](automation-world/device-simulator/runtime/tests/owner_contract.rs), [retention/receipt tests](automation-world/device-simulator/runtime/tests/apply_retention.rs), [store tests](automation-world/device-simulator/runtime/tests/configuration_store.rs), [v1 consumer tests](automation-world/device-simulator/runtime/tests/layout_naming.rs) and [typed/rule tests](automation-world/device-simulator/runtime/tests/typed_rules.rs): real runtime/configuration contracts, including typed snapshot consumers and failure receipts; the owning bundle records K/N/original protocol execution separately from independent verification. Obsolete G0 entry points were retired after the approved archive and DEV product gate; the owning task preserves the per-file migration and subsequent checks.

- [Formal validation](automation-world/device-simulator/scripts/run_validation.py), [B0 build/ABI/budget](automation-world/device-simulator/scripts/build_native.py), [original wire matrix](automation-world/device-simulator/scripts/run_protocol.py), [sealed raw](automation-world/device-simulator/scripts/collect_evidence.py), [verification](automation-world/device-simulator/scripts/verify_evidence.py), [conditional retirement](automation-world/device-simulator/scripts/retire_g0.py): explicit role/owned paths, no default side effects.
- [Fixed native driver](automation-world/device-simulator/tests/ui/native_driver.js), [bounded report adapter](automation-world/device-simulator/src-tauri/src/testing/native_driver.rs), [product test host](automation-world/device-simulator/runtime/src/bin/ds-test-host.rs), [test-only hooks](automation-world/device-simulator/runtime/src/testing/hooks.rs), [generic fixture](automation-world/device-simulator/tests/fixtures/product-workspace.json), [protocol fixture](automation-world/device-simulator/tests/fixtures/protocol-workspace.json): real DOM/normal IPC and same product runtime; non-default feature plus owned manifest.


<a id="arch-be-010-a0-integration-source"></a>
## ARCH-BE-010 shared integration primitives and A0 provenance

- [backend/common/integration/__init__.py](platform-world/backend-python/common/integration/__init__.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/canonical.py](platform-world/backend-python/common/integration/canonical.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/envelope.py](platform-world/backend-python/common/integration/envelope.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/http.py](platform-world/backend-python/common/integration/http.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/receipt.py](platform-world/backend-python/common/integration/receipt.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/app/performance/api/integration.py](platform-world/backend-python/app/performance/api/integration.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/schemas/integration.py](platform-world/backend-python/app/performance/schemas/integration.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/models/integration.py](platform-world/backend-python/app/performance/models/integration.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/integration_config.py](platform-world/backend-python/app/performance/integration_config.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/integration_domain.py](platform-world/backend-python/app/performance/integration_domain.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/integration_error_codes.py](platform-world/backend-python/app/performance/integration_error_codes.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/tests/test_business_integration_contract.py](platform-world/backend-python/tests/test_business_integration_contract.py) — A0 no-DB validation and frozen public vectors.
- [backend/tests/test_business_integration_api.py](platform-world/backend-python/tests/test_business_integration_api.py) — A0 no-DB validation and frozen public vectors.
- [backend/tests/test_business_integration_migration.py](platform-world/backend-python/tests/test_business_integration_migration.py) — A0 no-DB validation and frozen public vectors.
- [backend/tests/test_business_integration_compatibility.py](platform-world/backend-python/tests/test_business_integration_compatibility.py) — A0 no-DB validation and frozen public vectors.

## PLC acquisition data

- `platform-world/backend-python/app/plc_facts/manifest.py` — v2 route, model and error code registration.
- `platform-world/backend-python/app/plc_facts/{v2_config,v2_domain}.py`, `api/v2.py`, `schemas/v2.py` — explicit maintenance profiles, strict samples and registry-backed reads and writes on the primary connection.
- `platform-world/backend-python/app/plc_facts/models/v2.py`, `crud/{async_v2,sync_v2_maintenance}.py`, `services/{async_v2,sync_v2_maintenance}.py` — two value tables, atomic sample/latest persistence and bounded cleanup.
- `platform-world/backend-python/scripts/plc_facts_maintenance/main.py` — explicit `cleanup-v2` command with JSON Lines evidence.
- `platform-world/backend-python/alembic/versions/20261104_1200_0a2c4e6f8b10_add_plc_facts_integration.py` — historical migration that introduced seven v1 tables.
- `platform-world/backend-python/alembic/versions/20261110_2000_2c4e6a8b0d12_add_plc_facts_v2.py` — explicit two-table successor with guarded downgrade.
- `platform-world/backend-python/alembic/versions/20261110_2215_3d5f7a9c1e23_retire_legacy_acquisition.py` — online retirement of the nine empty legacy tables.
- `platform-world/backend-python/tests/test_plc_facts_v2.py`, `platform-world/backend-python/tests/test_legacy_acquisition_retirement.py`, `platform-world/backend-python/tests_mysql/test_legacy_acquisition_retirement.py` — offline contract checks and isolated MySQL regression tests for the current schema.
- `contracts/published/http-api/plc-facts-v2/` — sample, receipt, read and error source contract.
- `contracts/published/http-api/plc-facts-v1/` — fixed historical OpenAPI, schemas and source vectors. Historical MySQL runners use their pinned source candidates.

Package `__init__.py` files, `mocks/` and `seeds/` are import-safe and do not execute setup or fallback providers.


## ARCH-BE-010 r2 bounded business integration

- `platform-world/backend-python/common/integration/storage.py` — pure adoption manifest/probe values, finite basis and Shanghai/legacy conversions; no IO/SQL.
- `platform-world/backend-python/common/integration/{envelope,receipt,http,canonical}.py` — strict numeric JSON/OpenAPI, typed success/receipt, complete dependency exit and frozen dual digests.
- `platform-world/backend-python/app/performance/integration_storage.py` — historical fixed-column profile and read-only legacy views.
- `platform-world/backend-python/app/performance/crud/{async_integration,sync_integration}.py` — passed-session current-read adoption probes and owner async business/receipt SQL.
- `platform-world/backend-python/app/performance/services/async_integration_{observation,process}.py` — historical coil integration services, no longer registered.
- `platform-world/backend-python/alembic/versions/20261104_1400_1b3d5f7a9c20_add_business_integration_receipts.py` — exact four-table successor of BE009 0a2; rejects nonempty destructive downgrade.
- `platform-world/backend-python/scripts/business_time_adoption/main.py` — explicit read-only inspect/plan/verify, candidate reports, bare help without target/config IO.
- `platform-world/backend-python/tests/test_business_integration_{service,storage,provider}.py` — no-DB transaction/compatibility/time/typed provider tests.
- `platform-world/backend-python/tests/test_business_time_adoption.py` — no-side-effect CLI and finite candidate boundary tests.
- `platform-world/backend-python/tests_mysql/test_business_integration.py` — separately gated real MySQL business/concurrency/commit-loss/retention entry source; A never executes it.
- `platform-world/backend-python/tests_mysql/test_business_time_adoption.py` — separately gated isolated 13-table/41-column synthetic time fixture; never a production historical apply tool.
- `contracts/published/http-api/business-integration-v1/` — closed eight-operation OpenAPI, normative examples, units/precision/replay and adoption boundaries.

## ARCH-TASK-001 generic task workflow candidate

- `platform-world/backend-python/app/task/` — current configuration, version and usage records, shared row queries, HTTP validation, permissions and `task.*` errors.
- `platform-world/backend-python/app/plan/models/plan.py` / `services/async_workflow.py` / `api/routes.py` — partial plan writes, query, historical dispatch storage and performance feedback.
- `platform-world/backend-python/app/performance/models/performance.py` / `services/async_workflow.py` / `api/routes.py` — partial performance reports, order snapshots, manual feedback and atomic plan synchronization.
- `platform-world/backend-python/alembic/versions/20261111_1400_5f7a9c1e3b25_generic_task.py` — historical r1 successor for 19 empty legacy tables and six task tables.
- `platform-world/backend-python/alembic/versions/20261118_1200_ae20b4d6f831_generic_task_r2.py` — guarded forward-only successor for task history, configuration-use evidence and task constraints.
- `platform-world/frontend-javascript/src/app/plan/components/TaskPage.vue` — two lists, partial edits and local field management navigation.
- `platform-world/frontend-javascript/src/app/plan/components/TaskFieldEditor.vue` / `platform-world/frontend-javascript/src/app/plan/views/shared-fields/index.vue` — shared editor, one administrator page behind two module routes, and persistent table widths.
- `platform-world/frontend-javascript/src/app/plan/components/useTaskPagePadding.js` — adapts task pages to the application header height.
- `platform-world/backend-python/tests/test_generic_task_source.py`, `test_generic_task_flow.py`, `test_generic_task_migration_r3.py`, `test_generic_task_revision_guards.py` — offline task contracts, HTTP/ORM transaction checks, migration preflight and protected revision probes.
- `contracts/published/http-api/generic-task-workflow-v1/` — historical contract and A/B integration examples.
- `contracts/published/http-api/generic-task-workflow-v2/` — candidate OpenAPI and synthetic requests for the current flow.

## ARCH-TASK-002 shared field management

- `platform-world/frontend-javascript/src/app/plan/views/shared-fields/index.vue` / `SharedFieldForm.vue` — shared and local administrator list, cross-page selection, edit and deletion dialogs, and revision reconciliation.
- `platform-world/frontend-javascript/src/app/plan/views/local-fields/index.vue` / `components/fieldSettings.js` — standalone local field route and reusable scope-specific field settings.
- `platform-world/backend-python/app/task/api/routes.py` / `schemas/fields.py` / `services/async_fields.py` — atomic shared-field batch deletion using the existing history protection and configuration lock.
- `platform-world/backend-python/tests_mysql/test_generic_task_shared_batch.py` — dedicated native MySQL checks for field-configuration races and rollback.

## ARCH-QUALITY-001 task quality results

- `platform-world/backend-python/app/quality/{domain.py,models/results.py,schemas/results.py}` — independent result tables, typed fields, and validation.
- `platform-world/backend-python/app/quality/{api,services,crud}/results.py` — quality read/write routes, permissions, configuration revisions, manual creation, and transactional partial writes.
- `platform-world/backend-python/alembic/versions/20261123_1500_f0a2b4c6d8e1_quality_results.py` — guarded two-table forward migration and initial field configuration.
- `platform-world/frontend-javascript/src/app/quality/views/results/QualityList.vue` — lazy Ant task quality results, manual creation, and editing via the shared PW Ant theme and popup bridge.
- `platform-world/frontend-javascript/src/app/quality/views/local-fields/index.vue` — administrator field management.
- `platform-world/frontend-javascript/src/app/quality/views/control/index.vue` — hidden legacy link compatibility through the quality list route guard.
- `platform-world/backend-python/app/quality/api/routes.py` — SPC endpoints retained after retiring legacy inspection and defect APIs.
- `platform-world/frontend-javascript/src/app/quality/components/QualityFieldForm.vue` — editor for local field definitions and link text.
- `platform-world/backend-python/tests/test_quality_results.py`, `test_quality_revision_guards.py`, and `platform-world/backend-python/tests_mysql/test_quality_results_mysql.py` — synthetic HTTP, migration, and revision compatibility checks.
- `platform-world/frontend-javascript/tests/module-registry/quality-results.test.mjs` — quality page component checks.
- `contracts/published/http-api/quality-results-v1/` — scoped HTTP OpenAPI and synthetic examples.

## ARCH-ENERGY-006 legacy price retirement

- `platform-world/backend-python/alembic/versions/20261126_0900_6d2e8c4a1b70_retire_legacy_energy_prices.py` — guarded structural retirement and reviewed DDL resume.
- `platform-world/backend-python/alembic/versions/20261126_1600_32ab7e787d26_nullable_energy_price_unit.py` — nullable pricing unit with reversible blank normalization.
- `platform-world/backend-python/alembic/versions/20261127_1100_b5a134be681f_energy_sample_task_usage.py` — nullable task attribution and task lookup index for independent energy samples.
- `platform-world/backend-python/scripts/energy_price_retirement/main.py` — evidence-bound planning and approved transactional cleanup of imported prices.
- `platform-world/backend-python/app/energy/api/energy_price.py` — shared exact-number and time-parameter parsing for dynamic pricing HTTP.

### Maintenance records

- `platform-world/backend-python/alembic/versions/20261218_1200_c716ab3d90ef_retire_maintenance_items.py` checks data and dependencies before dropping the empty item table and unused log reference.
- `platform-world/backend-python/app/maintenance/models/maintenance.py` maps equipment-based maintenance logs.

- `platform-world/backend-python/app/maintenance/api/records.py` owns the private web APIs and unauthenticated maintenance integration APIs.
- `platform-world/backend-python/app/maintenance/models/records.py` owns stop, fault and field definitions. `services/records.py` applies per-type validation and storage.
- `platform-world/backend-python/app/maintenance/models/type_configs.py` and `schemas/type_configs.py` define the stop and maintenance type catalogs. `crud/async_type_configs.py` and `services/async_type_configs.py` handle reads, edits and validation.
- `platform-world/backend-python/alembic/versions/20261215_1600_b3a950e71c24_maintenance_type_definitions.py` creates and seeds both type catalogs.
- `platform-world/backend-python/alembic/versions/20261216_1200_a14c802e71b5_maintenance_codes.py` checks custom keys and adds indexed task and line codes.
- `platform-world/backend-python/alembic/versions/20261217_1200_f68a51bd2390_log_equipment.py` checks custom keys and orphan IDs, drops the item foreign key while preserving IDs and guards rollback.
- `platform-world/frontend-javascript/src/app/maintenance/views/TypesPage.vue` provides Configuration Management for stop and maintenance types.
- `platform-world/frontend-javascript/src/app/maintenance/views/RecordsPage.vue` implements the three lists and dialogs.
- `platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue` manages per-type field definitions in the lazy-loaded Ant pilot and obtains its popup host from the shared PW bridge.
- `platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js` adapts the shared PW Ant bridge with the maintenance pilot’s existing prefix and popup namespace.
- `platform-world/frontend-javascript/src/components/shell/loginTopbarTransition.js` transfers the measured login capsule bounds once to the authenticated top bar.

## Scheduling

- `platform-world/backend-python/app/scheduling/` — manifest-controlled private and public routes, version selection, snapshots, field policy and SQLAlchemy models.
- `platform-world/backend-python/scripts/scheduling_migration/main.py` — target-checked legacy backfill and reconciliation.
- `platform-world/frontend-javascript/src/app/scheduling/` — official calendar, data management, configuration and module translations.
- [Scheduling HTTP contract](contracts/published/http-api/scheduling-v1/README.md).

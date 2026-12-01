# AIIS ICS Architecture Code Index

This is a grep-friendly topology index, not a second README. Update it only when
source topology or important entrypoints change.

## Root

- `backend/` — FastAPI, SQLAlchemy, Alembic and Core module registry.
- `backend-dotnet/` — independent C# Plan learning slice; three direct-MySQL APIs, no login; [local source index](backend-dotnet/CODE_INDEX.md).
- `frontend-js/` — JavaScript Core web shell, route/locale discovery and system UI.
- `automation-world/control-agent/` — optional Rust/Tauri field runtime and operations console.
- `field-flow/` — independent Rust/Python field runtimes; exact r4 passed unified fresh-context local QA2, with Human Owner final acceptance pending.
- `tools/` — offline lineage, PLC mapping and simulator tools.
- `contracts/` — root Core hub for cross-runtime public contracts; source truth remains in code.
- `docs/` — root-PLAN-owned durable cross-repository and process documentation, indexed by a bilingual README pair.
- `plans/` — current root architecture task bundles.

## Backend entrypoints

- `backend/main.py` — production/package entrypoint.
- `backend/run.py` — local reload entrypoint.
- `backend/settings.py` — environment and database configuration.
- `backend/core/role_permissions.py` — pure role arrays, hierarchy and manifest-owner grant filtering.
- `backend/tests/test_role_api_permission_startup.py` — no-DB composition, configuration-source and maintenance-order regressions.
- `backend/app/module_registry.py` — manifest-based module discovery and router/model registration.
- `backend/app/router.py` — explicit Core/user/control-agent route boundary.
- `backend/app/energy/manifest.py` — unique price owner and independent read/manage permissions.
- `backend/app/energy/api/energy_price.py` — current/date-filtered history/hourly upsert HTTP APIs.
- `backend/app/energy/models/energy_price.py` / `schemas/energy_price.py` — constrained snapshot persistence and local JSON number contract.
- `backend/app/energy/crud/async_energy_price.py` — transactional dynamic item-hour queries and writes.
- `backend/alembic/versions/20261013_1200_a6c8e0f2b4d6_add_public_energy_prices.py` — one-table successor to the unchanged Core root.
- `backend/tests/test_energy_price_api.py` / `test_energy_price_service.py` / `test_energy_price_migration.py` — no-DB HTTP, transaction, SQL and metadata checks.
- `backend/app/equipment_observation/` — configurable equipment cards, multi-region history, independent energy statistics, administration and source-independent ingest.
- `backend/app/equipment_observation/services/write_sources.py` — write registration, legacy identity collision guard and source mapping.
- `backend/app/equipment_observation/services/registered_ingest.py` — canonical sample identity and transactional registered-source writes.
- `backend/alembic/versions/20261120_1600_e9f3b5d7c021_observation_write_sources.py` — guarded single-table source registration.
- `contracts/published/http-api/observation-write-sources-v1/` — token-free observation API and admin registration contract.
- `backend/app/equipment_observation/models/energy_write_source.py` / `services/energy_write_sources.py` — independent energy registration and source lifecycle.
- `backend/app/equipment_observation/services/energy_registered_ingest.py` — same-capture-time batch identity, receipt replay and atomic meter samples.
- `backend/alembic/versions/20261124_2300_b52e9c416a07_energy_write_sources.py` — additive energy registration successor.
- `frontend-js/src/app/energy/components/EnergyWriteSources.vue` — energy configuration write registration tab.
- `contracts/published/http-api/energy-registered-ingest/` — current group-first registered batch contract on the original path.
- `contracts/published/http-api/energy-registered-ingest-v1/` — historical meter-first write contract and current Bearer registration reference.
- `contracts/published/http-api/energy-registered-ingest-v2/` — historical `/v2` group-first write contract and shared receipt vectors.
- `backend/app/equipment_observation/models/energy_sampling_group.py` / `services/energy_sampling_groups.py` — shared bilingual catalog and locked reference validation.
- `backend/app/equipment_observation/api/energy_sampling_group_contract.py` — strict administrator catalog schema and error responses.
- `backend/alembic/versions/20261128_1600_2acfa1b798e4_energy_sampling_groups.py` — guarded legacy-key backfill and recovery.
- `frontend-js/src/app/energy/components/EnergySamplingGroups.vue` — catalog management, filters and compact editor.
- `backend/tests/test_energy_sampling_groups.py` / `backend/tests_mysql/test_energy_sampling_groups_mysql.py` — catalog authorization, backfill, transactional locking and receipt tests.
- `frontend-js/tests/module-registry/energy-sampling-groups.test.mjs` — workspace order, catalog options and bilingual labels.
- `backend/app/equipment_observation/services/energy_public_reads.py` / `api/energy_public_read_contract.py` — token-free latest and historical sample projection and OpenAPI shapes.
- `backend/app/equipment_observation/services/async_energy_task_usage.py` — task-attributed usage and boundary checks in one MySQL read view.
- `backend/tests/test_energy_task_usage.py` / `backend/tests_mysql/test_energy_task_usage_mysql.py` — usage calculation, contract and isolated MySQL coverage.
- `backend/tests/test_energy_public_reads.py` / `backend/tests_mysql/test_energy_public_reads_mysql.py` — isolated HTTP, MySQL, pagination and consumer-example checks.
- `contracts/published/http-api/energy-public-reads-v1/` — read-only integration contract, OpenAPI, and synthetic examples.
- `backend/app/equipment_observation/models/energy_meter.py` — independent persisted meter definitions and read roles.
- `backend/app/equipment_observation/services/energy_meters.py` — database catalog, compatibility profile overlay and transactional edits.
- `backend/app/equipment_observation/api/energy_meter_contract.py` — administrator meter API schema.
- `backend/alembic/versions/20261125_1100_9e0c5d41b7a2_energy_meters.py` — guarded energy meter migration.
- `frontend-js/src/app/energy/components/EnergyMeters.vue` — bilingual meter management and role editing.
- `contracts/published/http-api/energy-meters-v1/` — authenticated management API contract and OpenAPI.
- `backend/app/equipment_observation/models/energy_curve_group.py` — single-meter energy curve configuration and ordered series.
- `backend/app/equipment_observation/crud/async_energy_curve_groups.py` / `services/async_energy_curve_groups.py` — scoped reads, metric validation and row-locked partial updates.
- `backend/app/equipment_observation/api/energy_curve_contract.py` — Bearer curve group schemas and documented error envelopes.
- `backend/alembic/versions/20261125_1400_af6d8b2c4e90_energy_curve_groups.py` — guarded energy curve group successor.
- `backend/tests/test_energy_curve_groups.py` / `backend/tests_mysql/test_energy_curve_groups_mysql.py` — isolated HTTP and MySQL migration, scope and concurrency checks.
- `frontend-js/src/app/energy/components/EnergyCurveGroups.vue` / `views/consumption.vue` — curve management editor and saved or manual statistics.
- `frontend-js/src/app/energy/components/EnergyCurveStatus.vue` — latest reading and usage details with hover preview and click to pin.
- `contracts/published/http-api/energy-curve-groups-v1/` — energy curve configuration and statistics read contract.
- `backend/app/equipment_observation/machine_openapi.py` — v2 machine request schemas shared by the live OpenAPI routes.
- `backend/app/plc_facts/services/observation_evidence.py` — retained r8 task attribution helper; r10 observation ingest does not require PLC evidence.
- `backend/alembic/versions/20261116_1800_8c0e2a4d6f18_add_equipment_observation.py` — explicit seven-table r8 successor.
- `backend/alembic/versions/20261117_1200_9d1f3a5c7e20_observation_bundles.py` — guarded r10 bundle, archive and independent energy successor.
- `backend/alembic/versions/20261118_1645_c9e1a3b5d720_retire_legacy_observation.py` — guarded forward retirement of 18 empty legacy tables; current receipts stay intact.
- `backend/alembic/versions/20261119_1700_d8f2a4c6b915_observation_receipt_separation.py` — guarded observation table renames and ID-preserving energy receipt separation.
- `backend/tests/test_observation_receipt_separation.py` / `backend/tests_mysql/test_observation_receipt_separation_mysql.py` — migration graph, database structure and three-route retry proofs.
- `backend/tests/test_observation_retirement.py` — source graph, metadata and the 22 retired operations.
- [Historical observation regressions](backend/tests/historical_observation/README.md) — exact pre-retirement tests and pinned reproduction source.
- `contracts/published/http-api/equipment-observation-v2/` — source-independent machine discovery, ingest, synthetic examples and private-profile template.
- `backend/app/plc_facts/api/v2.py` — sample upload, exact point reads, scoped realtime browsing and sample history.
- `backend/app/plc_facts/{api,schemas,models}/consumption.py` and `{crud,services}/async_consumption.py` — committed sample stream, fenced consumers, pending deliveries and atomic ACK.
- `backend/alembic/versions/20261119_1500_da6c32f8a701_acquisition_consumption.py` — guarded forward migration and retained-history indexing.
- `backend/app/plc_facts/{api,schemas,models}/source_registry.py` and `{crud,services}/async_source_registry.py` — single-table registry, transactional admission, takeover and confirmed deletion.
- `backend/app/plc_facts/services/sync_source_registry_import.py` / `backend/scripts/plc_facts_maintenance/source_registry.py` — historical r2 source import and recovery export, used from the frozen predecessor.
- `backend/alembic/versions/20261113_0800_6a8c0e2b4d16_acquisition_source_registry.py` — historical guarded six-table registry successor.
- `backend/alembic/versions/20261113_1600_7b9d1f3a5c7e_plc_source_registry_single.py` — guarded one-table registry migration and fact reconciliation.
- `backend/app/plc_facts/models/v2.py` — `plc_facts_history` stores complete samples; `plc_facts_latest` stores the latest value of each point.
- `backend/alembic/versions/20261111_1030_4e6a8b0d2f14_finalize_plc_facts_tables.py` — guarded forward migration for the two fact tables and historical source type.
- `backend/tests/test_acquisition_data_browse.py` / `test_acquisition_facts_migration.py` and `backend/tests_mysql/test_acquisition_facts_r2.py` — acquisition query, contract, migration and recovery checks.
- [Acquisition development OpenAPI](contracts/published/http-api/plc-facts-v2/openapi-acquisition-dev.json) — current v2 sample uploads and scoped reads without Bearer credentials. [Accepted r2 snapshot](contracts/published/http-api/plc-facts-v2/openapi-acquisition-r2.json)
- `backend/projection/registry.py` — shared handler descriptors used by current business modules.
- `backend/alembic/` — single `d4e6f8a0b2c4` Core root migration for fourteen tables plus static parity coverage.
- `backend/scripts/` — generic maintenance and smoke helpers.
- `backend/Dockerfile` — reproducible source-built backend image used by the prod deployment entry.
- `backend/Dockerfile.dev` — pinned dependency image for the source-mounted backend development service.

## Frontend entrypoints

- `frontend-js/src/router/` — router creation, auth guards and active Registry route consumption.
- `frontend-js/src/app/moduleManifest.js` — pure manifest/locale validation, normalization, sorting and access consumers.
- `frontend-js/src/app/moduleRegistry.js` — single Vite manifest/locale discovery and active assembly.
- `frontend-js/src/app/system/` — system and user administration.
- `frontend-js/src/app/aiis_demo/` — default-disabled offline module example.
- `frontend-js/src/locales/` — global dictionaries and module locale assembly.
- `frontend-js/src/styles/` — Core theme tokens and shared layout styles.
- `frontend-js/src/components/` — shared Core UI components.
- `frontend-js/src/components/navigation/ModuleNavigation.vue` — generic group/leaf menu and icon fallback.
- `frontend-js/src/app/plan/` / `frontend-js/src/app/performance/` — generic task list, detail, field settings and actions; old dashboard is disabled.
- `frontend-js/src/app/acquisition-data/` — paginated realtime PLC points and DB sample history with optional filters, source labels and sample details.
- `frontend-js/src/app/{equipment,monitor}/views/observations/` — configurable cards, curves and administrator pages; `equipment/components/observations/RecordList.vue` provides configurable metric columns.
- `frontend-js/src/app/energy/` — energy menu, statistics and configurable hourly prices, meter definitions and sample review; statistics reuse the process time-series chart.
- `frontend-js/src/app/acquisition-data/views/sources/index.vue` — administrator source list, copyable parameters, confirmed takeover and deletion.
- `frontend-js/src/utils/tableColumnWidths.js` — shared local column-width preferences keyed by table and field.
- `frontend-js/src/components/common/ClientPaginatedTable.vue` — shared client-side pagination for already-loaded table rows, including empty results and scope changes.
- `frontend-js/src/components/common/TableActionColumn.vue` — shared right-pinned action column sized to the widest visible button group or header.
- `frontend-js/src/config/systemName.js` — independent bilingual build-time system names and optional login descriptions consumed through global i18n.
- `frontend-js/src/App.vue` — root view and reactive system-name browser title.
- `frontend-js/tests/module-registry/system-name.test.mjs` — independent name fallback, optional description and literal-text i18n contracts.
- `frontend-js/src/config/brand.js` / `brandOptions.js` — bundled Logo discovery and pure alignment/glow options.
- `frontend-js/src/components/shell/BrandLogo.vue` — shared login/shell image contain sizing and three glow regions.
- `frontend-js/src/assets/brand/demo-organization-logo.svg` — generic public fallback asset.
- `frontend-js/tests/module-registry/brand-options.test.mjs` — safe resource, alignment and glow contract matrix.
- `frontend-js/src/config/pageAccess.js` — shared pure role-array, subset and active-page validation.
- `frontend-js/scripts/check-page-access.mjs` — effective Vite mode/local/process configuration checker.
- `frontend-js/tests/module-registry/page-access.test.mjs` — grant failures, role decisions, env precedence and bilingual pilot regression.
- `frontend-js/scripts/check-module-manifests.mjs` — dependency-free prebuild contract checker.
- `frontend-js/tests/module-registry/` — pure registry and actual source regression matrix.
- `frontend-js/Dockerfile` — locked pnpm source build copied into the Nginx runtime image.
- `frontend-js/Dockerfile.dev` — pinned dependency image for the source-mounted Vite development service.
- `frontend-js/nginx.conf` — SPA serving and `/api/v1` proxy to the Compose backend service.

Manifest-driven navigation shares the Registry and consumer-supplied page access checks.

## Docker entrypoints

- `docker-compose.dev.yml` — fixed-name MySQL `8.4.6` development stack with backend/frontend source hot reload,
  one-shot migration and an opt-in, default-off bootstrap profile.
- `docker-compose.database-only.yml` — isolated MySQL 8.4.6 volume for host-source or prod use.
- `docker-compose.prod.yml` — image-built backend and Nginx with prebuilt host dist and external MySQL.

## Control Agent entrypoints

- `automation-world/control-agent/src-tauri/src/commands/` — thin Tauri and headless command adapters.
- `automation-world/control-agent/src-tauri/src/domain/` — runtime contracts and state types.
- `automation-world/control-agent/src-tauri/src/services/` — PLC collection and snapshot orchestration.
- `automation-world/control-agent/src-tauri/src/infrastructure/` — configuration, PLC/S7, logging and database adapters.
- `automation-world/control-agent/src/app/` — module-local console views and translations.
- `automation-world/control-agent/config/` — sanitized, default-off YAML shape examples.

Database engine settings and YAML upload are deferred to `CA-CONFIG-001`.

## Documentation entrypoints

- [Field Flow README](field-flow/README.md) / [Chinese pair](field-flow/README.zh-CN.md) and [FF plan](field-flow/PLAN.md) / [Chinese pair](field-flow/PLAN.zh-CN.md) — FF-owned documentation and runtime work.
- [FF task catalog](field-flow/plans/README.md) / [Chinese pair](field-flow/plans/README.zh-CN.md) — unique owning bundle for the [ARCH-TOOL-001 r2 baseline](field-flow/plans/ARCH-TOOL-001-field-flow-runner/spec.md), including preserved r1 history and the CA prompt.
- [FF-001 r4 spec](field-flow/plans/FF-001-dual-runtime-demo01/spec.md), [Development handoff](field-flow/plans/FF-001-dual-runtime-demo01/tasks.md) and [QA records](field-flow/plans/FF-001-dual-runtime-demo01/checklist.md) — current dual candidate passed fresh QA2 AC01–AC15; three Rust QA1 defects closed and failure/history retained; Human Owner final acceptance pending.
- [FF-003 r2 scope](field-flow/plans/FF-003-csharp-runtime-demo01/spec.md) — [C# project index](field-flow/field-flow-csharp/CODE_INDEX.md) and [Development evidence](field-flow/plans/FF-003-csharp-runtime-demo01/tasks.md). macOS arm64 checks passed. Native Win10 x64 validation is pending a lab host.
- [FF-002 r1 scope](field-flow/plans/FF-002-user-guide-and-runtime-positioning/spec.md) — Python/Rust user guides, case-development tutorials and Rust BUILD; status `qa_passed`, with Human Owner final acceptance separate.
- [Python/Rust comparison guide](field-flow/USER_GUIDE.md) / [中文](field-flow/USER_GUIDE.zh-CN.md) — source-backed entrypoints, runtime lifecycle, methods and case walkthroughs.
- [Rust user guide](field-flow/field-flow-rust/USER_GUIDE.md) and [BUILD](field-flow/field-flow-rust/BUILD.md); [Python user guide](field-flow/field-flow-python/USER_GUIDE.md) — self-contained guides for each independently copyable project.
- [Rust project guide](field-flow/field-flow-rust/README.md), [PLC driver process](field-flow/field-flow-rust/src/driver_process.rs) and [INT response adapter](field-flow/field-flow-rust/src/infrastructure/s7_int_pdu.rs) — repaired queue/IO deadlines, pre-call clock guards and actual started statistics independently verified; formal/isolated full18 and additional protocol/process probes passed.
- [Python project guide](field-flow/field-flow-python/README.md), [runtime](field-flow/field-flow-python/src/field_flow/runtime.py), [demo01](field-flow/field-flow-python/src/field_flow/app/demo01.py) and [INT response adapter](field-flow/field-flow-python/src/field_flow/infrastructure/s7_int_pdu.py) — unchanged independent candidate passed QA2 using verified QA1 formal/isolated evidence and fresh build/unit/gate/CLI checks; [original public API precheck](field-flow/field-flow-python/tests/python_api_preflight.py) failure retained.
- `docs/README.md` / `docs/README.zh-CN.md` — bilingual index and authority boundary for durable project documents.
- `docs/multi-project-pm.md` — canonical multi-project development and governance guide.

## Tools entrypoints

- `tools/lineage-audit/` — static source/route/model evidence scanner.
- `tools/lineage-mapping-studio/` — local lineage evidence review UI.
- `tools/plc/point-mapping/` — reviewed workbook-to-contract converter.
- `tools/plc/projection-mapping/` — explicit field-to-point mapping review.
- `tools/plc/snapshot-policy/` — raw/latest policy converter.
- `tools/plc/s7-virtual-plc/` — local read-only S7 simulator.
- `tools/config/` — sanitized example contract only; site inputs stay outside the repository.

## Documentation rules

README files own stable usage and boundaries; PLAN files own current workstream
indexes; task bundles own scope and verification facts. Do not run global
documentation initialization in this repository.

## ARCH-ENERGY-001 configurable pricing

- `backend/app/energy/models/energy_pricing.py` and `backend/app/energy/pricing.py` — project, price and hour metadata models with Shanghai time boundaries.
- `backend/app/energy/api/energy_pricing.py` / `schemas/energy_pricing.py` / `services/async_energy_pricing.py` — authenticated configuration, current prices and actual history.
- `backend/alembic/versions/20261125_1800_7cb6e40f3d19_configurable_energy_pricing.py` — guarded UTC import, reconciliation and pristine rollback.
- `frontend-js/src/app/energy/components/EnergyPriceItems.vue` / `api/pricing.js` — project configuration and pricing API facade.
- `backend/tests_mysql/test_energy_pricing_mysql.py` — isolated migration, concurrency, legacy projection and HTTP-contract regression.

## ARCH-BE-004 hourly price entries

- `backend/app/energy/models/energy_price_hour.py` — UTC observedAt/hourStart hourly snapshots with a unique hour key.
- `backend/alembic/versions/20261013_1600_b8d0f2a4c6e8_add_energy_price_hours.py` — explicit hours-table successor; preserves the append archive.
- `frontend-js/src/app/energy/views/price.vue` — dynamic current cards, Shanghai daily history and partial entry.

## Public module admission and reintegration

- `backend/app/MODULE_CONTRACT.md` / `MODULE_CONTRACT.zh-CN.md` — durable Python v1 module handbook.
- `backend/app/module_contract.py` — public symbols and bounded legacy compatibility inventory.
- `backend/app/module_preflight.py` — source dependencies/public symbols and actual route/model conflicts; help-only bare CLI.
- `backend/app/auxiliary/api/auxiliary.py` / `models/auxiliary.py` / `services/async_auxiliary.py` — four non-price entities, read-only empty rules and explicit write transactions.
- `backend/app/{dashboard,energy,hr,maintenance,performance,plan,project,quality,reports}/manifest.py` — opt-in public business slices; HR disabled.
- `backend/alembic/versions/20261014_1600_d2f4a6b8c0e2_reintegrate_business_module_schema.py` — explicit 42-table successor, no seed.
- `backend/tests/module_admission_fixtures.py` / `test_module_{contract,dependencies,conflicts,admission}.py` — reconstructable C2/E source profiles and admission matrices.
- `backend/tests/test_business_module_{reintegration,migration,permissions}.py` / `test_auxiliary_business.py` — F schema/guard/zero-write regressions.
- `frontend-js/src/app/auxiliary/views/shift/index.vue` / `tests/module-registry/shift-rule-empty-state.test.mjs` — legal unconfigured-rule state and existing-rule SFC regression.
- `backend/tests_mysql/test_module_admission.py` / `test_business_module_reintegration.py` — opt-in disposable MySQL E/F entrypoints; no shared destructive fixtures, execution requires separate approval.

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
- `automation-world/semantic-mapping-agent/src/app/twin-facts/components/{AcquisitionLoopbackPanel,AcquisitionPointsTable}.vue` — 事实表的只读采集查询、独立四步手工回环、预览确认与样本回读。
- `automation-world/semantic-mapping-agent/{src-tauri/tests/acquisition_loopback_tests.rs,tests/acquisition-loopback.browser.cjs}` — 本机原生回环、SQLite 非写入、收据丢失、同字节重试及浏览器交互夹具。
- `automation-world/semantic-mapping-agent/src-tauri/tests/local_configuration_tests.rs` — disposable SQLite CAS/rollback/busy/corruption/reference/limits/profile/process-reopen tests.
- `automation-world/semantic-mapping-agent/tests/local-configuration.test.mjs` — explicit in-memory IPC/store tests for stale editor CAS, no implicit network and JSON/XLSX boundaries.
  - `src/app/twin-facts/store/mappingStartup.ts` — Mapping-only startup state; `src/console/tableWidths.ts` / `time.ts` — stable field column preferences and Shanghai calendar display.
  - `src-tauri/tests/startup_cleanup_tests.rs` / `tests/cleanup.test.mjs` — isolated preference, retirement, file exchange, gate and display regressions.


## ARCH-BE-003 complete temperature sample slice

- `backend/alembic/versions/20261016_1600_e4f6a8b0c2d4_add_equipment_temperature_samples.py`: two-table explicit d2 successor; no old-row migration.
- `backend/tests/test_equipment_temperature_migration.py`: historical migration recorder.
- `backend/tests_mysql/test_equipment_temperature.py`: separately gated disposable MySQL proof outside destructive shared conftest.


## Mapping business HTTP domains

- `backend/app/performance/mapping_{config,domain,error_codes}.py` — local scopes, strict numbers/source times/presence fingerprints and stable errors.
- `backend/app/performance/api/{mapping_observations,process_samples,mapping_http}.py` / `schemas/{production_observation_in,process_sample_in,mapping_query}.py` — historical coil production/parent process inputs, no longer registered.
- `backend/app/performance/services/{async_production_observation,async_process_sample,async_mapping_query}.py` / `crud/{async_production_observation,async_process_sample,async_mapping_ingest}.py` — historical coil performance implementation, no longer registered.
- `backend/alembic/versions/20261016_1900_f6a8c0e2b4d6_expand_mapping_business_api.py` — sole e4 successor, seven-table nullable HTTP increments, three receipts and observation state, guarded downgrade.
- `frontend-js/src/components/BusinessDataSourceSelect.vue` / `src/utils/businessDataSource.mjs` — source/equipment URL selection and pure request-generation guard.
- `backend/tests_mysql/test_mapping_business_api.py` — separately gated BE006/64/f6 disposable MySQL entry, outside shared destructive fixtures.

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

- [backend/common/integration/__init__.py](backend/common/integration/__init__.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/canonical.py](backend/common/integration/canonical.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/envelope.py](backend/common/integration/envelope.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/http.py](backend/common/integration/http.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/common/integration/receipt.py](backend/common/integration/receipt.py) — finite JSON/envelope/digest/receipt/HTTP primitives; no DB wiring.
- [backend/app/performance/api/integration.py](backend/app/performance/api/integration.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/schemas/integration.py](backend/app/performance/schemas/integration.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/models/integration.py](backend/app/performance/models/integration.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/integration_config.py](backend/app/performance/integration_config.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/integration_domain.py](backend/app/performance/integration_domain.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/app/performance/integration_error_codes.py](backend/app/performance/integration_error_codes.py) — historical coil integration source; retired from runtime assembly by ARCH-TASK-001.
- [backend/tests/test_business_integration_contract.py](backend/tests/test_business_integration_contract.py) — A0 no-DB validation and frozen public vectors.
- [backend/tests/test_business_integration_api.py](backend/tests/test_business_integration_api.py) — A0 no-DB validation and frozen public vectors.
- [backend/tests/test_business_integration_migration.py](backend/tests/test_business_integration_migration.py) — A0 no-DB validation and frozen public vectors.
- [backend/tests/test_business_integration_compatibility.py](backend/tests/test_business_integration_compatibility.py) — A0 no-DB validation and frozen public vectors.

## PLC acquisition data

- `backend/app/plc_facts/manifest.py` — v2 route, model and error code registration.
- `backend/app/plc_facts/{v2_config,v2_domain}.py`, `api/v2.py`, `schemas/v2.py` — source admission, strict sample rules, write and scoped read surfaces.
- `backend/app/plc_facts/models/v2.py`, `crud/{async_v2,sync_v2_maintenance}.py`, `services/{async_v2,sync_v2_maintenance}.py` — two value tables, atomic sample/latest persistence and bounded cleanup.
- `backend/scripts/plc_facts_maintenance/main.py` — explicit `cleanup-v2` command with JSON Lines evidence.
- `backend/alembic/versions/20261104_1200_0a2c4e6f8b10_add_plc_facts_integration.py` — historical migration that introduced seven v1 tables.
- `backend/alembic/versions/20261110_2000_2c4e6a8b0d12_add_plc_facts_v2.py` — explicit two-table successor with guarded downgrade.
- `backend/alembic/versions/20261110_2215_3d5f7a9c1e23_retire_legacy_acquisition.py` — online retirement of the nine empty legacy tables.
- `backend/tests/test_plc_facts_v2.py`, `backend/tests/test_legacy_acquisition_retirement.py`, `backend/tests_mysql/test_legacy_acquisition_retirement.py` — offline contract checks and isolated MySQL regression tests for the current schema.
- `contracts/published/http-api/plc-facts-v2/` — sample, receipt, read and error source contract.
- `contracts/published/http-api/plc-facts-v1/` — fixed historical OpenAPI, schemas and source vectors. Historical MySQL runners use their pinned source candidates.

Package `__init__.py` files, `mocks/` and `seeds/` are import-safe and do not execute setup or fallback providers.


## ARCH-BE-010 r2 bounded business integration

- `backend/common/integration/storage.py` — pure adoption manifest/probe values, finite basis and Shanghai/legacy conversions; no IO/SQL.
- `backend/common/integration/{envelope,receipt,http,canonical}.py` — strict numeric JSON/OpenAPI, typed success/receipt, complete dependency exit and frozen dual digests.
- `backend/app/performance/integration_storage.py` — historical fixed-column profile and read-only legacy views.
- `backend/app/performance/crud/{async_integration,sync_integration}.py` — passed-session current-read adoption probes and owner async business/receipt SQL.
- `backend/app/performance/services/async_integration_{observation,process}.py` — historical coil integration services, no longer registered.
- `backend/alembic/versions/20261104_1400_1b3d5f7a9c20_add_business_integration_receipts.py` — exact four-table successor of BE009 0a2; rejects nonempty destructive downgrade.
- `backend/scripts/business_time_adoption/main.py` — explicit read-only inspect/plan/verify, candidate reports, bare help without target/config IO.
- `backend/tests/test_business_integration_{service,storage,provider}.py` — no-DB transaction/compatibility/time/typed provider tests.
- `backend/tests/test_business_time_adoption.py` — no-side-effect CLI and finite candidate boundary tests.
- `backend/tests_mysql/test_business_integration.py` — separately gated real MySQL business/concurrency/commit-loss/retention entry source; A never executes it.
- `backend/tests_mysql/test_business_time_adoption.py` — separately gated isolated 13-table/41-column synthetic time fixture; never a production historical apply tool.
- `contracts/published/http-api/business-integration-v1/` — closed eight-operation OpenAPI, normative examples, units/precision/replay and adoption boundaries.

## ARCH-TASK-001 generic task workflow candidate

- `backend/app/task/` — current configuration, version and usage records, shared row queries, HTTP validation, permissions and `task.*` errors.
- `backend/app/plan/models/plan.py` / `services/async_workflow.py` / `api/routes.py` — partial plan writes, query, historical dispatch storage and performance feedback.
- `backend/app/performance/models/performance.py` / `services/async_workflow.py` / `api/routes.py` — partial performance reports, order snapshots, manual feedback and atomic plan synchronization.
- `backend/alembic/versions/20261111_1400_5f7a9c1e3b25_generic_task.py` — historical r1 successor for 19 empty legacy tables and six task tables.
- `backend/alembic/versions/20261118_1200_ae20b4d6f831_generic_task_r2.py` — guarded forward-only successor for task history, configuration-use evidence and task constraints.
- `frontend-js/src/app/plan/components/TaskPage.vue` — two lists, partial edits and local field management navigation.
- `frontend-js/src/app/plan/components/TaskFieldEditor.vue` / `frontend-js/src/app/plan/views/shared-fields/index.vue` — shared editor, one administrator page behind two module routes, and persistent table widths.
- `frontend-js/src/app/plan/components/useTaskPagePadding.js` — adapts task pages to the application header height.
- `backend/tests/test_generic_task_source.py`, `test_generic_task_flow.py`, `test_generic_task_migration_r3.py`, `test_generic_task_revision_guards.py` — offline task contracts, HTTP/ORM transaction checks, migration preflight and protected revision probes.
- `contracts/published/http-api/generic-task-workflow-v1/` — historical contract and A/B integration examples.
- `contracts/published/http-api/generic-task-workflow-v2/` — candidate OpenAPI and synthetic requests for the current flow.

## ARCH-TASK-002 shared field management

- `frontend-js/src/app/plan/views/shared-fields/index.vue` / `SharedFieldForm.vue` — shared and local administrator list, cross-page selection, edit and deletion dialogs, and revision reconciliation.
- `frontend-js/src/app/plan/views/local-fields/index.vue` / `components/fieldSettings.js` — standalone local field route and reusable scope-specific field settings.
- `backend/app/task/api/routes.py` / `schemas/fields.py` / `services/async_fields.py` — atomic shared-field batch deletion using the existing history protection and configuration lock.
- `backend/tests_mysql/test_generic_task_shared_batch.py` — dedicated native MySQL checks for field-configuration races and rollback.

## ARCH-QUALITY-001 task quality results

- `backend/app/quality/{domain.py,models/results.py,schemas/results.py}` — independent result tables, typed fields, and validation.
- `backend/app/quality/{api,services,crud}/results.py` — quality read/write routes, permissions, configuration revisions, manual creation, and transactional partial writes.
- `backend/alembic/versions/20261123_1500_f0a2b4c6d8e1_quality_results.py` — guarded two-table forward migration and initial field configuration.
- `frontend-js/src/app/quality/views/results/` and `views/local-fields/index.vue` — task results, manual creation, and administrator field management.
- `frontend-js/src/app/quality/views/control/index.vue` — hidden legacy link compatibility through the quality list route guard.
- `backend/app/quality/api/routes.py` — SPC endpoints retained after retiring legacy inspection and defect APIs.
- `frontend-js/src/app/quality/components/QualityFieldForm.vue` — editor for local field definitions and link text.
- `backend/tests/test_quality_results.py`, `test_quality_revision_guards.py`, and `backend/tests_mysql/test_quality_results_mysql.py` — synthetic HTTP, migration, and revision compatibility checks.
- `frontend-js/tests/module-registry/quality-results.test.mjs` — quality page component checks.
- `contracts/published/http-api/quality-results-v1/` — scoped HTTP OpenAPI and synthetic examples.

## ARCH-ENERGY-006 legacy price retirement

- `backend/alembic/versions/20261126_0900_6d2e8c4a1b70_retire_legacy_energy_prices.py` — guarded structural retirement and reviewed DDL resume.
- `backend/alembic/versions/20261126_1600_32ab7e787d26_nullable_energy_price_unit.py` — nullable pricing unit with reversible blank normalization.
- `backend/alembic/versions/20261127_1100_b5a134be681f_energy_sample_task_usage.py` — nullable task attribution and task lookup index for independent energy samples.
- `backend/scripts/energy_price_retirement/main.py` — evidence-bound planning and approved transactional cleanup of imported prices.
- `backend/app/energy/api/energy_price.py` — shared exact-number and time-parameter parsing for dynamic pricing HTTP.

### Maintenance records

- `backend/app/maintenance/api/records.py` and `api/machine_auth.py` own the user and machine APIs.
- `backend/app/maintenance/models/records.py` owns stop, fault and field definitions. `services/records.py` applies per-type validation and storage.
- `frontend-js/src/app/maintenance/views/RecordsPage.vue` implements the three lists and dialogs. `FieldsPage.vue` manages per-type field definitions.

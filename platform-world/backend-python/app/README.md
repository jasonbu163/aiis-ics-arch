<!--
  File Path: /platform-world/backend-python/app/README.md
  Description: Backend application module guide
  Main Features:
    - Explains backend app module ownership
    - Documents controlled package-aware manifest discovery
    - Defines safe module registration boundaries
-->
# Backend App Modules

[中文版本](README.zh-CN.md)

`platform-world/backend-python/app/` owns FastAPI business modules and the controlled manifest discovery used by the backend composition root. This directory README is a structure guide, not a task tracker. Backend work state remains in [../PLAN.md](../PLAN.md), with detailed module-registration history in [MODULE_CONTRACT.md](MODULE_CONTRACT.md).

Public modules may own reusable domain Models / Schemas / Services / CRUD and business APIs. [energy](energy/README.md) uniquely owns prices; [auxiliary](auxiliary/README.md) owns shifts, and [maintenance](maintenance/README.md) owns stop, fault and maintenance records. The approved public business slices follow the [v1 contract](MODULE_CONTRACT.md). Customer-specific rules, pages, real data and resources remain in consuming projects.

## Registration Model

The backend uses controlled package-aware discovery instead of unrestricted directory scanning:

- [module_registry.py](module_registry.py) enumerates only immediate child packages of the imported `app` package.
- A module opts in only when `app.<module>.manifest` directly exports a typed `manifest: ModuleManifest` whose `name` exactly matches the package name.
- A package without `manifest.py` is skipped and contributes no routes or models; malformed manifests and internal manifest imports fail visibly.
- [router.py](router.py) keeps router creation and route aggregation centralized.
- Enabled manifests provide ordinary routers. Disabled manifests do not provide them, but their declared model package is still imported for SQLAlchemy metadata and migration inspection.
- Model imports run no DDL or migrations. Changes to shared MySQL tables require an explicitly approved Python Alembic revision. EF Core maps existing tables only. [Schema maintenance](../README.md) for missing tables cannot replace shared database migrations.

Security and field-runtime boundaries stay explicit:

- `user` routes are mounted directly in [router.py](router.py) because authentication and user management are security-boundary entrypoints.
- `control_agent` routes are mounted directly because they are field-runtime and authorization-boundary APIs.
- Retired Worker-control infrastructure is not part of `app/` or ordinary discovery.

## Standard Business Module Shape

```text
platform-world/backend-python/app/<module>/
├── __init__.py                  # Thin package entrypoint; no registration side effects
├── manifest.py                  # Registry metadata only
├── api/
│   └── routes.py                # FastAPI APIRouter definitions
├── models/                      # SQLAlchemy models
├── schemas/                     # Pydantic contracts
├── crud/                        # Database access helpers
├── services/                    # Business orchestration and transaction boundaries
├── mocks/                       # Business mock provider package; may contain only an import-safe marker
└── seeds/                       # Seed provider package; never runs writes on import
```

Some older or special modules may contain additional files, but new ordinary business modules should converge toward this shape.

## Project-local Reference Source

[`aiis_demo/`](aiis_demo/README.md) is the preferred project-local copy source when a
new module needs to learn the current package shape. It is reference-only and remains
`enabled=False`; normal composition therefore does not expose its route. Its empty model package is imported for metadata discovery but declares no table.
Do not treat it as a business template, an authorization grant, or an AIIS shared
skill/template. Copying it requires deliberate replacement of every demo name and
payload, a new business permission design, and a separate Alembic migration whenever
real persistence is introduced.

## Manifest Rules

`manifest.py` should declare metadata only:

```python
from app.module_registry import ModuleManifest

manifest = ModuleManifest(
    name="equipment",
    order=50,
    routers=("app.equipment.api.routes:router",),
    models_package="app.equipment.models",
    permissions=("equipment",),
)
```

Rules:

- Keep `manifest.py` import-safe and side-effect free.
- Do not open database, message-broker, PLC, camera, ERP or network connections during manifest import.
- Do not start threads, loops, timers, workers or migrations during manifest import.
- Keep route strings explicit as `module:attribute` import paths.
- Keep model package imports explicit so Alembic metadata and tests can see expected tables.
- A valid manifest is the module's opt-in; there is no second central module list to maintain.

## Adding A Normal Business Module

1. Create `platform-world/backend-python/app/<module>/` with `__init__.py`, `manifest.py`, `api/`, `models/`, `schemas/`, `crud/`, `services/`, `mocks/` and `seeds/`.
2. Implement an `APIRouter` in `api/routes.py`.
3. Put SQLAlchemy models under `models/` and ensure `models/__init__.py` imports the models that Alembic should see.
4. Add a metadata-only `manifest.py`.
5. If diagnostic backend mock data is needed, put providers under `mocks/` and call them from Services only when `settings.BACKEND_MOCK_ENABLED` is true.
6. Keep the manifest import-safe and add focused tests for route registration, metadata registration and enabled/disabled behavior.
7. Add Alembic migrations for database structure changes. Registry model import does not replace migrations.

Do not opt high-risk control, authentication or field-runtime modules into ordinary discovery without a specific architecture decision; keep them explicit.

## Offline Module Creation SOP

Use this path when creating a normal backend business module without network access or without a generator. Prefer copying the closest existing registry-backed module, then rename it deliberately.

1. Choose a source module with the same shape. Start with the project-local
   [`aiis_demo/`](aiis_demo/README.md) reference for package and disabled-composition
   mechanics; use `plan`, `monitor`, `equipment` or `quality` for an existing business
   behavior reference. Do not use `user` or `control_agent` as templates for normal modules.
2. Copy the directory to `platform-world/backend-python/app/<new-module>/`.
3. Keep `__init__.py` thin. It may expose package metadata, but it must not register routers, import services for side effects or start runtime work.
4. Rename Python modules, classes, schemas, service functions and table names from the old business meaning to the new one.
5. Update `api/routes.py`: route prefix, tags, endpoint names, dependency usage and service calls.
6. Update `schemas/`: request, query, response and page contracts. Backend internals stay `snake_case`; frontend-facing JSON aliasing belongs in schemas / response serialization.
7. Update `models/`: table names, indexes, constraints and relationships. Ensure `models/__init__.py` imports every model class Alembic must see.
8. Update `crud/`: persistence helpers only. CRUD functions must not commit or rollback.
9. Update `services/`: business actions, transaction boundaries, state transitions, audit/log events and external-integration decisions.
10. Keep diagnostic mocks under `mocks/` and seed providers under `seeds/`; both packages must be import-safe, and mock usage stays guarded by `settings.BACKEND_MOCK_ENABLED`.
11. Update `manifest.py`: `name`, `order`, `routers`, `models_package` and `permissions`.
12. Keep the manifest package import valid and let the controlled immediate-child discovery opt the module in.
13. Add an Alembic revision for every database structure change. Registry model import does not replace migrations.
14. Add or update focused tests for route exposure, metadata registration, response contracts and key business failures.

Do not add new dependencies in this SOP. Reuse project-local common response helpers, schema base classes, logging utilities and existing database/session patterns.

## Copy / Rename Checklist

After copying a backend module, run these searches from the repository root. Replace `aiis_demo` with the new module directory name.

```bash
new_module=aiis_demo
module_path="platform-world/backend-python/app/$new_module"
rg -n "OldModule|OldBusinessName|old_business_table" "$module_path"
rg -n "$new_module|app\\.$new_module" "$module_path/manifest.py"
rg -n --glob '!**/*.md' 'api/mock\.py' "$module_path"
```

Expected result:

- No stale old module import path remains unless intentionally reused.
- `manifest.name` matches the folder name exactly.
- `manifest.routers` points to the new module route object.
- `manifest.models_package` points to the new module `models` package when the module owns tables.
- The manifest name exactly matches the immediate package name and no explicit boundary module was added to ordinary discovery.
- Route prefixes and tags match the new module.
- Table names, schema names, service names and error/status keys match the new business meaning.
- No backend business mock is placed under `api/mock.py`.
- Alembic has a revision for any table, index, enum or constraint change.

If the module has no public HTTP API, omit `routers` and document why. If it has no database tables, omit `models_package` and add tests that prove the registry behavior is intentional.

## Restart and no-hot-unload semantics

Changing a manifest `enabled` value may trigger development source autoreload of the
whole backend process; if the watcher does not reload, restart manually. Adding,
removing or renaming a module/package, or changing router/models/services topology,
requires restarting the backend process or its container so discovery and composition
rebuild from zero. Production source/package changes require restart/redeploy. A
composed FastAPI application does not hot-unload a mounted router: changing an already
running manifest from enabled to disabled takes effect only after restart.

## Layering Boundaries

- API handlers stay thin: authenticate, validate, inject dependencies, call services and return response models.
- Services own business orchestration and transaction boundaries.
- Services own the decision to use module-local mock providers when `BACKEND_MOCK_ENABLED=true`; real integration checks must use `BACKEND_MOCK_ENABLED=false`.
- CRUD modules own persistence helpers and should not commit or rollback transactions.
- Domain rules should not import FastAPI objects or database sessions.
- Backend internals use `snake_case`; frontend-facing JSON naming is handled by backend schemas and response serialization.
- Device and PLC simulation belongs to Control Agent or the PLC development tools. Backend business API mock data uses `BACKEND_MOCK_ENABLED`.

## Verification

Run these checks from the repository root after changing registry-backed modules.

```bash
cd platform-world/backend-python
uv run pytest -m no_db -k 'not test_project_business_module_directories_are_absent_in_c2' \
  tests/test_module_structure.py tests/test_module_registry.py tests/test_core_migration_baseline.py
rg -n -P --glob '!**/*.md' "\\bMOCK_ENABLE\\b" app settings.py .env*.example
rg -n --glob '!**/*.md' "api/mock\\.py" app
```

The frozen C2 case requires preserved pre-retirement source via `ARCH_ACQ002_HISTORICAL_BACKEND`. Prepare that isolated fixture using the [ARCH-ACQ-002 verification record](../../../plans/ARCH-ACQ-002-legacy-projection-retirement/checklist.md) before running the case.

Broader backend changes should run the relevant focused tests and, when appropriate:

```bash
uv run python -m compileall -q app core database scripts tests
```

## Independent complete temperature samples

[equipment](equipment/README.md) owns the new async POST/GET temperature-samples slice, independent read/ingest permissions and a fail-closed module-local device scope. Two explicit new tables follow d2 via e4f6a8b0c2d4; no old temperature rows or Projection descriptors change. Existing frontend temperature-control continues its old source. Public `settings.resolve_env_file` computes the shared dotenv path; private Settings remain private. Source checks do not replace separately approved database/runtime adoption.


## HTTP mapping business observations

Equipment, performance and monitor own separate HTTP observation domains. Each module requires one exact,
case-sensitive business equipment key: `EQUIPMENT_MAPPING_INGEST_ID`, `PERFORMANCE_MAPPING_INGEST_ID` and
`MONITOR_MAPPING_INGEST_ID`. Empty scopes deny every caller, including admin. Public examples leave them empty.
POST requires active admin and the independent ingest permission; GET uses the matching read permission.
`equipment-mapping-ingest/read`, `performance-mapping-ingest/read` and `monitor-curve-ingest/read` do not grant
legacy module CRUD, page access or one another. BE003 temperature keeps its own temperature scope and permissions.

The explicit successor `f6a8c0e2b4d6` adds three module receipts, one production observation watermark and nullable
HTTP keys on seven existing business tables (64-table complete fixture). Legacy rows retain NULL equipment keys,
existing values/defaults and seconds; no identity backfill, cleanup, seed or automatic DDL occurs. New binary
coil/zone keys use full `VARBINARY(200)` comparison. The original five migrations and sync Services are retained.
Deploying schema and running disposable MySQL/browser proofs require separate concrete approval; source checks
are not runtime adoption. Downgrade refuses HTTP data, nullable legacy measurements or fractional seconds that
cannot be restored without loss. Normal business fallback preserves accepted data and selects the legacy source.

HTTP observations use timezone-bearing UTC millisecond source times, strict camelCase JSON and stable sampleId.
Omitted measurements persist NULL; explicit null is rejected. Numeric fields preserve their declared decimal scale;
FLOAT fields use bounded binary32 normalization (relative error <=1e-6, absolute error <=max(1e-6,abs(input)*1e-6));
nonzero underflow is rejected. Receipts and business changes commit together, with bounded named-unique race
recovery. Unknown commits return retryable failure; retry the same sampleId. No PLC provenance is invented.


## Anonymous business integration preparation

[ARCH-BE-010 r1 A0](../../../plans/ARCH-BE-010-anonymous-business-integration/spec.md) adds eight typed anonymous POST routes below `/integration/` and finite [public primitives](MODULE_CONTRACT.md#anonymous-integration-primitives). Existing authenticated APIs and permissions retain their behavior. All three module switches default off, device/producer scopes default empty, and storage profiles default `unadopted`. Disabled/out-of-scope requests return 403; admitted A0 requests return 503 before any database dependency or business access. No profile value enables business writing in this preparation slice. Module `enabled=False` removes its entire new/old route group after recomposition.

The four new Model declarations describe three module-owned permanent minimal receipts and the production observation-event index. They do not apply DDL or establish a migrated schema. Shared-table Shanghai time adoption, exact Alembic chain, business wiring and disposable MySQL verification remain separate gates. Anonymous producer/source declarations can be impersonated; scopes are admission policy, not authentication. The [task record](../../../plans/ARCH-BE-010-anonymous-business-integration/tasks.md) contains the pending source-based time/migration proposal.

## PLC facts owner

[plc_facts](plc_facts/README.md) is an API-only ordinary module (`order=36`) with v2 sample and read routes. In the current development stage, callers use the registered write source and the configured PLC/DB read scope without Bearer credentials. The historical v1 provider and old snapshot/Projection runtime are retired by [ARCH-ACQ-002 r2](../../../plans/ARCH-ACQ-002-legacy-projection-retirement/spec.md).


## BE010 r2 source boundary

Eight owner-local async business entrypoints now have a closed [provider](../../../contracts/published/http-api/business-integration-v1/README.md), permanent minimal receipts and the explicit 1b3 successor after BE009 0a2. Default state remains unadopted. The 13-table/41-column old-time adapter and external adoption manifest require real target evidence before writing. Existing authenticated surfaces and retained owner-local time adapters keep their default time behavior. Source/fixture counts and pure public/owner maintenance exports are described in [MODULE_CONTRACT](MODULE_CONTRACT.md). Database/Docker/B, historical conversion and actual adoption are separate gates.

# AIIS ICS Architecture

[Unreleased changes](CHANGELOG.md) · [PW deployment combinations](platform-world/deployment/README.md#deployment-combinations) · [Multi-platform delivery and the SMA pilot](docs/multiplatform-build-and-delivery.md)

[Windows single-host operations · Python + TS / JS](platform-world/deployment/windows/README.md) covers new dedicated instances. Manual deployment remains separate. Native Windows validation is pending.

Python serves Plan and Performance, registered observations, energy and quality results. The API index records 238 Python operations at `02791c4` and 240 with the v3 probe and upload. Use v2 by default (512 points) or explicitly select v3 (1024 points) after checking target readiness and registration. [PW API](contracts/pw-api-index.md) · [DAA](docs/acquisition-data-guide.md)

Chinese version: [README.zh-CN.md](README.zh-CN.md)

AIIS ICS Architecture is the public source baseline for reusable industrial information-system architecture. It contains framework code and sanitized examples, not a customer project and not a prebuilt release artifact.

## Repository map

```text
.
├── platform-world/
│   ├── backend-python/
│   ├── backend-csharp/
│   ├── frontend-javascript/
│   ├── frontend-typescript/
│   └── deployment/
├── automation-world/
│   ├── data-acquisition-agent/
│   ├── semantic-mapping-agent/
│   ├── device-simulator/
│   ├── console-ui/
│   ├── shared/
│   ├── field-flow-studio/
│   ├── field-flow-rust/
│   ├── field-flow-python/
│   ├── field-flow-csharp/
│   └── field-flow-cpp/
├── ai-world/
├── contracts/
├── docs/
└── plans/
```

- [Platform World (PW)](platform-world/README.md) verifies new features with the [TypeScript frontend](platform-world/frontend-typescript/README.md) and Python first, then reproduces them independently in JS + C# using the same MySQL tables per environment. The standard TS (5191) and JS (5190) development entries default to Python on 8000. BE-020 r5 separately verified an accepted local read-only setup connecting JS on 5190 to native C# on 18108. The defaults remain unchanged.
- [Automation World (AW)](automation-world/README.md) maintains acquisition, mapping, the device simulator, shared UI and libraries, Field Flow Studio and the runtime projects. Rust, Python and C# have source projects. C++ has planning documentation.
- [AI World (AIW)](ai-world/README.md) currently contains planning documents. Its [PLAN](ai-world/PLAN.md) describes the Python analysis and workflow direction.

Project repositories consume a pinned source version and add their own modules under the same vertical module conventions. This repository does not contain project-specific pages, PLC workbooks, customer data, real addresses, credentials, or build output.

Reusable public modules may include domain Models, Schemas, Services, CRUD and business APIs. The approved [energy-price slice](platform-world/backend-python/app/energy/README.md) is one such capability. Customer-specific rules, pages, real data and resources remain in consuming projects.

## Source version model

`main` is the continuing Core development line. A major-version maintenance line uses a literal branch such as
`release/1.x.x` (future lines use `release/2.x.x`, `release/3.x.x`, and so on) and may move only through a
separately approved release task for that major line. Each exact source version uses an immutable annotated tag
such as `v1.0.0`, `v1.2.1`, or `v2.1.2`; a tag is not replaced by the maintenance branch. Source is not copied
into a physical `release/` directory, and a source version does not imply a hosted GitHub Release, build artifact,
deployment, or production readiness. Publication of those Git refs is a separately approved Human Owner action.

## Runtime boundaries

See the [architecture overview](ROADMAP.md#21-three-world-architecture-overview) for world responsibilities, workflow instances and exchanges.

```text
frontend-typescript / frontend-javascript -> FastAPI business API -> owning business database
PLC or DS -> DAA -> local SQLite -> PW acquisition API (default v2, optional v3)
HTTP GET sources -> SMA mapping -> HTTP POST target API
Field Flow Studio -> workflow JSON -> selected Field Flow runtime (joint verification pending)
```

[Device Simulator](automation-world/device-simulator/README.md) provides supported simulation scenarios. Its use in place of a DAA test scenario is verified separately. The [root PLAN](PLAN.md#world-plans) records the controlled scope of reporting and delivery in the diagram.

The current source contracts include [PLC facts v2](contracts/published/http-api/plc-facts-v2/README.md) · [v3](contracts/published/http-api/plc-facts-v3/README.md) · [Registered observations](contracts/published/http-api/observation-write-sources-v1/README.md) · [Registered energy](contracts/published/http-api/energy-registered-ingest/README.md). The [PLC facts v1 contract](contracts/published/http-api/plc-facts-v1/README.md) records the retired provider and its historical scope. The [Automation World README](automation-world/README.md) links to DAA's controlled macOS reporting evidence, SMA's dedicated dev GET-to-POST acceptance, and the remaining Field Flow verification.

The backend module registry discovers only modules that provide an enabled manifest. Registry discovery exposes routes and metadata; it does not create database tables. Schema changes require an explicit migration task. Field Flow Studio and the Field Flow runtimes are independent AW projects.

The TS and JS clients both discover routes and locales. [ARCH-FE-001 r3](plans/ARCH-FE-001-frontend-module-auto-assembly/spec.md) established the accepted baseline for manifest-driven route, menu, and page access assembly. Packaged database settings and YAML upload are tracked separately in [CA-CONFIG-001](plans/CA-CONFIG-001-packaged-configuration-management/spec.md).

## Local validation

Follow the [PW source validation sequence](platform-world/deployment/README.md#sequence) for Python and JavaScript checks. See [TS validation](platform-world/frontend-typescript/README.md#validation-and-delivery) for TypeScript. For AW validation and operation, use each [AW project entrypoint](automation-world/README.md#independent-projects-and-configuration). AIW currently contains documents only.

## Host-source startup

For Python + TS, see [local development on 5191 and 8000](platform-world/deployment/README.md#python-and-typescript) and [production with independent MySQL](platform-world/deployment/README.md#production-and-standalone-delivery). For Python + JS, follow [PW host-source development](platform-world/deployment/README.md#host-source-development-with-database-only) with the source entrypoints in the [Python backend](platform-world/backend-python/README.md) and [JavaScript frontend](platform-world/frontend-javascript/README.md).

## Docker surfaces

[Docker Dev](platform-world/deployment/linux-dev.md) runs Python + TS or C# + JS against the same bundled MySQL, one pair at a time. For other Compose modes and configuration files, see [PW deployment](platform-world/deployment/README.md).

## Governance

Read [AGENTS.md](AGENTS.md) before making changes. The [root PLAN](PLAN.md) tracks cross-world work, the [ROADMAP](ROADMAP.md) describes responsibilities and direction, and the [CHANGELOG](CHANGELOG.md) records source versions. [contracts/](contracts/README.md) indexes shared contracts and [docs/](docs/README.md) indexes durable documentation. The repository retains the MIT [LICENSE](LICENSE) and its stated ownership. Publication requires separate approval.

## Single-host deployment

Python + TS has separate instructions for [production from source](platform-world/deployment/python-typescript/README.md#production), [standalone delivery](platform-world/deployment/standalone/python-typescript/README.md) and [operations](platform-world/docs/python-typescript-operations.md). Existing Python + JS deployments can use the [production compatibility guide](platform-world/deployment/python-javascript/README.md). Verify the selected version on its target host.

The [C# backend](platform-world/backend-csharp/README.md) supports shared development, local read-only startup and external deployment configuration. It refuses DDL when tables are missing. The isolated candidate registered 240 public operations in 54 groups, including 51 Integration operations. [BE-028 r6 QA2](platform-world/plans/ARCH-BE-028-csharp-full-api-parity/checklist.md) found different error precedence for missing parameters and absent configuration on PW145 and PW146. Full API parity failed verification.

## Automation World

See the [AW engineering documentation](automation-world/docs/README.md) for the runtime overview and operating guides, the [Field Flow User Guide](automation-world/docs/field-flow-user-guide.md) for Studio and runtime entrypoints, and the [AW Plan](automation-world/PLAN.md) for current verification and acceptance.

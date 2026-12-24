# AIIS ICS Architecture Roadmap

<a id="changes-since-the-snapshot--2026-12-22"></a>

## Changes since the snapshot · 2026-12-24

Python serves Plan and Performance, registered observations, energy and quality results. The API index records 238 Python operations at `02791c4` and 240 with the v3 probe and upload. Use v2 by default (512 points) or explicitly select v3 (1024 points) after checking target readiness and registration. Owner acceptance covers structured quality results and manual entry with legacy inspection retirement (ARCH-QUALITY-001/002), dynamic pricing, task usage and group-first meter ingestion on the original path (ARCH-ENERGY-001–010). Subsequent accepted work covers external pricing APIs, same-energy multi-meter charts, frontend regression tests and field help with a user guide (ARCH-ENERGY-011–014).

**PW development.** TS 5191 and JS 5190 default to Python 8000. BE-020 r5 accepted the earlier read-only native setup. BE-025 r8 acceptance covers local version switching and API connectivity from JS 5190 through C# 18108 to dev MySQL 3307. Normal use permits reads and writes under existing permissions. The check performed no dev writes or persistence verification. BE-028 r6 QA2 failed on PW145 and PW146 and remains paused. Full parity and production cutover remain unverified. [PW progress](platform-world/PLAN.md)

ARCH-PLC-003 r1 acceptance covers A/B import recognition only. QA1 and QA3 failures and the full QA4 block remain on record. ARCH-PLC-004 r1 C0 was accepted. Independent QA passed r2 C1–C3, with Owner acceptance and live migration pending. D is excluded.

**AW.** FFS edits workflows and FF executes them. Legacy CA direct database access remains a compatibility reference. FF-006 r1 passed QA2 for Rust workflow JSON support and awaits Owner acceptance. FF-007 remains a draft covering FFS export, Rust S7 execution and reimport. DAA-010 r8 acceptance covers controlled Mac reporting to dev and SMA-012 r1 covers isolated macOS loopback autostart. In dedicated dev, [SMA-001 r3](automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) used GET to fetch data and POST to upsert Performance. The backend synchronized the matching Plan via `planSync`. Separate manual checks traced selected samples from DS through DAA and SMA to backend readback in dedicated dev. Endurance, native Windows, real devices and field operation remain unverified. [AW progress](automation-world/PLAN.md)

**[Deployment](platform-world/deployment/README.md).** BE-017 r2 A accepted cross-publishing and package checks for Windows x64. BE-021 r3 A+B accepted an isolated Linux ARM64 container exercise. PW-003 r2 acceptance covers AC01 documentation, templates and static checks only. Mac exercises covered Python + TS source deployment (PW-005 r3 A+B) and unified operations for Python + TS and Python + JS (PW-006 r2 A+B). PW-006 r3 C remains blocked for both C# combinations pending portable PowerShell, the application and Python maintenance images and matching manifests. Windows hosts and field deployment need separate tests. Check absolute-path handling per loader on older images. Python + TS source deployments use validated read-only Linux mounts.

**[Delivery](docs/multiplatform-build-and-delivery.md).** REL-002 accepted the design and REL-003 accepted only A, the local manually triggered SMA workflow. As of 2026-12-24, REL-006 r1 A authorizes only local implementation and offline checks for unified PW/AW packaging and tag-triggered draft Releases. Hosted automation is inactive. Hosted runs, public release and target deployment each require separate approval and evidence.

Chinese version: [ROADMAP.zh-CN.md](ROADMAP.zh-CN.md)

## 1. Purpose and baseline

This roadmap describes the responsibilities and capability milestones of Platform World (PW), Automation World (AW) and AI World (AIW).

| Directory | Source and planning status |
| --- | --- |
| [platform-world/](platform-world/README.md) | Vue frontends (TS and JS), Python and C# backends, and deployment configuration. |
| [automation-world/](automation-world/README.md) | DAA, SMA, Device Simulator, shared Console UI, Field Flow Studio and the Rust, Python and C# Field Flow runtime projects. C++ has planning documents. |
| [ai-world/](ai-world/README.md) | Planning documentation for AIW. Development of the Python analysis services and workflows is pending. |
| [contracts/](contracts/README.md) | Shared hub for versioned cross-world and cross-application contracts. |

The capability snapshot in §2.2 records the 2026-11-05 baseline. The owning plans track later implementation, development-environment adoption and field verification. [Root PLAN](PLAN.md) · [PW PLAN](platform-world/PLAN.md) · [AW PLAN](automation-world/PLAN.md) · [AIW PLAN](ai-world/PLAN.md)

| Document | Responsibility |
| --- | --- |
| [README.md](README.md) | Current identity, source layout and run entrypoints |
| This ROADMAP pair | Long-term responsibilities, stages, dependencies and completion gates |
| [PLAN.md](PLAN.md) | Current task status, evidence summary and next gate |
| [ARCH-MULTI-001 r2](plans/ARCH-MULTI-001-versioned-stack-roadmap/spec.md) | Original roadmap documentation scope; r1 retained as history |
| [AW whitepaper](docs/AIIS_AW_Whitepaper_Roadmap_v0.4.md) / [runtime design](docs/AIIS_AW_Runtime_Design.md) | ARCH-AW-002 r2 role, local SQLite/API and shared visual flow design; no implementation claim |
| [ARCH-AW-007 r2](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) | r2 three-application, CA internal-connector and all-kind fleet-health direction; r1 history retained; exact approval, delivery, independent Verification and Human Owner final acceptance states are recorded in its task bundle |
| [ARCH-MULTI-002 r1](plans/ARCH-MULTI-002-three-worlds-diagram-sync/spec.md) | Documentation scope and evidence for the 2026-10-21 overview and status snapshot |
| Each implementation task bundle | Exact approved scope, Development evidence and independent Verification |

The future direction replaces r1's interchangeable-backend/default-stack roadmap with responsibility-based evolution. Old version defaults, database matrices, directory proposals and Ant Design Vue migration are not commitments of this roadmap. Any remaining need requires a separate task.

## 2. Three-world responsibilities

| World | Owns | Current transition and target |
| --- | --- | --- |
| PW | Business models, users and permissions, business rules, transactions and business APIs | Verify TS + Python first, then reproduce independently in JS + C#. Both backends share MySQL tables in each environment. Only approved Python Alembic migrations change the schema. EF Core maps existing tables. Submit each transaction through one backend only. |
| AW | Acquisition, field facts, semantic mapping and controlled field execution, with archiving as needed | DAA and SMA use local SQLite configuration. AW owns Field Flow Studio and runtime source. The AW facts API is currently implemented in PW's FastAPI backend. AWB/Axum and AWC are planned. |
| AIW | Model integration, retrieval, analysis, reasoning and recommendations | Development is pending. Python is the planned language, with FastAPI for an HTTP service when needed. PW validates and authorizes the use of AIW outputs. |

The three directories express source ownership within this repository. The worlds can advance and deploy independently. AW checks field conditions and executes authorized field work.

Keep the current stable baseline usable and approve each implementation independently. Field control, database changes, PW migration and AWB remain separate work. This direction does not restore Celery, Redis or retired industrial-command contracts.

### 2.1 Three-world architecture overview

Field Flow Studio (FFS) edits and versions workflows, tests individual nodes and exports candidate JSON. Field Flow (FF) executes workflows supported by the chosen runtime version and nodes. An actual FFS-to-FF export round trip remains pending. AW maintains Rust, Python and C# FF source. C++ is planned. PW, AW and AIW each own their workflow definitions, instances and deployment bindings. Each world can choose a compatible version as needed, including for HTTP-only flows. [Field Flow guide](automation-world/docs/field-flow-user-guide.md) · [Candidate flow JSON contract](contracts/demands/ca-field-flow-v1/README.md)

Solid lines show relationships in source. Dotted lines and their labels distinguish controlled verification, optional instances and target integrations. Green marks existing baselines. Amber marks existing source with limited verification. Dashed purple boxes mark planned or optional capabilities. Actual acceptance boundaries are in the [world plans](PLAN.md#world-plans).

```mermaid
flowchart TB
    subgraph PW["Human world · PW / Platform World"]
        WEB["Vue · TS 5191 / JS 5190"] -->|Default| BIZ["Business API / Service · FastAPI 8000<br/>Rules / transactions / business state / authorization"] --> BDB[("Shared MySQL tables · Python Alembic")]
        WEB -. "JS local API verified" .-> CS["C# 18108 · EF Core"] -->|Maps existing tables| BDB
        FACT["AW field facts API · Served by PW FastAPI"]
        PWFF["PW FF instance · Optional"] -. "Platform workflows" .-> BIZ
    end
    subgraph AIW["Demon world · AIW / AI World"]
        AI["Planned · Models / retrieval / analysis / reasoning / recommendations"]
        AIFF["AIW FF instance · Optional"] -. "Analysis workflows" .-> AI
    end
    subgraph AW["Heaven world · AW / Automation World"]
        subgraph APPS["Three independent desktop projects · Tauri / Vue + Rust"]
            DAA["DAA · Continuous acquisition<br/>SQLite / reads / quality / samples"]
            SMA["SMA · Semantic mapping<br/>HTTP GET → mapping → POST"]
            FFS["FFS · Flow editing / versions<br/>Single-node tests / candidate JSON export"]
        end
        CU["CU · Shared UI source"]
        FFSRC["AW-owned FF source · Rust / Python / C#"]
        CPP["C++ runtime · Planned"]
        FF["AW field FF instance<br/>Runs supported workflows per version"]
        MGMT["Planned · AWB / Axum API + AWC console<br/>Registration / health / configuration publication"]
        CU -->|Build-time UI reuse| DAA
        CU -->|Build-time UI reuse| SMA
        CU -->|Build-time UI reuse| FFS
        FFSRC -. "Selected runtime version" .-> FF
        FFS -. "Candidate JSON · Round trip pending" .-> FF
        DAA -. "Registration / health" .-> MGMT
        SMA -. "Registration / health" .-> MGMT
        FF -. "Registration / health" .-> MGMT
    end
    PLC["PLC / field devices"] -->|Continuous acquisition| DAA
    FFSRC -. "Compatible version as needed" .-> PWFF
    FFSRC -. "Compatible version as needed" .-> AIFF
    DAA -. "Controlled Mac reporting" .-> FACT
    FACT -. "Authorized HTTP fact reads" .-> SMA
    SMA -. "Dedicated dev GET-to-POST acceptance" .-> BIZ
    BIZ -. "Authorized durable business task" .-> FF
    FF -. "Execution receipt / unknown result" .-> BIZ
    FF -. "Field checks / controlled reads and writes" .-> PLC
    BIZ -. "Analysis request / authorized data" .-> AI
    AI -. "Analysis / recommendations" .-> BIZ
    classDef existing fill:#eaf7ef,stroke:#5b9670,color:#204b30;
    classDef developing fill:#fff4df,stroke:#ba862e,color:#624617;
    classDef planned fill:#f5f0fa,stroke:#9875b4,color:#52376a,stroke-dasharray:5 4;
    class WEB,BIZ,BDB,FACT,CU existing;
    class DAA,SMA,FFS,FFSRC,FF,CS developing;
    class AI,AIFF,PWFF,MGMT,CPP planned;
```

### 2.2 Capability snapshot (2026-11-05)

For later status, see the [world summaries in the root PLAN](PLAN.md#world-plans). This table retains the 2026-11-05 baseline.

| Area | Status | Scope and next gate at the time | Source |
| --- | --- | --- | --- |
| PW | Existing foundation; independent C# learning slice | FastAPI + Vue remain the business baseline. BE-008 Plan create/detail/list passed QA2 without authentication; Owner acceptance and any migration/adoption remain separate | [Root README](README.md), [current PLAN](PLAN.md) |
| DAA | Controlled local Stage B owner-accepted | DAA-001–007 accepted; 2026-10-30 acceptance is limited to controlled DS S7 → SQLite. Upload/ACK/replay are unconnected; backend-first/DAA-later is the chosen sequence | [DAA README](automation-world/data-acquisition-agent/README.md), [DAA PLAN](automation-world/data-acquisition-agent/PLAN.md) |
| SMA | Cleanup/CU accepted; local configuration QA2 passed | SQLite single-document/revision and pure preview exist. SMA-004 awaits Owner acceptance; normal manual/start/resume/auto-start delivery is rejected. GET→POST and reliable runtime remain future stages | [SMA README](automation-world/semantic-mapping-agent/README.md), [SMA PLAN](automation-world/semantic-mapping-agent/PLAN.md) |
| CU | Shared source and grouped navigation owner-accepted | CU-001–008 accepted; DAA, SMA and FFS consume the UI source. Built applications need no online CU process | [CU PLAN](automation-world/console-ui/PLAN.md) |
| DS | S7 product baseline owner-accepted | 2026-10-27 acceptance is preserved; 2026-10-29 DIRECT draft/version changes have DEV self-check with manual confirmation pending. DAA joint acceptance is separate; Modbus/debugging remain draft | [DS README](automation-world/device-simulator/README.md), [DS PLAN](automation-world/device-simulator/PLAN.md) |
| Field Flow | Independent runtime source and bounded local QA | FF-005 basic cases accepted; FF-001/002 and FF-004 r2 A passed local QA, awaiting Owner acceptance. Rust per-PLC JSON/YAML v2 and S7 int16 multi-PLC calls exist; Modbus only validates structure, not transport. Full hold_ack/legacy UTC limits remain | [FF PLAN](automation-world/PLAN.md) |
| Facts/business providers | Implemented and isolated MySQL QA passed | BE-009 independent seven-table facts owner and BE-010 eight typed business operations/four new tables passed A+B. Default admission remains closed/unadopted; Owner acceptance, actual target adoption and full chain remain pending | [Facts provider](contracts/published/http-api/plc-facts-v1/README.md), [business provider](contracts/published/http-api/business-integration-v1/README.md) |
| FFS | Editor implemented; independent verification blocked | Edits workflows, tests nodes and exchanges JSON. Joint full-flow verification with FF is pending | [FFS README](automation-world/field-flow-studio/README.md) |
| AW fact-upload chain | Planned / unconnected | New DAA upload, receipt acknowledgement, idempotent replay and facts-to-business integration follow their API/runtime contracts | [DAA README](automation-world/data-acquisition-agent/README.md), [three-application roadmap](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) |
| AWB / AWC | Planned | Registration/heartbeat and read-only health first, then configuration publication and remote operations; heartbeat is neither business completion nor a device-write lease | [Three-application roadmap](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) |
| AIW | Planned, development pending | AIW is intended to analyze authorized inputs and return results for PW to evaluate. See §8 for the proposed starting point. | [AIW README](ai-world/README.md) |
| CAF / old CA | Existing frozen compatibility baseline | Raw/latest and Projection compatibility references are part of the legacy path. The current FFS and FF roles are shown in §2.1. | [Compatibility entrypoints](automation-world/field-flow-studio/README.md) · [ARCH-AW-001](plans/ARCH-AW-001-agent-foundation/spec.md) |

The architecture has two target paths.

- Data flows upward via `PLC → DAA → AW facts API → SMA → PW business API → business database / UI`.
- Business actions flow downward via `Human request or AIW recommendation → PW validation and authorization → AW field checks and execution → receipt`.

FF runtimes can compose supported connectors for point-value exchange under the resource and side-effect boundaries in §3 and §5. The `aw_` names in §7 are ownership examples. The facts provider has its own schema and interface contract.

## 3. Data and configuration flows

### Frozen CAF compatibility source path

```text
PLC -> original CA / CAF acquisition/decoding -> backend raw/latest snapshot database
    -> backend Projection input resolution -> module business Handler
    -> business state/records -> business API/UI
```

FFS preserves the CAF collection and snapshot-writer source. ARCH-ACQ-002 records retirement of the PW Projection runner. [CAF collection](automation-world/field-flow-studio/src-tauri/src/services/plc_collection.rs) · [Snapshot writer](automation-world/field-flow-studio/src-tauri/src/infrastructure/database/repositories/mod.rs) · [Projection retirement](plans/ARCH-ACQ-002-legacy-projection-retirement/checklist.md)

DAA uses local SQLite for acquisition and configuration. Its owning plan records the scope of fact upload and verification. [DAA PLAN](automation-world/data-acquisition-agent/PLAN.md)

### Near-term target path

```text
PLC -> DAA acquisition/decoding -> FastAPI plc_facts API / owner-specific latest facts
    -> SMA binding/validation/request assembly -> PW business API
    -> business Service / business tables -> UI; later AIW consumption when authorized

DAA UI -> local Rust configuration service -> own SQLite -> validation/explicit activation
SMA UI -> local Rust service -> own SQLite configuration / preview
FFS -> versioned workflow JSON -> compatible FF runtime with local bindings
Third party -> PW API validation/durable intent -> field runtime atomic claim -> device write/ack
                                                   field runtime -> execution receipt
Later as needed: central publication -> Agent download/validation/activation/status
```

Business APIs accept semantic device and business identities, measurements, timestamps and events. PLC DB numbers, offsets, bits and raw point names can be kept as provenance for tracing. SMA owns HTTP field conversion and request assembly. FF handles supported general flows, including direct HTTP-to-HTTP or PLC-to-PLC point exchange within the applicable resource and side-effect contracts. Orders, recipes, quality decisions and other PW-owned business state go through the owning Service and API.

BE-009 and BE-010 record early provider contracts and isolated QA. Facts default to v2. Select v3 explicitly after readiness and registration checks. DAA reporting and SMA GET-to-POST used separate tests. See the owning plans for adoption and joint verification of the target paths. [PLC facts v2](contracts/published/http-api/plc-facts-v2/README.md) · [AW PLAN](automation-world/PLAN.md)

## 4. DAA, SMA, CA and CU

**Historical scope.** In §§4–9, CA proposals and statements about disconnected uploads, preview-only mapping and disabled execution describe the 2026-11-05 baseline. See the opening update for later DAA and SMA tests and §2.1 for FFS editing and FF execution. [AW PLAN](automation-world/PLAN.md)

**DAA, SMA and CA remain three applications.** DAA handles bulk continuous PLC acquisition, decoding/quality, sample identity, local buffering/history and future acknowledged replay. Its current SQLite acquisition baseline does not include the new upload chain. SMA evolves from the filtered TSS baseline into a focused application for many similar HTTP-read → field-map → HTTP-deliver configurations, with table/batch management and a home workbench. SMA remains independent rather than a CA scenario.

CA owns the general Tauri/Rust node orchestration design: local workbench, flow table, popup canvas, saved versions, contexts and extensions. CA may also run simple HTTP mappings; SMA specializes their bulk configuration and diagnosis. This split uses task shape and usability rather than unproven throughput or a fixed mapping-count threshold. Each application/instance owns independent configuration, writable state, queues, credentials and lifecycle; reuse foundations after real overlap is established without requiring every shared Core or another application's process. CAF remains frozen. CU is reusable UI source; AWC is a future central console, distinct from local workbenches.

The diagram below preserves the CA proposal and its status as of 2026-11-05. Section 2.1 shows the current architecture.

```mermaid
flowchart LR
    PLC[PLC] --> DAA[Independent DAA: bulk continuous acquisition]
    DAA -. "Upload and ACK not connected" .-> FACT[Backend facts API: isolated QA passed]
    HTTP[Public HTTP facts / API] -. "Future execution input" .-> SMA[Independent SMA: local configuration / pure preview]
    SMA -. "Delivery disabled; future GET-to-POST" .-> PW[PW / Backend Service]
    IO[HTTP / PLC / future WS / external integration DB] -.-> CA[Historical CA proposal, 2026-11-05: internal connectors / general flows]
    CA -.-> IO
    CA -.-> PW
    PW -.-> CA
    DAA -.Future registration / heartbeat.-> AWB[AWB registration / health]
    SMA -.Future registration / heartbeat.-> AWB
    CA -.Future registration / heartbeat.-> AWB
    AWB -. "Future API / events" .-> AWC[AWC planned central health view]
```

| Component | Responsibility | Boundary |
| --- | --- | --- |
| DAA | Continuous sampling, decoding/quality, original time/identity, history/capacity and future replay | Current upload is not connected; no general business flows or device-task dispatch |
| SMA | Tables/batch management for many similar HTTP mappings, workbench and delivery diagnosis | Local SQLite configuration/pure preview; normal execution disabled; no general PLC/DB connectors |
| CA | Typed nodes/conditions/subflows, internal connectors, pinned versions and execution/reconciliation | Does not assume PW rules or equate protocol success with device/business completion |
| PW / Backend | Rules, data owner, transactions, Service/API and schema | Request threads do not poll PLCs; connectors do not bypass owned business writes |
| CU / local UI | Reusable CU source; each App workbench manages its local objects | Shared source is not an online dependency; local workbenches differ from central AWC |
| AWB / AWC | Future registration/control plane, layered health and central reads | Do not replace App execution/field facts or directly connect to each PLC/DB |

DAA's full target remains `PLC read → decoding/quality → local sample buffer → HTTP POST → acknowledgement/replay`. Its locking, SQLite, import and diagnostics may inform reuse, without proving a shared Core, connectors or heartbeat delivery. Window close, background continuation, exit and OS hosting follow each App's implementation contract.

SMA retains [mapping tables](automation-world/semantic-mapping-agent/src/app/twin-facts/components/MappingConfigurationsPanel.vue) and [JSON/XLSX import previews](automation-world/semantic-mapping-agent/src/app/twin-facts/components/MappingBatchOperationsDialog.vue), now backed by its Rust-owned SQLite snapshot. Saved-row previews reuse pure mapping rules. Normal manual/start/resume/auto-start paths reject execution before HTTP-client construction or spawning. The [old TSS scheduler](automation-world/semantic-mapping-agent/src-tauri/src/services/mapping_runtime/mod.rs) is retained only for explicit compatibility fixtures, not a normal fallback or evidence of active delivery.

SMA-004 deliberately selected one configuration snapshot with revision/CAS. Full relational configuration/version publication, runtime checkpoint/outbox, configurable GET sources, per-row running and throughput remain separately scoped. Existing sourceKey/factName bindings are not automatically compatible with the new provider point identities; that adaptation belongs to the next execution contract. [SMA PLAN](automation-world/semantic-mapping-agent/PLAN.md) owns the sequence, while [006 r2](plans/ARCH-AW-006-unified-flow-agent-design/spec.md#r2-design) remains design history/reference for future CA and mapping capabilities.

## 5. CA internal connectors and source reuse

**Typed connectors belong inside CA.** CA's initial scope remains the 006 r2 proposal for HTTP GET/POST and explicitly supported S7, with no login authentication. Later CA nodes/adapters may add selected PLC drivers, WS subscription/sending and approved external/integration database reads/controlled writes. Supported inputs/outputs may be combined freely; this creates no separate connector Agent or dependency for SMA's table/workbench delivery. Support is accepted per protocol/CPU/access/driver/version/OS/type/read-write matrix, never as all PLCs or databases.

WS contracts define message identity, snapshot/delta continuity, reconnect, gaps, backpressure and bounded storage. DB adapters own credentials, parameterized queries and transactions; declare read-only and write capabilities separately with data-owner, table/operation, idempotency and unknown-result contracts. PW/Backend-owned rules, schema and business state continue through their Service/API. Arbitrary SQL/DDL and cross-system atomicity are outside the first version; delivery retry cannot replace reconciliation of uncertain device actions.

Connectors may compose DB→HTTP, WS→PLC, PLC→DB or HTTP→WS within supported capabilities. Typed I/O preserves identity, time, quality, cancellation, side effects and recovery. Each combination distinguishes planned / implemented / verified; HTTP polling does not establish streaming reliability. DB adapters also define pools, cursor/paging, reentry/cancellation and bounded resources. No distributed transaction across PLC, HTTP and databases or exactly-once physical action is promised.

CU supplies reusable UI source outside PLC/DB execution. Each App composes its own UI and runtime; extract versioned HTTP/logging/driver/pure-type/recovery foundations only after real overlap is established. A complete shared Flow Core is not a prerequisite. CA's workbench, flow table and popup canvas pin saved flow/node versions; the Vue canvas interprets definitions, with Vue Flow a candidate and Node-RED + Rust service an alternative without arbitrary JSON/Function compatibility. Actual SDK/crate layout, dependency versions, Vite/TypeScript resolution, frontendDist, ports, packaging and target-OS evidence belong to later implementation. Shared source requires rebuilds, not an online workbench.

## 6. Reuse CAF, TSS and generic backend capabilities

| Source | Reuse | Required adaptation |
| --- | --- | --- |
| Frozen reference [CAF](automation-world/field-flow-studio/README.md) | PLC reading, decoding, collection loops, diagnostics and logs | Explicitly import configuration into local SQLite; upload through facts APIs; central publication is later work |
| DTB `twin-state-studio/` | Pure Rust mapping Domain, scheduler, facts/target-API binding, value rules, editing and diagnostics | Adapt lifecycle, networking and backend dependencies; retain functional logic while reusing CAF visual material |
| DTB generic backend | Fact/configuration APIs, execution leases and receipts | Fit this repository's MySQL, Registry/manifest, authentication/permissions, response contract and explicit Alembic migrations |

External source references in DTB are `twin-state-studio/README.zh-CN.md`, `twin-state-studio/src-tauri/src/domain/mapping_runtime/mod.rs`, `twin-state-studio/src-tauri/src/services/mapping_runtime/mod.rs` and `backend/app/tss/`. They fix SMA provenance. SMA now owns local SQLite configuration and pure preview. Applicable HTTP/pure mapping algorithms remain as provenance and explicit compatibility fixtures; facts production, Simulation, help, customer/SQL/legacy IPC and cross-DTB help generation are retired. BE-009/010 record the early backend facts and business providers. The 2026-11-05 snapshot preserves the wiring status at the time. See the [root PLAN](PLAN.md#world-plans) for current SMA acceptance boundaries and the [SMA-008 history](automation-world/semantic-mapping-agent/plans/SMA-008-acquisition-data-get/spec.md) for the archived loopback.

MSSQL-specific mechanisms such as `ROWVERSION` need a MySQL-compatible contract. DTB migration files are historical source material, not ready-to-run migrations for this repository. Preserve source attribution and applicable licensing. Import reusable public capabilities and sanitized examples only; customer pages, real configurations, data/resources and legacy direct-business-table writes remain outside the new AW boundary.

The original CAF database-snapshot and Backend Projection chain remains a historical compatibility/rollback reference until a separately approved switch. The current DAA README describes SQLite-owned local acquisition and retirement of the inherited direct-database/headless path; [DAA-010 r8](automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md) records current controlled Mac reporting. Full Stage C remains with the owning plan. Future CA database connectors may read and perform controlled writes against approved external/integration databases under their data-owner contracts; PW/Backend-owned business state still passes through its Service/API. This direction neither restores legacy business-table writes nor authorizes a live-chain switch.

## 7. Configuration, facts, instances and fleet health

Configuration authority differs by App: DAA already owns local SQLite; SMA owns a Rust-managed local SQLite snapshot/revision; technical startup preferences and UI preferences are separate; CA's own versioned SQLite/progress remains a target design. The general SQLite summary in §2 describes direction, not a requirement to migrate all Apps now. FastAPI facts, durable intents, claims and receipts follow their contracts. The `aw_` names below illustrate Backend AW ownership, not an additional editable authority beside each object's chosen writer.

| Illustrative table | AW responsibility |
| --- | --- |
| `aw_collection_configs` | Versioned acquisition configuration |
| `aw_collection_facts` | Fact definitions and latest values |
| `aw_target_apis` | Target API parameter contracts |
| `aw_mapping_configs` | Fact/constant bindings and mapping configuration |
| `aw_mapping_runtime_states` | Mapping runtime states, leases and receipts |
| `aw_agent_states` | Agent status and applied configuration versions |

These are historical ownership examples, not the implemented provider schema; see the independent `plc_facts_*` models and fixed provider contract. Orders, device business states and business sampling records keep their business owners and table names. A table does not become AW-owned because a Mapping references it. The prefix establishes neither database/permission isolation nor a completed AW split.

DAA configuration is edited through its UI/Rust service and persisted in its own SQLite. DB/UDT import, validation and activation follow the DAA contract. Central publication is planned. Compatibility references include the [PLC YAML](automation-world/field-flow-studio/config/plc_points.yaml) and [snapshot policy](platform-world/backend-python/config/plc_snapshot_policy.yaml).

The implemented [facts provider](contracts/published/http-api/plc-facts-v1/README.md) fixes sample/point/source identities, order, quality, time, digests and receipt/cursor semantics. SMA's saved legacy sourceKey/factName references still require explicit adaptation; they are not a second provider identity contract.

Latest facts describe current state; they cannot prove every intervening change was consumed. Events, append-only business records and history need explicit separate contracts. Missing, bad-quality, stale and out-of-order values need policies so a stopped source's last value is not indefinitely treated as valid.

**Configuration and fleet management cover all three application types.** DAA currently owns local SQLite configuration; SMA local configuration is implemented, while reliable runtime/outbox and active/previous publication remain future capabilities. CA's versioned local configuration/progress is a target design. Neither this roadmap nor AWB management forces a simultaneous storage migration. Future publication requires one writable authority per object, desired/cached/applied versions and separate receipt, validation and application acknowledgements; rollback preserves pending samples/work, unknown outcomes, outboxes, cursors and audit.

Future enrolled DAA, SMA and CA instances use a common identity/heartbeat contract: stable agentId and deployment/site/project, agentKind as application type distinct from duty profile, actual software/capability and acquisition/mapping/flow versions, process instance/boot/sequence, desired/applied configuration and observedAt. AWB adds receivedAt/lastSeen, rejects conflicting identity and old/replayed generations from refreshing TTL, and uses configurable stale/offline thresholds and bounded latest-state heartbeat retention. Types report their own work: DAA sampling/disk/replay; SMA mapping results/delivery latency/backlog; CA flows/nodes/unknown outcomes. Unsupported metrics remain explicit rather than fabricated zeros.

AWC reads AWB APIs/events for all types; liveness, work results, external connections and data freshness/backlog remain separate, with unknown/online/stale/offline/conflict and an independent degraded flag. Heartbeat is neither business completion nor HA/write-lease authority. Local active work normally continues through AWB outages under its own contract; lease/fencing exceptions and restart recovery remain application-specific. Read-only health precedes central configuration and remote operations. Future enrollment trust and communication protection are separate platform work, adding no first-version login prerequisite and making no permanent-anonymity promise.

Heartbeat receipt does not prove sampling completeness, successful mapping, PLC availability/safety or business completion. Existing Backend authentication/actor dependencies require a separately scoped adaptation for the first-version no-login path; this direction does not silently disable repository-wide authentication. Agents do not acquire internal Backend/Redis storage credentials; approved external DB connector credentials remain separately scoped.

### 7.1 Minimum instance, configuration and version concepts

These camelCase fields express roadmap information needs, not a formal API/schema:

| Group | Minimum fields | Lifecycle and constraint |
| --- | --- | --- |
| Stable identity | `agentId`, `displayName` | agentId survives restarts; display/duty names are neither keys nor credentials |
| Deployment | `deploymentId`, `siteId`, `projectId`, display labels | Membership grants no resource-write permission |
| Process generation | `instanceId`, `bootId` | Identify resident process/boot generation; a new boot does not reuse an old heartbeat sequence |
| Application type / duty | `agentKind`, `dutyProfileId`, `dutyProfileRevision` | agentKind is DAA/SMA/CA; duty expresses tasks/resources within that type. Neither is a login role or ACL; relabeling cannot change the actual App/capabilities |
| Actual capability | `softwareVersion`, `capabilityManifest`, manifest version/digest | Actually compiled/registered nodes, driver versions and read/write capabilities, never fabricated by labels |
| Assigned work | `assignmentId`, `flowId/flowRevision`, `resourceRefs` | DAA uses acquisition/point-definition versions; SMA uses mapping versions; `flowId/flowRevision` applies only to CA flow/node work. Pin the applicable work/bindings; missing capabilities or exceeded resources prevent activation |
| Configuration state | `configSource`, `desiredConfigRevision`, `appliedConfigRevision`, digest/application result | Report source, central desired, downloaded cache and locally effective state separately |

Profile/host-image cloning explicitly chooses restoring the original deployment or creating a new agentId. AWB retains conflicting instance/boot/kind evidence rather than last-write-wins merging into a healthier record; registration contracts define replacement/revocation. Assignments report received / validated / applied / failed separately; ACK is not execution or business completion. Activation checks pinned complete versions/dependency digests and switches at defined boundaries. Rollback preserves old work/unknown/outboxes/cursors/audit rather than rerendering old requests using new configuration; software downgrade also verifies old node/state schema readability instead of clearing stores.

### 7.2 Proposed AWB interfaces and heartbeat information

The following URLs are unimplemented and unfrozen proposals. Enrollment/health is not a local-first-version startup dependency; DAA, SMA and CA each need accepted adapters under the common contract. Management state is stored/queried separately from business execution facts.

| Proposed interface | Responsibility |
| --- | --- |
| `POST /api/aw/v1/agents/register` | Register stable identity, agentKind, deployment, generation and duty/software/capability/configuration summaries; return results and conflicts |
| `POST /api/aw/v1/agents/{agentId}/heartbeats` | Ordered health snapshot/receipt for a specified instance/boot, not execution commands |
| `GET /api/aw/v1/agents`, `GET /api/aw/v1/agents/{agentId}` | Query instances/generations, health layers, lastSeen, staleness reasons and desired/applied versions |
| `POST /api/aw/v1/assignments/{assignmentId}/acknowledgements` | Later assignment receipt/validation/application/failure acknowledgement, without automatic task-change authority |

| Heartbeat group | Minimum information and timing boundary |
| --- | --- |
| Identity/order | `agentId`, `agentKind`, `instanceId`, `bootId`, `seq`; seq increases within a boot, with old generations/duplicates/reordering/conflicts handled distinctly |
| Versions/duty | Duty profile, software, desired/applied config and capability manifest version/digest; summaries reference full registration rather than resending definitions |
| Typed work summary | DAA sampling/disk/replay; SMA mapping/read/delivery results, latency and observable backlog; CA flows/nodes/unknown outcomes. Define windows/restart meanings; unavailable metrics are explicit, never fabricated zeros |
| Dependencies/backlog/resources | Connection health, pending count/bytes/oldest age and resource/disk summaries; no credentials, full requests or PLC payloads |
| Time | Agent `observedAt` and AWB `receivedAt`, `lastSeen`; original observation supports diagnosis, receipt time determines online TTL |

| App | Minimum typed health/backlog summary |
| --- | --- |
| DAA | Acquisition connections, last successful sample/quality, progress, disk/capacity and replay count/bytes/oldest age; upload not connected reports unavailable/unconfigured |
| SMA | Enabled/running/success/failed mappings, last successful read/delivery, target errors, latency and observable backlog; no durable outbox means reliable backlog cannot be reported as zero |
| CA | Flow/node states and versions, waiting/failure, unknown/pending reconciliation, output backlog and resource summary |

Parameterize `heartbeatInterval`, jitter, `staleAfter`, `offlineAfter` and bounded retry/storage with positive values and ordered thresholds. Only qualified new heartbeats from the current valid generation refresh lastSeen; old boots, duplicates/reordering, historical uploads and replay cannot restore liveness. Reconnect sends current snapshots. Offline latest-state coalescing or bounded retention must not crowd out reliable tasks/samples.

### 7.3 Layered health and management outages

| Layer | Independently visible result |
| --- | --- |
| Agent / management link | Enrollment, current instance/boot, receipt time, TTL and duplicate-identity conflicts |
| App work | DAA acquisition quality/progress, SMA mapping/delivery results or CA flow/node/reconciliation states, versions and failure summaries |
| External connections | HTTP/WS, PLC and DB connection/recent request results individually; normal connections do not prove fresh data |
| Data/progress | Original time/quality, last successful processing/acknowledgement, gaps, staleness, pending capacity and oldest age |

`unknown` means no valid current evidence; `online` means qualified heartbeat age is within staleAfter; `stale` exceeds staleAfter but has not reached offlineAfter; `offline` reaches offlineAfter; `conflict` means active instances/generations sharing agentId cannot safely merge. `degraded` is an independent flow/dependency/data/capacity flag that may coexist with online. Offline describes management unreachability, not proven process death.

During AWB outages, continue only locally effective work that does not depend on online eligibility, under connector capacity/recovery contracts; AWC shows last receipt and staleness reasons. Restart follows each App lifecycle/recovery contract; CA first-version design remains stopped/recovery_required without automatic new writes. Independent device-lease tasks follow their own fencing/renewal/loss-of-contact contracts rather than universally continuing writes or stopping everything. Standbys cannot take over on heartbeat timeout. Submitted unknown outcomes still use original identities for reconciliation; offline status does not delete facts.

## 8. Capability stages and transition gates

S0–S4 are capability milestones, not version numbers, dates or approval to implement. Each implementation needs its own scope and acceptance evidence.

| Stage | Goal | Dependency / entry condition | Checkable completion condition |
| --- | --- | --- | --- |
| S0 — Documentation baseline | Bilingual three-application/CA/fleet direction and historical notices | Exact r2 document scope approval | Five-document Development handoff, bilingual/link/history checks, fresh document QA and Human Owner final acceptance; retain r1 |
| S1 — Contracts and one business pilot | Narrow APIs and all-kind identity/capability/heartbeat contracts | Identify data/resource owners | Fix sample identity, quality/time/version, permissions/idempotency, registration conflict/TTL; API/migration verification separately approved |
| S2 prerequisite — Agent engineering foundation | Original CA/CAF relocation/freeze, independent DAA and filtered TSS-to-SMA | May precede S1 implementation; applicable S1 contracts remain | Retain ARCH-AW-001 evidence without implying new CA/fleet/shared UI/business-chain completion |
| S2 — Independent local deliveries | DAA continuous acquisition, TSS-based SMA simplification/tables/workbench and CA design/prototype | Narrow-chain contracts; no AWB, shared-storage, complete shared Core or other App process prerequisite | Each App's build/run, configuration/lifecycle/recovery and limited chain validated under separate implementation scope; SMA storage migration is not forced |
| S3 — Reliability and selected connectors | Sampling/delivery/flow recovery, isolation/capacity; selected CA PLC/WS/external DB read/write matrices | Explicit corresponding requirements and support limits | Measured disconnect/restart, duplicates/order/gaps, backpressure/capacity, unknown/rollback/logs; field/long-run/deployment separately approved |
| S4 — Central management and later transitions as needed | All-kind AWB/Axum registration and heartbeats → AWC read-only health → duty and configuration publication → remote operations and HA. Additional directions include PG/Redis, HA/SA, independent Rust Runtime and PW .NET/FastEndpoints. | Project demand and stable contracts, with each line scoped independently | Generation conflict and TTL/outage behavior. Before publication, verify one authority, ACK, application and rollback. Verify fencing separately for remote operations, leases and HA. Each transition verifies unique ownership, equivalence and migration readiness. |

The three Apps, CA connector additions and AWB management contracts may progress independently rather than as a strict serial sequence, with no dates attached. PG/Redis, HA/SA, OS hosting and PW/AIW directions are not bundled prerequisites for heartbeats. Tauri/sidecar names do not prove persistence after window close, logout or host restart; target-OS hosting still requires separate acceptance.

TSS currently rereads bound facts each cycle and sends even unchanged values. Failed or uncertain target requests are not automatically replayed. This is not reliable offline delivery. Append APIs need stable idempotency keys, transactional business writes and receipts, success acknowledgment, and explicit retry/manual-recovery boundaries. Per-Mapping leases do not arbitrate conflicts between different Mappings targeting the same business object.

Compare old/new results before switching by source/target. Disable the corresponding old Projection before enabling SMA production writes so each business target has one effective writer. Define cursor/sample identity, rollback and duplicate-consumption behavior. These are future switching gates, not authorization to change a field system now. Short smoke runs do not replace long-duration or field validation.

<a id="aiw-start"></a>
### AIW starting point

AIW work can be scoped independently once there is a concrete use case, a defined scope for authorized inputs and criteria for assessing the results. A proposed first step is a read-only analysis pilot using sanitized samples or authorized data, with reviewable input sources, results and failure behavior. The pilot scope determines whether an HTTP service or a compatible FF instance is needed. [AIW PLAN](ai-world/PLAN.md) · [AIW README](ai-world/README.md) · [Analysis and feedback design background](docs/AIIS_Three_Worlds_Background_Notes_v0.1.md#bg-04)

## 9. Deferred decisions and task alignment

- [ARCH-BE-003](plans/ARCH-BE-003-mapping-service-api-pilot/spec.md) retains its own QA/acceptance history. [BE-009](plans/ARCH-BE-009-backend-facts-integration/spec.md) and [BE-010](plans/ARCH-BE-010-anonymous-business-integration/spec.md) now own the implemented facts and typed business contracts; DAA/SMA integration and live adoption remain separate.
- [CA-CONFIG-001](plans/CA-CONFIG-001-packaged-configuration-management/spec.md) needs separate reassessment against local SQLite authority and later central publication. This roadmap does not modify or approve its implementation.
- [ARCH-BE-002](plans/ARCH-BE-002-energy-price-api/spec.md) is an independent reusable public capability, not a prerequisite of the sampling pilot.
- [ARCH-AW-006 r2](plans/ARCH-AW-006-unified-flow-agent-design/spec.md#r2-design) supplies the three-application, SMA table/workbench and CA flow design with sanitized production-line/laboratory cases. Exact approval and stages remain in its bundle; software implementation is separately scoped. CA first-version HTTP GET/POST, supported S7 and no-login scope is unchanged.
- FFS paths, identifiers and OS support, SMA runtime, storage and capacity, connector matrices, formal identities, interfaces, schemas, thresholds and trust, central-authority migration and remote operations/fencing advance under their own specifications and dependencies. The accepted three-application direction and an earlier project-state synchronization are recorded in [ARCH-AW-007 r2](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) and [ARCH-DOC-001 r1](plans/ARCH-DOC-001-project-state-and-decision-sync/spec.md).
- Advance AWB, headless Runtime extraction, unified AWC, database changes and PW technology migration when justified, with enrollment/read-only health before central publication and remote operations. PW/AW/AIW capabilities may advance independently; no all-at-once migration is required.
- Exact component versions/drivers, supported database combinations, deployment forms, directory decisions beyond this target and schedules belong to their implementation tasks. Automatic OpenAPI ingestion, full import/export and simulation can be scoped there as needed.

Document rollback removes only the owning approved document task body/index additions without resetting or overwriting existing dirty work. Original bundles retain their sources, QA and acceptance; these are not retroactive approval for 007 or 006. Configuration rollback does not undo external effects.

This documentation task creates no Agent directories, code, APIs, tables or deployment artifacts. Future stages remain planned. Runtime/build/site evidence and final acceptance are recorded in their owning task bundles, not inferred from this roadmap.

# Automation World

FFS edits flows. Field Flow runtimes execute independently. Legacy CA direct database access is a compatibility reference only. The FF-007 export, Rust S7 execution and reimport test remains a draft. [FF-007](plans/FF-007-ffs-s7-flow-roundtrip/spec.md)

[中文](README.zh-CN.md) · [Engineering documentation](docs/README.md) · [AW Plan](PLAN.md)

Automation World (AW) covers field acquisition, device simulation, HTTP semantic mapping, and workflow design and execution.

| Project | Responsibility |
| --- | --- |
| [Data Acquisition Agent (DAA)](data-acquisition-agent/README.md) | Reads and decodes points, stores samples in local SQLite, and reports them to the platform acquisition API when configured. |
| [Semantic Mapping Agent (SMA)](semantic-mapping-agent/README.md) | Reads HTTP GET sources, maps values into HTTP POST requests, and controls collection and reporting independently. |
| [Device Simulator (DS)](device-simulator/README.md) | Provides simulated device endpoints and points for development and integration tests. |
| [Field Flow Studio (FFS)](field-flow-studio/README.md) | Edits and versions workflows, tests individual nodes, and exchanges workflow JSON. The project also provides the original CA compatibility entries. |
| Field Flow [Rust](field-flow-rust/README.md) · [Python](field-flow-python/README.md) · [C#](field-flow-csharp/README.md) | Independently built and deployed workflow runtimes with their own configuration and state. Rust is the long-term deployment line, and Python supports learning and prototyping. [C++](field-flow-cpp/README.md) is planned. |
| [Console UI (CU)](console-ui/README.md) | Shared UI source, layout and themes, with a design workbench. |
| [Shared Rust libraries](shared/README.md) | Reusable code such as the TIA DB/UDT import core. |

The [Field Flow User Guide](docs/field-flow-user-guide.md) links to each runtime's setup and documents the Python and Rust examples. PW and AIW can choose a runtime that supports their workflows and manage their own workflow and deployment configuration. Follow the remaining native and FFS-to-FF whole-workflow verification in [ARCH-AW-009](../plans/ARCH-AW-009-ca-flow-editor-json/checklist.md) and [FF-006](plans/FF-006-rust-flow-json/checklist.md).

## Independent projects and configuration

Follow each Tauri project's README to install dependencies and run `pnpm tauri dev` from that project. The app's Tauri configuration supplies the required driver features. Rebuild dependencies and build output in the new directory after relocating source.

| App | Identifier | Dev / preview | Env / localStorage |
| --- | --- | --- | --- |
| FFS | `com.aiis.ics.controlagent` | 15190 / 14190 | Original `CONTROL_AGENT_*` / original keys |
| DAA | `com.aiis.aw.dataacquisitionagent` | 15191 / 14191 | `DAA_*` / `daa.*` |
| SMA | `com.aiis.aw.semanticmappingagent` | 15192 / 14192 | `SMA_*` / `sma.*` |

Use `pnpm preview --strictPort` for the FFS preview. DAA and SMA enforce their development and preview ports in Vite configuration. Each app's README describes how to select its environment and profile and how to start or stop collection and reporting. Keep real configuration and logs in local app storage.

## Implementation and acceptance

- [DAA-007 r2](data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/checklist.md#owner-acceptance-r2) covers Stage B within the controlled DS-to-local-SQLite joint test. For v2 sample reporting, [DAA-010 r8](data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md#daa-010-r8-human-owner-最终验收mac-受控范围) covers profile-path compatibility and controlled macOS use with the documented requirement to pre-create a new profile directory. Windows and field validation have their own gates.
- [SMA-001 r3](semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) covers single reporting, same-task-number Plan writeback, and concurrent GET collection and POST reporting in the dedicated dev environment. Follow the [SMA User Guide](semantic-mapping-agent/USER_GUIDE.md) for configuration and operation.
- The [AW Plan](PLAN.md) links to current project tasks and verification records. [ARCH-AW-001](../plans/ARCH-AW-001-agent-foundation/spec.md) records the initial separation of DAA and SMA from the legacy CA and DTB TSS sources.

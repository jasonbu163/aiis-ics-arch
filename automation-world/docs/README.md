# Automation World Documentation

[中文](README.zh-CN.md) · [AW README](../README.md) · [AW Plan](../PLAN.md)

| Document | Purpose |
| --- | --- |
| [AW runtime principles and design](../../docs/AIIS_AW_Runtime_Design.md#2-职责边界) | Current overview of acquisition, mapping, and workflow roles, followed by the design baseline in Chinese. |
| [AW whitepaper and roadmap](../../docs/AIIS_AW_Whitepaper_Roadmap_v0.4.md) | AW roles, design history, and phased development in Chinese. |
| [Field Flow User Guide](field-flow-user-guide.md) | Studio and runtime entrypoints, with Python and Rust examples. |
| [DAA design](../../docs/AIIS_DAA_Detailed_Design.md) · [User guide](../data-acquisition-agent/USER_GUIDE.md) | Local acquisition and sample reporting design, with configuration and operating steps in the guide. |
| [DS design](../../docs/AIIS_DS_Detailed_Design.md) · [Quick start](../device-simulator/USER_GUIDE.md#quick-start) · [Version switching](../device-simulator/USER_GUIDE.md#switch-version) | Simulator design, point setup, and version management. |
| [SMA design](../../docs/AIIS_SMA_Detailed_Design.md) · [User guide](../semantic-mapping-agent/USER_GUIDE.md) | Mapping and delivery design, with current GET collection and POST reporting steps in the guide. |

For source registration and the cross-world acquisition API, see the [acquisition data guide](../../docs/acquisition-data-guide.md). Shared interface definitions are indexed in [Contracts](../../contracts/README.md).

## Development entry points

| Project | Guide and index | What to look up |
| --- | --- | --- |
| SMA | [Development guide](../semantic-mapping-agent/DEVELOPMENT_GUIDE.md) · [Code index](../semantic-mapping-agent/CODE_INDEX.md) | HTTP extraction, catalog bindings and configuration exchange |
| FFS | [Development guide](../field-flow-studio/DEVELOPMENT_GUIDE.md) · [Code index](../field-flow-studio/CODE_INDEX.md) | DB/UDT drafts, catalogs, graph validation and single-node tests |
| Rust | [Development guide](../field-flow-rust/DEVELOPMENT_GUIDE.md) · [Code index](../field-flow-rust/CODE_INDEX.md) | Handwritten logic, point catalogs and read-only JSON graphs |
| Python | [Development guide](../field-flow-python/DEVELOPMENT_GUIDE.md) · [Code index](../field-flow-python/CODE_INDEX.md) | Single iterations, explicit dispatch and loopback tests |
| C# | [Development guide](../field-flow-csharp/DEVELOPMENT_GUIDE.md) · [Code index](../field-flow-csharp/CODE_INDEX.md) | Manual S7 catalog, command execution and state recovery |
| C++ | [Development guide](../field-flow-cpp/DEVELOPMENT_GUIDE.md) · [Code index](../field-flow-cpp/CODE_INDEX.md) | Planning only, with references to sibling projects |

For DB import changes, select the reader by the format and version inside the file. See the [DB/UDT recognition scope](../plans/ARCH-PLC-003-unified-db-import/checklist.md#owner-acceptance-r1) and [full DB sample verification](../../plans/ARCH-PLC-004-full-db-acquisition/checklist.md). Verify recognition, physical layout, acquisition and device writes separately.

## Find the implementation by input format

| File in hand | Where to start | Boundary |
| --- | --- | --- |
| TIA `.db` and optional `.udt` | [Shared parser](../shared/tia-import-core/src/lib.rs) → [FFS draft](../field-flow-studio/src-tauri/src/services/ca_workspace/tia.rs) | One file suffices with all TYPE definitions embedded. Verify theoretical offsets independently. |
| [Single-PLC catalog example](../data-acquisition-agent/tests/fixtures/plc-catalog-v1.json) | `aiis.plc_points` v1 → [SMA](../semantic-mapping-agent/src-tauri/src/domain/http_mapping/catalog.rs) or [FFS](../field-flow-studio/src-tauri/src/domain/ca_catalog.rs) | The catalog contains definitions. SMA gets values over HTTP. FFS binds execution targets separately. |
| [FFS export](../field-flow-studio/tests/arch-aw-009/status-gate-native-export.json) | `aiis.flow` v1 → [editor checks](../field-flow-studio/src-tauri/src/domain/ca_flow.rs) and [Rust subset checks](../field-flow-rust/src/config/flow_json.rs) | This export reads a PLC. Rust currently accepts only the graph shape in the [read-only HTTP example](../field-flow-rust/flows/demo01.json). |
| [Rust catalog](../field-flow-rust/config/plcs/s7-a.json) and [C# catalog](../field-flow-csharp/config/plcs/s7-a.json) | Each runtime references `ff.plc` v1 from its YAML v2 | Both samples resolve `s7_a/value` to DB1 byte 0, INT16. Python [YAML v1](../field-flow-python/config/loopback.yaml) specifies the target inline. |

# Field Flow Studio code index

[简体中文](CODE_INDEX.zh-CN.md) · [Development guide](DEVELOPMENT_GUIDE.md) · [README](README.md)

## Startup and graph editing

| Entry | Responsibility |
| --- | --- |
| [src-tauri/src/main.rs](src-tauri/src/main.rs) · [src-tauri/src/lib.rs](src-tauri/src/lib.rs) · [src/App.vue](src/App.vue) | Native startup, IPC registration and legacy console selection. |
| [src/app/flow-editor/Workspace.vue](src/app/flow-editor/Workspace.vue) · [src/app/flow-editor/VersionDialog.vue](src/app/flow-editor/VersionDialog.vue) | Workspace state, version selection and unsaved draft replacement. |
| [src/app/flow-editor/ImportPreview.vue](src/app/flow-editor/ImportPreview.vue) · [src/services/caFlow.ts](src/services/caFlow.ts) | Resumable JSON imports, missing bindings and flow IPC. |
| [src/app/flow-editor/FlowCanvas.vue](src/app/flow-editor/FlowCanvas.vue) · [src/app/flow-editor/model.ts](src/app/flow-editor/model.ts) | Nodes, typed ports, edges and upstream choices. |
| [src/app/flow-editor/Params.vue](src/app/flow-editor/Params.vue) · [src/app/flow-editor/OperandField.vue](src/app/flow-editor/OperandField.vue) | Logical references and typed operands. |
| [src-tauri/src/commands/ca_flow.rs](src-tauri/src/commands/ca_flow.rs) · [src-tauri/src/domain/ca_flow.rs](src-tauri/src/domain/ca_flow.rs) | File dialogs and IPC, graph validation and semantic digest. |

## Resources and storage

| Entry | Responsibility |
| --- | --- |
| [src/app/plc-catalog/PlcResources.vue](src/app/plc-catalog/PlcResources.vue) · [src/services/caResources.ts](src/services/caResources.ts) · [src-tauri/src/domain/ca_catalog.rs](src-tauri/src/domain/ca_catalog.rs) | DS/DAA catalog validation, preview and local bindings. |
| [src/app/plc-catalog/TiaDraft.vue](src/app/plc-catalog/TiaDraft.vue) · [src-tauri/src/services/ca_workspace/tia.rs](src-tauri/src/services/ca_workspace/tia.rs) | TIA selection, draft versions, impact review, publication and offline tests. |
| [../shared/tia-import-core/src/parser.rs](../shared/tia-import-core/src/parser.rs) · [../shared/tia-import-core/src/dependencies.rs](../shared/tia-import-core/src/dependencies.rs) · [../shared/tia-import-core/src/layout.rs](../shared/tia-import-core/src/layout.rs) | Shared syntax, TYPE resolution and theoretical layout. |
| [src/app/http-connections/HttpResources.vue](src/app/http-connections/HttpResources.vue) | Endpoint bindings and masked headers. |
| [src-tauri/src/services/ca_workspace.rs](src-tauri/src/services/ca_workspace.rs) · [src-tauri/src/infrastructure/ca_store.rs](src-tauri/src/infrastructure/ca_store.rs) | Resource transactions, immutable revisions, bounded reads and no-replace exports. |

## Single-node tests and regression

| Entry | Responsibility |
| --- | --- |
| [src/app/node-tests/NodeTester.vue](src/app/node-tests/NodeTester.vue) · [src/app/node-tests/TestSummary.vue](src/app/node-tests/TestSummary.vue) · [src/services/caNodeTest.ts](src/services/caNodeTest.ts) | Preview, confirmation, structured results and raw JSON. |
| [src-tauri/src/services/ca_node_test.rs](src-tauri/src/services/ca_node_test.rs) | Input resolution, simulation, transport restrictions and audit. |
| [tests/arch-aw-009/status-gate-native-export.json](tests/arch-aw-009/status-gate-native-export.json) · [tests/arch-aw-009/upstream-outputs.test.mjs](tests/arch-aw-009/upstream-outputs.test.mjs) | Native status graph and frontend upstream field tests. |
| [src-tauri/tests/arch_aw009/node_tests.rs](src-tauri/tests/arch_aw009/node_tests.rs) · [tests/arch-aw-012/workspace.rs](tests/arch-aw-012/workspace.rs) | Synthetic transport, graph digests, import recovery and version provenance. |

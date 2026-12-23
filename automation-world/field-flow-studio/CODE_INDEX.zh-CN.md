# Field Flow Studio 代码索引

[English](CODE_INDEX.md) · [开发指南](DEVELOPMENT_GUIDE.zh-CN.md) · [工程说明](README.zh-CN.md)

## 启动与图编辑

| 入口 | 职责 |
| --- | --- |
| [src-tauri/src/main.rs](src-tauri/src/main.rs) · [src-tauri/src/lib.rs](src-tauri/src/lib.rs) · [src/App.vue](src/App.vue) | 原生启动、IPC 注册与旧控制台选择。 |
| [src/app/flow-editor/Workspace.vue](src/app/flow-editor/Workspace.vue) · [src/app/flow-editor/VersionDialog.vue](src/app/flow-editor/VersionDialog.vue) | 工作区状态、版本选择与未保存草稿替换。 |
| [src/app/flow-editor/ImportPreview.vue](src/app/flow-editor/ImportPreview.vue) · [src/services/caFlow.ts](src/services/caFlow.ts) | JSON 导入续办、缺失绑定与流程 IPC。 |
| [src/app/flow-editor/FlowCanvas.vue](src/app/flow-editor/FlowCanvas.vue) · [src/app/flow-editor/model.ts](src/app/flow-editor/model.ts) | 节点、类型化端口、连线与上游选项。 |
| [src/app/flow-editor/Params.vue](src/app/flow-editor/Params.vue) · [src/app/flow-editor/OperandField.vue](src/app/flow-editor/OperandField.vue) | 逻辑引用与类型化操作数。 |
| [src-tauri/src/commands/ca_flow.rs](src-tauri/src/commands/ca_flow.rs) · [src-tauri/src/domain/ca_flow.rs](src-tauri/src/domain/ca_flow.rs) | 文件选择和 IPC、图校验与语义摘要。 |

## 资源与存储

| 入口 | 职责 |
| --- | --- |
| [src/app/plc-catalog/PlcResources.vue](src/app/plc-catalog/PlcResources.vue) · [src/services/caResources.ts](src/services/caResources.ts) · [src-tauri/src/domain/ca_catalog.rs](src-tauri/src/domain/ca_catalog.rs) | DS/DAA 点表校验、预览与本地绑定。 |
| [src/app/plc-catalog/TiaDraft.vue](src/app/plc-catalog/TiaDraft.vue) · [src-tauri/src/services/ca_workspace/tia.rs](src-tauri/src/services/ca_workspace/tia.rs) | TIA 选择、草稿版本、影响核对、目录确认与离线测试。 |
| [../shared/tia-import-core/src/parser.rs](../shared/tia-import-core/src/parser.rs) · [../shared/tia-import-core/src/dependencies.rs](../shared/tia-import-core/src/dependencies.rs) · [../shared/tia-import-core/src/layout.rs](../shared/tia-import-core/src/layout.rs) | 共享语法解析、TYPE 依赖与理论布局。 |
| [src/app/http-connections/HttpResources.vue](src/app/http-connections/HttpResources.vue) | HTTP 目标绑定与请求头遮罩。 |
| [src-tauri/src/services/ca_workspace.rs](src-tauri/src/services/ca_workspace.rs) · [src-tauri/src/infrastructure/ca_store.rs](src-tauri/src/infrastructure/ca_store.rs) | 资源事务、不可变版本、有界读取与禁止覆盖导出。 |

## 单节点测试与回归

| 入口 | 职责 |
| --- | --- |
| [src/app/node-tests/NodeTester.vue](src/app/node-tests/NodeTester.vue) · [src/app/node-tests/TestSummary.vue](src/app/node-tests/TestSummary.vue) · [src/services/caNodeTest.ts](src/services/caNodeTest.ts) | 预览、确认、结构化结果与原始 JSON。 |
| [src-tauri/src/services/ca_node_test.rs](src-tauri/src/services/ca_node_test.rs) | 输入解析、模拟、传输限制与审计。 |
| [tests/arch-aw-009/status-gate-native-export.json](tests/arch-aw-009/status-gate-native-export.json) · [tests/arch-aw-009/upstream-outputs.test.mjs](tests/arch-aw-009/upstream-outputs.test.mjs) | 原生状态图与前端上游字段测试。 |
| [src-tauri/tests/arch_aw009/node_tests.rs](src-tauri/tests/arch_aw009/node_tests.rs) · [tests/arch-aw-012/workspace.rs](tests/arch-aw-012/workspace.rs) | 模拟传输、图摘要、导入续办和版本来源。 |

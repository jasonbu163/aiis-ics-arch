# Field Flow Studio 开发指南

[English](DEVELOPMENT_GUIDE.md) · [工程说明](README.zh-CN.md) · [代码索引](CODE_INDEX.zh-CN.md)

在本目录用 `pnpm tauri dev` 进入编辑器。编辑器仍沿用 `ca_*` 模块名，修改同名旧控制台组件前先核对 `App.vue` 和 `lib.rs` 的默认分支。

## 跟踪 PLC 引用

| 输入 | 编辑器处理路径 | 保存结果 |
| --- | --- | --- |
| DS 或 DAA 的 `aiis.plc_points` v1 | `PlcResources.vue` → `caResources.ts` → `ca_catalog.rs` → 工作区预览和确认 | 保留原单 PLC 点表及身份。本机目标与别名单独绑定。 |
| 内含 TYPE 的 TIA `.db` 或另附 `.udt` | `TiaDraft.vue` → `ca_workspace/tia.rs` → [共享解析器](../shared/tia-import-core/src/lib.rs) | `flow-editor-v1/tia-*.json` 保存版本化草稿。确认后发布本机 `ffs.local_tia` 目录。 |
| `aiis.flow` v1 | `ImportPreview.vue` → 图校验 → 解析资源 → 确认版本 | 保存逻辑流程图。主机地址、凭据和当前值留在文件外。 |

在 `tia.rs` 中按 `scan_sources`（`TiaSubsetV2`）→ `expand_db` → `layout_standard` → `plan_names` 跟踪。语法或布局变更涉及 DS、DAA 和 FFS，分别复核三端调用方。仅编辑器草稿的保存或绑定问题先查本机工作区。

每个 `DATA_BLOCK` 产生一个候选，TYPE 提供依赖。草稿可缺块号。确认前对照标准非优化布局核对唯一 DB 号、字节与位偏移、STRING 容量、数组边界和分配长度。保存草稿保留原目录。确认替换 TIA 目录会清空 PLC 绑定和点位别名，需重新绑定并复核受影响版本。本机目录无法直接交给 DS/DAA 导入器或 FF 运行时。

## 跟踪状态判断案例

对照[原生导出样例](tests/arch-aw-009/status-gate-native-export.json)和[图合同](../../contracts/demands/ca-field-flow-v1/README.zh-CN.md)，把 `plc_line_a/task_status` 解析到 INT 点。当 `read_status.value` 等于 1，真分支把该值作为 `status` 查询参数交给 `backend_api` 的 `/status`。其他有效值走假分支，缺失输入按错误处理。

编辑器支持 `plc.read`、`condition.compare`、`http.request`、`plc.write` 和 `end`。读点、比较和 HTTP 节点分别提供 `value`、`matched` 和 HTTP `status`。响应正文中的业务字段尚不能驱动写点。单节点默认模拟，确认后可测试 HTTP GET/POST 和默认 TSAP 的 S7 INT 读取。PLC 写入仅可模拟。当前 Rust JSON 执行器会拒绝该图中的 PLC 节点。

## 扩展与验证

1. 新增输出时同步核对 `model.ts`、参数、端口选项、双语文案以及 `ca_flow.rs` 的 `NodeBody::output` 与操作数校验。确保每条到达路径都已有该值且类型匹配，保持单入口、全可达、无环和显式分支端口。
2. 联查预览、导入、保存、模拟和导出。真实操作不受支持时在 I/O 前拒绝。文件结构改变时分别核对 Schema、夹具和消费运行时。
3. 执行 `pnpm build`、`node --test tests/arch-aw-009/*.test.mjs` 和 `cargo test --manifest-path src-tauri/Cargo.toml --locked`。覆盖取消、缺 TYPE、重复块号、别名清空、分支缺值和模拟写入。单独核查被跳过的交换测试。

分别记录编辑器往返、单节点模拟和整流执行。[AW 计划](../PLAN.zh-CN.md)追踪待验证的 FFS → Rust S7 → FFS 往返。

# SMA 开发指南

[English](DEVELOPMENT_GUIDE.md) · [工程说明](README.zh-CN.md) · [代码索引](CODE_INDEX.zh-CN.md)

SMA 轮询 HTTP 来源，把最新已提交的值映射成 POST 请求。配置业务时先走一遍[操作示例](USER_GUIDE.zh-CN.md)。要改变程序行为，按下文跟踪一个来源和一个目标。

## 跟踪一个实测值

1. 在 `FactSourcesPage.vue` 选择 GET 来源。`sourceKey` 标识 SMA 来源，`pointKey` 标识该来源下的本地点位定义，HTTP `pointId` 选择上游记录。编辑时分别核对这三种键。
2. 从 `src/app/http-mapping/api/` 经 Tauri 命令进入 `services/http_mapping.rs`。测试 GET 只返回预览，启动采集后才经 `config_store` 发布来源快照。选择器、质量和历史样本校验见 `domain/http_mapping/mod.rs`。
3. 在 `MappingsPage.vue` 将点位绑定到目标参数。`evaluate.rs` 处理常量、规则、必填值和时效。必填值无效时阻断请求。比对冻结预览的 URL 和正文，配置修订或来源快照变化后重新预览。
4. GET 和 POST 独立调度。预览不发送，显式确认或开启周期上报后可发送。分别核对 HTTP 结果和配置的业务回执，结果未知先查证再决定是否重试。

排查“测试有值、预览无值”时，先检查 `publish_http_snapshot` 是否成功提交，再看 `with_http_snapshots` 读取的版本和有效期。用 `preview_mapping` 检查待发请求，`confirm_post` 会产生真实 HTTP 请求，排查阶段停在预览。

## DB 导入后如何选择输入

DS 和 DAA 导出单台 PLC 的完整 `aiis.plc_points` v1 点表。Core GET 成功且响应根为 `/data` 后，SMA 可选用只读点表。SMA 不解析 TIA 文件，也不轮询 S7。普通 HTTP 来源无须点表。

| 用途 | 相对 `/data` 的选择路径 | 核对 |
| --- | --- | --- |
| 按 PLC 和 DB 取最新值 | `/items` → `/pointId` → `/value` | 各点可能来自不同轮次，组包前核对 `sampleId` 和 `observedAt`。 |
| 同一份历史样本 | `/points` → `/pointId` → `/value` | 指定历史 ID。v3 开启 `fullSample=true`，检查 `ingestContract` 和点数。 |

778 点 DB 超过 v2 每份样本 512 点的上限。v3 最多 1024 点，仍受来源和字节预算限制。完整点表包含停用点，应核对实际响应，特别是末尾 ID。SMA 响应上限仍为 4 MiB。

核对 DB 号、技术名、完整类型和 `good` 质量。外部 ID 与 HTTP ID 不同时人工核对。改号或来源代次变化后重新测试并绑定。用缺点或代次变化验证受影响映射无法沿用旧值。

## 扩展映射或调整合同

例如上报数值型速度，按真实 ID 读取 `/value`，目标允许时绑定到 `items.speed`。需要采样时间时单独绑定原始 `/observedAt`。分别验证数值零和缺失值。已有选择器、常量和值规则通常就够用。

新增选择器或规则时，沿 TypeScript 草稿与 IPC 类型、Rust 合同、校验、求值、预览逐层检查。覆盖双语、本机持久化和文件交换。仅验证保存无法证明配置可移植。

**便携包限制。** `aiis.sma.configuration` v2 的 JSON/XLSX 保留选择器，但不带点位 `catalog` 和来源 `acquisitionHistoryId`。手填会被字段白名单拒绝。仅凭 URL 和 `fullSample` 参数无法恢复历史校验。合并会替换同 `pointKey` 的点位。确认前检查差异，导入后重新建立历史来源和点表绑定，采集新快照后再上报。此限制针对按选择导出的配置包，完整备份另走独立路径。

## 在本目录验证

按 README 准备锁定依赖。先运行 `pnpm check` 和 `pnpm test`。涉及原生逻辑时运行 `cargo test --manifest-path src-tauri/Cargo.toml --locked --lib`。检查跳过项，点表交换用例需要合成导出文件。夹具测试隔离真实 profile 和 POST 目标。

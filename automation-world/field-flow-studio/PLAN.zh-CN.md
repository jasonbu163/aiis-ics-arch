# Field Flow Studio 计划

## 流程编辑

[ARCH-AW-009 r2](../../plans/ARCH-AW-009-ca-flow-editor-json/spec.md)增加当前编辑器入口。整流执行、S7 连接复用和 FF 对流程 JSON 的消费留待后续。旧桌面控制台沿用下方历史兼容基线。[ARCH-AW-011 r1](../plans/ARCH-AW-011-ffs-legacy-headless-retirement/spec.md)跟踪旧无界面采集入口、独立后台程序及脚本的退役。DAA 继续承担大量采集，SMA 继续承担表格化批量 HTTP 映射。

## 当前基线

Control Agent 是 AIIS ICS Architecture 的可选配套运行时。当前源码基线保留
Tauri 控制台、Rust supervisor、只读 PLC 点位/策略适配器以及后端拥有的快照
合同。

公开示例已经脱敏，所有外部门禁默认关闭。本仓库不保存生产 PLC、数据库、
客户配置或构建产物。

## 边界

1. PLC 读取归常驻 Rust 运行时负责。
2. 快照写入必须同时通过本地显式数据库门禁和审核过的现场合同。
3. 后端仍是 Web/API 边界，并拥有快照表。
4. 数据库引擎设置和 YAML 上传推迟到 `CA-CONFIG-001`。
5. 发布打包和部署不属于本源码基线。

## 验证入口

在具备声明依赖的环境中执行 `pnpm build`、`cargo fmt --manifest-path
src-tauri/Cargo.toml --check` 和 `cargo test --manifest-path
src-tauri/Cargo.toml`。这些检查必须保持不连接真实 PLC/数据库。

## 冻结兼容基线

CA 归属 [Automation World](../README.zh-CN.md)。ARCH-AW-001 r1 整体迁移本程序，不改运行时源码和应用身份。迁移验证后，[Development tasks](../../plans/ARCH-AW-001-agent-foundation/tasks.md) 中的 freeze receipt 固定本源码基线。后续采集工作进入 DAA；CA 不导入 DAA/SMA/shared 源码。冻结不停止现有 CA 运行，也不授权现场切换。历史任务证据仍保留于根 plans。

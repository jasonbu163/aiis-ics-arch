# Automation World

FFS 负责流程编辑，Field Flow 各运行时独立执行。旧 CA 直库入口仅供兼容参考。FF-007 导出、Rust S7 执行和回导联验仍是草案。 [FF-007](plans/FF-007-ffs-s7-flow-roundtrip/spec.md)

[English](README.md) · [工程文档](docs/README.zh-CN.md) · [AW 计划](PLAN.zh-CN.md)

Automation World（AW）负责现场采集、设备模拟、HTTP 语义映射以及流程设计与执行。

| 工程 | 职责 |
| --- | --- |
| [数据采集代理（DAA）](data-acquisition-agent/README.zh-CN.md) | 读取并解码点位，将样本保存到本机 SQLite，按配置向平台采集 API 上报。 |
| [语义映射代理（SMA）](semantic-mapping-agent/README.zh-CN.md) | 读取 HTTP GET 来源，将取值映射为 HTTP POST 请求，独立控制采集和上报。 |
| [设备模拟器（DS）](device-simulator/README.zh-CN.md) | 提供模拟设备端点和点位，用于开发与联调。 |
| [Field Flow Studio（FFS）](field-flow-studio/README.zh-CN.md) | 编辑和管理流程版本，执行单节点测试并交换流程 JSON。工程同时提供原 CA 的兼容入口。 |
| Field Flow [Rust](field-flow-rust/README.zh-CN.md) · [Python](field-flow-python/README.zh-CN.md) · [C#](field-flow-csharp/README.zh-CN.md) | 各运行时独立构建和部署，管理自身配置与状态。Rust 面向长期部署，Python 用于学习与快速原型。[C++](field-flow-cpp/README.zh-CN.md) 待实现。 |
| [Console UI（CU）](console-ui/README.zh-CN.md) | 提供共享界面源码、布局、主题和设计工作台。 |
| [Rust 共享库](shared/README.zh-CN.md) | 提供 TIA DB/UDT 导入核心等可复用能力。 |

[Field Flow 用户手册](docs/field-flow-user-guide.zh-CN.md)汇总各运行时的启动入口和 Python、Rust 实操对照。PW 和 AIW 可按流程所需能力选用运行时，并各自维护流程与部署配置。剩余原生复验及 FFS 到 FF 的整流联验见 [ARCH-AW-009](../plans/ARCH-AW-009-ca-flow-editor-json/checklist.md) 和 [FF-006](plans/FF-006-rust-flow-json/checklist.md)。

## 独立工程与配置

各 Tauri 应用按自身 README 在工程目录安装依赖并运行 `pnpm tauri dev`。所需驱动 feature 由应用的 Tauri 配置传递。迁移源码后，在新路径重建依赖和构建产物。

| 工程 | identifier | dev / preview | env / localStorage |
| --- | --- | --- | --- |
| FFS | `com.aiis.ics.controlagent` | 15190 / 14190 | 原 `CONTROL_AGENT_*` / 原键 |
| DAA | `com.aiis.aw.dataacquisitionagent` | 15191 / 14191 | `DAA_*` / `daa.*` |
| SMA | `com.aiis.aw.semanticmappingagent` | 15192 / 14192 | `SMA_*` / `sma.*` |

FFS 预览使用 `pnpm preview --strictPort`。DAA、SMA 在各自的 Vite 配置中固定开发和预览端口。环境文件、本机 profile 选择及采集、上报启停以各应用 README 为准。真实配置和日志保存在本机应用目录。

## 实现与验收

- [DAA-007 r2](data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/checklist.md#owner-acceptance-r2) 验收阶段 B 的受控 DS 到本机 SQLite 联调。v2 样本上报的 [DAA-010 r8](data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md#daa-010-r8-human-owner-最终验收mac-受控范围) 验收 profile 路径兼容及 macOS 受控使用，首次使用新 profile 仍需按手册预建目录。Windows 原生和现场验证各有独立门禁。
- [SMA-001 r3](semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) 验收专用 dev 环境中的单次上报、同号计划回写以及 GET 采集与 POST 上报双开。配置和操作见 [SMA 使用手册](semantic-mapping-agent/USER_GUIDE.zh-CN.md)。
- [AW 计划](PLAN.zh-CN.md)链接各工程的当前任务和验证记录。[ARCH-AW-001](../plans/ARCH-AW-001-agent-foundation/spec.md)记录 DAA、SMA 从旧 CA 和 DTB TSS 源码独立出来的初始化历史。

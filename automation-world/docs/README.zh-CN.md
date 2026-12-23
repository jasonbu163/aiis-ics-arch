# Automation World 文档

[English](README.md) · [AW README](../README.zh-CN.md) · [AW 计划](../PLAN.zh-CN.md)

| 文档 | 用途 |
| --- | --- |
| [AW 运行原理与详细设计](../../docs/AIIS_AW_Runtime_Design.md#2-职责边界) | 现行采集、映射和流程职责图，以及各阶段的设计依据。 |
| [AW 白皮书与演进路线](../../docs/AIIS_AW_Whitepaper_Roadmap_v0.4.md) | AW 的角色、设计沿革与分阶段路线。 |
| [Field Flow 用户手册](field-flow-user-guide.zh-CN.md) | Studio 与各运行时入口，以及 Python、Rust 实操对照。 |
| [DAA 详细设计](../../docs/AIIS_DAA_Detailed_Design.md) · [使用手册](../data-acquisition-agent/USER_GUIDE.zh-CN.md) | 本机采集与样本上报设计，配置和操作步骤见使用手册。 |
| [DS 详细设计](../../docs/AIIS_DS_Detailed_Design.md) · [快速流程](../device-simulator/USER_GUIDE.zh-CN.md#quick-start) · [版本切换](../device-simulator/USER_GUIDE.zh-CN.md#switch-version) | 模拟器设计、点位配置和版本管理。 |
| [SMA 详细设计](../../docs/AIIS_SMA_Detailed_Design.md) · [使用手册](../semantic-mapping-agent/USER_GUIDE.zh-CN.md) | 语义映射与投递设计，当前 GET 采集与 POST 上报操作见使用手册。 |

来源登记与跨界采集 API 见[采集数据通用指南](../../docs/acquisition-data-guide.zh-CN.md)。共享接口统一从[契约中枢](../../contracts/README.zh-CN.md)查阅。

## 开发入口

| 工程 | 指南与索引 | 查阅内容 |
| --- | --- | --- |
| SMA | [开发指南](../semantic-mapping-agent/DEVELOPMENT_GUIDE.zh-CN.md) · [代码索引](../semantic-mapping-agent/CODE_INDEX.zh-CN.md) | HTTP 取值、点表绑定与配置交换 |
| FFS | [开发指南](../field-flow-studio/DEVELOPMENT_GUIDE.zh-CN.md) · [代码索引](../field-flow-studio/CODE_INDEX.zh-CN.md) | DB/UDT 草稿、目录、图校验与单节点测试 |
| Rust | [开发指南](../field-flow-rust/DEVELOPMENT_GUIDE.zh-CN.md) · [代码索引](../field-flow-rust/CODE_INDEX.zh-CN.md) | 手写业务、点目录与只读 JSON 图 |
| Python | [开发指南](../field-flow-python/DEVELOPMENT_GUIDE.zh-CN.md) · [代码索引](../field-flow-python/CODE_INDEX.zh-CN.md) | 单轮业务、显式派发与回环测试 |
| C# | [开发指南](../field-flow-csharp/DEVELOPMENT_GUIDE.zh-CN.md) · [代码索引](../field-flow-csharp/CODE_INDEX.zh-CN.md) | 手工 S7 目录、命令执行与状态恢复 |
| C++ | [开发指南](../field-flow-cpp/DEVELOPMENT_GUIDE.zh-CN.md) · [代码索引](../field-flow-cpp/CODE_INDEX.zh-CN.md) | 仅规划，列出可对照的其他工程 |

接手 DB 导入相关需求时，先按文件中的格式和版本选择读取器。见 [DB/UDT 导入识别范围](../plans/ARCH-PLC-003-unified-db-import/checklist.md#owner-acceptance-r1) 和 [整 DB 样本验证](../../plans/ARCH-PLC-004-full-db-acquisition/checklist.md)。导入识别、地址核实、实际采集和设备写入分别验证。

## 按输入格式找实现

| 拿到的文件 | 从哪里开始读 | 易混淆的边界 |
| --- | --- | --- |
| TIA `.db` 和可选 `.udt` | [共享解析核心](../shared/tia-import-core/src/lib.rs) → [FFS 草稿](../field-flow-studio/src-tauri/src/services/ca_workspace/tia.rs) | 内嵌 TYPE 齐全时单文件即可。理论偏移仍需核对。 |
| [单 PLC 点表示例](../data-acquisition-agent/tests/fixtures/plc-catalog-v1.json) | `aiis.plc_points` v1 → [SMA](../semantic-mapping-agent/src-tauri/src/domain/http_mapping/catalog.rs) 或 [FFS](../field-flow-studio/src-tauri/src/domain/ca_catalog.rs) | 点表含定义。SMA 的值从 HTTP 取，FFS 的执行目标另绑。 |
| [FFS 导出图](../field-flow-studio/tests/arch-aw-009/status-gate-native-export.json) | `aiis.flow` v1 → [编辑器校验](../field-flow-studio/src-tauri/src/domain/ca_flow.rs) 与 [Rust 子集校验](../field-flow-rust/src/config/flow_json.rs) | 该图含 PLC 读取。Rust 目前只执行[只读 HTTP 示例](../field-flow-rust/flows/demo01.json)所示的图结构。 |
| [Rust 点目录](../field-flow-rust/config/plcs/s7-a.json)与 [C# 点目录](../field-flow-csharp/config/plcs/s7-a.json) | `ff.plc` v1 由各自 YAML v2 引用 | 两份样例的 `s7_a/value` 都是 DB1 字节 0 的 INT16。Python [YAML v1](../field-flow-python/config/loopback.yaml) 直接填写目标。 |

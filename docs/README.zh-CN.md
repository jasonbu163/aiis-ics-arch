# 项目文档

**[PW 首次配置与使用总手册](../platform-world/docs/initial-setup-and-user-guide.zh-CN.md)**

阅读历史设计时，请对照现行工程与操作手册。[AW](../automation-world/README.zh-CN.md) · [HTTP](../contracts/README.zh-CN.md) · [DAA](../automation-world/data-acquisition-agent/USER_GUIDE.zh-CN.md) · [DS](../automation-world/device-simulator/USER_GUIDE.zh-CN.md) · [SMA](../automation-world/semantic-mapping-agent/USER_GUIDE.zh-CN.md)

[English](README.md)

`docs/` 仅作为跨仓库与流程类长期文档的 README 结构支撑。其生命周期和状态由根目录 [PLAN](../PLAN.zh-CN.md) 管理；本目录不建立独立 PLAN 或任务登记表。

## 索引

| 文档 | 用途 |
| --- | --- |
| [多平台自动构建与版本交付设计](multiplatform-build-and-delivery.zh-CN.md) · [English](multiplatform-build-and-delivery.md) | 本地 AW 手动入口覆盖 SMA、DAA、FFS 各三平台。旧入口已退出，远端切换和九件试包待另批。 |
| [多项目开发指南](multi-project-pm.md) | Core、复用模块仓和项目仓之间的长期边界与治理指引。 |
| [采集数据模块原理与使用](acquisition-data-guide.zh-CN.md) · [English](acquisition-data-guide.md) | Web 来源登记、样本上报、后端存储及实时历史读取，适用于 DAA 与第三方。 |
| [计划与实绩交互手册](../platform-world/docs/generic-plan-performance-guide.zh-CN.md) · [English](../platform-world/docs/generic-plan-performance-guide.md) | 字段管理、停用与删除、页面操作，以及用 Swagger 模拟下单和实绩回写。 |
| [计划与实绩通用任务机制讨论稿](generic-task-workflow-discussion.zh-CN.md) · [English](generic-task-workflow-discussion.md) | 整理 MES → CA/FF → PLC → DAA → SMA → 实绩 → 计划回写的讨论口径、建议与待定项，包含流程/状态/ER示意图、项目约定的PLC写入条件、字段、页面和接口示例；不作为实施spec或已发布合同。 |
| [设备状态与过程监控操作手册](equipment-status-process-monitoring-guide.zh-CN.md) · [English](equipment-status-process-monitoring-guide.md) | 配置加热区、卡片和曲线，手动上报合成样本并查看实时值和历史曲线。 |
| [设备状态与过程监控讨论稿](equipment-status-process-monitoring.zh-CN.md) · [English](equipment-status-process-monitoring.md) | ARCH-OBS-001 r6 审阅指南，涵盖两张值表、SMA 或第三方上报到落库和展示，以及[第三方哪些字段能省略或传 null](equipment-status-process-monitoring.zh-CN.md#third-party-ingest)。 |
| [Automation World 文档](../automation-world/docs/README.zh-CN.md) · [English](../automation-world/docs/README.md) | AW 运行原理和路线、Field Flow，以及 DAA、DS、SMA 的设计与使用手册。 |
| [AW事实集成共同需求](../contracts/demands/automation-world-facts-integration.zh-CN.md) · [English](../contracts/demands/automation-world-facts-integration.md) | proposed：匿名一写两读、JSON／可靠回执、逐点latest、安全history、上海三自然月及业务永久保存；需求状态独立于已实现provider及其隔离QA。 |
| [PLC 事实 v2](../contracts/published/http-api/plc-facts-v2/README.zh-CN.md) · [业务集成 v1](../contracts/published/http-api/business-integration-v1/README.zh-CN.md) | 样本上报、采集读取和类型化业务请求的源码合同。[PLC 事实 v1](../contracts/published/http-api/plc-facts-v1/README.zh-CN.md)记录旧版 provider。 |


## 权威边界

- [`contracts/`](../contracts) 继续作为根目录 Core 合同中心；合同不迁入 `docs/`。
- [`plans/`](../plans) 负责保存任务范围、Development 证据、Verification 记录和 Human Owner 验收历史。
- 根目录或模块 README 与 `INITIALIZATION*.md` 负责稳定的运行、初始化指引；当前任务的 `tasks.md` 是发布操作唯一可复制命令与动态证据事实面。
- 本目录的变更由根目录 PLAN 跟踪。不要创建 `docs/PLAN*.md` 或 `docs/plans/`。

PW 源码开发和部署入口见 [PW 部署指南](../platform-world/deployment/README.zh-CN.md)。

<!--
  File Path: /contracts/README.zh-CN.md
  Description: 跨角色开发契约中枢索引
  Main Features:
    - 定义 demand、published contract 与 gate 边界
    - 区分前端 API 契约与 control-agent runtime 契约
-->
# 契约中枢

[接口索引](pw-api-index.zh-CN.md)以 `02791c4` 的 Python 238 项操作为基线，加入 v3 探测和上报后工作树共 240 项。已验收 BE-015 r2 命名与权限、BE-016 r1 机器接口退役及 BE-018 r1 双语文档。观测和能耗退役五个公开机器操作及一个隐藏 POST。启用的登记来源可免 Token 调用 `GET /api/v1/integration/observations/metric-definitions` 和 `GET /api/v1/integration/energy/consumption/metric-definitions`。

[English Version](README.md)

[HTTP 规范](pw-api-standard.zh-CN.md) · [操作索引](pw-api-index.zh-CN.md) · [接入指南](pw-api-integration-guide.zh-CN.md)

`contracts/` 是 Platform World（PW）、Automation World（AW）和 AI World（AIW）之间的共享契约入口，也收录独立工程及第三方对接的约定，例如 AW 内 Field Flow Studio 与 Field Flow 之间的流程 JSON。

契约记录接口、文件格式和行为语义，并标明提供方、消费方、版本、验证状态与权威实现。

它记录：

- 消费方需要什么能力。
- 提供方承诺暴露什么能力。
- 最终实现由哪个 source of truth 负责。
- 哪个门禁证明这份契约已经可以被实现或消费。

本目录不替代 OpenAPI、Pydantic schema、Alembic migration 或 `control-agent` 命令表契约。它是指向这些真相源的协作层。

## 目录地图

| 路径 | 用途 |
| --- | --- |
| `demands/` | 消费方在实现前提出的能力需求。消费方可以是 `frontend-js`、`control-agent`、第三方客户端、后端服务或外部系统。 |
| `published/` | 提供方承诺的契约。提供方可以是后端 HTTP API、runtime 数据库契约、命令任务、事件或后续外部适配器。 |
| `gates/` | 判断契约是否可以进入实现或消费的就绪检查。 |

## 状态模型

每份契约应使用以下状态之一：

| 状态 | 含义 |
| --- | --- |
| `proposed` | 消费方提出能力需求，但提供方尚未接受具体形态。 |
| `accepted` | 提供方接受方向，可以进入实现或发布契约。 |
| `implemented` | 代码已经存在，但验证可能尚未完成。 |
| `verified` | 测试、构建、联调或人工验收已经证明契约可用。 |
| `deprecated` | 契约已被替代或不再使用。 |

## 边界规则

- 后端 HTTP API 仍是业务和第三方集成入口。
- `control-agent` 的内部现场 runtime 行为可以使用明确的数据库直连契约。
- 后端 API 不得变成直接遥控运行中 `control-agent` 的入口。
- HTTP 响应结构、schema alias、错误码和 OpenAPI 真相源仍属于后端代码。
- 数据库结构真相源仍属于 SQLAlchemy model 和 Alembic migration。
- 契约文档必须反向链接到对应真相源。

## 当前活跃契约线索

| 线索 | 消费方 | 提供方 | 状态 |
| --- | --- | --- | --- |
| [高危授权门禁](demands/control-agent/high-risk-authorization-gate.zh-CN.md) | `control-agent` | 后端 HTTP API | `accepted` |
| [control-agent 授权校验 API](published/http-api/control-agent-authorization-verify.zh-CN.md) | `control-agent` | 后端 HTTP API | `implemented` |
| [control-agent 前置门禁](gates/control-agent-preflight.zh-CN.md) | 项目交付 | 后端 + `control-agent` | `proposed` |
| [AW事实集成](demands/automation-world-facts-integration.zh-CN.md) · [English](demands/automation-world-facts-integration.md) | DAA／SMA／HTTP消费者 | Backend事实与typed业务模块 | `proposed`；仅ARCH-AW-008文档范围 |

## PLC事实provider v2

PLC 事实 v2 定义 DAA 和外部程序的原值上报及按 PLC/DB 范围读取。合同包含字段用途、请求和回执 JSON，以及 Swagger 手工测试步骤。 [PLC 事实 v2](published/http-api/plc-facts-v2/README.zh-CN.md) · [手工测试](published/http-api/plc-facts-v2/README.zh-CN.md#swagger-手工测试) · [开发 OpenAPI](published/http-api/plc-facts-v2/openapi-acquisition-dev-r6.json)

默认 v2 每份样本最多 512 点。显式选用[整 DB 上报 v3](published/http-api/plc-facts-v3/README.zh-CN.md)时，每份样本含 1–1024 点，含空白的 UTF-8 请求原文最多 1,048,576 字节。

## PLC事实provider v1

[PLC facts v1](published/http-api/plc-facts-v1/README.zh-CN.md)是已退役匿名 batch/latest/history 源码的历史合同，固定严格Decimal JSON、可靠结果、安全发布游标及有限保留。固定源码合同及获批隔离MySQL A+B验证归[BE-009](../plans/ARCH-BE-009-backend-facts-integration/checklist.md)。r1 已终验，目标采用另核。


[业务集成v1](published/http-api/business-integration-v1/README.zh-CN.md)发布八路typed匿名业务入口、闭合schema、样例和摘要向量。[BE-010 r2](../plans/ARCH-BE-010-anonymous-business-integration/checklist.md)已通过获批隔离A+B验证；r2 已终验，目标采用另核。AW需求保留自身proposed状态，不据此声称这些provider不存在。

八路业务集成合同保留为历史。设备／过程四条旧写入及观测 v1 重放已退出，当前设备、过程和独立表计见下方登记合同。 [清退规格](../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

[设备观察写入 v1](published/http-api/equipment-observation-v1/README.zh-CN.md)说明授权指标发现、独立实时与历史写入，并提供合成向量和私有配置格式；源码交付不代表 SMA 产品联调或现场采用。

[登记观测](published/http-api/observation-write-sources-v1/README.zh-CN.md) · [登记能耗](published/http-api/energy-registered-ingest/README.zh-CN.md)。机器接口已退役。[v2 历史合同](published/http-api/equipment-observation-v2/README.zh-CN.md)

## 通用任务流程候选合同

[通用任务流程 v1](published/http-api/generic-task-workflow-v1/README.zh-CN.md)保存 ARCH-TASK-001 r1 实际注册的计划/实绩源码合同和 A/B 合成样例。业务集成 v1 的四条历史实绩操作随本候选退出，当时保留的设备和监控操作后来也已退役。部署、独立验证和 Human Owner 终验分别进行。

[通用任务流程 v2 候选](published/http-api/generic-task-workflow-v2/README.zh-CN.md)提供部分更新、当前字段定义、普通计划查询、可选回填和同事务实绩同步。切换前需适配 v1 调用方。候选保留 v1 工件和历史，并列明退役入口及环境采用条件。

## 质量结果 v1

[质量结果 v1](published/http-api/quality-results-v1/README.zh-CN.md) 收录独立的结构化质量结果、本地字段及可信网络接口合同，附合成请求和源码 OpenAPI 快照。

## 能耗登记写入

[现行组优先写入](published/http-api/energy-registered-ingest/README.zh-CN.md) 定义原路径的组优先写入、原子回执和切换步骤。

历史写入快照为 [表计优先 v1](published/http-api/energy-registered-ingest-v1/README.zh-CN.md) 与 [组优先 /v2](published/http-api/energy-registered-ingest-v2/README.zh-CN.md)。来源管理见 v1 管理章节。

[能耗公有读取 v1](published/http-api/energy-public-reads-v1/README.zh-CN.md) 说明最新样本和历史分页的免 Token GET，提供 OpenAPI、合成回包以及 Python 和 SMA 示例。

## Field Flow Studio 到 Field Flow 候选合同

[流程 JSON v1](demands/ca-field-flow-v1/README.zh-CN.md)记录 Field Flow Studio 的候选结构、语义摘要和向量。Field Flow 接受门槛待验证。

[能耗表计管理 v1](published/http-api/energy-meters-v1/README.zh-CN.md) 说明登录后管理表计目录、新增和部分更新的接口。

[能耗曲线组 v1](published/http-api/energy-curve-groups-v1/README.zh-CN.md) 说明管理员曲线组配置接口和按表计授权的统计读取接口。

[能耗曲线组 v2](published/http-api/energy-curve-groups-v2/README.zh-CN.md) 说明逐条表计绑定和同一采样组曲线的校验规则。

[能源单价 v1](published/http-api/energy-pricing-v1/README.zh-CN.md) 说明单价项目、当前价格及实际小时更新接口。

[能源单价外部接口 v1](published/http-api/energy-pricing-integration-v1/README.zh-CN.md) 供可信内网调用方写入小时单价、读取现价与小时历史。

[维保记录集成 API v1](published/http-api/maintenance-records-v1/README.zh-CN.md) 仅限可信内网。集成免凭据查询和新增，配置仅可查，后台管理另验权限。

## 排班管理

[排班管理集成 API v1](published/http-api/scheduling-v1/README.zh-CN.md) 定义幂等推送、按日查询、班组及跨日时点匹配。

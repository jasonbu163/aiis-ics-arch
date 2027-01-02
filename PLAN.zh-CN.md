# AIIS ICS Architecture 计划

ARCH-PLC-003 r1 仅验收 A/B 导入识别，保留 QA1、QA3 失败与全范围 QA4 阻塞。ARCH-PLC-004 r1 C0 已验收，r2 C1–C3 独立 QA 通过，待终验，真实迁移另审，D 未纳入。 [AW](automation-world/PLAN.zh-CN.md) · [FF-007](automation-world/plans/FF-007-ffs-s7-flow-roundtrip/spec.md) 仍是草案。

English version: [PLAN.md](PLAN.md)

PW 新功能先验证 TS + Python，再独立复现 JS + C#。同环境共库由 Python Alembic 维护结构。常规 TS 5191 和 JS 5190 开发入口默认指向 Python 8000。BE-020 r5 单独验收了本机 JS 5190 连接 C# 18108 的原生只读配置，未改变通用默认值。

## 当前源码基线

- 源码基线版本：`1.0.0`（annotated `v1.0.0` tag 与 `release/1.x.x` 维护分支已复核；不代表已创建托管
  Release 或完成部署）。
- 当前目录见[仓库结构](README.zh-CN.md#仓库结构)。2026-11-05 的[能力快照](ROADMAP.zh-CN.md#22-能力快照2026-11-05)保留历史时点。项目业务模块和输入归消费项目。

## 三界计划

- [PW PLAN](platform-world/PLAN.zh-CN.md)与[任务目录](platform-world/plans/README.zh-CN.md)承载2026-12-02 归位时的 21 项在办工作及其原角色记录。ARCH-PW-001 r2 于 2026-12-02 验收目录、入口和文档，Compose 与合成路径验证是静态证据，目标部署和历史测试限制见[验收记录](platform-world/plans/ARCH-PW-001-layout-entrypoints/checklist.md)。
- [AW PLAN](automation-world/PLAN.zh-CN.md)与各项目的 PLAN 承载现场端的工作。[DAA-010 r8](automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md)验收 Mac 受控上报范围，Windows 原生及完整阶段 C 另有门槛。[DAA-021 r1](automation-world/data-acquisition-agent/plans/DAA-021-macos-profile-device-drift/checklist.md)的验收限 macOS profile 冷态漂移，不延伸到真实环境或自动上报/采集。
- [SMA-001 r3](automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md)验收专用 dev 的 GET→POST。[SMA-012 r1](automation-world/semantic-mapping-agent/plans/SMA-012-runtime-autostart/checklist.md)验收隔离 macOS 原生回环、浏览器夹具和按配置在应用启动时自启，真实现场与部署另验。
- [FFS](plans/ARCH-AW-009-ca-flow-editor-json/checklist.md)已有源码及部分原生验证，剩余原生与整流联验见 AW PLAN。[FF-006 r1](automation-world/plans/FF-006-rust-flow-json/checklist.md)的 Rust JSON 局部独立 QA 已通过，Owner 最终验收与实际 FFS 导出往返待办。
- [AIW PLAN](ai-world/PLAN.zh-CN.md)跟踪规划，当前无 AIW 工程实施或部署。根 PLAN 保留跨界事项、正式历史和根任务，验收以各任务原记录为准。

## 架构工作流

Human Owner于2026-10-30验收DAA-002 r2、DAA-003 r1、DAA-004 r1和[DAA-007 r2](automation-world/data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/spec.md)，确认阶段B仅在本次受控DS联调范围内完成。DS既有接受与S7读取至SQLite证据分别保留；历史证据限制、来源未明事项、既有配置/历史和原联调profile保持。后续Backend事实与业务接口已按各自任务通过隔离验证；DAA上传器、阶段C实际联调、自动启动及真实现场验证仍未由阶段B验收完成。

| 工作流 | 状态 | 记录 | 边界 |
| --- | --- | --- | --- |
| PW 双版本开发与共库原则 | `owner_accepted`（ARCH-DOC-004 r1） | [r1 规格](plans/ARCH-DOC-004-pw-dual-stack-shared-database/spec.md) | 2026-12-22 [文档终验通过](plans/ARCH-DOC-004-pw-dual-stack-shared-database/checklist.md)，涵盖双版本开发、共库、Alembic 职责及 BE-022 后续适用说明。 |
| 项目整体文档同步 | `owner_accepted`（ARCH-DOC-003 r1） | [r1 规格](plans/ARCH-DOC-003-project-documentation-sync/spec.md) | 2026-12-22 [文档终验通过](plans/ARCH-DOC-003-project-documentation-sync/checklist.md)，采集总路线另行处理。 |
| 排班管理操作手册 | `owner_accepted` (ARCH-SCHEDULING-004 r1) | [spec.md](plans/ARCH-SCHEDULING-004-scheduling-guide/spec.md) | 双语手册已验收，排班管理第一阶段完成。 |
| 旧排班退役 | `owner_accepted` (ARCH-SCHEDULING-003 r1) | [spec.md](plans/ARCH-SCHEDULING-003-retire-legacy-scheduling/spec.md) | 正式 dev 旧三表退役已验收。 |
| 排班管理正式整合与旧数据迁移 | `owner_accepted` (ARCH-SCHEDULING-002 r1) | [spec.md](plans/ARCH-SCHEDULING-002-dev-integration/spec.md) | 正式采用与创建复验已验收。 |
| 排班管理 | `owner_accepted` (ARCH-SCHEDULING-001 r2) · r1 `qa_passed` | [spec.md](plans/ARCH-SCHEDULING-001-scheduling-management/spec.md) | 隔离候选已验收，正式整合见 002。 |
| 三界导航、架构总图与 AIW 规划 | `owner_accepted`（ARCH-MULTI-003 r1） | [规格](plans/ARCH-MULTI-003-world-navigation-and-aiw-plan/spec.md) · [最终验收](plans/ARCH-MULTI-003-world-navigation-and-aiw-plan/checklist.md#human-owner-最终验收) | 正式文档通过独立 AC01–AC06 与四个 Mermaid 图块的本机渲染检查，Human Owner 于 2026-12-03 最终验收。 |
| Git 忽略规则下放 | `owner_accepted`（ARCH-GIT-001 r1） | [规格](plans/ARCH-GIT-001-project-gitignore-ownership/spec.md) · [独立验证](plans/ARCH-GIT-001-project-gitignore-ownership/checklist.md) | PW 私有数据保护及 PW、AW 源码可见性独立验证通过，Human Owner 于 2026-12-02 最终验收。 |
| ARCH-BE-013 开发日志与关停 | `draft` (r1) | [spec](plans/ARCH-BE-013-development-logging-shutdown/spec.md) | 草案撤回，转 DIRECT |
| AW 点位双语显示名与共用 JSON | `qa_passed` (ARCH-PLC-001 r8) | [AW r8](automation-world/plans/ARCH-PLC-001-shared-plc-point-json/spec.md) | [QA](automation-world/plans/ARCH-PLC-001-shared-plc-point-json/checklist.md) 文档待终验。DS-004 r2、DS-005 r2、DAA-018 r3、DAA-019 r2 各自保留 `qa_blocked`。独立的 [ARCH-PLC-002 r1](automation-world/plans/ARCH-PLC-002-plc-json-export-feedback/checklist.md) 导出命名及反馈已 `owner_accepted`。 |
| 本地字段管理 | `owner_accepted`（ARCH-TASK-003 r2） | [r2 规格](plans/ARCH-TASK-003-local-field-management/spec.md) | [Human Owner 最终验收](plans/ARCH-TASK-003-local-field-management/checklist.md)于 2026-11-21 通过。 |
| 计划与实绩详情及单项弹窗 | `owner_accepted`（ARCH-TASK-004 r1） | [r1 规格](plans/ARCH-TASK-004-plan-performance-dialogs/spec.md) | [Human Owner 最终验收](plans/ARCH-TASK-004-plan-performance-dialogs/checklist.md) · 2026-11-23 最终验收通过，已实测补建计划及 82.5 m 回填。 |
| 任务质量结果 | `owner_accepted`（ARCH-QUALITY-001 r2） | [r2 规格](plans/ARCH-QUALITY-001-task-quality-results/spec.md) | 独立 QA 与 dev 联动手验完成，2026-11-24 [Human Owner 最终验收](plans/ARCH-QUALITY-001-task-quality-results/checklist.md)通过。 |
| 质量结果人工新增与旧检验退役 | `owner_accepted`（ARCH-QUALITY-002 r1） | [r1 规格](plans/ARCH-QUALITY-002-manual-results-and-legacy-retirement/spec.md) | QA2 与 dev 手验完成，2026-11-24 [Human Owner 最终验收](plans/ARCH-QUALITY-002-manual-results-and-legacy-retirement/checklist.md)通过。数据库清理与上线另行安排。 |
| 维保记录、字段管理与集成接口 | `owner_accepted`（ARCH-MAINT-001 r1） | [r1 规格](plans/ARCH-MAINT-001-maintenance-records/spec.md) | Human Owner 于 2026-12-01 完成本机 dev 最终验收。SMA 或第三方联调、正式上线另行确认。[最终验收](plans/ARCH-MAINT-001-maintenance-records/checklist.md#human-owner-最终验收--2026-12-01--本机-dev) |
| 采集数据与业务闭环验收路线 | `qa_blocked`（ARCH-ACQ-001 r2） | [r2 规格](plans/ARCH-ACQ-001-acquisition-data-coordination/spec.md) | [首轮复核](plans/ARCH-ACQ-001-acquisition-data-coordination/checklist.md) AC01、AC02 通过，AC03 部分成立。待核旧调用方、ACQ-002 终验和采集异常证据。SMA 先补同样本实时与历史，再回归计划与实绩。 |
| 前端项目设计与模板参考规则 | `owner_accepted`（ARCH-FE-007 r1） | [r1 规格](plans/ARCH-FE-007-frontend-design-routing/spec.md) · [独立验证与最终验收](plans/ARCH-FE-007-frontend-design-routing/checklist.md) | AGENTS 已明确 JavaScript 技术栈、项目设计优先和工业 JavaScript 实现参考，Human Owner 于 2026-11-23 最终验收。 |
| 工作区切换上卡与列表分页规范 | `owner_accepted`（ARCH-FE-008 r1） | [r1 规格](plans/ARCH-FE-008-workspace-card-and-pagination-guidance/spec.md) · [独立验证](plans/ARCH-FE-008-workspace-card-and-pagination-guidance/checklist.md) | 项目契约与双语前端设计基线已更新，Human Owner 已于 2026-12-10 最终验收 r1。 |
| 采集事实表、来源登记与默认浏览 | `owner_accepted`（ARCH-ACQ-003 r2） | [r2 spec](plans/ARCH-ACQ-003-acquisition-data-optional-filters/spec.md) | Human Owner 于 2026-11-11 验收 r2 提供方、API 和指定 dev 页面。DAA-010 使用当前开发阶段上报合同。 [验收记录](plans/ARCH-ACQ-003-acquisition-data-optional-filters/checklist.md#human-owner-最终验收) · [开发 OpenAPI](contracts/published/http-api/plc-facts-v2/openapi-acquisition-dev.json) · [原理与使用](docs/acquisition-data-guide.zh-CN.md) |
| 简化 PLC 来源登记 | `owner_accepted`（ARCH-ACQ-004 r4） | [r4 规格](plans/ARCH-ACQ-004-acquisition-source-registry/spec.md) | Human Owner 于 2026-11-13 验收源码及隔离 QA3；[验收记录](plans/ARCH-ACQ-004-acquisition-source-registry/checklist.md#arch-acq-004-r4-human-owner-最终验收)。现有 dev 数据库迁移及人工验证另行处理。 |
| 采集事实稳定续读与投递状态 | `owner_accepted`（ARCH-ACQ-006 r1，rework-1） | [r1 规格](plans/ARCH-ACQ-006-acquisition-consumption-delivery/spec.md) · [Owner 验收](plans/ARCH-ACQ-006-acquisition-consumption-delivery/checklist.md) | 验收 QA2 精确源码候选及隔离 AC01–AC08 证据。本次验收未迁移现有库。SMA-008 r3 手动测试使用现有 dev 采集接口。 |
| 采集事实版本解绑与表名统一 | `owner_accepted`（ARCH-ACQ-007 r2） | [r2 规格](plans/ARCH-ACQ-007-schema-compatibility-and-table-names/spec.md) | 空库安装、有数据的旧库升级及无关迁移后的采集读写均通过[隔离独立验证](plans/ARCH-ACQ-007-schema-compatibility-and-table-names/checklist.md)，已验收，已迁移 dev 库。 |
| 单 DB 超过 512 点的全量采集 | `qa_passed`（ARCH-PLC-004 r2） | [C1–C3 批准规格](plans/ARCH-PLC-004-full-db-acquisition/spec.md) | C1–C3 的 AC03–07 独立验证通过，待 Human Owner 终验。真实迁移与启用另审，D 不动。 |
| LREAL 双精度采集、上报与消费 | `qa_failed`（ARCH-ACQ-008 r1）· `qa_passed`（r2） | [r2 独立验证](plans/ARCH-ACQ-008-lreal-acquisition/checklist.md#arch-acq-008-r2-独立验证) | 隔离采集链路经现役 SMA 桌面预览保留 LREAL 双精度，等待 Human Owner 最终验收。 |
| 配置优先的设备状态与过程监控 | r10 `qa_passed`（有界合成范围）；r11 §13 `qa_passed` | [r11 隔离恢复复验](plans/ARCH-OBS-001-configuration-driven-equipment-monitoring/spec.md#r11-isolated-recovery) | [独立 QA](plans/ARCH-OBS-001-configuration-driven-equipment-monitoring/checklist.md)已验证隔离旧数据恢复、浏览器/API 场景和指定 MySQL 并发条件；一次可恢复死锁／503及测试边界已记录，待 Owner 验收。 |
| 旧设备与过程监控链路清退 | `owner_accepted`（ARCH-OBS-002 r1，2026-12-02） | [r1 规格](plans/ARCH-OBS-002-legacy-observation-retirement/spec.md) · [最终验收](plans/ARCH-OBS-002-legacy-observation-retirement/checklist.md#human-owner-最终验收) | 本机 dev 切换及独立只读复核通过。 |
| 观测表命名与能耗回执分离 | `owner_accepted`（ARCH-OBS-003 r4，2026-12-02） | [规格](plans/ARCH-OBS-003-observation-receipt-separation/spec.md) · [最终验收](plans/ARCH-OBS-003-observation-receipt-separation/checklist.md#human-owner-最终验收) | 本机 dev 切换及正式源码、数据和在线接口独立复核通过。 |
| ARCH-OBS-006 设备状态与过程监控展示调整 | `owner_accepted`（r2，2026-11-23）；`qa_passed`（r1，QA3） | [r2 规格](plans/ARCH-OBS-006-observation-display-and-history-default/spec.md) | r2 按任务号自动定位八小时历史、手工范围优先。[独立验证](plans/ARCH-OBS-006-observation-display-and-history-default/checklist.md#arch-obs-006-r2--独立-verification)在隔离环境通过，[最终验收](plans/ARCH-OBS-006-observation-display-and-history-default/checklist.md#arch-obs-006-r2--human-owner-最终验收)通过。 |
| ARCH-OBS-007 能耗管理 | `owner_accepted`（r1 A） | [r1 规格](plans/ARCH-OBS-007-energy-management/spec.md) | 独立 QA2 通过，Owner 于 2026-11-24 最终验收 r1 A。B 由 ARCH-OBS-010 跟踪。 |
| ARCH-OBS-009 能耗统计与样本页面跟进 | `owner_accepted`（r1） | [r1 规格](plans/ARCH-OBS-009-energy-ui-followup/spec.md) | F-001 复验通过，Owner 于 2026-11-24 最终验收。 |
| ARCH-OBS-010 能耗登记与多表写入 | `owner_accepted`（r1） | [r1 规格](plans/ARCH-OBS-010-energy-registered-batch-ingest/spec.md) | r1 已通过[独立验证](plans/ARCH-OBS-010-energy-registered-batch-ingest/checklist.md)，Human Owner 于 2026-11-24 最终验收。 |
| ARCH-ENERGY-001 可配置能源单价 | `owner_accepted`（r2，2026-12-02） | [r2 规格](plans/ARCH-ENERGY-001-configurable-hourly-pricing/spec.md) | 正式源码已整合，本机 dev 已迁移到 `7cb6e40f3d19` 并通过[独立复核](plans/ARCH-ENERGY-001-configurable-hourly-pricing/checklist.md#2026-11-25-本机-dev-采用独立复核)。Human Owner 于 2026-12-02 完成最终验收。[验收记录](plans/ARCH-ENERGY-001-configurable-hourly-pricing/checklist.md) |
| ARCH-ENERGY-002 能耗曲线设置 | `owner_accepted`（r1） | [r1 规格](plans/ARCH-ENERGY-002-energy-curve-settings/spec.md) | 曲线配置和统计选组已整合至正式工作树，本机 dev 已迁移并通过独立复核。Human Owner 于 2026-11-25 [最终验收 r1](plans/ARCH-ENERGY-002-energy-curve-settings/checklist.md#human-owner-最终验收)。 |
| ARCH-ENERGY-003 能耗公有读取 API | `owner_accepted`（r1，2026-12-02） | [r1 规格](plans/ARCH-ENERGY-003-public-energy-reads/spec.md) | 提供免 Token 的分组最新值和历史分页查询，r1 已通过[独立验证](plans/ARCH-ENERGY-003-public-energy-reads/checklist.md)。Human Owner 于 2026-12-02 完成最终验收。[验收记录](plans/ARCH-ENERGY-003-public-energy-reads/checklist.md) |
| ARCH-ENERGY-004 能耗 Swagger 分组 | `owner_accepted`（r1） | [r1 规格](plans/ARCH-ENERGY-004-swagger-energy-group/spec.md) | Swagger 将现有能耗接口统一归入 Energy，r1 已通过[独立验证](plans/ARCH-ENERGY-004-swagger-energy-group/checklist.md)，Human Owner 于 2026-11-25 最终验收。 |
| ARCH-ENERGY-005 能耗表计管理 | `owner_accepted`（r2） | [r2 规格](plans/ARCH-ENERGY-005-meter-management/spec.md#arch-energy-005-r2--上卡切换与三栏卡片) | 表计管理进入上卡切换，下卡使用标准三栏布局。正式源码通过独立验证，Human Owner 于 2026-11-25 [最终验收 r2](plans/ARCH-ENERGY-005-meter-management/checklist.md#arch-energy-005-r2--human-owner-最终验收)。 |
| ARCH-ENERGY-006 能耗旧三价退役与动态单价重建 | `owner_accepted`（r1，2026-12-02） | [r1 规格](plans/ARCH-ENERGY-006-legacy-three-price-retirement/spec.md) | 候选通过[独立验证](plans/ARCH-ENERGY-006-legacy-three-price-retirement/checklist.md)。补丁已整合至正式工作树，本机 dev 已迁至 `6d2e8c4a1b70`，[5190 只读回归](plans/ARCH-ENERGY-006-legacy-three-price-retirement/evidence/r1-dev-adoption.json)通过。Human Owner 于 2026-12-02 完成最终验收。[验收记录](plans/ARCH-ENERGY-006-legacy-three-price-retirement/checklist.md) |
| ARCH-ENERGY-007 能耗单价项目计价单位可空及编辑 | `owner_accepted`（r1） | [r1 规格](plans/ARCH-ENERGY-007-pricing-item-nullable-unit/spec.md) | Human Owner 于 2026-11-26 隔离手测后[最终验收](plans/ARCH-ENERGY-007-pricing-item-nullable-unit/checklist.md)。2026-11-27 已合入正式源码，本机 dev 已迁至 `32ab7e787d26`，[5190 只读回归](plans/ARCH-ENERGY-007-pricing-item-nullable-unit/evidence/r1-dev-adoption.json)通过。 |
| ARCH-ENERGY-008 能耗采样任务号与按任务汇总用量 | `owner_accepted`（r1，2026-12-02） | [r1 规格](plans/ARCH-ENERGY-008-sampling-task-usage/spec.md) | [独立验证](plans/ARCH-ENERGY-008-sampling-task-usage/checklist.md)通过，覆盖可选 `taskNo`、按表计查询用量和 Alembic `b5a134be681f`。已整合复验补丁，本机 dev 采用时迁至 `b5a134be681f`，[只读回归](plans/ARCH-ENERGY-008-sampling-task-usage/evidence/r1-dev-adoption.json)通过。Human Owner 于 2026-12-02 完成最终验收。[验收记录](plans/ARCH-ENERGY-008-sampling-task-usage/checklist.md) |
| ARCH-ENERGY-009 能耗采样组配置与组优先写入 | `owner_accepted`（r1，2026-12-02） | [r1 规格](plans/ARCH-ENERGY-009-sampling-group-catalog-and-ingest/spec.md) | [Development 返工交接](plans/ARCH-ENERGY-009-sampling-group-catalog-and-ingest/tasks.md)。[独立验证](plans/ARCH-ENERGY-009-sampling-group-catalog-and-ingest/checklist.md)通过返工二的隔离候选，[复验补丁](plans/ARCH-ENERGY-009-sampling-group-catalog-and-ingest/evidence/r1-candidate/ARCH-ENERGY-009-r1-rework2.patch)已保留。[本机 dev 采用](plans/ARCH-ENERGY-009-sampling-group-catalog-and-ingest/evidence/r1-dev-adoption.json)已迁至 `2acfa1b798e4`，源码合入和 5190 只读回归完成。Human Owner 于 2026-12-02 完成最终验收。[验收记录](plans/ARCH-ENERGY-009-sampling-group-catalog-and-ingest/checklist.md) |
| ARCH-ENERGY-010 能耗组优先登记写入沿用原路径 | `owner_accepted`（r2，2026-12-02） | [r2 规格](plans/ARCH-ENERGY-010-registered-ingest-route-cutover/spec.md) | 已合入本机 dev。原路径手测取回既有回执及样本 ID。[最终验收](plans/ARCH-ENERGY-010-registered-ingest-route-cutover/checklist.md#human-owner-最终验收) |
| 项目现状与设计决策文档同步 | `qa_passed`（ARCH-DOC-001 r1，QA2） | [r1 spec](plans/ARCH-DOC-001-project-state-and-decision-sync/spec.md) | 四份设计正文6处返工后，fresh-context QA2通过全部14项文档验收并关闭两组QA1问题；QA1失败及证据保留。Owner文档终验pending。 |
| 匿名PLC事实服务 | `owner_accepted`（r1，2026-11-05）；保留A历史 | [spec](plans/ARCH-BE-009-backend-facts-integration/spec.md) | 两轮独立MySQL8.4.6验证通过：Development 9项正式MySQL及42项扩展；fresh QA独立通过9项正式、47项具名扩展、181项聚焦和44项旧测试（9项未选）。专用资源和27份临时口令/操作配置已清理并独立核验。Human Owner于2026-11-05验收获批源码及隔离A+B交付；真实采用、DAA/SMA联调及生产长期SLA仍单独处理；现有库/真实历史未操作。 |
| 后端业务匿名集成入口 | `owner_accepted`（r2，2026-11-05）；保留A历史 | [r2 spec](plans/ARCH-BE-010-anonymous-business-integration/spec.md) | 两轮独立MySQL8.4.6验证通过：两轮真实MySQL/ASGI/时间/并发/断线、各161项受影响源码回归及事实清理后永久业务回执。专用资源和27份临时口令/操作配置已清理并独立核验。Human Owner于2026-11-05验收获批源码及隔离A+B交付；真实采用、DAA/SMA联调及生产长期SLA仍单独处理；现有库/真实历史未操作。 |
| SMA 本地配置与工作台 | `owner_accepted`（SMA-004 r1） | [r1 规格](automation-world/semantic-mapping-agent/plans/SMA-004-local-configuration/spec.md) | [Owner 于 2026-11-14 验收](automation-world/semantic-mapping-agent/plans/SMA-004-local-configuration/checklist.md#owner-acceptance-r1)独立 QA2 通过的本地 SQLite 配置、备份恢复和纯预览。后续 GET→POST 实施见 [SMA-001 r3 验收](automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3)。 |
| 阶段C匿名事实合同与设计同步 | `qa_passed`（ARCH-AW-008 r1，QA2） | [r1 spec](plans/ARCH-AW-008-stage-c-facts-contract/spec.md) | 文档QA2关闭F-QA1-001并通过AC01–AC20，原QA1失败保留，待Owner文档终验。proposed共同需求与四份设计已交付；后续Backend软件证据见BE009/010，AW-008 本身仅覆盖文档。后续 DAA-010 r8 已验收预建配置目录条件下的 macOS 受控 v2 上报。Windows 原生、完整阶段 C 和现场采用仍需另验。 |
| 三界总图与状态快照（历史） | `qa_passed` | [ARCH-MULTI-002 r1 spec](plans/ARCH-MULTI-002-three-worlds-diagram-sync/spec.md) | 独立 AC01–AC10 文档 QA 结论已写入 checklist；结论保存后的 Agent 最终回报遇到模型容量错误。Mermaid 未渲染，待 Human Owner 最终验收；仅文档改动。 |
| Field Flow 独立现场运行程序 | `qa_passed`（FF-001 r4） | [FF 计划](automation-world/PLAN.zh-CN.md)；[FF-001 r4 spec](automation-world/plans/FF-001-dual-runtime-demo01/spec.md) | Fresh QA2已通过双版本本地 AC01–AC15，关闭全部三项 Rust QA1 缺陷。Rust 正式/隔离全18项通过；未变的 Python48 原 QA1 全量证据已核准，并完成新环境构建/单元/gate/CLI 复验。失败历史保留，Human Owner 最终验收、现场及长期运行验证待定。 |
| Field Flow PLC JSON目录与多PLC调用 | `owner_accepted`（FF-004 r2 A） | [r2 spec](automation-world/plans/FF-004-plc-json-catalog-and-multi-plc/spec.md) · [最终验收](automation-world/plans/FF-004-plc-json-catalog-and-multi-plc/checklist.md) | QA3 在 macOS arm64 回环环境通过 AC01–AC14，Human Owner 于 2026-11-10 接受 Rust 每 PLC JSON、YAML v2 和多 PLC S7 INT16。Modbus 仅支持结构校验，旧驱动与现场验证边界见任务记录。 |
| Field Flow Rust 流程 JSON 接入 | `qa_passed` (FF-006 r1) | [r1 spec](automation-world/plans/FF-006-rust-flow-json/spec.md) | 独立 QA2 通过 AC01–AC08，关闭边定位问题。待 Human Owner 最终验收及 FFS 实际导出往返验证。 |
| Field Flow基础与进阶案例库 | `owner_accepted`（FF-005 r1 A） | [r1 spec](automation-world/plans/FF-005-basic-and-advanced-examples/spec.md) | Human Owner于2026-11-04接受有限本地案例库；QA2通过，QA1失败和旧hold_ack完整扣ACK强制回收限制保留。案例接受不等于现场、跨平台或长期运行接受。 |
| Field Flow C# 运行时 | `dev_blocked` (FF-003 r2) | [FF-003 r2 spec](automation-world/plans/FF-003-csharp-runtime-demo01/spec.md) | C# 源码和 macOS arm64 开发自检已完成。正式树与独立副本各通过 21 项测试，5 组回环进程场景通过。Win10 x64 原生验证待实验宿主。 [开发记录](automation-world/plans/FF-003-csharp-runtime-demo01/tasks.md). |
| Field Flow 手册与 Rust 构建说明 | `qa_passed`（FF-002 r1） | [FF-002 r1 spec](automation-world/plans/FF-002-user-guide-and-runtime-positioning/spec.md) | 新的独立 Verification 已通过修正手册及有限本地教程验收，QA1 失败保留；Human Owner 最终验收待定。Windows 适配、Linux 验证、现场托管与长稳仍分别推进。 |
| ARCH-AW-009 Field Flow Studio 节点编辑与流程 JSON | `qa_blocked` | [r2 spec](plans/ARCH-AW-009-ca-flow-editor-json/spec.md) | 已验证 CU 公共壳及部分原生交互。剩余原生复验受阻，FFS 与 FF 的整流联验待进行。 |
| DAA/SMA/CA 三应用发展路线 | `owner_accepted` | [ARCH-AW-007 r2 spec](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md) | Human Owner 于 2026-10-21 最终验收精确 r2 文档，原 fresh-context AC01–AC14 QA 保留。DAA 专用采集、TSS 派生 SMA 表格/工作台、CA 通用编排/内部连接器及未来全类型健康明确，首版无登录。完整 r1 历史/QA 保留，证据已归档，两处自有临时目录共 49 文件已清理；未改代码、未追加测试，软件另立范围。 |
| DAA/SMA/CA 与 CA 通用流程设计 | `owner_approved` | [ARCH-AW-006 r2 spec](plans/ARCH-AW-006-unified-flow-agent-design/spec.md) | Human Owner 已批准 r2 设计：DAA 大量采集、TSS 派生 SMA 映射表/工作台、CA 节点/版本/上下文及扩展；首版无登录认证。产线/实验室案例及完整 r1 保留，文档实施统一归 007 r2，软件实施另立范围。 |
| DS产品实施与G0退役 | `owner_accepted`（ARCH-AW-005 r5） | [r5 spec](plans/ARCH-AW-005-ds-g0-prototype-validation/spec.md) | 2026-10-27接受r5及当时DS版本；原QA4精确候选、34核心测试、16客户端/第17条拒绝及失败历史保持，G0已退役。10月29日草稿/版本管理DIRECT增量待人工确认；10月30日受控DAA联调接受归DAA-007，不扩及现场或后续能力。 |
| DS 产品易用性迭代 | `owner_accepted`（DS-001 r1） | [DS PLAN](automation-world/device-simulator/PLAN.zh-CN.md)；[Owner决定](automation-world/device-simulator/plans/DS-001-policy-table-and-usability/spec.md#owner-acceptance-ds001) | Human Owner于2026-10-27接受当前DS；必要开发自检、纯文字手册及另批DIRECT整改已交付，独立QA仅DS-001例外未执行。本轮仅验收收尾；SQLite联调另批，阶段C排除。 |
| DS 多实例 S7 详细设计 | `owner_accepted` | [ARCH-AW-004 r2 spec](plans/ARCH-AW-004-ds-detailed-design/spec.md) | Human Owner 于 2026-10-18 验收精确 r2 详细设计，独立 AC1–AC29 文档 QA 与 r1 历史保留，文档收尾已记录。G0、软件实施、原生/S7 联调及容量实证须另行立项批准。 |
| DAA/SMA 详细设计与配合合同 | `owner_accepted` | [ARCH-AW-003 spec](plans/ARCH-AW-003-daa-detailed-design/spec.md) | Human Owner 于 2026-10-17 验收 r3，独立 AC21–AC35/R26 文档 QA 保留；r1/r2 历史保留，SMA/AW Runtime 原字节未改；仅设计验收，实施另需获批 spec |
| DAA 阶段 A：CU 布局与既有页面 | `owner_accepted` | [DAA-001 r1 spec](automation-world/data-acquisition-agent/plans/DAA-001-cu-layout-migration/spec.md) | Human Owner 于 2026-10-17 验收 r1；新的 fresh Verification 通过，F-001/F-002 关闭，原失败历史保留。仅阶段 A 布局与既有功能兼容，B/C 实施另批。 |
| DAA 阶段 B：本地采集闭环 | `owner_accepted` | [DAA-002 r2 spec](automation-world/data-acquisition-agent/plans/DAA-002-local-acquisition-loop/spec.md) | Human Owner于2026-10-30验收r2，QA4通过AC01–AC20、F-001–F-004解除。本地采集、双SQLite、容量恢复及受控原生基线已接受。失败历史和历史raw当前可用性限制保留；后续入口退役/DS联调归DAA-003/007。 |
| DAA SQLite 唯一入口与 YAML 迁入 | `owner_accepted` | [DAA-003 r1 spec](automation-world/data-acquisition-agent/plans/DAA-003-sqlite-only-startup/spec.md) | Human Owner于2026-10-30验收r1，QA2解除F-001/F-002。接受SQLite唯一入口及历史一次性停用草稿迁入；DAA-007已退出普通迁入链。配置/历史和私有回执保护保持，失败及历史raw当前可用性限制保留。 |
| DAA 迁入提示收敛与最小源码导入验证 | `owner_accepted` | [DAA-004 r1 spec](automation-world/data-acquisition-agent/plans/DAA-004-migration-notice-and-source-import-validation/spec.md) | Human Owner于2026-10-30验收r1，AC01–AC08核验通过双语说明、界面收敛及受控三点DB/UDT导入。操作差异、观察及历史raw当前可用性限制保留，配置/历史和私有回执保持。 |
| DAA 多DB导入与嵌套辅助偏移 | `owner_accepted` | [DAA-005 r1 spec](automation-world/data-acquisition-agent/plans/DAA-005-multi-db-source-import-and-nested-offsets/spec.md) | Human Owner已于2026-10-19最终验收精确DAA-005 r1，独立QA2已通过AC01–AC13。本次仅验收收尾，原失败和原生证据保留，未追加测试或实现改动。 checklist. |
| DAA–DS阶段B联调与上海时间合同 | `owner_accepted` | [DAA-007 r2 spec](automation-world/data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/spec.md) | Human Owner于2026-10-30验收r2，并确认阶段B在本次受控DS联调范围内完成；AC01–AC22核验及8590份样本/4295轮完整重开比较通过。历史checkpoint缺失和15:27来源未明事项继续跟踪。配置/历史及原联调profile保留；阶段C、自动启动策略和现场验证另项。 |
| DAA 点位技术命名与导入能力复用准备 | `owner_accepted` | [DAA-006 r3 spec](automation-world/data-acquisition-agent/plans/DAA-006-point-naming-and-import-reuse/spec.md) | Human Owner于2026-10-20最终验收r3及另行DIRECT界面调整；独立AC01–AC20核验、原blocked历史及原生限度保留。验收源码已固定，临时资源已归档/清理；后续受控阶段B验收见DAA-007，阶段C另项。 |
| 三界架构发展蓝本 | `qa_passed` | [ARCH-MULTI-001 spec](plans/ARCH-MULTI-001-versioned-stack-roadmap/spec.md) | r2 [双语 ROADMAP](ROADMAP.zh-CN.md) 已交付；独立文档 QA 通过 AC1–AC10，待 Human Owner 最终审阅；未改代码 |
| AW Agent 工程前置初始化 | `owner_accepted` | [ARCH-AW-001 spec](plans/ARCH-AW-001-agent-foundation/spec.md) | CA 已迁入并冻结，DAA/SMA 初始化并可独立启动；定向复核通过，Human Owner 于 2026-10-14 接受 r1；本轮未追加测试；UI/SQLite 后续另立任务 |
| AW 白皮书与运行原理设计 | `owner_accepted` | [ARCH-AW-002 spec](plans/ARCH-AW-002-agent-runtime-design/spec.md) | r3 DS 增补独立 QA 通过 AC12–AC17，Human Owner 于 2026-10-18 验收 r3 文档；未开始代码实现；r2 文档 QA 保留为历史；未授权功能实施 |
| 公开 Core 提取 | `owner_accepted` | [ARCH-001 spec](plans/ARCH-001-public-architecture-baseline-extraction/spec.md) | fresh-context Verification 通过 public-safe Core、smoke/dev/release-check 与清理审计后，Human Owner 已接受 r3 |
| Core migration baseline | `owner_accepted` | [ARCH-MIG-001 spec](plans/ARCH-MIG-001-core-migration-baseline/spec.md) | Human Owner 已接受单一 `d4e6f8a0b2c4` Core root 与十四表 source/static/no-DB 基线 |
| 空 volume Docker runtime 证明 | `owner_accepted` | [ARCH-DOCKER-001 spec](plans/ARCH-DOCKER-001-empty-volume-runtime-proof/spec.md) | fresh-context Verification 通过隔离 MySQL 8.4.6 构建/迁移/健康/代理/清理证明后，Human Owner 已接受 r1 |
| 本地开发环境采用 | `owner_accepted` | [ARCH-DEV-001 spec](plans/ARCH-DEV-001-local-development-environment-adoption/spec.md) | 固定名 dev runtime、后端健康/前端检查、bootstrap default-off 证明和失效 smoke 文档清理完成后，Human Owner 已接受 r4 |
| SMA、DAA、FFS 云端试包 | `owner_accepted`（ARCH-REL-008 r1 B1） | [r1 规格](plans/ARCH-REL-008-aw-hosted-trial/spec.md) | 本地提交 43ccce18 及离线验证已终验，B1 测试副本已清理。B2 托管试包另批。 |
| SMA、DAA、FFS 独立打包 | `owner_accepted`（ARCH-REL-007 r1 A） | [r1 规格](plans/ARCH-REL-007-aw-independent-packaging/spec.md) | 本地候选及 QA2 离线复验已终验，临时资源已清退。托管试包另批。 |
| PW 与 AW 统一打包及 Release 草稿 | `owner_accepted` (ARCH-REL-006 r1 A, r2 B1) · `qa_passed` (r3 B2) | [r3 B2 spec](plans/ARCH-REL-006-unified-packaging-and-release-draft/spec.md) | B2 的四笔本地提交已通过独立复核。候选 c64ada5b 等待 Owner 确认后推送 main。尚未推送、托管试包或发布。 |
| 公开仓库隐私整改 | `owner_accepted` (ARCH-REL-005 r1 A, r2 B, r3 C) | [r3 spec](plans/ARCH-REL-005-public-repository-privacy/spec.md) | C 的八包首次推送范围与阻塞清单已终验。仅授权只读核对远端，未放行推送、试包或发布。 |
| 全仓发布准备第一阶段 | `owner_accepted` (ARCH-REL-004 r2) | [r2 spec](plans/ARCH-REL-004-repository-release-readiness/spec.md) | 2026-12-24 终验双语文档和本地审查，临时资源已清退。历史隐私与候选依赖仍待处理，暂缓整树推送。 |
| SMA 三平台手动触发自动打包试点 | `owner_accepted`（ARCH-REL-003 r1） | [r1 spec](plans/ARCH-REL-003-sma-manual-build-pilot/spec.md) | Human Owner 于 2026-12-23 终验 A 段本地工作流与合成验证。B 托管试包、C 离线实机验证均未批准、未执行。 |
| 多平台自动构建与版本交付体系 | `owner_accepted`（ARCH-REL-002 r1） | [r1 spec](plans/ARCH-REL-002-multiplatform-build-and-delivery/spec.md) | Human Owner 于 2026-12-23 终验双语设计与 AC01–AC05 静态验证。SMA 试点另见 ARCH-REL-003。 |
| 1.0.0 源码定版 | `owner_accepted` | [ARCH-REL-001 spec](plans/ARCH-REL-001-source-release-1.0.0/spec.md) | fresh-context Verification 已通过 r3，Human Owner 已接受；§5.4 main-only governance receipt 已准备但仍待 Human Owner 手工 push |
| 项目前端角色权限与模块首批接入 | `owner_accepted` | [ARCH-FE-002 spec](plans/ARCH-FE-002-project-role-access-and-module-pilot/spec.md) | r4 品牌、配置、启动、构建与公开浏览器检查已独立通过；保留 r2/r3 历史，Human Owner 已于 2026-10-09 接受 r4，其他模块预留 003 |
| 剩余前端模块 manifest 适配 | `owner_accepted` | [ARCH-FE-003 spec](plans/ARCH-FE-003-remaining-module-manifest-adaptation/spec.md) | r2 价格页直调 auxiliary API；模块检查、36 项测试及隔离构建独立验证通过，Human Owner 于 2026-10-12 接受 r2，并确认 env 页面权限显示测试正常；保留 r1 历史 |
| 前端系统名称与小标题配置 | `owner_accepted` | [ARCH-FE-004 spec](plans/ARCH-FE-004-system-name-env-configuration/spec.md) | r3 独立静态复核通过后，Human Owner 于 2026-10-10 反馈测试无误并接受；保留 r1/r2 历史与原始证据 |
| 能源价格后端 API | `owner_accepted` | [ARCH-BE-002 spec](plans/ARCH-BE-002-energy-price-api/spec.md) | r3 已批准在本仓库实施可复用 auxiliary；三个 API、独立权限与显式迁移；独立 QA 通过，Human Owner 已于 2026-10-13 验收 r3，真实数据库操作另行授权 |
| 小时价格与按日历史 | `owner_accepted` | [ARCH-BE-004 spec](plans/ARCH-BE-004-energy-price-hourly-history/spec.md) | r2 独立 QA 通过：211 后端、38 前端及浏览器验证；F-001 已关闭，Human Owner 于 2026-10-13 完成人工试用并接受；真实数据迁移另行授权 |
| 后端业务模块回迁修复 | `owner_accepted` | [ARCH-BE-005 spec](plans/ARCH-BE-005-backend-business-module-reintegration/spec.md) | 独立 A 及两轮隔离 MySQL 各五场景通过，专用资源已清理；Human Owner 于 2026-10-16 最终验收 r3 |
| CA打包配置方向 | `draft`（CA-CONFIG-001 r1） | [spec](plans/CA-CONFIG-001-packaged-configuration-management/spec.md) | 旧CA配置界面方向草案；须按当前本地配置权威及独立应用责任刷新后再精确批准。冻结兼容源码不因此启动新CA/DAA配置开发，当前未实施。 |

## 延后边界

ARCH-MIG-001 r1、ARCH-DOCKER-001 r1 与 ARCH-DEV-001 r4 均已获 Human Owner 接受。MIT license 及其中
声明的 ownership 已保留，但生产 Docker 拓扑、真实 PLC 或 FFS 现场操作和项目模块迁移继续作为独立 Human Owner
gate。ARCH-REL-001 r3 已在 fresh-context Verification 记录 `qa_passed` 且 Human Owner final acceptance
后达到 `owner_accepted`；r1/r2 Development 记录及 r2 main preparation commit 作为 superseded 历史
保留。六路径 §5.4 main-only governance receipt 已准备，但仍待 Human Owner 手工 staging、commit、
push；该状态不代表 GitHub Release、部署或 production readiness。

本文件只做简短索引；详细范围、命令和证据归属各自任务三文件。

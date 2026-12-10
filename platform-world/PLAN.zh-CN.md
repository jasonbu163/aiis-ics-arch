# PW 计划

[English](PLAN.md)

角色记录见 [PW 任务目录](plans/README.zh-CN.md)。

| 工作流 | 状态 | 记录 | 边界 |
| --- | --- | --- | --- |
| ARCH-PW-001 PW 目录与运行入口 | r2 `owner_accepted` | [spec.md](plans/ARCH-PW-001-layout-entrypoints/spec.md) · [tasks.md](plans/ARCH-PW-001-layout-entrypoints/tasks.md) | [独立 QA2](plans/ARCH-PW-001-layout-entrypoints/checklist.md#qa2--arch-pw-001-r2--2026-12-02) 通过。Human Owner 于 2026-12-02 最终验收 |
| ARCH-PW-002 PW 部署组合与 Compose 入口 | r2 `owner_accepted` | [spec.md](plans/ARCH-PW-002-deployment-guide-container-names/spec.md) · [tasks.md](plans/ARCH-PW-002-deployment-guide-container-names/tasks.md) | [Human Owner 于 2026-12-03 验收 r2](plans/ARCH-PW-002-deployment-guide-container-names/checklist.md#r2-human-owner-最终验收)。本机 database-only 保卷停启成功，源码应用可读取已有计划。 |
| ARCH-BE-014 PW 读取时间范围含终点 | r1 `owner_accepted` | [已批准规格](plans/ARCH-BE-014-pw-inclusive-time-ranges/spec.md) · [开发交接](plans/ARCH-BE-014-pw-inclusive-time-ranges/tasks.md) · [最终验收](plans/ARCH-BE-014-pw-inclusive-time-ranges/checklist.md#human-owner-最终验收记录) | Human Owner 于 2026-12-09 验收正式后端源码和隔离 AC01–AC08 证据。PW 前端接入由原 UI 聊天同步。 |
| 计划与实绩通用任务 | `owner_accepted`（ARCH-TASK-001 r3，QA6）；`qa_passed`（r1，QA4） | [r3 spec](../plans/ARCH-TASK-001-generic-plan-performance/spec.md) | QA6 已通过共享字段导航及删除保护返工。Human Owner 于 2026-12-10 验收 r3，保留 r1 QA4 的历史记录。 |
| 共享字段管理 | `owner_accepted`（ARCH-TASK-002 r1，QA2） | [r1 规格](../plans/ARCH-TASK-002-shared-field-management/spec.md) | QA2 通过返工。Human Owner 于 2026-12-10 验收正式源码及隔离浏览器和 MySQL 验证范围。 |
| 计划与实绩数值精度 | `owner_accepted`（ARCH-TASK-005 r3） | [r3 规格](../plans/ARCH-TASK-005-plan-performance-number-rounding/spec.md) | Human Owner 于 2026-12-10 验收正式源码及隔离验证范围，覆盖最多 12 位小数输入、5 位保存和页面行为。 |
| 简化后端采集事实 | `qa_blocked`（ARCH-BE-012 r4） | [r4 spec](../plans/ARCH-BE-012-simplified-plc-facts/spec.md) | 独立源码验证和 Owner 指定的 dev 功能验证通过。原隔离矩阵及最终验收待定。 |
| Web 采集数据模块 | `owner_accepted`（ARCH-FE-005 r2） | [r2 spec](../plans/ARCH-FE-005-acquisition-data-module/spec.md) · [QA 记录](../plans/ARCH-FE-005-acquisition-data-module/checklist.md) | QA5 通过 PLC 选中后的筛选对齐、标题帮助及 dev 实读复验，Human Owner 已于 2026-12-10 最终验收 r2。 |
| 前端页面与弹窗设计指导 | `owner_accepted`（ARCH-FE-006 r1） | [r1 规格](../plans/ARCH-FE-006-frontend-design-guidance/spec.md) · [独立验证](../plans/ARCH-FE-006-frontend-design-guidance/checklist.md) | 页面布局、工作区切换、卡头、Tooltip 和弹窗的双语文档已通过复核，Human Owner 已于 2026-12-10 最终验收 r1。 |
| 维保字段管理 Ant Design Vue 单页试点 | `owner_accepted`（ARCH-FE-009 r1） | [r1 规格](plans/ARCH-FE-009-maintenance-fields-ant-design-vue-pilot/spec.md) | 列宽工具条与分页样式已同步，AC01–AC07 独立复验通过，Human Owner 已于 2026-12-07 最终验收 r1。 |
| PW 青蓝主题、登录与顶栏过渡 | `owner_accepted`（ARCH-FE-010 r1） | [r1 规格](plans/ARCH-FE-010-pw-blue-teal-theme-auth-shell/spec.md) | 青蓝明暗主题、无装饰登录、顶栏图标和登录后胶囊展开，AC01–AC07 独立验证通过，Human Owner 已于 2026-12-07 最终验收 r1。 |
| PW JavaScript 分阶段迁移到 Ant Design Vue | `owner_accepted`（ARCH-FE-011 r2） | [r2 规格](plans/ARCH-FE-011-pw-ant-design-vue-phased-migration/spec.md) | Human Owner 已于 2026-12-07 最终验收 r2。 |
| PW JavaScript 全量迁移到 Ant Design Vue | `owner_accepted`（ARCH-FE-012 r4） | [r4 规格](plans/ARCH-FE-012-pw-ant-design-vue-complete-migration/spec.md) | 55408 验收版本已一次合入正式 PW JavaScript dev。四个日期范围页通过正式 Vite 入口和生产构建复验。 [合入与复验记录](plans/ARCH-FE-012-pw-ant-design-vue-complete-migration/tasks.md#2026-12-09--55408-正式合入与复验) |
| PW 日期控件与侧栏正式整合 | `owner_accepted`（ARCH-FE-013 r1） | [r1 规格](plans/ARCH-FE-013-pw-date-ui-formal-integration/spec.md) | 25 个获批路径已整合至本地 main。AC01–AC06 在正式 5190 独立验证通过，Human Owner 于 2026-12-10 最终验收。 [独立验证与最终验收](plans/ARCH-FE-013-pw-date-ui-formal-integration/checklist.md) [开发交接](plans/ARCH-FE-013-pw-date-ui-formal-integration/tasks.md) |
| ARCH-FE-014 清退 PW JavaScript 双语 DESIGN | `owner_accepted`（r2） | [r2 规格与批准](plans/ARCH-FE-014-pw-frontend-guidance-routing/spec.md) | 本地双语 DESIGN 已清退。根契约保留一条前端按需入口，PW 特有约定收录于前端双语 README。AC01–AC05 通过独立验证，Human Owner 于 2026-12-10 最终验收。 |
| 旧 Projection 与采集旧表清退 | `qa_passed`（ARCH-ACQ-002 r2） | [r2 spec](../plans/ARCH-ACQ-002-legacy-projection-retirement/spec.md) · [QA 记录](../plans/ARCH-ACQ-002-legacy-projection-retirement/checklist.md) | 独立 QA 通过。Alembic 已清退指定 3307 dev 库的九张空表，v2 数据对账一致。两个测试容器已回收，待 Human Owner 最终验收。 |
| PLC 来源删除与独立历史查询 | `owner_accepted`（ARCH-ACQ-005 r1） | [r1 规格](../plans/ARCH-ACQ-005-acquisition-source-deletion/spec.md) | Human Owner 于 2026-12-10 验收正式源码及 dev 合成数据 API 和页面验证范围。 |
| ARCH-OBS-004 设备状态与过程监控配置管理调整 | `owner_accepted`（r1） | [r1 规格](../plans/ARCH-OBS-004-configuration-management-layout/spec.md) | 双卡片布局、槽位与授权表计指标默认全量及可选筛选，正式源码已合入并经独立核对，Human Owner 已于 2026-12-10 最终验收 r1。联机验证限制见[独立验证](../plans/ARCH-OBS-004-configuration-management-layout/checklist.md)。 |
| ARCH-OBS-005 设备状态与过程监控写入登记 | `owner_accepted`（r1，正式 dev） | [r1 规格](../plans/ARCH-OBS-005-write-source-registration/spec.md) | Human Owner 于 2026-12-10 验收正式源码与 dev 切换范围。在线只读和隔离写入均已通过独立验证。 |
| ARCH-OBS-008 过程／实时观测运行兼容 | `owner_accepted`（r1） | [r1 规格](../plans/ARCH-OBS-008-runtime-compatibility/spec.md) | Human Owner 于 2026-12-10 验收现有 dev 验证及 QA2 运行兼容返工。 |
| ARCH-ENERGY-011 能耗单价外部接口 | `qa_passed`（r1，PW Python 适配） | [已批准 r1 规格](../plans/ARCH-ENERGY-011-external-energy-pricing/spec.md) | 隔离 HTTP、MySQL 和浏览器复验通过。正式源码已于 2026-12-10 合入，16 个文件与复验清单一致。待 Human Owner 重启后端并手测。[源码整合记录](../plans/ARCH-ENERGY-011-external-energy-pricing/tasks.md) · [独立复验](../plans/ARCH-ENERGY-011-external-energy-pricing/checklist.md) |
| C# 原生开发配置 | `draft`（ARCH-BE-011 r2） | [r2 spec](../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) | appsettings/User Secrets与Development启动profile替代未批准的r1 .env方案。获授权只读核对确认Plan结构/权限匹配，但SYSTEM时区名称不通过现C#创建校验；待精确r2实施批准，现库采用另行处理。 |
| C# 后端首期 Plan 切片 | `qa_passed`（ARCH-BE-008 r1，QA2） | [ARCH-BE-008 r1 spec](../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md) | 新 fresh QA2 独立 A11、可丢弃 MySQL B 及 291 正式 HTTP 检查通过，F-QA1-001 已关闭，QA1 失败历史保留。根 backend-dotnet 已实现计划创建/详情/列表，无登录认证；待 Human Owner 最终验收，未进入生产采用。 |
| C# 后端架构设计 | `owner_approved`（ARCH-BE-007 r1） | [ARCH-BE-007 r1 spec](../plans/ARCH-BE-007-csharp-backend-architecture/spec.md) | Human Owner 于 2026-10-28 批准精确 r1 设计：独立 FastEndpoints/EF Core/MySQL、DTO 校验、模块分层及逐步替代路线，首期无登录认证。另行获批的 ARCH-BE-008 A+B 承担软件实施及后续 QA。 |
| 通用 Docker 部署 | `developer_handoff` (r2) | [ARCH-DOCKER-002 spec](../plans/ARCH-DOCKER-002-reusable-deployment/spec.md) | r2 实施完成；三份 Compose 静态检查通过，旧根入口已退下，待独立 Verification，运行验证另行批准 |
| 前端模块组装 | `owner_accepted`（ARCH-FE-001 r3） | [r3 spec](../plans/ARCH-FE-001-frontend-module-auto-assembly/spec.md) | Human Owner 于 2026-12-10 最终验收模块装配范围。现行 main 的 135 项模块测试和 manifest 检查通过。版本与发布另行决定。 |
| 后端角色 API 权限配置 | `qa_passed` (r3) | [ARCH-BE-001 spec](../plans/ARCH-BE-001-role-api-permissions/spec.md) | r3 已恢复十一组英文 env 标题；配置值和逐项注释保留；独立 QA 通过；待 Human Owner 最终验收 |
| 映射 Service API 试点 | `qa_passed` (r3) | [ARCH-BE-003 spec](../plans/ARCH-BE-003-mapping-service-api-pilot/spec.md) | r3 A/B 独立通过：当前源码 483 通过/30 未选及编译通过，两轮 MySQL 各三场景全部通过；F-001/B-001 关闭，专用资源和测试口令已清理，待 Human Owner 最终验收 |
| 映射业务 API 扩展 | `qa_passed` (r1) | [ARCH-BE-006 spec](../plans/ARCH-BE-006-mapping-business-api-expansion/spec.md) | A+B 独立验证通过；两轮专用 MySQL 及五页浏览器检查完成，资源与测试秘密已清理；155 项相关测试通过，四项历史冻结 profile 失败保留；Human Owner 最终验收 pending |
| ARCH-DOC-002 计划与实绩操作手册 | r1 `draft` | [spec.md](../plans/ARCH-DOC-002-plan-performance-user-guide/spec.md) | 待批准 |

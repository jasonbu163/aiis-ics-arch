# JavaScript 前端计划

English version: [PLAN.md](PLAN.md)

## 当前基线

- [ARCH-ACQ-003 r2](../../plans/ARCH-ACQ-003-acquisition-data-optional-filters/spec.md)：`owner_accepted`。dev 两页已启用默认授权列表、可选筛选及 PLC、DB 和来源列。Human Owner 于 2026-11-11 验收 r2 dev 范围。

- [ARCH-BE-004 r2](../../plans/ARCH-BE-004-energy-price-hourly-history/spec.md)：`owner_accepted`；记录时间小时覆盖、选日历史与新增弹窗已独立验证，F-001 已关闭；Human Owner 于 2026-10-13 完成人工试用并接受，真实数据迁移另行授权。

- Core 页面包括 login 和 `system/user`。ARCH-ACQ-002 已清退 `system/dict` 映射设置页。 [QA 记录](../../plans/ARCH-ACQ-002-legacy-projection-retirement/checklist.md)
- ARCH-FE-005 r2 新增一级菜单「采集数据」，下设「实时数据」和「采集历史」。QA5 通过两页 PLC 选中后的筛选对齐、标题帮助及 dev 实读复验，Human Owner 已于 2026-12-10 最终验收 r2（`owner_accepted`）。 [QA 记录](../../plans/ARCH-FE-005-acquisition-data-module/checklist.md)
- ARCH-FE-006 r1 补充了页面、工作区切换、卡头、Tooltip 和弹窗的双语设计指导。现行规则见[共享前端设计基线](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md)。[独立验证](../../plans/ARCH-FE-006-frontend-design-guidance/checklist.md)已通过，Human Owner 已于 2026-12-10 最终验收 r1（`owner_accepted`）。
- ARCH-FE-008 r1 记录了独立按钮上卡及表下左对齐分页。现行规则见[工作区布局](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#页面布局与工作区)与[分页](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#表格页脚与分页)。[独立验证](../../plans/ARCH-FE-008-workspace-card-and-pagination-guidance/checklist.md)已通过，Human Owner 已于 2026-12-10 最终验收 r1（`owner_accepted`）。
- 路由、导航、默认入口和文案共同消费规范化模块 Registry。
- ARCH-FE-002 已接入获批的 dashboard/plan 首批模块及 `dashboard.home`、`plan.list` 页面；其余业务模块由后续 003 迁移任务处理。
- [ARCH-FE-001 r3](../../plans/ARCH-FE-001-frontend-module-auto-assembly/spec.md)：`owner_accepted`。manifest 模块装配通过独立 QA 及现行模块检查，Human Owner 于 2026-12-10 最终验收 r3。[验收记录](../../plans/ARCH-FE-001-frontend-module-auto-assembly/checklist.md)。版本与发布另行决定。
- [ARCH-FE-002 r4](../../plans/ARCH-FE-002-project-role-access-and-module-pilot/spec.md)：`owner_accepted`；保留 r2/r3 QA 历史。通用 Logo/对齐/光晕与当前页面宿主机授权已通过独立检查，Human Owner 已于 2026-10-09 接受 r4。其他模块预留 003。
- [ARCH-FE-003 r2](../../plans/ARCH-FE-003-remaining-module-manifest-adaptation/spec.md)：`owner_accepted`；价格页直调 auxiliary API，使用局部状态；模块检查、36 项测试及隔离构建独立验证通过，Human Owner 于 2026-10-12 接受 r2，并确认 env 页面权限显示测试正常；保留 r1 历史。
- [ARCH-FE-004 r3](../../plans/ARCH-FE-004-system-name-env-configuration/spec.md)：`owner_accepted`；独立静态复核通过后，Human Owner 于 2026-10-10 反馈系统名称/小标题配置测试无误并接受。保留 r1/r2 历史与原始验证证据。

详细 UI 工作必须另立获批任务；本索引不承载项目业务 backlog。

在办任务汇总见 [PW PLAN](../PLAN.zh-CN.md).

# Semantic Mapping Agent 计划

[English](PLAN.md)

本 PLAN 管理 SMA 任务；[AW PLAN](../PLAN.zh-CN.md)管理跨工程依赖。历史 ARCH-AW-001 证据保持在仓库根目录。

| Task ID | 状态 | 规格 | 最新事实 / 下一 gate |
| --- | --- | --- | --- |
| SMA-001 | owner_accepted | [r3 整体实施规格](plans/SMA-001-cu-integration-and-scope-cleanup/spec.md) | [Owner 验收](plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) · 2026-11-30 验收。真实 dev 单次上报、同号计划回写和采集／上报双开通过。 |
| SMA-002 | owner_accepted | [r1 职责清理](plans/SMA-002-scope-cleanup/spec.md) | [独立验证与 Owner 收口](plans/SMA-002-scope-cleanup/checklist.md)固定候选 af7140357f2a81fa6a2870aed1c2d092dfe4e64ab7795dbf472cf62cdbcff6e2，确认无漂移，并在 Owner 接受已披露影响与限制后关闭 B1。QA 通过，条件性清理验收仅对此候选生效；原事件历史与未来 profile 保护不变。 |
| SMA-003 | owner_accepted | [r1 CU 接入](plans/SMA-003-cu-integration/spec.md) | [独立验证与 Owner 验收](plans/SMA-003-cu-integration/checklist.md#owner-acceptance-r1)固定候选 ae9b3c4900e6e3f326a61e700f1736d67338247716e609a559a90a598a1d8bcf：QA 通过、N1/N2 已关闭，Human Owner 于 2026-11-04 最终验收本 CU 阶段。历史失败及原生跨进程偏好持久性未实测限制保留；API/DAA 对接和 SMA 总体完成另项。 |
| SMA-004 | owner_accepted | [r1 配置独立化](plans/SMA-004-local-configuration/spec.md) | [Owner 于 2026-11-14 验收](plans/SMA-004-local-configuration/checklist.md#owner-acceptance-r1)独立 QA2 通过的精确候选，覆盖本地 SQLite 配置、备份恢复及纯预览。正常投递处于关闭状态。 |
| SMA-005 | archived | [r1 页面交互首批](plans/SMA-005-page-interaction/spec.md#sma005-historical-disposition) | [历史验证](plans/SMA-005-page-interaction/checklist.md) · `qa_blocked` · 现版连接测试在用。旧版原生验收取证仍未完成。 |
| SMA-006 | draft | [r1 弹窗交互首批](plans/SMA-006-dialog-interaction/spec.md) | 框内错误反馈（#7）、未保存输入保护（#8）和长弹窗滚动（#9）。 |
| SMA-007 | owner_accepted | [r1 开发 profile 路径对齐](plans/SMA-007-dev-profile-path/spec.md) | [Human Owner 于 2026-12-02 验收历史 rework-2 候选](plans/SMA-007-dev-profile-path/checklist.md)。 |
| SMA-008 | archived | [r3 采集 API 手动回环](plans/SMA-008-acquisition-data-get/spec.md#sma008-historical-disposition) | [历史验证](plans/SMA-008-acquisition-data-get/checklist.md) · `qa_blocked` · 旧采集写回入口已撤下。隔离复验通过，真实 dev 推送、回执和历史回读（AC04）未验证。 |
| SMA-009 | owner_accepted | [r1 工作区与手工回环界面](plans/SMA-009-workspace-and-loopback-ui/spec.md) | [Human Owner 于 2026-12-02 验收历史 P1 rework-1 候选](plans/SMA-009-workspace-and-loopback-ui/checklist.md)。旧采集写回入口已撤下。 |
| SMA-010 | draft | [r2 炉温 → 实绩单次闭环](plans/SMA-010-single-performance-mapping/spec.md) | 单次闭环草案保留作参考，炉温 → 实绩已列入 SMA-001 r3 整体验收用例。 |
| SMA-011 | owner_accepted | [r1 SMA 操作手册](plans/SMA-011-operator-guide/spec.md) | [Human Owner 于 2026-12-02 验收双语手册 QA2 候选](plans/SMA-011-operator-guide/checklist.md)。 |
| SMA-012 | owner_accepted | [r1 采集与上报自启](plans/SMA-012-runtime-autostart/spec.md) | [Human Owner 于 2026-12-02 验收](plans/SMA-012-runtime-autostart/checklist.md#owner-acceptance-r1)通过独立验证 AC01–AC08 的精确候选。 |

实施顺序为 **SMA-002 → SMA-003 → SMA-004**。三个阶段均已验收。整体实施范围与验收用例见 r3 草案。

实际角色文件和待创建阶段见[任务目录](plans/README.zh-CN.md)。

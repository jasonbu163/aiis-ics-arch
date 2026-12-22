Task ID: ARCH-DOC-003
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-DOC-003 r1 正式工作树交 fresh-context Verification 独立复核 AC1–6
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 项目整体文档同步
Owner: AIIS ICS Architecture
Acceptance Chain Reference: [批准范围](spec.md)

## 开始记录

2026-12-22 上海时间，正式工作树 HEAD 7364369。git status --short、git diff -U0 显示根四处本任务登记、DAA 四份目录 DAA-022、PW PLAN 双语 BE-019–023 及并行代码和文档已有变化。按行保留，排除其他任务与 ACQ-001。首次 Python 静态链接扫描为 324 份、36 处。

## AC5 逐项核销

前两组 24、2 处，末组 10 处。旧路径后列出实际链接目标。已删除的八处在原文保留路径并引至退役证据。

- `docs/generic-task-workflow-discussion.md:290` · `../backend/app/plan/models/plan.py` → `../platform-world/backend-python/app/plan/models/plan.py`
- `docs/generic-task-workflow-discussion.md:290` · `../backend/app/performance/models/performance.py` → `../platform-world/backend-python/app/performance/models/performance.py`
- `docs/generic-task-workflow-discussion.md:676` · `../backend/app/performance/services/async_workflow.py` → `../platform-world/backend-python/app/performance/services/async_workflow.py`
- `docs/generic-task-workflow-discussion.md:676` · `../backend/app/plan/services/async_workflow.py` → `../platform-world/backend-python/app/plan/services/async_workflow.py`
- `docs/generic-task-workflow-discussion.md:1099` · `../backend/app/performance/manifest.py` → `../platform-world/backend-python/app/performance/manifest.py`
- `docs/generic-task-workflow-discussion.md:1099` · `../backend/app/module_registry.py` → `../platform-world/backend-python/app/module_registry.py`
- `docs/generic-task-workflow-discussion.md:1099` · `../backend/app/dashboard/crud/async_dashboard.py` → `../platform-world/backend-python/app/dashboard/crud/async_dashboard.py`
- `docs/generic-task-workflow-discussion.md:1101` · `../backend/app/plc_facts/v2_config.py` → `../platform-world/backend-python/app/plc_facts/v2_config.py`
- `docs/generic-task-workflow-discussion.md:1125` · `../backend/app/plan/models/plan.py` → `../platform-world/backend-python/app/plan/models/plan.py`
- `docs/generic-task-workflow-discussion.md:1125` · `../backend/app/performance/models/performance.py` → `../platform-world/backend-python/app/performance/models/performance.py`
- `docs/generic-task-workflow-discussion.md:1126` · `../frontend-js/src/app/plan/views/list/index.vue` → `../platform-world/frontend-javascript/src/app/plan/views/list/index.vue`
- `docs/generic-task-workflow-discussion.md:1126` · `../frontend-js/src/app/performance/views/list/index.vue` → `../platform-world/frontend-javascript/src/app/performance/views/list/index.vue`
- `docs/generic-task-workflow-discussion.zh-CN.md:290` · `../backend/app/plan/models/plan.py` → `../platform-world/backend-python/app/plan/models/plan.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:290` · `../backend/app/performance/models/performance.py` → `../platform-world/backend-python/app/performance/models/performance.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:676` · `../backend/app/performance/services/async_workflow.py` → `../platform-world/backend-python/app/performance/services/async_workflow.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:676` · `../backend/app/plan/services/async_workflow.py` → `../platform-world/backend-python/app/plan/services/async_workflow.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:1099` · `../backend/app/performance/manifest.py` → `../platform-world/backend-python/app/performance/manifest.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:1099` · `../backend/app/module_registry.py` → `../platform-world/backend-python/app/module_registry.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:1099` · `../backend/app/dashboard/crud/async_dashboard.py` → `../platform-world/backend-python/app/dashboard/crud/async_dashboard.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:1101` · `../backend/app/plc_facts/v2_config.py` → `../platform-world/backend-python/app/plc_facts/v2_config.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:1125` · `../backend/app/plan/models/plan.py` → `../platform-world/backend-python/app/plan/models/plan.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:1125` · `../backend/app/performance/models/performance.py` → `../platform-world/backend-python/app/performance/models/performance.py`
- `docs/generic-task-workflow-discussion.zh-CN.md:1126` · `../frontend-js/src/app/plan/views/list/index.vue` → `../platform-world/frontend-javascript/src/app/plan/views/list/index.vue`
- `docs/generic-task-workflow-discussion.zh-CN.md:1126` · `../frontend-js/src/app/performance/views/list/index.vue` → `../platform-world/frontend-javascript/src/app/performance/views/list/index.vue`
- `docs/equipment-status-process-monitoring.md:230` · `../backend/alembic/versions/20261116_1800_8c0e2a4d6f18_add_equipment_observation.py` → `../platform-world/backend-python/alembic/versions/20261116_1800_8c0e2a4d6f18_add_equipment_observation.py`
- `docs/equipment-status-process-monitoring.zh-CN.md:254` · `../backend/alembic/versions/20261116_1800_8c0e2a4d6f18_add_equipment_observation.py` → `../platform-world/backend-python/alembic/versions/20261116_1800_8c0e2a4d6f18_add_equipment_observation.py`
- `contracts/demands/automation-world-facts-integration.md:16` · `../../backend/app/monitor/models/monitor.py` → `../../plans/ARCH-ACQ-002-legacy-projection-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.md:16` · `../../backend/app/monitor/api/realtime.py` → `../../plans/ARCH-ACQ-002-legacy-projection-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.md:43` · `../../backend/app/equipment/api/temperature_samples.py` → `../../plans/ARCH-OBS-002-legacy-observation-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.md:43` · `../../backend/app/equipment/services/async_temperature_sample.py` → `../../plans/ARCH-OBS-002-legacy-observation-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.md:57` · `../../backend/common/response.py` → `../../platform-world/backend-python/common/response.py`
- `contracts/demands/automation-world-facts-integration.zh-CN.md:16` · `../../backend/app/monitor/models/monitor.py` → `../../plans/ARCH-ACQ-002-legacy-projection-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.zh-CN.md:16` · `../../backend/app/monitor/api/realtime.py` → `../../plans/ARCH-ACQ-002-legacy-projection-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.zh-CN.md:41` · `../../backend/app/equipment/api/temperature_samples.py` → `../../plans/ARCH-OBS-002-legacy-observation-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.zh-CN.md:41` · `../../backend/app/equipment/services/async_temperature_sample.py` → `../../plans/ARCH-OBS-002-legacy-observation-retirement/tasks.md`
- `contracts/demands/automation-world-facts-integration.zh-CN.md:55` · `../../backend/common/response.py` → `../../platform-world/backend-python/common/response.py`

## Development 变更与事实依据

2026-12-22（Asia/Shanghai）复核。以下按 spec §2 拆分，46 份正文均有调整，另写本文件。未改变根四处 ARCH-DOC-003 登记。

- A 总览、快照后变化、迁移数量基准与索引。对照 automation-world/plans/ARCH-PLC-001*/checklist.md 及 DS、DAA 项目 PLAN，将 r8 文档结果与四项历史阻塞分离，补根 ARCH-BE-013 草案撤回和 DIRECT 去向。保留 ROADMAP 原快照。
- B 合同、接入与采集读写。核对根 ARCH-BE-009/010、PW ARCH-BE-015/016/018 验收记录、contracts/pw-api-index.zh-CN.md、published/http-api/plc-facts-v3 的 README、schema、Python plc_facts 手册和 e4122104c101 迁移。更新已终验后退役的入口、两项指标发现与 238→240 口径。分清默认 v2、显式 v3、能力就绪、登记、整样本读与目标升级。
- C 对照 AW ARCH-PLC-003 和根 ARCH-PLC-004 checklist、DAA USER_GUIDE、DAA-007/010 与 SMA-001 限定记录、FF-007 与 DAA-009/022 spec。补导入、采集与流程边界及 DAA-009 草案索引，保留 DAA-022 DIRECT 分流和历史失败。
- D 对照根质量、能耗任务索引、PW PLAN、C# Program.cs 与模块 README、contracts/pw-api-index、PW 部署说明、standalone/python-javascript/compose.yml、ARCH-PW-003 与 ARCH-REL-002 checklist。更新业务入口、匿名操作、结构差异及外置配置阻塞。BE-007 r2 设计批准，008 r1 QA2 待终验，011 r3 和 019 r1 已验收，017、021、022、023 r1 草案。交接复读 BE-020 r1 spec 为 owner_approved，tasks 为返工 developer_handoff，checklist 为无库 QA2 qa_passed 待终验。并行状态后续可变。
- E 见上表。ARCH-AW-008 r1 中的旧接口按需求起草时理解。历史任务及 evidence 内断链不属于正文扫描或修复范围。
- F 与单文件。为历史设计补 AW、合同和操作手册导航，保留原稿。核实 app/energy/models/energy_pricing.py 的 EnergyPriceItem、EnergyPriceHourMeta、EnergyPriceItemHour，修正根索引。

## 实际文件

- `README.md`
- `README.zh-CN.md`
- `PLAN.md`
- `PLAN.zh-CN.md`
- `ROADMAP.md`
- `ROADMAP.zh-CN.md`
- `plans/README.md`
- `plans/README.zh-CN.md`
- `contracts/README.md`
- `contracts/README.zh-CN.md`
- `contracts/PLAN.md`
- `contracts/PLAN.zh-CN.md`
- `contracts/pw-api-integration-guide.md`
- `contracts/pw-api-integration-guide.zh-CN.md`
- `docs/acquisition-data-guide.md`
- `docs/acquisition-data-guide.zh-CN.md`
- `automation-world/README.md`
- `automation-world/README.zh-CN.md`
- `automation-world/PLAN.md`
- `automation-world/PLAN.zh-CN.md`
- `automation-world/data-acquisition-agent/PLAN.md`
- `automation-world/data-acquisition-agent/PLAN.zh-CN.md`
- `automation-world/data-acquisition-agent/plans/README.md`
- `automation-world/data-acquisition-agent/plans/README.zh-CN.md`
- `platform-world/README.md`
- `platform-world/README.zh-CN.md`
- `platform-world/PLAN.md`
- `platform-world/PLAN.zh-CN.md`
- `platform-world/backend-python/README.md`
- `platform-world/backend-python/README.zh-CN.md`
- `platform-world/backend-python/PLAN.md`
- `platform-world/backend-python/PLAN.zh-CN.md`
- `docs/generic-task-workflow-discussion.md`
- `docs/generic-task-workflow-discussion.zh-CN.md`
- `docs/equipment-status-process-monitoring.md`
- `docs/equipment-status-process-monitoring.zh-CN.md`
- `contracts/demands/automation-world-facts-integration.md`
- `contracts/demands/automation-world-facts-integration.zh-CN.md`
- `docs/README.md`
- `docs/README.zh-CN.md`
- `CODE_INDEX.md`
- `docs/AIIS_AW_Whitepaper_Roadmap_v0.4.md`
- `docs/AIIS_AW_Runtime_Design.md`
- `docs/AIIS_DAA_Detailed_Design.md`
- `docs/AIIS_DS_Detailed_Design.md`
- `docs/AIIS_SMA_Detailed_Design.md`
- `plans/ARCH-DOC-003-project-documentation-sync/tasks.md`

## DEV self-check 与交接

- git rev-parse --short HEAD、git status --short、git diff -U0、git diff --check、git diff --check -- <46 项白名单> 均退出 0。git show HEAD:<path> 对照 46 份文件，逐行比对 ACQ-001 六处引用一致。DAA 四份 DAA-022 与 PW 两份 BE-019–023 既有改动保留。未整文件覆盖并行任务。只读探索中 ls .github/workflows 无该目录，zsh 查 BE-007 checklist 无匹配，均不据此推断交付。
- python3 - 内联只读脚本调用 git ls-files --cached --others --exclude-standard，过滤隐藏路径、evidence 和 plans 下非目录 README 文件，忽略围栏代码与外部链接，按文件目录解析去查询串和片段的 Markdown 链接。退出 0，前后 324 份，36 → 0。另复核差异行链接存在性，grep 对照原段保留的 r8-dev-integration 和 owner-acceptance-r2 两个显式锚点，退出 0。无新增锚点。未修改任务历史断链。
- 正式工作树 HEAD 7364369 上未提交的上述范围已整合，交独立 Verification 按 spec §3–4 复核。验收归 Human Owner。仅文档静态检查，未编译、启动应用、访问数据库、操作设备、执行 CI、发布或部署。目标环境未操作，可用性未核实。现有镜像路径阻塞和真实 v3 迁移仍需单独处理。

无临时资源。

## QA1 返工与第二次 developer_handoff · 2026-12-22 上海时间

保留上次交接和 [QA1 qa_failed](checklist.md)。本次仍为 ARCH-DOC-003 r1，正式工作树 HEAD 7364369 未提交。以 spec §2 的 46 项按路径字符串排序拼接原始字节，返工交接 SHA-256 为 `a2d2e4125ce271aa48e86688850c9e69ebdfbbdad0ceaf537dc7249a0bb72dee`（含交接当时主会话维护的四行，后续机械登记另核）。本轮仅修改以下 11 份正文及本记录。

- F01 根 PLAN 双语与 platform-world/backend-python/README 双语。ARCH-AW-008 只交付当时文档。对照 DAA-010 r8 checklist，补预建目录、受控 macOS v2 限定及 Windows、完整 C 和现场未覆盖边界。SMA-001 r3 专用 dev 样本、DAA-007 r2 受控阶段 B 各自独立。
- F02 上述 Python README 及同目录 PLAN 双语。对照 app/monitor/README.zh-CN.md 和 app/equipment_observation/manifest.py，改正模块树、职责与过程读取权限，旧 collector 状态、历史路由及旧 monitor 授权标为退役。早期映射试点仍列在历史段。
- F03 contracts/PLAN 和 Python README 双语。表和事实段截点为 12-22，11-05 仅指 BE-009/010 当时验收，保留后续 ACQ-003、OBS-002、v3 与早期 K0–K3 边界。
- F04 CODE_INDEX.md 第 30 行改指 app/energy/api/energy_pricing.py。核对 routes.py 挂载两个 router、实际装饰器和 energy_price.py 解析职责。
- ROADMAP 双语去掉 §1 前误导性快照标题，§1 至文末与 HEAD 字节内容一致。对照根 ARCH-ENERGY-011 至 014 checklist 及 PW PLAN，补外部单价接口、多表同图、回归与帮助文档，Python PLAN 另补 011 本机 dev 验收。

DEV 自检。git rev-parse --short HEAD、git diff --check HEAD、限定 46 份 git diff --check、python3 - 内联复核均退出 0。对 46 份检索上传器、collector、monitor 旧权限、日期与能源入口的中英文断言，逐项区分根阶段 B 说明、ROADMAP §2.2 与 §§4–8 历史、ARCH-AW-008 需求时点、五份设计原稿和现行入口。复用上轮链接规则，324 份正文 0 处失效，ACQ-001 引用保持原样。返工未新增片段引用。交接回读 BE-020 r1 仍为 QA2 通过待终验，021–023 r1 仍为草案。并行工作树后续可能变化。

交新上下文 Verification 复核 QA1 F01–F04 和 AC1–6。本次仅做文档静态检查，未运行应用、迁移、部署或操作现场。目标环境可用性未确认，真实迁移与 /app 路径限制不变。未改 spec 或 checklist，终验仍归 Human Owner。

无临时资源。

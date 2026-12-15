Task ID: ARCH-SCHEDULING-002
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 执行源码整合与隔离验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 将已验收的 Scheduling 候选整合到正式 dev，并验证前后端与数据库迁移路径
Owner: AIIS ICS Architecture 排班管理模块
Acceptance Chain Reference: 本规格第 5 节与 Development Lifecycle Workflow
Depends On: ARCH-SCHEDULING-001 r2 隔离候选获 Human Owner 验收，且正式 dev 以能耗迁移 e8c6b2a4d019 为前置 revision
Related Task: ARCH-ENERGY-012, ARCH-ENERGY-014

# 排班管理正式 dev 整合与迁移演练

## 1. 基线与当前事实

- Human Owner 已明确说「验收 ARCH-SCHEDULING-001 r2」，覆盖隔离候选与本轮手测。沿用 [r2 规格](../ARCH-SCHEDULING-001-scheduling-management/spec.md)、[交接](../ARCH-SCHEDULING-001-scheduling-management/tasks.md)及[独立验证](../ARCH-SCHEDULING-001-scheduling-management/checklist.md)。实现基线为 Git `545f008615558b08d7e686dad4d96f2da3da7507`，补丁为仓库根 `.local/ARCH-SCHEDULING-001/ARCH-SCHEDULING-001-r2.patch`，SHA-256 为 `0209a943edaf3c98f7d0f5a8356aa043193087810f7e5f6bd09bfefe195ed541`。
- 能耗前置迁移 `e8c6b2a4d019` 已随 [ARCH-ENERGY-012](../ARCH-ENERGY-012-multi-meter-energy-charts/spec.md) 用于正式 dev。能耗第一阶段收尾 [ARCH-ENERGY-014](../ARCH-ENERGY-014-energy-guide-and-field-help/checklist.md) 已验收。能耗与排班候选在源码中都直接继承维保 revision `63ee9a7124d0`。
- 新任务发起时，协调者在正式 dev MySQL 8.4.6 中用只读事务核对到唯一 revision `e8c6b2a4d019`，旧表 `shift_teams`、`shift_rules`、`shifts` 各 0 行，未发现 `scheduling_` 表。当前无需回填。切换前复查确认旧表仍为空，若新增旧记录则先报告数量、映射、异常和历史时区口径，交 Owner 决定何时执行回填。此前探查结果只反映观察时点。
- 首次盘点中候选补丁可通过 `git apply --check`，但正式工作树还有其他任务的未提交变更。公共前端主题和 Day.js 语言配置以当前正式 dev 为准。候选与正式树重叠的索引和双语 README 按段合并。

## 2. 需求与范围

- **R01 正式源码整合。** 从正式 dev 的当前工作树构建整合候选，保留他人未提交改动、能耗和维保代码及公共主题。候选与正式目标逐文件核对，记录合入的原样文件与必要适配，整理可恢复补丁。保留前后端 Scheduling 独立入口、路由、权限、侧栏和兼容逻辑。前后端采用开关保持默认关闭。日期悬停时的原生日期提示和排班详情浮层按 Owner 确认保留。
- **R02 串联迁移链。** 在正式整合版中使排班 revision `ca43e5c82ad1` 继承能耗 `e8c6b2a4d019`，沿用维保到能耗的原迁移与校验。在隔离数据库分别验证空库完整升级、已处于 `e8c6b2a4d019` 的库升级及带合成旧表数据的迁移。保持单一 head、现有六张 Scheduling 表和运行期与全库 revision 解耦的约定。若实际正式树或目标库出现新的 head、不同迁移历史或已经执行排班 migration 的迹象，先报告证据与影响，由 PM 定义后续方案。
- **R03 确认旧数据迁移与切换顺序。** 用隔离库合成正常、重复和异常旧数据，演练只读预检、显式回填、按旧 ID 和字段抽样对账、重跑无重复、切换前暂停旧写以及快照保留。正式 dev 按实际记录决定是否需要回填。任何历史时间转换须先证明原时间基准。排班专属测试班组、版次、账号及记录留在隔离环境。
- **R04 保持 r2 公私有合同。** 公有六项保留免凭据、分组 `Integration - Scheduling`、服务端固定 `source=integration`、共用编号空间和幂等保护。私有路由继续要求现有登录和最小页面与 API 权限。采用后可达客户端均能读取并新增排班。采用前提交正式网络可达范围及已知调用方清单，复核旧接口使用情况与重放历史。保留旧读、停旧写和旧书签的既定兼容语义。
- **R05 确认已生效版次停用与新版创建。** 候选已有待生效版次取消的真实手测，以及已生效停用的服务层复核。在正式合入前，将当前有效版次停用加入隔离 UI、API 和持久化回归。给 Owner 提供可控数据与步骤，便于在专用隔离环境补测。至少覆盖版次先有效、历史已有记录、从指定业务日期停用、无后继版次时有效班次为空且新增受阻，以及原有记录仍可查。将待生效取消继续匹配原版次与已生效停用产生空档分别留证。
- **R06 整合后引导 Owner 复验一次创建。** 在整合源码的可运行环境，确认角色、业务日期、版次和班组后，带 Owner 从排班看板或数据管理手动创建一条排班，再从同日数据列表与详情核对版次、班组和班次时间。若正式 dev 尚待显式采用，在整合源码的隔离运行入口完成复验。用户明确允许实际 dev 写入与切换后，才可在正式 dev 入口带测。

### 文件边界

业务源码仅限 r2 补丁所含排班前后端、辅助模块过渡、示例配置、迁移及维护脚本，相关合同、测试及文档。可补充直接覆盖排班迁移链、版次和整合差异的测试。避免覆写共享主题、组件、生产配置、lockfile 或其他模块源码。索引仅更新本任务条目。标准阶段写入本任务三文件，临时资源与验证材料留在 `.local/ARCH-SCHEDULING-002/`。与已有服务有重载风险时，先提交隔离复验和目标 Diffs，按 Owner 同意的正式工作窗口合入。

### 授权边界

本草案阶段仅有 PM 限定规格与正式 dev 数据库只读盘点授权。批准本 revision 后开始 Development 及隔离验证。启动或清退 Docker 资源按项目契约确认具体资源。正式数据库只读访问使用只读事务、聚合统计与脱敏证据。正式数据库写入、DDL、Alembic upgrade、回填、切换开关、网络暴露、正式服务重启、Git 提交或推送、资源清退分别依据明确授权。源码整合及独立验证的报告中应列出尚待执行的采用步骤，保留在后续 gate。

## 3. 实施与采用顺序

1. 批准 r1 后核定工作树、未提交差异、手测占用和补丁 SHA-256。在隔离副本应用 r2，处理已识别的迁移前置关系及文档重叠。
2. 在隔离副本完成完整迁移链、回填和重跑演练，完成已生效停用及前后端回归。报告识别出的兼容变化。保留 001 原候选和手测证据供复查。
3. 在同意的正式工作窗口合入已验证差异，保持采用开关默认关闭，核对正式 diff 和实际构建入口。交 fresh-context Verification 检查正式工作树与精确整合版本的对应性。整合交付时记录目标环境当前可用性。
4. 正式采用前只读复查 revision、表结构、停写窗口、旧表行数、角色、调用方、备份与恢复路径。继续保留旧表。经单独明确授权才暂停旧写并执行迁移。有旧记录时先在受保护的输入上取得可审阅回填报告，获准后回填并对账。旧表仍空时留存零行证据，跳过回填。
5. 经单独明确授权后采用新链路，打开后端 `SCHEDULING_ADOPTED` 与前端 `VITE_SCHEDULING_ADOPTED`，保留 `SCHEDULING_LEGACY_WRITES_PAUSED`。由有权限的角色发布适用版次。根据 R06 带 Owner 完成新排班创建。
6. 启用出错时先停新写，保护新旧表和启用期间写入，核对差异后另行确认恢复旧写。留存必要证据。正式整合、所需验证和 Owner 验收后按明确授权清退任务独占资源。

## 4. 验收标准

| ID | 验收项 | 可观察结果 |
| --- | --- | --- |
| AC01 | 交付一致性与其他手测保护 | 能核对候选摘要、前置工作树、正式目标差异、实际运行入口和采用开关。工作窗口获同意，他人改动与在用资源保留 |
| AC02 | 迁移 head 与兼容 | Alembic 单一 head `ca43e5c82ad1`。从 `e8c6b2a4d019` 升级成功，完整链在空库升级成功。能耗、维保所需结构和数据不受排班迁移影响，排班运行期不依赖全库固定 revision |
| AC03 | 旧数据迁移与回退预案 | 隔离演练有源、目标、已迁移、异常和重复计数及样例对账，旧表完整保留。正式只读报告列出当时实际 revision、行数及需回填条件。正式动作的授权及结果独立记录 |
| AC04 | 前端与合同兼容 | 正式共享样式上通过生产构建与实际浏览器复验。覆盖看板、数据管理筛选分页、配置上下栏、版次列、弹窗校验定位、亮暗和中英文。私有权限、公有六项、无凭据幂等、错载荷冲突、跨日班次和采用开关语义与 r2 一致 |
| AC05 | 已生效版次停用 | 隔离环境按上海业务日验证已生效版次可停用。无后继版次时停用当日 `effective-config` 返回空版次和班次，新增请求返回 `409 scheduling.no_version`，页面禁止保存。停用前的记录及跨午夜的已有快照可查询。记录 Owner 手测结果与自动验证结果各自覆盖面 |
| AC06 | 整合后创建 | 能在可运行的整合源码入口从日期选择、班次及班组确定到保存、同日列表和详情读回，提供逐步手测入口和实际结果。标明验证使用的目标及角色。正式采用未获授权时报告当前不可用的条件 |
| AC07 | 收尾交付 | 分别记录正式源码整合、验证环境及结论、目标当前可用性，列出保留和需另行清退的资源。可恢复补丁及必要证据在清退前保留 |

## 5. Handoff 与批准历史

- 规格审阅优先确认迁移前置 revision、正式源码整合可用窗口和数据库采用授权边界。默认方案是在合入前补已生效停用隔离手测，合入后用整合源码复验新建排班。日期提示保持已验收效果。
- Development 按 `.codex/workflows/development-lifecycle-workflow.md` 及 `backend-arch`、`frontend-ui`、`i18n-workflow`、`code-document-indexer` 实施，使用 Docker 隔离库时同时参考 `docker-project-ops`。创建 `tasks.md` 记录候选、正式整合、命令与证据后交接。fresh-context Verification 创建 `checklist.md` 核对精确范围、迁移、合同、UI 与尚待采用事项。Owner 终验沿用 STD。
- Human Owner 先授权发起 ARCH-SCHEDULING-002、编制 PM 规格和只读盘点。PM 阶段未新增运行临时资源。001 隔离候选、手测数据库和证据继续保留，待整合复验及清退授权。

Human Owner 已批准精确 r1。获批草案的 SHA-256 为 `99defac6dddb6d2fb4c9f56d92ffefa689b907f0d48d5e63cdda3790bba9058c`。审批原话如下。

> 批准 ARCH-SCHEDULING-002 r1。按你的建议整合到正式 dev，进行隔离迁移演练、联调和独立 QA。正式数据库先保持只读，迁移、服务切换和临时资源清退等我单独确认。完成后带我重新走一遍排班创建流程。

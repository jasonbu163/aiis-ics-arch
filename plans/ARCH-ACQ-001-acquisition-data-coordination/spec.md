Task ID: ARCH-ACQ-001
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM 交 Development 按已批准的 ARCH-ACQ-001 r2 执行 STD 路线统筹与证据复核，仅在本目录 tasks.md 汇总交接。子任务另行批准。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 采集事实交付与两条业务闭环的分阶段验收
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本规格第 4、5 节及 Development Lifecycle Workflow
Related Task: ARCH-BE-012, ARCH-ACQ-002–008, ARCH-FE-005, ARCH-PLC-004, DAA-010, ARCH-TASK-001, ARCH-OBS-001, aiis-ics-arch.aw.sma::SMA-001
Created: 2026-11-10（Asia/Shanghai）

# 采集数据与业务闭环验收路线

## 1. 当前结论与待决策事项

截至 2026-12-22，指定 dev 已有采集回查和 SMA 写实绩的分段证据。采集检查点尚缺清退终验，业务侧最缺同一受控样本经 SMA 分别写入设备实时状态和过程历史的证据。建议先补观测，再用同一组样本回归计划与实绩。两条线分别判定，均通过后再评完整闭环。Windows、现场长稳与生产采用另验。

Human Owner 已批准本次路线统筹与证据复核。后续由 Owner 主动在[总-评估项目进度与设计路线](codex://threads/01a1a441-38ff-7942-9d15-13537a819355)发起阶段或完成核对。总评估会话是根路线唯一人工跟踪入口。各线按任务记录交接，聊天仅辅助定位。

## 2. 原四项交付的实际去向

下表链接指向对应任务记录，状态以精确修订和适用范围内的后续交接为准。根任务简称省略 ARCH- 前缀。

| 原交付 | 已有证据 | 后续处理 |
| --- | --- | --- |
| 事实提供方 | [BE-012](../ARCH-BE-012-simplified-plc-facts/checklist.md) r4 指定 dev 功能子集通过，整体仍为 qa_blocked，隔离双轮 B、故障和兼容矩阵未齐。[ACQ-003](../ARCH-ACQ-003-acquisition-data-optional-filters/checklist.md) r2 提供方、合同、默认浏览与指定 dev 已验收，Owner 明确交 DAA-010 接续。 | 采用该交接依据。保留 BE-012 缺项，不追认整体验收，也不再以其整体通过阻塞接续。 |
| DAA | [DAA-010](../../automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md) r8 仅验收预建配置目录下的 Mac 受控 v2 上报。[DAA-013](../../automation-world/data-acquisition-agent/plans/DAA-013-multi-plc-reporting-identity/checklist.md) r1 多 PLC 身份按其隔离范围验收。 | Windows 原生、完整阶段 C 和现场恢复仍待验证。[DAA-008](../../automation-world/data-acquisition-agent/plans/DAA-008-reliable-facts-upload/spec.md) r4 旧 v1 方案、[DAA-011](../../automation-world/data-acquisition-agent/plans/DAA-011-dev-manual-refresh/spec.md) r1 旧指南均归档，指南由 DAA-014/016 接续。 |
| Web | [FE-005 并行批准](../ARCH-FE-005-acquisition-data-module/spec.md)与[清退批准](../ARCH-ACQ-002-legacy-projection-retirement/spec.md)允许两项并行。[FE-005](../ARCH-FE-005-acquisition-data-module/checklist.md) r2 实时与历史页已验收。 | 保留当时读授权证据，现行接口按下节复核。 |
| Projection | [ACQ-002](../ARCH-ACQ-002-legacy-projection-retirement/checklist.md) r2 清退旧入口和指定 dev 九张空表，独立 QA 通过，[执行及恢复演练](../ARCH-ACQ-002-legacy-projection-retirement/tasks.md)可查。 | 待 Owner 终验。消费项目逐个查旧读写方、未决回执、替代方和切换条件。未知调用方禁止推定停用。 |

### 后续修正与适用边界

- **来源与数据库**。[ACQ-004](../ARCH-ACQ-004-acquisition-source-registry/checklist.md) r4 简化登记，源码与隔离 QA 已验收，后续 dev 采用只读核对另记。[ACQ-005](../ARCH-ACQ-005-acquisition-source-deletion/checklist.md) r1 删除来源已验收。[ACQ-007](../ARCH-ACQ-007-schema-compatibility-and-table-names/checklist.md) r2 表名统一和版本解绑已验收，dev 已迁移。日常读写按实际结构、身份与权限核对，禁止用全库固定 revision 卡住无关升级。
- **准入与存储**。[当前 v2](../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md)开发阶段普通 POST 和五个 GET 免 Bearer。上报核对 PLC、实例与来源代次，管理仍需管理员，消费者绑定目标另验服务凭据、租约及投递身份。Web 页面权限独立核对。DAA 负责设备采集、SQLite 和补传，后端按 DB 完整样本确认，区分历史和逐点最新值。每点原值查询截止为采集时间加三个自然月减 24 小时，整包取最早截止，补传不延期。业务记录按所属合同独立保留。
- **容量与精度**。默认 v2 每包至多 512 点。[PLC-004](../ARCH-PLC-004-full-db-acquisition/checklist.md) r1 仅 C0 离线容量终验，r2 C1–C3 独立 QA 通过待终验，D 排除。可选 [v3](../../contracts/published/http-api/plc-facts-v3/README.zh-CN.md)至多 1024 点，先升级全部读端、同源探测通过再发，失败保留队列，冻结样本不得降版拆发。整样本读取按合同协商 `fullSample=true`，缺失时遇 v3 返回 409，游标不动。[DS/DAA 联调](codex://threads/01a2964b-8dc6-7f82-a275-247389599fe7)仅 Owner 确认 778 点本地功能通过，DS v25、DAA SQLite 28 轮约 26.5 秒，未满 60 秒，不能证明长稳，未验证 dev 上报。[ACQ-008](../ARCH-ACQ-008-lreal-acquisition/checklist.md) LREAL r1 QA 失败保留，r2 隔离链至 SMA 预览及 [DAA-020](../../automation-world/data-acquisition-agent/plans/DAA-020-manual-lreal-point/checklist.md) r2 手工点位均 QA 通过待终验。
- **退役**。[后端现状](../../platform-world/backend-python/README.zh-CN.md)已退役 BE-009 事实 v1、BE-010 旧业务入口。[BE-016 r1](../../platform-world/plans/ARCH-BE-016-machine-api-retirement/checklist.md)已验收观测与能耗旧机器接口退役。保留历史验收、数据与回执证据。新接线分别使用现行采集、登记观测和业务合同，禁止跨合同重放或自动回退。

## 3. 两条业务线和最终接线

| 责任线 | 交付范围及未结项 |
| --- | --- |
| [计划与实绩](codex://threads/01a18135-dd28-7d41-bf01-11e527ba00f6) | [TASK-001](../ARCH-TASK-001-generic-plan-performance/checklist.md) r3 已从卷材专用模型转为按 `taskNo` 关联的通用计划与实绩。 |
| 任务配套 · 已验收 | [TASK-002](../ARCH-TASK-002-shared-field-management/checklist.md) r1 共享字段、[TASK-003](../ARCH-TASK-003-local-field-management/checklist.md) r2 本地字段、[TASK-004](../ARCH-TASK-004-plan-performance-dialogs/checklist.md) r1 详情弹窗、[TASK-005](../ARCH-TASK-005-plan-performance-number-rounding/checklist.md) r3 数值舍入均已按各自范围验收。当前集成写入以[接入指南](../../contracts/pw-api-integration-guide.zh-CN.md)为准。 |
| [设备与过程监控](codex://threads/01a1b410-dd6f-7150-81a1-27b0338a46ff) | [OBS-001](../ARCH-OBS-001-configuration-driven-equipment-monitoring/checklist.md) r10 有界合成、r11 §13 隔离恢复、r12 §14 双语手册静态核验分别 QA 通过，均待终验。 |
| 观测 · 已验收 | [OBS-002](../ARCH-OBS-002-legacy-observation-retirement/checklist.md) r1 旧观测清退、[OBS-003](../ARCH-OBS-003-observation-receipt-separation/checklist.md) r4 回执拆分、[OBS-004](../ARCH-OBS-004-configuration-management-layout/checklist.md) r1 配置布局、[OBS-005](../ARCH-OBS-005-write-source-registration/checklist.md) r1 写入登记、[OBS-006](../ARCH-OBS-006-observation-display-and-history-default/checklist.md) r2 显示与历史默认值、[OBS-008](../ARCH-OBS-008-runtime-compatibility/checklist.md) r1 运行兼容。 |
| 能耗 · 已验收 | [OBS-007](../ARCH-OBS-007-energy-management/checklist.md) r1 仅 A、[OBS-009](../ARCH-OBS-009-energy-ui-followup/checklist.md) r1 页面、[OBS-010](../ARCH-OBS-010-energy-registered-batch-ingest/checklist.md) r1 登记批量接入分别验收，独立于本次观测闭环。 |
| SMA | [SMA-001](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md) r3 专用 dev GET → POST 已验收。 |
| SMA 配套 · 已验收 | [SMA-002](../../automation-world/semantic-mapping-agent/plans/SMA-002-scope-cleanup/checklist.md) 清理、[SMA-003](../../automation-world/semantic-mapping-agent/plans/SMA-003-cu-integration/checklist.md) CU、[SMA-004](../../automation-world/semantic-mapping-agent/plans/SMA-004-local-configuration/checklist.md) 本地配置、[SMA-007](../../automation-world/semantic-mapping-agent/plans/SMA-007-dev-profile-path/checklist.md) 开发路径、[SMA-009](../../automation-world/semantic-mapping-agent/plans/SMA-009-workspace-and-loopback-ui/checklist.md) P1、[SMA-011](../../automation-world/semantic-mapping-agent/plans/SMA-011-operator-guide/checklist.md) 指南、[SMA-012](../../automation-world/semantic-mapping-agent/plans/SMA-012-runtime-autostart/checklist.md) 应用启动时自启均限各自 r1 已验范围。 |
| SMA · 已归档 | [SMA-005](../../automation-world/semantic-mapping-agent/plans/SMA-005-page-interaction/spec.md) r1 和 [SMA-008](../../automation-world/semantic-mapping-agent/plans/SMA-008-acquisition-data-get/spec.md) r3 归档，保留 qa_blocked。SMA-008 旧采集写回回环已撤，无需恢复补测。 |
| SMA · 草案与并入 | [SMA-006](../../automation-world/semantic-mapping-agent/plans/SMA-006-dialog-interaction/spec.md) r1 仍为草案，[SMA-010](../../automation-world/semantic-mapping-agent/plans/SMA-010-single-performance-mapping/spec.md) r2 单次实绩场景并入 SMA-001 验收用例，未独立交付。 |

**两次手测不能拼成一次联验。** 2026-11-24 的 [ACQ-007](../ARCH-ACQ-007-schema-compatibility-and-table-names/checklist.md) 尾录中，DB21 样本 `772d032e…` 从 DS 经 DAA 收到 committed/created 并确认，Web 历史与 Swagger latest 三点一致，Swagger 仅模拟 SMA。11-30 的 [SMA-001](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md) 尾录另有真实客户端单次、周期和切单手测。样本 `310558d1…` 的 QA-SMA-002 计划与实绩均回读 832.1728，切至 QA-SMA-001 后样本 `6b915cbf…` 回读 314.0676，无计划任务有实绩且计划返回 404。这些抽查未覆盖观测的两个目标或每轮必达。

## 4. 接下来按什么顺序验收

以下是子任务应交回的证据要求。先确定候选、环境、授权和受控数据，复用能够证明同一范围的记录。未满足项登记责任人和解除条件，不补记通过。

### 历史收尾清单

各线提交原候选和后续证据，由 Owner 逐项决定。可与 P0 准备并行。

| 责任线与修订 | 待核对或终验的范围 | 对当前路线的影响 |
| --- | --- | --- |
| 后端 BE-012 r4 | 对照 ACQ-003、006、007、PLC-004 的后继证据，逐项标出双轮隔离 B、故障与兼容、清理和 30 分钟容量的覆盖差异。 | 不追认原任务。未覆盖风险留待专项，限制容量与恢复承诺，不阻塞受控功能联验。 |
| 清退 ACQ-002 r2 | 源码退役、指定 dev 九表清退及恢复演练。 | 待终验，阻塞 AC04 结论，不阻塞业务联验。 |
| 采集 ACQ-008 r2 | LREAL 至 SMA 预览。 | 限制 LREAL 链路验收。 |
| DAA-020 r2 | 手工配置 LREAL 点位。 | 仅影响采用该入口的验收。 |
| PLC-004 r2 | C1–C3 整 DB 采集与 v3。 | 限制该扩展验收，普通 v2 可先行。 |
| 观测 OBS-001 r10 | 有界合成软件证据。 | 涉及的观测能力待终验，可先补联验，不提前关闭观测线。 |
| 观测 OBS-001 r11 | §13 隔离恢复与指定回归。 | 影响对应恢复结论，不阻塞新样本验证。 |
| 观测 OBS-001 r12 | §14 双语操作手册。 | 仅影响手册终验，不阻塞功能验收。 |

### 联验顺序与后续分工

1. **P0 采集检查点。** 采集线汇集 ACQ-003、DAA-010、FE-005 和 ACQ-002 的独立 QA 与 Owner 决定，优先提交 ACQ-002 r2 终验。DAA 与 Web 线对同一受控样本核对 PLC、DB、代次、sampleId、采样时间、点值、质量、回执和历史详情，附重复、断网补传和迟到不倒退的证据。该检查点与业务准备可并行。若用 v3 或 LREAL，另核对应候选及终验。
2. **P0 先补观测。** SMA 与观测线用上述样本，按[登记观测合同](../../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md)确认来源启用并分别发现两目标指标。逐点 latest 可能跨轮，任务号、时间和指标须核对同一 sampleId，混轮时停止组包并改查完整样本。保留采集 ID 与映射、请求、回执的对照，正文仅含 `sourceKey/target/taskNo/observedAt/items`。通过 SMA 向 `POST /api/v1/integration/observations` 分别提交 latest 和 history。按来源、目标、任务号调用 `GET /api/v1/integration/observations/latest`，核对实时卡片、历史明细与曲线的时间、类型、值和归属。原包重放不增行，同身份异内容 409，未见过的旧包实时返回 stale 且快照不回退，历史按包追加。任一目标失败单列，禁止凭 HTTP 200 判通过。
3. **P0 回归计划与实绩。** SMA 与任务线复用同一基准样本及可追溯的后续轮次。按 taskNo 调用 `POST /api/v1/integration/performances/upsert`，逐轮分别 GET 计划、实绩，核对映射、舍入、采样时间和实际更新时间。覆盖 A→B、无计划、重复、迟到、完成及重开。切单后新值只归新号，无计划时实绩可查且计划 404。按后端成功处理顺序核对迟到覆盖风险，禁止假设自动防迟到。显式 completed 后省略 productionStatus 更新会默认 running 并重开，其他省略业务字段按合同保留。记录业务方是否接受，若要求防覆盖或禁止重开，另立修订。
4. **P1 按漏样影响决定消费方式。** 由业务 Owner 分目标明确可否跳过中间轮次。允许时记录轮询间隔、陈旧判据和漏样影响。要求逐样本时，SMA 与后端先评估复用已验收的 [ACQ-006](../ARCH-ACQ-006-acquisition-consumption-delivery/checklist.md) r1 后端提交序号、租约、待确认身份及游标，核对启用位置和历史缺口。该验收限源码与隔离验证。[消费者合同](../../contracts/published/http-api/acquisition-consumers-v1/README.zh-CN.md)绑定目标仅为采集 v2 样本 POST，尚未覆盖观测或实绩投递。逐目标验证断连、重启、租约接管、响应丢失、重复与过期，未确认不越过、缺口可定位、目标结果可对账。现有游标不能证明业务可靠投递，不预设新建引擎。必达目标在补证前只可认定功能通过。
5. **现场与扩展另排。** 消费项目负责人先盘点旧 writer 和替代路径，核清未确认记录，给出停用、对账、回退及准入隔离证据。来源键可复制，免凭据接口限受控网络。DAA/SMA 与运维再按目标分别验证 Windows 原生、长稳时长与负载、故障恢复、现场 PLC、部署和生产切换。未获授权保持现状。FF/FFS、能耗、质量均不阻塞上述验收。
6. **PW 并行复现。** 按 [BE-022 清单](../../platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md)的 B 计划字段、C 实绩、H 采集、I 观测分项跟踪。遵循 [DOC-004](../ARCH-DOC-004-pw-dual-stack-shared-database/checklist.md)，TS + Python 先验证，JS + C# 按同一用例独立复现。同环境共用 MySQL 同表，仅获批 Python Alembic 迁移。按授权方向交叉回读，双向用不同样本。每笔只经一个后端提交一次，结果未知先对账，禁止自动重试或换端补写，切换重登。两版分别出结论。

## 5. 根级验收、写入边界与修订

| r1 条款 | r2 复核口径 |
| --- | --- |
| AC01 保留 | Owner 发起后，逐线记录复核时间、精确版本、候选、环境、证据、阶段、缺项和负责人，索引与权威记录一致。 |
| AC02 替换 | 按第 2 节核实 ACQ-003 接续、并行批准及现行版本、准入、回执，撤下原四项串行门槛。 |
| AC03 分层 | 区分源码清退、dev 数据处置、消费项目实际停用。每个遗留 writer 有责任方、风险和切换条件。 |
| AC04 限定 | 第 4 节第 1 项证据齐备且范围对应，才可确认指定环境采集检查点。 |
| AC05 拆分 | 第 2、3 项分别有同源证据、独立核验和 Owner 验收后可分别关闭。完整闭环还须 AC04、两线共用样本可追溯，相关终验及必达要求无缺口，目标旧 writer 去向明确。现场采用和扩展分别报告。 |

本根任务只统筹。批准后 Development 仅在本目录 tasks.md 汇总交接，fresh-context Verification 仅在 checklist.md 独立复核，最后交 Human Owner 终验。协调者只同步根 PLAN 与 plans/README 双语索引行。遵循 [STD 流程](../../.codex/workflows/development-lifecycle-workflow.md)、project-governance 与 aiis。各子任务另批并由所属角色执行，后端用 backend-arch，采集与映射用 rust-runtime、desktop-tauri，Web 用 frontend-ui、i18n-workflow，退役核对用 interface-lineage-audit。范围、风险或验收改变回 PM 修订。根批准不授权实现、测试执行、服务、Docker、数据库操作、设备读写、真实接入、切换、发布或部署。

- 2026-11-10 [r1 原草案](evidence/spec-r1-draft.txt)未获批准，原文相对路径按本目录原 spec.md 位置解析。SHA-256 为 `33f03179fa7b8ea5d91ad654a69b286cf476efa7ad64f3b49f7595b89c9f54fc`。
- 2026-12-22 r2 按 Owner 请求重整已验、归档、替代与待办，Human Owner 已在当前会话批准精确范围。送审稿 SHA-256 为 `b6feee85f31e1c5055c96d2dbee6c6e60006099ba43ef29c5f9642329ff16ea7`。

> 好的，批准 ARCH-ACQ-001 r2，按 STD 进行路线统筹与证据复核，子任务另行批准。

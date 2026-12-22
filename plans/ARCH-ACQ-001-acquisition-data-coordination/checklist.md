Task ID: ARCH-ACQ-001
Revision: r2
Status: qa_blocked
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: QA1 交 Human Owner 审阅分项结果与未决条件。待各责任线另案补证、Development 汇总再交独立复核。根任务未终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 采集事实交付与两条业务闭环的分阶段验收
Owner: AIIS ICS Architecture
Acceptance Chain Reference: [批准规格](spec.md) §4–5 及 [STD 流程](../../.codex/workflows/development-lifecycle-workflow.md)

# r2 QA1 · 首轮交接独立复核

**总体 `qa_blocked`。** [首轮路线汇总](tasks.md)可支持 AC01、AC02 及 AC03 的 Core 和指定 dev 部分。未发现应退 Development 返工的交接错误。消费项目停用、采集检查点和两条业务线仍缺必要的外部证据，不能判根任务通过。Owner 对 r2 的批准仅覆盖统筹与证据复核。

## 验证对象与方法

2026-12-22 22:29 起（Asia/Shanghai），命名 Verification 在首次 `developer_handoff` 后以 fresh context 独立核对。正式未提交工作树，Darwin arm64，Python 3.9.6 仅作静态文档检查。依据根 AGENTS.md、双语 README、PLAN 及任务目录、适用工作流、project-governance 和 aiis。plans 下无更近 AGENTS.md。

| 对象 | 固定值 |
| --- | --- |
| HEAD | `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1` |
| spec.md SHA-256 | `e9e29d746a648c094f612b1fd34f346395b12c928008bb1cba726394544249da` |
| tasks.md SHA-256 | `3ad0a2fcdff882863885c097967c89b1038e81e00587c9dab64f8d40244774ab` |

仓根静态核查如下，所列检查退出 0。

- `git rev-parse HEAD`、`git status --short -uall -- plans/ARCH-ACQ-001*`、`git diff HEAD` 定向核对本任务与四处索引行，`git diff --check HEAD -- PLAN*.md plans/README*.md plans/ARCH-ACQ-001*` 通过。直接读取未跟踪的 tasks 和 r1 归档。其他任务并行差异未归入本候选。QA 仅新增本文件。
- `shasum -a 256 plans/ARCH-ACQ-001*/*.md` 核对交接摘要。令 `d=plans/ARCH-ACQ-001-acquisition-data-coordination`，`git show HEAD:$d/spec.md | cmp - $d/evidence/spec-r1-draft.txt` 一致，归档摘要与规格末尾一致。精确批准原文与协调者转交一致。
- `python3 -B -` 独立解析两份输入的本地链接、标题锚点、表格和行末空白。spec 58 处本地引用、tasks 27 处均通过。另四处会话链接未访问，778 点报告不作为独立证明。DEV §4 和协调者说明中的首次标题标点误判已区分，未沿用其自检作 QA 结论。
- `rg -n '310558d1|772d032e|6b915cbf' -g '*.md'` 追到下列两份原始手测记录。结合 `rg -n`、`sed -n`、`tail` 对读规格所引各线批准、候选、历史失败、追加验收和现行合同。按迁移后路径在 `platform-world/backend-python/data/maintenance-evidence/` 用 Python hashlib 复算 ACQ-003 QA2 清单与 ACQ-002 的 restore-rehearsal.json，分别匹配 `6ff79de38530…`、`4253073ae610…`。用 `shasum -a 256 plans/ARCH-PLC-004*/evidence/r2/c3/working-tree.sha256` 核实 C3 清单 `5d27668e8711…`。其余历史候选按原记录定位，未重建历史环境。

## 分项判定与解除条件

### AC01、AC02 通过

- **AC01** 交接记录了发起、复核时间、各线责任、修订、候选或限定的手测环境及后续条件。根 PLAN 和 plans/README 双语四行均为 r2 交接态。[PW 目录](../../platform-world/plans/README.zh-CN.md)对应 BE-012、FE-005、ACQ-002。子项按有效追加段判断，如 DAA-010 首部仍是 r5 失败，OBS-001 的手册范围见 r12 尾录。历史手测未固定的构建不能外推到当前工作树。
- **AC02** [BE-012 r4](../ARCH-BE-012-simplified-plc-facts/checklist.md) QA3 与 dev 功能子集未解除整体阻塞。后续分项未重现原双轮 B、故障、兼容、清理和 30 分钟容量矩阵。PW 后端保留专项风险。[ACQ-003 r2](../ARCH-ACQ-003-acquisition-data-optional-filters/checklist.md) QA2 的 40 文件和指定 dev 获验收并交 DAA-010。[FE-005](../ARCH-FE-005-acquisition-data-module/spec.md) 与 [ACQ-002](../ARCH-ACQ-002-legacy-projection-retirement/spec.md) 两份 r2 均载明并行批准。
- [v2](../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md) 的开发期普通 POST 与五 GET 免 Bearer，登记管理、页面和绑定消费者权限分开。单 DB 完整样本限 512 点，核登记三标识、原文、回执身份与 committed 后的 created/duplicate。迟到按 sourceSeq 保护逐点最新值。原值截止与整包最早截止口径相符。[v3](../../contracts/published/http-api/plc-facts-v3/README.zh-CN.md) 限 1024 点，读端先升级并同源探测，失败保留队列。详情和授权 next 遇 v3 未协商返回 409，游标不动。

### AC03 部分成立，AC04、AC05 阻塞

| 门槛 | 已有证据及不足 | 责任与解除条件 |
| --- | --- | --- |
| AC03 旧调用方 | [清退 QA](../ARCH-ACQ-002-legacy-projection-retirement/checklist.md) 的 125 路径候选、旧入口退出、指定 dev 七加二张空表清退与[隔离复建](../ARCH-ACQ-002-legacy-projection-retirement/tasks.md)有据，保留扩展六项失败。维护窗口未见调用不能证明各部署已停用。 | 消费项目、现场与接入负责人按实例核对两套 facade、HMI、backend、旧 CA/直库、v1 上报与旧业务客户端，区分读写，列明责任人、最后水位、未决回执、替代对账、停用与回退证明。未知 writer 保持开放。 |
| AC04 采集 | [DAA-010 r8](../../automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md) 限 Mac 受控 v2，新 profile 预建空目录，竞态保留。[FE-005 r2](../ARCH-FE-005-acquisition-data-module/checklist.md) QA5 后已验收。[ACQ-007 尾录](../ARCH-ACQ-007-schema-compatibility-and-table-names/checklist.md) 11-24 DB21 样本 `772d032e…` 有上报确认、Web 历史和 Swagger 三点一致，Swagger 只模拟 SMA。 | Human Owner 先决定 ACQ-002 r2 终验。采集、DAA、Web 线补齐对应候选及同范围样本身份、采样时间、点值质量、回执和详情的追溯，附重复、断网补传及迟到不倒退证据。 |
| AC05 观测 | [OBS-001](../ARCH-OBS-001-configuration-driven-equipment-monitoring/checklist.md) r7 旧信封是合成 SMA。r10 有界合成、r11 恢复、r12 手册分项 QA 通过待终验。 | SMA 与观测线按[登记合同](../../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md)补同轮双目标实际映射、请求、回执、分目标 GET 及卡片、曲线和明细。混轮改查完整样本。逐目标核重放、冲突、实时 stale 和历史追加，交独立核验与 Owner 分项验收。 |
| AC05 计划与实绩 | [SMA-001 r3](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md) QA3 后由 Owner 关闭专用 dev AC14。11-30 追加单次 `310558d1…` 读回 832.1728，切单 `6b915cbf…` 读回 314.0676，无计划场景计划 404。与 11-24 不同，周期抽查无法证明必达。 | SMA 与任务线沿用观测基准及关联轮次，逐轮双 GET 核切单、无计划、舍入、采样与更新时间、重复、迟到覆盖、完成后[省略状态重开](../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)及其他省略字段保留。业务 Owner 明确风险取舍，各自独立核验与终验。 |

完整闭环还须 AC04、两线同源关联、对应终验和旧 writer 去向齐备。业务 Owner 逐目标确认漏样容忍度与影响。必达时由 SMA 与后端证明启用点、历史缺口和故障恢复对账，包括断连、重启、接管、丢响应、重复与过期。[ACQ-006](../ARCH-ACQ-006-acquisition-consumption-delivery/checklist.md) 的隔离验收及[消费合同](../../contracts/published/http-api/acquisition-consumers-v1/README.zh-CN.md)只支持绑定采集 v2 目标，不能代替两条业务投递证明。

## 交接与限制

按规格 §4 分线另批。清退终验与观测准备可并行。普通 v2 不受 PLC-004 r2、ACQ-008 r2、DAA-020 r2 扩展终验限制。PW 两版分别验证，[BE-025 r1 A+B](../../platform-world/plans/ARCH-BE-025-csharp-shared-dev-auth/checklist.md)仅覆盖隔离认证。Windows、完整阶段 C、现场、长稳和生产另验。

正式树已收录路线文档。QA 未运行子任务、测试或联调，未访问服务、数据库、Docker 或设备，未确认目标环境当前可用性。首次复核无返工项。补证后由总评估入口按 Owner 发起重新核对，保留本轮阻塞历史。Human Owner 最终验收待定。

无临时资源。证据不依赖本次临时路径。

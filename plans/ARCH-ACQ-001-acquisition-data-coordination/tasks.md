Task ID: ARCH-ACQ-001
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development 将本轮证据清单和未决条件交 fresh-context Verification。AC03–05 尚有外部缺项，子任务另批。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 采集事实交付与两条业务闭环的分阶段验收
Owner: AIIS ICS Architecture
Acceptance Chain Reference: [已批准规格](spec.md) §4–5

# 首轮路线与证据复核

2026-12-22 22:27 起（Asia/Shanghai），按 Owner 在总评估会话发起的 r2 复核，逐线对照 [§2](spec.md#2-原四项交付的实际去向)、[§3](spec.md#3-两条业务线和最终接线) 所列权威记录与现行合同。下文时间均为历史证据时间，候选按对应任务修订及 QA 轮次定位，摘要为 SHA-256 前缀。历史操作记录未固定构建时，不推定为今天的源码。各线负责人按模块列出，未指认具体部署或个人的留待消费项目确认。

**本轮能确认分段交付和接续依据。指定 dev 采集检查点、观测闭环、计划实绩闭环均不能据此关闭。** 先提交 ACQ-002 终验，同时准备同一受控样本的观测联验，再按同一基准回归计划与实绩。以下安排均须各线自行取得对应批准。

## 1. AC01、AC02 · 候选与接续

| 责任线 | 已核候选、环境及依据 | 仍需处理 |
| --- | --- | --- |
| PW 采集后端 | [ACQ-003 r2 QA2](../ARCH-ACQ-003-acquisition-data-optional-filters/checklist.md) 40 文件 6ff79de38530，11-11 已验收提供方、合同和指定 dev 8000/5190，Owner 明确交 DAA-010。ACQ-004 r4 登记、005 r1 删除已分项验收。 | 004 的源码与隔离验收、后续 dev 观察分开。具体目标复核启用、身份、权限及实际结构。 |
| AW 采集 | [DAA-010 r8 QA2](../../automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md) 11-16 仅受控 Mac v2 终验。首次新建目录竞态仍在，须预建并核实空 profile。013 r1 仅隔离多 PLC 身份。 | r5、r8 早期失败保留。008 r4、011 r1 归档，指南由 014/016 承接。Windows 原生、完整阶段 C、部署与恢复另验。 |
| Web 与清退 | [FE-005 r2 批准记录](../ARCH-FE-005-acquisition-data-module/spec.md)与[ACQ-002 r2 批准记录](../ARCH-ACQ-002-legacy-projection-retirement/spec.md)均准许并行。[FE-005 QA5](../ARCH-FE-005-acquisition-data-module/checklist.md)页面反馈复验后 12-10 终验。 | 旧四 GET 授权记录只说明当时页面。取消原四项串行门槛，保留清退终验条件。 |
| PW 结构 | [ACQ-007 r2](../ARCH-ACQ-007-schema-compatibility-and-table-names/checklist.md)隔离验证已验收，另记 dev 35 路径对齐及九表保全，升级至 a1c307f8d2e4。 | 该值是历史迁移落点，不作模块运行门槛。 |
| AW/PW 扩展 | [PLC-004](../ARCH-PLC-004-full-db-acquisition/checklist.md) r1 C0 仅离线容量终验，文件开头 r2 C1–C3 隔离 C3 QA1（5d27668e8711）待终验。[ACQ-008](../ARCH-ACQ-008-lreal-acquisition/checklist.md)保留 r1 失败，r2 隔离 Mac 至 SMA 预览、[DAA-020 r2](../../automation-world/data-acquisition-agent/plans/DAA-020-manual-lreal-point/checklist.md)手工点位均独立 QA 通过待终验。 | 启用对应能力才核相关终验。D 排除。规格所述 778 点 28 轮约 26.5 秒仅本机功能报告，未另取会话原始证据，不推及 dev 或长稳。 |

[普通 v2](../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md)每包最多 512 点，开发阶段普通 POST 与五个 GET 免 Bearer，受控网络内核对 PLC、实例和来源代次。管理员、页面和绑定消费另核权限。按 DB 完整样本确认 committed/created 或 duplicate，原字节与身份须对应，冲突停止。旧 sourceSeq 可补历史，逐点最新值不倒退。原值按采集时间加三个自然月减 24 小时，整包取最早截止。[可选 v3](../../contracts/published/http-api/plc-facts-v3/README.zh-CN.md)最多 1024 点，读端升级并探测后再发，失败保留原包。历史详情及授权 next 遇 v3 须协商 fullSample=true，否则 409，游标不动。

### BE-012 r4 遗留风险，由 PW 后端跟踪

[QA3 及指定 dev 追加记录](../ARCH-BE-012-simplified-plc-facts/checklist.md)仅 A 与指定功能子集有证据，整体 qa_blocked。以下后继结果来自不同候选和环境，不能替代原 Development 与 Verification 独立双轮 B。

| 原条件 | 可复用证据与剩余差距 |
| --- | --- |
| AC01/07、05 | ACQ-003 对照 MySQL 写入、重复、冲突、读取和默认浏览，FE-005 覆盖页面。不能补齐冻结版本跨 PLC/双 DB 原子性、REAL 往返及原账号、分页、越权全矩阵。 |
| AC02/03 | [ACQ-006 r1 QA2](../ARCH-ACQ-006-acquisition-consumption-delivery/checklist.md)隔离提交前后故障、租约竞争、pending 与 ACK，PLC-004 r2 另有重开和原文重试。仍缺原候选独立连接下并发、丢回执、重启、代次及水位全套对账。 |
| AC04/08 | ACQ-003 清理、006 过期缺口、007 迁移保全、PLC-004 扩展压力各有局部证据。未见原两轮各 2 PLC × 1 Hz × 64 点持续 30 分钟且成功 P95 ≤500 ms、锁竞争下 15 分钟清理万行和原值守恒轨迹。 |
| AC06/09 | ACQ-007 空库、旧库升级及无关迁移后读写，PLC-004 新旧合同演进，ACQ-002 隔离八路回执与降级保护。均未复现原 75→77、v1 两次复核及三方旧凭据到新证据全矩阵。 |

保留容量和恢复承诺限制。需作相应承诺时由后端提交专项范围和可比证据，不恢复已退役的线上合同，不阻塞受控功能准备。

## 2. AC03 · 退役与消费项目

[ACQ-002 r2 独立检查](../ARCH-ACQ-002-legacy-projection-retirement/checklist.md)候选 b1b03ab0468b 与[执行记录](../ARCH-ACQ-002-legacy-projection-retirement/tasks.md)支持 Core 旧路由、Projection 入口退役，指定 dev 清退七张 v1 和两张快照空表，保留 v2。中断续登与复建在隔离环境验证。定向范围 QA 通过，扩展套件六项失败仍保留，待 Owner 终验。原维护窗口未见活跃调用不能证明所有部署停用。

| 可能的调用方及责任线 | 风险和切换条件，均待逐实例确认 |
| --- | --- |
| 消费项目前端两套旧 facade、HMI 读取方 | 旧快照读取可能 404。页面负责人核实实际后端及替代查询、权限和回退入口，读取方不计作已证 writer。 |
| 消费项目 backend、旧 CA/直库兼容路径 | 由消费项目及现场运行负责人核实各实例读写方向、旧表与水位依赖，停写前对账在途事务、最后水位、替代路径和可回退快照。 |
| Core 外旧 DAA v1 HTTP 上报 | 采集负责人核对进程、队列、未确认样本和最后回执，登记替代 v2 来源并分界，禁止跨合同重放。 |
| BE-010 旧业务入口及旧观测/能耗机器客户端 | [BE-016 r1](../../platform-world/plans/ARCH-BE-016-machine-api-retirement/checklist.md)验收机器接口退役，8000 只读发现 35/24 项，未验证外部写入。各接入方核清旧回执，分别按现行实绩或登记观测、能耗合同重新映射，保留历史。 |

依据为 ACQ-002「旧调用与入口证据」和规格 §2，未重新访问客户仓或现场。消费项目负责人需补部署清单、逐项实名责任人、最后读写、未决记录去向、替代端对账、停用和回退证明。未知实例仍开放。

## 3. AC04、AC05 · 同源证据与下一次交接

1. **采集线与 Web。** ACQ-007 尾录 11-24 由 Owner 操作 DS → DAA，PLC-DEMO-01 / DAA-DEMO-01 / g1 / DB21 的 772d032e… 获 committed/created 与 acknowledged，Web 历史和 Swagger latest 三点值、质量一致。Swagger 模拟 SMA。尚缺 ACQ-002 终验及对应候选的采样时间、重复、断网补传、迟到不倒退的同范围可追溯记录。先汇集可复用证据，再单列缺项。
2. **SMA 与观测线。** [OBS-001](../ARCH-OBS-001-configuration-driven-equipment-monitoring/checklist.md)历史 r7 合成 SMA 双目标与旧信封不能代替现行客户端。r10 有界合成、r11 §13 隔离恢复、r12 §14 双语手册各有 QA，待分项终验。手册不挡联验。规格 §3 的 OBS-002/003 r1/r4 与 004/005/006/008 各自验收只覆盖清退、回执、配置和运行能力。按[登记合同](../../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md)先核启用、指标发现和同轮身份，混轮改查完整样本。仍缺真实 SMA 在同一样本上分别提交 latest/history 的映射、请求、回执、按来源/目标/任务回查、实时卡片与历史曲线明细对账。采集 ID 留在对照表，不加进业务正文。两目标分判重放不增行、同身份异内容 409、旧包实时 stale 不回退及历史追加。
3. **SMA 与任务线。** [SMA-001 r3 QA3](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md)候选 fb8865a0478f，专用 dev AC14 已终验，11-30 追加 Owner 手测。310558d1… 对应 QA-SMA-002，计划与实绩 832.1728，周期抽查三组一致。切至 QA-SMA-001 后 6b915cbf… 为 314.0676，原号仍为 832.1042。无计划时实绩 300.1064、计划 404。与 11-24 样本不同。TASK-001 r3 及 002–005 的字段、弹窗和舍入证据不替代逐轮联验。按[集成指南](../../contracts/pw-api-integration-guide.zh-CN.md)复用观测基准及后续轮次，补双 GET、切单归属、舍入和两种时间、重复、迟到按处理顺序覆盖、完成后省略 productionStatus 默认 running 重开及其他字段保留。业务 Owner 确认覆盖与重开取舍，改变行为另修订。
4. **业务 Owner、SMA 与后端。** 周期抽查不证明每轮送达。逐目标决定能否漏样，可跳过则记录间隔、陈旧判定和影响。必达时先查 ACQ-006 历史隔离候选 a984198eaa14（登记时 35 项中 12 项变化），[消费合同](../../contracts/published/http-api/acquisition-consumers-v1/README.zh-CN.md)绑定仅 v2 样本 POST。缺业务端启用、历史缺口、断连重启、接管、丢响应、重复和过期逐目标对账，未确认不得越过。
5. **PW 双版本。** [BE-022 r2](../../platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md) B/C/H/I 分跟计划、实绩、采集、观测。[BE-025 r1 A+B](../../platform-world/plans/ARCH-BE-025-csharp-shared-dev-auth/checklist.md)已终验隔离认证范围，不能证明真实 dev 或四项业务。按 [DOC-004 r1](../ARCH-DOC-004-pw-dual-stack-shared-database/checklist.md)先 TS + Python，再 JS + C# 同例独立复现。旧手测不推定 TS。共库同表仅获批 Python Alembic 迁移，按授权方向用不同样本交叉回读，每笔只经一端提交，未知先对账，不自动重试或换端补写，切换重登。尚缺两版对应结果。

SMA-002/003/004/007/009 P1/011/012 沿用 §3 各自 r1 范围。005/008 归档保留阻塞，旧回环不恢复。006 仍草案，010 r2 场景并入 001。OBS-007 A、009、010 及 FF/FFS、质量另线处理。两条业务线分别须独立核验和 Owner 验收。完整闭环还须 AC04、同源关联、必达与旧写入方缺口消除。Windows、长稳、现场及生产另报。

## 4. DEV 自检与 developer_handoff

- 正式工作树 HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交。本角色只新增本文件。PM 规格 SHA-256 为 e9e29d746a648c094f612b1fd34f346395b12c928008bb1cba726394544249da。双语索引交协调者在各角色交接后同步。
- 仓根执行 `git rev-parse HEAD`、`shasum -a 256 plans/ARCH-ACQ-001*/{spec.md,evidence/*}`、`rg -l '310558d1|772d032e|6b915cbf' -g '*.md'` 均退出 0。三组标识仅见规格及上述两份历史清单（写入前）。按规格相对链接读取修订、状态和后续验收段，不仅取首个状态。
- `python3 -B -` 静态读取规格与本文件，检查本地 Markdown 目标、章节、表格列数、行末空白和批准摘要，退出 0。未访问会话链接。无前轮返工。
- 本次未启动服务、执行运行测试、操作数据库或设备，当前环境可用性未复核。请独立 Verification 复核记录与实际缺口，未决事项由各线另交证据。无临时资源。

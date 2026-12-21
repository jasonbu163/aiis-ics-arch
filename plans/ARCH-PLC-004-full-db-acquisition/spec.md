Task ID: ARCH-PLC-004
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Development for aiis-ics-arch::ARCH-PLC-004 r1 C0 only
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 单 DB 超过 512 个启用点的整轮采集、可靠上报与完整消费
Owner: AIIS 采集链路（Automation World 与 Platform World）
Acceptance Chain Reference: 本文第 6 节，每版独立范围批准与终验
Related Task: aiis-ics-arch::ARCH-PLC-003, aiis-ics-arch::ARCH-ACQ-008, aiis-ics-arch::ARCH-ACQ-006

# C 阶段 · 单 DB 全量采集

**建议保留一 DB、一轮、一份完整样本。先测 778 点，再决定能否承诺 1024 点。** 本版列出整个 C 的改造范围，仅批准 C0 离线容量测量。C1–C3 是待审设计，实测后由 PM 提交新 Revision，另批实现、隔离联调和验收边界。D 阶段的 Field Flow 执行保持不动。

## 1. 需求与证据

[ARCH-PLC-003 规格](../../automation-world/plans/ARCH-PLC-003-unified-db-import/spec.md)及[限定验收](../../automation-world/plans/ARCH-PLC-003-unified-db-import/checklist.md)只覆盖 A/B 导入识别。三端曾识别 1 DB、3 TYPE、778 点，BOOL 34、INT 481、REAL 251、STRING[254] 12，理论长度 5052 字节。独立合成样本为 4564 字节，交换证据中仅 77 点启用。两种长度分列，均不能证明现场地址、整轮读取或上报能力。沿用 [LREAL r2](../ARCH-ACQ-008-lreal-acquisition/spec.md) 的数值与现役入口约束，独立 QA 结果不转移到本任务。

**R01 完整性的单位。** 同一实例、PLC、来源代次、DB、采集组、配置版本和轮次，冻结全部启用点。停用点保留在配置中。允许多段读，同 DB 不跨组、不拆样本、不拼旧值。不同 DB 各自上报、各自确认。完整性指成员齐全，不保证 PLC 各段在同一物理瞬间取值。验收必须有正常轮全部 good，故障轮另测。

## 2. 源码盘点与改造边界

下表是 C1–C3 的候选改造面，均非 r1 产品写入许可。源码链接相对正式工作树。

| 范围 | 现状与改造决定 |
| --- | --- |
| 必改 · DAA 配置与界面 | [准入与分段](../../automation-world/data-acquisition-agent/src-tauri/src/domain/local_configuration.rs) 中 runtime 4 每 DB 最多 512 个启用点，同 DB 同组；旧运行时还有每组 256 点限制。整 PLC 4096 点、32 DB、8 组独立。新能力显式选择，草稿可保存，未就绪不得激活。同步 [PLC 界面](../../automation-world/data-acquisition-agent/src/app/plc/)、通用错误、双语手册，分别显示总数、启用数、实际超限项与可用版本。 |
| 必测，按需改 · 读取 | [调度器](../../automation-world/data-acquisition-agent/src-tauri/src/services/local_scheduler.rs) 共享 5000 ms 整轮期限。当前按 DB 合并重叠或相邻区间，再切为每段最多 200 字节，每组最多 32 段、6400 字节。地址空隙可能先耗尽段数。新版本须单独评估段数准入，先保留调度和驱动，禁止为省段读取未授权空隙。 |
| 必改 · DAA 本地样本与可靠投递 | [本地提交](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/runtime.rs)、[恢复](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/schema.rs)、[容量](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/capacity.rs)、[组包](../../automation-world/data-acquisition-agent/src-tauri/src/domain/sample_upload.rs)、[冻结队列](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/sample_upload.rs)、[HTTP](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/facts_http.rs) 必须按版本贯通。配置估算及实际本地包每 DB 2 MiB、轮 4 MiB，与上传 512 KiB 分开。检查清单、上下文、详情 IPC、重启校验、重试及回执，旧 facts v1 分批逻辑不扩容。 |
| 必改 · 公开合同与 PW Python 接收 | [现行合同](../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md)、[流式入口](../../platform-world/backend-python/app/plc_facts/api/v2.py)、[正文校验](../../platform-world/backend-python/app/plc_facts/v2_domain.py)、[模型](../../platform-world/backend-python/app/plc_facts/schemas/v2.py) 分层限制 524288 字节与 1–512 点。新增独立版本入口、Schema、OpenAPI、向量、错误和双语说明。保留已发布快照。 |
| 必须贯通，按需改 · PW 存储与读端 | [写入及查询](../../platform-world/backend-python/app/plc_facts/services/async_v2.py)、[批量 latest](../../platform-world/backend-python/app/plc_facts/crud/async_v2.py)、[来源](../../platform-world/backend-python/app/plc_facts/services/async_source_registry.py)、[消费](../../platform-world/backend-python/app/plc_facts/services/async_consumption.py) 复用现有身份、唯一约束、事务、租约与游标。检查历史 JSON、SQL 包大小、锁等待与回包。若需存储新版本标识或改表，先另审迁移。 |
| 兼容优先 · PW 前端 | [采集数据](../../platform-world/frontend-javascript/src/app/acquisition-data/) 的实时浏览和历史列表分页，API 每页最多 100 条。单 DB latest 和历史详情须单独测完整响应。仅出现截断、卡顿或版本错误时评估局部修正，保留筛选、总数、质量与时间。 |
| 兼容优先 · SMA | [目录](../../automation-world/semantic-mapping-agent/src-tauri/src/domain/http_mapping/catalog.rs) 只辅助选点。[现役 HTTP 映射](../../automation-world/semantic-mapping-agent/src-tauri/src/domain/http_mapping/mod.rs) 的[响应上限](../../automation-world/semantic-mapping-agent/src-tauri/src/infrastructure/http_mapping.rs)为 4 MiB。[回环组包](../../automation-world/semantic-mapping-agent/src-tauri/src/domain/acquisition.rs) 的点、映射、选择各 512 和正文 512 KiB 独立。C 要求完整读取、按 ID 选点和预览，旧回环超限明确拒绝。全量回环写出另审，不恢复[未注册命令](../../automation-world/semantic-mapping-agent/src-tauri/src/app.rs)。 |
| 仅兼容 | DS、共享 TIA 导入、FFS、v1 点表沿用既有定义。无需修改解析、布局、模拟策略或 FF 执行。PW C#、客户应用、部署代理配置不改。 |

## 3. C0 · r1 已批准的离线测量

**R02 夹具。** 仅用独立生成的匿名数据和公开合成夹具。分别构造 4564 字节回归组及 5052 字节等规模压力组，记录各自类型、宽度、空隙、末地址及独立预期清单。压力组使用第 1 节四类计数及 12 个满容量字符串，不复刻客户地址。两组均全启用。另设紧凑与稀疏、同组多 DB、跨段长串、短名与最长合法 UTF-8 名、可转义 ASCII 值、坏值原因和 LREAL 边界组。不可同时达到的极值分别测量。

**已知旧版负例（静态推导）。** 依[合成清单](../../automation-world/shared/tia-import-core/fixtures/synthetic778.tsv)第 3、5 列生成半开区间 [offset, offset + width)，按现有 segments 规则合并后得到 13 个连续区间。有效读取为 1 + 10 × 453 + 13 + 8 = 4552 字节，理论跨度为 4564 字节。各区间独立按 200 字节向上取整，合计 1 + 10 × 3 + 1 + 1 = **33 段**。即使单独放宽点数，仍超过旧版 32 段。新版须以此布局原样全启用为目标。此为源码与清单推导，尚无全量运行实测。

**R03 证据表。** 每组记录生成规则、输入摘要、代码版本、环境、命令和退出码。逐项区分现有代码实测、隔离模型估算、尚待联调验证。现有程序按旧限额拒绝后，用独立模型计算候选成本，不绕过产品校验。至少用合规 512 点对照校准模型。

| 项目 | 必交结果与判据 |
| --- | --- |
| 读取 | 列出实际区间、段数、总字节、最长段和跨段点。对照旧版 32/33 段和新版候选 40/41、48/49 段，分别测 200/201 字节切段和 6400/6401 字节。按实测段数给出 5 秒内允许的每段平均耗时及解码余量，模拟延迟和超时。理论 DB 长度除以 200 不能代替分段计划。 |
| 编码与本地存储 | 列出保守估算、实际序列化样本、整轮、manifest、配置上下文及 IPC 分块字节。核对[容量规则](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/README.zh-CN.md)中的四轮在途、journal、维护和 ACK 预留、停采与恢复阈值。给出指定周期、配额下每小时净增长及断网可缓冲时间，明列假设。 |
| 传输与平台 | 按最终 UTF-8 字节算请求、回执、历史 JSON、latest 批次、browse 单页、详情和消费 next 外层封装，计入转义、重复字段及最坏合法值。列出 SMA 接收余量、HTTP 入口和数据库待测项。离线模型不能证明 SQL 执行、吞吐或设备时限。 |

**R04 决策。** 候选新版本每 DB 1–1024 点，单请求最多 1048576 字节，新采集配置单独比较每组 40 和 48 段，保持 200 字节/段、6400 字节/组和整轮 5000 ms。按两组原样段数与模拟耗时选择能覆盖目标的最小可行候选，实测超时或两档均无法覆盖则停止并另审。不得跨空隙合并或修改旧版本。段数、点数、时限与各层字节须同时满足。正常 778 两组须能完整表达，1024 紧凑基准须可达，合法极端组合超预算时需在激活前给出确定的拒绝原因。若保守估算拒绝但实际可容纳，列出差额及安全上界依据。任一关键预算不满足或无可靠上界，记录具体阻塞和可行区间，停止推进该方案。C0 可交付有证据的不可行结论。不得为达标减少 778 点、缩短字符串、放宽旧合同或自行转分片。即使全部满足，也止于报告和新版本建议。

## 4. C1–C3 · 后续实现设计

**R05 C1 合同与接收。** 提议独立 POST `/api/v1/integration/plc-facts/v3/samples`，正文和回执均为 `contractVersion=plc-facts/v3`。保留原 POST `/api/v1/integration/plc-facts/samples` 和 `plc-facts/v2`。路径、版本、限额绑定，旧配置默认 v2。先支持读端和 PW，再显式开新写端。建议在新目标启用前只读核对服务公布的版本、点数和正文限额。协商超时、缺失、未知或不匹配时暂停该目标的新版派发并提示，保留原队列，重新只读核对通过后方可恢复，独立旧版绑定保持原行为，离线保存受容量控制，不试写探测、不自动降级。入口按流限制字节，超体积 413、非法点数或版本 422、身份冲突 409。旧服务缺路由视为不支持。

沿用现行实例、PLC、来源代次、有效期、租约和权限边界，不推导 DB 级授权。DAA 校验冻结清单和实际成员集合完全相等。PW 校验唯一点 ID、类型、质量、时间和请求身份。未取得独立配置清单时，PW 无法证明上游没有漏配。history、所有符合更新条件的 latest 及消费可见记录同事务提交，失败全回滚。保持逐点顺序和过期条件，迟到样本可入历史，不覆盖更新值。latest 可包含不同轮次的点，整轮核对使用历史详情。

**R06 C2 采集与队列。** 新能力通过明确的新配置标识绑定到采集轮和待发记录，和本地存储 schema 版本分开。读取缺段、坏头、超时保留受影响点及具体原因，上传按既有 bad 语义，禁止写入推测值。成员缺失、重复、清单不符或本地事务失败不得形成可投递样本。保留 REAL、LREAL 精度、可选舍入、时间语义及上海时区。冻结原目标、路径、合同、样本身份、sourceSeq、配置、正文和摘要，旧未冻结轮按原版本构造。未知结果原字节重试，沿用现有回执校验，HTTP 200、code 200、message 为 success，contractVersion、instanceId 和 sampleId 均匹配，status 为 committed 且 outcome 为 created 或 duplicate 才可确认。无效回执不得转为已确认。换号、换代、换目标不重写旧历史。存储不足停采，保护未确认记录，恢复后按原顺序规则补发。

**R07 C3 查询与消费。** options、latest、browse、history、详情及[授权 next](../../contracts/published/http-api/acquisition-consumers-v1/README.zh-CN.md)核对同一组身份、点数、质量和值。旧读取方无法安全接收时须显式拒绝或独立版本协商，禁止截断、跳过样本或推进未确认游标。保持历史分页和 endInclusive，详情按历史 ID 核对首、中、末点。SMA 用实际来源、稳定 ID 与同一快照预览，验证超过第 512 位的点、坏值与精度。普通映射不自动推送。

## 5. 验收矩阵与回退

| 编号 | 场景与通过条件 |
| --- | --- |
| AC01 · C0 | 独立复算两组 778 的构成、跨度、实际分段与各层字节。提供 0、1、512、513、778、1024、1025 点及两个正文上限各自减一、等于、加一的结果表。分开给出旧版实际判定与候选预期，未知项明确列出。 |
| AC02 · C0 | 按 R03 给出容量、时间及队列估算，指出首个不满足项、可行范围与待测风险。独立 Verification 复跑生成器并核算关键边界，确认正式源码和合同无变更。 |
| AC03 · C1 | 新旧双方四种组合。旧版 512 合规成功、513 拒绝。新版 513、两组 778、紧凑 1024 合规成功，0、1025、超字节及错版本无写入。重复原文只产生一次效果，异文冲突。 |
| AC04 · C2 | 合成 S7 正常轮逐点比对，测段延迟、整轮最大耗时与超时故障。断网、断电重开、回执丢失、配额不足、旧队列与新队列并存，核对重放原字节、无遗失或错误确认。 |
| AC05 · C3 | 隔离数据库并发读与事务中途故障均无半份可见。迟到、来源更换、授权失效、重复消费、浏览翻页与详情、SMA 实际预览按 R05–R07 核对。前后端双语错误可定位。 |

AC03–05 均为未来门槛。若候选变化须重新定版。回退时先停新写端，保留能读新历史和处理积压的版本，核清在途和未知回执后再切回原合规配置。禁止旧程序直接打开不兼容存储、删除积压、降版重编码或覆盖历史。迁移、分片重组、扩大读取范围和全量回环写出另立批准边界。

## 6. 写入许可、交接与审批

- 当前 PM 仅创建本文件。r1 精确获批后 Development 只写本任务 tasks.md、必要的匿名可复核脚本与汇总表（本目录 evidence/c0/）和仓库根 .local/ARCH-PLC-004/ 下的隔离临时产物。可读取第 2 节源码并在隔离目录运行无外部 I/O 的计算与序列化探针。禁止修改正式源码、在库测试、依赖、配置和合同。禁止客户材料、服务启动、数据库连接或写入、网络与设备 I/O、部署、发布及推送。
- Development 使用 aiis、project-governance、rust-runtime、backend-arch、interface-lineage-audit，涉及点表核对使用 plc-point-mapping。后续原生、界面、文案与索引按触达面使用 desktop-tauri、frontend-ui、i18n-workflow、code-document-indexer。交接附正式树 diff、命令、结果、限制和临时资源清单。fresh-context Verification 独立验证 AC01–02 后创建 checklist.md，Human Owner 仅就 C0 终验。验收后保留必要证据并清退本任务临时资源。
- 待定事项为新版本最终容量、协商入口、旧读端兼容方式、是否需存储迁移及隔离联调环境。PM 依据 C0 证据提交下一版精确路径和验收门槛，任何实质扩围重新批准。

**r1 · draft（历史）**　首次提交 C 阶段盘点及分期设计。尚未批准、实施或验证。建议批准语为「批准 aiis-ics-arch::ARCH-PLC-004 r1，仅执行 C0 离线容量测量，C1–C3 另审，D 不动」。

**r1 · owner_approved · 2026-12-21（Asia/Shanghai）**　Human Owner 原文「批准 ARCH-PLC-004 r1，先执行 C0，C1–C3 另审，D 先不动。」按本版原范围交接 Development，仅执行 C0 离线容量测量，验收限 AC01–02。C1–C3 另审，D 不动。尚未实施、独立验证或终验。

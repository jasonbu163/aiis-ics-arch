Task ID: ARCH-PLC-004
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Development for aiis-ics-arch::ARCH-PLC-004 r2 C1 first, C2 and C3 after respective independent QA gates
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 单 DB 超过 512 个启用点的整轮采集、可靠上报与完整消费
Owner: AIIS 采集链路（Automation World 与 Platform World）
Acceptance Chain Reference: r2 第五至七节，每版独立范围批准与终验
Related Task: aiis-ics-arch::ARCH-PLC-003, aiis-ics-arch::ARCH-ACQ-008, aiis-ics-arch::ARCH-ACQ-006

<a id="r2-draft"></a>

# ARCH-PLC-004 r2 · C1–C3 实施规格（owner_approved）

**Human Owner 已批准 r2 按 C1 → C2 → C3 分阶段执行，先交接 C1。** 各阶段遵循第五、六节独立验证门槛。真实环境迁移及 Docker 操作另审，D 不动。[r1 C0 终验](checklist.md#human-owner-最终验收)和 [r1 原文](#r1-c0) 保留供追溯。

## 一、交付目标与硬边界

**R2-01** 让 DAA 在显式选择新版时，按一个实例、PLC、来源代次、配置版本、组、DB 和轮次冻结全部启用点，形成一份本地样本和一个 POST。PW 原子接收，历史详情和授权消费能取回同一完整样本，SMA 能预览第 512 点以后的值。不同 DB 分别确认，同一 DB 不跨组、不分片、不拼前轮值。完整不代表各段读自同一物理瞬间。D 阶段、FF/FFS 执行及设备写入全部排除。

| 约束 | 既有 runtime 4 默认模式 / v2 | 显式新版模式 / v3 |
| --- | --- | --- |
| 每个有采集任务的 DB | 1–512 个启用点 | 1–1024 个启用点 |
| 每组所有 DB 合计 | ≤32 段 | ≤40 段 |
| 单段、组总量、整轮期限 | ≤200 B、≤6400 B、耗时严格小于 5000 ms | 同左 |
| 本地估算与实际编码 | ≤2 MiB/DB，≤4 MiB/轮（含清单） | 同左 |
| 单份 UTF-8 请求（含边界） | ≤524288 B | ≤1048576 B |

各限额同时满足才准入。保留旧运行时、整 PLC 4096 点/32 DB/8 组、地址确认、类型、字符串容量与资源门禁。零启用 DB 不生成空样本。不得靠缩短名称、跳点、读取空隙或延长时限过关。

[测量记录](tasks.md)与[原始结果](evidence/c0/result.json)是基线。公开回归 4564 B、有效 4552 B、33 段、10 个跨段点。匿名压力 5052 B、有效 5043 B、27 段、17 个跨段点。均为 34 BOOL、481 INT、251 REAL、12 STRING，压力组 12 个满长 STRING[254]。紧凑 1024 可表达，100 B 技术名组 1022 已超 2 MiB 估算。40 段每段 100 ms 加 500 ms 余量为 4500 ms，48 段为 5300 ms。前述均非现场保证。C0 的临时目录已清退，使用正式证据和独立夹具，禁止依赖缓存或修改 C0 探针配合新代码。

## 二、C1 · 先建立可回退的接收和存储能力

**R2-02 显式 schema-maintenance。** [历史模型](../../platform-world/backend-python/app/plc_facts/models/v2.py)没有写入合同字段，点数、摘要和来源类型都不能可靠反推版本。本版增加一条独立 Alembic revision，仅为 acq_plc_facts_history 增加可空 ingest_contract（VARCHAR(16)，ASCII 二进制排序，默认 NULL）。旧行与旧程序写入保留 NULL，表示未记录。新版服务写 v2、v3 时分别记录 plc-facts/v2、plc-facts/v3。重复请求不补写。未知非空值报不兼容。保持 points_json 数组、原文摘要、两组唯一键、事件触发器、latest 与消费表不变。禁止历史回填、清表或按点数猜版本。

仅在专属隔离 MySQL 8.4 演练。锁定实际单一前驱，预检库名、server UUID、上海时钟、停写窗口、现有九表、索引与守卫。检查新列缺失或精确匹配，冲突、中断和前驱漂移先停并保留诊断，不自动 stamp。验证空库安装和含合成历史的升级。先暂停相关进程并迁移，再启新版应用。[check_layout](../../platform-world/backend-python/app/plc_facts/crud/sync_v2_maintenance.py)按模型逐列核验，故新版代码不可先于扩列切换。缺列或错列时新版不宣告能力，依赖该结构的读写明确 503、无副作用，既有服务在原结构及扩列后仍须通过 v2 回归。同步维护清理字节估算和显式预检。无关迁移不得阻断日常访问，禁止按全库 revision 白名单运行。真实库迁移、切换与维护另批。

**R2-03 合同。** 保留原 POST `/api/v1/integration/plc-facts/samples`、旧版字段和错误。新增以下独立路由并通过模块 manifest 装配，发布到仓内独立的 plc-facts-v3 合同目录，含双语说明、严格 Schema、OpenAPI、正反向量、能力与回执。旧快照不改写。

- GET `/api/v1/integration/plc-facts/v3/capabilities` 为只读探测。成功时 HTTP 200、code 200、data 包含 contractVersion=plc-facts/v3、maxPoints=1024、maxBodyBytes=1048576 及下列 samplePath。仅就当前服务和结构就绪作答，不证明来源授权。DAA 在启动新版上报、重启、换目标或重联后首发前核对同一目标，禁止跨目标重定向。超时、失配、404、无效响应或后续路由失效均暂停该目标新版派发，显示原因并保留队列，重新核对成功才恢复。独立旧版可继续，禁止用 POST 探测或自动降版。
- POST `/api/v1/integration/plc-facts/v3/samples` 要求 contractVersion=plc-facts/v3。沿用 v2 点结构、时间、精度、质量、严格 JSON 和身份规则。流式累计原始字节，含无 Content-Length 的分块请求。超限 413，媒体错误 415，错版、非法点数或重复 ID 422。使用独立 plc_facts_v3 错误命名，沿用 v2 状态分类。普通 DAA 沿用当前开发入口和来源校验。v3 不接收消费者目标写或其专用请求头，不能绕开受保护目标、租约和服务授权。

**R2-04 原子性。** 沿用[现行事务](../../platform-world/backend-python/app/plc_facts/services/async_v2.py)的目标校验、登记匹配（plcId、instanceId、sourceGeneration）、来源类型、有效期和消费者目标约束。DB 号不构成独立授权。以原始请求字节计算摘要。跨版本共享 instanceId + sampleId 及 instanceId + plcId + dbNumber + sourceGeneration + sourceSeq 两个唯一域。有效期内同身份同原文且登记和事件复核通过才 duplicate，异文、换版复用身份或序列冲突 409。迟到合法样本可入历史，逐点 latest 仅按既有代次和序列规则推进。history、事件、流序号和应更新的 latest 同事务提交，故障回滚，提交结果不明返回可重试错误。不得逐批提交或仅凭行存在确认。DAA 对照配置清单证明齐全，PW 校验请求成员，不能凭正文判断上游漏配。

## 三、C2 · DAA 采集、离线保存与可靠重放

**R2-05 准入与调度。** 在 runtime 4 的采集组配置增加可选 uploadContract，省略即旧版，显式 plc-facts/v3 才启用新预算。旧 JSON 缺省字段不参与重新编码，旧配置、上下文、revision、摘要与点表交换保持原字节语义。未知标识禁止激活或派发。界面展示模式、总点数与启用数、段数、字节、超限原因和草稿/激活区别。按真实定义及合法最坏值、错误原因、UTF-8 转义、清单、身份和时间上界估算，保留现有保守门禁。不能证明可容纳则拒绝激活，实际编码再检。无需上报服务在线即可在容量允许时本地采集。

保持相邻或重叠区间合并、跨段拼接、单调时钟整轮期限和错过周期不追读。缺段、坏头、解码失败、到时未读保留对应点和细分原因，上传 bad、空值和原因。正常点不受污染。REAL/f32、LREAL/f64、负零、原读数和现有可选上传舍入分别核对。observedAt、轮次、保存、确认与界面刷新分离，日历时间按 Asia/Shanghai，接口和 SQLite 时间带 +08:00。启用集合与清单、DB 成员、摘要、序号和配置不一致时禁止形成可派发轮。整轮本地事务中途失败不得暴露部分样本。

**R2-06 旧队列。** 不改 SQLite 表或 schema 版本。[冻结记录](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/sample_upload.rs)复用 sample_uploads.contract、完整目标 URL、原正文及摘要，未组包轮按其不可变 configuration_contexts 与组标识确定合同。旧无标识轮仍走原路径，v1 历史只读。缺上下文或合同、路径、身份、正文冲突时隔离待处理，禁止用当前配置重算。保留旧自定义目标，v3 仅取已核对的同源固定路径。重开、校验、详情和 IPC 按真实合同处理。

现有来源确认只能对匹配来源且 prepared、attempt=0 的记录按合同重新绑定目标。不得给全部行套同一新版路径。已尝试记录自动重试固定原目标、身份、配置、序列和原字节。保留 unknown 的逐条显式重绑、原新 URL 审计与重复风险提示，新目标须同合同并重新核对，不跨目标承诺去重。inflight 异常重开按 unknown 对账。HTTP 200、code 200、message success、版本、实例和样本均匹配且 committed/created 或 committed/duplicate 才在同事务写回执和确认。无效回执、断连和未知提交保留原文。来源拒绝阻断对应来源，冲突、过期、超限进入可诊断处理，不清空积压。

**R2-07 容量。** 复核实际文件、journal、四轮在途、冻结正文、清单、配置、日志、维护与 ACK 预留。保持 80% 告警、90% 或预留不足停采、低于 70% 且健康及预留恢复才续采。保护 pending、unknown 和有引用轮。C0 的 1 GiB 高频模型两组 778 在 4/64 KiB 扇区约 156/14 秒，禁止据此承诺缓冲时长。实测记录周期、物理增量、首个阻断点和重开恢复结果。

## 四、C3 · 读取、消费和界面

**R2-08** 沿用 options、latest、latest/browse、history、history/{id} 和授权 next。历史详情、next 的样本通过显式可选查询参数 fullSample=true 请求新版响应，增加 ingestContract（含 NULL）。未声明支持时，v3 详情和 next 返回明确 409 full_sample_required，无游标推进。新增参数与错误使用新合同快照。已核实仅支持旧合同的服务仍走原 v2 查询和响应校验。旧服务忽略未知参数、缺少版本字段或能力未知时均不得推定已支持 v3。新版写入启用前必须切走旧版读服务，防止旧服务直接读取新版历史却不执行保护。

[整 DB latest](../../platform-world/backend-python/app/plc_facts/crud/async_v2.py) 按点跨轮累积，既有 v2 也可超过 512 项。原字段、返回全部有效点的语义和单点查询保持不变，不加 fullSample 门禁。沿用既有授权、PLC、DB、当前 instanceId、sourceGeneration 与逐点有效期过滤。历史可能按全样本最早到期时间先清退，不依赖关联历史判定版本或过滤 latest，不改清理周期。响应超出客户端预算时明确失败，支持分页浏览的调用方可显式改用 latest/browse，禁止静默截断或把跨页结果冒充同一轮。合同协商仅针对整份历史详情与 next，整轮核对使用历史 ID。

授权 next 保留既有租约、缺口检测、顺序与 pending 重放。目标写入仍限 plc-facts/v2。**消费客户端**在 pending 前根据自身映射实际组包并核对点数、映射、正文与目标能力。无法合法表达时报告阻断，不提交 pending、不发送、不 ack、不跳过事件。不得自动截取前 512。已 pending 不重组。PW 校验租约、目标、身份、提交摘要与实际写入，不能从摘要预判外部映射结果。用合成客户端验证此责任边界，不宣称已控制第三方实现。C3 不新增回环推送或 v3 目标写。

**R2-09** PW 采集页维持实时与历史筛选、每页最多 100、endInclusive、分页总数和详情全点可达。DAA 详情验证 3 MiB 内部预算、65536 B 上下文分块和多字节边界，失败明确提示。SMA 现役 Core 来源按需加读取参数，兼容旧来源和历史 ID，保留 4 MiB HTTP 映射响应预算。以稳定 pointId、同一快照、PLC 类型、质量、数字原文和版本在 sma_preview_mapping 核对首、中、末点。错误响应不发布成功快照。目录仅辅助选点，普通第三方 GET 不追加 Core 参数，不恢复退役命令，不扩回环。受影响界面、错误和使用说明中英对称。

## 五、可写范围与执行顺序

下列路径均相对仓库根，限本版直接涉及的文件和相邻专项测试。每阶段先记录精确文件、基线与既有差异。不可顺带改其他模块。

| 阶段 | 批准后 Development 可写 |
| --- | --- |
| C1 | contracts/published/http-api/ 下新增 plc-facts-v3/，plc-facts-v2/ 和 acquisition-consumers-v1/ 仅新增读取快照、更新双语入口。platform-world/backend-python/ 下 alembic/versions/ 一条新增迁移，app/plc_facts/ 的 manifest、api、schemas、models/v2.py、v2/v3 校验、crud、services，以及同属后端根的 scripts/plc_facts_maintenance/ 预检与说明及 tests/test_plc_facts*、tests/test_acquisition*。 |
| C2 | automation-world/data-acquisition-agent/ 下 src-tauri/src/ 的 domain、services、infrastructure/local_store、infrastructure/facts_http*、commands 与必要 IPC 注册，src/ 的 app/plc、app/collection、app/runtime、console、services、locales 和 tests/。仅配置准入、调度、采集样本、存储、上报及显示。 |
| C3 | 上述 PW 的查询与消费部分，platform-world/frontend-javascript/src/app/acquisition-data/ 及对应 tests/，automation-world/semantic-mapping-agent/ 下 src-tauri/src/ 的 contracts、domain、infrastructure、services、commands 中 acquisition、http_mapping 读取与预览部分，src/app/http-mapping/、src/locales/ 及对应 tests/。 |
| 共用 | 所触达模块的双语 README、USER_GUIDE、CODE_INDEX.md 和直接关联的双语合同索引。若 ARCH-BE-018 的 contracts/pw-api-index*.md 已生效，基于届时最新版本仅同步本接口双语目录项和相应计数，不覆盖并发编辑。本任务 tasks.md、evidence/r2/ 下匿名证据。临时工程、服务、隔离库文件、日志与构建统一在 .local/ARCH-PLC-004/r2/，DEV 与 QA 分离。 |

C1 完成迁移兼容、写入事务和旧读保护后，Development 按 AC03–04 自检并交接，fresh-context Verification 独立通过后才可进入已批准的 C2。C2 按 AC05–06 同样自检、交接、独立验证，通过后才可进入已批准的 C3。C3 交接后以新上下文验证 AC07 并回归 AC03–06。每次交接记录本阶段覆盖、差异与阻塞，失败退回原阶段，不提前宣告后续阶段通过。保留 C0 角色原文与证据，PM 仅维护 spec.md，Verification 仅维护 checklist.md 及独立证据。主协调同步索引。按触达面使用 aiis、project-governance、interface-lineage-audit、backend-arch、rust-runtime、plc-point-mapping、desktop-tauri、frontend-ui、i18n-workflow 和 code-document-indexer。遵循 uv、Cargo、pnpm 及现有锁文件。

只允许合成数据、专属临时 SQLite 和隔离 MySQL 8.4、仅本机回环的 S7 模拟与 HTTP 服务、隔离桌面 profile 和浏览器。记录进程、端口、库身份、路径及清退条件。不得复用用户库、真实配置、客户材料、现场设备或业务服务。Docker 创建、启动、构建、停止与资源清退须另获明确授权，未获批只能使用已授权的独占隔离资源或非 Docker 隔离实例。隔离条件不足标 blocked，不以 mock 替代 SQL 证据。禁止推送、发布、部署、代理改造、改依赖、DS/共享导入、C#、公共 UI、观测业务和 D 阶段改动。

## 六、验收与停止条件

| 编号 | 独立验收要求 |
| --- | --- |
| AC03 · C1 结构 | 从空库和旧结构分别演练，核对旧行 NULL、内容摘要与身份未变、旧程序 v2 仍可用、新程序缺列拒绝、错列阻断、迁移中断恢复及无关后继兼容。回归清理、登记、触发器及 observation_evidence.py 对 points_json 的读取。 |
| AC04 · C1 合同 | 用合成 HTTP 客户端覆盖新旧请求与新旧服务四组合，协商失败零试写。核对纯 v2 多轮累计超 512、混合贡献、旧代次、覆盖、历史先清退而点仍有效时 latest 完整返回，详情和 next 单独验证读保护。分别测试 0、1、512、513、两组 778、1024、1025 和两个正文上限各减一、等于、加一的真实 HTTP。覆盖分块、错误版本、非法值、来源换代、同文并发、异文冲突、迟到、过期、回执丢失、事件或 latest 写入故障。并发读只见提交前或完整提交后，记录真实 SQL 包、锁等待、事务耗时和回包大小。 |
| AC05 · C2 准入 | 两组 778 原布局与紧凑 1024 均经实际准入、合成 S7、正常全 good、本地保存、重开与派发。逐点核对集合及值。多 DB 同组分别确认。验证 32/33、40/41 段，200/201、6400/6401 B，长名 1021/1022 的估算边界、转义和最坏准入。分别记录 90/100/140 ms 模拟、整轮最大耗时、5000 ms 边界、跨段缺失和坏头。 |
| AC06 · C2 恢复 | 使用真实 DAA 上报入口重测协商四组合及失败零试写。旧配置摘要与旧未构造轮、v1 历史、v2/v3 混合积压、首次绑定与未知重绑、断网、进程异常重启、存储不足、非法回执及 ACK 恢复。对比正文摘要、URL、队列状态、真实物理用量与历史记录，证明不误确认、不遗失、不重复入账。 |
| AC07 · C3 联调 | 两组 778 和紧凑 1024 由真实 DAA worker 派发同轮冻结正文贯穿 PW HTTP、MySQL、详情、latest、browse、next 和 SMA 实际映射预览。核对稳定 ID、首中末值、质量、时间、来源、负零和 LREAL 专项。验证旧读取拒绝、无权访问、目标超限游标不动、旧 v2 合规流程不退化。中英文浏览器与原生 IPC 证据分别记录，禁止用组件测试冒充原生验证。 |

逐阶段保存命令、退出码、环境、差异、证据摘要和未覆盖项。正常目标组无法准入、预算失守、兼容或原子性失败时不得继续放量。需扩大路径、改表超出新增单列、修改限额或拆分样本时停止并回 PM 新版。回退先停新派发和采集，保留能读取新数据的服务与配置，核清在途、未知和待发后再切回合规旧模式。禁止降版重编码、删队列或把含新版组的 profile 交旧程序。数据库默认保留增量列，存在版本记录时拒绝删列降级。真实环境可用性、迁移、现场时延和部署均不属于本版验收。

## 七、r2 审批记录

**r2 · owner_approved · 2026-12-21（Asia/Shanghai）**　Human Owner 原文「好的，批准 ARCH-PLC-004 r2，按 C1–C3 分阶段执行，包含单列迁移脚本和隔离库验证，真实环境迁移另审，D 先不动。」批准稿 SHA-256 为 `dca5bcf738bd6621797ad8723c8e65440519fbbf94d543970d94fe2bc47fabbf`。按原范围交接 Development 执行 C1，AC03–04 独立通过后进入 C2，AC05–06 独立通过后进入 C3。Docker 操作未经授权。实施、独立验证与 Human Owner 终验待后续记录。

**r2 · draft（历史）** 本次仅起草，未实施、未验证。建议批准语为「批准 aiis-ics-arch::ARCH-PLC-004 r2，按 C1 → C2 → C3 分阶段执行，含 C1 单列 Alembic 迁移代码与任务专用隔离库演练、合成回环和独立验证。真实环境迁移、Docker 操作另批，D 不动。」也可分批批准。首批措辞为「批准 ARCH-PLC-004 r2 仅 C1，含单列 Alembic 迁移代码、专用隔离库演练和 AC03–04 独立验证」。后续分别使用「批准 ARCH-PLC-004 r2 C2 及 AC05–06 独立验证」和「批准 ARCH-PLC-004 r2 C3 及 AC07 与全链回归」。部分批准时停在对应阶段 QA 交接，后续须另获批准。QA 通过后仍待 Human Owner 终验。

---

<a id="r1-c0"></a>

## r1 C0 已验收 · 原规格与批准历史

原件 SHA-256 为 `7ccc5b43810c8dc68ca6bde1ba066fea6161eb7a5b45e107575a1fd0edf829af`。在仓库根执行 `git show 02791c4:plans/ARCH-PLC-004-full-db-acquisition/spec.md` 可取回含原头部的完整字节。以下保留 r1 正文，历史提案不授权 r2。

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

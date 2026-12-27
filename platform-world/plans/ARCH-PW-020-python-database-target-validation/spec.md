Task ID: ARCH-PW-020
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner → Development，按 r2 §5–8 实施并定向离线验证后交独立 QA。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 日常数据库目标配置简化
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018

# Python 主连接与模块目标校验简化

当前已批准 [r2](#r2-review)。§1–4 保留未批准的 r1 原文，原稿 SHA-256 为 `e3b203739f62f44cf3704885102468407e4f75e1f2d7016fba5c8047fbfdfc6c`。

Owner 要求「重点看看 UUID 和重复目标配置有没有必要，先给我看看，不要扩大测试范围。」本稿独立于 018，四模块读取恢复继续使用现行配置，不依赖本稿。仅离线核对源码，未查真实配置或数据库。

## 1. 建议

主连接仍只配一处。纯观测展示只需要启用开关和授权范围。已有目标保护的 PLC 与能耗路径共享一份预期身份，日常环境变量建议只需填写 `PW_TARGET_JSON={"serverUuid":"<预先核准的实例 UUID>","schema":"<预期业务库名>"}`。兼容原四字段格式。无需新文件、逐模块 UUID 或存储类型开关。

**保留一份独立的 UUID 和库名。** 端口和库名可被新实例复用，UUID 可发现同名换实例。一个实例也能承载多个库，若直接从连接串推导预期库名，同实例选错库就失去独立拦截。两者都不能证明业务数据正确或代替账号授权。拒绝把首次连到的实例自动当作预期目标。重建实例后由操作者核准一次新身份，原有缓存随进程重启刷新。

## 2. 源码依据与边界

以下路径均相对 `platform-world/backend-python/`。

| 场景 | 当前行为 | r1 处理 |
| --- | --- | --- |
| 主连接 | `settings.py`、`database/engine.py` 用 MYSQL_HOST、PORT、USER、PASSWORD、DATABASE（均带 MYSQL_ 前缀）生成异步和同步 URL，测试库有独立选择。目标 JSON 不建连接 | 不改引擎、登录、测试库、连接池或全局启动条件 |
| 过程监控、设备状态 | `app/equipment_observation/profile.py` 的 get_profile 在环境路径先解析目标和 OBSERVATION_SCOPES_JSON，剔除 alias，普通展示只要求目标为对象。`api/routes.py` 和 `services/reads.py` 的设备选项、卡片、历史、曲线按用户和设备取数 | 仅确认不消费目标的纯读路径独立加载范围。涉及 PLC 任务证据、能耗或写入的复用调用保持原路径 |
| 能耗 | `services/energy_reads.py` 经 energy_meters.effective_profile，另有公共读取、仪表管理和写入。`services/guard.py` 的 verify_energy_target 在当前会话比对 @@server_uuid 与 DATABASE() | 保留原有读写身份核对和仪表范围。旧 probe_target 中的全库 revision 限制不引入日常路径 |
| PLC 浏览与来源管理 | `app/plc_facts/v2_config.py` 强制 alias、serverUuid、schema、schemaRevision。`crud/sync_v2_maintenance.py` 的 read_target_now、runtime_target_now 实际核对身份、版本、时钟和相应结构，显式维护 target_now 才锁定精确全库 revision | 日常环境允许省掉别名和诊断版本，不删实例比对、来源登记或按操作检查。别名和版本仍供旧格式及维护使用 |
| 管理与采集写入 | 观测指标、槽位管理走管理员和 admin_scope，普通观测登记写入走 registered_ingest，不能假设均已逐事务核 UUID。PLC 来源变更、样本和消费写入另走各自检查，能耗登记写入有身份比对 | 管理和写入不得改走纯读入口。保留现有配置前提、授权、来源、幂等、事务、时钟及防误写检查。业务 target 如 latest/history 与数据库身份分开处理 |

## 3. 拟实施范围及验收

1. **R1 / AC01** 仅放宽 PLC 日常环境目标为完整两字段或原四字段。复用现有校验，旧格式仍按原规则验证。能耗沿用已有两字段能力。缺失身份、错 UUID、同实例错库、重复键或无效值在原受保护路径继续拒绝，不回退其他库。不得填造 alias 或 revision，不新增全库探测。
2. **R2 / AC02** 仅对已确认不引用目标的观测普通展示解开环境目标解析依赖，保留原范围解析、开关、角色、设备、仪表、来源和时间规则。缺少目标仍可按授权查询，缺范围、禁用、越权仍拒绝或按原语义返回空集合。纯读结果不得作为管理、写入或证据路径的已验证配置，不共享不完整的缓存。
3. **R3 / AC03** 显式 PLC_FACTS_V2_PROFILE_FILE、OBSERVATION_PROFILE_FILE 仍分别优先，文件缺失或非法时不得退回环境。旧文件格式、维护、迁移、报工等独立采用凭据及其精确核验不动。只在现有后端双语 README 说明配置及切库影响。

拟允许修改 `app/plc_facts/v2_config.py`、`app/equipment_observation/profile.py`、其 `api/routes.py` 的上述纯读调用、对应现有离线单测及后端双语 README。若发现消费者必须依赖旧字段或读写无法隔离，保留原保护并回 PM。禁止改业务 SQL、权限、API、部署、真实配置、数据库、设备、前端或 C#。

## 4. 风险、回退与交接

纯观测展示仍依赖主连接选库，误配同结构库可能读到错误数据。此次仅去掉该路径原本未用于比对的配置依赖。高风险路径继续要求独立身份。若 Owner 希望连受保护路径的重复库名也删除，须另评估同实例多库的防错措施。回退时先恢复原四字段配置及旧读取前提，再回退本任务代码，数据库无变更。

待 Owner 明确批准 ARCH-PW-020 r1 后，Development 按 backend-arch 和 project-governance 执行，仅以现有离线合成配置和模拟会话定向覆盖 AC01–03，不做页面、实库、Docker 或采集联调。交接后 fresh-context Verification 独立复核差异和定向证据，再交 Owner 终验。未批准前仅有本文，无临时资源。

<a id="r2-review"></a>

## 5. r2 日常开发只配一套连接 · 已批准

Human Owner 原话「可以，那就按你的建议让 PM 出一版 ARCH-PW-020 r2，日常开发尽量只用一套 MYSQL_* 配置，UUID 只在确实有必要的场景保留，去掉重复的目标配置。先给我看看方案，暂不实施。」

建议保留原 `.env` 和 `uv run run.py`。开发者只在 `MYSQL_HOST/PORT/USER/PASSWORD/DATABASE`（各带 MYSQL_ 前缀）指定主库。四组日常展示无需再填 `PW_TARGET_JSON`、alias、UUID 或 revision。模块开关和设备、仪表等授权范围仍按现有要求配置。无需新环境文件、存储模式或自动识别数据库。018 现有绑定可原样使用，本任务不替用户删除它。

## 6. 按用途处理，无 UUID 时不连带开放写入

仅限 [run.py](../../backend-python/run.py) 启动的回环监听、非测试 MySQL 源码开发服务。由该入口明确传递开发上下文（可用专用应用工厂），默认严格。不得从 DEBUG、日志变量、请求参数、数据库主机名或缺失目标猜测运行环境。其他入口、部署、制品和测试库保持原规则。下表路径相对 `platform-world/backend-python/app/`。

| 用途 | 源码依据与 r2 行为 |
| --- | --- |
| 普通业务读写 | `../settings.py` 与 `../database/engine.py` 已从主连接选库。登录、计划等照旧按账号、角色、动作权限和事务执行，不增加 UUID、逐连接探测或全库 revision 要求。 |
| 日常展示 | 过程监控与设备状态的选项、任务、卡片和历史曲线走 `equipment_observation/api/routes.py → services/reads.py`。能耗消费页用到的表计、指标、曲线组、样本与汇总走 `energy_profile → energy_meters.effective_profile` 等。采集浏览走 `plc_facts/api/v2.py:read_profile → crud/async_v2.read_now → read_target_now`。仅这些浏览及必要依赖可在无显式目标时使用当前主库。原有身份查询仍核实际 DATABASE() 与生效 MYSQL_DATABASE 相符，保留版本、时钟和按操作结构检查。纯观测不新增身份查询。 |
| 模块管理、证据和自动写入 | 指标与槽位管理、来源变更、任务证据、外部集成、登记上报、PLC 样本及消费等均不得借用浏览配置。无目标时继续拒绝需要目标的路径，包括能力声明，不出现可写假象。能耗上报和 PLC 运行写入保留独立 UUID 与预期库名比对。普通观测 `services/registered_ingest.py` 目前核来源及槽位，未比对实例，建议在其事务首次写入之前复用已有身份比较，缺 UUID 拒绝。原本仅依赖角色或范围的人工管理沿用原入口及其原有配置要求，不给所有普通写入追加 UUID。 |
| 维护与迁移 | `plc_facts/crud/sync_v2_maintenance.py:target_now` 保留独立目标、精确 revision 与必要锁。来源导入、迁移、报工的专用凭据和校验原样保留。 |

**实现边界。** 两模块的 `get_profile` 均有缓存且开关覆盖读写。只为上述展示入口拆出明确的读取调用，严格路径默认不变。不得把空目标写进全局缓存、在共享校验中遇缺值直接成功、按 GET 一概放宽，或把浏览结果传给证据、管理和上报。能耗的 `require_energy_target`、`verify_energy_target` 与 PLC 的 `check_target` 均被复用，只有明确的浏览调用可按主库核对。来源登记、幂等、设备角色、库内表计覆盖、数据时限、动作授权、事务及原有拒绝语义照旧。PLC 历史文件的 readScopes 不替代现行 HTTP 权限。模块关闭仍拒绝，配置不会自动启动采集。

## 7. 兼容、冲突及取舍

- 无对应档案且环境目标未设或空字符串时，才可采用上述展示规则。显式目标继续生效，原四字段兼容，观测原有两字段身份格式保留。高风险操作复用同一份独立目标，不另设模块 UUID。PLC 环境身份可简写为 `serverUuid` 与 `schema` 两字段，仅用于不消费 alias 或 revision 的运行调用。禁止补造字段、自动信任首连值或从主连接反填独立预期库名。
- `OBSERVATION_PROFILE_FILE` 与 `PLC_FACTS_V2_PROFILE_FILE` 按模块各自优先。保留路径、私有只读挂载及原格式校验。PLC 运行文件仍为仅含 target 的四字段绑定，观测文件仍含整份范围。被覆盖的环境目标不合并、不兜底。档案坏、重复键、活动目标非法或残缺均在对应路径报未就绪。显式身份在受保护及本次简化展示路径与主库或实连不符则拒绝，两个生效来源冲突不得拼接或自动换库。旧观测仅对象占位不能充当身份，需移除空占位或提供完整身份。既有仅占位的自动上报须先补齐绑定，作为本次明确兼容变化。
- 不配独立身份时，换实例同名库或把 MYSQL_DATABASE 本身配错且账号有权访问，都可能读到错误数据。UUID 单独也发现不了同实例选错库。日常建议沿用仅授权目标库的应用账号，存在多库或需防换实例时保留独立 UUID **和**库名。切库前停端核目标，改后重启刷新缓存，不连失败备用库。回退先恢复原四字段及原范围，再回退本次代码。

## 8. 最小交付与批准边界

拟限 Python 的 run.py 开发入口、两模块现有配置加载、上述 API 及其必要的服务和身份校验调用、登记上报事务前核验、现有定向单测和后端双语 README。业务 SQL、授权规则、公开 API 合同、维护逻辑、真实配置、部署、前端与 C# 均不改。不能隔离调用或需超出上述范围时回 PM。

1. **AC01** 以合成设置及模拟会话核四组展示在无目标时可走主库，缺范围、禁用、越权或实际库名不符仍受原保护。普通读写和非开发入口无新增放宽。
2. **AC02** 同进程先浏览再上报，覆盖观测、能耗和 PLC 严格分支，缺身份、错 UUID 或同实例错库在写入前拒绝，正确绑定仍执行既有授权检查。确认维护分支未用浏览规则。
3. **AC03** 离线核旧环境及档案优先、显式错误不降级、双语说明与调用差异。复用现有单测，不跑完整矩阵。

待 Owner 明确批准 ARCH-PW-020 r2 后，由 Development 按 backend-arch、project-governance 交付，fresh-context Verification 独立复核后交 Owner 终验。不启动服务、Docker、设备或真实数据库，不做联调或迁移。当前仅有待审规格，无临时资源。

## 9. r2 批准记录

送审稿 SHA-256 为 `7ce608856d04b7b82208b329425875229ebe54e9b6641eef39bf28f68ef84d5b`。§5–8 范围不变。

Human Owner 原话「批准 ARCH-PW-020 r2，按你的建议推进，控制好测试范围，只做离线验证。现有的 database-only 和真实 .env 不要动，C# 暂缓，完成后提交独立 QA。」

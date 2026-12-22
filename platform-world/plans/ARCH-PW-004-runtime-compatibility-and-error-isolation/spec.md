Task ID: ARCH-PW-004
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-PW-004 r1 阶段 A+B-Docker，交 Development 按 §6 执行
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Python 运行时数据库兼容与 PW 双前端异常隔离
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Depends On: None
Related Task: ARCH-OBS-008, ARCH-ACQ-003, ARCH-FE-015, ARCH-FE-016, ARCH-DOC-004

# Python 数据库依赖与 JS、TS 异常处理统一整改方案

## 1. 审阅结论

建议先隔离采集六个 GET，修正共享请求的错误信息丢失，并在 TS、JS 采集三页落实同一套恢复规则。其余页面按风险另批。**r1 不迁移数据库、不修改 C#、不切换服务。** 现有 3307 开发库及在用进程全程排除，C# 可独立继续开发，无需等待本单。

前情记录中，历史表缺少 `ingest_contract` 时，来源列表和选项也报 503，迁移后恢复。主会话另在现有两版界面观察到登录、实时、历史、完整详情与来源读取成功。这里只用于说明症状与恢复，未重新查库，不据此判定所有结构兼容或本单通过。以下为当前工作树静态盘点，路径分别相对 `platform-world/backend-python/` 和两前端的 `src/`。判断依据是装配、实际调用和读取字段；代码存在、菜单可见和目标环境已启用分别记录。

问题有三类。采集把写入和消费的完整先决条件施加给独立浏览，直接扩大故障面。部分旧代码仍要求全库版本精确匹配，但当前路由没有走到这些判断。两版前端均通过 HTTP 访问业务，无法凭 503 判断缺哪一列，当前有些入口丢失业务错误码、把不可用与空结果混在一起，或把提交结果未知显示为失败。

## 2. Python 盘点

`main.py → core/registrar.py:create_app → app/router.py → app/module_registry.py`。显式挂载认证、用户与控制授权，普通模块只纳入启用 manifest 的 routers。按 `app/*/` 源包逐项查 manifest、API 引用、模型及服务，并在 app、common、core、database、配置和 projection 中交叉查全库版本、目标身份、结构探测和提交错误。下表共 21 包，包含 17 个 manifest（13 启用、4 禁用）、2 个显式入口、2 个无 manifest 目录。启用按源码默认配置计，权限、采用开关仍可限制访问。

`database/engine.py`、`session_async.py`、`session_sync.py` 提供共用连接与会话。配置、引擎、模块导入、权限装配失败可能影响全站；`core/registrar.py:76–99` 生命周期退出释放引擎，health 只报进程信息。未发现启动要求全库固定 head。共用连接池耗尽、认证数据不可用或目标库整体离线无法靠拆业务查询解决。不得将 health 当成表就绪证明，不能为可选模块加入启动全库扫描。

| 包与入口（相对 app，默认启用除注明外） | 数据依赖、故障范围与处置 |
|---|---|
| user，显式 auth_router/users_router | `user/api/routes.py` 登录、当前用户和用户管理。账号、状态和权限是跨模块入口，查询失败不能授予权限或伪装凭证失效。保留鉴权。 |
| control_agent，显式 | `control_agent/api/routes.py:34–91` 权限、令牌签发和核验，使用用户身份和会话。保留拒绝策略，不做离线放行。 |
| system | `system/api/routes.py:34–147` 字典主从表和权限。区分类型不存在、无条目与查询异常。前端用户页另走用户 API。 |
| project | `project/api/routes.py:27–58` 项目列表、详情、新建及汇总。仅按项目查询依赖判定，统计异常不可冒充零。 |
| task | `task/services/async_fields.py:147–204` 共享及本地字段、版本与使用约束。configRevision 防并发覆盖，保留 409 和 `task.commit_unknown` 语义。 |
| plan | `plan/manifest.py` 依赖 task，模型引用 performance。`plan/api/routes.py` 管理与集成路径均须保护任务键、配置、关联及事务。模型引用不等于每个读取都查实绩。 |
| performance | `performance/manifest.py` 依赖 task、plan，挂 `api/routes.py`，含 upsert 与按任务读。保留关联、幂等和写冲突检查，旧 adoption 见下。 |
| plc_facts | `plc_facts/api/{v2,source_registry,consumption}.py`。来源、历史、实时、消费共用检查，当前优先整改见 §4。 |
| equipment_observation | `services/{reads,registered_ingest,write_sources}.py` 使用 current_clock，登记、观测、配置各有业务依赖。能源读写及统计经 verify_energy_target 校验 UUID 与库名。保留身份、来源与提交未知保护。 |
| energy | `energy/api/routes.py` 仅装配 energy_pricing 两组路由。单价及适用时间与上行能源观测依赖分开，计价缺项不得默认为零价。 |
| maintenance | `maintenance/api/records.py:71` 读取配置时按需容忍未迁移类型表。`services/async_type_configs.py:10–28` 指定缺表分支可返回 []，普通管理路径报 NOT_READY，其他 DB 错误重抛。保留有限兼容，后续区分可选项缺失与真实空集。 |
| auxiliary | manifest 仅模型、权限等兼容声明，model_requires maintenance，无独立路由。不要为辅助菜单加库检查。 |
| scheduling | manifest 默认 enabled，`api/security.py:adopted` 另验 SCHEDULING_ADOPTED。未采用 503 与结构异常分开，排班版本、冻结和重放约束保留。 |
| quality | `quality/api/{results,routes}.py` 结果、字段配置和其他质量查询。`services/results.py:45` 配置 revision 防覆盖，`api/results.py:100` 提交未知，保留冲突与核对路径。 |
| schema_maintenance | `schema_maintenance/services/async_schema.py` 反射现有表，initialize / upgrade 按 metadata 补缺失整表。属显式管理，不用于请求自愈，也不能替代 Alembic。 |
| aiis_demo、hr | 两个 manifest 均禁用，有 router 声明但不参加普通路由挂载。重新启用前逐个复核表及权限。 |
| dashboard、reports | 两个 manifest 均禁用且 routers 为空。前者模型依赖 plan，后者依赖 maintenance、plan、performance。仅记录模型关联。 |
| equipment、monitor | 两个目录无 manifest，未见 app/router.py 显式挂载。当前设备和过程页不能据同名目录推断后端入口。 |

### 全库 revision 命中复核

- `plc_facts/v2_config.py` 保留旧字段供诊断和格式兼容。`crud/sync_v2_maintenance.py:107–124` 中 runtime_target_now 查身份、时钟及结构，另一个 target_now 才对维护 revision 加锁校验。后者由同步维护、来源导入等显式操作使用。此次故障属于依赖过宽。
- `equipment_observation/services/guard.py:13–33` 的 probe_target 经 _verified_clock 查全库版本、profile.REVISIONS 及完整登记布局。未找到活动 API 调用该函数。不要误连同名 `plc_facts/services/observation_evidence.py:probe_target`，后者走采集运行时检查，是独立导出边界。当前观测读写用的 current_clock 和 verify_energy_target 不执行该白名单。
- `performance/api/integration.py → integration_config.py → common/integration/storage.py:43–80 → performance/crud/{async,sync}_integration.py` 保留 adoption 白名单、单行版本读取和精确比较。普通 manifest 只挂 `performance/api/routes.py`，未发现该旧 integration router 被转挂。不要更改在用实绩 API 或复活旧匿名入口。上述两组旧路径在接回前应以实际必需字段、约束、目标身份和业务配置替代全库版本判断，并新增调用级反例。
- 显式 Alembic、维护脚本、迁移测试用的 revision 断言照旧。现有配置不应随无关迁移更新。未发现其他活动普通模块普遍按全库 revision 拒绝请求的依据；这不证明所有 SQL 在任意结构下都可执行。

## 3. 两版前端盘点

分别从 `router/index.{js,ts}`、`app/moduleRegistry.{js,ts}`、各包 manifest 查路由与 import。两树均有 13 个 manifest，以下合并列相同路径，扩展名分别取 js、ts。页面按登录态、pageId、管理员及采用开关可达。两端均无直接查库路径。`api/mockMode` 的诊断开关显式选一路，真实请求失败不得切换 mock。

| 路径或组件 | 现状、风险及统一目标 |
|---|---|
| `utils/request:35–100` 和 `components/common/pwFeedback` | 二进制及无 code 正常响应直通，成功信封取 data。HTTP 200 业务失败重建 Error 只带 code，丢 errorCode 等。HTTP 异常保留 Axios 形状，503 无专门分支，默认可能直显 message 或网络错误，原始错误进控制台。TS `types/api.ts:apiFailure` 只做类型收窄，不能补回丢失信息。 |
| `pages/login`、`api/auth`、`store/user`、`router/index` | 独立 Axios 和业务解包。首入 refreshSession 确认 401 清会话，临时失败不据此授予能力。登录拒绝留本页，不能把 403、503、断网处理为退出。多个客户端各管 401，有重复跳转风险。 |
| `app/system/views/user`、`system/api/user` | system/user 使用独立 Axios 与 401 分支。后续对齐权限、密码与保存异常，禁止把凭证写入诊断。 |
| `app/acquisition-data/api/index`、`composables/useAcquisitionScope`、`views/{realtime,history}/index.vue` | 静默请求，选项先行，实时走 latest/browse，历史有列表和 fullSample 详情。已有序号隔离和重试，requestStatus 只分 403 与其他；详情区分 404、409。getLatest 存在不代表列表使用它。 |
| `acquisition-data/views/sources/index.vue:6–21,156–171,237–305` | 来源读失败仍渲染空表或旧行，新增仍可点。编辑冲突有独立分支，保存 commit_outcome_unknown 映射 saveFailed，删除部分未知会重读。应限制依赖操作并区分未确认和被拒绝。 |
| `plan`、`performance` 各 list、shared-fields、local-fields | 两版共用本树 `plan/components/TaskPage.vue:304,371` 以及字段页，静默请求，列表或详情与配置 Promise.all。保留配置依赖，分清 409、字段错误和未知提交。`performance/api/transform` 另建客户端，不能以历史 split、efficiency 文件推断现行菜单。 |
| `maintenance/manifest`、`api/records` | auxiliary/stop、maintenance/faults、log 共用记录组件，另有 fields、types。配置请求局部静默，须防共用提示与表单重复，以及类型不可用时误作空选项。 |
| `quality/views/results/QualityList.vue`、`quality/api/index` | list、local-fields 走局部请求。新增直接 axios.post，保留草稿并在页面处理 401、createUnknown。control/:id 兼容跳回列表，spc 的 data/stats 并发。后续对齐未知结果与局部恢复，保留草稿特例。 |
| `equipment/views/observations/{cards,admin,data}.vue` | production-parameters、drive、temperature、cleaning 共用 cards，存在定时刷新。管理并发取组、定义、卡片和槽位，数据页使用 RecordList。区分依赖失败、过期值、测点质量和空采样。 |
| `monitor/views/observations/{curves,admin,data}.vue` | temperature、drive、cleaning 共用 curves，管理并发取曲线和指标，数据页共用记录展示。静默 API 需局部错误、迟到保护和轮询去重。 |
| `energy/views/{consumption,price,data,admin}.vue` | monitor/consumption、auxiliary/price 与 energy/observations 两页。pricing、observations 局部静默，现价、历史、定义与曲线有并发加载。独立面板可恢复，缺必要计价数据不能展示完整总额。 |
| `scheduling/manifest`、`views/{RecordsPage,RecordDialog}.vue`、`auxiliary/manifest` | VITE_SCHEDULING_ADOPTED 控制 scheduling 重定向及 calendar、records、config，auxiliary/shift 是隐藏 LegacyEntry。配置和班组并发，保留未采用、冲突与失效版本提示。 |
| dashboard、aiis_demo | manifest 禁用，首页旧实现和示例不计在线页面。 |

主会话补充观察（整改前，非 QA）。用 Playwright/Chrome 在两端分别拦截指定列表 GET 返回模拟 503，均停留原路由，实时和历史显示“查询失败，请重试。”且可重试。来源显示“加载来源失败，请重试。”，同时仍有空表占位，新增和刷新可点。解除拦截后实时、历史、来源分别显示 13、20、4 行，后续用户页可用。完整详情曾显示 5 点。数量仅是现场快照，不作固定断言；未模拟真实库损坏。

## 4. r1 的 Python 变更合同

当前 `plc_facts/services/{async_v2,async_source_registry}.py → crud/async_v2.py:target_now → crud/sync_v2_maintenance.py:runtime_target_now` 在同一事务经 check_target 和 check_layout 检查三个主表及六个消费表（流、事件、消费者、投递、操作、激活），包括 InnoDB、列型、空值、排序规则、主键、唯一约束和 ready 行。所有调用者共用该判断，导致读登记也依赖历史列和消费启用。

仅下列 **六条 GET** 改用按操作限定的读取依赖。路径省略 `/api/v1`。R 为 acq_plc_source_registry，H 为 acq_plc_facts_history，L 为 acq_plc_facts_latest。保留 get_profile、原鉴权与查询校验、MySQL 方言和 8.4、server UUID、库名、数据库时钟与 +08:00 校验。不要用服务器时间兜底。保留必要键、字段类型、比较语义与来源代次保护，不要求无关列或消费激活；优先沿用真实查询及必要的局部约束检查，不引入全站预检、跨库缓存或客户端选择检查强度。

| GET | 必须依赖和成功语义 | 单独缺 H.ingest_contract |
|---|---|---|
| /admin/acquisition-sources | 现有 active admin + R，按 `crud/async_source_registry.py:source,page` 返回登记及版本、分页 | 正常 |
| /acquisition-data/options | `crud/async_v2.py:93–110`，view=history 只读未过期 H 的 PLC、DB；默认分支保留 H 关联 R 和 L 按实例、代次关联 R 的 union。任一必需分支失败不能悄悄只返回另一半 | 两分支正常 |
| /acquisition-data/latest | R 的当前来源与范围 + L，保留单点过滤、过期及来源类型 | 正常 |
| /acquisition-data/latest/browse | R + L，保留 matching_scope、检索、排序、分页与总数 | 正常 |
| /acquisition-data/history | H 的摘要列、有效期及 points_json 计数，见 `crud/async_v2.py:140–161`。不依赖当前登记。保留最近 50、时间窗口和分页 | 正常 |
| /acquisition-data/history/{id} | H 的完整内容，包括 ingest_contract；`services/async_v2.py:202–220` 校验版本、fullSample、过期和不存在语义 | 503，不猜协议，不伪造空点 |

保留现有成功、拒绝信封及公开错误码。依赖不可用返回既有 503（plc_facts_v2.not_ready 或 acquisition_sources.not_ready），没有记录才走原空集或 404，已知非法请求、范围、样本版本冲突仍走各自错误。内部按操作、失败阶段、脱敏原因记诊断，区分配置、身份、时钟、结构、查询异常和未知异常，证据不足标未知。不得在浏览器或普通响应暴露 SQL、库名、UUID、堆栈、凭证或样本。保持现有封装，不把所有 DBAPIError 定性为缺列。

**不放宽的调用方**包括 v3 capabilities（虽为 GET，声明写入能力）、v2/v3 samples、来源 POST/PATCH（含删除和接管）、消费租约/投递/确认、观测证据及显式维护。维持原完整检查、激活、作用域、防重、事务、锁、回执及提交前后区分。来源 `generation_exists` 实际还查 H、L，不随来源列表一起缩小。读取成功不承诺可写，缺列或未激活继续拒绝相关写入。维护仍锁定明确 revision，禁止自动补表、补列、篡改版本号或读旧表兜底。

## 5. 统一异常合同与本轮界限

`core/registrar.py:41–65` 的 BusinessException 使用 HTTP 200 和业务 code、errorCode，通用异常可能为 HTTP 500 并带调试 detail。采集 V2Route、RegistryRoute 等另有真实 HTTP 错误。兼容这些形状，不修改公开 API。

1. 两树独立实现相同的错误识别规则。保留 HTTP status、业务 code、errorCode（兼容 error_code）、现有页面所需的安全字段/原因和请求阶段，保留老调用方读取 code、response.status、response.data 的语义。识别 Axios 取消、超时、断网与无效信封。不要把传输错误字符串当 HTTP 数字。无 code 的合法普通响应、blob、arraybuffer 和正常解包不变。已知采集信封缺必要字段不能当成功。保持静默标志，仅一处负责可见提示。共享层移除完整错误对象输出，公共兜底只使用国际化安全文案，无直接回显 detail、原始 message、请求头和请求体。
2. 登录请求交原页面；非登录的确认 401 沿用原会话失效路径，同批仅一次跳转。403 或采集范围拒绝保留登录，清除无权数据，提示检查权限或范围。404、409、422 依业务上下文展示不存在、冲突或字段错误。503 或已知 not_ready 提示依赖暂不可用，未采用按明确业务码识别。500、离线、超时和未知异常分别给安全指引。取消、过期响应不覆盖较新状态。独立 auth、system、质量新增客户端本轮仅验证兼容，不改各自认证和草稿合同。
3. 采集三页细分加载、成功空集、失败和恢复。选项失败不展示“无 PLC”，不发无范围的替代查询。详情失败保留列表；同一条件下重试失败的 GET，保留仍有效的筛选、分页和选择，范围变化重新校验。首载失败隐藏空表，刷新失败若保留旧值须明显标“上次成功数据”，禁止把刷新时间当采集时间。来源列表加载中或失败时禁用新增及依赖行的编辑、接管、删除、复制与提交，仍可在失败后刷新；保留允许保留的草稿。成功重读并核对当前版本后再恢复。冲突时不可自动覆盖。两端保持原布局及中英文对称。
4. 已发出的来源写请求收到 commit_outcome_unknown、断连、超时或无法确定提交的响应时，优先提示“提交结果未确认，请先查询来源登记”。保留原输入，阻止直接重复提交，提供只读核对，按 PLC、实例、代次、来源类型及版本或删除后的实际状态判断；单页未找到不等于删除成功，不能确认则保持未知供人工核对。服务端明确拒绝与提交未知分开。已收到成功回执但刷新失败只提示刷新失败并保留成功结论。禁止自动重放、换端补写、降级到 mock 或把异常转成空成功。
5. 全站后续遵循同一原则。独立面板分别显示状态，存在依赖的配置和数据作为一组失败；轮询故障不反复弹窗，恢复清理过期标识。现场值质量差、无数据、过期和查询失败各自表达。本轮仅共享层及采集页实施，其他页面保持接口兼容。

### 后续清单（不随 r1 批准）

| 优先级和范围 | 后续独立验收 |
|---|---|
| P1 会话和系统用户、质量直接新增、task/plan/performance、维保和排班写入 | 复用同一分类用例，逐端注入并发 401、403、业务 503、409、422、提交未知和成功后刷新失败；只清应失效的会话，字段可定位，草稿不丢，无第二次提交。核对维保可选类型缺表、排班未采用。 |
| P1 设备、过程和能源观测管理、列表、轮询及价格 | 单个依赖不可用时独立面板仍可用，依赖它的配置不可提交，历史值标记过期，不造零价、零能耗或正常测点；恢复、切页和迟到响应不污染界面。 |
| P2 其他查询、SPC 与旧路径复用前治理 | 对照 §2、§3 的每个真实入口做缺依赖和恢复测试。旧 probe/adoption 在拟重启时先证明新 head、旧配置、目标身份和业务约束兼容；禁用模块不在本单激活。 |
| 持续规则 | 后续变更业务表时在对应迁移任务复核受影响操作和共库兼容。C# 仅由独立任务按同一外部合同复现与验证。 |

## 6. 分阶段批准与允许修改范围

- 已批准 A+B-Docker。A 包含正式源码与无库验证。先 Python + TS，再让 JS 以相同用例复现，使用本地模拟 HTTP 和测试替身，分端记录。B 在同一 A 候选上按已批准的 B-Docker 方式进行临时隔离 MySQL 实证。仅 A 完成时明确标记数据库行为待证，不能报完整通过。
- A 先核对在用 Vite HMR 和 Python reload 的监听范围。在仓库根 `.local/ARCH-PW-004/` 内避开监听的独立候选副本编写和验证，禁止链接回受监听源码、导入真实配置或写入在用构建目录。正式整合只在已确认不会影响在用服务的窗口进行，不能自行暂停监听、停止或重启用户进程。合入前复核并行差异，合入后比对已验候选、入口和构建来源。如果没有安全窗口，保留候选或完整补丁并标明待整合，不宣称已交付正式树。
- A 允许修改 `backend-python/app/plc_facts/` 下 `crud/{async_v2,sync_v2_maintenance,async_source_registry}.py`、`services/{async_v2,async_source_registry}.py`、`api/{v2,source_registry}.py` 的上述读取路径及必要诊断；允许相邻一个专用读检查文件。仅增加或调整 `backend-python/{tests,tests_mysql}/` 对应采集兼容用例。不得改模型、迁移、锁文件、全局异常、认证、数据库配置或其他模块。
- A 两前端只改各自 `src/utils/request.{js,ts}`、必要的同目录错误分类文件、TS `src/types/api.ts`、`src/app/acquisition-data/` 下现用 API、composables、三页和详情组件、locales、`src/locales/{zh-CN,en-US}/common.json` 和各树 tests 对应用例。禁止改 manifest、权限、代理、端口、打包配置及依赖。按需同步采集模块、双前端对应双语 README；仅新增源码结构时更新所属 CODE_INDEX。其余索引由主会话按治理机械同步。
- B 只运行测试，使用任务独占、无外部网络依赖的临时 MySQL 8.4 实例和合成夹具。显式指定独立目录、回环端口、随机库名和账号，先核验任务所有权和连接参数，再允许夹具建表、构造结构差异和仅本实例内的 DML。不得读取真实 .env、沿用默认 DSN、探测 3307、拷贝开发数据或操作现有服务。独立测试进程和浏览器仅指向本单临时地址，身份不符立即停止。B 默认采用任务独占的本机原生实例，只有明确批准 B-Docker 才可改用下述容器。两种方式择一，若获批方式不可用则记录 B 阻塞。真实 Alembic、在用服务写入或切换均另批。
- 可选 B-Docker 仅使用本地已有的 `mysql:8.4.6` 镜像，核验并记录镜像 ID，禁止拉取、构建、外联或操作既有实例。Development 与独立 Verification 各一轮，每轮仅准新建、启动、停止并定向清退一个本任务专属临时容器及其独占新卷和隔离内部网络。只发布 127.0.0.1 上独立空闲端口，避开 3307 和全部在用端口。不挂载既有数据目录、卷或网络，不复用任何在用资源，禁止全局清理。登记两轮各自的资源标识、所有权、端口及状态，完成该轮后停止所属容器，终验并持久化证据后逐项删除和核对本单容器、卷、网络与端口释放情况。未获该选项授权不做 Docker 操作。
- 全程禁止连接、迁移、备份、清空或重启共享开发库，禁止影响 8000、5190、5191 或其他既有服务。C# 源码、任务、配置、进程、联调、共库互写、AW、PLC、部署、发布、Git 推送均不在本单。若正式树有并行改动，保留他人差异，遇重叠时先核对交付候选，不能覆盖。

## 7. 验收与证据

| 编号 | 执行方式及可判定结果 |
|---|---|
| A1 范围和调用图 | 记录候选基线及 diff，复查 §2 装配与 §4 六条调用。以替身记录读取依赖，逐条断言无全库 revision、无消费读或跨域扫描。反证 capabilities、写入、消费、证据和维护仍走原保护。错误不产生业务写入。 |
| A2 Python | 用项目 uv、锁环境及纯合成配置运行聚焦 pytest，覆盖 §4 两种 options、所有 GET、已知 403/404/409/422、身份/时钟错误、异常脱敏、回执与未知结果，验证 API 形状和成功基线。禁止执行会默认连接现有实例的脚本。 |
| A3 JS、TS 共用输入分开执行 | 两树各跑 pnpm test:modules、显式新增测试及 pnpm build（TS 含 typecheck）。分别注入 HTTP 200+业务 401/503/errorCode、真实 401/403/404/409/422/500/503、断网、超时、取消、畸形体、正常信封、二进制与无 code 正常体。断言分类、旧字段、静默/单提示、无敏感日志、会话和导航正确，单侧通过不得替代另一侧。 |
| A4 浏览器 | 两树各用隔离构建和模拟 API，先正常再逐个拦截 options 两分支、实时列表、历史列表、详情、来源。分别测试首载、刷新、乱序、切页和恢复。验证 §5、成功空集、旧值标识、重试与禁用，错误期间可去其他获权页。用登录、系统用户、任务列表、维保、质量和观测代表请求回归全局/静默/独立客户端；检查中英文及控制台。 |
| A5 来源写 | 仅模拟新增、接管、删除，覆盖 409、明确未就绪、提交未知、发送后断连和成功后重读失败。每次显式提交最多一笔写；点击核对仅 GET。记录草稿、按钮、提示、版本和未能确认时的状态。 |
| B1 最小故障矩阵 | 用非空合成数据先核对基准结果。相同配置仅推进无关全库 revision、添加兼容列或普通索引，原六读和受保护写保持基准。独立构造缺 ingest_contract，按 §4 逐行验证，含 fullSample，v3 capabilities 与受影响写入拒绝且无新增事实、回执或消费副作用。补回正常夹具后无配置变更即可恢复。 |
| B2 依赖与反例 | 分别去掉 R、H、L、消费表或关闭 ready。缺 R 时历史独立可读，缺 H 时来源和直接实时查询正常、默认 options 失败，缺 L 时历史和来源正常、默认 options 失败。消费不可用时六读正常，原受保护路径仍拒绝。破坏实际必需列、来源键、时钟或目标身份均须相应拒绝；过期、跨代、越权不得泄漏，历史与实时范围不串。显式维护仍拒绝错误 revision。 |
| B3 独立复核 | Development 与 fresh-context Verification 分别对同一候选使用各自隔离夹具，记录 SQL 依赖证据、HTTP 结果、负例前后行数或快照、恢复结果和资源清单。模拟结果不能替代 MySQL 证据。 |

## 8. 风险、回退与交接

主要风险为缩小依赖时误放行写入、共享错误形状影响旧页面、旧请求覆盖新状态、并行开发覆盖已验候选。遇到放宽鉴权、错误写入、重复提交、敏感信息泄露或目标不明，立即停止相关阶段，保留脱敏证据。按候选差异仅撤销本单改动，分别恢复后端读取和两端请求/页面基线，重跑成功与拒绝用例。无共享库回滚。回退会恢复九表联动失败的旧风险，故障未修复前不得承诺恢复可用。范围、风险、验收或允许文件实质变化须回 PM 新 revision。

获批后 Development 使用 backend-arch、frontend-ui、i18n-workflow，按需 interface-lineage-audit、code-document-indexer；在 tasks.md 记录确切批准、命令与退出码、正式树整合、分端结果、未验证项和 developer_handoff。fresh-context Verification 读取完整现有 bundle 与交接差异，独立执行获批阶段并在 checklist.md 记录结论，最终验收归 Human Owner。除获批的 Docker 专属资源外，所有临时资源位于仓库根 `.local/ARCH-PW-004/`，交接列明保留原因和清理触发条件；终验后仅清退本单资源。PM 未创建测试环境。

### 范围批准历史

Human Owner 在当前会话明确批准 ARCH-PW-004 r1 阶段 A+B-Docker，原文如下。

> 批准 ARCH-PW-004 r1 阶段 A+B-Docker，允许开发和独立验证分别使用本地已有 MySQL 镜像创建任务专属隔离环境，验证完成并验收后清理，不影响现有开发库和运行服务。

按 §6 执行。关于 JS 改接 C# 的询问不在本单批准范围内。最终验收待 Human Owner 确认。

Task ID: ARCH-BE-022
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-022 r2 QA1 两项返工已整合，交 fresh-context Verification QA2 独立复核 R01–R05
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 全量公开操作与联调依赖核对

Human Owner 已批准本单 [spec.md](spec.md) r2，含批准记录 SHA-256 768482cf679b5d8aca7fd29c23c20d3f173f87c8035a4771051eea6657c5e5bc。唯一正式增量为本 tasks.md，已整合，未提交。以下三位数字均为 spec 第 4 节 PW 行号，证据 operations.csv 的 row_id PW001–PW240 与其一一对应。反向证据 reverse.csv 用 JS01–JS34。未把候选计为迁移完成。

## R01 与 R05 集合

本地 HEAD 73643694d1ea3593cb93cd471f38ada4eb8f2008 加工作树。git status --short 和 git diff 核对涉及面，Python 目录变化在 README/PLAN，JS src 无差异。C# 含 Program、csproj、Configuration、Logging、launchSettings、测试与文档等既有调整（含未跟踪 ConfigurationSources.cs 和 StartupAddressTests.cs），以工作树为准。contracts 两版接入指南增加 v3 的先迁历史列、读端升级、能力协商与整 DB 限额，另有目录和 demands 文档改动。未覆盖并行修改。

以大写方法和完整路径为键，导出 182 路径、240 唯一键、240 唯一 operationId。与 PW001–240 双向差集空，原主 Tag、operationId、行号、批次、JS 主候选及 C# 标记均无须改动。54 主组中 20 组为后缀 - Integration，51 项，另 189 项。双语 contracts/pw-api-index 的 54 组计数和 51 个集成三元组各自一致。**两版 Service 示例 GET /api/v1/ 未导出**，应定位 PW212 GET / 或 PW213 GET /health。其余各 53 个示例命中对应组。该文档差异待另批处理，不增列路径。常规全量依据实际导出与 spec，索引只给示例。018 的 238/49 加 013、015，不能据此认定 PLC-004 已部署。

## R02 C# 对照

backend-csharp/Program.cs 经 ModuleRegistry.Validate、Plan ModuleManifest 开关和 FastEndpoints Filter 装配，app/Plan/Endpoints 下 ListPlansEndpoint、GetPlanEndpoint、CreatePlanEndpoint 均 AllowAnonymous。154、156 同路但 PlanQueryIn 使用 coilNo 等筛选，缺少 Python 的任务权限及时间查询合同。独有 POST /api/v1/plans 是创建，Persistence/PlanEntityConfiguration 的 plans.coil_no 唯一，不能替代 backend-python/app/plan/api/routes.py 与 services/async_workflow.py 按 plan_main.task_no 的 157、160 upsert。213 仅 status=alive，不证明库就绪。其余 001–153、155、157–212、214–240 共 237 缺失。文档中间件不计业务。独立隔离或退役学习切片另批，正式入口须实测匿名与绕过均被拒绝。

## R03 JS 两向追踪

frontend-javascript/src/config/api.js 的 VITE_API_BASE_URL 缺省 /api/v1。扫描 src 的 request、axios、fetch 及 method/url 对象，核 utils/request.js、独立 auth/user/transform 客户端及 quality 的 axios.post。按方法和分段匹配，模板与拼接变量仅在 JS 比较时归一为单段，不让静态 mapping-records 命中 {id}。展开 scheduling 的 prefix 和四个 helper、pricing 的 base、dashboard 的 BASE_URL、两域 sourcePath、equipment 三段绑定、maintenance/records.js 中 stop-records、fault-logs、maintenance-logs（映射 logs）各五方法及 typeConfigPath。energy/views/consumption.vue 的 request 是本地调度。api/mockMode.js 的 callApi 在 VITE_FRONTEND_MOCK_ENABLED=true 走 mock，直接 request 不由该函数切换。未读运行配置，未证明实际流量。

152 个常规键有封装。另 37 个常规键无匹配，分别为 001–007、019–021、023、030、033、036、044、068、072、131、135、137–139、149、155、161–164、181、197、198、203、209–213。全部 51 个 Integration 无匹配。148、150 除当前 app/performance/api/index.js 外，performance.js 也有同路 GET，合计仍按键计一次。下表列已追到的页面或调用点，其余封装只认静态候选。无页面证据项用独立客户端验证。

反向 34 键均无公开匹配。以下相对 /api/v1，花括号代表一段变量。

- JS03–11 dashboard/api/index.js 的 GET /dashboard/{固定后缀}，后缀为 downtime-analysis、energy-consumption、oee-analysis、production-status、production-trend、quality-distribution、recent-plans、stats、temperature-trend。home/index.vue 有调用，manifest 禁用且 routes 为空。
- JS01、13–15、17、29、33 performance/api/performance.js 的 DELETE 和 PUT /performances/{id}、POST /performances、GET /performances/{id}/process-data 及 GET /performances/mapping-records、其 /{id} 和 /{id}/process-data。http 分支的 PUT 与普通分支同键。
- JS12、27、28 transform.js 的 GET /performance-transforms/{id}、POST /performance-transforms/merge 和 /split（同前缀）。JS16、30 lineage.js 的 GET /performances/{id}/lineage-summary、POST /performances/{id}/effective-weight。
- JS02、20–23、32、34 split.js 的 GET 与 POST /splits、GET /splits/parent-coils、GET/PUT/DELETE /splits/{id}、GET /splits/{id}/generate-split-no。JS18、19、31 print.js 的 GET /print/data/{id}、GET /print/list、POST /print/submit。JS24–26 efficiency.js 的 GET /statistics/efficiency、/statistics/oee、/statistics/overview。
- 旧 SplitMergeActionDialog、split、print、efficiency 视图仍有从 performance/api 导入旧符号的代码。当前 index.js 未转出上述旧文件，manifest 只挂列表与字段页，未见可达的旧接口调用链。mock 或旧组件符号不能证明服务存在。去留另审，不补端点。

## R04 非公开行为

对照双语 pw-api-standard、pw-api-integration-guide、索引和 Python app 各域路由。以下省略 /api/v1，I/ 表示 integration/。隔离 app.routes 排除文档后有 41 条隐藏方法路径。别名按后继核验成功及错误路径，不预设都返回成功。

- GET I/plans/by-task/{taskNo} → 159，GET I/performances/by-task/{taskNo} → 152，GET I/quality → 172，GET I/quality/by-task/{taskNo} → 173，POST I/quality/upsert → 174，GET quality/results/by-task/{taskNo} → 169。
- I/energy 下 GET latest、samples、task-usage 与 POST registered-samples → 052、053、054、056，后继加 consumption 层。
- sys-dict 与 sys-dict-items 各集合 GET/POST、各 /{id} PUT/DELETE，另 GET sys-dict/type/{dict_type} → 214–222 同方法对应 system/dictionaries、system/dictionary-items。
- stop-records、fault-logs、maintenance-logs 各集合 GET/POST、/{id} GET/PUT/DELETE → maintenance 下 stop-records、fault-logs、logs。I/maintenance/maintenance-logs 集合 GET/POST 和 /{id} GET → I/maintenance/logs 同方法。
- task/http.py retired 固定 410 task.endpoint_retired，POST I/plans/dispatch/claim、I/plans/dispatch/report、plans/{id}/actions/{action}、performances/{id}/actions/supplement-plan。无同义动作替换，任务读写按 154–160、148–153 重审。
- 指南另列已移除方法。404 的 GET I/metric-definitions → 144，POST I/equipment/latest-snapshots 和 POST I/monitor/history-samples → 147 分 latest/history，GET I/energy/metric-definitions → 042。405 的 POST I/energy/consumption/samples 与 POST I/energy/samples → 056。相应 GET 前者公开后者隐藏。上述状态按路由与合同，未发请求。

## R05 后续联调准入

每行计数为总数 / Integration / JS。网页指独立端口隔离浏览器，获批切换后才用 5190，关闭 mock。客户端指同域无页面、机器与集成操作使用隔离客户端和合成数据。各批先锁定版本与行号，保留脱敏请求响应、页面路由和网络、C# 日志、拒绝与过期、数据回查、差异和回退证据。Integration 仅在模块采用和可信网络前提下免用户 Token，逐项落实登记与租约。常规按 core/deps.py、task/http.py 核 legacy 与 actions，不能由 Tag 推断。

|批与行号|计数|页面、调用方与依赖、阻塞及专项证据|
|---|---|---|
|A 229、232–234|4/0/4|先另批 023 隔离登录页，store/user.js 调 232 login、229 me、233 logout。layouts/MainLayout.vue:634 → store/user.js:117 → api/auth.js:85 菜单无 body 退出，仅撤销本次 access，须核服务端拒绝重放，清缓存不足为证。页面无自动续期。客户端另验 234 refresh 与带 body 退出，正常换发及无 body 退出后原有效 refresh 仍可复用，过期、已撤销、无效、错类型或用户不可用时拒绝。同用户合法 refresh 随 body 一并撤销。backend-python/app/user/api/v1/auth.py:89、179 未见退出核对 refresh 归属，023 要求异用户拒绝并保护他人会话，属后续独立验证项。核 capabilities 与越权，正式库账号和撤销持久化另批，阻塞切换。|
|B 154–160、223–228|13/4/8|先任务字段再 Plan。shared/local-fields、TaskFieldEditor 与列表 TaskPage，load 并行 223+154，详情 156+223，157 按 taskNo 写后回查，155 及集成由客户端验。先具备同号实绩模型锁查、字段使用及历史派工核验能力，详见下文 B。配置版本冲突、权限与匿名退出均须验证。|
|C 148–153|6/2/3|实绩列表复用 TaskPage，依赖 B 字段与补计划 upsertPlan。客户端联查 149、152、159，分验 151 人工编辑保持状态并拒绝状态输入、153 集成缺省 running 可重开 completed，以及部分更新和重复提交。|
|D 161–164、212–222、230–231、235–240|23/0/17|个人资料密码、用户和字典管理网页，项目与服务用客户端。仅实际需要的用户、项目、字典按原号提前，当前 TaskPage 初载未见其为直接前置。核角色、密码失效、探针与 212 示例偏差。|
|E 177–208|32/6/22|ConfigPage、CalendarPage 调 getCalendar、RecordsPage，先采用开关 SCHEDULING_ADOPTED 与版本班组，再验跨日生效和记录回查。客户端验六项集成及未封装开关。|
|F 165–176|12/4/8|local-fields、QualityList 调 getQualityResult、spc 调 getSPCStats，先字段与 taskNo，再验启用 items、新增和编辑结果、统计与客户端回查。|
|G 091–129|39/19/20|TypesPage、FieldsPage 先行，RecordsPage 调 readRecords，客户端核三类日志新增查重、按线和任务查询，配置集成只读，防重复新增。|
|H 001–018|18/3/8|sources、realtime、history 调 getHistoryDetail。DAA 模拟客户端先登记，014 v2 至多 512 点，013 是 PLC 能力探测，015 v3 需历史 ingest_contract、读端升级、同源就绪，1–1024 点且原文不超 1048576 字节，不接受消费者目标。001–007 服务 Bearer 按消费者、PLC/DB、操作授权，租约、pending、committed 后 ack，503 查状态、410 停止。009 历史详情与 002 授权 next 命中 ingest_contract=plc-facts/v3 且 fullSample 省略或 false 才触发 409 full_sample_required，next 不推进游标，无事件返回 empty。见 backend-python/app/plc_facts/api/v2.py:209、api/consumption.py:125、services/async_v2.py:216、services/async_consumption.py:256。|
|I 066–090、130–147|43/4/32|设备 cards 与监视 curves、admin/data 网页，客户端 144 免 Token 发现，147 仍须登记 sourceKey 和 target，验快照覆盖、历史追加及任务查询。|
|J 022–065|44/9/30|price、consumption 调 energySamples/energySummary、data、admin。客户端 042 免 Token 发现，056 核来源、表计、组与冲突，定价独立，验窗口和等价重发。|
|K 019–021|3/0/0|无页面，隔离模拟代理。019 control-agent-read、021 control-agent、020 gate token 验证，核范围及失效，禁现场动作。|
|L 209–211|3/0/0|无页面，特权维护客户端另批。先验目标身份、权限、备份恢复演练，再评估初始化与升级，禁自动迁移。|

各域按实际表约束、幂等、分页、缺省/null、错误、英文 Tag 和 operationId 验证，不锁全库 revision。上海 +08:00，查询 %2B，区分事件和保存时间。仅 154、148、168、008 GET 可 endInclusive=true，默认半开，验整秒与后一微秒、同起止和倒序。计划实绩默认非法区间空页，质量采集 422，闭区间倒序均 422。

JS 与 TS 的 vite.config 默认分别 5190 → localhost:8000、5191 → 127.0.0.1:8000。未检查当前进程。仅在 A 正式授权、独立库身份、必要 D 依赖、B 的实绩锁查与字段历史保护、同号及无同号写后回查、隔离读写和越权拒绝均获证后另批 JS VITE_PROXY_TARGET=http://127.0.0.1:18108 整体 /api 切换。TS 留 Python，禁止回落、共库、双写及未知结果自动重试。切换前记代理和服务归属，切换与回退均销毁会话、隔离重登，不沿用 token/userInfo。错目标、越权或读写异常停写，恢复原代理并核服务日志和同页复测，单独核账不回灌。C 后另排 Docker 和 Windows，不作为切换前提。

### B 提前的数据依赖与 C 写入验收

以下源码相对 platform-world/backend-python/app。F-R2-QA1-001 的前置条件适用于 B 和 5190 切换。plan/manifest.py:7 依赖 task 及 performance 模型，performance/manifest.py 反向依赖 task、plan。须在独立 C# 库证明等价数据能力，不提前开放 C 的 PW148–153 HTTP，不恢复派工，不共库或执行迁移。

- PW157、160 均走 plan/services/async_workflow.py:31–66。按配置、同 taskNo 计划、实绩顺序锁查，实绩为空仍须完成锁查询。用隔离夹具分别验无实绩、有同号实绩和计划已存在，查 155/159 及库内两侧结果。新计划未指定状态时分别取 new 或实绩状态，显式状态优先，更新省略则保持。task/domain.py:164 的已知 targetKey 不一致返回 409，计划新建未提供目标不会自动复制实绩目标。backfillExisting 仅允许有实绩无计划，补齐启用且允许同步、请求未传的共享槽，保留显式值。其余组合拒绝，验证冲突或失败不留部分写入，成功核 record_use。
- PW224–226 见 task/services/async_fields.py:27–31、216–338。锁核配置修订、版本连续性、定义数和字段身份（作用域、槽、名、类型和单位），先查 FieldConfigUse，必要时核主体版本、槽值、更新时间和使用凭据。共享查 plan_main、performance_main、plan_dispatch_attempts，本地查对应主体及派工。已有引用或无法证明未用均须拒绝，核 FIELD_IN_USE 409、修订冲突 409、身份不存在 404。批量含失败项不得部分发布，历史表不可查询不得按空表放行。验未使用成功与失败后版本、字段、使用记录及审计。动作退役仍保留历史保护。
- F-R2-QA1-002 见 performance/api/routes.py:30–37、54–61，performance/schemas/workflow.py:11–20，task/schemas/workflow.py 和 performance/services/async_workflow.py:44–79。PW151 按 performance 权限人工编辑已有实绩，合法输入无记录 404。ManualEdit 继承禁止额外字段的 Upsert，显式 productionStatus 拒绝，省略时保持实绩与计划原状态，允许的共享字段仍可能同步。PW153 才用 PerformanceUpsert，在 exclude_unset 后显式补回状态，新增和更新省略均为 running，可将 completed 重开并同步已有计划。显式合法状态按传值，未传备注、起止时间和未涉及槽保持，观察时间另按 observedAt 或字段上报规则核对。
- C 同样锁配置、计划、实绩，验同号目标冲突、创建时订单快照、部分更新及重复提交。plan/services/async_workflow.py 的 sync_plan 仅同步启用且允许同步的共享变更，状态仅集成同步。核 planSync、149/152 与 155/159 双侧回查，无计划 skipped/no_plan，计划写失败须事务回滚。网页补计划另走 157，不能借 151 绕过计划写授权。
- 授权另核 task/http.py:99、task/api/routes.py、plan/api/routes.py。223 按模块授权，224–227 仅 admin，157 限 admin/supervisor 且核 plan 权限，分别测 legacy/actions。H 016–018 见 plc_facts/api/source_registry.py，L 209–211 见 schema_maintenance/api/routes.py，均查活动管理员。I 和 J 的用量共用 equipment_observation/manifest.py 及 api/routes.py，先验有效 profile 和相应目标，042、144 发现仍核登记条件，勿把定价当作用量授权。

## DEV self-check 与交接

仓根 T=.local/ARCH-BE-022/dev-r2（运行时绝对路径），P=platform-world/backend-python。git rev-parse HEAD、git status --short、shasum -a256、rg 源码定位均完成。P 下 git ls-files -z '*.py' pyproject.toml uv.lock 经 tar 复制至 T/src，未复制 .env。V=$PWD/$P/.venv T=$T sh $T/run 最终退出 0。env -i 仅保留 PATH，加隔离 HOME、TMPDIR、UV_CACHE_DIR、UV_PROJECT_ENVIRONMENT 指向项目既有虚拟环境及合成必填值（invalid.invalid:1、假账号、/api/v1）。uv run --offline --frozen --no-sync --no-env-file python -B export022.py，在导入 core.registrar 前用审计钩子阻断 socket 连接、解析、绑定、SQLite 和子进程，create_app(testing=True).openapi() 与 routes 枚举，无 lifespan。64 个已装分发包名称版本均在 uv.lock。未启动服务或连接网络、数据库和设备。

python3 $T/check.py 首轮严格示例查找退出 1 揭示 Service 差异，改为输出示例差集并保留全量与双语集合断言，最终退出 0。audit_manifest.json 记录 CSV 列、行数及边界。SHA-256 如下。

- uv.lock a68795ba2d73c2b704a207c0f4b9a2a2d88b3f740b80fc9363d9d86f82ac0cf3
- openapi.json 45c11593727527a695bbd837206d9bceb68dfb79f102cb772ab2592a67e0d2f2
- operations.csv 39d936a9adf7a33d446f9048fd78568c17d493f894c45f2b01e995c30ea8c1f7
- reverse.csv 995e500ab2877d8e7a576818fdeb2f085be86e604b7115dcbc29c98a4f878c92

git diff --check -- platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory 退出 0（未跟踪文件另查），test -f 对唯一链接 spec.md 退出 0。请独立重算集合、动态路径、隐藏行为和依赖，特别复查 Service 示例、旧页面引用与认证提前项。仅清单交接，未实施 023、编译、运行联调、切换或发布，目标环境兼容性未证。无运行回滚项。未回收资源，暂留仓根 .local/ARCH-BE-022/dev-r2/ 隔离副本、脚本、缓存、日志及证据供复核，终验且证据不再需要后定向回收。未动原 review。

### QA1 返工交接

原 developer_handoff 为 r2 正式工作树 tasks.md SHA-256 700f2e1b95aecde7d8929057e059c2db74334f0327b85606994f2c9de8067436。QA1 checklist.md SHA-256 2a04dcf96fd6dd91b515cac6cd97eb794c08e3fecea0327a2f1e8e294be55390 记录 qa_failed。仅本文件补齐 F-R2-QA1-001、002 及相关准入条件。shasum -a256 核原交接与 QA1，rg、sed、cat 复读上述 manifest、路由、模型和服务，python3 -B 静态断言批次行、编号、锁查和状态分支，均退出 0。公开集合、原始导出和 CSV 未变，未重新运行服务或访问数据库。交新上下文 QA2 独立复验，未获终验。无新增或回收资源，原 dev-r2/ 仍按上述条件保留。

Task ID: ARCH-BE-022
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-BE-022 r2 清单与联调依赖，交协调者同步索引和定向清退
Workflow Mode: STD
Execution Mode: agent_team_same_session

# QA1 独立验证 · 2026-12-22 Asia/Shanghai

**qa_failed**。R01–R04 通过，R05 的集合通过，联调依赖未通过。没有环境阻塞。正式树中的 [r2 规格](spec.md) 和 [开发交接](tasks.md) 均未改动。验证仅涵盖迁移清单与联调条件，未执行 023、实现迁移或切换。Human Owner 尚未终验。

## 退回事项

1. **F-R2-QA1-001 · R05 · B 缺少 5190 切换前的实绩数据依赖。** [开发交接 B、C 与切换条件](tasks.md#r05-后续联调准入) 第 56–57、70 行列了 B 的字段、页面与权限、C 对 B 的依赖，漏了反向的模型与读写约束。[Plan manifest](../../backend-python/app/plan/manifest.py) 第 7 行声明 requires task 和 model_requires performance。[upsert_plan](../../backend-python/app/plan/services/async_workflow.py) 第 31–55 行在 PW157、160 每次写入时都按 taskNo 锁查 Performance，即使没有同号记录也要能完成查询。有同号实绩时涉及目标一致性、初始状态继承与 backfillExisting 补建。另见 [字段历史校验](../../backend-python/app/task/services/async_fields.py) 第 27–31、220–247、273–288、300–338 行。PW224–226 删除按作用域及使用证据走历史核对，共享字段可查 plan_main、performance_main、plan_dispatch_attempts，本地字段查对应主体和派工。派工动作退役没有取消历史保护。若 B 只验证计划和字段本身，会漏掉写入与删除的前提。
   - 复验要求为在 B 和切换条件中明确提前验证的等价数据能力、同号与无同号的写后回查、历史引用及无法证明未使用时的拒绝。保留 C 的 HTTP 行号与分批顺序，无需提前开放实绩接口、恢复派工、共库或执行迁移。
2. **F-R2-QA1-002 · R05 · C 的两种写入须分列预期。** tasks.md 第 57 行把 PW151、153 与缺省状态重开合写，未限定适用方法。[实绩路由](../../backend-python/app/performance/api/routes.py) 第 30–37、54–61 行及 [输入模型](../../backend-python/app/performance/schemas/workflow.py) 第 11–20 行显示，PW151 使用 ManualEdit，基类 [Upsert](../../backend-python/app/task/schemas/workflow.py) 禁止额外字段且不含 productionStatus。它只编辑已有实绩，缺失记录 404，省略状态不重开，显式传状态应拒绝。只有 PW153 集成上报在更新时也补 running，可能重开 completed 并同步已有计划。见 [实绩服务](../../backend-python/app/performance/services/async_workflow.py) 第 44–79 行。复验须能区分两个输入合同、状态预期与计划回查。

以上要求仅涉及本单的依赖与验收记录。保留本次失败证据，Development 在同一批准范围内重新交接。若改变清单或批准范围，须回 PM。

## 基线与方法

- 实际命名 Verification，fresh context，未继承开发推理。核读项目契约、根与 PW 索引、相关模块说明、角色与 STD 流程、完整 bundle 及 r1 存档、双语合同、源码、工作树差异和可用输出。r1 与 r2 的 PW 行无增删。018 r1 和 020 r2 已终验，023 r2 仍为 draft。无更近的 AGENTS.md。按 aiis、project-governance、backend-arch、interface-lineage-audit 独立核对。
- Darwin 24.6.0 arm64，uv 0.7.8，项目 Python 3.13.3。仓根执行 `git rev-parse HEAD`、`git status --short --untracked-files=all`（限相关路径）、`git diff --stat`、`git diff`、`git diff --check -- platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory`，退出 0。HEAD `73643694d1ea3593cb93cd471f38ada4eb8f2008`。bundle 未跟踪，另查内容。Python 仅文档变化，JS src 无差异。使用当前 C# Program、启动配置等并行变更及双语指南 v3 增量，未回退。正式交付文档已在当前树，未提交。
- `shasum -a 256` 退出 0。spec 为 `768482cf679b5d8aca7fd29c23c20d3f173f87c8035a4771051eea6657c5e5bc`，tasks 为 `700f2e1b95aecde7d8929057e059c2db74334f0327b85606994f2c9de8067436`。uv.lock 为 `a68795ba2d73c2b704a207c0f4b9a2a2d88b3f740b80fc9363d9d86f82ac0cf3`。dev-r2 的 openapi.json、operations.csv、reverse.csv 三个 SHA-256 均与 tasks 末节相符。
- 独立副本 Q 为仓根 `.local/ARCH-BE-022/qa-r2`。在 backend-python 以 `git ls-files -z -- '*.py' uv.lock pyproject.toml | tar -cf - --null -T -` 经管道解到 Q/py，退出 0，无软链、无 .env。清空继承环境，用隔离 HOME、TMPDIR 和 UV_CACHE_DIR，UV_PROJECT_ENVIRONMENT 指项目现有 .venv，合成应用信息、测试标志、qa.invalid:1、假账号、假密钥和 /api/v1。运行 `uv run --offline --frozen --no-sync --no-env-file python -B -`。标准输入脚本先核对 64 个已装包名和版本均在锁内，安装审计钩子拒绝 socket 连接、解析、绑定、发送、SQLite 连接及子进程，随后调用 core.registrar.create_app(testing=True).openapi() 及枚举 APIRoute，不走 lifespan。首轮退出 1，原因是 QA 将带行号的 CSV 候选和 spec 文件名直接比较。将文件与行号分开校验后退出 0，增加路由匹配和 C# 断言后再跑退出 0。与开发导出仅 info 不同（合成应用信息）。
- JS 以 `rg` 搜索 src 的 HTTP 客户端、封装、页面调用、路由和 mock，`python3 -B -`（3.9.6，仅静态文本）独立提取后比较两个 CSV，退出 0。通过源码追踪 manifest、用户 store、前后端路由与服务，不执行 JS 或认证请求。未启动服务、构建、访问真实配置、网络、数据库、Docker、设备或现有进程。

## 验收结果

**R01 通过。** 按 PW001–240 连号及唯一性核对，182 条路径，240 个唯一大写方法与原路径键，240 个唯一 operationId，双向差集为空，主 Tag 与 operationId 零差异。按方法、路径、Tag、operationId 四元组排序，紧凑 JSON 数组 SHA-256 为 `d2eb67f568e56f74aa3981f6fbe45a5cb9b649f5afbdafb243923884a3bd0337`。54 组含 20 个 Integration 组共 51 项。双语索引分别逐组计数和逐条集成三元组相符，各 53 个组示例命中，唯一例外均为 Service 的 GET /api/v1/，实际 PW212 为 GET /，PW213 为 GET /health。交接已指出，另批处理。扣除 PW013、015 后为 018 的 238/49，不能推断 v3 目标采用。

**R02 通过。** Program.cs 第 48、56、77–83 行、Plan ModuleManifest、Endpoints、PlanQueryIn 和 PlanEntityConfiguration 交叉核对。启用 Plan 时 PW154、156 同路但匿名，列表含 coilNo，PW213 只返回 alive。其余 237 缺失，反向独有匿名 POST /api/v1/plans，plans.coil_no 唯一创建不等于 plan_main.task_no upsert。无兼容完成项。

**R03 通过。** 基址缺省 /api/v1。对 request、axios、method/url 对象提取调用，展开 scheduling helper、dashboard、pricing、两域 sourcePath、设备三段绑定、维护三类记录和类型配置。只归一变量段，保留 mapping-records 等静态段。189 个展开后的来源位置对应 186 键，逐键和来源行号与 CSV 相符。重复为 PW148、150 和 JS33。152 个常规匹配，37 个常规缺口与 tasks 第 28 行逐项一致，51 个 Integration 无候选。反向 JS01–34 包含 dashboard 9、performance.js 7、transform 3、lineage 2、split 7、print 3、efficiency 3。规范化方法空格路径排序、LF 连接无末尾换行的 SHA-256 为 `921c424d3e2a9603c1d101c1e7b10af1ed71e6ef2e123e88c874bc969eea3737`。dashboard manifest 禁用，旧实绩组件仍引用旧符号，现行入口未转出。callApi 可选 mock，直接 request 另核，静态候选不证明实际流量。

**R04 通过。** 41 条隐藏键无重复。以同方法、替换后的公开路径和处理函数名核对 37 条别名（任务质量 6、能源 4、字典 9、维护 18）。另 4 条 POST 指向 retired，源码为 410 task.endpoint_retired。对双语接入指南六条移除项仅用 Starlette route.matches 检查，前四条无匹配对应 404，两条能源 samples POST 仅方法不符对应 405，后继与 tasks R04 一致。未发 HTTP。OpenAPI 的 HTTPBearer 173、消费者 Bearer 7、显式空 security 16、未声明 44，实际授权还须查依赖。

**R05 部分失败。** 各批互斥，计数依次为总数、Integration、JS 候选。以下均为未来隔离测试的前提，页面要关 mock 并留网络、服务端记录、拒绝与回查证据。无页面及机器调用用隔离客户端和合成数据。

|批|计数|核对要点|
|---|---|---|
|A|4/0/4|登录、重载和资料、菜单退出。MainLayout.vue:634 → store/user.js:117 → api/auth.js:85 无 body，仅撤销 access。客户端另验 refresh、带 body 退出及重放。Python 未见校验 refresh 归属，023 异用户保护为独立要求。无自动续期，用户 capabilities 与 PW013 无关。|
|B|13/4/8|TaskPage.vue:304、371、435 证实字段与列表、详情并发及写入。配置修改限管理员，计划写还需角色及授权。缺口见 F-R2-QA1-001。|
|C|6/2/3|实绩复用 TaskPage，补建经 upsertPlan。两种写入与同步见 F-R2-QA1-002。|
|D|23/0/17|个人资料、用户、字典网页，项目和服务由客户端验。TaskPage 初载无直接项目或字典请求，按实际需要提前。|
|E|32/6/22|排班采用开关、版本班组和生效日期，CalendarPage.vue:137 查日历，核跨日记录。|
|F|12/4/8|字段和启用项、QualityList.vue:561 按任务号读，SPC 页核统计。|
|G|39/19/20|类型、字段先行，RecordsPage.vue:238 查记录，三类新增防重，未知结果先核账。|
|H|18/3/8|来源登记限管理员，消费者凭据、租约、pending、committed 后 ack。v2 与 v3 分验。v3 先核历史列、读端与同源就绪，消费者目标拒写。PW009、002 命中 v3 且未要求完整样本时 409，next 不推进。|
|I|43/4/32|设备卡片、监视曲线和管理页。PW144 免用户 Token 仍查已启用来源与目标，PW147 区分快照、历史。|
|J|44/9/30|定价与消耗分验。PW042 免用户 Token 仍核来源、表计和组，PW056 按登记写入。I、J 观测与消耗需有效 profile 和对应目标。|
|K|3/0/0|无页面，模拟代理。019、021 分别查 control-agent-read、control-agent，020 核门禁令牌，禁止现场动作。|
|L|3/0/0|无页面，三项均查活动管理员。目标身份、备份恢复与特权操作另批。|

复核四项 endInclusive 仅 PW008、148、154、168。后续须验上海偏移、%2B、微秒边界、半开及闭区间倒序。JS Vite 缺省 5190 → localhost:8000，TS 5191 → 127.0.0.1:8000。待独立库、正式认证和持久撤销、legacy/actions 授权、匿名入口退出、必要提前依赖和 B 隔离验证后才可另批将 JS 整个 /api 指向 127.0.0.1:18108。切换及回退隔离重登、核代理与同页回查，异常停写对账。禁止 Python 回落、共库、双写、自动重试未知提交和自动回灌。未检查在线端口，未证明目标可用。

## 交接与资源

本轮仅新增 checklist.md。未授予终验或任何上线授权。未回收资源。保留仓根 `.local/ARCH-BE-022/qa-r2/` 的白名单副本和隔离缓存、`.local/ARCH-BE-022/dev-r2/` 的原始输出供返工对照，终验、证据持久化且确认无依赖后由协调者定向清退。未操作其他资源。

# QA2 独立复验 · 2026-12-22 Asia/Shanghai

**qa_passed**。R01–R05 通过，两项 QA1 失败关闭，无 blocker。QA1 原交接为「QA1 退回 Development 补齐 R05 的跨批依赖与状态验收口径，重新交接后由新的独立 Verification 复核」。以上 QA1 正文保留。Human Owner 终验待定。

## 复验范围与命令

- 新上下文 Verification 独立读取治理、批准规格、[返工交接](tasks.md#qa1-返工交接)、QA1、源码、差异与输出。仓根 `git rev-parse HEAD`、`git status --short --untracked-files=all`、`git diff --stat`、`git diff`（限相关面）、`git diff --check -- platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory`、`shasum -a 256` 均退出 0。HEAD、spec、锁文件和开发导出三件哈希同 QA1。返工 tasks 为 `122bdcdafe7561fef377238856d79dea685ff694b4709fd93c5e640ed81ac124`，QA1 原件为 `2a04dcf96fd6dd91b515cac6cd97eb794c08e3fecea0327a2f1e8e294be55390`。未跟踪的 bundle 按实际文件核验。Python 仅文档变化，JS src 未变。已计入 C# 启动配置和指南 v3 并行增量，未见清单漂移。
- Darwin 24.6.0 arm64，uv 0.7.8，Python 3.13.3。在 backend-python 经 `git ls-files -z -- '*.py' pyproject.toml uv.lock | tar -cf - --null -T - | tar -xf - -C "$Q/src"` 复制到仓根 `Q=.local/ARCH-BE-022/qa2-r2`（绝对路径），退出 0，未带软链或 .env。清空继承环境，隔离 HOME、TMPDIR 和 UV_CACHE_DIR，指定项目既有 .venv、合成账号密钥与 qa.invalid:1。副本内 `uv run --offline --frozen --no-sync --no-env-file python -B -` 两轮退出 0。64 个已装包版本均在锁内，导入前审计钩子拒绝 socket、SQLite 及子进程。首轮导出 testing=True OpenAPI 和路由，次轮复算并增加路由匹配与内存用例。无 lifespan 或真实连接。

## 结果与复验依据

- **R01、R02**。PW001–240 与 r1 存档逐行相同。182 路径、240 唯一键及唯一 operationId，四元组哈希同 QA1。双语各 54 组计数、20 组 51 项 Integration 三元组通过。唯一示例偏差仍是已说明的 Service `GET /api/v1/`，实际为 PW212 根路径与 PW213 存活探针。核对 Program、ModuleRegistry、Plan manifest、三端点及实体，PW154、156 匿名异约，213 仅存活，237 缺失。独有 POST /api/v1/plans 仍按 coilNo 创建。
- **R03、R04**。`rg` 溯源及仓根 `python3 -B -` 静态提取退出 0。展开前述动态构造后，189 处对应 186 键，规范化哈希同 QA1。与 operations.csv PW001–240、reverse.csv JS01–34 的路径和来源行号逐项一致，常规 152 命中、37 缺口，集成 51 无匹配，反向 34。复查旧组件、manifest、实际页面调用与 mock 分支。41 个隐藏键中 37 条按同方法、后继路径及处理函数名核对，4 条退役 POST 为 410。指南六项按 route.matches 得到 4 个无匹配、2 个方法不符，对应 404、405，未发请求。
- **R05**。由规格逐行重算并对照返工表的每批行号和三项计数，A–L 互斥且完整，结果同 QA1 表。复核 A 的退出与续期、D 按需提前、E–G 配置和页面、H 消费者及 v3 限制、I/J 登记与发现、K/L 特权边界，四个 endInclusive 入口、独立库与正式授权、5190 切换和回退条件一致。B、C 以下列复验为准。
- **F-R2-QA1-001 关闭**。对照上文所列 manifest、upsert_plan、async_fields 与 [B 提前依赖](tasks.md#b-提前的数据依赖与-c-写入验收)。用合成结果队列替代会话，检查服务生成的锁查询顺序。无实绩也查 performance_main，新建取 new，有同号实绩继承 completed，未给目标不复制，补建只填未传共享槽，显式值优先。非法补建 422、目标冲突 409。共享及两种本地作用域分别模拟使用记录和各适用历史表命中，均拒绝 409。已明确 B 和切换前置，未提前开放 C 接口。
- **F-R2-QA1-002 关闭**。核 PW151、153 路由构造与实际输入模型、服务。在同一内存替身下，ManualEdit 传状态为 extra_forbidden，缺记录 404，省略时两侧保持 completed。PerformanceUpsert 按路由补入缺省 running 后两侧重开，显式 error 两侧同步，未传备注保留。未证明真实数据库锁、事务或 HTTP 响应。

## QA2 交接与资源

正式树已整合本单文档，未提交。本轮只更新 checklist.md。仅交 Human Owner 终验清单与依赖。023 r2 仍为 draft。未实施迁移、启动服务、读取真实配置、访问网络或数据库、操作 Docker 或设备、联调、切换或部署。目标环境兼容性未证明。未回收资源，保留仓根 `.local/ARCH-BE-022/qa2-r2/` 隔离副本与缓存及此前 dev-r2、qa-r2 证据，供终验复核，终验后确认无依赖再由协调者定向清退。

# Human Owner 终验 · 2026-12-22 Asia/Shanghai

**owner_accepted**。Verification 代录 Human Owner 原话「验收 ARCH-BE-022 r2，批准 ARCH-BE-023 r2，按规格实施四项认证接口与权限校验，使用原版 JS 前端进行隔离无数据库真实浏览器联调。」

本单终验限 022 r2 全量 API 清单及联调依赖。023 r2 的批准与实施由其独立任务承接。以上 QA1 失败、QA2 通过及当时的待验状态均按历史保留。QA2 原交接为「ARCH-BE-022 r2 QA2 独立复验通过，仅交 Human Owner 终验迁移清单和联调依赖」，终验前 checklist.md SHA-256 为 `d71f8d073058c7633ded06e96995bd4973d3b04748b94ebaa2f66cbef85b8fc9`。

核对三文件及哈希，逐行清单、反向差集、复验结果、方法及限制已持久化。QA 无继续依赖的临时资源。未重跑或新建资源，未执行清退。仓根 `.local/ARCH-BE-022/` 下 dev-r2、qa-r2、qa2-r2 交协调者核实占用后定向清退，review 和 notifier-r2 由协调者另核归属及依赖。

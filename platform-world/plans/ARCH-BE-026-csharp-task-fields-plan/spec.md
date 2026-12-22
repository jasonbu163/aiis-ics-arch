Task ID: ARCH-BE-026
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r2 A+B 隔离先行，交 Development 实施与自检，C、D 另批
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 任务字段与计划管理 13 项 API、双前端隔离共表验证与实验分支清退
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Depends On: ARCH-BE-025
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-014, ARCH-BE-015, ARCH-BE-018, ARCH-BE-022, ARCH-BE-023, ARCH-BE-024, ARCH-DOC-004

# 任务字段与计划管理复刻、双前端兼容和实验分支清退

## 1. 本轮决策与审批

沿用 [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md) 的单 API 工程，C# 用 FastEndpoints + EF Core 独立处理业务。对外完全复现 Python 同一操作的可观察合同。按 [022 r2 B 批](../ARCH-BE-022-csharp-api-migration-inventory/spec.md) 及 [QA2](../ARCH-BE-022-csharp-api-migration-inventory/checklist.md) 先做字段，再做计划。按 [DOC-004](../../../plans/ARCH-DOC-004-pw-dual-stack-shared-database/spec.md) 在同一隔离环境共用一套表，旧清单中的独立常驻库要求已被取代。

**验收只覆盖本单 13 项公开操作、4 条隐藏路径和必要认证依赖。** TS + Python 是基准，JS + C# 是主交付组合，TS + C#、JS + Python 各自实测。四组都在同一轮专属 MySQL 共享表上验证。不能据此宣称全量 PW API 等价、会话互通或真实环境已采用。

[025 r2 记录](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 显示 r1 A+B 已终验，r2 仅批准 C1.1，因未确认合规专用账号处于 dev_blocked。默认待 C1.1 解除阻塞、C1.2 独立批准并完成诊断。Owner 也可在批准本单时明确允许隔离先行，C1 保持原状态。本单任何阶段均不授权 C1/C2、本人配置、3307、真实业务库、迁移、5190/5191 切换或部署。

| 阶段 | 本阶段新增授权 | 交付门槛 |
| --- | --- | --- |
| A | 正式树实现，先任务字段再计划，退出默认匿名入口，保留隔离旧源码。无库验证 | AC1。不得宣称 SQL 或页面已通过 |
| B | 在 A 候选上按 §6 两轮隔离验证和范围内修复 | AC1–AC5，双向共表及四组浏览器分别通过 |
| C | B 经 Owner 阶段验收后单独批准，清退 008 | AC6 和当前候选完整复测 |
| D | C 经 Owner 阶段验收且满足 §5 稳定条件后单独批准，清退 024 | AC7 和最终候选完整复测 |

A、B 可单批或合批，单批 B 先核对 A 交付。每阶段保留独立范围、候选、验证与 Owner 结论，不预批 C、D。可用以下批准句，均为建议，非批准记录。

- 「批准 ARCH-BE-026 r2 A，仅实现及无库验证」。若先行，加「允许 025 C1 未完成时隔离先行」。
- 「批准 ARCH-BE-026 r2 A+B，允许 025 C1 未完成时隔离先行，含 §6 两轮隔离验证和终验后定向清退」。仅追加 B 时写 B 并明确是否先行。
- 「批准 ARCH-BE-026 r2 C，清退 008，含 §6 两轮隔离复测和终验后定向清退」。
- 「批准 ARCH-BE-026 r2 D，清退 024，含 §6 两轮隔离复测和终验后定向清退，不操作既有数据库或数据」。

修订历史：r1 未批准、未实施，原 SHA-256 为 `9139e119f5eda9eccec54940990c998fb6d0de764951be80f3fed3f38fafb4ea`。r2 取代其长期保留匿名切片与单 JS 验收安排，保留接口和隔离边界，增加分阶段退出及四组验收。2026-12-22，Human Owner 已批准 r2 阶段 A+B。送审稿 SHA-256 为 `c528fc9cc8150849c3acecf7682ab7f02695bbf9bbb37c11f2f839ea8d1d4fc8`。PM 代录原话如下。

> 批准 ARCH-BE-026 r2 阶段 A+B，允许 ARCH-BE-025 C1 未完成时隔离先行，按 Python 接口合同使用 FastEndpoints 实现任务字段和计划管理，允许两轮隔离 Docker MySQL 共库验证、JS 与 TS 四种组合真实浏览器联调及终验后定向清退。C、D 阶段另批。

## 2. 接口清单与判定依据

R1. 以 [PW 规范](../../../contracts/pw-api-standard.zh-CN.md)、[索引](../../../contracts/pw-api-index.zh-CN.md)、[集成指南](../../../contracts/pw-api-integration-guide.zh-CN.md) 和 Python [字段路由](../../backend-python/app/task/api/routes.py)、[计划路由](../../backend-python/app/plan/api/routes.py)、实际 OpenAPI 与 HTTP 为基准。交接固定源码版本和未提交差异。逐行核对 method、完整路径、唯一英文 Tag、operationId。以下 13 项直接采用 Python 标识，旧匿名操作不得作为兼容实现。只允许内部类名、组件引用名等无外部影响的差异。若基准有实质冲突或漂移，停相关项交 PM，不修改 Python 迁就实现。

| 编号 | 请求 | Tag | operationId |
| --- | --- | --- | --- |
| PW223 | GET `/api/v1/task-field-configs` | Task - Fields | `get_fields_api_v1_task_field_configs_get` |
| PW224 | POST `/api/v1/task-field-configs/batch-delete` | Task - Fields | `drop_shared_fields_api_v1_task_field_configs_batch_delete_post` |
| PW225 | POST `/api/v1/task-field-configs/delete` | Task - Fields | `drop_field_api_v1_task_field_configs_delete_post` |
| PW226 | POST `/api/v1/task-field-configs/local/batch-delete` | Task - Fields | `drop_local_fields_api_v1_task_field_configs_local_batch_delete_post` |
| PW227 | PUT `/api/v1/task-field-configs` | Task - Fields | `put_fields_api_v1_task_field_configs_put` |
| PW228 | GET `/api/v1/integration/task-field-configs` | Task - Fields - Integration | `integration_fields_api_v1_integration_task_field_configs_get` |
| PW154 | GET `/api/v1/plans` | Plan | `plans_api_v1_plans_get` |
| PW155 | GET `/api/v1/plans/by-taskno/{taskNo}` | Plan | `plan_by_task_api_v1_plans_by_taskno__taskNo__get` |
| PW156 | GET `/api/v1/plans/{id}` | Plan | `plan_detail_api_v1_plans__id__get` |
| PW157 | POST `/api/v1/plans/upsert` | Plan | `save_plan_api_v1_plans_upsert_post` |
| PW158 | GET `/api/v1/integration/plans` | Plan - Integration | `integration_plans_api_v1_integration_plans_get` |
| PW159 | GET `/api/v1/integration/plans/by-taskno/{taskNo}` | Plan - Integration | `integration_plan_api_v1_integration_plans_by_task__taskNo__get` |
| PW160 | POST `/api/v1/integration/plans/upsert` | Plan - Integration | `integration_upsert_api_v1_integration_plans_upsert_post` |

另验 4 条隐藏路由，不计入 13 项。公共前缀为 `/api/v1`。GET `/integration/plans/by-task/{taskNo}` 直接兼容 PW159。POST `/integration/plans/dispatch/claim`、`/integration/plans/dispatch/report`、`/plans/{id}/actions/{action}` 均无需认证、解析请求体或访问数据库，固定 410、`task.endpoint_retired`、`reason=retired_action`。不恢复任何动作。正式模式没有匿名 POST `/plans`。

## 3. 需求

**R2 模块与权限。** 正式 Program 通过模块 manifest 显式装配 User、Task 和业务 Plan，注册不连库。从 A 起移除默认匿名入口。旧 Plan 仅可由隔离测试夹具显式装配，普通 Program 不再装配旧端点或旧数据库，禁止原开关 true 恢复。未选择合法 User 模式时安全拒启，不从默认配置连接任何库。新增内部开关 `Modules:Task:Enabled`、`Modules:PlanWorkflow:Enabled`，缺省均 false。两项均关时保留 025 认证行为，仅开 Task 时注册 6 项字段接口，两项均开时注册全部 13 项及隐藏路由，单开 PlanWorkflow 拒绝启动。任一开启须 Development 回环、`Modules:User:Enabled=true`、`Modules:User:Store=SharedDev`、A/B 期间旧 `Modules:Plan:Enabled` 为 false 或缺省、且使用 §6 对应 026 目标。缺依赖、重复 ID、冲突路由、混用旧库或模式拒绝启动。停用重启后同步移除运行路由和 OpenAPI。复用 FastEndpoints.OpenApi 现有链、开发 Swagger UI 及两条 JSON 入口，禁止第二套路由框架、代理 Python、自动回落和隐式开放端点。

- PW223 按 module 判读权限，PW154–156 按 plan 判读权限。admin、supervisor、operator 在角色与权限均满足时放行。PW224–227 只许 admin。PW157 仅 admin 或获准 supervisor。admin 沿用 Python 豁免。按 [TaskRoute](../../backend-python/app/task/http.py) 和 [权限装配](../../backend-python/core/role_permissions.py) 复现 legacy 模块键、actions 的 read/write、写含读、角色子集和 operator 排除项。现有 User 权限按原模式保留，业务模式只增 plan、performance 所需解析和 login、me 能力投影，不能授予 operator 计划写权。复核 JS 页面访问、按钮与直接 HTTP 三层，不以隐藏菜单代替后端限制。
- 复用 025 会话，每次保护请求复查当前身份、角色、撤销和有效期，拒绝跨端票据。PW158–160 和 228 限可信内网语义，隔离回环免 Token，不继承用户限制，不增加登记、租约或新的凭据要求。
- 按 Python 实际结果核对成功 200 的 code/message/data/timestamp、失败 HTTP 401/403/404/409/422/503 的 code、message、data=null、errorCode、details.field/reason 出现条件及毫秒时间戳。核对鉴权与校验先后、首个错误、非法 JSON、额外键、大小写、缺省与显式 null。禁止泄露 SQL、票据或堆栈。沿用模块错误码，不让框架默认错误体覆盖。

**R3 字段读取和保存。** 以 [schemas](../../backend-python/app/task/schemas/fields.py) 与 [async_fields](../../backend-python/app/task/services/async_fields.py) 为准。PW223/228 必传 plan 或 performance，返回共享及对应本地字段，按作用域与槽排序，只有 228 过滤禁用项。configVersion 为整数，configRevision 为十进制字符串。PW227 可选的模块值为 shared、plan、performance，分别只修改 shared_sync、plan_local、performance_local，module 必填。验证 changes 0–200、槽 1–100、重槽、跨共享与本地重名、保留名、不可变 name/type/unit、双语 labels、类型、可空、启用、同步、归属、编辑、可见和排序规则。锁配置单例再锁当前定义，修订过期 409。无变化不递增，仅展示变化更新当前定义和修订，业务变化发布完整新快照并递增修订，维护版本计数和时间。

**R4 安全删除。** PW225 单项、224 共享批量、226 指定 plan/performance 本地批量。核对 scope、slotNo、name、configRevision，批量 1–100，拒绝重复、混域或任一失败项，成功只发布一次，逐项核响应顺序与身份。身份不存在 404，过期 409。锁核历史版本连续性、定义数量、历史槽身份及类型单位，查 uses，再按 Python 规则核主体版本、JSON 槽值、更新时间与引用凭据。共享检查计划、实绩和历史派工，本地检查对应主体和历史派工。有引用或历史证据不足按规则返回 409 task.field_in_use，历史表无法读取按服务故障处理，绝不当成无引用。失败后快照、版本、引用和审计无部分成功。

**R5 计划查询。** 按 [查询](../../backend-python/app/task/crud/async_records.py) 与 [公共模型](../../backend-python/app/task/schemas/workflow.py) 核对 page 默认 1、pageSize 默认 20 上限 100、taskNo、targetKey、productionStatus、createdFrom/To 和 sortOrder。按 created_at 再 id 同向排序，默认降序，返回 items/total/page/pageSize/totalPages。时间须带偏移、最多六位小数，验证 %2B、Z、跨日、同刻、倒序范围和空页。默认左闭右开，仅 PW154 支持 endInclusive=true，PW158 传同名参数按 Python 实际处理。PW156 接整数 id，返回字符串 id。PW155 路径与 query 同传 taskNo 拒绝 422 extra_forbidden，PW159 保持既有 operationId 和自身校验。按当前启用配置还原 items，保留键名、类型与缺值 null，查无 404。

**R6 计划写入。** 对照 [PlanUpsert](../../backend-python/app/plan/schemas/workflow.py)、[领域规则](../../backend-python/app/task/domain.py) 与 [事务](../../backend-python/app/plan/services/async_workflow.py)。PW157/160 按 taskNo 去两端空白、限 ASCII、转大写后匹配 `[A-Z0-9._-]{1,50}`。同事务依次锁配置及定义、同号计划、同号实绩，无匹配也执行锁查。校验 targetKey、producerId，任一已知目标矛盾返回 409 task.target_conflict，创建时不从实绩继承目标。状态 new/running/completed/error，新增省略状态取同号实绩或 new，显式优先，优先级 1–10 默认 5，dispatch_status=not_required。更新只改实传字段，区分 remark 清空、targetKey 空值、items 省略、空对象及可空槽清除。`fieldConfigVersion` 仅做结构校验（省略、null 或严格正整数），旧正整数不会触发配置修订 409，按当前配置校验 items。

- backfillExisting=true 只允许有实绩无计划，补齐已启用且同步、请求未传的共享槽，显式值优先。人工受 planEditable 约束，集成按 Python 写入规则。验证未知、禁用、越权、布尔与整型混用、字符串长度、精确十进制范围和五位 ROUND_HALF_UP，JSON 数值不经二进制浮点预舍入。
- 返回 outcome=created/updated/unchanged、configVersion 和 plan。对齐业务时间和记录版本，unchanged 不刷新 updatedAt，仍按当前版本记唯一使用证据。不得改实绩或触发派工。成功提交后按 Python 事件名记录最小审计字段，区分人工和集成，日志失败不逆转已提交结果。冲突回滚，提交结果未知报 503 task.commit_unknown，先查账，禁止自动重试、双写或换端补写。

**R7 表和连接。** 复用现有 Oracle MySQL Provider 和请求级 EF Core，上述锁在同一实际连接和事务内，允许必要的参数化锁查询。按 Python 模型及 Alembic 既有结构映射，核列类型、符号位、主键唯一约束、排序规则、JSON 槽、默认值与精度。plan_main.task_no 保持 ascii_bin 唯一。上海 DATETIME(6) 与 +08:00 输出对齐，不随宿主时区改变。只核实际依赖，不用全库 revision 门禁。无 EnsureCreated、自动 DDL、独立迁移链或 schema-maintenance。

| 表 | 本单业务进程的上限 |
| --- | --- |
| users、token_blacklist | 沿用 025 读取，只有隔离退出用例显式开启既有最小追加权限 |
| task_field_config_state、task_field_definitions | 读和必要更新，definitions 可追加新版本。删除通过新快照，禁物理删除 |
| task_field_config_versions、task_field_config_uses | 查与追加，禁止篡改历史 |
| plan_main | 查、新增、部分更新 |
| performance_main、plan_dispatch_attempts | 查与必要锁，无业务写。若锁需要额外权限，先验证实际 Provider 和最小授权，不能通过放宽写权绕过，受阻回报 |

## 4. 验收矩阵

1. **AC1 / R1–R7**。Development 和独立 QA 各按 global.json、NuGet.Config 和锁文件还原，编译，运行 Tests 的非 MySQL 套件及新增无库合同、精度、权限、配置负例和独立进程测试。比较启停后的实际路由、Swagger JSON 和 schema（含必填、nullable、默认、约束、枚举、状态码与 security）。验证 13 项、4 隐藏、无旧匿名写入口，错误组合在连接前拒绝。A/B 仅在测试夹具回归 008，C 起验其彻底退出。D 前无库回归 024 独立认证，D 起验其退出。各阶段均回归 023 测试宿主和 025 共享认证配置、登录/当前用户/刷新/退出、health 仅存活。静态和链接检查通过。
2. **AC2 / R1–R3、R5–R6**。B 两轮各以原版 Python 为对照，逐项真实 HTTP 正反例和运行中 OpenAPI 差异表。两种授权模式覆盖三角色、缺权、撤销、过期、降权、无票、错票和绕过请求，四项 Integration 单独用无票客户端验。核 410 无副作用、隐藏别名、校验顺序、精度边界、更新缺省、同号重复和错误信封。另以独立非持久浏览器打开 `http://127.0.0.1:18108/docs`，核对四组英文 Tag 及 13 项，隐藏项不可见。用 Try it out 登录、Authorize 后读 PW223、写 PW157、回查 PW155，验非法优先级 422、清除授权后保护读取 401 与 PW159 免票成功。禁止持久化授权或记录凭据。动态 id、真实时刻按对应行、格式和事件比较，不屏蔽业务差异。
3. **AC3 / R3–R7**。两端使用不同合成样本，分别 Python 写 → C# 读和 C# 写 → Python 读，核共享/两类本地配置保存与删除后的当前快照和历史，人工与集成计划新增、修改、不变经列表、id、两条 by-taskno 和库内记录回查。包含无实绩、有同号实绩、已有计划、目标冲突及回填正反例。实绩与派工只由夹具预置，业务调用前后比对无变化。每笔只交一端一次。
4. **AC4 / R2、R4、R6–R7**。同步竞争测试覆盖两作者同修订发布、删除与计划首次引用、同号并发及实绩锁等待，持锁观测和数据库终态证明串行一致。验证缺失历史、断版、数量错、身份漂移、无 uses 的旧槽、派工引用、批量一项失败。注入连接身份、权限、结构、时间、断连与提交前后故障，核原子性、未知结果回查、审计、无自动重试及无敏感输出。无关 revision 推进不影响兼容模块。UTC 与上海宿主等价。
### AC5 · 四组真实浏览器验证（R1–R7）

入口按 [JS manifest](../../frontend-javascript/src/app/plan/manifest.js)、[JS API](../../frontend-javascript/src/app/plan/api/index.js)、[JS TaskPage](../../frontend-javascript/src/app/plan/components/TaskPage.vue) 和 [TS manifest](../../frontend-typescript/src/app/plan/manifest.ts)、[TS API](../../frontend-typescript/src/app/plan/api/index.ts)、[TS TaskPage](../../frontend-typescript/src/app/plan/components/TaskPage.vue) 分别核验。两端都有 3 条页面路由、8 个调用点。每轮依次执行，全部仅绑定 127.0.0.1。

| 顺序 | 页面 → 唯一代理目标 | 目的 |
| --- | --- | --- |
| 1 | TS 5193 → Python 18026 | 固定基准行为 |
| 2 | JS 5192 → C# 18108 | 主交付组合 |
| 3 | TS 5193 → C# 18108 | 类型版兼容 |
| 4 | JS 5192 → Python 18026 | 反向交叉验证 |

- 分别在原版隔离副本按项目锁安装并 `pnpm build`，TS 含 typecheck。按 [JS Vite](../../frontend-javascript/vite.config.js) 和 [TS Vite](../../frontend-typescript/vite.config.ts) 仅子进程指定表内 VITE_APP_PORT、VITE_PROXY_TARGET=http://127.0.0.1 加对应端口、VITE_API_BASE_URL=/api/v1，VITE_FRONTEND_MOCK_ENABLED、VITE_LOGIN_DEMO_ACCOUNTS_ENABLED、VITE_OPEN_BROWSER 均 false，VITE_SUPERVISOR_PAGE_ACCESS_JSON 与 VITE_OPERATOR_PAGE_ACCESS_JSON 均为 `["plan.list"]`。执行 `pnpm dev --host 127.0.0.1 --strictPort`，占用即停。切换先停本轮 Vite，重启核对代理。每组每角色使用独立非持久上下文重新登录，禁复用票据、混接后端、录制凭据或拦截伪造响应。
- 每组用不同字段名、槽与任务号，先验 admin 在 plan/shared-fields、plan/local-fields 新增、编辑、单删、两种批删、旧修订冲突和已用字段拒删。验共享和本地动态字段标签、排序、类型、可见与可编辑、提交与回显。plan/list 核 223+154 并行加载、查询分页、156+223 详情、157 新建编辑和回查。supervisor 授权时可写计划，operator 只读，均不得管理字段。核按钮、直达、越权 HTTP、会话过期和错误反馈。
- 每组独立记录源码摘要、页面、角色、代理、网络状态、后端对应请求、库内结果和差异。PW155、四项 Integration 和页面不能产生的边界另用客户端。任一组阻断单列，不能用其他组合或 HTTP 替代。保护并行 TS 等改动，锁定副本后若正式源漂移，重新比对并复测受影响组合，不改两套前端或 Python。

## 5. 分阶段清退与终态

**AC6 / C · 清退 008。** 先保存 B 已验候选可恢复差异与依赖清单，按实际引用清退。

- 移除 app/Plan/ 的旧 ModuleManifest、Contracts、Domain、Endpoints、Persistence、Services、Validators，保留新 Workflow。移除 PlanDbContext、plans.coil_no 映射、PlanOut、旧查询与创建、专用序列化、Swagger 示例及文本资源、PlanException 和专用错误转换。拆除 Common/Contracts/ApiResponse.cs 的 ApiError.From(PlanException) 依赖，保留通用成功信封和仍使用的精度、时间、日志能力。
- 移除 Modules:Plan 旧开关、旧 Database 绑定及默认值、UserStartup 关闭旧 Plan 前置与旧启动说明。兼容 025 旧 false 输入但不再要求，旧 true 拒绝。保留原生 appsettings.json、开发 User Secrets、来源校验与脱敏日志。
- 定向移除 tests/infra 的 plans.sql、旧专属 mysql.compose.yml、tests/scripts/run-mysql-tests.sh 和旧夹具，迁移有价值的精度、配置、日志、并发和 Swagger 回归。更新 tests/scripts/auth-check.mjs 的 formal 断言。正式源码、输出和文档无旧合同依赖，旧 POST 不可用，同路径 GET 未认证拒绝，授权后为 taskNo 合同。保留 024 至 D。

**AC7 / D · 清退 024。** 稳定判据为 025 r1 A+B 已终验，B、C 各自 Development 与独立 QA 均在隔离共表通过登录、me、刷新、退出撤销、跨端拒票、降权、失效、故障拒绝和四组页面，C 候选无未决认证阻塞，Owner 明确接受该隔离证据并批准 D。此判据不证明真实 dev 已采用，不授予真实接入。

- 移除独立存储选择和回落、AuthDatabase/AuthContext、PersistentAccounts、UserDatabase 和独立签名配置、3310 独立白名单、auth_users/auth_revocations/auth_initialization/auth_history 映射与脚本。删除 Maintenance/Auth 的 AuthMaintenance.cs 和 001.sql、API csproj 中 Auth001 嵌入资源及 Program 的 auth-schema、auth-admin、auth-revocations 分派。旧命令拒绝且无连接、无启动副作用。清理独立模式专属测试、persistent-auth-check.mjs 和配置示例，转移适用的认证、故障和越权回归。
- 核对 SessionTokens 的 SharedAccounts 类型分支、ModuleManifest 和 DI，保留 025 令牌绑定、签发方、受众、jti 前缀、撤销和密钥隔离。023 AuthHost 与 MemoryStores 仅 tests 使用及独立测试构建，不得成为正式可选存储、发布依赖或弱化共享校验。旧参数不得触发降级。
- 最终唯一正常入口为正式 API Program 经原生配置显式选择 User + SharedDev，按获准组合装配 Task 和 PlanWorkflow。开发沿用 `dotnet run`，缺必要配置即拒启，无匿名学习、内存、独立认证或维护后门。真实 dev 仍受 025 独立授权限制，026 业务开关仅限隔离目标。
- 清退对象仅为旧源码、项目内专用资源及正式产物中的引用。不得复建或删除 008/024 既有容器、卷、数据库、表、账号、数据、个人配置或历史材料，不执行清退 DDL 或数据清理。遇未登记残留仅列路径和归属交 Owner。

**C 和 D 每次都要重验。** 各自在新候选上独立重跑 AC1–AC5 全矩阵及所有已清退项负例。两角色各在空隔离输出执行锁定 Release 构建及 `dotnet publish -c Release --no-restore` 到本轮私有目录，仅核本机产物与启动，检查文件、程序集类型、嵌入资源、配置、实际路由、OpenAPI，D 另查旧命令拒绝路径。C 后不含 008，D 后亦不含 024，正式产物不得夹带测试宿主、夹具或秘密。禁止上传和 Windows 发布。失败停在该阶段，仅恢复本阶段变更前的已验源码候选，保护并行修改，不重开旧匿名入口、不还原数据库或自动切流。

## 6. 写入面、测试授权与交接

- PM 只写本 spec。批准后 Development 只写同目录 tasks.md 和 `platform-world/backend-csharp/` 内直接相关的 Program.cs、Configuration/、Common/{Modules,Auth,Contracts,Errors,Serialization,Time}、Infrastructure/{Auth,Persistence}、app/User/ 的能力装配、新增 app/Task/ 与 app/Plan/Workflow/（独立业务 manifest、Endpoints、Contracts、Validators、Services、Persistence，保留 app/Task/ 目录，内部命名空间可用 TaskFields，编译核对与 System.Threading.Tasks.Task 无歧义）、tests/AIIS.Backend.Tests/、tests/{fixtures,scripts}/ 下 026 专用材料、README 双语与 CODE_INDEX.md。可调整仓内无秘密 appsettings.json 默认值、tests/scripts/auth-check.mjs 及测试宿主必要适配。A/B 保留旧 Plan 专属源码和 024 维护命令。各阶段禁止修改依赖与锁、真实配置。主会话只按流程同步索引及转达批准。交接按 aiis、project-governance、backend-arch、interface-lineage-audit，前端验收用 frontend-ui，索引用 code-document-indexer。不得实施其他模块、PW148–153、用户管理、派工、报表、导入导出、Windows 打包或发布。
- C、D 仅按 §5 分别追加对应旧源码、配置、测试和资源的定向修改或移除，含 AIIS.Backend.Api.csproj 的资源与测试排除、tests/infra/、tests/scripts/ 和 D 的 Maintenance/Auth/。禁止整目录清扫。各获批阶段仅同步根及 platform-world 的 README 双语、contracts/pw-api-standard 与 pw-api-index 双语中 C# 当前入口、示例、状态和链接，不改 Python 合同、共用规则或历史 bundle。核对现行文档链接，历史快照原样保留。
- 各阶段临时物限仓根 `.local/ARCH-BE-026/dev/` 和 `.local/ARCH-BE-026/qa/`，隔离 HOME、User Secrets、构建输出、依赖缓存、日志和浏览器资料，保留正式源码一致性证据。A 允许锁定依赖还原、无库测试、临时回环进程及停止，禁止访问数据库和 Docker。禁止读个人配置、复制真实 env、访问 3307、操作 5190/5191/8000 或常驻服务、设备、部署及 Git refs。
- B、C、D 每个获批阶段分别允许两角色串行各建一套专属 Docker MySQL 8.4，拉取镜像、创建容器/卷/网络、测试管理员按既有模型与迁移复刻上述表和约束、授予隔离最小权限、装载合成夹具、故障注入与恢复。允许在隔离副本用 uv 锁定环境启动未改业务源码的 Python 基准，运行正式 C#、原版 JS 与 TS、真实浏览器和客户端，仅本轮空闲回环端口，禁启动后台任务或任一外部依赖。两端各自登录，数据库账号分离。不得复用其他任务库、账号或样本，禁 dump、迁移真实库或以 C# 创建结构。
- 在 [SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 增加两组 `SharedDev:Isolation` 枚举及精确组合，Development 选 `TaskPlanDevelopment` 用 `127.0.0.1:3327/be026_dev` 与 `be026_dev_web`，Verification 选 `TaskPlanVerification` 用 `127.0.0.1:3328/be026_qa` 与 `be026_qa_web`。仅 026 组合可开启本业务，反向拒绝模式错配。沿用 [SharedDevStartup](../../backend-csharp/Configuration/SharedDevStartup.cs) 单来源、TLS、实例 UUID、双账号身份校验、严格模式、会话 +08:00 和独立随机密钥要求。保持 None/3307、025 的 3325/3326 不变，024 白名单仅于 D 删除。端口被占停止，禁止挪用或放宽。验证无匿名数据源、无通配授权。
- Development 按阶段记录真实命令、退出码、候选差异、环境、逐项结果、阻塞和资源清单，developer_handoff 后 fresh-context Verification 只写 checklist.md，在独立环境复验同一候选，失败交回原角色。无真实 SQL 或浏览器证据不能判 B 通过。QA 后由 Owner 按批准阶段终验。记录正式源码整合、验证环境及目标未采用三项状态，未获批后续阶段保持待办。
- 主要风险为框架默认绑定差异、同路匿名泄漏、权限扩张、锁及历史误判。异常立即停写、保全脱敏证据、按业务键核账，停专属进程并关闭新模块，保留原 Python 入口，不回放请求。阶段结束停止所属进程并销毁临时密钥，登记容器、卷、网络、端口和留存原因。终验后核对已整合和证据持久化，定向清退本单资源并复查。范围、基准、写权或验收实质变化回 PM 新 Revision。真实库权限、集成网络准入、5190 采用和切换回退均留待独立任务。

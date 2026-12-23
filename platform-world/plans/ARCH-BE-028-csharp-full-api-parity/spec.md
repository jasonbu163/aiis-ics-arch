Task ID: ARCH-BE-028
Revision: r6
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-028 r6，Development 按 §12 接续返工，重新交接后待 §11 独立 QA 和统一终验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 全量 API 复刻、历史实验模块清退及 JS 和 TS 全页面隔离验证
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 统一终验
Depends On: ARCH-BE-007, ARCH-BE-022, ARCH-DOC-004
Related Task: ARCH-BE-008, ARCH-BE-014, ARCH-BE-015, ARCH-BE-016, ARCH-BE-017, ARCH-BE-018, ARCH-BE-019, ARCH-BE-020, ARCH-BE-021, ARCH-BE-023, ARCH-BE-024, ARCH-BE-025, ARCH-BE-026, ARCH-BE-027, ARCH-PLC-004

# C# 全量 API 复刻与双前端验收

**当前生效版本为 r6。** §12 仅调整 F02 分页边界与相应测试。§1–11 保留历次批准正文，除 §8–12 明确调整处外继续有效。r1–r5 的阶段状态及批准措辞均为历史记录。


## 1. 请 Owner 审阅的决定

| 决定 | 批准 r1 后的交付边界 |
| --- | --- |
| 一次批准，统一验收 | 在同一任务内连续完成已有 17 项回归、剩余 223 项复刻、历史清退和全页面联调。批次只用于排序、复测与恢复。交付一个正式树候选，独立 QA 通过后一次终验。 |
| 验收数字 | 54 个英文组、240 项公开操作，其中 51 项 Integration。另验隐藏、兼容、退役与反向多余路径。**240 是合同覆盖数**。PW210、211 的补表成功只验替身，正式入口拒绝 DDL。其余适用业务须实测隔离 HTTP、MySQL 和页面。不得报成 240 项生产可用。 |
| 前端 | 原版 JS 每页接 C#，原版 TS 每页验证 C# 兼容。两版也各接原版 Python 做对照。前端源码保持原样。 |
| 历史与环境 | 显式替代 026 r2 对 C、D 的分段 Owner 批准和阶段终验，改用 §4 顺序与双角色复测。新建两轮独立隔离环境，各轮共用一个库。旧环境、真实配置和常驻服务保持原状。 |
| 适用范围 | 仅隔离交付。真实库接入、真实结构维护、现场联动、默认入口切换、部署与发布均未获授权。 |

**Human Owner 范围批准记录**

送审稿 SHA-256 为 `ac2e9d53ef0b4186dc836b6a68e1e542e6c957f34cdd8f51205c8a405c03554d`。PM 代录 Human Owner 批准原话如下。

> 批准 ARCH-BE-028 r1 全部范围，允许 025 未完成时隔离先行，合并 026 C、D 清退审批，按规格完成剩余 223 项 API 复刻、已有 17 项回归、历史实验模块清退、两轮专属 Docker MySQL 隔离验证、四组前后端全页面真实浏览器联调及终验后定向清退。接受规格中的特权操作验证限制，一次批准、统一验收。

**送审时的建议批准措辞（保留供核对）**

> 批准 ARCH-BE-028 r1 全部范围。允许 025 C1 未完成时隔离先行，以 §4 替代 026 r2 C、D 分段审批和阶段终验，依次清退 008、024，保留 023 测试及有效回归。允许 §5 两轮专属 Docker MySQL、空库 Python Alembic 初始化、最小授权与合成数据读写、故障验证、四组全页面浏览器联调及终验后定向清退。接受 §3 特权和现场能力的验证限制。按同一候选统一独立 QA 和一次终验，不授权真实接入、切换、发布或旧资源操作。

部分批准或未明确替代旧门槛时不得自行合并清退。既有 [026 r2 A+B 终验](../ARCH-BE-026-csharp-task-fields-plan/checklist.md) 与 [025 r1 A+B](../ARCH-BE-025-csharp-shared-dev-auth/checklist.md) 原样保留。本单不追记旧 C、D 已获批或已验收。

## 2. 可重算的实施清单

冻结 [022 r2 §4 逐项清单](../ARCH-BE-022-csharp-api-migration-inventory/spec.md#4-逐项清单) 的 PW001–PW240、批、英文 Tag、方法、完整路径与 operationId。以方法和路径为唯一比较键。旧 JS、C# 列仅为历史观察。送审参考 HEAD 为 `170186511a71172e9e88b63e895ea77324f19158`，含未提交工作的实际基准须按下述步骤固定。

- 022 spec 文件 SHA-256 为 `7929affc066660a1562a0b7b492700fb7fd408755717f113f07d9aca4fdc3758`。原序取所有以 `|PW` 开头的 240 行，UTF-8、每行含 LF，SHA-256 为 `48b168bbd95ac26666fc91da51c66d99db554b98a33038d1bd84dcbefb4a30cc`。
- 先冻结正式树相关文件清单、版本、未提交差异和摘要。将 Python 运行 OpenAPI、实挂路由、实际 HTTP、[共用规范](../../../contracts/pw-api-standard.zh-CN.md)、[索引](../../../contracts/pw-api-index.zh-CN.md)、[接入指南](../../../contracts/pw-api-integration-guide.zh-CN.md) 及同名英文版逐项比对。018 r1 终验为 238/49，022 另含 PW013、015。重算 189 常规及 20 组 51 项 Integration。取两端差集、同路异义、重复、开关和隐蔽路径，不能靠总数抵消。
- [022 核对记录](../ARCH-BE-022-csharp-api-migration-inventory/tasks.md) 的 152 个 JS 候选、37 个常规和 51 个 Integration 无匹配、34 个反向未匹配键、41 条隐藏路径（含 4 个 410，另查 404/405）均需按现状重算。特别核对 7364369 后 plc_facts 读端结构检查、故障分类、v3 ingest_contract、fullSample 缺省的 409 和游标不推进。开始、每批交接点和最终 QA 复查漂移。新增、缺项、改名、分组变化、文档与实现实质冲突逐项保留原号和证据，暂停受影响链路，不自行选边、吞项或改变分母。无业务影响的生成顺序、内部类型名可记录映射。改变合同、风险、写面或验收须 PM 新 Revision 重批。已批准范围内的实现缺陷直接修复复测。

下表编号省略 PW。先验 A+B，按依赖提前 D 的身份及基础数据，再完成 C、D 和后续各批。提前执行仍按原号只计一次。每批先固定 TS + Python 适用用例和无页面客户端对照，再复刻、做四组受影响页面与累计回归。

| 阶段 | 原批及编号 | 项 / Integration | 必须核准的业务结果 |
| --- | --- | ---: | --- |
| 基线 | A 229、232–234 | 4 / 0 | 登录、me、刷新、退出撤销、权限投影、票据隔离、失效与拒绝 |
| 基线 | B 223–228、154–160 | 13 / 4 | 共享与本地字段版本、历史引用与删改保护，计划按 id 和 taskNo 回查，实绩锁、冲突与派工保护 |
| 1 | D 161–164、212–222、230–231、235–240 | 23 / 0 | 根与健康实际响应，个人资料、改密、用户管理与权限即时变化，项目及字典项关联、重复和引用约束 |
| 1 | C 148–153 | 6 / 2 | 基于 B 联查同号与无同号计划、实绩，部分更新与幂等。集成省略 productionStatus 在更新时也为 running，验完成单重开及其他未传值保留 |
| 2 | E 177–208 | 32 / 6 | 字段、班组、班次、版本复制和生效冲突，日历跨日、记录、集成读取与写入 |
| 2 | F 165–176 | 12 / 4 | 依赖任务号及字段，启用项、结果明细与重复上报、查询及 SPC 统计，核空集与边界 |
| 2 | G 091–129 | 39 / 19 | 类型和字段先行，维护、故障、停机记录及其关联、时间交叠、变更和集成回查 |
| 3 | H 001–018 | 18 / 3 | 来源登记、停用、v2 512 点和显式 v3 1024 点边界、能力探测、批内隔离、乱序补报与 latest，消费者租约、待处理、确认和失效 |
| 3 | I 066–090、130–147 | 43 / 4 | 依赖来源和指标登记，设备与监视配置、槽位、发现、写入、快照、按任务及历史回查，禁用或错配拒绝 |
| 4 | J 022–065 | 44 / 9 | 按观测与配置依赖核价目、小时价、生效边界、采样、用量、任务归集及精度，重复与缺测不误计 |
| 5 | K 019–021 | 3 / 0 | 合成控制代理核操作范围、授权验证、门禁令牌签发、过期、错误对象及重放语义，不发送命令 |
| 5 | L 209–211 | 3 / 0 | admin 状态查询、初始化与升级两条合同和禁止补表的安全差异，见 §3 |

新增工作量为 29 + 83 + 61 + 44 + 6 = 223，其中 47 项 Integration。PW213 即使已有同路径也须按 D 完整对照。清退按 §4 在全量功能候选上顺序执行，再按 §6 重跑最终矩阵。

## 3. 每项都要满足的合同

1. 按 [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md) 单 API 工程、FastEndpoints、模块 manifest 及 Registry、Service、EF Core 和单一 Oracle MySQL Provider 独立实现。禁止代理 Python、双路由栈、占位成功或测试数据进入正式响应。保留原生配置与开发启动。沿用现有 OpenAPI 生成链，开发环境两条 JSON 一致，浏览器核对 `/docs`、全量分组和可执行示例。路由启停与文档同步，重复、缺依赖或错配拒启。停用后不残留隐藏入口。
2. 每项比较方法、大小写、路径变量、Tag 和 `- Integration` 后缀、operationId、security、参数位置与编码、必填、缺省和 null、未知字段、枚举、上下限、精度、分页排序、状态和错误信封、响应头与数据。验证正常、边界、非法、无权限及依赖失败等适用案例，记录实际验证顺序。动态主键按业务键映射，生成时间按真实事件比对，不抹掉状态、时差和精度差异。
3. 逐方法列匿名、用户、服务、可信集成、来源登记和租约条件。覆盖 legacy/actions、admin、supervisor、operator、读写子集、无权、降权、撤销、过期、错签与跨端拒票。保护请求复核当前身份。PW144 指标发现免 Token，机器端有独立约束。不得以 Tag 推导访问权、复用用户会话或放开整组。51 项各用隔离客户端验正反例。
4. 逐条核对 Python 未入 OpenAPI 的别名、退役机器路径及后继，包括 by-taskno 与隐藏 by-task、计划 dispatch claim/report、计划 actions 及实绩 supplement-plan。兼容路径同权同效，退役按原方法验 410、错误 key、reason、无解析及无副作用等实际合同。旧匿名 POST plans 不可用。前端孤立封装、动态拼接和未匹配请求单列出处，禁止凭封装恢复旧动作或新增公开操作。
5. 按 [共库规则](../../../plans/ARCH-DOC-004-pw-dual-stack-shared-database/spec.md) 核表、索引、约束、排序规则、可空、默认、版本、锁和历史。两端均可写时用不同样本分别 Python 写 → C# 读、C# 写 → Python 读，以业务键、详情、列表和数据库终态交叉证明。单向权限只验获准方向。每笔仅经一端提交一次，无失败换端补写或未知结果重试。并发以两个独立请求同步竞争，覆盖重复业务键、同版本更新、引用与删除、租约争用、批中失败、提交前后断连。证明锁等待、幂等、原子回滚或未知结果核账。禁止以全库固定 revision 控制业务可用性，实测无关版本变化、缺必要结构及恢复。
6. 上海时间贯穿输入、MySQL DATETIME 原精度、查询、API、显示与导出。核对会话 +08:00、外部偏移转换一次、%2B、UTC 与上海宿主一致、自然日跨班、事件及保存时刻。按 [014 r1](../ARCH-BE-014-pw-inclusive-time-ranges/spec.md) 仅计划、实绩、任务质量、采集历史四条 GET 验默认半开和 endInclusive=true、相等上界及反向错误。保留其余接口各自时间语义。
7. **特权边界。** PW209 对隔离表真实只读，验证 admin 及拒绝。PW210、211 保留完整请求、鉴权、返回、错误及审计合同。Python 两操作按 metadata 补表，与共库治理冲突。两端先在确认全部模型表存在、无 DDL 权限的隔离库用正式 HTTP 实测 admin 无缺表成功、零创建、前后表清单一致及越权拒绝。缺表补建分支仅在独立测试宿主替换最末端 DDL 执行能力，用缺表、无缺表、失败和目标不符样本验处理与返回，明确标记模拟。正式 C# 经鉴权后对需要补表的动作安全拒绝，禁止假成功，按 Python 维护失败合同固定错误码及错误信封，记录与成功补表的差异并验证无 DDL。应用无建表权，无开关可解锁。不得经 HTTP、EF、脚本或回调补表。真实动作须另审目标、备份、恢复和迁移。若无法安全隔离则阻塞。控制代理、PLC、集成只用本地合成身份、请求和数据，真测 HTTP 与允许的持久化，外部执行仅用隔离替身，禁止实际设备、AW、外网和生产凭证。分别报告合同、拒绝、替身及未执行的真实效果。

## 4. 旧实现退出及恢复

以 [026 r2 §4–5](../ARCH-BE-026-csharp-task-fields-plan/spec.md) AC1–AC7 为最低回归要求，端口、测试身份和资源改用 §5。批准 r1 后将原 C、D 的阶段性 Owner 决定合并至本单范围批准与最终验收。Development 先按下列顺序保存可恢复差异、构建输入和候选摘要。每一步通过才可进入下一步。交接后 fresh Verification 在自己的环境独立重建并按同一顺序复验三份快照，最后验正式树。任何中间失败均阻断统一通过。中间快照仅用于回归与恢复。

1. **清退前。** 全量功能已装配，确认 008 仅测试可达、024 与共享存储无回落。复验 025、026 已接受行为及 023 无库测试。每步均在新输出执行锁定还原、编译、单元、进程、隔离库、Swagger、认证、B 全矩阵与四组计划页面。含真实到期等待、刷新退出、跨端错票、降权、故障拒绝、字段冲突和计划锁。实绩写入与 B 只读保护用例分开。逐步核累计退出负例、受影响业务和产物。
2. **先退出 008。** 按引用移除 `app/Plan/` 旧 manifest、契约、持久化、服务、校验和端点，保留 `Workflow/`。退出 PlanDbContext、plans.coil_no、旧异常转换、序列化、示例、Database 旧绑定及 Modules:Plan 默认和启动依赖。仅兼容旧 false 空操作，true 拒绝。定向退役 tests/infra 下 plans.sql、旧 mysql.compose.yml、tests/scripts/run-mysql-tests.sh 和对应夹具。迁移精度、时间、并发、日志和配置断言。验证匿名写不存在、同路 GET 未授权拒绝、授权返回 taskNo 合同。此时 024 仍保留。
3. **再退出 024。** 上一步全部通过且共享认证无未决风险才继续。移除独立存储及回落、AuthDatabase/AuthContext、PersistentAccounts、UserDatabase、独立签名配置、3310 白名单、auth_users/auth_revocations/auth_initialization/auth_history 映射、Maintenance/Auth 专属代码与 SQL、Auth001 嵌入资源、persistent-auth-check.mjs 和专属示例。auth-schema、auth-admin、auth-revocations 旧参数须在连接和启动前拒绝。保留 025 身份绑定、签发方、受众、jti、密钥隔离和撤销。共享模式为唯一正式存储。023 AuthHost、MemoryStores 仅在独立 tests 构建可用，不得注册到正式 DI 或产物。
4. 每步在空目录执行 Release 构建、`dotnet publish -c Release --no-restore` 本机输出及启动检查，查文件、程序集、资源、运行路由、OpenAPI、旧命令和配置，排除残留、夹具与秘密。检查运行文档和现行链接，历史 bundle 保留。失败即停后继，按差异仅恢复本步前已验源码，保护并行工作，不复活匿名入口、不恢复旧数据库。QA 失败回 Development，修复后更新候选与摘要并重新交 fresh QA。

## 5. 两轮隔离环境与测试授权

仅在精确批准后，允许 Development 与 Verification 串行、各自从零建立以下资源。所有 TCP 入口只绑定 `127.0.0.1`。每轮 Python 与 C# 同库同表，角色间完全分离。候选间以已核对的合成夹具复位和独立样本区分，禁止用 DEV 数据证明 QA。

| 用途 | Development | Verification |
| --- | --- | --- |
| 仓根私有目录 | `.local/ARCH-BE-028/dev/` | `.local/ARCH-BE-028/qa/` |
| Docker 容器 / 数据卷 / 网络 | be028-dev / be028-dev-data / be028-dev-net | be028-qa / be028-qa-data / be028-qa-net |
| SharedDev:Isolation、MySQL、库 | FullApiDevelopment、3329、be028_dev | FullApiVerification、3330、be028_qa |
| C# / Python 应用账号 | be028_dev_web / be028_dev_py | be028_qa_web / be028_qa_py |
| C# / Python / JS / TS 端口 | 18128 / 18028 / 5228 / 5229 | 18129 / 18029 / 5230 / 5231 |

- 先登记角色、路径、进程归属、端口、镜像摘要和资源名，确认空闲无冲突再创建，运行后补 PID、容器 ID、挂载、网络和实例 UUID。占用、身份不明或前置不足即停止相应操作，不接管、不换到旧目标。仅准拉取 MySQL 8.4、创建并启停表中专属 Docker 资源，禁止其他 Compose、业务镜像构建和项目部署。依赖按仓库锁和声明源还原。工作副本仅取相关公开源码与锁，隔离 HOME、缓存、构建、日志、浏览器资料和 User Secrets。不得复制现用 .env、秘密、数据库或用户数据。
- 每轮仅允许专属管理员创建空库和限定来源的临时账号。专属迁移身份仅在该空库执行仓内冻结的 Python Alembic 正向链至核准单一 head，运行前记录 revision、SQL 范围和目标，核实迁移后表、列、约束与模型一致。无合规路径或缺表即阻塞，不新增迁移、不用 metadata 或 EF 补表。独立夹具身份仅对合成样本准备、回查、复位。允许专属管理员在本轮撤销和恢复授权、定向中断本轮连接、调整并恢复隔离实例时间与严格模式，结构缺失用测试替身或受限可见性，不破坏表。不得碰其他环境。
- 按 PW 号列出每表 SELECT、INSERT、UPDATE、DELETE 和锁所需授权，按冻结合同逐项核对后发放本轮所需最小并集，限该库、表与来源，无全局、授权转授、DDL 或管理权限。仅合同确需物理删除才给 DELETE。账号管理限合成用户，历史、版本、审计、撤销按语义保护，退出仅专用允许用例开启最小追加。核对 USER()、CURRENT_USER()、有效 grants 和拒绝用例。应用不用管理员。每轮每端独立生成凭证和签名材料，禁止写入源码、日志、参数、截图和证据。
- 扩展 [SharedDevStartup](../../backend-csharp/Configuration/SharedDevStartup.cs) 与 [SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 为上述精确元组。仅 Development 环境、显式 User + SharedDev、独立单来源 secrets、TLS、实例和账号匹配、严格模式及 +08:00 方可运行。新增模块缺省关闭，仅对本单目标显式装配，允许 Task、PlanWorkflow 在本单回归。旧 None、025 和 026 限制不放宽，各组合错配、旧参数、混合来源与缺密钥均拒绝。原有目标仅做无连接配置负例。本单不得访问 3307、3310、3325–3328、5190、5191、8000、18108 及任何旧服务。
- 023–026 既有测试先做引用及副作用清单。保留 025、026 适用的配置、防误写、HTTP、浏览器和故障断言。对 `be026_http.py`、`be026-browser.cjs` 等提取无副作用断言或编写 028 专用入口，显式传入本轮目标、样本和由本轮记录核实的 PID，验证错轮拒绝。禁止直接运行写死旧端口、目录、PID 或样本的脚本。旧 024–026 已回收资源不重建。保护 025 r3 的 `.local/ARCH-BE-025/r3/c11/`、027 通知记录及其他任务资源，发现旧残留只记归属，不读取内部数据、不做清理。
- 运行中只用本轮进程和回环通信，关闭后台任务与外部调用。异常立即停写、按业务键只读核账、保存脱敏证据，禁止重发。阶段结束停止所属进程及容器，销毁临时登录与密钥，登记所留快照、卷和证据用途。返工先核属主、按需重置专属合成环境。终验后确认正式树整合和证据持久化，按登记 ID 定向移除两轮容器、卷、网络和目录，复核占用、挂载及剩余资源。禁止全局清扫。若受阻记录路径、原因与清退触发条件。

## 6. 双前端全页面验收

1. 分别从 [JS Registry](../../frontend-javascript/src/app/moduleRegistry.js) 和 [TS Registry](../../frontend-typescript/src/app/moduleRegistry.ts)、manifest、路由、菜单、权限、动态导入、API 封装与实际网络生成逐版清单。送审静态参考为每版 13 个 manifest、40 个唯一路径声明。排班开启时 38 个画面含隐藏 /auxiliary/shift 和动态 /quality/control/:id，另有 /scheduling 跳转与停用的 aiis_demo/example。排班关闭减少 3 页和 1 跳转。另验 /login、根入口、默认落点、dashboard 关闭空路由、未授权直达、未知路由和刷新。按运行结果补齐实际入口、弹窗、页签和二级操作。停用项验菜单、直达及请求均不越界，禁止为凑数启用样例。
2. 每轮原版隔离副本按锁安装，分别 pnpm build，TS 执行项目类型检查。仅对子进程设置 VITE_APP_PORT、VITE_PROXY_TARGET、VITE_API_BASE_URL=/api/v1，关闭 mock、演示登录、自动开窗。对照项目配置设置排班与合成角色授权。Vite 仅回环 strictPort。依次执行 **TS → Python、JS → C#、TS → C#、JS → Python**。每次停止本轮旧代理，核对唯一目标和后端实际请求，换非持久浏览器上下文重新登录。禁止凭据复用、按路径分流、拦截伪造响应、修改源码或使用前端语言分支。
3. 每个组合、每个可达页面均用真实浏览器覆盖中英文、三角色可达或拒绝、菜单与直接访问，分列 legacy/actions。对有权角色逐项操作适用的查询、分页、筛选、详情、增改删、批处理、状态变更、确认取消、上传下载、回查、刷新持久化、空态、异常、校验与会话失效。动态路由至少有效、缺失和越权 id。无权核菜单、按钮和直调 HTTP。每组独立样本，禁真实导入和外发。不可写页面不虚构操作。无 UI 的 Integration、机器与其他未触发项由隔离客户端逐条补齐，静态页面留无请求证明。
4. 按版本、组合、开关、路由、用例、角色、语言、PW 号记录预期与实际、页面结果、网络状态、服务端对应请求、数据回查及差异。保留脱敏失败证据。未匹配、前端自身故障、基准不可运行和动态漏页逐项列为阻塞，禁止以另一版、另一组合、封装命中或 API 成功替代。无需交互或条件互斥的格子写明依据并由 QA 复核。

## 7. 写入范围、交接与通过条件

- PM 仅本 spec。批准后 Development 仅本目录 tasks.md 和下列直接相关文件。以 `platform-world/backend-csharp/` 为根，限 Program.cs、Configuration、Common、Infrastructure、app 内本表模块与公共依赖、§4 旧专属文件、AIIS.Backend.Api.csproj 资源及测试排除、无秘密 appsettings.json 安全默认、tests 下现有测试工程与 fixtures、scripts、infra、README 双语和 CODE_INDEX.md。允许按 §4 定向删除已无依赖的旧专属项。只同步根和 platform-world README 双语及 contracts/pw-api-{standard,index,integration-guide} 双语中 C# 当前覆盖、入口、限制与链接，禁止改公共业务合同。主会话只同步所属 PLAN 和 plans/README 双语索引及转达决定。运行材料仅 §5。禁止修改 Python、JS、TS、AW、迁移、依赖版本与锁、真实配置、历史 bundle、部署、Git refs 或远端。需要新增依赖须先修订。
- 020 r2 原生配置沿用，r3 回退草案未批。025 r2 C1.1 历史 dev_blocked、r3 等本人核验、r4 未批，均不由本单代办。027 r1 QA 通过待终验，017 Windows、021 Docker 交付独立。禁止把本地 publish 或测试容器解释为发布、交付镜像或真实采用。
- 按 aiis、project-governance、backend-arch、interface-lineage-audit、frontend-ui 执行，脚本用 backend-script-tooling，索引用 code-document-indexer，涉及语言资源用 i18n-workflow。dotnet 按 global.json、NuGet.Config 与 locked mode，Python 用 uv 锁，前端用 pnpm 锁。记录版本、命令、退出码、测试计数、差集、受限项、静态与链接检查、运行及日志脱敏结果。开发终端简洁文本，落盘 JSONL，关键写操作及拒绝可追溯，禁凭据和敏感正文。
- **统一通过条件** 为 §2 每号一行可追溯，240 无漏重，51 项集成和全部隐藏、反向差集闭合，§3 正反例与适用 SQL 双向证据齐，§4 各步和最终干净产物通过，§5 两轮独立，§6 四组逐页无未决阻塞。按实际分别汇总真实 HTTP、SQL、浏览器、替身、禁止执行、未通过数量。只有 §3 明列的安全差异可以按限定范围验收。不得掩盖失败或外推现场效果。
- Development 在正式树核对候选与已测副本、构建和启动入口一致，tasks.md 持久化可重算矩阵、候选摘要、恢复方法、证据及限制后发出 developer_handoff。主会话用 fresh context 启动 Verification，仅写 checklist.md，自建 QA 环境独立复算与全量复验。返工后重验同一新候选，漂移先重新核对。独立 qa_passed 后才交 Owner 统一终验。每次交接分列正式树整合、隔离验证、目标未采用及临时资源去留。当前已获范围批准，待 Development 实施，尚无 QA 或 Owner 终验结论。PM 交接无临时资源。

---

## 8. ARCH-BE-028 r2 已批准增量

**Human Owner 范围批准记录**　PM 代录 Owner 交互原话，送审稿 SHA-256 为 `63507329330eb5f03adad8549226ef0af58ab3a2f511e94d833f6638eb26f3f8`。

> 批准 ARCH-BE-028 r2，按 §8 完整实施并统一验收

本次为范围批准。Development 保留 [r1 实施记录和恢复点](tasks.md) 中的迁移、资源、候选、A+B 部分回归和阻塞，按 r2 接续实施。尚未交 QA 或完成终验。

**r1 复算**　取本文件前 15 行，将第 2 行还原为 `Revision: r1`，第 6 行还原为 `Handoff: Human Owner 已批准 ARCH-BE-028 r1 全部范围，交 Development 实施与自检`。拼接两行原文（第 16、17 行），跳过新增的三行版本说明，再接第 21 行起至 §7 末尾共 102 行。按 UTF-8、每行含 LF，原 119 行 SHA-256 为 `a37eb0946901fffe459e7d1954612dcd32e648eeb5b29135e7d8bbca42a64d51`。r1 送审摘要与批准原话见 §1。

### 8.1 变更理由和目标

Development 在隔离 MySQL 8.4.6、上海及 UTC 两个 Python 宿主下，实测下表 17 项非空响应时间缺少 `+08:00`。PW229 同一用户 C# 已带偏移。PW164 两轮将 `2026-12-21T05:20:05Z`、`2026-12-21T07:20:05+00:00` 直接存为当日 05:20:05、07:20:05，上海应为 13:20:05、15:20:05。详见 tasks.md 的 first-probe.out、utc-probe.out、两份 d028 样本、me.out、ab1.out、zprobe.out 记录。源码显示 TS 两页依赖带偏移时间，JS 两页有按宿主解析或显示的风险。

Development 在 UTC、Asia/Shanghai 两种非持久 Chrome 上下文抽查原版页面。可见 supervisor 行（8 个单元格）的 users.created_at 与 BE028SPC 行（7 个单元格）的 quality_spc_measurements.measured_at 均为 `2026-12-23 10:06:01`。Python 用户列表、SPC 数据和统计均返回 200。两个时区下 TS 两行时间均显示 `-`，JS 同列均显示 10:06:01。两版连接当前 C# 候选时登录及 me 均为 200，上述三个业务接口均为 404，尚未实现。证据见 [Development 记录](tasks.md) 的 ui2.out、ui3.out。本次抽查未覆盖 §6 全矩阵，也未证明修正 Python 后 JS 必须改动。

r2 仅调整 §1、§2、§6 的对照版本和 §7 的写入限制，按 §3.6 先修正 Python 基准，再用同一合同验 C#。保持 54 组、240 项、51 项 Integration、隐藏与反向核对、§3.7 原安全限制、§4 顺序、§5 两轮隔离和一次统一终验。**无时间差异豁免**。不得让 C# 仿错、降低 025 的 me 要求或通过修改公共规范消除差异。

### 8.2 R1　Python 最小修正清单

下表路径相对 `platform-world/backend-python/app/`。仅允许改指定字段的解析或输出，按实际需要取最小文件子集。保持原字段名、层级、空值、缺省、类型、列精度及错误合同，复用既有业务时间工具，禁止全局编码器、ORM、通用响应层或模型默认值改造。

| PW | 允许修正的字段 | 允许触达的文件与边界 |
| --- | --- | --- |
| 161、163、164 | 项目本身 startDate、endDate、createdAt、updatedAt | `project/schemas/project_out.py` 的 ProjectOut 及详情继承字段。仅 164 的 startDate、endDate 新写入可在 `project/schemas/project_in.py` 的 ProjectCreate 或 `project/services/async_project.py` 的 create_project 选择一处转换 |
| 175 | 测点 time | `quality/schemas/quality_out.py` 的 SPCDataPoint，必要时限 `quality/api/routes.py` 的 get_spc_data 输出 |
| 215、217、218 | 字典 createdAt、updatedAt | `system/schemas/system_dict.py` 的 SysDictResponse |
| 216、220、221、222 | 字典项 createdAt，216 仅嵌套 items | 同文件 SysDictItemResponse。两组字典如需调整 model_dump，仅限 `system/api/routes.py` 对应输出 |
| 229、230 | 当前用户 createdAt | `user/api/v1/auth.py` 的 GET、PATCH me 响应，禁改令牌、过期、撤销或登录 |
| 236、237、239、240 | 用户 createdAt、updatedAt | `user/api/v1/users.py` 的 serialize_user |

非空业务时间按上海时间输出明确 `+08:00`。先核来源与存储语义，禁止猜测未知历史时区。PW164 新写入对原已接受的显式偏移按瞬时换算一次，无偏移按上海本地日历解释，不扩大解析范围。原先误存行不回填、不批量平移，记录历史风险，真实数据处置另审。仅增补 `platform-world/backend-python/tests/test_be028_business_time.py` 的直接回归用例，隔离联调脚本和证据按 §5 存放。不得扩到 163 的任务、里程碑或其他未经逐项授权的字段。共享处理器天然覆盖的同操作隐藏别名须同权同效并复验，禁止单独扩改其他路径。

### 8.3 R2　两页按实测决定

先用冻结原版 JS、TS 对照原版 Python，再用原版两前端对照修正 Python。分别记录上海与 UTC 浏览器下相同事件的原始响应、实际显示和适用导出。仅当修正后有效响应在原 JS 仍可实证页面或对应导出存在时差时，才允许逐页修复。未复现的页面不改。以 `platform-world/frontend-javascript/src/app/` 为根，仅限 `system/views/user/index.vue` 的创建时间列和 `quality/views/spc/index.vue` 的测量时间两表及复用该格式化的 CSV。复用现有 JS `@/utils/date` 的 formatShanghaiDateTime，按 TS 对应页处理缺失或无效值为 `-`。禁止改共享工具、TS、其他页面、布局、文案、查询规则、导出结构或接口封装。浏览器测试材料仅按 §5 保存。

### 8.4 验收与恢复

1. **AC1 原版可重算。** 保留 r1 冻结清单、原始差异及旧版脱敏样本。DEV 和 fresh QA 在各自环境独立复现 17 项及 PW164 存储错误、两版原页面对照，记录真实结果，原缺陷不得算作通过。逐项列 PW、方法路径、字段 JSON 路径、序列化调用方与别名、宿主、业务键、输入、SQL 列值与精度、原始 HTTP 及页面证据。不得在比较前统一补后缀、截断或吞掉空值。
2. **AC2 修正后复验。** 两端在 UTC 和上海宿主、数据库会话 +08:00 下用独立合成样本实测。PW164 覆盖上述两值、+08:00、其他正负偏移、跨日、原允许无偏移、缺省、空值、非法值及适用小数秒。核原表精度、SQL 终态、161/163 双向回读及旧样本未变。17 项逐字段核非空及适用空值、事件与存储、精度及后缀，生成时间按真实事件核对。回归所有共享调用方，含项目统计与详情嵌套、字典隐藏别名与删除保护、SPC 统计及筛选、身份权限与会话。核 OpenAPI、实挂与错误响应无越界变化。其余实质差异、共享副作用、时区来源不清或任何未解决页面错误按 §2 暂停，禁止类推扩项。
3. **AC3 再冻结与全量验收。** 先在隔离副本验证修正 Python 与原 TS，按 8.3 判定 JS，再冻结修正 Python、最终 JS、未改 TS 的文件清单、前后摘要、可恢复差异和构建入口。保留旧版对照，不以旧结果替代新结果。§6 四组此后统一使用该新基准与同一 C# 候选，各轮重新跑完整 240 项、累计回归、§4 各步及最终四组全页面。两页另验两浏览器时区、中英文、同一事件显示与适用 CSV、跨日和空态，禁止伪造响应。正式工作树逐文件核对已测版本，QA 独立重建两版、复验并分别报告，单次统一终验。
4. **AC4 边界与恢复。** 沿用 §7 分工和技能，Python 用 backend-arch、interface-lineage-audit，页面用 frontend-ui，遵循 uv 与 pnpm 锁。除本节明确增量外所有限制保持。禁止改真实库、历史数据、迁移、配置、依赖、公共合同或执行部署切换。失败暂停后继，保留证据并仅恢复本次改动的已核前像，保护并行工作。r1 与 r2 的 DEV 为同一轮，先复核 §5 所属资源再接续，QA 独立建轮。PM 本次无临时资源。

**r2 送审时建议措辞，保留供核对。实际批准原话见本节开头。**

> 批准 ARCH-BE-028 r2，继承 r1 全部范围与限制，按 §8 仅修正 Python 指定 17 项响应时间和 PW164 新写入时区换算，允许必要测试及修正后原 JS 实测有时差才按需修正 JS 用户、SPC 两页。保留原版对照，按修正基准重跑 240 项、两轮隔离和四组全页面，统一终验。不豁免时间差异，不改 TS、历史数据或真实环境。

---

## 9. ARCH-BE-028 r3 已批准增量

**Human Owner 范围批准记录**　PM 代录 Owner 交互原话，送审稿 SHA-256 为 `171d92ef7404a163f1770b3b9b5fe7f2f4db4c9b235d28034da7f69dfa4a87d2`。

> 批准 ARCH-BE-028 r3，按 §9 完整实施并统一验收

本次为范围批准。Development 保留 [r2 记录](tasks.md)，按 r3 接续 PW021 和关联 PW020 到期处理及其他工作。尚未交 QA 或完成终验。下述增量仅明确 §3.6 的协议边界和 §7、§8 的一处 Python 修复与测试，其他条款继续有效。

**r2 复算**　取前 172 行，仅将第 2、6、19 行依次还原为以下三行。按 UTF-8、每行含 LF，r2 批准版 SHA-256 为 `37ad9c07f20bc596488732c6db79994b78d0acddb31802f67a49f3a504b45f8a`。在复原的 r2 上按 §8 可继续复算 r1。

```text
Revision: r2
Handoff: Human Owner 已批准 ARCH-BE-028 r2，按 §8 接续 Development 实施与自检，待独立 QA 和统一终验
**当前生效版本为 r2。** 依 §8 执行，§1–7 保留 r1 批准正文，除 §8 明确调整处外继续有效。下文 r1 的阶段状态及批准措辞均为历史记录。
```

### 9.1 事实和决定

[公开协议](../../../contracts/published/http-api/control-agent-authorization-verify.zh-CN.md) 第 109、150 行分别示例签发和查验的 UTC `Z`。按根 AGENTS §7 保留协议时间。隔离 MySQL 8.4.6 样本 68630FC80D 中，PW021 一小时签发返回 `2026-12-23T03:34:27`，与刷新后 SQL expires_at 同值但丢失 UTC 标记。两次 PW020 自测允许，决定到期分别为 `02:39:26.743258Z` 和 `02:39:26.746241Z`。同一行 last_used_at 为 02:34:27，created_at、updated_at 为 10:34:26，会话 +08:00，NOW 与 UTC_TIMESTAMP 分别为 10:34:26、02:34:26。详见 tasks.md 的 r2/kpy1.out 与 foundation/r2/K68630FC80D18028.jsonl。仅此样本不能证明所有历史值。

### 9.2 唯一新增写面

- Python 仅限 [async_authorization.py](../../backend-python/app/control_agent/services/async_authorization.py) 的 issue_gate_token 构造 ControlAgentGateTokenIssued 时处理 `data.expiresAt`。以提交并 refresh 后的 token_row.expires_at 为准，对该协议列回读的无偏移 UTC 恢复 UTC 标记，有偏移时保留同一瞬时，HTTP 输出 `Z`。禁止按上海解释、移动八小时、按当前时间重算或使用舍入前值。C# 在既有 K 范围遵守相同协议，不仿制缺陷。
- 仅新增 `platform-world/backend-python/tests/test_be028_gate_token_time.py` 的直接回归测试。联调材料限 §5。禁止修改 Python PW019、PW020、公共序列化、模型、协议、TTL、授权与验证、令牌生成与存储、迁移或历史数据。expires_at、last_used_at 维持协议 UTC，created_at、updated_at 仍按上海审计。禁止推广至其他时间字段或票据。无设备、AW、真实身份、外网调用或现场指令。

### 9.3 验收和接续

1. **签发与精度。** 两轮分别留存原版与修正版摘要和脱敏证据。UTC、上海宿主下核 SQL 会话、时钟和列精度。两端各用本端 admin 会话独立签发给合成有效对象，覆盖默认 2 小时、1 和 12 小时、越界及无权拒绝。回查 HTTP 的 UTC 到期必须与实际 DATETIME(0) 逐秒相等，零容差。以请求前后 UTC 时间包围生成时刻，另核加时长后的列舍入，最近整秒误差最多 0.5 秒，覆盖进位、跨日。不得用该误差容忍提前或延迟失效。
2. **双向与边界。** Python 签发由 C# 查验，反向另用新样本，并验各自本端。只传本轮合成 gate token，不复用登录会话或 JWT。仅 `authorization.self_test` 可允许。按实际 SQL 到期验到期前、相等、之后，严格 expires_at 大于 UTC 当前时刻才可有效。等值以确定时刻测试补证，实际 HTTP 在边界两侧复核，可用专属合成临界夹具，不改正式时钟逻辑、TTL 或原票历史。验证同票连续两次有效自测允许、use_count 逐次加一、last_used_at 对应 UTC 使用时刻。PW020 成功决定独立按 300 秒输出 UTC `Z` 并保留原精度，禁止混作签发到期。无票、错票、过期、身份不符和错域按原合同拒绝，核状态、错误、适用空值且无成功使用副作用。核 PW019 范围不变，禁止记录令牌、摘要、凭据或敏感正文。
3. **统一交付。** 依 §5 沿用已核属主的 DEV 轮，重新冻结修正版并核基准差异，复验 K 及调用方。未受影响的 r2 阶段证据可保留。失败停相关链路，保护并行改动并仅恢复本增量前像。fresh QA 另建独立轮。两轮均不得省略最终 §4、240 项、四组全页面及 §7 统一通过条件。无新增差异豁免，其他实质冲突仍按 §2 暂停。PM 无临时资源。

**r3 送审时建议措辞，保留供核对。实际批准原话见本节开头。**

> 批准 ARCH-BE-028 r3，继承 r2 全部范围与限制。按 §9 仅增补 Python PW021 签发响应从实际落库到期时刻恢复 UTC Z 及最小测试，双端核验签发、查验、到期与重放。不改 TTL、授权、存储或历史，不接设备。沿用 DEV 轮，独立 QA 新建一轮，完成 240 项与四组全页面复验后统一终验。

---

## 10. ARCH-BE-028 r4 已批准增量

**Human Owner 范围批准记录**　PM 代录 Owner 交互原话，送审稿 SHA-256 为 `f81732341464b8007379f7f4689bdb11b9c739d6ec6feaabd8eb3be0494b98f1`。

> 批准 ARCH-BE-028 r4，按 §10 完整实施并统一验收

本次为范围批准。Development 保留 [r3 实施记录](tasks.md)，按 r4 接续 PW041 修复、复验和其他工作。尚未交 QA 或完成终验。除本节限定增量外，§1–9 继续有效。

**r3 复算**　取前 209 行，仅将第 2、6、19 行依次还原为以下三行。按 UTF-8、每行含 LF，r3 批准版 SHA-256 为 `89640b8ec83b940f2f2efbf679b32d84b845b4ac764a42b009cf361a208bf712`。在复原的 r3 上按 §9、§8 依次复算 r2、r1。

```text
Revision: r3
Handoff: Human Owner 已批准 ARCH-BE-028 r3，按 §9 接续 Development 实施与自检，待独立 QA 和统一终验
**当前生效版本为 r3。** 按 §9 执行，§1–8 保留历次批准正文，除 §8、§9 明确调整处外继续有效。r1、r2 的阶段状态及批准措辞均为历史记录。
```

### 10.1 事实与风险

DEV 的 stage0e/ts-py-zh-v.out 记录 TS → Python 样本 C8C30A64C7 在 PW041 `POST /api/v1/energy/write-sources` 返回 503。主开发报告两次独立只读 SQL 核账均见本轮合成键 `uxC8C30A64C7S` 已持久化、启用且未删除。该键只留作核账，禁止重发、换端补写、改删或接入采样。按 §5 在终验后随专属环境清退。

测试授权漏配 energy_ingest_receipts 的 SELECT。[登记服务](../../backend-python/app/equipment_observation/services/energy_write_sources.py) 已 flush 新行，在显式提交前查询历史身份失败。[路由](../../backend-python/app/equipment_observation/api/routes.py) 捕获 DBAPIError 并返回 503，[会话依赖](../../backend-python/database/session_async.py) 正常退出时仍可能提交，造成未完成冲突检查的来源生效。该路径应回滚，不能按提交结果未知放行。[来源登记](../../../contracts/published/http-api/energy-registered-ingest-v1/README.zh-CN.md) 与批量样本上报分开，后者的重试约定不适用于本次登记。

### 10.2 唯一新增写面

仅允许修改 `platform-world/backend-python/app/equipment_observation/services/energy_write_sources.py` 的 create 及必要异常导入。在 flush 成功后、显式提交前，仅对历史身份查询抛出的 DBAPIError 执行本事务 rollback，再原样抛出，沿用既有 503 和 `equipment_observation.not_ready` 信封。仅新增 `platform-world/backend-python/tests/test_be028_energy_write_source_rollback.py` 直接回归测试。不得前移查询、改锁序、变更 409 或 commit_unknown、吞异常、重试或扩大到其他写入。禁止改公共会话、路由、依赖、数据库结构、历史数据、权限模型、前端、公共合同和真实环境。本增量不改 C# 输入或清退实现。

### 10.3 验收与清退衔接

1. **故障与正常路径。** DEV 与 fresh QA 各在 §5 本轮隔离环境，用新键分别验证两端。保留修复前证据，以直接测试复现查询异常，核回滚、原异常传递及未进入成功提交。正式 HTTP 仅在专属应用缺少该查询权限时验证 503，独立连接按键确认零新增，PW028 列表不可见。补齐必要 SELECT（id、producer_id、target）后另取新键验证成功、对端读取、重复键与历史身份冲突 409、拒绝无额外行或回执改动。历史身份只用本轮合成数据。按 §5 预登记、复核和撤回增量权限，禁止额外写权或触碰原失败行。记录故障阶段、信封、SQL 前后状态与回查。任一异常停写核账，不重放。
2. **影响面。** 重冻 Python 修正前后清单与差异，复核 OpenAPI、调用链及真实入口。复验 PW041、PW028、PW035、PW022 和关联能源来源可用性、四组相关页面，启停和软删仅用本轮新建成功样本。保留原故障证据。失败仅按前像恢复本增量，保护并行工作。
3. **阶段证据。** 若逐项核明 stage0e 的 C# 源码、测试、锁、构建输入与产物摘要未变，且 Python 差异仅限本节并未进入已测链路，可沿用该快照已通过的独立 §4 检查。记录每项输入摘要、既有结果及未受影响依据，继续未完项目，不因本单点修正重启无关的还原、构建、B、认证或真实到期等待。依赖 PW041 的结果须重测，无法证明独立时重跑相关门槛。不得移用 stage0d 或失败 stage1 结果。修复专项和当前 §4 门槛全部通过才可退出 008，随后依序退出 024，各后继快照仍完整执行 §4。若 C# 候选改变，按 §4 重新核验新候选。
4. **最终验收。** 沿用本轮 DEV，fresh QA 独立建轮并按序重建复验三份快照，禁止以 DEV 记录替代。两轮均在最终基准上完成 240 项、四组全页面、§7 统一交付与一次终验。无差异豁免，无新增环境。PM 无临时资源。

**r4 送审时建议措辞，保留供核对。实际批准原话见本节开头。**

> 批准 ARCH-BE-028 r4，继承 r3 全部范围与限制。按 §10 仅修复 Python PW041 在历史身份查询失败时的局部事务回滚并增加直接测试，复验受影响链路。保留可证明未受影响的同快照检查，按原顺序清退，完成两轮隔离、240 项和四组全页面复验后统一终验。不改公共会话或真实环境。

---

## 11. ARCH-BE-028 r5 已批准增量

**Human Owner 范围批准记录**　PM 代录 Owner 交互原话，送审稿 SHA-256 为 `fee80cebabdc2a43e3d2368cc02bcc6b35a48775014eb5c9ca1214935cac949f`。

> 批准 ARCH-BE-028 r5，按 §11 精简独立 QA，接受列明的抽测风险并统一终验

本次为范围批准。Development 继续完成 r4 全部开发与自检，按 §11.1 核对最终候选并交接 r5。尚无独立 QA 结论或 Owner 终验。

**r4 复算**　取前 248 行，仅将第 2、6、19 行依次还原为以下三行。按 UTF-8、每行含 LF，r4 批准版 SHA-256 为 `581248fa889102e1df6b34e8109106bb8e9e88dad4abf7b321b973e544034fb5`。在复原的 r4 上按 §10、§9、§8 依次复算 r3、r2、r1。

```text
Revision: r4
Handoff: Human Owner 已批准 ARCH-BE-028 r4，按 §10 接续 Development 实施与自检，待独立 QA 和统一终验
**当前生效版本为 r4。** 按 §10 执行，§1–9 保留历次批准正文，除 §8、§9、§10 明确调整处外继续有效。r1–r3 的阶段状态及批准措辞均为历史记录。
```

### 11.1 生效范围和交接

本节替代 §1–4、§6–7、§8.3–8.4、§9.3、§10.3 中要求 **Verification** 对中间快照、旧基准、四组页面、角色语言及自然到期重复全测的部分和相应通过条件。§2–3 的最终 API 逐项独立验证、§5 双轮隔离及回收、写面、特权限制和其余要求不变。不得将本节抽样用于 Development。

Development 完成 r4 原定验证，保留 [tasks.md](tasks.md) 的历次证据、失败和恢复链。批准后按 r5 核对正式树最终候选、差异、清单摘要、构建与启动入口，注明复用证据对应的版本和影响分析。不因改版重跑输入未变且证据完整的开发矩阵。变更、缺证及未决差异仍须闭合。仅在精确 developer_handoff 后启动 fresh-context Verification，自建 §5 QA 环境，从正式树独立构建并使用新样本，禁止复用 DEV 运行环境、业务数据或直接采信其结论。

### 11.2 必须独立全测的最终候选

1. 依 §2、§3 重算 54 组、240 项含 51 项 Integration，逐号对照最终 Python 与 C# 的运行 OpenAPI、挂载、实际 HTTP、公开合同及全部适用正反例。核隐藏、别名、退役、反向差集、错误信封、Swagger UI 分组与执行示例。逐操作保留身份、权限、legacy/actions、拒绝、失效、配置开关、依赖失败、授权方向及 SQL 终态证据。共库双向用不同样本，核一致性、锁、并发、幂等、原子回滚、提交前后故障及未知结果核账。无页面操作由隔离客户端补齐。禁止按页面样本缩减 API。
2. 完整执行修正后 §8 时间 17 项及 PW164 跨时区存储、§9 门禁双向签发查验与精度重放、§10 PW041 缺权回滚及历史冲突。必验维保缺省及显式空周期和有值、字典 409/422 与别名、SPC 整日边界及统计。§3.7 的 PW209–211 无缺表实测、替身、拒绝和零 DDL 证明不变。控制、采集、集成仍仅按隔离授权，无实际设备动作。
3. 在最终版独立执行 §4 的锁定还原、干净 Release 编译、单元、进程、隔离库、认证、B 全矩阵、发布目录和本机启动检查。核 008、024 源码引用、程序集、资源、路由、OpenAPI、旧配置和命令拒绝、无匿名回落、无旧存储及测试夹具泄漏。保留 023 无库及 025、026 适用回归。**用户访问令牌自然到期只在 QA 最终版完整验证一轮**。同一真实等待窗口内两端各自登录，核到期前有效、到期后旧票拒绝及 JS → C# 页面会话失效处置。刷新、退出、撤销、错票及 §9 门禁到期边界另按原合同验，不改时钟或缩短 TTL。候选变动影响认证或该轮证据失效才重验此项。

### 11.3 独立浏览器验证

沿用 §6.1–2 的逐版清单、锁定构建、TS 类型检查、真实浏览器、单目标代理、独立登录及 §6.4 取证。§4 和 026 所涉四组计划页面也按本表执行。按下表取样，不将各行角色、语言、开关和页面交叉相乘。未注明时用 actions、排班开、中文、上海浏览器时区。下列路径相对站点根。按真实授权判断可达或拒绝，不为凑样本放权。

| 组合 | 必测范围 |
| --- | --- |
| JS → C# 全页面 | admin 遍历 §6.1 实际全清单，含隐藏、动态有效与缺失、跳转、登录、根与默认落点、刷新、停用及未知路径。每个适用页面核菜单、直达、请求、数据、主要页签及弹窗，按 §6.3 完整走有权业务主线及适用异常、空态、校验、确认取消、批量、导入导出和持久化。管理员不可覆盖的功能由对应有权角色补齐。 |
| JS → C# 权限及开关 | supervisor、operator 各在 actions 下核完整菜单集合，直达 plan/list、performance/list、quality/spc、system/user，核只读与可写按钮、越权直调及动态 quality/control/:id 越权。legacy 三角色各核登录、默认落点、plan/list 与 system/user 的菜单、直达和权限差异。关排班时 admin 核 scheduling、scheduling/calendar、scheduling/records、scheduling/config 对应入口和请求不越界，核辅助 shift 实际行为，另验 dashboard 关闭及样例停用。 |
| TS → Python 按需基准 | 独立完成两端 API 对照。页面只在 DEV 差异未决、交互预期无法由规范与证据确定、跨组合结果冲突时，用相同角色、模式、语言、开关和等价新样本重现对应步骤。无触发则记录未运行及依据。 |
| TS → C# 风险抽查 | 英文 admin 实测 equipment/observations/admin、energy/observations/admin 的菜单点击、直达、加载稳定后的请求归属、配置回查及能源来源登记与停用。英文 supervisor 核 quality/spc 筛选、统计和 CSV 或按权限拒绝。另用中文 admin 验 plan/list 新建回查、maintenance/log 省略周期新增回查，operator 验 system/user 拒绝。 |
| JS → Python 风险抽查 | 中文 admin 验 plan/list 与 performance/list 同任务号联查、energy/observations/admin 登记及停用、scheduling/calendar 跨日查询。英文 supervisor 验 quality/spc 当日筛选，legacy operator 验 system/user 越权拒绝和默认落点。 |

JS → C# 主线至少贯通字段版本、计划与实绩关联及锁、排班配置与跨日记录、质量结果与 SPC、故障停机和维保缺省周期、采集来源与历史、设备和监控配置至数据、能源来源登记至停用软删及计量查询、用户与权限变更。界面未提供的步骤按 §3 补 API，不虚构 UI 操作。对用户创建时间与 SPC 测点和适用 CSV，JS → C# 另验英文 UTC 与中文上海的同一事件、跨日、空态。英文另抽登录、plan/list 校验和 maintenance/log 保存回查。未变页面不要求逐页换语言。可见文案、时间解析、导出或权限投影有变的页面必须补双语，时间变更再核两浏览器时区。

### 11.4 历史复核、扩测和通过条件

1. 清退前及仅退出 008 的快照按序独立复核可恢复差异、摘要、构建输入、执行记录、失败与恢复、阶段顺序、产物及完整门槛证据。旧 Python 时间、门禁、登记故障和修正前页面复核前像与脱敏证据。免例行整套重建和旧缺陷重演。逐步比较清退差异，在最终版定向复验受影响入口、兼容与拒绝。若证据冲突、缺失或中间行为只能在该步证明，定向重建对应快照并补测。影响无法界定时恢复该步 §4 完整复验。无法证明则阻塞。
2. 抽样可能漏掉未测语言、角色、组合特有问题。逐项追查所有已知差异，含菜单异步加载与请求归属。发现差异先确认网络、服务端和数据库，再对同一路由补两语言、涉事角色和对应基准组合。共享组件、权限、开关或数据处理问题扩至全部受影响入口和组合。边界不清时恢复相关组合 §6 全矩阵。未闭合不得通过。实质合同变化仍按 §2 处理。
3. checklist.md 分列独立全测、独立抽测、仅复核历史证据、未覆盖与原因，列明分母、样本、触发扩测、差异、限制和残余风险。仅在 DEV 原范围完整、最终候选一致、QA 本节全部必测与触发项通过、清退证据闭合且无未决阻塞时，才可独立给出 qa_passed。不得称 QA 四组全页面已全测。失败退回 Development，按 §7 对修复候选重新交接 fresh QA。仍由 Owner 一次统一终验，禁止真实库接入、设备操作、切换、部署、发布和越界回收。PM 无临时资源。

**r5 送审时建议措辞，保留供核对。实际批准原话见本节开头。**

> 批准 ARCH-BE-028 r5，按 §11 仅调整后续独立 QA 复验与通过条件。开发按 r4 完成并承接未变证据。QA 独立全验最终 240 项 API、共库事务、退役产物和 JS → C# 全页面业务主线，其他组合按基准需要和风险抽测，中间快照复核证据并定向回归，最终版用户令牌自然到期完整验证一轮。接受列明的抽测残余风险，保留两轮隔离及一次统一终验。

---

## 12. ARCH-BE-028 r6 已批准增量

**Human Owner 范围批准记录**　PM 代录 Owner 原话，送审稿 SHA-256 为 `33fa86f85375c6e2233457fe6faf53f76b28c88f7ced662eb23291a8735007b9`。

> 批准 ARCH-BE-028 r6，按 §12 实施并统一验收

保留 [QA1 失败及 F02 样本](checklist.md#f02-负分页边界映射不一致) 和 [开发返工记录](tasks.md)。Development 按 r6 接续 F01–F04 返工，F02 按本节实施。其余 §1–11 不变。本次仅为范围批准，尚待重新交接、独立 QA 与 Owner 统一终验。

**r5 复算**　取前 302 行，仅将第 2、6、19 行依次还原为以下三行。按 UTF-8、每行含 LF，r5 批准版 SHA-256 为 `b84f47e9d9c54b89a6944c25bbed1ca333d06f83dfd60b96bd4c6bc334b02d49`。在复原的 r5 上按 §11、§10、§9、§8 依次复算 r4、r3、r2、r1。

```text
Revision: r5
Handoff: Human Owner 已批准 ARCH-BE-028 r5，Development 按 r4 完整范围接续并按 r5 交接，待 §11 独立 QA 和统一终验
**当前生效版本为 r5。** §11 仅调整后续独立 QA 复验与通过条件，Development 完整沿用 r4 范围。§1–10 保留历次批准正文，除 §8–11 明确调整处外继续有效。r1–r4 的阶段状态及批准措辞均为历史记录。
```

### 12.1 修正的合同

QA1 实测负 LIMIT 或 OFFSET 触发 Python 500、C# 503。仅以下三个 GET 入口在原有鉴权通过后、进入列表服务或查询前，两端对会产生负分页值的输入返回 **HTTP 422**。不将数据库异常重映射成参数错误。有效输入的排序、筛选、分页结果、总数、默认值和权限不变。

| PW 与入口 | 默认值与判定 | 必须保留的成功边界 |
| --- | --- | --- |
| PW161 `/api/v1/project/list` | OFFSET 为 skip，默认 0。LIMIT 为 limit，默认 100。分别要求 ≥ 0，任一为负报告该字段，即使 limit=0 也不放过负 skip | limit=0、skip=0&limit=101、两项均 0 |
| PW215 `/api/v1/system/dictionaries` 及隐藏 `/api/v1/sys-dict` | page 默认 1，page_size 默认 20。LIMIT 为 page_size，OFFSET 为 (page−1) × page_size。page_size<0 只对长度报范围错。page_size>0 时 page<1 报 page。page_size=0 时偏移恒为 0，已解析整数 page 不设下界 | 按 page/page_size 计，1/101、1/0、0/0、−1/0 均 200，零长度返回空列表并保留实际总数和原分页值 |

范围判断按数学符号，不以固定宽度乘积溢出推断负偏移。不新增上限、截断、改默认或自动纠正。PW220 及隐藏 `/api/v1/sys-dict-items` 现按 dict_id 或 dict_type 取项，不使用该分页公式。仅作反向回归，page=-1&page_size=1 仍 200，保留其原整数解析要求。不得外推至用户、其他列表或全局 CRUD。

### 12.2 错误与次序

沿用 FastAPI 的 JSON `detail` 数组。每个范围错误为 `loc=["query",字段原名]`、`type="greater_than_equal"`、`msg="Input should be greater than or equal to N"`、`ctx={"ge":N}`。skip、limit、page_size 的 N 为 0，条件成立时 page 的 N 为 1。input 仅对应该非敏感分页字段实际采用的解码后原始查询值，不回显其他请求内容。禁止 SQL、异常栈或凭据进入响应和证据。

按参数声明顺序聚合全部适用错误，每字段至多一项。PW161 为 skip、limit，PW215 两路径为 page、page_size，顺序不随 URL 改变。沿用 F01 核准的原整数解析、同名重复取末值和格式错误。独立字段解析失败不吞掉另一字段的独立错误。仅 page 与 page_size 均解析成功且长度为正时才检查 page 下界。例：page=0&page_size=-1 仅报 page_size，page=x&page_size=-1 依序报 page 的解析错和 page_size 的范围错，page=0&page_size=x 仅报 page_size 解析错。skip=-1&limit=-1 报两项。

### 12.3 写入范围与验收

1. **最小写面。** Python 仅 [project/api/routes.py](../../backend-python/app/project/api/routes.py) 的 list_projects_api、[system/api/routes.py](../../backend-python/app/system/api/routes.py) 的 list_dicts 及必要局部校验、导入，另限 `platform-world/backend-python/tests/test_be028_negative_pagination.py`。C# 沿用 §7 的 Project、System 对应入口和直接测试，与 F01 共享解析衔接，范围规则只在这三入口生效。禁改共用 Python 依赖、ORM、错误中间件、其他处理器、前端、数据库及公共规范。核两端 OpenAPI 的分页约束与 422，一致表达可声明的下界，不给 page 标无条件 minimum=1，不公开别名。方法、路径、Tag、operationId 及分母不变。
2. **证据。** DEV 和 fresh QA 在各自 §5 环境分别用两端正式 HTTP 执行 QA1 原负例及上表正例。覆盖 PW161 负 skip、负 limit、多错，PW215 两路径 0/1、−1/101、1/−1、默认单参、混合格式与范围错、反序、重复、原可接受整数表示，空表和有行时核列表及总数。使用本轮只读观测或隔离测试 SQL 计数逐请求证明拒绝时未发出 projects 或 sys_dicts 的业务 SELECT，包括 COUNT 和分页查询。允许必要认证查询。以合法请求能观察到目标查询作正对照，不留 SQL 正文或参数。仅 422 状态不能代替未查库证明。
3. **错误分类。** 无票、失效、无权分别叠加合法与非法分页，按原认证优先级核 401、403 和挑战头。合法分页配合 §5 受控缺权等真实查询故障，独立核实该端既有故障分类、脱敏及恢复，禁止转为 422 或假成功。其他依赖差异仍按 §2 登记并处理，不在本节豁免。核 PW220 及其别名、同模块非目标路由与原权限未变。
4. **交接。** 保留 r5 的失败、恢复及未受影响证据。两端修正前后重冻并复算差异，先验 Python，再对照 C#，完成受影响调用方回归和原定最终候选验证。失败仅按前像恢复本增量并保护并行工作。此次修订本身不触发历史清退快照重启。§11 原条件触发时仍须补证、定向重建或扩测。F01–F04 全部闭合后重新 developer_handoff，另启 fresh QA，按 §11 独立全验最终 240 项和原页面范围，统一终验。无新增环境或真实接入。PM 无临时资源。

**r6 送审时建议措辞，保留供核对。实际批准原话见本节开头。**

> 批准 ARCH-BE-028 r6，按 §12 仅修正 F02 的 PW161、PW215 和隐藏 GET sys-dict。Python 与 C# 在分页 SQL 前对负 LIMIT 或 OFFSET 统一返回 422，保留原成功边界及 PW220 行为。允许本节最小改动和测试，沿用 r5 §11 独立 QA 与统一终验。

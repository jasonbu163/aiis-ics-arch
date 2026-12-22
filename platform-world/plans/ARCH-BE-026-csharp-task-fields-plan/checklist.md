Task ID: ARCH-BE-026
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-BE-026 r2 阶段 A+B，协调者已完成定向清退。C、D 未批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 任务字段与计划管理
Owner: Platform World

# ARCH-BE-026 r2 · Human Owner 阶段终验

2026-12-22，Verification 按协调者转达的 Human Owner 原话代录。

> 验收 ARCH-BE-026 r2 阶段 A+B。

**owner_accepted 仅限 r2 阶段 A+B，覆盖 AC1–AC5 的正式源码和隔离验证。** C、D 未批准，025 C1 独立处理。未授权接入真实数据库、切换现有服务、发布或部署。

## 终验后收尾已完成

2026-12-22，Verification 根据主会话协调者报告登记。协调者复核正式树 51 项文件的 SHA-256 与候选逐项一致，确认验收证据已持久化。

- 在本机 Docker Unix socket 上，协调者核对容器 ID 前缀、已停止状态、归属标签、卷和网络名称，确认无其他依赖后，定向移除容器 `be026-dev`（6225287a5f43）、`be026-qa`（5ad8cea05f77），卷 `be026-dev-data`、`be026-qa-data` 及网络 `be026-dev-net`、`be026-qa-net`。逐项复查均不存在，测试端口 3327、3328、18026、18108、5192、5193 均无监听。
- 协调者确认 `.local/ARCH-BE-026/` 为本单独占且无占用，识别 uv-cache 中的零字节 `.git` 占位文件后，定向移除本单目录并复核。Verification 另以 `test ! -e .local/ARCH-BE-026` 确认目录不存在，退出 0。

**无临时资源。**

下文保留独立 QA 交接证据。验收和资源的当前状态以上文为准。终验登记前 checklist.md 的 SHA-256 为 `5eb130a71da41077fa3202db3e3046183f34c590142fb71eef7e28be2d7671cf`。

# ARCH-BE-026 r2 · QA1 · A+B

## 范围与候选

2026-12-22，上海时间。Development 交接后由独立 Verification 在 fresh context 复验。仅按 [r2 规格](spec.md) 第 1、4、6 节与 [开发记录](tasks.md) 的 A+B 候选，未继承开发会话推理，未复用开发主机、实例、样本、票据或测试结果。角色边界按合同和差异审计执行。025 C1 未完成时允许隔离先行，025 后续草案与本候选分开。

- 规格 SHA-256 为 `e196e748d5066b6a359875aa68f8f8ac9983b85ec5efd5060b2f47fdbd5c9d06`，开发记录为 `2f0d99171a2546c56f95c9a3e0e4bc3bb2a8d6c8c8c88910dbca472dee79e916`。以 `shasum -a 256` 和独立逐文件比对确认开发记录列出的 51 项，交接清单摘要为 `08f4f5596289d4610791e21454a42e19a27e3d514fd84c01c931fc6c80efd627`。
- `git status --short --untracked-files=all`、`git diff`、`git diff --check` 和只读基线比对覆盖已跟踪及新增文件。93 项交接前基线中 23 项候选内容变更，28 项候选新增，另有 C# PLAN 和 plans/README 双语索引变动。025、采集、部署和前端等并行改动没有当成 026 交付。未改实现、测试、锁、配置或并行文件。
- 仓根下 `D=.local/ARCH-BE-026/qa`、`H=$D/host`、`F=platform-world/backend-csharp/tests/scripts`，运行时使用绝对路径和独立 HOME、APPDATA、TMPDIR、缓存及权限 0700 的工作目录。以下临时工具只用于 QA，未纳入运行入口。macOS 15.8.3 arm64，.NET 10.0.403，Python 3.13.3，Node 22.19.0，pnpm 11.11.0。以下成功命令均退出 0，例外单列。
- `python3 -B "$H/check.py" copy` 从正式树独立取 C#，逐字节比对 110 项，按开发记录的非测试输入算法得 `1a290f20b3855ab2bbb960b417e4b66b18e433db3db91f7580ef4630513b17ce`。正式启动为 Program → 显式模块列表 → FastEndpoints，正常测试运行 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`。原匿名入口仅在显式旧夹具。私有异常注入另列。
- 协调者在 QA 目录按锁准备的原版副本，独立核对源文件和安装记录。Python 594 件清单 `ae12959aa8fc1bb5d4e6d622e91acb2f00b9a161fcdc1f81d8d842b88e1fed68`，JS 263 件 `29354c16830200c941d50c54561222367de1beaafa039af85c7dfef33ed6c472`，TS 285 件 `9d55b4b8059768a751b3ea39f02da97cda093a7cbe5902fa1a3d127bbd20b9b1`。无真实 env。沿用 `uv sync --offline --frozen --no-install-project` 和 `pnpm install --offline --frozen-lockfile` 产物，JS 安装忽略脚本。QA 重新独立构建和运行。

## A · AC1 通过

1. H/src 对 `tests/AIIS.Backend.Tests` 和 `tests/AIIS.Backend.AuthHost` 分别执行 `dotnet restore <项目> --locked-mode --source "$D/official" -p:NuGetAudit=false`、`dotnet build <项目> --no-restore -p:UseSharedCompilation=false`，连同 API 全部通过，构建 0 警告、0 错误。沿用仓内 global.json、NuGet.Config 和锁，使用 92 个缓存包，未跑在线审计。SDK 首次运行有 CSSM_ModuleLoad 和 workload 提示。
2. 允许回环后 `dotnet test tests/AIIS.Backend.Tests --no-build --no-restore --filter 'TestCategory!=MySQL'` 通过 108/108，跳过 0。覆盖 008 显式夹具、024 和 025 配置与会话、模块注册、精度、错误优先级、独立进程。两项业务都关保留 User 与 health，单 Task 增 6 项，双开增 13 项及隐藏路径。两种 026 组合、单开计划、旧开关、错误目标和配置来源均有正反例。旧 POST /plans 分别 404 或 405。两条 JSON 入口相等。损坏请求体的退役动作固定 410。
3. `node tests/scripts/auth-check.mjs formal` 及不带参数运行，024 正式认证模式和 023 独立测试宿主均通过，含拒绝无权访问、切换权限、登录、刷新、重放和跨用户注销。无库阶段没有启动 Docker 或查询数据库。
4. `python3 -B "$H/qaentry.py" a`（初名 common.py）以阻断 socket 连接的原版 `create_app(testing=True).openapi()` 对照 QA 进程两份 JSON。首轮逐字典比较因可选参数省略 required=false 退出 1，按默认语义归一后 `qaentry.py check` 全部通过。下表复用于 B 的实时比对。`check.py` 及 `static.py` 核文件链接、围栏、JSON、代码索引、13 个 operationId 与双语索引、两套前端的 3 条页面路由和 8 处 API 调用，均通过。

## B · 环境与边界

- AC1 后先查空闲、登记端口和资源，再按 [隔离手册](../../backend-csharp/tests/fixtures/BE026.md) 执行 `docker version`、`docker image inspect mysql:8.4.6`、`docker volume create`、`docker network create`、`docker run -d`、`docker exec`，本机 Docker 29.7.2，QA 容器 be026-qa（5ad8cea05f77）、卷 be026-qa-data、网络 be026-qa-net，标签 task=ARCH-BE-026-qa，仅 127.0.0.1:3328，实例 UUID ddf750a4-fe1c-11f1-983f-c27f78edcf40，MySQL 8.4.6，+08:00。
- `"$D/py/.venv/bin/python" -B "$H/db.py" init` 首轮因 QA 工具 common.py 遮蔽 Python 包在 DDL 前退出 1，改名 qaentry.py 并确认无目标库后成功。原模型生成九表和约束，对照 generic_task 与 generic_task_r2，DDL SHA-256 为 `0dd852c7aef804f0440f288054cdf8417372ca5decb68953488e525b2340b8fb`。仅专库管理员建表并预置三角色、空 v1。两账号 be026_qa_py、be026_qa_web 的数据库、服务器、USER、CURRENT_USER 均核实，主机仅 172.25.0.1。对 performance_main 仅 SELECT 时 FOR UPDATE 均 1142，仅追加专库 LOCK TABLES 后均锁读成功并回滚。SHOW GRANTS 无实绩或派工写权，撤销表允许隔离退出 INSERT。
- `db.py run actions` 以独立签名、绑定值和账号启动原版 Python Uvicorn 18026 及 C# 18108，均只监听 127.0.0.1。C# 为 Development、TaskPlanVerification，进程时区 UTC，Python 为 Asia/Shanghai。登录前核对实例、PID、监听、进程目录和健康。health 只证明存活。
- 首轮 TS 构建缺 VITE_SUPERVISOR_PAGE_ACCESS_JSON 退出 1。按 AC5 注入子进程变量，禁 mock、示例账号和自动开页，两个角色仅 plan.list，TS/JS 在 D/ts 和 D/js 各执行 `pnpm --config.verify-deps-before-run=false build`，TS 含 vue-tsc，两者均通过，均有 chunk 大于 500 kB 的提示。

## AC2、AC3 与 AC4 正常路径

`qaentry.py live` 复核运行中的 method、完整路径、operationId、唯一 Tag、参数及请求和响应 schema、security。递归解析内部引用名，Bearer 方案按 HTTP 大小写语义比较，省略的 required=false、additionalProperties=true 与显式默认值等价。说明文案、示例不作为业务断言。两端每项均有 200、401、403、404、409、422、503 七种声明。无额外匿名写入口。下表使用[规格接口清单](spec.md#2-接口清单与判定依据)编号。

| PW | Tag | 安全 | A / B 差异 |
| --- | --- | --- | --- |
| 223 | Task - Fields | Bearer | 无 / 无 |
| 224 | Task - Fields | Bearer | 无 / 无 |
| 225 | Task - Fields | Bearer | 无 / 无 |
| 226 | Task - Fields | Bearer | 无 / 无 |
| 227 | Task - Fields | Bearer | 无 / 无 |
| 228 | Task - Fields - Integration | 无 | 无 / 无 |
| 154 | Plan | Bearer | 无 / 无 |
| 155 | Plan | Bearer | 无 / 无 |
| 156 | Plan | Bearer | 无 / 无 |
| 157 | Plan | Bearer | 无 / 无 |
| 158 | Plan - Integration | 无 | 无 / 无 |
| 159 | Plan - Integration | 无 | 无 / 无 |
| 160 | Plan - Integration | 无 | 无 / 无 |

仓根运行 `"$D/py/.venv/bin/python" -B "$F/be026_http.py" --isolation qa --case CASE`。双向写入使用不同样本，每次只提交一次，按对应版本和业务键核数据库和反向读取。

| CASE | 样本 | Python / C# 请求数 | 结果 |
| --- | --- | --- | --- |
| negative | 1C64CCF6 | 61 / 60 | 字段、精度、空值、额外键、类型、时间、404、422 与首错通过 |
| actions | 4614CEC5 | 57 / 57 | 三角色、无票、错票、跨端拒票、越权、四项免票、旧 POST 及三项 410 通过 |
| fields | DE476963 | 171 / 170 | 共享、计划和实绩本地双向保存，展示和业务版本分离，无变化、旧修订、唯一性、单删、原子批删、启用过滤通过 |
| plans | 3205E694 | 137 / 135 | v21，两端人工及集成各自创建、局部更新、保持不变、回填、冲突、只读实绩、无派工、微秒和五位舍入均通过 |
| readback | B88B6988 | 28 / 28 | L1 共 4 笔，每页 2 笔，详情、两条 by-taskno、隐藏 by-task、同刻半开与闭合、UTC 和超大页码通过 |
| contention | A6D2E63B | 13 / 14 | 四次锁等待线程 2、2、2、1。旧修订竞争仅一次发布，删除先完成且无竞争计划，同号 v23 仅创建一次、换版后两条 uses，实绩锁释放后 v24 为 completed |
| history | 528BE4BA | 24 / 22 | v25 断版、定义数错、身份漂移、缺 uses 旧槽、历史派工和批删单项失败均拒绝，恢复后无异常计数或派工残留 |

额外工具 `extra.py` 首次因 QA 函数与 http 模块重名在发送前退出 1，调整临时导入后 85 组比对 0 差异。覆盖精确和重复键、UTC/跨日/异常日期、路径和 query 同名、损坏 JSON、空体、认证与模型校验优先级。逐对核状态和 JSON 并单查时间戳。C# 样本 3205E694 的成功审计 11 项，人工 created/updated/unchanged 为 1/1/3，集成为 2/1/3。

## AC2 Swagger 与 AC5 页面

仓根 `node "$F/be026-browser.cjs" qa swagger 6`、`node "$F/be026-browser.cjs" qa pages 6`、`"$D/py/.venv/bin/python" -B "$H/pages.py"` 均通过。独立 Playwright 驱动本机无头 Chrome，非持久上下文，未伪造响应或录制凭据。/docs 实测 Task - Fields 5、对应 Integration 1、Plan 4、对应 Integration 3，四个隐藏操作不可见。Try it out 登录、Authorize、223、157、155、优先级 11 返回 422、清除授权 401、159 无票成功。SWAGGER-BE26G2R6 实存 priority 7 且 not_required。

| 顺序与代理 | 样本前缀 | admin / supervisor / operator 请求 | 快照 | 共享 / 本地 / 隐藏槽 |
| --- | --- | --- | --- | --- |
| TS 5193 → Python 18026 | BE26G1R6 | 58 / 30 / 22 | 40 | 31 / 36 / 40 |
| JS 5192 → C# 18108 | BE26G2R6 | 58 / 30 / 22 | 53 | 41 / 46 / 50 |
| TS 5193 → C# 18108 | BE26G3R6 | 58 / 30 / 22 | 66 | 51 / 56 / 60 |
| JS 5192 → Python 18026 | BE26G4R6 | 58 / 30 / 22 | 79 | 61 / 66 / 70 |

逐组按同一源摘要用 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`，独占一个 Vite，换组先停，代理预检核 Uvicorn/Kestrel。每组 110 次页面请求按时间窗口、方法、路径、状态与对应后端记录比对，无缺失，后端另有一次 PW228 代理预检。每组 admin 54 次 200 和 4 次 409（两页旧修订和已用拒删），supervisor 29 次 200 和字段写 403，operator 20 次 200 和字段、计划写各 403。核 plan/shared-fields、plan/local-fields 新增编辑、单删批删、告警、直达限制，plan/list 按钮和并行 223+154、156+223、157 新建编辑、筛选与 20→10 分页。对应 A、S 两个后缀共八笔均为 edited、not_required、uses 1 条，字符串 alpha、数字 12.34567、双语标签及顺序 2/9 均与快照匹配，隐藏槽启用且不可见、不可编辑。页面写入结束为 v79/rev93。

## 补充边界、会话与权限

- `"$D/py/.venv/bin/python" -B "$H/limits.py"` 双端补验名称之外的 type/unit 不可变、双语缺陷、排序越界、所有权、混域及 101 项批删。失败后版本与引用总数不变。Python 在槽 1、C# 在槽 100 分别新增本地字段，排序 0 和 65535，双语各 128 字，拒绝不可空槽清除及正负进位越界。人工 QALIMEC18AB000 和免票 QALIMEC18AB001 分别为 id 19、20，500 字备注，0.000005000000000 舍入到 0.00001，按 id、免票业务号在两端一致，旧正配置号仍可 unchanged。实绩、派工逐行未变，v81/rev95。
- 上述 HTTP 入口的 `expiry`（99289F24，原会话各 5 次、另有重登）用时 905.936 秒。两端原 admin 会话访问计划均 401，新登录读取成功。`node "$F/be026-browser.cjs" qa expiry 6` 按同一四组依次绑定代理。23:33:25–33 登录的 operator 各自保留非持久上下文，等待 906 秒后 23:48:41–46 逐组核对 /auth/me 401、回 /login、清本地 token。期间保持原后端、密钥、角色和账户不变。
- `auth.py actions` 检查每个角色的 login、me、刷新和跨端拒票。两端分别以新票带 refreshToken 退出，查明确实各增两条撤销记录后，原刷新、me、计划、配置均 401。`sessions` F072EC25 6/6 请求通过，supervisor 临时降权写计划 403，恢复后 operator 退出读 401。Development 另有一次 Python 退出后立即换发观察。本轮在持久化确认后核验，未证明 Python 响应和数据库提交之间没有窗口。
- 停止 actions 后 `modes.py legacy denied` 按手册分别重启双端、核验并停止。legacy 21EC1E6C、denied 5810CE93，HTTP 各 57/57 请求通过。两模式另验 login/me/刷新和跨端拒票，user、plan、performance 能力投影相同，legacy operator 无 plan.write，denied 普通角色为空，admin 仍可用。

## AC4 故障复验通过

### 未注入的正式候选

停双端后仅在 QA 专库执行 `"$D/py/.venv/bin/python" -B "$H/faults.py" actual history`。用实际 C# 构建逐项重启，确认身份后才由隔离管理员操作，逐项恢复。

- 错实例 UUID 拒绝业务访问，三个退役动作在此条件下仍为 410。专库临时 alembic_version 从 qa026a 推进到 qa026b 不影响同一查询。plan_main.remark 从 varchar(500) 改为 501、登录后撤销 users SELECT、撤销 uses INSERT、取消严格模式、断开实际连接均返回 503 task.unavailable，无驱动原文。撤权样本 QAFDENY6CA3706F 的计划与 uses 皆 0。
- 持配置单例行锁，按 performance_schema.data_lock_waits、threads 与 data_locks 精确定位本库 be026_qa_web 等待连接 131，KILL CONNECTION 后 QAFKILL4D1E7758 计划与 uses 皆 0。更换 UTC 和 Asia/Shanghai 进程读取相同三条记录，均为 +08:00，实例临时改 +00:00 时观察请求连接依旧 +08:00。已恢复列定义、权限、严格模式与 +08:00。
- 成功发布未用本地槽 95 后撤销 plan_dispatch_attempts SELECT，删除返回 503。恢复后配置逐项不变，仍 v82/rev96，uses 23。

### 隔离注入候选

`python3 -B "$H/inject.py"` 从核对过的源码另外复制 H/fault，只有 app/Plan/Workflow/Services.cs 和 app/Task/Services/FieldService.cs 在 committing 后 CommitAsync 调用前、返回后、成功审计 try 首行分别可抛 IOException。差异 SHA-256 为 `a573cc348a55fdef8ff667d60ee4e6bd77e8b982e6598e156440e0de571646ee`，前后源码清单为 `4bf2c425d10ab57c091e8c44f5e774040821fe329f1c38d1969b145695d639e8`。在 H/fault 同源锁定 restore 和 build 后 `faults.py before after audit final` 逐个独立样本只提交一次，查数据库、API 与日志。真实 MySQL 事务配合应用层异常，未模拟网络在服务器提交确认帧到达时丢失。正式候选无注入开关。

| 注入点 | 计划样本 / 本地槽 | 计划和字段结果 | 计划 / uses | 配置终态 |
| --- | --- | --- | --- | --- |
| 调用提交前 | QAFBEFORE1105523E / 96 | 均为 503 task.commit_unknown | 0 / 0 | 未发布，v82/rev96 |
| 提交返回后 | QAFAFTER66CDF6A5 / 97 | 均为 503 task.commit_unknown | 1 / 1 | 仅一次，v83/rev97 |
| 成功审计 | QAFAUDIT60E605FB / 98 | 均为 200 | 1 / 1 | 仅一次，v84/rev98 |

- 注入进程请求日志中计划 POST 和字段 PUT 各 3 次，每种操作各两次 503、一次 200，无虚假成功审计。切回 H/src 未注入候选，按业务号回查撤权、断连及三次模拟样本分别为 0、0、0、1、1，未重放。核 21 条计划、3 条实绩、0 派工、25 条 uses，所有计划均有对应版本 uses 且 not_required，84 个快照无数量差异，3 名角色全部恢复。终态已核授权与连接归属。
- `scan.py` 解析原件 1226、注入件 27 条 C# JSONL，在 QA 目录检查 234 份 .log 或 .jsonl，未命中本轮合成账号口令、数据库口令、JWT、bcrypt 模式，C# 日志未见 SQL、驱动异常或堆栈。该检查只覆盖本轮文件和所列模式。

## QA verdict 与 Human Owner gate

**qa_passed，仅 ARCH-BE-026 r2 阶段 A+B，AC1–AC5 通过。** 无本轮阻塞或待返工项。正式 working tree 已整合，未提交。最终核对候选 51 项、构建输入、两前端和 Python 指纹均一致。初次全副本严格复核因 C# PLAN 双语文件变化退出 1，逐行 diff 确认仅为并行 025 r3 草案索引，单独报告该两处后复核通过。候选 Markdown 411 个本地链接含 22 个锚点均通过。Dev 的自检、其他任务的 QA 与验收没有替代本次独立复验。

验证限本机隔离共库和桌面 Chrome。真实入口、数据库、个人配置均未接入或改变，未操作 3307、5190、5191、8000、其他服务、Git refs、部署或发布。真实目标仍未采用。025 C1 与后续方案独立处理。未执行 AC6、AC7 或旧模块清退。QA 交接时 A+B 等待 Human Owner 终验，现已终验。C 和 D 均须另批。

## QA 交接时的临时资源（现已清退）

- 已停本轮 Uvicorn、.NET、Vite、无头 Chrome 及探测进程。按标签、实例 UUID 和容器 ID 核属，确认两应用连接数 0。`docker exec be026-qa` 删除并复查 /tmp/fixture.cnf，`docker stop be026-qa` 和 `docker inspect` 确认 exited 0。`destroy.py` 已清除本轮临时口令、数据库密钥文件、连接和 PID 文件、测试 User Secrets、Data Protection 临时密钥。已复查无残留 secrets.json 和浏览器用户目录，3328、18026、18108、5192、5193 均可绑定。
- QA 交接时保留停止的 be026-qa、be026-qa-data、be026-qa-net 与 `.local/ARCH-BE-026/qa/` 的私有副本、缓存、构建、QA 工具和证据，供阶段验收追溯。开发侧的 `.local/ARCH-BE-026/dev/` 及其停止资源按 [开发记录](tasks.md) 单独管理，QA 未变更。Human Owner 验收后，协调者已按规格第 6 节完成定向清退及复核，详见上文收尾记录。

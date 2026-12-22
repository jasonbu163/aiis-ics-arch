Task ID: ARCH-BE-026
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-026 r2 A+B 正式工作树，待 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 任务字段与计划管理
Owner: Platform World

## 批准范围与实施顺序

[规格](spec.md) SHA-256 `e196e748d5066b6a359875aa68f8f8ac9983b85ec5efd5060b2f47fdbd5c9d06`。A 先装配受控宿主与字段，再启用依赖字段的业务计划，验证无库合同。B 待 A 后在独占隔离环境依次按 AC2–AC5 验证。025 C1 仍阻塞。禁止真实环境、C、D 和发布。

## DEV self-check

- 在 `.local/ARCH-BE-026/dev/host/src` 使用隔离 HOME、TMPDIR、缓存和源码副本。SDK 10.0.403。对 tests/AIIS.Backend.AuthHost 和 tests/AIIS.Backend.Tests 各执行 `dotnet restore <项目> --locked-mode --source "$h/../official" -p:NuGetAudit=false`，含 API 工程均成功，退出 0。离线源按锁还原，未执行在线审计。SDK 提示 workload 校验和 CSSM_ModuleLoad 警告。

### A · AC1

- 正式树的 Development 分工为 host026 负责宿主、权限、通用错误、OpenAPI、测试装配、文档与本记录，fields026 负责字段，plan026 负责业务计划。原 008 业务源码及 024 维护入口保留。正式 Program 在启动时固定显式 manifest 列表，不提供匿名 Plan 开关。双关须合法 User，Task 依赖 026 SharedDev，PlanWorkflow 依赖 Task。
- 本轮 `D=.local/ARCH-BE-026/dev`，`H=$D/host`。macOS arm64，按 global.json 和锁，离线包来自本机 82 件和从官方源补齐的 10 件。宿主最初集成编译遇到并行 manifest 未就绪、枚举重名、旧夹具缺少类型导入。分别补齐后，`dotnet build tests/AIIS.Backend.Tests --no-restore -p:UseSharedCompilation=false`、`dotnet build tests/AIIS.Backend.AuthHost --no-restore -p:UseSharedCompilation=false` 退出 0，零编译警告及错误。VSTest 首次监听被沙盒拒绝，退出 1。获准回环后，`dotnet test tests/AIIS.Backend.Tests --no-restore --filter 'TestCategory!=MySQL' -p:UseSharedCompilation=false` 退出 0，92/92。包含原 Plan 显式夹具、024、025 目标与会话、模块错误组合、权限、路由、错误优先级、精度。fields 和 plan 独立副本分别按同一源还原，单项 `--filter FullyQualifiedName~TaskFields` 15/15、PlanWorkflow 6/6，首次同样遇沙盒回环问题，重试 0。
- H/src 中 `node tests/scripts/auth-check.mjs formal`、`node tests/scripts/auth-check.mjs` 均 0。024 正式入口仅认证及 health，旧 Plan 和测试探针不可用。023 独立宿主两种权限、拒绝错误配置、登录、刷新、注销、跨用户和重放均按预期。四种有效组合的独立进程仅请求无需 SQL 的操作。两条 JSON 入口等价，旧 POST /plans 在业务模式 405，未启用业务时 404。两种 026 枚举分别覆盖。隐藏的 410 请求体即使损坏也不解析。
- 协调者在隔离 py 副本禁网导出 `create_app(testing=True).openapi()`，`uv run --offline --frozen --no-sync --no-env-file python -B` 初次缺 API_V1_PREFIX 退出 1，补齐后 0。182 路径。H/src 运行 `python3 "$H/spec.py"`（H 用绝对路径），`python3 "$H/compare.py"` 退出 0。13 项递归展开 schema，核对方法、路径、唯一 Tag、operationId、必填、nullable、默认、枚举、范围、状态码和 security。内部引用名 JWTBearerAuth 对应 HTTPBearer，均 http bearer。PlanUpsert.items 的 additionalProperties=true 由序列化器按默认值省略。说明文字不作业务断言。开始 B 前本地 Markdown 相对文件链接检查无缺项。

### B · 数据环境与复现

- [隔离复验手册](../../backend-csharp/tests/fixtures/BE026.md) 给出同源独立重建步骤。Development 专属 be026-dev 容器、be026-dev-data 卷、be026-dev-net 网络（标签 task=ARCH-BE-026-dev），MySQL 8.4.6。容器 ID 前缀 6225287a5f43，仅 127.0.0.1:3327。启动前 `docker version` 首次因沙盒拒绝，获准重查 29.7.2，资源名与五个端口空闲。按手册 `docker volume create`、`docker network create`、`docker run -d`、`docker exec` 均 0。用 `python3 -B "$H/services.py" init` 执行限定九表的 SQLAlchemy DDL 和索引、空配置 v1、三用户合成夹具。按独立实例和实际网关 172.27.0.1 逐表授权。用 `python3 -B "$H/services.py" start actions` 启动 D/py 和 H/src，均 0。
- be026_dev_web 与 be026_dev_py 初始仅有 performance_main SELECT，以 D/py/.venv 的 PyMySQL 分别执行 `SELECT id FROM performance_main WHERE task_no='LOCKTEST' FOR UPDATE` 均报 1142。只对 be026_dev 增 LOCK TABLES 后两端锁读成功并回滚。SHOW GRANTS 复核无通配账号、无实绩或派工写权，token_blacklist 仅为退出回归增加 INSERT。冒烟三角色两端登录均 200。
- D/py 按锁 `uv sync --offline --frozen --no-install-project`，Python 3.13.3。JS 初次 core-js 脚本被阻止，协调者改为忽略安装脚本后离线锁定安装成功。23:01 并行前端修改公共 request 与采集页面，23:05 将正式变更重新复制，保留原清单。D/browser 中 `source ./env` 后 `zsh vite 1 build`、`zsh vite 2 build` 使用 `pnpm --config.verify-deps-before-run=false build`，TS 含 vue-tsc，均 0，提示部分 chunk 超过 500 kB。重建后 `python3 verify.py` 退出 0，JS 263、TS 285 份指纹一致。Python 并行漂移只涉及 plc_facts 及其测试，本轮固定原副本，未更改 Python、前端或正在使用的服务。

### B · AC2、AC3、AC4 的双端 HTTP、SQL 与并发

从仓根按 `"$D/py/.venv/bin/python" -B platform-world/backend-csharp/tests/scripts/be026_http.py --isolation dev --case CASE` 逐项执行。每行请求数依次为 Python 和 C#，含认证，列出成功轮次的样本前缀。失败后不重放原写入。

| CASE | 样本 | 请求数 | DEV 结果 |
| --- | --- | --- | --- |
| negative | CDB34410 | 61/60 | 0。模块、分页、时间偏移和精度、非法 JSON、未知键、必填与空值、字段范围、404 和 422 及首错核对 |
| actions | BF272BEC | 57/57 | 0。三角色、越权、无票和跨端、免票集成、退役及匿名 POST 退出 |
| fields | 46F4CF5D | 171/170 | 0。双向保存，展示与业务修改、共享与两类本地、单删与批删和原子失败、启用过滤与修订 |
| plans | 91BCF507 | 137/135 | 0。v21，人工与集成两向写、同号、部分更新与 unchanged、跨端回查、微秒边界、目标冲突、实绩回填与数值舍入 |
| contention | 94655E24 | 13/14 | 0。四次竞争观测不同等待线程至少 2/2/2/1。双作者仅一次发布。删除先赢，raceSlot 与计划均无残留。同号 v23 创建一次，换版 unchanged 共 2 条 uses。实绩锁释放后 v24 为 completed |
| history | DAEE8298 | 24/22 | 0。v25 缺历史、条数错误、身份漂移、无 uses 旧槽、历史派工、批量失败，逐项恢复，无异常数量及派工行残留 |

早先 plans DA6519B1 的测试 SQL CONCAT_WS 断言失败，改成分列核对并用全新样本。原单 v21、error、not_required，uses 1 条。91BCF507 的 C# generic_task_plan_upsert 审计 11 条，人工 created/updated/unchanged 分别 1/1/3，集成 2/1/3，actor_id 与 producer_id 按来源分开。

额外 `python3 -B "$H/refresh.py"` 首轮退出 1。Python supervisor 带 refreshToken 退出 200 后立即请求 refresh 有一次仍为 200。旧 Python get_db 在 yield 后提交，时序仅为可能原因。未改 Python，未放松 C#。另用每角色全新登录与换发的票据，在两端分别带 refreshToken 退出，查到各增加两条撤销记录后再次核验 refresh、me 和 plans 均 401，跨端换发均拒绝。login 与 me 在 user、plan、performance 范围的能力一致，脚本退出 0。未证明 Python 退出响应与事务提交无窗口。

### B · AC5 浏览器

D/browser 执行 `node round.cjs pages 1 1`、`node round.cjs pages 2 2`、`node round.cjs pages 3 2`、`node round.cjs pages 4 2` 和 `python3 summary.py`，均 0。每轮非持久浏览器、独立登录、无 mock，仅一个 Vite，核代理、响应服务器、方法、路径、状态和服务记录，逐轮停止。第二组首次登录切页过早，未写入，等待网络稳定后换新样本。H/browser_sql.py 只读 SQL 复核退出 0。

| 页面 → 后端 | 任务号前缀，末位 A 或 S | admin/supervisor/operator 请求数 | 快照及共享/本地/隐藏槽 |
| --- | --- | --- | --- |
| TS 5193 → Python 18026 | BE26G1R1 | 58/29/21 | v40，31/36/40 |
| JS 5192 → C# 18108 | BE26G2R2 | 58/30/22 | v53，41/46/50 |
| TS 5193 → C# 18108 | BE26G3R2 | 58/30/22 | v66，51/56/60 |
| JS 5192 → Python 18026 | BE26G4R2 | 58/30/22 | v79，61/66/70 |

每组 admin 54 次 200 和 4 次 409（共享、本地各旧修订与引用拒删），含字段新增、编辑、单删、两种批删。supervisor 字段 PUT 一次 403，operator 字段 PUT 及计划 upsert 两次 403，余为 200。核直达与按钮、标签、排序和编辑限制、223+154、筛选、20→10 分页、156+223、157 新建编辑和详情。八笔均 remark=edited，有相应版本 uses，字符串 alpha 与数字 12.34567 写入各自槽，隐藏字段启用、不可见且不可编辑。

Swagger 用 `node ui.cjs swagger 2 3`，退出 0。前两次定位器超时，第一次无写入，第二次已有 SWAGGER-BE26G2R2，以 R3 独立样本复验。四组 5/1/4/3 共 13，隐藏四项不可见。真实 Try it out 登录授权、PW223、PW157、PW155、优先级 11 拒绝 422、清除授权后 401 及 PW159 免票 200。R2/R3 均 priority=7、not_required。

### B · 候选修正与补测

- 23:13:51 比对新一轮并行源码。JS、TS 各三处差异为 acquisition-data 的 useAcquisitionScope、其 Registry 测试和公共 request。request 仅新增 validAcquisition/validSource 及辅助校验，调用限 /acquisition-data/ 或 /admin/acquisition-sources，未影响本单页面。D/browser/source-compare.json 的 SHA-256 为 d5cb186b8acb7a8866880eedecede996ca69a2d7102456e582f99a7eb0635b49。本轮 JS 清单 20afa84323c562123bc17384c7c9bb94b0d1e8e6f314039c90bf2f459b242d92，TS 清单 00913e22d6920f0fd5dd21fd27ecbb093cec54d531e14e4688b97803ce3dea4d。复验取最新正式副本。
- B 扩展请求比对定位四处差异。损坏 JSON 的字符串、尾逗号、转义、残缺字面量和数字的错误位置改按 Python Unicode 索引；长结构错误字段截至 256 个 Unicode 字符。字段 module 混合大小写改用原始查询枚举，保留精确键的最后一个值。超大页码超过 MySQL 无符号偏移范围时对齐 503。另补顶层英文 Tag 字母排序。期间未中断自然过期计时。
- 在 H/next/src 独立候选先后执行前述 restore、build、test 与 023 两条 Node 回归。排序实现首次编译时 ISet 空集合类型推导失败，改用显式类型。test 从 92/92 到 103/103，再增加错端、错账号和非法模式、端口负例后 108/108，最终命令均 0。首轮 H/src 与此轮 H/next/src 的构建输入摘要分别为 `0e2047fe8d0e4c48a752e480e714554d51d8b8de1bafb32180379190c63a6141` 和 `1a290f20b3855ab2bbb960b417e4b66b18e433db3db91f7580ef4630513b17ce`。H/candidate.py 对非测试的 .cs、.csproj、.props、.resx、.json 按仓根路径排序，逐行以路径、单空格、文件 SHA-256 与 LF 计算总 SHA-256。两候选差异只有 Common/Errors/TaskFailure.cs、Common/Serialization/TaskOpenApi.cs、app/Task/{Endpoints/Fields,Validators/FieldInput}.cs 和 app/Plan/Workflow/{Contracts,Persistence,Validators}.cs。
- 运行中两份 OpenAPI 比对脚本 `python3 -B "$H/live.py"` 首次因 HTTP 方案拼写 Bearer 与 bearer 的大小写退出 1。改为按 HTTP 语义比较方案、按引用目标比较认证后退出 0。未改变接口。下表列出实际核对结果，13 项均逐一核 method、path、operationId、唯一英文 Tag、全部参数、请求与响应 schema。响应状态集均为 200、401、403、404、409、422、503。两端内部引用名和默认 additionalProperties 差异见 AC1。

| 操作 | 安全声明 | 实际结果 |
| --- | --- | --- |
| PW223 | Bearer | 一致 |
| PW224 | Bearer | 一致 |
| PW225 | Bearer | 一致 |
| PW226 | Bearer | 一致 |
| PW227 | Bearer | 一致 |
| PW228 | 无 | 一致 |
| PW154 | Bearer | 一致 |
| PW155 | Bearer | 一致 |
| PW156 | Bearer | 一致 |
| PW157 | Bearer | 一致 |
| PW158 | 无 | 一致 |
| PW159 | 无 | 一致 |
| PW160 | 无 | 一致 |

### B · 更新候选复验

- HTTP expiry 326CC947，等待 905.166 秒后两端原 admin 会话 GET plans 均 401，重新登录 200。D/browser 执行 `node round.cjs expiry <1…4> 1`、`node round.cjs verify <1…4> 1` 均 0。上海 23:07:02–23:07:23 登录的四个 operator 会话在 23:22:32–23:22:39 分别通过同一入口复验 /auth/me 均 401，转回 /login 并清除本地 token。期间保留后端进程、密钥、角色和对应浏览器上下文。Vite 和 Chrome 结束。
- `python3 -B "$H/services.py" restart actions` 退出 0。改用 H/next/src 下的正式候选，Python 仍为原副本。`python3 -B "$H/live.py" inputs` 退出 0。上表 13 项复核一致，顶层分组按英文名排序。附加 54 组对比涵盖损坏 JSON、UTF-8、超长额外键、大小写与重复 module、分页边界，同状态、同去除动态 timestamp 后的 JSON。readback 844E39FE [28,28]（L1 total=5、pageSize=2、同刻半开与闭区间、UTC、ID 与两个 by-task 路径、极大页码）、negative 9DB4B3CB [61,60]、actions B751D986 [57,57] 均 0。
- 使用正式脚本 `node platform-world/backend-csharp/tests/scripts/be026-browser.cjs dev swagger 4`，传入独立 Playwright 模块与 Chrome。SWAGGER-BE26G2R4 的 /docs 流程通过，SQL 再查 priority=7、not_required。正式脚本的四页面与自然过期入口由 D/browser 临时脚本整理。其封装预检 check-setup.cjs 验证真实 PID、代理、登录与停机，跳过等待及过期后访问。上文实际写入和自然过期证据来自初始独立脚本，未把封装预检计作自然过期。

- 新候选 `node .local/ARCH-BE-026/dev/browser/read-only.cjs dev pages 4` 退出 0，四组合回查管理员共享及本地配置、三角色 PW223/154/156、原任务号、分页详情和可见性，无重复业务写。23:22 前端新增差异限采集 sources/index.vue 和专用测试，未改变任务链路。D/browser/source-compare-latest.json SHA-256 为 ea4773e6c7b44a522ab90733f761c7de1018ba5904be6e8d5da57033619482cb，D/py-source.json 为 c5a5d274c2f6c2093f60f6a56c4ac3a92125b97deceb7eca2cca6280cb50f948。
- sessions 5DD9B854 [6,6] 退出 0，supervisor 降权 403 后恢复，operator 登出后读取 401。分别执行 `python3 -B "$H/services.py" restart legacy` 和 `python3 -B "$H/services.py" restart denied`，对应 HTTP legacy A41A7F06 [57,57] 和 denied 9C74C2B4 [57,57]。最终 `python3 -B "$H/services.py" stop`，均退出 0。

### AC4 隔离故障

- 停止双端后用未注入的 H/next/src 单独启动 18108。`python3 -B "$H/faults.py" identity` 退出 0。目标 UUID 错误、plan_main.remark 从 varchar(500) 改成 varchar(501)、撤销 task_field_config_uses INSERT（FAULTPRIV3A075B8513）、登录后撤销 users SELECT、真实断连（FAULTKILLE593BB976B）、关闭全局严格模式均 503 task.unavailable，无敏感错误泄漏。断连通过夹具持有 task_field_config_state 锁，用 performance_schema.data_lock_waits 精确识别等待中的 be026_dev_web 连接后 KILL CONNECTION。两个写样本 plan 和 uses 各 0。退役匿名接口 410。无关 alembic_version 推进后同一列表可用，UTC 与上海进程时区下读取一致，全局 +00:00 时在 performance_schema.variables_by_thread 观察到请求连接恢复 +08:00。恢复原结构、授权、严格模式和全局 +08:00。
- `python3 -B "$H/faults.py" history` 退出 0。管理员发布 v80/rev94 后撤销 plan_dispatch_attempts SELECT，删除新建未使用本地字段返回 503。恢复后仍 v80/rev94，uses 24。
- 仅 H/fault 私有副本执行 `python3 -B "$H/fault_patch.py"`、`dotnet restore --locked-mode --source "$H/../official" -p:NuGetAudit=false` 和 `dotnet build --no-restore -p:UseSharedCompilation=false` 均退出 0。在 app/Plan/Workflow/Services.cs 与 app/Task/Services/FieldService.cs 设置 committing 后的 CommitAsync 前、返回后、成功审计 try 首行分别按 BE026_INJECT=before/after/audit 抛 IOException。H/fault.diff SHA-256 为 1c96d05615c3c38897d71cc90ac204f89de67a5f6cbaea631242a70c1ab8bebb，原件和注入件指纹 H/fault-hashes.json SHA-256 为 1b84131785d0a2136f0aef28009c0e68d74de36b66a23eae918973a6246deff0。真实事务配合模拟异常，未模拟网络层丢失提交确认，正式源码无注入入口。
- `python3 -B "$H/faults.py" injection` 每阶段独立样本。FAULTBEFORE7AE684F1BC 计划和字段均 503 task.commit_unknown，plan/uses 0/0，字段未发布，v80/rev94。FAULTAFTERE3AC00CE5C 均 503 同键，plan/uses 1/1，字段仅发布一次 v81/rev95。FAULTAUDIT5D149366DB 均 200，plan/uses 1/1，v82/rev96。前两次脚本退出 1，先因把 GET 核对路径中的任务号计作成功审计，再因计入历史夹具真实 config_saved rev94。改为仅统计对应成功事件并排除已确认基线，每轮只做剩余样本，最终退出 0，无重放。
- 切回未注入候选用 python3 -B 调用 faults.verify/server/ensure 复核五个样本，SQL 与读取均为 0、0、0、1、1，终态 v82/rev96，权限和模式已还原，派工和快照数量异常均 0，退出 0。`python3 -B "$H/scan.py"` 退出 0，解析 999+101+446 条 JSONL，无 SQL 驱动内容，34 份日志未检出合成凭据、JWT 或 bcrypt 串。

## Developer handoff

ARCH-BE-026 r2 A+B 已整合正式 working tree，未提交。供独立 Verification 依据 [隔离夹具](../../backend-csharp/tests/fixtures/BE026.md) 在 qa 专属环境按最新源复验，重新生成凭据，使用 3328，不复用开发容器。开发自检未覆盖真实环境或生产切换，025 C1 仍阻塞，C/D、发布、迁移和部署未执行。初轮写入、自然到期与修订候选回查分列如上，Python 登出观察仅登记，未更改 Python 或前端。待独立 QA 和 Human Owner 终验。

`python3 -B "$H/candidate.py"` 对照 D/baseline.json，复查正式构建输入与 H/next/src 一致、文档相对链接与代码围栏、JSON 和行尾，退出 0。除本记录外，以下 51 项以仓根相对路径按字典序映射到文件 SHA-256，用 Python json.dumps(indent=2) 无末尾换行生成 H/candidate.json，SHA-256 为 08f4f5596289d4610791e21454a42e19a27e3d514fd84c01c931fc6c80efd627。并行 PLAN 和任务索引由协调者另审。

- `README.md`
- `README.zh-CN.md`
- `contracts/pw-api-index.md`
- `contracts/pw-api-index.zh-CN.md`
- `contracts/pw-api-standard.md`
- `contracts/pw-api-standard.zh-CN.md`
- `platform-world/README.md`
- `platform-world/README.zh-CN.md`
- `platform-world/backend-csharp/CODE_INDEX.md`
- `platform-world/backend-csharp/Common/Auth/TaskAccess.cs`
- `platform-world/backend-csharp/Common/Auth/UserPermissions.cs`
- `platform-world/backend-csharp/Common/Contracts/TaskSchemas.json`
- `platform-world/backend-csharp/Common/Errors/AuthenticationBoundary.cs`
- `platform-world/backend-csharp/Common/Errors/TaskFailure.cs`
- `platform-world/backend-csharp/Common/Serialization/TaskOpenApi.cs`
- `platform-world/backend-csharp/Configuration/SharedDevStartup.cs`
- `platform-world/backend-csharp/Configuration/StartupConfiguration.cs`
- `platform-world/backend-csharp/Configuration/TaskModules.cs`
- `platform-world/backend-csharp/Configuration/UserStartup.cs`
- `platform-world/backend-csharp/Infrastructure/Persistence/SharedDatabase.cs`
- `platform-world/backend-csharp/Program.cs`
- `platform-world/backend-csharp/README.md`
- `platform-world/backend-csharp/README.zh-CN.md`
- `platform-world/backend-csharp/app/Plan/Workflow/Contracts.cs`
- `platform-world/backend-csharp/app/Plan/Workflow/Domain.cs`
- `platform-world/backend-csharp/app/Plan/Workflow/Endpoints.cs`
- `platform-world/backend-csharp/app/Plan/Workflow/ModuleManifest.cs`
- `platform-world/backend-csharp/app/Plan/Workflow/Persistence.cs`
- `platform-world/backend-csharp/app/Plan/Workflow/PlanSchema.cs`
- `platform-world/backend-csharp/app/Plan/Workflow/Services.cs`
- `platform-world/backend-csharp/app/Plan/Workflow/Validators.cs`
- `platform-world/backend-csharp/app/Task/Contracts/Fields.cs`
- `platform-world/backend-csharp/app/Task/Endpoints/Fields.cs`
- `platform-world/backend-csharp/app/Task/ModuleManifest.cs`
- `platform-world/backend-csharp/app/Task/Persistence/FieldHistory.cs`
- `platform-world/backend-csharp/app/Task/Persistence/FieldSchema.cs`
- `platform-world/backend-csharp/app/Task/Persistence/FieldStore.cs`
- `platform-world/backend-csharp/app/Task/Services/FieldRules.cs`
- `platform-world/backend-csharp/app/Task/Services/FieldService.cs`
- `platform-world/backend-csharp/app/Task/Validators/FieldInput.cs`
- `platform-world/backend-csharp/app/User/ModuleManifest.cs`
- `platform-world/backend-csharp/appsettings.json`
- `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Contracts/HttpTests.cs`
- `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Contracts/TaskHostTests.cs`
- `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Fixtures/ApiFactory.cs`
- `platform-world/backend-csharp/tests/AIIS.Backend.Tests/PlanWorkflow/WorkflowTests.cs`
- `platform-world/backend-csharp/tests/AIIS.Backend.Tests/TaskFields/FieldTests.cs`
- `platform-world/backend-csharp/tests/fixtures/BE026.md`
- `platform-world/backend-csharp/tests/scripts/auth-check.mjs`
- `platform-world/backend-csharp/tests/scripts/be026-browser.cjs`
- `platform-world/backend-csharp/tests/scripts/be026_http.py`

### 临时资源

按 UUID、容器归属和 PID 核对，`docker exec be026-dev sh -c 'rm /tmp/fixture.cnf && test ! -e /tmp/fixture.cnf'`、`docker stop be026-dev` 和状态检查均退出 0。容器 6225287a5f43 已退出。删除 H/keys 下 root、db.json，H/access.json、pids.json 及 APPDATA、H/tmp、H/next/tmp 下测试 User Secrets。3327、18108、18026、5192、5193 均可绑定。浏览器、前后端均已停。

暂留 .local/ARCH-BE-026/dev/ 中隔离源码、锁定依赖、缓存、构建、脚本、日志与指纹，以及已停 be026-dev、网络 be026-dev-net 和卷 be026-dev-data，供独立复核追溯。终验后由协调者按规格第 6 节核对并定向清退，保护其他任务及常驻资源。

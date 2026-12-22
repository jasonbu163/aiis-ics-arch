Task ID: ARCH-BE-025
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r1 A+B，交协调者定向清退及同步索引。C1 仅审阅方案和配置要求
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# Human Owner 终验

2026-12-22，Verification 根据协调者转达的 Human Owner 原话代录，终验范围为 ARCH-BE-025 r1 阶段 A+B。

> 验收 ARCH-BE-025 r1 阶段 A+B。接下来推进 C1 真实 dev 只读接入，先给我看一下具体方案和配置要求。

C1 仅审阅具体方案和配置要求，未批准真实 dev 接入、账号授权、配置变更或 C2 写入。下文保留 QA1 交接时的原始结论及待验状态，终验前 checklist.md 的 SHA-256 为 `f63c2298cf27b9c5dbe32ee2357cf6b874aea9af442aa7924853c3db1322349f`。

协调者已核对 14 项交付及两轮程序文件一致，保留并行 README 前言。复核下文可见验证方法、结果、限制和指纹均已持久记录，QA 无继续保留临时副本、日志、合成夹具或隔离 Docker 资源的依赖。清退与索引由协调者按已批准范围处理。本次仅代录终验，未重跑或操作服务和数据库。

# 独立验证 QA1

依据 [批准稿](spec.md) 和 [DEV1](tasks.md)，SHA-256 分别为 `ef35a49a1b959d78a6fa11eaf3494d34b4e6387d00101551cee4bdab8da860ce` 和 `3680b9af8f076981d208423089e088bc3218de1e841ebaae5b3202772539820c`。独立上下文，只验证正式交付。C1/C2、真实配置、日常前端、真实数据库、迁移和发布均排除。

预登记 QA 专属资源为仓根 `.local/ARCH-BE-025/qa/`、本机 desktop-linux mysql:8.4.6、容器 be025-qa-mysql、网络 be025-qa-net、卷 be025-qa-data、库 be025_qa、只读账号 be025_qa_ro 和追加账号 be025_qa_web。仅回环 3326、18108、18109、5192。已核对镜像 869218921e61、无同名资源且四端口可绑定。交接前停止本轮服务，终验且确认整合和证据后由协调者定向清退。

## 结论和交付一致性

2026-12-22，上海时间。**qa_passed，仅 ARCH-BE-025 r1 A+B**。无待返工项或验证阻塞。交 Human Owner 终验，尚无终验决定。正式树已整合，未提交。仅证明 macOS arm64 本轮隔离环境可用。真实 dev 未接入，未使用 3307、5190、DEV1 数据或 024 数据，未启动 Python 服务或切换业务入口。

- 复核根契约、生命周期、PW 与 C#、JS 双语入口、任务全文、Git diff 和未跟踪文件。基线 HEAD `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1` 含既有未提交工作。用 `git ls-files --cached --others --exclude-standard -- platform-world/backend-csharp` 和开工 76 项清单逐文件核验，另计协调者 4 个索引，当前 85 项，无基线删除。QA 只写本 checklist。隔离副本使用正式源码和锁，排除本机配置、构建和日志，验证前后逐文件相同。
- 按 tasks 的 14 项 SHA-256 算法，当前为 `2ab0f904fac142464e28e1a1c366dd63b0de1ef20aa2d3dc28146590c8155cec`。两份 README 各多一段并行共库说明，仅在内存去除两者第 7–8 行后得 `7b509b2de2eac4bc3fdac2d9b02516a033e20218383c8ea835500883b0caf2ba`，与 DEV1 一致。未修改并行内容。原版 JS、副本和 js-source.sha256 的 246 项含原锁一致，无 .env。
- 追踪 JS `src/api/auth.js` → C# `app/User/Endpoints.cs`、`AuthService` → `SessionTokens`、`SharedAccounts` → `SharedContext`、`SharedDatabase`、`SharedSchema`。与 Python `app/user/crud/async_user.py`、`api/v1/auth.py`、黑名单服务和 `core/security.py`、`core/jwt.py` 核对列等值、凭据、撤销及差异。请求级 EF Core 上的连接依次核对加密、库、实例、两种账号名、严格模式、上海会话与两表依赖，参数化异步读写，按操作独立提交。无全库 revision、建表、密码回写、清理或数据源回退。两项 PATCH 和用户管理均不属于本次四操作。

## A 无库验证

在 `.local/ARCH-BE-025/qa/src` 执行，独立 HOME、DOTNET_CLI_HOME、TMPDIR、NUGET_PACKAGES。SDK 10.0.403，offline 为仓根 `.local/ARCH-BE-025/official` 绝对路径。以下命令均为 0。

```sh
for p in tests/AIIS.Backend.Tests tests/AIIS.Backend.AuthHost; do
  dotnet restore "$p" --locked-mode --source "$offline" -p:NuGetAudit=false
  dotnet build "$p" --no-restore
done
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
```

- 还原及编译成功，生成结果均为零警告、零错误。沙箱内有 CSSM 和工作负载校验提示，未更新工具。VSTest 58/58。legacy 与 actions 的探针分别覆盖 401/403/204。Plan 默认入口 health、文档别名、三个 Plan 操作的 OpenAPI 和无认证路由通过。旧 024 无库测试通过，不连接其数据库。
- 从仓根以 `platform-world/backend-python/.venv/bin/python -u -B -` 内联驱动隔离子进程，运行 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`，只为进程准备独立 HOME 的开发 User Secrets。无库启动 health 为 alive，`/openapi.json` 与 `/openapi/v1.json` 一致，仅 health 和 User - Authentication 四项。Plan、用户管理、测试探针均 404。旧 `auth-schema check`、`auth-admin init`、`auth-revocations prune` 对 QA 目标各退出 1。
- 26 个独立启动负例均退出 1。包括逐项缺少 7 个共享配置字段、写开关格式、错库名或账号、空 UUID、短签名或两密钥相同、环境覆盖账号或写开关、Store 重复或未知、关闭 User、开启 Plan、通配监听、非开发环境、无效权限模式、旧密钥或旧连接冲突、命令行写开关。驱动退出 0。

## B 独立 MySQL 和 HTTP 验证

本机 `docker --context desktop-linux`，执行 `network create be025-qa-net`、`volume create be025-qa-data` 及以下启动命令。口令由内联驱动随机注入。网络 ID 前缀 3154d23573a5，容器 ID 前缀 04fc240f6a08，8.4.6、SYSTEM 初值、偏移 28800 秒、严格模式。仅 QA 管理员通过 `docker exec -i be025-qa-mysql` 和容器内 mysql 按批准结构建表、授权和布置合成数据。两账号只有两表 SELECT，web 额外仅撤销表 INSERT。

```sh
docker --context desktop-linux run --pull=never -d --name be025-qa-mysql \
  --network be025-qa-net -v be025-qa-data:/var/lib/mysql -p 127.0.0.1:3326:3306 \
  -e MYSQL_ROOT_PASSWORD -e TZ=Asia/Shanghai mysql:8.4.6
```

同一 Python 内联驱动通过 `runpy.run_path` 仅调用项目的 hash_password。API 用上述正式 DLL，UTC 主实例 18108、Asia/Shanghai 次实例 18109。下列各组最终退出 0。预检首次因未识别 Docker 的 network not found 文案退出 1，确认资源不存在后重试。Docker 初次沙箱探查因 socket 权限退出 1，获准执行后完成。单独探查 `import jwt` 退出 1，按项目使用 `from jose import jwt`，没有安装依赖。

| 验收项 | 实测结果 |
| --- | --- |
| 只读和字段 | 合成 Python UTF-8 bcrypt 登录成功。大小写和重音等价，返回库内原名及 sub，尾空格不等。中文 72 字节成功，73 字节、错密、缺用户、异常摘要 401。结构不符 422 detail 数组。联系方式空值、启用状态和创建时间 +08:00 两实例一致。默认关闭及显式禁写时有效退出 503，登录、me 和 refresh 正常。只读账号强开写入仍 503。三组零写入。 |
| 身份及许可 | access 和 refresh 分别 900/86400 秒，refresh_token 换新对。错误类型、过期、篡改、错误 issuer、audience、普通 UUID、错误绑定、id、原名、合成 Python 与 024 异域声明均 401。受保护 401 带 Bearer。管理员变操作员或主管立即降权，me 和换发看到新角色，另验 legacy。停用、未知角色、改名、创建秒变化、同秒同 id 换摘要、删除和同名新 id 均拒绝旧凭据。完全复刻可恢复旧票，分别更换签名或绑定密钥后拒绝。跨模式使用合成签发样本，未启动真实对端。 |
| 退出 | 无正文和空对象仅撤销 access，原 refresh 仍可用。同身份有效 refresh 撤销两条，成功 data=null。无效或他人 refresh 返回 401，首条保留，他人凭据仍有效。管理员临时设置只影响第二条的 BEFORE INSERT 故障，503 后 access 401 且 refresh 可用，已撤掉触发器。跨实例及重启重放 401。三轮四并发分别收到两次 200 两次 401、四次 200、四次 200，每轮只增加一行。 |
| 存储故障 | 错实例和错误数据库凭据登录 503。分别撤两表 SELECT、改 name 长度、用户名唯一前缀、去掉 token 唯一、改变用户名排序规则和 expires_at 精度，逐项测试四操作均为脱敏 503，恢复后 me 正常。停库后四操作 503。在释放的 3326 上仅用一次无 TLS 合成握手，客户端无数据发送，登录 503。存储故障 detail 均为 auth_unavailable 字符串。 |
| 数据不变性 | 反复比对 SHOW CREATE TABLE（忽略自增游标）、SHOW GRANTS、触发器、按 id 排序的用户和原两条撤销记录。最后仍只有两表，基线相同。另有 17 个不同的规范小写 pw-cs- UUIDv4，未存 JWT。逐笔抽核 expires_at 为 exp 对应上海秒，created_at 与操作时刻相符。 |

### 故障注入与唯一键竞争

通过 SDK 的 `dotnet .../Roslyn/bincore/csc.dll -target:library -out:../tmp/QAProbe.dll -` 从标准输入编译临时探针，仅指定 QA 子进程使用 DOTNET_STARTUP_HOOKS。未改交付代码、测试或配置。首次 MySQL Activity 监听未触发，登录 200，探针断言退出 1。改用 EF 诊断事件后核对如下。

- ConnectionOpened 时在同一连接通过临时 DbCommand 包装调用原 SharedDatabase.Verify。正常 SET 后将该会话改为 +00:00，确认回读错误、原校验抛出拒绝、登录 503。未改全局时区。
- TransactionCommitted 事件注入 IOException，两次实测各已落一行、客户端 503、原 access 重放 401。模拟提交后异常，未声称复现网络断开的精确时序。
- TransactionStarted 暂停 API，管理员插入受控冲突行后放行。相同规范键且覆盖到期秒返回 200，只有大小写不同或早一秒到期均 503。没有覆盖原值，三次只撤回管理员自己植入的冲突行。

### 浏览器和审计

独立 JS 副本按批准稿七个 VITE 变量启动 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`，仅子进程使用回环 5192、代理 18108、/api/v1、两个 monitor.temperature 页面许可，mock 和 demo 均 false。以私有管道传合成口令，`AUTH_CHECK_ROUND=qa node tests/scripts/persistent-auth-check.mjs` 配合本机 Playwright 和 Chrome 退出 0，两个独立非持久上下文，禁用同步和保存密码。核对 12 个认证请求与正式服务日志连续序列一致，无自动续期。

1. JS 错密 401、正确登录 200、重载 me 200、无正文退出 200、旧 access 401、重登 200、独立退出 200、重载 me 401 清状态并回登录。未迁移的 GET /api/v1/monitor/observation-options 三次 404，不能据此验收业务页面。
2. Swagger /docs Try it out 登录 200、Authorize 后 me 200 并核对身份、无正文退出 200、同票重放 me 401、清除授权。两上下文合计新增三条撤销，未保存截图、HAR、trace、响应正文或浏览器凭据。
3. `git diff --check -- platform-world/backend-csharp`、Python 内联指纹及相对链接检查退出 0。解析 API 日志 462 行 JSONL，其中 281 条认证中间件请求记录。合成敏感值、摘要、凭据、SQL 和异常堆栈标记未命中。双语说明和 CODE_INDEX 已核对。

## 终验边界和资源

- 真实接入须另批。DBA/Owner 仍需核实实例、账号授权主机、TLS、触发器、角色许可、历史时间和外部撤销清理。Required 只验证加密。完整恢复原身份或提前删撤销会让旧票恢复，恢复前需停服轮换并重新登录。C1/C2、生产、部署、真实写入、旧 Plan 切换均未获本次许可。
- 已关闭 Chrome 上下文、Vite、API 和临时握手监听，隔离 secrets.json 已移除。`docker --context desktop-linux stop be025-qa-mysql` 退出 0，inspect 为 exited，四个端口可重新绑定。
- 为终验复核保留 `.local/ARCH-BE-025/qa/` 内隔离副本、HOME、仅本轮私有合成夹具、构建缓存、日志和临时探针，以及 be025-qa-mysql、be025-qa-net、be025-qa-data。Human Owner 终验并确认整合与证据持久化后，由协调者按已批准清单定向清退。

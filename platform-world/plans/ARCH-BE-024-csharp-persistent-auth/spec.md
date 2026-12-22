Task ID: ARCH-BE-024
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-024 r1 阶段 A+B，交 Development 按本稿实施和自检，阶段 C 未批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 独立开发库、持久用户与正式认证入口
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-020, ARCH-BE-022, ARCH-BE-023

# C# 独立开发库与持久认证

## 1. 本次决定

目标是在独立 MySQL 8.4 中初始化首位管理员，用正式 API 工程的 `dotnet run` 登录。重启后账号仍在，有效会话可继续使用，已经退出的 access 仍被拒绝。原版 JS 在临时 5192 验证，日常入口保持原状。

[023 r2 已终验](../ARCH-BE-023-csharp-auth-js-integration/checklist.md)覆盖内存用户、进程内撤销和随机签名密钥。[正式入口](../../backend-csharp/Program.cs)仍只注册匿名 Plan。[User manifest](../../backend-csharp/app/User/ModuleManifest.cs)和[测试宿主](../../backend-csharp/tests/AIIS.Backend.AuthHost/Program.cs)已有四项操作。本单复用同一套端点、服务和权限规则，增加持久层与正式装配。遵循 [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md)、[020 r2](../ARCH-BE-020-csharp-dotenv-startup/spec.md)、[022 r2](../ARCH-BE-022-csharp-api-migration-inventory/spec.md)。008 QA2 仍待独立终验。

### 分开授权

| 阶段 | 允许的动作 | 停止条件 |
| --- | --- | --- |
| A 范围批准后 | 正式树实施、编写维护工具和双语教程，隔离配置做无库测试 | 未另批 B 时停在无库自检，不能报整单通过 |
| B 单独批准一次性验证 | 仅允许 Development 和独立 Verification 分别在本机 Docker 创建下表专属资源、拉取 MySQL 8.4、建库授权、执行本单维护、写合成数据、重启专属服务、做故障和浏览器验证。批准须明确包含验收后定向清退 | 两轮独立数据与密钥，串行占用端口。交接前停本轮服务释放端口，保留卷至终验。授权不完整时停在相应动作前 |
| C 个人使用另批 | 用户确认目标后，按教程另建常驻实例、初始化空库、本人设置秘密和管理员，启用日常开发 | 非本单通过条件。无授权不得探读、修改个人配置、创建常驻资源或复用验证数据 |

## 2. 正式入口和配置

R1. 保留单 API 工程、静态 manifest、端点过滤与薄 Program。模块开关只在重启时采用。下表均保留匿名进程存活 `GET /health`、两个 OpenAPI 地址，Swagger UI 仅 Development。启动与注册不连接、迁移、建表、造号或清理数据库。健康检查不代表认证可用。

| Modules:User:Enabled | Modules:Plan:Enabled | 装配及可见业务操作 |
| --- | --- | --- |
| false（默认） | true（默认） | 原 Plan 三项匿名操作，沿用 Database:ConnectionString，未配置认证也能按 020 启动 |
| false | false | 沿用原关闭 Plan 行为和配置校验，无业务路由 |
| true | false | 仅 Development、HTTP 回环，默认 127.0.0.1:18108。只注册 User 的数据库、认证、授权和四项端点。忽略旧 Database 连接，无需为 Plan 配占位连接 |
| true | true | 监听前退出 1，提示关闭 Plan。绝不自动启用匿名业务 |

配置错误、非法布尔值、缺少必要密钥或无效权限均退出 1，只输出事件、键名和来源。不得回落内存、Python、其他库或旧模式。正式产物禁止测试探针、测试用户和 AuthHost。原 AuthHost 保持独立无库运行。

R2. 在 [appsettings.json](../../backend-csharp/appsettings.json)放开关、非秘密默认值与空秘密占位。沿用原生来源顺序和空值覆盖规则，无 .env。User 使用独立 `UserDatabase:ConnectionString`、`UserDatabase:InstanceId`（预登记的 MySQL server_uuid）、`Auth:SigningKeyBase64`（本地随机生成、解码至少 32 字节，各库独立）。仅在隔离 HOME 或经 C 授权由本人用安全输入将 JSON 经 stdin 交给 `dotnet user-secrets set --project AIIS.Backend.Api.csproj`。不覆盖已有同名设置，禁止 list、命令行明文、提交、截图和日志泄密。User Secrets 未加密。连接及命令超时均为 5 秒。权限配置 `Auth:PermissionMode` 默认 actions，`Auth:SupervisorPermissionsJson` 默认字符串 `["user.read"]`，`Auth:OperatorPermissionsJson` 默认字符串 `[]`。沿用 [UserPermissions](../../backend-csharp/Common/Auth/UserPermissions.cs) 的 legacy/actions、子集、写含读、operator 限制与非法值校验。各实例配置一致，改配置须整体重启。

## 3. 独立库及维护合同

R3. 专属实例只发布 `127.0.0.1:3310`，禁止复用 Python 3307 或既有实例。以下为拟建名称。容器以资源名前缀命名，独占卷和网络分别追加 -data、-net。

| 用途 | 资源名前缀 | 库名 |
| --- | --- | --- |
| B 开发自检 | aiis-be024-dev | aiis_csharp_auth_check_dev |
| B 独立 QA | aiis-be024-qa | aiis_csharp_auth_check_qa |
| C 个人开发 | aiis-csharp-dev | aiis_csharp_dev |

执行前查本地 Docker context、端口、容器、卷、网络和目标名。占用、远端、来源不明立即停止。记录镜像精确版本与 digest、资源归属和从新容器内独立确认的实例标识。仅新实例初始化者可建指定空库和分配专属账号。按上表顺序分别使用账号前缀 be024_dev、be024_qa、cs_dev，按用途追加 _schema、_init、_web、_prune、_fixture（仅 B），秘密各自独立。维护账号限该库必要 DDL 与版本记录，初始化账号限首管理员所需查询和插入，运行账号只读用户、查询和插入撤销，清理账号只查删撤销。无全局权限、跨库权限或运行时 DDL。B 的状态变更夹具仅限验证库专用账号。不得向 Web 注入高权秘密。

仅接受单一 TCP 回环目标、指定端口、对应库和用途账号，禁止多主机或替代传输。维护与业务连接在使用前核对实际库、实例、身份、全局与会话时区（+08:00 或 Asia/Shanghai，偏移 28800 秒），池化重取同样生效。错配不得访问业务表。日常运行不依赖全库版本号。

R4. 本单明确包含 User 专用 schema-maintenance。正式 API 工程提供独立命令分支，只有显式子命令才进入维护，拒绝未知参数，不启动 Web。各命令独立确认 R3 的目标与实例标识，通过隐藏输入或安全标准输入分别提供 _schema、_init、_prune 凭据。首管理员口令另行交互录入。维护不读取旧 Plan 连接或 Web 凭据，Web 只使用 _web。在 C# 根目录按以下顺序执行，教程须补齐新实例创建、授权、输入、预期结果、复查和中止命令。

1. `dotnet run -- auth-schema check` 只读显示目标和待应用版本。确认目标后 `dotnet run -- auth-schema apply 001`，人工再次确认库名和实例。版本化 SQL、校验和与库内维护历史对应。只有空库可首次应用，串行执行，核实结构后记成功。同版同结构重跑无变化。未知对象、漂移、校验和不符、部分 DDL 或并发冲突均停下诊断，禁止自动删除或假设 MySQL DDL 可整体回滚。
2. `dotnet run -- auth-admin init` 仅交互输入用户名、姓名和两次隐藏口令。拒绝空白、不一致及超过 72 UTF-8 字节的口令，使用现有标准 bcrypt、随机盐、成本 12。首次仅空用户表能成功，用唯一初始化记录与用户同事务提交。并发仅一人成功。重复、已有用户、已初始化后用户被删除均不得补建、重置、覆盖或提权。无默认账号、HTTP 注册、静态种子或启动副作用。
3. `dotnet run -- auth-revocations prune` 显式分批删除已到期记录，每批最多 500，报告数量，可重跑。禁止删除未到期项。教程说明定期人工执行，不引入后台调度。

R5. 001 使用 InnoDB、utf8mb4。用户表含正整数自增 id、不可重用的唯一身份标识、唯一 username（拒绝首尾空白，区分大小写和重音，精确匹配）、name、可空 phone/email、bcrypt 摘要、admin/supervisor/operator 受限角色、启用标志、创建和实际更新时间。撤销表以 jti 唯一，记录撤销与到期时间，按到期时间建索引，删除用户不得级联丢失有效撤销。日历时间统一上海 DATETIME(6)，API 带 +08:00，JWT NumericDate 和响应 Unix 毫秒维持原协议。无旧数据转换。

## 4. 认证和故障语义

R6. 按 [023 §2](../ARCH-BE-023-csharp-auth-js-integration/spec.md)、[Python 路由](../../backend-python/app/user/api/v1/auth.py)、[PW 规范](../../../contracts/pw-api-standard.zh-CN.md)和 [JS 调用](../../frontend-javascript/src/api/auth.js)逐项核对。前缀 `/api/v1/auth`，保留英文 Tag `User - Authentication`、operationId、Bearer 标注、camelCase、整数 id、成功外壳及 refresh_token 输入兼容。

| 操作 | 必须观察到的行为 |
| --- | --- |
| POST login | 账号与 bcrypt 校验成功返回令牌组和当前身份。未知、停用、删除和错密统一 401 |
| GET me | access 返回当前身份、权限、联系方式、状态及创建时间。缺失或失效 401 |
| POST refresh | 仅凭有效 refresh 重发令牌组，无 user。旧 refresh 可重复使用，错误类型或失效 401 |
| POST logout | 先独立提交当前 access 撤销。无 body 或空对象仅撤销 access。带同用户有效 refresh 再撤销它，成功 data 为 null。无效或异用户 refresh 返回 401，已提交的 access 撤销保留，不能撤销他人令牌 |

R7. HS256，access 900 秒、refresh 86400 秒，零宽限，沿用签名、算法、type、sub、iat、exp、jti 与 access role 校验。持久模式另绑定不可复用身份标识，每次验证查库核对用户、启用状态、撤销和实时角色。禁止用户名重建继承旧会话、信任旧 role 或缓存放行。稳定密钥跨重启共享，换钥后旧令牌拒绝。撤销按 jti 幂等并发写，提交后另一实例下一请求立即生效。已撤销凭据再次请求仍为 401。明确保留 JS 无 body 退出后原 refresh 仍可用的风险。

R8. 复用锁定 EF Core、Oracle MySql.EntityFrameworkCore 和 MySql.Data。User 模块拥有映射与查询，Infrastructure 装配 scoped DbContext，Service 控制事务。存储接口、Bearer 回调和端点全链路异步、参数化、传递取消，不并发共享 Context。缺凭据 401、受保护 401 带 Bearer、权限不足 403、请求结构错误 422 detail 数组。数据库不可用、缺表、身份或时区错配、撤销提交结果不明均返回脱敏 503 和字符串 detail，禁止误报 401、成功或签发令牌。第二次撤销失败不撤回第一次提交。按 020 记录脱敏启动、失败、维护和提交事件，不记录连接串、请求体、个人资料、口令、摘要、令牌、SQL 参数或密钥。

## 5. 验收证据

- A1 无库。按 [C# README](../../backend-csharp/README.zh-CN.md) 三项目 locked restore、构建、非 MySQL 测试和原 AuthHost 浏览器回归。独立进程覆盖四种开关、配置覆盖和错误、监听、两份 OpenAPI 路由及安全声明、无启动连接、无探针泄露。A 只用临时空闲回环端口回归原 AuthHost 和隔离进程，不占用 18108，不探测或连接 3310。在测试装配中用隔离假存储模拟不可用，验证健康仍存活、结构合法的登录请求返回 503。检查无密钥输出。
- B1 专库。两轮各自从空卷执行教程，记录权限正反例、错目标拒绝、结构与索引、重复维护、漂移阻断、并发初始化、bcrypt、取消和断库，验证无启动 DDL/seed、无关版本推进不影响认证。用合成夹具验证三角色、实时降权、停用、删除同名重建、大小写、中文、上海跨日及微秒读回。
- B2 正式进程。以同库同钥启动 18108 和另一空闲回环端口，逐项验证 R6–R8、并发退出、故障下部分提交、重启前后有效与撤销令牌、换钥失效、到期边界和清理。真实断库仅在 B 对本轮专属实例执行，确认健康仍存活、认证返回 503，恢复后重新验证。验证运行账号不能改用户或建表。使用受控测试时钟或过期夹具，不改系统时钟。
- B3 原版 JS。隔离副本排除 .env 和个人配置，按原锁安装。为本轮 Vite 子进程显式设置 `VITE_SUPERVISOR_PAGE_ACCESS_JSON` 和 `VITE_OPERATOR_PAGE_ACCESS_JSON` 均为 `["monitor.temperature"]`，`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。在 JS 根目录运行 `VITE_APP_PORT=5192 VITE_PROXY_TARGET=http://127.0.0.1:18108 VITE_API_BASE_URL=/api/v1 pnpm dev --host 127.0.0.1 --strictPort`。真实浏览器使用全新非持久上下文，关闭同步与密码保存。验证错密、登录、重载页面恢复身份、无正文退出、旧 access 被拒和重登。原版 JS 仅封装 refresh，核实页面无自动续期，失效后重载清除身份并返回登录页。核对代理和正式进程请求，禁止模拟响应或转 Python。另用独立 HTTP 验证 refresh 签发、旧 refresh 重用及带 refresh 退出后的双令牌拒绝。记录其他未迁移请求的影响，不宣称业务页面可用。保留原 023 脚本的端口保护，新增独立验证入口。
- B4 正式 Swagger UI。另开非持久浏览器上下文访问 `http://127.0.0.1:18108/docs`，Try it out 用合成账号登录，Authorize 使用本次 access，me 返回对应身份，执行无正文 logout 后以同一 access 重放 me 得到 401。清空授权并关闭上下文。禁用授权持久化、密码保存和同步，禁止保存令牌、口令、响应正文、截图、HAR 或 trace，仅记方法、路径、状态与脱敏断言。
- 各轮记录正式树差异、命令、退出码、脱敏结果、资源清单、未测项和目标环境状态，检查文档链接。B 缺证据不得 qa_passed。Development 完整交接后由 fresh-context Verification 独立复核，最终验收归 Human Owner。

## 6. 写入边界与回退

除本任务三份分角色文档及协调者机械同步索引，实施仅限 `platform-world/backend-csharp/` 内 Program.cs、appsettings.json、Configuration/、app/User/、Common/{Auth,Errors,Time}/、Infrastructure/{Auth,Persistence,Logging}/、新增 Maintenance/Auth/（含 001 SQL）、AIIS.Backend.Api.csproj（仅维护资源装配）、tests/{AIIS.Backend.Tests,AIIS.Backend.AuthHost,scripts,infra,fixtures}/ 中本单相关文件、README 双语对和必要的 CODE_INDEX.md。沿用现有依赖与锁。临时文件仅放仓根 `.local/ARCH-BE-024/`。角色按职责使用 aiis、project-governance、backend-arch、interface-lineage-audit，浏览器验证参考 frontend-ui，结构变更按 code-document-indexer。新增依赖、扩大权限或改合同须修订再批。

不改 Plan、Python、JS/TS、共享合同或既有任务，不切 5190，不动 5191、8000、3307 和现有配置、账号、数据。无管理页面、改密接口、其他业务迁移、Windows 发布、部署、Git 操作或现场 I/O。个人库启用、未来 Plan 授权及 5190 切换留待另批。

失败先停本任务进程，保留脱敏证据。移除本轮临时覆盖即可恢复原启动配置，禁止自动开启 Plan、回滚数据或重建库。终验后协调者按授权和归属逐项清退 B 的容器、卷、网络及临时目录，复核端口。常驻资源不清退。

## 7. 修订记录

送审时记录（下列授权示例仅供参考，以本节末批准记录为准）。r1 为 PM 首稿，待 Human Owner 精确批准。建议先批准 ARCH-BE-024 r1 阶段 A。B 与 C 均未授权。

可分别使用以下授权句，后两项不随前项生效。

1. “批准 ARCH-BE-024 r1 阶段 A，实施源码、维护工具和文档，仅做无库验证。”
2. “批准 ARCH-BE-024 r1 阶段 B，允许两轮专属 Docker MySQL 8.4 建库授权、合成读写、故障与浏览器验证、专属服务启停和终验后定向清退。”
3. “批准 ARCH-BE-024 r1 阶段 C，按规格新建并保留个人 C# 开发实例和数据库，由我录入秘密、初始化管理员和启用认证。”

个人启用时，在 C 专库完成 R4 前两步后，本人仅需在 C# 工程的 User Secrets 一次保存五项。设置 `Modules:User:Enabled=true`、`Modules:Plan:Enabled=false`，填入 R2 的实例标识、运行账号连接串及专属签名密钥。保留原 Plan 连接和其余默认值。之后在 `platform-world/backend-csharp/` 运行 `dotnet run`，预期在 `http://127.0.0.1:18108/docs` 看到四项认证及 Service，登录后可读取 me。未执行 C 前不承诺该地址可登录。

### 2026-12-22（Asia/Shanghai）范围批准

PM 代录 Human Owner 原话：

> 批准 ARCH-BE-024 r1 阶段 A+B，按规格实施，允许两轮专属 Docker MySQL 8.4 建库授权、合成读写、故障与浏览器验证、专属服务启停和终验后定向清退。
>
> 这个智能批准为什么要单独建库？直接用dev不可以吗？

批准对应送审稿 SHA-256 `278196efc28c09df36d3b8d09fe690aada06691b505dca184fcf4703b43f8cb7`。阶段 A+B 已批准，交 Development 按 r1 实施。后一句为提问，未变更专库范围。阶段 C 未批准，不得使用已有开发库。最终验收仍待独立验证后由 Human Owner 决定。

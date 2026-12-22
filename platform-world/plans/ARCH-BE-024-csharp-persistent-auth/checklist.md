Task ID: ARCH-BE-024
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已于 2026-12-22 终验 ARCH-BE-024 r1 A+B。C 暂停，未实施。交协调者同步索引并按原授权定向清退
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 独立持久认证验证 · QA1

2026-12-22（上海时间），fresh-context Verification 在 [Development 交接](tasks.md) 后独立验证 [r1 批准规格](spec.md) A+B。**qa_failed**。B1、B2 存在可复现的实现问题。A1、B3、B4 通过。无待解除的环境阻塞。未执行 C，未修复实现。以下保留首轮事实。

## 失败与返工条件

1. **F-QA1-001 · R5、R7，B1/B2 · 同名重建可继承旧会话。** 全新 001 库内，以专属 `be024_qa_fixture` 的表级 INSERT 写入合成 operator，显式给空字符串 `identity_id`。正式入口 login、me、refresh、新 access 的 me 均 200，签发的 uid 为空。以同一夹具删除该行，再用相同用户名、空标识和另一次生成的 bcrypt 摘要插入，确认数字 id 已变化。重建前的 access 请求 me **200 且指向新 id**，旧 refresh 请求换发也 **200**，要求均为 401。对照组按默认 UUID 重建时旧 access 和 refresh 均 401。该问题需要能写入异常行的数据库角色，未发现 Web 账号可写用户或 HTTP 造号入口。[001.sql](../../backend-csharp/Maintenance/Auth/001.sql) 第 3 行仅约束非 NULL 和当前唯一，[查询](../../backend-csharp/app/User/PersistentAccounts.cs) 第 22–25 行原样返回，[会话解析](../../backend-csharp/Infrastructure/Auth/SessionTokens.cs) 第 53–54 行按字符串相等放行。返工复验须证明非法身份不能获得会话，删除重建不得复用原身份与凭据。
2. **F-QA1-002 · R5，B1/B2 · 非正整数 id 对外生效。** 同一夹具显式插入 id 为 -1 和 -2 的独立测试行成功。对 -2 行使用有效合成口令，login、me、refresh、换发后的 me 都为 200，身份 id 为负数。[001.sql](../../backend-csharp/Maintenance/Auth/001.sql) 第 2 行为有符号 INT AUTO_INCREMENT，[查询](../../backend-csharp/app/User/PersistentAccounts.cs) 第 23 行直接映射。需保证正整数约束，并验证异常行不会产生有效身份。
3. **F-QA1-003 · R4，B1 · 未知对象未阻断。** 完整 001 结构上由本轮实例初始化者临时加入一个不改变值的 auth_users BEFORE UPDATE 触发器。在相同库查询 information_schema.TRIGGERS，初始化者看到 1 项，教程最小权限 `be024_qa_schema` 看到 0 项。依次运行 `auth-schema check` 和确认目标后的 `auth-schema apply 001`，均退出 0，预期非零停止诊断。[维护程序](../../backend-csharp/Maintenance/Auth/AuthMaintenance.cs) 第 107–123、143–146 行依赖受可见性限制的计数和表定义。双语教程要求初始化者额外查元数据，未保证命令自身遇未知对象停下。已撤销触发器，复核无额外触发器、例程或事件。需在批准权限内复验未知对象阻断，扩大权限或更改合同须先交 PM 重新审批。

## 基线与命令

- 规格 SHA-256 `098591920ee3459427f36a04503580a65c623a2422eb6542827af62d0359db0c`，开发记录 `8859325165a00ff834dd2fcd1cf47489ca677dbdad38742632c6363a017232fe`。正式树 HEAD `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1` 加未提交改动。核对契约、STD、PW 与模块双语说明和计划、完整 bundle、开发自检输出摘要、实际源码、`git diff`、`git status --short --untracked-files=all`。开发 23 路径含未跟踪 8 项，排除协调者索引与其他单据。按仓根相对路径排序，以路径、TAB、文件 SHA-256、LF 逐行计算 SHA-256，结果 `5bea5f9e556be8e036c93367384becfc10fd3c6b0da6df62d58f60d53d11364c`。候选已整合，独立副本的 73 项源码、项目、配置与测试逐字节匹配。未改依赖、锁、Plan、JS 或旧脚本。
- macOS arm64，SDK 10.0.403，Node 22.19.0，独立 HOME、DOTNET_CLI_HOME、TMPDIR、NuGet 缓存。Q 为仓根 `.local/ARCH-BE-024/qa`。以 `bash "$Q/run" bash ../test` 对 API、AuthHost、Tests 分别执行 `dotnet restore "$p" --locked-mode --source "$Q/../official" -p:NuGetAudit=false` 和 `dotnet build "$p" --no-restore --disable-build-servers`，全部退出 0，构建零警告、零错误。锁定本地源，未做在线依赖审计。沙盒首次拒绝 VSTest socket、回环监听及 Docker socket，按授权重跑。无库测试 `dotnet test tests/AIIS.Backend.Tests --no-build --no-restore --filter 'TestCategory!=MySQL'` 退出 0，53/53 通过。
- `bash "$Q/run" python3 ../a.py` 与 `node tests/scripts/auth-check.mjs` 的默认、formal、browser 三种调用均退出 0。B 通过 `bash "$Q/verify" <脚本>` 依次执行 b1.py、edges.py、web.py、browser.py、b2.py、finish.py。web.py 首次因 QA 辅助代码同名遮蔽退出 1，调整临时脚本后复跑 0，未覆盖已有密钥。其他脚本均 0，edges.py 和 b2.py 记录了上述反例，脚本执行完成不代表合同通过。

## 验收覆盖

| 项目 | 结果及证据 |
| --- | --- |
| A1 · R1、R2、R8 | 无库通过。独立进程默认 Plan 51003，双关 51186 仅 health，User 51199 仅四项认证与 health，双开拒绝。两份 OpenAPI 一致，英文 Tag、operationId、两项 Bearer、503 声明及无探针均核对。15 例双开、错误开关、缺项或空值、短密钥、错误权限、非开发环境、非回环、错误连接与账号均退出 1。维护未知版本退出 1。启动路径无开库调用，A 未对 3310 发起连接。TestServer 假存储合法登录 503，health 200。AuthHost 验证 legacy/actions、401/403/204、校验与重放，真实 JS 51045 → 51044 通过。 |
| B1 · R3–R5 | 部分失败，见 001–003。按 [教程](../../backend-csharp/README.zh-CN.md) 从空卷执行。五账号 SHOW GRANTS 无全局业务权，Web 不能建表、更新用户、删除撤销，init 不能删用户，prune/schema 不能查用户，六项均 1142。独立 UUID 与再次确认错误、部分表、额外表、列漂移、校验和变更均阻断。check 待应用，apply 001 成功，同版复跑历史不变。四表 InnoDB、utf8mb4_0900_bin、六列 DATETIME(6)、唯一索引及 ix_expiry 已核对。空白、超 72 UTF-8 字节、口令不一致、用户名首尾空白被拒。已存在用户时初始化事务回滚，并发 init 退出 0/1，唯一管理员与唯一记录，bcrypt 成本 12，重复和全部删号后均不能初始化。启动前后表清单、用户数与更新时间相同。 |
| B2 · R6–R8 | 部分失败，见 001、002。独立 web HOME 经标准输入 `dotnet user-secrets set --project AIIS.Backend.Api.csproj` 设置五键，正式 `dotnet run --no-build --no-restore` 18108，同库同钥 DLL 52555。三角色、降权、停用、普通删除重建、大小写与重音、中文及 00:00:00.123456+08:00 读回通过。无关版本前进不影响认证。HS256、900/86400 秒、类型、401 Bearer、422 detail、refresh_token、旧 refresh 重用及空正文、空对象、无效与异用户、双撤销通过。八并发退出 2 次 200、6 次 401，库内一条，另一实例立即拒绝。重启保持有效与撤销，换钥 52619 拒绝，错实例 52662 返回 503。受控时钟到期见 SessionTests。 |
| B2 · 故障 | 临时时区错误、缺撤销表、第二笔撤销受约束阻断均返回脱敏 503，第二笔失败时 access 已 401、refresh 仍有效。501 条过期夹具两次 prune 为 501/0，有效撤销保留。锁表中客户端断开后下一次 me 正常。真实 stop 本轮 MySQL 后 health 200，me/login/refresh/logout 均 503，start 后有效及撤销状态恢复。未证明驱动即时中断服务器语句，未模拟物理掉电或 COMMIT 确认包丢失。 |
| B3、B4 | 通过。原版 JS 和独立副本各 246 项匹配，协调者 pnpm 11.11.0 冻结安装，原锁和安装锁一致。按规格设置两组 monitor.temperature 权限、mock/demo 关闭、同源 /api/v1，执行 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`，5192 → 18108。用私有管道执行 `AUTH_CHECK_ROUND=qa node tests/scripts/persistent-auth-check.mjs` 退出 0。Playwright 驱动 Chrome，两个全新非持久上下文，关闭同步和密码保存。JS 错密 401、登录 200、重载 me 200、无正文退出 200、原 access 401、重登 200、撤销后重载 me 401 清缓存回登录，未自动 refresh。monitor/observation-options 404，温度曲线不可用。Swagger /docs Try it out 登录 200、Authorize、me 身份一致 200、无正文退出 200、原 access 重放 401，已清空授权。浏览器与正式请求事件匹配。未保存令牌、响应正文、截图、HAR 或 trace。 |

对照 023 §2、PW 规范、Python auth.py 和 JS auth.js。login/me/logout 由原版页面操作，refresh 仅由 HTTP 验证。JS 无正文退出后原 refresh 仍可使用。未验证 Windows、部署、真实业务、个人启用或 5190 切换。正式源码尚不能按本单通过交付。`git diff --check` 和 `python3 .local/ARCH-BE-024/qa/audit.py` 退出 0，双语 README 各 12 个本地链接、CODE_INDEX 81 个、规格和开发记录本地文件目标存在。5 个日志文件 304 行 JSONL 可解析，检查 Web 标准输出与日志未发现本轮凭据、密钥、合成姓名、摘要或 JWT。

## Handoff 与资源

Human Owner 最终验收待定。交 Development 处理三项失败，保留本轮记录。新交接须重新独立验证，额外专库轮次和资源操作按实际授权核实。

本轮 Docker context 为本机 desktop-linux，无 Compose。镜像 mysql:8.4.6，digest `sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9`，容器内确认 8.4.6、UUID `ac76c548-fe02-11f1-a4c9-02cc845cf2f1`、+08:00，库 aiis_csharp_auth_check_qa。AuthHost、API、Vite、Chrome 已关闭，专属容器 aiis-be024-qa（33214634c256）已 stop，inspect 为 exited。3310、18108、5192 及第二实例端口均释放。临时故障夹具已撤回，卷中用户数 0。保留已停容器、aiis-be024-qa-data、aiis-be024-qa-net 和 `.local/ARCH-BE-024/qa/`（含私有合成凭据、隔离副本、工具、缓存、日志和构建产物）供返工审计，终验后由协调者按授权定向清退。未操作 DEV 资源、个人配置、常驻库或其他服务。

# 独立持久认证复验 · QA2

2026-12-22（上海时间），DEV2 再次交接后由新的 fresh-context Verification 独立执行。**qa_passed**，限 ARCH-BE-024 r1 A+B。F-QA1-001、002、003 均已关闭。无阻塞。沿用上文 QA1 原始失败记录与未变路径的证据，更新当前头部状态和交接。尚待 Human Owner 最终验收。

## 输入与正式树

- [批准规格](spec.md) SHA-256 为 `098591920ee3459427f36a04503580a65c623a2422eb6542827af62d0359db0c`，[DEV2 交接](tasks.md) 为 `4773dda5ceeaef225d07f2a49d85e23b127cdab0dda3b5261915d40111785c1b`，QA1 原文件为 `663cd034e1e3aef60fab860f9a261f64be222fd6ad70aae8644d7226507edb14`。核对仓根契约、STD、PW 和模块文档、完整任务、实际 diff、未跟踪文件、DEV2 自检与 QA1 原副本。HEAD 仍为 `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1`，变更在正式工作树，未提交。按 QA1 同一算法计算 23 项摘要为 `e87e74b1407bcf1e92d2f59dbedce302e182d4b5948aab6ca3ea24fdf6aa539d`。
- 正式树 73 项非文档与本轮隔离副本逐字节一致。与 QA1 副本相比，差异只在 AuthMaintenance、AuthService、Contracts、SessionTokens、PersistentTests、SessionTests 六个 C# 文件。双语 README 补充独立清点与列授权。[001.sql](../../backend-csharp/Maintenance/Auth/001.sql) 仍为 `a0cbff65352412d706ea917348ee49867fa07ad10dde23d9568869658a12858c`。核对 023 §2、PW 标准、Python auth.py、原版 JS auth.js、C# manifest、端点、存储和验证脚本。未修改实现、测试、配置、依赖或其他任务。

## 命令和环境

macOS arm64、.NET SDK 10.0.403、Node 22.19.0、Chrome 与已有 Playwright。Q 为仓根 `.local/ARCH-BE-024/qa2`，独立 HOME、DOTNET_CLI_HOME、TMPDIR 和包缓存，Web 使用仅含 QA1 本库合成配置的隔离副本。禁用在线 NuGet 审计。沙盒内 Docker socket 和 VSTest 监听受限，VSTest 首次退出 1，授权重跑后以下各项退出 0。脚本为本轮顺序验证所用，权限收窄后不可原样重放旧权限用例。

1. `bash "$Q/run" bash ../test` 内对 API、AuthHost、Tests 逐项 `dotnet restore "$p" --locked-mode --source "$Q/../official" -p:NuGetAudit=false` 与 `dotnet build "$p" --no-restore --disable-build-servers`，三次构建各零错误、零警告。单独重跑 `bash "$Q/run" dotnet test tests/AIIS.Backend.Tests --no-build --no-restore --filter 'TestCategory!=MySQL'` 通过 55/55，无跳过。
2. `bash "$Q/run" python3 ../a.py`，以及 `bash "$Q/run" node tests/scripts/auth-check.mjs` 的默认、formal、browser 三分支。A1 先于专库启动，未连接 3310 或占用 18108。
3. `docker context show`、`docker context inspect`、`docker --context desktop-linux inspect aiis-be024-qa`、同上下文 image、network、volume inspect 与 lsof。确认本机 Unix socket、原容器 33214634c256 已停、QA1 镜像摘要与专属挂载一致、网络无其他容器、端口空闲。仅 start 原容器，docker port 仅 127.0.0.1:3310。容器内 socket 核实 8.4.6、UUID `ac76c548-fe02-11f1-a4c9-02cc845cf2f1`、+08:00、aiis_csharp_auth_check_qa、四表及五账号权限。初始用户 0、初始化记录 1、历史 1、撤销 11。
4. 依次执行 `bash "$Q/verify" 脚本名`，脚本为 pre.py、inventory.py、identity.py、grants.py、b2.py、browser.py、end.py。正式 `dotnet run --no-build --no-restore` 使用 18108，第二进程由同副本 DLL 启动。执行 `git diff --check` 和 `python3 "$Q/audit.py"`，本地文件目标检查双语 README 各 12、CODE_INDEX 81、三份任务文档均通过。6 个日志文件 309 行 JSONL 可解析，检查日志与进程标准输出未命中本轮秘密、合成姓名、摘要或令牌样式。

## 验收结果和证据范围

| 项目 | QA2 观察 |
| --- | --- |
| A1 · R1、R2、R8 | 默认 Plan 55340，双关 55263，User 55276，两份 OpenAPI、四项认证的英文 Tag、operationId、两项 Bearer、503 及探针隔离通过。双开等 15 个配置反例和无效维护版本退出 1。假存储登录 503、health 200。原 AuthHost 的 legacy/actions、401/403/204、签名和重放通过，原版 JS 55374 → 55371 通过。 |
| F-QA1-001、002 · R5、R7 | 收窄前用旧夹具权限准备空、全零、格式错误 UUID 与负数、零 id。QA1 原 DLL 在 56432 对五者 login、me、refresh 均 200，空 UUID 重建后旧会话可用。切到 DEV2，五者 login 均 401，五组旧 access 与 refresh 以及正常用户旧版缺 user_id 的两枚凭据均 401。正常新会话包含相符的 uid 和 user_id。同名重建分别保留 UUID 或保留数字 id，两次旧 me 和 refresh 都是 401，新登录和 me 成功。 |
| B1 · R3、R5 | 停 Web，按教程撤回原 init 的整表 INSERT 和 fixture 的整表 INSERT、UPDATE，重授指定列，复查 SHOW GRANTS。两个账号对两标识列显式插入和更新共 8 项拒绝（1142/1143），常规列插入成功并回滚。用户为空时重复 init 仍退出 1（1062）。001 未增加列约束，保证来自专用授权、数据库默认生成和应用校验，使用旧授权的库须先收窄并重新登录。 |
| F-QA1-003 · R4 | 按正式程序逐次输出的 SQL 通过本库初始化者独立 socket 取得确认。当前结构 check、apply 001 均 0，空值、旧结果重放、维护账号自查、错误结果均 1。分别临时加入无副作用 BEFORE UPDATE 触发器、只读存储过程，root 各看到 1，schema 各看到 0，两次 check、两次 apply 均退出 1。逐项撤回后 check、apply 均 0。历史与初始化记录全字段摘要前后一致。依赖可信初始化者实际执行查询且无旁路 DDL。 |
| B2 · R6–R8 | 三角色、大小写和重音、中文、上海 00:00:00.123456+08:00、实时降权、停用、删除重建、无关版本推进通过。HS256、900/86400 秒、401 Bearer、422 数组、refresh_token 别名与重用、无正文、空对象、无效或异用户 refresh、双撤销均通过。第二端口 56740，八并发退出 2 次 200、6 次 401，同一 jti 仅一条，另一实例立即拒绝。换钥 56797 返回 401，错误实例 56820 返回 503，重启有效与撤销均保持。 |
| B2 · 故障 | 错时区、缺撤销表和第二笔写入受阻均 503，部分提交后 access 401、refresh 仍有效。锁表期间客户端断开后 me 恢复。真实停库时 health 200，login、me、refresh、logout 均为脱敏 503。重启后再核 UUID、有效与撤销状态。未证明即时取消服务端语句，未模拟掉电或 COMMIT 确认丢包。 |
| B3、B4 | JS 副本 246 项与正式树及摘要一致，原 pnpm 锁与已安装锁一致，无 .env。沿用上文 B3 六项环境变量及 pnpm 命令，5192 → 18108。私有管道执行 `AUTH_CHECK_ROUND=qa node tests/scripts/persistent-auth-check.mjs`，两个非持久 Chrome 上下文，browser OK。错密 401、登录 200、页面重载 me 200、无正文退出 200、旧 access 401、重登 200、撤销后重载 me 401 清缓存回登录，未观察到自动换发。Swagger /docs Try it out 登录 200、授权后 me 200 身份一致、无正文退出 200、同 access 重放 401，授权清空。正式服务事件与浏览器一致，无截图、HAR、trace 或响应正文归档。 |

QA1 实库空卷安装、结构及漂移、并发首管理员、bcrypt 和 501/0 清理证据继续适用于未变路径。原 QA 卷未清空或重建，未再执行首次 DDL、成功首管理员和旧撤销清理。新增首次安装前后两次清点由 `FirstInstallRequiresTwoIndependentInventories` 模拟零表和四表、隐藏触发器及重放，并核对 Schema 调用顺序。真实 MySQL 仅复验已安装分支。该限制保留供终验。

## QA2 交接与资源

交 Human Owner 决定 ARCH-BE-024 r1 A+B 最终验收。原版 JS 无正文退出仍允许原 refresh 换发，monitor/observation-options 404，温度业务不可用。未执行 C、个人启用、5190 切换、Windows、发布、部署或现场操作。当前无常驻认证入口。

仅撤回 QA2 合成用户和临时故障对象，用户恢复 0，保留 22 条撤销记录，初始化和版本历史不变。API、AuthHost、Vite、Chrome 均已结束，`docker stop aiis-be024-qa` 后 inspect 为 exited，3310、18108、5192 和额外 Web 端口已释放。保留原 QA 容器、aiis-be024-qa-data、aiis-be024-qa-net、`.local/ARCH-BE-024/qa/` 与 `.local/ARCH-BE-024/qa2/`（私有合成配置、验证副本、缓存、脚本和日志）供审计，终验后由协调者按授权定向清退。未操作 DEV、个人或其他任务资源。

# Human Owner 最终验收 · 2026-12-22（上海时间）

Verification 代录 Human Owner 原话中的本单决定。

> 验收 ARCH-BE-024 r1 阶段 A+B，C 阶段先不做。

ARCH-BE-024 r1 阶段 A+B 为 `owner_accepted`。阶段 C 暂停，未实施。后续共用现有 dev 数据库的只读核对与规格审阅另行处理，本单未授权启用个人库、切换服务或改动现有 dev 数据库。

终验前本文件 SHA-256 为 `2334821965ffb8f0f5449a961a80268f63f7a65cdd1a081c46e42138cec46cd4`。保留上文 QA1 失败、QA2 复验通过、证据适用范围和限制，历史交接状态以各轮当时为准。本次仅代录决定，未重测或操作数据库。

协调者已核对正式树 23 项及两侧 20 项程序文件一致。验收所需的命令、结果、差异摘要、限制和资源登记已保存在任务文档，QA 无需继续保留临时副本、合成数据或专属实例。未新增临时资源。原 A+B 专属资源由协调者按原批准范围核对归属、定向清退并复查。

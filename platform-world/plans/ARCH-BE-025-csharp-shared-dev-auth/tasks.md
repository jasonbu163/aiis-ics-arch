Task ID: ARCH-BE-025
Revision: r3
Status: implementation_in_progress
Owner Role: Development
Allowed Writers: Development
Handoff: C1.1 已按 Owner 指示继续，等待本人在本机 Terminal 确认和输入，未交 Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r3 C1.1 恢复记录

2026-12-23 上海时间。[批准稿](spec.md) SHA-256 e7eea4fc1f2bf01b6fc2820787f93afb7630c125ace2e4cf4cc04fe09747bad6。协调者转达 Human Owner「那就先不改 3307 的端口绑定，继续 ARCH-BE-025 r3 C1.1，先只读核对一下 Python 现在用的数据库账号权限，看看 C# 能不能直接共用。」正式工作树基线及实现同下，仍仅更新本文件。

- 仓根执行 platform-world/backend-python/.venv/bin/python -IBS .local/ARCH-BE-025/r3/c11/check.py --screen。协调者启动本机独立 Terminal，最后通知阶段为 waiting_confirmation，进程等待本人操作，尚无连接或权限结论。须本人确认可信网络、双栈通配风险和 Python 现用目标及来源后输入 YES，再在 /dev/tty 无回显提供库名、应用账号。禁止输入密码、root 或发送原值。取消或失败停止，禁止重放。
- 入口限单次，先核对本地 UNIX context、指定容器状态、标签、镜像与映射。预定使用既有管理通道、只读事务和回滚，核对目标、严格模式、会话偏移、TLS 能力、两表列、四个单列唯一键及触发器，再仅筛查候选同名主体和直接明显超权。按 [MySQL 8.4 TLS 状态](https://dev.mysql.com/doc/refman/8.4/en/performance-schema-tls-channel-status-table.html)和[权限字段](https://dev.mysql.com/doc/refman/8.4/en/grant-tables.html)审查 SQL。若无阻塞仍需进一步审查角色和完整授权，并由本人私下进行应用连接校验。本次未启动服务，未更改映射或数据库。
- DEV 离线自检。项目 Python -IBS 裸运行仅帮助退出 0，非终端拒绝退出 1，合成非法标识均拒绝。首次模拟测试因沙箱拒绝 /dev/tty、驱动等待读取而中断，已定向停止驱动。获准终端仅打开并关闭 /dev/tty 退出 0。改用 Python -IBS 内联合成伪终端，在临时副本以伪终端描述符替代 /dev/tty、模拟容器与数据库返回，检查无回显、取消和 DDL 停报分别退出 2、重复执行退出 1，状态文件权限 0600，驱动退出 0。未以模拟结果判定真实权限或 SQL 可执行性。
- 已回收模拟测试目录和进程。保留 .local/ARCH-BE-025/r3/c11/ 下 check.py（SHA-256 fba48bda8a8269c2df6ca36f8134fd3e915d62bba826d46122a660cfe56ba73b）、once、status.json 与交互终端供本人本轮继续，任务目录至 c11 均 0700。完成、取消或失败立即确认进程与连接关闭，持久化脱敏结果后、交接前定向清退上述本轮辅助文件。notifier/ 由协调者管理。

## r3 首次暂停及 r2 历史原文

以下原文 SHA-256 为 dc52150acf754452db81da810f9d7c54642f64140d7dc25f658c616345c89665。

Task ID: ARCH-BE-025
Revision: r3
Status: dev_blocked
Owner Role: Development
Allowed Writers: Development
Handoff: 按 Human Owner 要求停在本机检查，待 Owner / DBA 确认目标与网络，未进入 Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r3 C1.1 本机检查暂停

截至上海时间 2026-12-22 23:57:41 +08:00。[批准稿](spec.md) SHA-256 e7eea4fc1f2bf01b6fc2820787f93afb7630c125ace2e4cf4cc04fe09747bad6，仅 C1.1。协调者转达 Human Owner 原话「目标或网络不确定，先停在本机检查」。正式工作树 HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交，仅更新本文件。

1. shasum -a256 与 git rev-parse HEAD 退出 0。[连接检查](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)和[结构检查](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs) SHA-256 分别为 d244a2357934c290ad2f4b03c6136c26bf7596d4a1b3ec2412a5cd4c47b14f8f、20cdf24a3e91e60f0684ace8709a00b8d98656099f8717e97b05b2369fb78283。仅审阅源码。
2. docker context inspect <本机上下文> --format '{{.Endpoints.docker.Host}}' 管道 grep -q ^unix: 退出 0。docker --context <本机上下文> container inspect --format <运行状态、Compose 项目和服务比对、3306/tcp 映射> <指定容器> 沙箱因 socket 权限退出 1，获准同命令退出 0。运行中，项目及服务与 [database-only 定义](../../deployment/docker-compose.database-only.yml)一致。3307 分别绑定 IPv4、IPv6 通配，包含回环，存在非回环暴露风险。未探测外部可达性，未确认网络可信或实际 Python 目标。
3. 未连库，未读真实配置、账号、凭据或日志。未验证实例、库名、严格模式、时区、TLS、表结构、四个唯一键、触发器、实际身份、角色及完整权限。未判定账号是否超权或可复用。未建号改权、写库、启停服务、启动 C# 或调整端口。C1.2 与 C2 未批准。
4. 恢复前须由 Owner / DBA 私下确认现用 Python 目标与应用账号来源，确认当前网络可信且接受通配暴露风险，并由 Owner 明确继续。若需改绑定或调整权限，须另批。当前无 QA 交接。首次 python3 -IBS 内联检查误判 c11 目录应不存在，退出 1。核对仅含协调者 notifier 后，按本角色资源范围重新检查历史字节、链接与新增行空白及 git diff --check -- 本文件退出 0。未创建辅助入口，无临时资源。协调者通知目录未触碰。

## r2 历史原文

以下原文 SHA-256 为 6da9ae3671dab8cf5cf04b607768948c29ea63d3a2326b5b8a4b1b6f767dabc4。

Task ID: ARCH-BE-025
Revision: r2
Status: dev_blocked
Owner Role: Development
Allowed Writers: Development
Handoff: C1.1 未能确认合规专用账号，停交 Human Owner / DBA 核实，未进入 Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# C1.1 只读预检

2026-12-22 22:36:10–22:37:56 +08:00。[批准稿](spec.md) SHA-256 61c0a77b80916de9f2535facbcbc0bb1781debd0db7effdd615caf6d990acf1f，仅 C1.1。正式工作树 HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交，仅本文件。shasum -a256 核对批准稿、历史及正式源码，退出 0。[SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 与 [SharedSchema](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs) SHA-256 依次为 137aa3a258dc368c750664e2927e893dba79e5a6f1c503b8a408ecf6fff0d475、20cdf24a3e91e60f0684ace8709a00b8d98656099f8717e97b05b2369fb78283。

## DEV 自检与停止依据

1. docker context inspect <本机上下文> --format '{{.Endpoints.docker.Host}}' 管道匹配 UNIX 前缀，退出 0。docker --context <本机上下文> container inspect --format <运行状态及数据库端口映射 JSON> <指定容器> 管道经 grep -Fxq 比对运行且唯一回环映射，沙箱与提权管道均退出 1，未据此单独判定原因。
2. 提权后同一定向 container inspect 退出 0。首次字段判断运行 true，两项 HostPort 均符合，HostIp 均非独占回环。初判暂停后核对 [Compose](../../deployment/docker-compose.database-only.yml)，原定义未限制独占回环。按协调者确认修正判据，同一命令限定运行状态、Compose 项目和服务标签、3306/tcp 映射，退出 0。三项匹配，3307 各有一项 IPv4、IPv6 通配，包含 IPv4 回环。未验证外部可达性，存在非回环暴露风险，未改绑定。
3. docker --context <本机上下文> exec -i <目标容器> sh -c '<仅容器内用已注入管理凭据原地认证并 exec mysql>'。先用 --no-defaults --no-login-paths --protocol=SOCKET --skip-reconnect -uroot -BN <库>，再用 --protocol=socket -uroot --batch --skip-column-names --skip-reconnect，均退出 1，未返回查询结果。本机 mysql-client errmsg.h 与项目 PyMySQL constants/CR.py 确认客户端 2047 为未知协议，未报认证拒绝，未更换凭据。修正为 --no-defaults --host=localhost -uroot --batch --skip-column-names --skip-reconnect，退出 0。标准输入 USE 指定库，START TRANSACTION READ ONLY，以下仅 SELECT，最后 ROLLBACK。连接已关闭。
4. DATABASE()、VERSION()、@@port 与既定目标一致，MySQL 8.4.6。单连接内 @@server_uuid 经 IS_UUID、长度 36 和非零检查，无历史 UUID 明文可比。会话严格模式符合，全局与会话均 SYSTEM，观测偏移 28800 秒。TLSv1.2 在配置中，performance_schema.tls_channel_status 主通道启用，未强制安全传输。未验证 .NET 加密连接、历史时间或清理策略。
5. information_schema 限当前库 users、token_blacklist。TABLES 两表引擎和排序规则匹配，COLUMNS 按 SharedSchema 对列类型、可空性、文本排序规则、自增、生成及撤销时间默认约束汇总匹配 14/14。STATISTICS 共 6 行，4 行符合预期唯一索引行判据（唯一、首列、无前缀、可见、主键 id 或指定用户名索引或非主键 token）。未独立证明另两行非唯一、所有索引均单列或四目标逐一唯一，结构仅部分确认。TRIGGERS 两表计数 0。
6. @@mandatory_roles 为空。mysql.tables_priv 限目标库两表、FIND_IN_SET 判断 Select，按 User、Host 分组要求两张不同表同时满足，外层 COUNT 为 0。无直接满足者可核准，立即停止。未展开分拆角色或混合授权，不能断言无间接读权。未确认任何主体的专用来源、授权主机、可启用或继承角色、其他表、列、库级、全局、动态、管理和转授权边界。禁用广权或管理主体代替。请 Owner / DBA 补核既有专用主体及完整有效权限，确认仅两表 SELECT 和无附加权限的 USAGE。复跑、建号、改权另批。
7. 未查认证材料或业务行，未写库、启停服务或修改配置，未启动 C#。C1.2、C2 未执行。python3 -B 内联检查历史字节 SHA-256、链接和新增行空白，git diff --check -- tasks.md 均退出 0。本目录未跟踪，另以文件内容核对。无临时资源。

## r1 A+B 历史原文

Task ID: ARCH-BE-025
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-025 r1 A+B DEV1 已整合，交 fresh-context Verification 独立复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 开发记录

[批准稿](spec.md) SHA256 ef35a49a1b959d78a6fa11eaf3494d34b4e6387d00101551cee4bdab8da860ce。基线 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1 加正式树未提交的 024 等变更。先配置、共享适配及身份，再无库和隔离自检、文档、差异及交接。C1/C2 未批。
预登记 .local/ARCH-BE-025/dev/、desktop-linux mysql:8.4.6 容器 be025-dev-mysql、网络 be025-dev-net、卷 be025-dev-data、库 be025_dev、be025_dev_ro 和 be025_dev_web。仅回环 3325、18108、18109、5192。

## DEV1 正式交付

未提交，基线见上。相对开工前 baseline.json，除本文件外仅 [C#](../../backend-csharp/README.zh-CN.md) 下 14 项。开发副本 src 与正式交付逐文件相同。下列清单的整体验证指纹为 .local/ARCH-BE-025/dev/diff.json 的 SHA-256 `7b509b2de2eac4bc3fdac2d9b02516a033e20218383c8ea835500883b0caf2ba`。可从仓根用 Python 对下列 14 项仓根相对路径排序，将路径至文件 SHA-256 小写 hex 的字典用 json.dumps(..., indent=2) 编码为 UTF-8（无尾换行），再算 SHA-256。

- Configuration/{StartupConfiguration,UserStartup,SharedDevStartup}.cs。Store 与显式开关决策，专属 secrets 来源检查和注册。
- Infrastructure/Persistence/{SharedDatabase,SharedSchema}.cs。限制连接字段、隔离目标和 TLS，每次借出时检查实例、授权账号名、会话模式、时区、两表列与唯一键。
- Infrastructure/Auth/SessionTokens.cs、app/User/{AuthService,Contracts,ModuleManifest,SharedAccounts}.cs。独立签发域和撤销前缀，绑定数据库、实例、身份及摘要。沿用原入口及端点，按 id 重查，分别提交 access 和可选 refresh。
- tests/AIIS.Backend.Tests/Auth/SharedDevTests.cs、README.md、README.zh-CN.md、CODE_INDEX.md。无库负例、双语配置与风险、源码索引。未改任务索引、024 白名单、维护、Plan、JS、Python、历史任务、依赖与个人配置。

## 命令与复跑依据

macOS arm64，SDK 10.0.403。D=.local/ARCH-BE-025/dev，以下临时驱动仅为本轮执行记录。由独立验证者在专属 QA 目录重建，不读取 DEV 的密钥或复用其库。正式可复用入口为 [测试](../../backend-csharp/tests/AIIS.Backend.Tests/Auth/SharedDevTests.cs)、[原 HTTP 回归](../../backend-csharp/tests/scripts/auth-check.mjs)和[原浏览器检查](../../backend-csharp/tests/scripts/persistent-auth-check.mjs)。

1. A。仓根执行 bash "$D/build.sh"、python3 -B "$D/a.py" 均 0。复制正式 C# 至隔离 src，排除 bin、obj、logs、.env 系列与个人设置，隔离 HOME、DOTNET_CLI_HOME、TMPDIR、NUGET_PACKAGES。对 tests/AIIS.Backend.Tests 与 tests/AIIS.Backend.AuthHost 依次执行下列还原和编译（含 API 工程），源为协调者按三锁准备的 92 包。零警告、零错误。无库 58/58。两种权限规则均实测 401/403/204，原 Plan health、文档别名及无认证探针回归通过。未运行其他任务的 MySQL 用例。

```sh
dotnet restore "$project" --locked-mode --source "$offline" -p:NuGetAudit=false
dotnet build "$project" --no-restore
dotnet test tests/AIIS.Backend.Tests --no-build --filter "TestCategory!=MySQL"
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
```

2. [配置约定](../../backend-csharp/README.zh-CN.md)的隔离 secrets 位于独立 HOME 下 .microsoft/usersecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json。Development 环境在副本根执行 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`。无数据库仍启动，两份 OpenAPI 均为 User - Authentication 四项和 health，Plan 返回 404。逐项去掉连接、库、账号、UUID、任一密钥、隔离选择，以及 Store 覆盖、User 关闭、Plan 开启、账号或写开关环境覆盖、非开发、通配 URLS 共 14 个进程均退出 1。首轮 VSTest 沙箱绑定失败 1，改为获准回环执行。初次负例使用低优先级 ASPNETCORE_URLS 超时退出 1，改测实际生效的 URLS。
3. B。python3 -B "$D/mysql.py" 退出 0。desktop-linux 本地 mysql:8.4.6 镜像 869218921e61，网络与卷按预登记，回环映射 3325:3306，独立管理员随机秘密，容器 TZ=Asia/Shanghai，系统会话初值 SYSTEM。独立复跑时先检查端口及资源名无占用，按批准稿替换整套轮次名称，使用 docker network create、docker volume create、docker run --pull=never -d --name "$container" --network "$network" -v "$volume:/var/lib/mysql" -p "127.0.0.1:$port:3306" -e MYSQL_ROOT_PASSWORD -e TZ=Asia/Shanghai mysql:8.4.6。仅由本轮管理员在新建的 utf8mb4_0900_ai_ci 库内执行以下夹具，分别授予只读和追加账号两表 SELECT，追加账号额外仅 token_blacklist INSERT，SHOW GRANTS 复核。实际默认返回 now()、DEFAULT_GENERATED。

```sql
CREATE TABLE users(id INT AUTO_INCREMENT PRIMARY KEY,username VARCHAR(50) NOT NULL,
 password VARCHAR(255) NOT NULL,name VARCHAR(100) NOT NULL,role VARCHAR(20) NOT NULL,
 phone VARCHAR(20),email VARCHAR(100),is_active TINYINT(1) NOT NULL,
 created_at DATETIME NOT NULL,updated_at DATETIME NOT NULL,UNIQUE KEY ix_users_username(username)) ENGINE=InnoDB;
CREATE TABLE token_blacklist(id INT AUTO_INCREMENT PRIMARY KEY,token VARCHAR(500) NOT NULL UNIQUE,
 expires_at DATETIME NOT NULL,created_at DATETIME NOT NULL DEFAULT (now())) ENGINE=InnoDB;
```

4. 仓根依次 bash "$D/run.sh" 后接 b、matrix、browser、fault、inject、end 各 0。用项目 backend-python/.venv/bin/python -B 通过 runpy.run_path 单独加载 core/security.py 的 hash_password，不加载 Python 应用或配置。生成随机密码、24 个三字节中文字符密码及异常摘要夹具，用户包括合成 operator、带重音和中文用户名，联系方式 NULL，创建秒固定为上海 2026-01-01 00:01:02。预置普通 UUID 和合成旧键。各矩阵前后对 SHOW CREATE TABLE（排除变化的自增计数）、SHOW GRANTS、按 id 排序用户及原两条撤销做内存摘要对照。故障夹具恢复后相同。多轮累计新增 24 个不同 pw-cs- 规范键，原记录保留。只读登录、me、刷新正常，有效退出 503 零写入。
5. 在 /api/v1/auth 下，POST login 传 username/password。大小写及重音等价返回库内原名和 sub，尾空格不等，72 字节成功、73 字节和错误凭据及异常摘要 401，缺字段 422 detail 数组。GET me 用 Bearer，POST refresh 用 refresh_token。UTC 与 Asia/Shanghai 两实例共用本轮密钥，URLS 分别指向 18108、18109。资料一致，空联系方式和 +08:00 正确，寿命 900/86400。类型互换、篡改、过期、错误 issuer/audience、普通 UUID、错误绑定、id 及原名错配均拒绝。跨端采用合成异域声明，未启动 Python 服务。改角色即时降权，停用、未知角色、改名、同秒换摘要、删除及同名新 id 时旧票 401，完整恢复原行可复现旧票恢复，单独轮换任一密钥后均拒绝旧票。
6. POST logout 无正文和 {} 仅撤销 access，有效同身份 refresh_token 再撤销一条，成功 data=null。无效及其他人 refresh 返回 401 且首条保留。受保护 401 均有 Bearer。四并发跨实例最终 200/200/401/401，仅一行。重启后仍拒绝已撤销票，expires_at 与 exp 上海秒值相同，created_at 在实际操作秒附近。
7. 浏览器按批准稿设置所有 VITE 变量，仅 Vite 子进程，隔离 JS 无 .env，按原锁由协调者准备。运行 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`。仅使用本轮 _web、AllowLogoutInsert=true、合成 operator，设置 AUTH_CHECK_ROUND 为 dev（独立轮为 qa），AUTH_PLAYWRIGHT 为本机 Playwright 模块绝对路径，AUTH_CHROME 为本机 Chrome 可执行文件。私有生成器通过标准输入传入口令给 `node tests/scripts/persistent-auth-check.mjs`。真实非持久 Chrome 两个上下文，JS 错密 401、登录 200、重载 me 200、无正文退出 200、旧 access 重放 401、重登后外部退出再重载 me 401 回登录。Swagger 登录 200、Authorize 后 me 200、无正文退出 200、同票 me 401、清授权。新增三条。未迁移的 GET /api/v1/monitor/observation-options 返回 404，业务页不可据此验收。首次合成口令超 JS 20 字符上限失败 1，临时驱动缩进错误 1，修正并使用 20 字符夹具后通过，结束恢复用户。
8. 错库名和账号与连接不符启动退出 1，错实例、只读账号强开写入、撤回 SELECT、改变 name 长度、用户名唯一前缀、去掉 token 唯一、改变用户名排序规则均实测脱敏 503。管理员临时 BEFORE INSERT 触发器仅对指定第二条置 NULL，实测退出 503、access 401、refresh 仍可用，随后移除。首次恢复显式 COLLATE 造成 SHOW CREATE 不同退出 1，改为初始隐式排序规则后复验通过。另在 injected 单独副本将 SET SESSION 改为 +00:00、在真实 CommitAsync 返回后模拟抛 IOException，分别观察登录 503、退出 503 且重放 401。该项为故障注入，未模拟真实网络中断时序。正式副本在 docker stop 后断库登录 503。仅在已释放的 3325 回环端口用合成 MySQL 无 TLS 握手验证 503，客户端未发凭据。成功路径的非空 Ssl_cipher 由每次连接校验。TLS Required 不认证主机身份。
9. git diff --check -- platform-world/backend-csharp、python3 -B "$D/audit.py" 均 0。核对交付与 src、相对链接，解析正式副本 509 条及故障副本 14 条 JSONL，未命中合成秘密、用户名、摘要、JWT、堆栈、查询及插入语句标记。未留截图、响应、trace 或 HAR。

## 交接与限制

请 fresh-context Verification 在 3326 独立复现，不复用本轮服务、账号、数据、密钥和结论。仅隔离开发验证。真实 dev 未读写，3307 未接入，C1/C2 仍需独立批准。DBA 另核实授权主机、触发器、历史时间和清理策略。完整复刻及提前删除撤销的风险见双语说明。原 JS 无自动续期。未发布、推送或部署。

已关闭浏览器、Vite、两个 API、测试进程和临时握手监听，删除每次运行的隔离 secrets.json。专属容器 be025-dev-mysql 已 stop 并核对 exited，3325、18108、18109、5192 可重新绑定。保留该容器、be025-dev-net、be025-dev-data 与 .local/ARCH-BE-025/dev/（含 JS 副本、隔离 HOME、私有合成夹具、构建、日志、驱动、差异指纹及故障副本），用于复核。终验完成且确认整合和证据后由协调者按授权定向清退。公共离线源、基线和通知资源归协调者。

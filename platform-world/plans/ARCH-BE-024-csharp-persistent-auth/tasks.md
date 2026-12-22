Task ID: ARCH-BE-024
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-024 r1 A+B DEV2 已整合，交 fresh-context Verification 复验 F-QA1-001 至 003 及回归
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 开发记录

依据 [批准稿](spec.md) A+B。顺序为 R1–2 开关与配置、R3–5 目标保护和维护、R6–8 持久认证、A1 无库回归、B1–4 专库与浏览器。预登记 aiis-be024-dev、-data、-net，3310，aiis_csharp_auth_check_dev，be024_dev 五个用途，临时目录 .local/ARCH-BE-024/dev。C 未批准。

## 正式树与边界

批准记录在 [spec.md](spec.md) §7，含记录的文件 SHA-256 为 098591920ee3459427f36a04503580a65c623a2422eb6542827af62d0359db0c。基于 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1 加当前未提交工作树。写本文件及 platform-world/backend-csharp/ 内 23 项。未修改原 023 脚本、依赖和锁、JS、Python、Plan、个人配置、既有任务。原有 PLAN 双语与 plans/README 双语变更归并行工作。

- R1–2 控制器与服务隔离。Program.cs、appsettings.json、Configuration/{StartupConfiguration,UserStartup}.cs。静态 User 端点显式传给 FastEndpoints，避免实例化未启用 Plan 的构造依赖。正式 Web 仅选用 _web。
- R3–5 目标与维护。Infrastructure/Persistence/AuthDatabase.cs、AIIS.Backend.Api.csproj、Maintenance/Auth/{AuthMaintenance.cs,001.sql}。Web 以 scoped EF Context 持有连接，模块参数化映射。维护在创建宿主前独立运行。每次连接先查实际库、实例、账户、时区。表定义归一化去掉变化的自增计数，库内分别记录 SQL 和结构摘要。
- R6–8 正式认证。app/User/{AuthService,Contracts,Endpoints,ModuleManifest,PersistentAccounts}.cs、Common/Errors/AuthenticationBoundary.cs、Common/Time/BusinessTime.cs、Infrastructure/Auth/SessionTokens.cs。服务按序发起两次独立撤销事务，Bearer 仅在保护路由校验。实时身份使用 uid，旧角色不用于授权。
- 自检和教程。tests/AIIS.Backend.AuthHost/MemoryStores.cs、tests/AIIS.Backend.Tests/Auth/{PersistentTests,SessionTests}.cs、tests/scripts/persistent-auth-check.mjs、README.md、README.zh-CN.md、CODE_INDEX.md。023 §2、Python auth.py、JS auth.js、PW 规范核对保留四项操作、英文 Tag、operationId、JWTBearerAuth、refresh_token、camelCase 与错误结构。健康、文档和匿名入口不作为认证可用证据。

## DEV 自检

macOS，.NET SDK 10.0.403。D 为仓根 .local/ARCH-BE-024/dev。D/src 为隔离源码副本，使用独立 HOME、CLI_HOME、TMPDIR、NUGET_PACKAGES。最终以 Python read_bytes 比对 20 项实现与测试文件逐字节一致。正式源码已整合，无提交。三项目依次为 API、AuthHost、Tests。每个执行下列还原及编译，退出 0。D/run 设置环境并进入隔离副本。临时脚本只描述本轮开发数据，QA 不得直接复用。

```sh
dotnet restore "$project" --locked-mode --source "$D/../official" -p:NuGetAudit=false
dotnet build "$project" --no-restore
env -i PATH="$PATH" d="$D" bash "$D/run" bash ../recheck
env -i PATH="$PATH" d="$D" bash "$D/run" python3 ../extra.py
```

- A1。最终 recheck 退出 0。API、AuthHost build 0 警告 0 错误。dotnet test tests/AIIS.Backend.Tests --no-restore --filter 'TestCategory!=MySQL' 53/53。假存储 TestServer 合法登录 503、health 200。python3 ../a.py 验证 12 例，User 单开双文档含四项操作及 health、两项保护，双关仅 health，双开、非法布尔、缺签名或实例、非法权限、非 Development、通配监听和替代协议退出 1。A 初轮无库且未使用 18108、3310。node tests/scripts/auth-check.mjs、同脚本 browser 和 formal 均 0。覆盖 legacy/actions 401/403/204、角色、签名、令牌重放、原版浏览器、默认匿名 Plan 与无认证探针。最终 formal 回环 50217、原浏览器 Vite 50152 对 AuthHost 50135。
- B1。docker context show / inspect 为 desktop-linux 本机 Unix socket，docker ps -a、volume ls、network ls 与 lsof 核实无同名和监听。Docker mysql:8.4.6，digest sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9。按 README 的 volume create、network create、run，容器 49aa273e4cec，全新空库，docker port 仅 127.0.0.1:3310，容器内查询 8.4.6、45418b1e-fe01-11f1-83b9-c2aeafe930ba、+08:00。初始化者经 docker exec -i mysql 建库和授权，SHOW GRANTS 五账号均无全局权，仅 README 表中各项。先在不存在的 auth_history 上授 SELECT,INSERT 得 1146，改授同表 CREATE,SELECT,INSERT 后成功。库级 CREATE 授权的下划线需反斜线转义并用反引号括起。
- python3 ../setup.py 与 ../grant.py 分步执行。通过 dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll 调用 auth-schema check、apply 001 两次，退出 0，pending → current → current。错实例、未知表、空白和超过 72 字节口令均 1。初次 FOR UPDATE 需额外权限报 1142，改为 FOR SHARE 后不扩权。两进程 auth-admin init 并发 0/1，重复 1（1062）。首次账号仅一条、bcrypt 成本 12。python3 ../web.py 验证 Web 建表、改用户均拒绝，中文、区分大小写与重音、上海跨日 00:00:00.123456+08:00 读回。extra.py 退出 0，临时新增列、校验和变动各使 check 退出 1，恢复后 0。锁表期间主动断开客户端，请求取消后下一次 me 正常。删除本轮全部合成用户后 init 仍 1，用户计数 0，原 me 401。保留卷不含可登录用户。
- B2。隔离 D/web-home 下经 stdin dotnet user-secrets set --project AIIS.Backend.Api.csproj 仅保存五键，dotnet run --no-build --no-restore 18108 和独立 DLL 50261。python3 -u ../b2.py 退出 0。缺凭据及错类型 401，结构 422，三角色、降权、禁用、删除重建、refresh 重用、异用户拒绝后 access 仍撤销、双撤销、同一 access 五并发退出和另一实例立即重放拒绝。错 UUID 返回 503，换钥 401，重启后有效与撤销均保持。无关版本表不影响。全局时区临时 +00:00、撤销表临时改名均 503，恢复后通过。仅对第二个 jti 加临时 CHECK，logout 503、access 401、refresh 可用。501 条到期夹具 prune 两次报告 501 和 0，有效撤销仍 401。docker stop aiis-be024-dev 后 health 200、me/login 503，docker start 后原 access 恢复 200。时限另由 SessionTests 受控时钟验证。没有改系统时钟。
- B3–4。python3 ../browser.py 使用协调者原版 js-live-dev 和锁，README 所列六项 Vite 变量，pnpm dev 初次依赖预检查退出，改用 pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort。初次长口令被前端拦截，改为独立 20 字符合成口令并用 htpasswd -niBC 12 经管道产生摘要。AUTH_CHECK_ROUND=dev node tests/scripts/persistent-auth-check.mjs 退出 0，Playwright 驱动 Chrome，两独立非持久上下文。5192 代理至 18108，错密 401、登录 200、刷新 me 200、无正文退出 200、旧 access 401、重登 200、服务端撤销后重载 me 401 清空身份回登录，无自动 refresh。核对正式进程方法路径与状态。monitor/observation-options 404，温度业务不可用。Swagger /docs Try it out 登录 200、Authorize 后 me 200 身份一致、无正文退出 200、同 access 重放 401、清空授权。初次清空定位失败，按实际弹窗类名修复后复跑成功。无截图、HAR、trace 或响应正文存档。
- git diff --check 0。Python 检查 CODE_INDEX 与双语 README 本地链接 81+15+15 均存在。463 行 JSONL 可解析，日志与 Web 标准输出检查未发现本轮保存的凭据、合成管理员姓名、签名密钥、连接口令字段、摘要或 JWT 前缀。

## Developer handoff

交独立 Verification 复核上述正式树 ARCH-BE-024 r1 A+B。仅使用 aiis-be024-qa 独立资源和全新秘密。不得复用 DEV 卷、账号或实例标识。开发自检不代替 QA 或 Owner 终验。仅覆盖本机 Docker 和 Chrome，未执行 C、个人启用、部署、现场或 Windows 操作。当前无常驻认证服务。旧 refresh 在原版 JS 无正文退出后仍可用。最小权限下 information_schema 对其他所有者的例程等可见性有限，需初始化者按教程独立确认，实测未知表与已知表漂移。取消验证覆盖客户端断开和随后恢复，未断言驱动立即终止服务器端语句。故障以缺表、约束、错目标、时区与真实停库覆盖，未模拟物理掉电。

已释放 Web、AuthHost、Vite、Chrome、3310、18108、5192。docker stop aiis-be024-dev 0，inspect exited。保留已停容器 aiis-be024-dev、卷 aiis-be024-dev-data、网络 aiis-be024-dev-net 和 .local/ARCH-BE-024/dev（含私有合成凭据、隔离 HOME、源码、日志、工具和构建产物），供审计至终验后由协调者定向清退。协调者准备的同任务 official、js-live-dev 等也留待终验后清退。未操作其他任务资源。

## DEV2 · QA1 返工和新交接

[QA1](checklist.md) 三项发现均按同一 r1 处理。QA1 文件 SHA-256 663cd034e1e3aef60fab860f9a261f64be222fd6ad70aae8644d7226507edb14，DEV1 交接时 tasks.md 为 8859325165a00ff834dd2fcd1cf47489ca677dbdad38742632c6363a017232fe，保留上文历史。正式树仍基于 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交。本轮仅变更下列 8 项及本记录，未改 001.sql（a0cbff65352412d706ea917348ee49867fa07ad10dde23d9568869658a12858c）、规格、QA 记录、索引、依赖或其他模块。

- F-QA1-001、002。app/User/{Contracts,AuthService}.cs 和 Infrastructure/Auth/SessionTokens.cs 对身份、签发与解析统一要求正整数及非空有效非零 UUID。仅 AuthHost 内存模式省略 UUID。持久令牌同时绑定 uid、user_id。缺少数字绑定的升级前令牌一律重新登录。README.md、README.zh-CN.md 增加既有授权收窄与新装列授权流程。
- F-QA1-003。Maintenance/Auth/AuthMaintenance.cs 在 GET_LOCK 后要求独立初始化者用容器 socket 执行逐次生成的 SQL。摘要绑定随机挑战、实际库、UUID、root@localhost、锁连接及表、视图、触发器、例程和事件计数。首次应用建表前、记历史前分别核验。依赖可信初始化者按原查询如实执行，摘要不防止恶意人员伪造结果。未给维护进程传入高权秘密。命令等待期间须保持窗口和连接，禁止旁路 DDL。
- tests/AIIS.Backend.Tests/Auth/{PersistentTests,SessionTests}.cs 补充双身份变更、非法签发与换发、首次建表前后计数模拟、隐藏触发器与重放。没有在已有卷重跑首次建库或清空历史。

### DEV2 自检

继续使用 DEV1 的 D 和隔离环境。docker context show、inspect 确认本机 desktop-linux，端口空闲，容器 49aa273e4cec、镜像、网络、卷、回环映射匹配后 docker start 原容器，容器内核对同一 UUID、8.4.6、原用户数 0、历史 1。未新建实例。以下临时脚本以 `env -i PATH="$PATH" d="$D" bash "$D/run" python3 -u ../脚本名` 执行，均退出 0。脚本针对当时的特定数据和权限顺序，不可原样重跑或用于 QA。

1. repair.py 在收窄前通过本轮 _fixture 写入合成空 UUID、非法 UUID、全零 UUID、负 id 和零 id。DEV1 DLL 五者 login、me、refresh 均成功。保留令牌仅在进程内，切换正式修复源码，dotnet build --no-restore 0 警告 0 错误。五者登录、旧 access、旧 refresh 均 401。正常 operator 登录成功，使用相同合法 UUID 重建后数字 id 改变，新登录正常、旧 access 和 refresh 均 401。
2. inventory.py 经同一 DLL 执行 auth-schema check、apply 001 均 0。错误、重放、空、其他库和 _schema 自查的结果均 1。由原初始化者临时创建无副作用 BEFORE UPDATE 触发器，_schema 可见 0、root 可见 1，check 和 apply 均 1。移除本次触发器后两者均 0。历史逐字段比对无变化。
3. narrow.py 由原初始化者先 REVOKE _init INSERT、_fixture INSERT 和 UPDATE，再按双语教程仅授权业务列。SHOW GRANTS 复核后，两账号分别对 id、identity_id 的显式 INSERT 和 UPDATE 全部拒绝，普通列 INSERT 在事务中成功后回滚。重复 auth-admin init 退出 1（1062）。正常登录/换发、停用、删除重建拒绝旧会话通过。用新生成的操作员口令执行原 browser.py 浏览器部分，JS 5192 → 18108 和 Swagger 两上下文 browser OK，退出与重放符合预期，温度选项仍 404。移除仅本轮新增合成用户后用户数恢复 0，历史 1。保留新增退出产生的撤销事实，不触碰原记录。
4. docker stop 原容器 0，inspect exited。dotnet test tests/AIIS.Backend.Tests --no-restore --filter 'TestCategory!=MySQL' 55/55，dotnet build tests/AIIS.Backend.AuthHost --no-restore、python3 ../a.py、node tests/scripts/auth-check.mjs 默认、formal、browser 三分支均 0。git diff --check、正式六项代码和测试及 001 与隔离副本逐字节比对、双语链接、605 行 JSONL 解析及日志敏感项检查均通过。

### DEV2 developer_handoff

ARCH-BE-024 r1 A+B 当前正式工作树已整合，交新的独立 Verification 复验。仅复用获准的原 QA 实例，按其自身状态独立验证。先在旧夹具权限下准备反例，再按新教程收窄。不要删除、重建或清空 001。初次应用新增的两次独立确认仅通过模拟分支覆盖，本轮真实库验证为已安装路径。未重跑 DEV1 断库及部分提交等未改路径，原限制仍适用。未操作 QA、C 或日常服务，无常驻实例可供登录。

资源收尾同 DEV1，原开发容器再次停止，Web、AuthHost、Vite 和 Chrome 已结束，3310、18108、5192 无监听。未新增 Docker 资源。保留原容器、卷、网络和 .local/ARCH-BE-024/dev（含返工脚本与隔离凭据），供审计至终验后协调者定向清退。

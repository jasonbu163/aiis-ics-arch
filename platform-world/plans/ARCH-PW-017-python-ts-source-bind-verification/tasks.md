Task ID: ARCH-PW-017
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r1 第三窗登录前可读性、三项 HTTP 200、五项比对及收尾完成 → fresh-context Verification 仅审脱敏证据
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 宿主机 Python + TS 源码连接已恢复的 bind 开发库
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-011

<a id="r1-first"></a>

# r1 · 第一次源码只读验证 · developer_handoff

**来源未确认，未进入应用验证。** [r1](spec.md) SHA-256 ae211cd205c9ec859718d19660d030103601bb0e8bf106309ca2f7d7855d17a0，Human Owner 原话「批准 ARCH-PW-017 r1，按你的建议用 Python + TS 源码验证新库，控制好测试范围。原库保持停机，C# 暂缓，需要我登录的时候通知我。两个组的命名等验证完成后再处理。」正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交。仅新增本文件及本次独立脱敏记录。未改程序或配置。

1. Mac 上海时间 2026-12-27 20:01:05 独占登记。docker --context desktop-linux inspect 及 storage.mjs registration 核 011 保留的新目标 ID 摘要、上次停机时刻、8.4.6 镜像、库名及新 UUID 登记、唯一 bind 与回环 3307、网络归属。只核旧容器已停，不启旧、不连接。lsof 确认 3307、8000、5191 空闲。预核退出 0。
2. 已核 Python 日常入口、Settings、引擎、启动生命周期、登录和计划查询、TS Vite、登录、TaskPage、分页及排序源码。Node 22.19.0、pnpm 11.11.0、现有 .venv。Python -IB 离线构造独立子进程环境，随机账号口令和 JWT 只在内存。主库设 MySQL 回环 3307，核同步及异步 URL、无效 root 占位、8000 回环、模拟测试初始化关闭、ObservationSettings 关闭且旧模块绑定清空。Node loadEnv 及 checkPageAccess 核 5191、真实 /api/v1 和 8000 代理、关闭 mock、演示和自动开页，保留正常权限。离线检查、Python ast.parse、node --check 均退出 0。
3. 20:03:18 再核有效临时设置及端口。platform-world/deployment 下 node database-only.mjs up 一次，退出 0。20:03:28 容器内 mysql --host=localhost --skip-reconnect 只读核 DATABASE()、@@server_uuid、8.4.6、模式 1、上海偏移 28800、无强制角色，退出 0。随后一次 socket.create_connection 到 127.0.0.1:3307，recv(256) 首段第 5 字节未通过协议版本 10 的断言。此为本次临时命令第 118 行 `assert h[4]==10`，未解析错误码，不能认定具体服务端原因。未保存或展示报文。未执行后续来源查询、建号、授权、应用身份或计划核对。没有兜底为通配 Host。未启动 Python、TS 或浏览器，没有要求 Owner 登录。
4. 异常路径正常 node database-only.mjs stop，退出 0。20:03:31 docker inspect 目标 exited/0、无 OOM、重启计数零、无活动端口，lsof 确认 3307 监听释放。外层命令捕获异常并收尾，退出 0 仅代表正常结束，events 第三行记录内部失败。未重试、试写、连接外置库、操作 C#、切端或变更组名。仍需另批验证。下次若获批，建议同一来源判定区分标准握手和服务端 ERR，仅读取错误号及必要地址在内存比对，按目标实际可用的独立来源证据核实，拒绝不明来源。

交 fresh-context Verification 仅复核上述脱敏回执和下列 SHA-256，不重跑，不访问现场或真实配置。无安装或业务测试。

```text
71de3f4843e03ae1baa3bbe853fe8413e7516971c409d257dfed53cee3504ed7  .local/ARCH-PW-017/r1/field/start
61e70100c89da129b4b8459f5cc7f8153ea6e7a17045cb3f4fcd8077f455f0cc  .local/ARCH-PW-017/r1/field/events
```

本次只启动既有新目标，已正常停回。无新增账号、浏览器目录、应用日志或待停服务。保留原库回退资产和已恢复 bind 目标。仅留上述临时脱敏记录供复核，验收后核归属定向清理。

## 来源判定的离线复核

已核本次内存命令。MySQL classic 包头 3 字节小端载荷长度、1 字节序号，首载荷字节偏移 4 正确，单字节无字节序问题。当前是 AssertionError，不是短于 5 字节的 IndexError；TCP 分片可能导致后续连接 ID 尚不完整，但不能解释本次已经存在的第 5 字节值。未保存字节，不推断一定为 1130。原实现单次 recv、未核帧长和序号，不能直接沿用。

若另批，优先在同一个本机未认证连接前后只读对比本目标网络命名空间 /proc/net/tcp 和 tcp6，限定服务端端口 3306、ESTABLISHED、唯一新增对端。目标只绑定 127.0.0.1:3307，维持客户端隔离。Docker Desktop 转发可能改写源端口，不能假定宿主临时端口一致。按 proc 地址格式逐个 32 位字解码并规范 IPv4 映射。连接保持时先核唯一新增，再按帧长精确收齐首包，要求序号零。若为版本 10，核版本尾零后 4 字节小端连接 ID，并与该线程来源及连接关闭后对应项消失相符。若为 0xff，按小端读 2 字节错误号，服务端可能已经关连接，此时不能以缺失或残留的 proc 项推定来源。仅对明确 1130、消息中的唯一合法 IP 和同一次目标 host_cache 对应拒绝计数唯一增加相符时考虑采用，不输入任何账号或密码，不以认证失败试探。若 host_cache 不可用、地址不一致、来源不唯一或证据不足即停，不增加连接。仅为离线建议，本次未再操作现场。

<a id="r1-second"></a>

## r1 第二窗 · developer_handoff

**用户确认登录及计划列表加载，未完成独立页面比对。** [r1](spec.md) 及 [首次中止](#r1-first) 后 Owner 另批「批准再开一次 017 r1 验证窗口」，同意通过完整握手或明确来源拒绝核单一实际来源，仅授五表只读再实连核验。正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交，shasum -a 256 退出 0。spec ae211cd205c9ec859718d19660d030103601bb0e8bf106309ca2f7d7855d17a0，写前 tasks 1306cb0945a77f8baa6dac08a20f658db4c8615ecf697be590bf69e591c9939c，QA1 checklist d7066a5b7c9ae6a8cb34fd705df32bc7a52bbef2526583710de0815ba21346a2。仅更新本文件与独立任务记录，未改源码、配置或权限策略。

1. 上海时间 2026-12-27 20:08:07。docker inspect 和 registration 核原库停机、新目标完整 ID 摘要与 011 一致、唯一 bind、镜像、登记、网络独占、回环 3307，lsof 核三个端口空闲。复用上窗临时环境原则，Python ast.parse、有效 Settings、ObservationSettings 以及 Vite loadEnv 和 checkPageAccess 均通过。临时 JWT 和数据库口令仅内存及必要进程环境。uv 使用 UV_NO_SYNC 和 UV_OFFLINE，既有锁定依赖无安装。
2. node database-only.mjs up 退出 0。20:08:17 容器内 DBA 核新 UUID、库名、8.4.6、模式 1、上海偏移及无强制角色。一次本机连接按包头 3 字节小端长度、序号零完整收齐 0xff 拒绝帧，编号 1130，完整拒绝文本只匹配唯一合法私网 IP。未发送认证。按 Owner 明确许可直接以该精确 Host、随机独立新账号，仅授 users、token_blacklist、task_field_config_state、task_field_definitions、plan_main 的 SELECT。DBA SHOW GRANTS 后以与应用相同 SQLAlchemy aiomysql URL 实连，核 DATABASE()、@@server_uuid、USER()、CURRENT_USER()、CURRENT_ROLE()，核授权只有 USAGE 加五项 SELECT，无转授和角色。只留临时主体单向摘要。
3. 仅本次回环 uv run run.py 及 pnpm dev --host 127.0.0.1 --strictPort，lsof 见 8000、5191 均仅 127.0.0.1。20:08:26 打开独立 Chrome 隐私会话 /login，临时独占资料目录、仅私有进程管道、不开放调试端口。未操作登录。Owner 回报「已登录，计划列表已加载」。20:09:07 仅在确认后发起一次只读比较，外层第 180 行 `assert isinstance(ui,list) and len(ui)==8` 失败。未刷新、试写或调用退出。没有保留页面、凭据、令牌、原始请求响应或业务值。
4. 八项预期依次为 PwPagination 的总数、TaskPage 固定列 0/2/4/5 的首条任务号、生产状态、创建和更新时间（上海秒精度）、登录、计划字段配置和列表三项同源资源路径是否出现。计划列表默认页 1、每页 20、无筛选、按 created_at 和 id 降序。旧资源路径布尔值即便取得也不能独立证明 HTTP 成功。未取得八项，故尚未执行同条件 COUNT、首行 SQL 和应用身份授权后核。不能判定页面与库不符，也不能以 Owner 反馈代替核对。收尾只再次核 DBA 目标身份。日志等级 CRITICAL，未留请求成功码。
5. 离线核对 TS manifest 的 plan/list、TaskPage 和分页代码，浏览器表达式 node --check 退出 0。选择器缺项会返回八元素中的空位。实际读取把非唯一精确整页 URL、附加失败及求值异常合并为 null，无法进一步判定具体分支。若另批，登录前在明确的独立隐私上下文锁定本次新页面 ID，先验证只读通道和页面来源。确认后用同一 ID 核 origin 和 pathname，分阶段仅记分类错误码，核必要路径及响应成功码，数据库身份及权限后核独立执行。未再次启动现场。
6. 20:09:07 正常关闭私有浏览器并删除本次独占资料目录，依次 SIGINT 本次 TS 和 Python 进程组，lsof 确认端口释放。20:09:08 核新 UUID 及临时账号无连接、归属唯一，DROP USER 后核同名零。20:09:11 管理器 stop 正常退出，目标 exited/0，无 OOM 和重启，活动端口零且 3307 已释放。外层退出 0 表示已完成收尾，内部比对失败见 events。原库始终停机，未动 C#、外置库、业务数据、组名或用户账号。无业务切换。

交 fresh-context Verification 仅核本文件和以下脱敏回执，不重跑或访问私有资料。

```text
964feadd5e149f78f1d508887cf779237f9ed2d07403d6cd1d46316b4fbeb95a  .local/ARCH-PW-017/r1/second/start
0e025e48c380950347f6140bce8b2f2cff4b63c276f31f1222c175f1995ee143  .local/ARCH-PW-017/r1/second/events
```

已回收独立浏览器资料、服务和临时账号，目标正常停回，保留两端资产。second/logs 下 api.log、api-error.log 为本任务指向 /dev/null 的输出链接，不含日志内容。验收后按登记仅清理任务脱敏记录和链接本身，禁止跟随链接。

<a id="r1-third"></a>

## r1 第三窗 · developer_handoff

**一次源码只读链路自检通过。** [r1](spec.md) 及 [第二窗](#r1-second) 后 Owner 另批「批准再开一次，登录前先确认页面可读」。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交。shasum -a 256 退出 0，spec ae211cd205c9ec859718d19660d030103601bb0e8bf106309ca2f7d7855d17a0、写前 tasks 210371b5f7bca3414c434acc273922dcbe9875d1515309978f548872e6cddc69、QA2 checklist 854b1264054b3f68d24cbf70be99f18018fdce3b25f3845ebd6b600e4f23f1ff。仅本文件、授权的临时环境和本窗独立登记，未改源码、原配置或应用权限。

1. Mac 上海时间 2026-12-27 20:13:26。沿用第二窗原生命令及工具链，独立新进程和随机值。node --check 分别检查浏览器临时命令及读取表达式，Python ast.parse、Settings 和 Vite loadEnv、checkPageAccess 均退出 0。docker inspect、registration 核原库已停，新目标与 011 登记完整 ID 摘要、唯一 bind、网络归属、镜像、回环 3307 及原名一致，lsof 三端口空闲。目标 node database-only.mjs up 一次，20:13:36 容器内 DBA 核 8.4.6、UUID、模式 1、时差 28800、无强制角色。未启旧或连接旧库。
2. 本次 127.0.0.1:3307 首连接完整序号零的 1130 帧精确匹配唯一合法私网来源，无认证试探。仅此 Host 建随机独立用户。DBA 及应用同参数 SQLAlchemy aiomysql 实连核 SHOW GRANTS 仅 USAGE 加 users、token_blacklist、task_field_config_state、task_field_definitions、plan_main 五表 SELECT，核 DATABASE()、@@server_uuid、USER()、CURRENT_USER()、CURRENT_ROLE()，来源和主体完全匹配，角色 NONE。匿名主体摘要仅用于资源归属。临时凭据及 JWT 不落盘。
3. 按上窗覆盖仅限子进程，关闭测试、模拟、初始化、观测、旧模块绑定，禁用其他数据库，root 无效占位，日常权限策略不变。uv run run.py 使用 UV_NO_SYNC、UV_OFFLINE；pnpm dev --host 127.0.0.1 --strictPort，Vite /api/v1 代理至 127.0.0.1:8000，关闭 mock、演示账号和自动开页。20:13:44 lsof 仅回环 8000 和 5191。
4. 新建 Chrome 独立私有目录及隐私上下文，仅私有进程管道。固定本次页面 ID 和上下文，通过 5191 登录路由的 origin、pathname、可见登录按钮联合检查，20:13:45 取得 readable 后才通知登录。仅扩大该页内存资源计时容量，未读取登录输入或浏览器存储。Owner 确认「已登录，计划列表已加载」。20:14:26 先按第 2 项同一临时应用连接参数重新实连核库、UUID、申报和实际主体、角色和授权，全部相符。取同条件只读结果后，核原页面和上下文仍相同、origin 为 127.0.0.1 的 5191、pathname 为 /plan/list、无表格加载状态。
5. 只核同源 PerformanceResourceTiming.responseStatus。/api/v1/auth/login、/api/v1/task-field-configs 的 module=plan、/api/v1/plans 的 page=1、pageSize=20、sortOrder=desc 且无其他筛选，每类均有记录且匹配项均为 200。未采集请求体、响应体、令牌、截图或额外模块。按 backend-python/app/task/crud/async_records.py 同条件执行 SELECT COUNT(*) FROM plan_main 与 SELECT task_no,production_status,created_at,updated_at FROM plan_main ORDER BY created_at DESC,id DESC LIMIT 1。结果非空。核 PwPagination 总数、TaskPage 首行固定列 0/2/4/5 的任务号、生产状态对应计划本地化标签、创建及更新时间，按上海墙钟秒精度 YYYY-MM-DD HH:mm:ss 与页面显示比较，五项均一致。仅留布尔结论，不记录业务值。本次只证明默认列表首项和总数，不扩大至其他数据或写入验证。
6. 20:14:26 关闭独立上下文及进程，移除本次临时资料目录。依次 SIGINT 本次 TS、Python 进程组并核 5191、8000 无监听。DBA 再核新库身份及该账号连接零，核唯一归属后 DROP USER 并确认同名零。20:14:29 管理器正常 stop，docker inspect 为 exited/0、无 OOM 和重启、无活动发布，lsof 确认 3307 释放。现场命令退出 0。未点退出、未刷新、未切端或操作 C#、外置库、组名。当前两端均停机，未授权常驻使用。

交 fresh-context Verification 仅核上述回执、公开源码及以下 SHA-256 脱敏证据，不重跑、不读私有资料。前两窗结论不追认。

```text
9dbc7720329dd35d00c07faec140583b085c95dc8798940291843bf57ffbdbea  .local/ARCH-PW-017/r1/third/start
1065a84ac561745a763a5447bee70f331c41e4663b15a49f0338fb5ef0e1f82f  .local/ARCH-PW-017/r1/third/events
```

独立会话和资料目录、应用进程及临时账号已回收，新库正常停回。保留两端真实资产及回退条件。third/ 下仅留上述证据及 logs/ 内本任务指向 /dev/null 的 api.log、api-error.log 输出链接，连同前窗记录待 Owner 验收后按归属定向清理，禁止跟随链接。

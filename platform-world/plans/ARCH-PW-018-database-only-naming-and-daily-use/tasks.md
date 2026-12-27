Task ID: ARCH-PW-018
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r3 三项绑定生效，四页首轮有数据，已停回 → fresh-context Verification 仅核脱敏证据
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 两个独立库的识别、托管组改名与 Python + TS 日常选库
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-011, ARCH-PW-017

<a id="r2-first"></a>

# r2 · 改名、日常配置及首次验证 · developer_handoff

**新组与日常配置完成。指定页未命中，未核列表或退出。** [§2–6](spec.md#r2-review) SHA-256 a9ee8650ea62adc3c0a606ebbf3987cf2b29f8e113531cfea89ccce3b62b75d3，Owner 原话「批准 ARCH-PW-018 r2，按你的建议先调整新库组名，再配置 Python + TS 源码目录下的 .env 和日常读写账号。允许按方案进行一次真实登录退出验证，控制好测试范围，需要我登录的时候通知我。保留原库和回退条件，C# 暂缓，完成后提交独立 QA。」Mac 正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交。未改其他任务或索引。

## 兼容调整

仅在原有未跟踪文件上增量编辑。platform-world/deployment/database-only.mjs 新增 validProject，在 registration 核验后额外接受已登记、非 pending、有 UUID 和网络的固定独立 bind 项目。随机名和 create 行为保持，原有站点锁、挂载独占、命令、标签和 SQL 身份校验不变。仅更新配对说明 storage.md、storage.zh-CN.md。未改 Dev、Prod 或共享登记实现。

| 文件 | 编辑前 SHA-256 | 当前 SHA-256 |
| --- | --- | --- |
| database-only.mjs | 5b9e695da4789cb47ab5914b0debdfa3f48257ce36dca448b12e4f95d01f2793 | a1af840de72f5f3472e8ca9d67010e5e39e0265b23eabf844b9a109f218f8aa3 |
| storage.md | b0056af52e9ec8e1d591ab88d9ad4e3d368b16c9afd65aa069cf946cef6e0b3b | e54a47569efe5f9cacddded975d23f747fb77e6926f3dcea24ac393633badc97 |
| storage.zh-CN.md | d4ce07d705563bcb7fb57f8c218051d0717b147272dbff3caf5082f6879936b2 | f599f8e69ae09058b658fb29a34f155b4814d3af7c53f25b69f7e6e60ee8b53d |

Node 22.19.0，node --check database-only.mjs 及 node --input-type=module 定向断言退出 0。直接取上述函数核随机名、完整固定登记通过，空状态、volume、项目错配、pending、无网络和近似名拒绝，checkOwners 注入合成他属重叠挂载拒绝。Python 定向检查双语说明本地链接零缺失。git diff --no-index --check /dev/null 对各文件差异码 1，无空白诊断。

## 现场顺序与结果

1. 2026-12-27 上海时间 20:26 起。原目标 node database-only.mjs status 为 exited。管理器 exclusive 锁覆盖站点和实际目录。registration、validateMount、checkOwners、docker inspect、compose config、freePorts 核 011 完整 ID 摘要、镜像、非空目录及原 auto.cnf UUID、正常停止、网络归属、3307/8000/5191 空闲、无新名冲突。新旧模型仅项目名差异。旧命名卷组始终停机。
2. 冷备准备首两次盘点退出 1，分别因 macOS Python 不含 os.listxattr 以及 MySQL 标准 mysql.sock 链接。改用系统 xattr，对唯一已知套接字链接仅保存目标文本。仓外本人非同步 0700 私有目录内 tar -cf 独占归档，0600，含整个站点及登记。tar -xpf 解到独立验证目录。首次扩展属性全等断言退出 1，核实仅 macOS 自动附加 com.apple.provenance 差异，未重新导出。逐项核 257 普通文件、目录、链接、权限、属主、内容和 220 项 Docker 归属属性一致，267 为树根、子项和属性汇总合计。完整复读两次 133591040 字节，SHA-256 5f29c4c6975d838382d7d3ae2ec38289414772bc0ef530168fd9a4c5ee1142d4。封存原 Compose 模型、四模板、凭据及原配置和创建参数，核对后回收解包副本。未启动副本，未以此证明实际回滚演练。
3. 20:29 重新在独占锁内复核归档及原树摘要、原网络和登记。docker rm 仅移除已正常停止的随机项目 pw2d25b6332b3adb 的 bind 容器，未删网络或目录。确认无其他挂载后以原模板 docker compose -p aiis-ics-arch-database-only-bind create --pull never --no-recreate mysql，再核唯一原目录、镜像、命令、标签、回环和非空原 UUID，start --wait mysql。容器内只读 SQL 确认原名、UUID、8.4.6、模式 1、上海偏移，受锁原子逐文件更新 storage.json 与 db.env，仅替换项目及网络绑定。重核通过，未初始化。旧新容器及网络完整 ID 见 rename，时间 UTC。管理器 status、stop、up、status 各退出 0，SQL verified、running healthy。协调方另在 Docker Desktop Containers 只读确认新固定组正常、旧 aiis-ics-arch-database-only 已停。未操作 UI 按钮。
4. Owner 表示「共用一个env不就好了。」并自行注释原远程字段，确认「已保存，可以继续配置本地库」。再读两端最新 .env，无并发变更或进程覆盖，Git 忽略且未跟踪，无链接或附加 ACL，无文件同步标记，未核第三方备份服务。Python 原文件 0644 位于本人 0700 Desktop，TS 原为 0600。按 dotenv 解析核无重复、错误或多行活动值，已注释远程字段存在。只对需变更生效行在同文件留 PW018 previous 注释，内存逆变换核字节一致，保留所有已有注释和无关值，缺省项单列。以独占 0600 临时文件同步后逐个原子替换并复读，无额外持久 env。不得共享原文件或注释。
5. 20:32:07 新网络一次本机握手获得完整 1130 明确单一来源。DBA 建独立随机口令日常账号，精确 Host，无通配。partial_revokes=0，以转义下划线的原名库级模式授 SELECT、INSERT、UPDATE、DELETE，HEX(Db) 对确切模式、四权及 Grant_priv=N 一致。再落盘 Python 20 项变更、2 项新增，TS 1 项变更、1 项新增。有效 Settings 核 MySQL 回环 3307、原库名、独立 JWT、无效 root、禁用测试、模拟、初始化和其他库，关闭观测与 PLC Facts V2 并清空活动 PW_TARGET_JSON 及配置档绑定。TS loadEnv 和 checkPageAccess 核 /api/v1、8000 代理、5191、模拟演示及自动开页关闭，未放数据库凭据。现有 .env 实连 SQLAlchemy aiomysql 复核 DATABASE、UUID、USER 和 CURRENT_USER 与精确来源、CURRENT_ROLE 为 NONE、偏移 28800，SHOW GRANTS 仅 USAGE 加上述单库四项，无 DDL 或转授。无旧口令复用。配置步骤退出 0。
6. 20:33 日常配置复核后 uv run run.py（既有依赖、禁止联网同步）、pnpm dev --host 127.0.0.1 --strictPort，仅覆盖本窗日志去向及等级，不注入数据库或前端配置。lsof 核仅回环。独立隐私 Chrome 固定上下文和页面，20:33:10 登录前确认 5191 登录路径与按钮真实可读。Owner 回报「已登录，计划列表已加载」。20:34:02 再以应用参数核实连身份与权限，取得同条件计划总数及首行仅在内存。固定页 35 次只读检查、每次间隔约 200ms，始终未同时命中预定 origin 和 /plan/list，20:34:09 route 阶段第 170 行断言失败。verification 中 login config list 200 为空标签，无状态值，不代表 HTTP 成功。未获取页面业务值，未核对列表、退出前基线、退出请求或写入。未要求用户退出，未代点退出，不判断有无历史写入。
7. 20:34:10 关闭本窗隐私会话、删除独立资料目录，依次 SIGINT TS 和 Python 并核监听释放。DBA 核同目标并排除其他使用方，20:34:13 管理器正常停回，exited/0、无 OOM 或重启、3307 释放。外层退出 0 仅代表收尾，内层校验未完成。未重试、造单、测试更新删除、触及 C# 或连接外置库。两端停机，日常业务未放行。

## 限制和交接

离线对照 017 成功版，除新增独立退出结果读取分支外，登录及比较代码逐字相同。TS 注册 plan/list，默认登录路径按首个有权限叶节点决定，不能推定是计划页。匹配忽略查询与片段，未忽略尾斜线。无证据区分来源或路径哪项不符。若另批，先分别只报来源和允许路径匹配布尔，路径未匹配保持同页等待 Owner 导航，不自动关窗或操作登录。交 fresh-context Verification 仅审公开代码和下列 .local/ARCH-PW-018/r2/field/ 脱敏证据，不访问 locator、实际配置、备份或现场。

```text
96d4d8eb70b49ed830aeede8b77d646d092cc390c69e7d86d575deaf67396bc8  rename
2a518c83a35a55c8c0fda231318db517dd46aa47a368d49f2c23d6e436370427  archive
79503b831bae85833801f59e17e2e52dd3febcf00ef61c48b9e5825ea2d0378d  inventory
96fb0e91b7fc024ecf24049a23c02b4ed8df37d86edf485e2d5b44ec4cf5c66c  daily
a60a308d50ed72a7bda136ff643a5210516891c25c7281058298feed67af984c  verification
```

回收本次解包验证副本、临时配置写入文件、隐私会话资料和源码进程。保留旧容器、卷网和配置，新固定组容器和网络、原 bind 目录、登记、日常账号及两端配置。原随机组网络及 locator 私有定位的冷备、封存参数、任务回执与日志输出链接待 Owner 验收且无依赖后定向清理，禁止跟随链接。若需撤回，先停端停写，按权限另核恢复原字段并收回日常账号，改组撤回须按封存模型保持同一目录、UUID 和原随机网络。冷备早于日常建号，不代表后续数据。写入或结果不明冻结对账，旧库恢复须另批。

<a id="r2-supplement"></a>

## r2 · Owner 另批补验 · 合并 developer_handoff

**登录、列表及一次真实退出提交已核。** 首次记录 SHA-256 a23d442ac42427d0caa477962776bf37f83d3162116628361af9ac5271091d4e，Owner 原话「批准补一次登录并完成原定的一次退出」。继续同一 r2、同一正式树及既有账号、.env 和固定组，未再改组、编辑配置或建号。前段中止事实保留。本段补全 [§4](spec.md#r2-review) 的实测。

1. 上海时间 2026-12-27 20:36。node database-only.mjs status、up 核固定目标后，实连只读验证日常配置和权限。因我在临时命令第 140 行误从本次新证据目录查找原先 field/daily 的主体摘要而触发 FileNotFoundError。未启动应用、打开页面、提交登录或退出。20:36:27 核无其他使用方并正常停回。只修正本地记录定位并核存在，保留失败回执，不重做任何写入。
2. 仍使用未消费的补一次登录授权。node --check、Python ast.parse 核临时命令，再以管理器 status、up 启同一目标，核完整 ID、网络、登记、UUID、原挂载及日常实连。20:37:05 独立核五项身份关联及 SHOW GRANTS 与第一窗相同，精确主体摘要匹配 field/daily。uv run run.py、pnpm dev --host 127.0.0.1 --strictPort 依旧读正式树原位置 .env，未覆盖 VITE 或角色策略。20:37:13 lsof 核 8000、5191 仅回环。20:37:14 仅在独立隐私上下文创建一个固定页，登录前验证来源、路径与按钮可读，才请 Owner 登录。
3. Owner 确认「地址已确认，列表已加载」。20:38:16、20:39:45 只核同一页来源、计划路径、登录路径布尔，均为真、假、假，未读取其他页面内容，保持窗口。Owner 自述查看其他模块、四组数据不可用。按 r2 禁用观测和 PLC Facts V2 并清空旧绑定，未另启模块、核业务数据或判定故障成因，不将其计入计划验证。Owner「已返回计划列表，停留在该页」后，20:43:57 再核为真、真、假。页面来源 http://127.0.0.1:5191，路径 /plan/list。
4. 20:44:07 同一日常应用参数新连接复核库、UUID、USER、CURRENT_USER、角色、时差、partial_revokes 及完整授权。按 017 QA3 同方法确认同源 /api/v1/auth/login、/api/v1/task-field-configs（module=plan）、/api/v1/plans（page=1、pageSize=20、sortOrder=desc，无额外筛选）资源状态均 200。默认计划列表非空，按 created_at DESC、id DESC 取首行。总数、首条任务号、状态本地化标签、创建及更新时间的上海墙钟秒精度五项均符。未保留业务值。
5. 同时以独立连接核目标身份、实际主体与上海偏移，仅在内存记录 token_blacklist 的 COUNT(*)、COALESCE(MAX(id),0) 和 NOW()。再通知 Owner 正常退出一次。收到「已退出，回到登录页」后，20:44:33 同页核登录路由及 PerformanceResourceTiming 中恰好一条 /api/v1/auth/logout，HTTP 200。再创建独立引擎及连接，核同一库、UUID、USER、CURRENT_USER 和 28800 秒偏移，确认总数增加一、最大 ID 增大、高于原最大 ID 的记录仅一条、其 created_at 在基线时间和复核 NOW() 之间。四项均真，说明新连接可见已提交的新增记录。未读取令牌，未重试退出，未删除安全记录，未造单或测试其他 DML。
6. 20:44:33 销毁本次隐私上下文及资料目录。按 TS、Python 顺序向本次进程组发送 SIGINT，确认 5191、8000 释放。20:44:34 DBA 确认目标身份、无其他前台使用方（排除本连接及已识别的内部调度、GTID 压缩线程）。管理器 stop 正常退出，20:44:37 目标 exited/0，无 OOM 或重启且无发布，3307 无监听，外层退出 0。旧库一直停机。没有开放持续业务写入。

交 fresh-context Verification 合并复核前段及以下 SHA-256，不重跑、采集登录资料或访问配置与冷备。产品文件摘要沿用前段，未提交。

```text
94021bff9fa4e03ab78979a12903d1352e43c6920780af1c8bff183ee188516e  .local/ARCH-PW-018/r2/supplement/verification
eee27f79ab9cc551df284e549376f5d54e7c22995fb9520079fcb367628c9e38  .local/ARCH-PW-018/r2/confirm/verification
```

临时浏览器资料与源码服务已回收，补验目录仅留脱敏记录及 confirm/logs 下两个指向 /dev/null 的日志链接。其他保留项与前段相同。**真实退出后旧卷及改名前冷备都缺少新安全记录。** 原组撤回或还原配置不能回滚业务数据。保持停写，恢复旧库须先冻结对账并另批。原随机组网络和冷备等仅待 Owner 验收且确认无依赖后按归属清退。

<a id="r3-field"></a>

## r3 · 三项绑定和四页首轮读取 · developer_handoff

**四页首轮均已加载并显示数据。** [规格 §7](spec.md) Owner 原话「批准 ARCH-PW-018 r3，采集端和其他写入方保持停止」。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交。写前 shasum -a 256 退出 0，spec f4210ec1a2f53c73ed1808ecfef2e141bcf0e336a92e66695f845099390070d2、tasks db44e1085f3db836a422312efe37a4d69687d66ef3e8e52948a4c59399f7375b、QA1 checklist f8cdee99208e165da1b110b06828e57b85c388a53f254908ee16d547bda9e3d4。仅改此记录和已忽略的 platform-world/backend-python/.env 三个活动行，不改 TS、权限、程序或原资产。

2026-12-27 上海时间。离线核四页默认路由、GET、加载与轮询、现有解析及有效表计查询。node --check、Python ast.parse 和解析导入通过。普通沙箱无 Docker socket 权限，经自动审批 docker inspect 核两端停机，lsof 核三端口空闲。20:52:34 原配置本人 0600、两个档案路径及活动目标为空、无进程覆盖，原两开关均 false。node database-only.mjs up 一次，20:52:43 日常账号实连核回环 3307、登记库名、UUID、USER=CURRENT_USER 和 r2 主体摘要、上海偏移。沿用已有注释的 alias、schema、schemaRevision，通过 validate_target，替换为实核新 UUID。按原位置逐字保留其他内容，只将 OBSERVATION_ENABLED、PLC_FACTS_V2_ENABLED 改 true 并赋值 PW_TARGET_JSON，内存保留原字节，独占 0600 暂存后原子替换。核 dotenv 全键值及两模块 get_profile 与预期一致，不另设版本门槛。撤回须停端核无并发，仅复原两项 false 和空活动目标。

events 第三行首个 False 仅指内联 admin 设备列表为空。services/reads.py 另合并已登记来源，不能据此推断无设备。energy_meters.effective_profile 实查有有效表计及 admin 读取范围。未补造来源、档案或权限。uv run run.py 与 pnpm dev --host 127.0.0.1 --strictPort 各一次，沿用 r2 日志隔离和已安装依赖。20:52:52 核回环和独立隐私窗口登录按钮可见。Owner「已登录，后面你来操作」后核同一上下文和一次登录 HTTP 200。按指定顺序直接导航，每页约 3.4 秒读取首轮 PerformanceResourceTiming.responseStatus 和可见 DOM 后离页，不改筛选或主动刷新。以下路径省略 /api/v1，未保存参数、业务值或响应。

| 默认页 | 实测首轮 GET | 首屏判定 |
| --- | --- | --- |
| /monitor/temperature | monitor/observation-options、monitor/history-default-context、monitor/history-curves 各 200 | 默认上下文后取得曲线，可见绘图，有数据 |
| /equipment/production-parameters | equipment/observation-options、equipment/sampled-tasks、equipment/latest-cards 各 200 | 可见设备卡片，有数据 |
| /monitor/consumption | energy/consumption 下 options、definitions、curve-configs-v2 各 200，samples 7 项、summary 7 项均 200 | 可见能耗曲线，有数据，不推断每条序列非空 |
| /acquisition-data/realtime | acquisition-data/options、acquisition-data/latest/browse 各 200 | 可见表格数据行，有数据 |

四页均未见所查错误警告、空态或加载中标记。仅证明首屏读取，未验采集实时性、其他角色或写入。20:54:51 销毁独立上下文及资料目录，依次 SIGINT TS 和 Python 后 lsof 核 5191、8000 释放。20:54:54 管理器 stop 确认正常停回，3307 释放，命令退出 0。未启动原库、C# 或采集端，未执行退出或刷新令牌，令牌未主动吊销，过期前可能有效。两端停机，保留 r2 全部回退条件。

交 fresh-context Verification 只审本记录、公开源码及 .local/ARCH-PW-018/r3/field/events，SHA-256 6c974c0e81641b21c39e0f1e1a3fe3f7bf64d3b4f4fd8b26e48575b61551e645。禁止重跑、读取配置或私有资产。独立浏览器资料和源码进程已回收。仅保留上述脱敏记录及 field/logs 两个指向 /dev/null 的输出链接，验收后仅清理无依赖记录和链接本身。

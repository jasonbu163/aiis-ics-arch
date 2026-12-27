Task ID: ARCH-PW-011
Revision: r13
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r13 静态 SQL 窗口恢复及重启复核完成，两端正常停机，未切端 → fresh-context Verification 仅审脱敏证据
Workflow Mode: STD
Execution Mode: agent_team_same_session

# A 阶段只读预检

2026-12-27 上海时间，正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交。依据 [r1 §6](spec.md)「批准 ARCH-PW-011 r1，先做 A 阶段只读预检，看看现有数据库的情况，再给我评估一下迁移风险和停机时间，暂不执行迁移。」只写本 tasks.md。现场先核 Docker 身份，再核对依赖和预算。**建议暂缓。旧容器停机，未取得指定 SQL 只读身份。库名和客户端目标存在明显分歧。** B/C、改配置和迁移均未授权。

## 实测与命令

以下为必要字段投影，命令按入口和筛选字段记录，均只读。D 代表 docker --context desktop-linux。除列明的缺失、沙箱拒绝和无匹配外，各成功查询退出 0。

- uname -sm、node -v、docker compose version、docker context show 和 docker context inspect desktop-linux --format '{{.Endpoints.docker.Host}}' 得 Darwin arm64、v22.19.0、v5.4.0 和 desktop-linux，当前用户 ~/.docker/run/docker.sock 为本地 socket。D info 初查被沙箱拒绝，获准后仅取 OperatingSystem/Architecture/ServerVersion，Docker Desktop aarch64 29.7.2。
- D inspect --type container aiis-ics-arch-database-only-mysql --format（Id、State.Status/Health.Status、Compose project/service、镜像、restart、挂载、网络和活动端口），再用 D container inspect 46b6f20309d5 --format 核对退出及配置。ID 46b6f20309d54bd676c448edda7c17069d0aa10e29339f0a49629df2a54b5e04，项目 aiis-ics-arch-database-only，目录本仓 platform-world/deployment，服务 mysql，网络名项目后缀 _default。exited，12:14:18 +08:00 退出码 0，OOMKilled=false，restart=no。离线残留 unhealthy 不能判断运行健康、退出原因或数据完整性。无活动映射，配置 HostIp 空、3307→3306/tcp，不能假设仅本机使用。lsof -nP -iTCP:3307 -sTCP:LISTEN -t | wc -l 为 0，未做绑定测试。
- D volume inspect aiis-ics-arch-database-only_mysql_data --format 仅取 driver 和项目/卷标签，local、同项目、mysql_data，定向 D volume inspect --format 读取 UsageData 返回 unavailable，容量未知。对应容器 volume 可写挂入 /var/lib/mysql。D image inspect mysql:8.4.6 --format 取 Id/Os/Architecture，linux/arm64，sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9 与容器一致。镜像版本不能证明 SQL 版本。容器模板只对键 MYSQL_DATABASE 每项打印非空及是否等于 aiis_ics_architecture，唯一一行 present true false。初始化变量无法证明现存库名。
- ls -lde . runtime runtime/platform-world runtime/platform-world/database-only 与 test -w ..、test -x ..（后两项在 platform-world 下）。仓根属当前用户、0755，可写可遍历。runtime 起均不存在（ls 缺项），未创建。df -h . 为 926 GiB、可用约 357 GiB；Docker VM 内余量、共享权限、独占挂载、实际文件系统行为仍待证。未调用管理器、挂载遍历或探针。
- ps -axo comm 初查被拒，获准后仅聚合 Python/dotnet/uvicorn/AIIS.Backend 名称候选 5，无法归属于此库。未读取命令行、进程环境、日志或其他项目。无现场连接来源、计划任务、其他卷使用者或远端客户端排除证据。

## 依赖与阻塞

1. 通过 cat、rg、sed 核对 deployment 下旧 Compose、bind 覆盖、database-only.mjs、storage.mjs、bind.mjs、prepare.mjs 与 mysql-policy.json。新建要求站点不存在、原端口空闲、仅 127.0.0.1，新 UUID，固定 aiis_ics_architecture、8.4.6、lower_case_table_names=1。旧库若需其他库名、附带业务库、远端或容器直连，停止并回 PM。不得自动改名、换端口、扩权或复用旧 UUID。
2. backend-python/settings.py 和 database/engine.py 使用源码旁 .env，进程环境可覆盖，aiomysql/PyMySQL 与 root 维护入口分离，未见这里显式要求 TLS。初筛 awk 和 Node parseEnv 后，以项目 .venv/bin/python -IB 的 dotenv.parse_stream 和 dotenv_values(interpolate=False) 只输出计数、存在与比较布尔值，未导入 settings。静态首选 MySQL，启用、非测试，主机非 localhost/127.0.0.1，3306，非 root，库名不等于目标。上述 MYSQL 主机、端口、库名、用户各一项、非空无插值。未连接该地址。排产、PLC v2、观测均静态开启。无 OBSERVATION_PROFILE_FILE，app/equipment_observation/profile.py 回退至 PW_TARGET_JSON 和 OBSERVATION_SCOPES_JSON，两项均有值，profile.py 第 183–187 行以 PW_TARGET_JSON 顶层对象去除 alias 后作为 target。这里只做静态比较，未验证完整配置有效性、进程覆盖或实际连接。目标 UUID 非空，schema 与 MYSQL_DATABASE 及新库名均不同。common/integration/storage.py、app/equipment_observation/services/guard.py、app/plc_facts/crud/sync_v2_maintenance.py 各有身份约束。须按模块查明生效目标和采用记录。
3. backend-csharp/Configuration/SharedDevStartup.cs 采用专用 User Secrets，普通默认路径 ls 缺失不能代表专用配置缺失。未读专用秘密。Infrastructure/Persistence/SharedDatabase.cs 的 LocalBusinessDevelopment 限 127.0.0.1:3307、非 root、TLS Required，逐连接核对 cipher、ServerUuid、库、账号、严格模式和上海偏移。要求账号 Host 为 %、无角色、USAGE 和单库 ALL、无转授权。只读会话不能替代受限账号。与 R2 来源受限原则存在冲突，不能直接放宽。Runtime 有独立来源和权限规则，带 CA 时 VerifyFull。Configuration/LocalQuerySettings.cs 校验基础配置和权限投影，观测目录绑定 schema 与 UUID。scripts/local_preflight.py 从文件投影观测，缺文件可能无目录。新 UUID 下原绑定不能照搬。先确认实际使用模式，另批配置及回退方式，策略变化回 PM。
4. 在 Python/C# app 范围用 rg 搜索 FROM/JOIN 后首字母大写的简单混合大小写引用未命中，不能排除反引号、动态 SQL、别名及跨库引用。需逐项核对应用 SQL、映射、库表视图按目标规则折叠后的重复和引用。未做 SQL。源 UUID、实际版本、库清单、大小写两变量、字符集/排序规则、SQL 模式、时区和历史时间语义、引擎、容量、GTID、复制、事件调度、例程/触发器/事件/定义者、外键和跨库依赖均未知。不得推定历史时间或改值。源版本不符、冲突、复制、活动事件、非事务一致性无保证、无法隔离写者或复现依赖均停止。
5. 保持停机，先确认隔离范围和受限只读身份，另获启动授权后由 Owner 在约定时段启动原容器，防止自动连接，核对唯一源和最小元数据可见性。禁止以 root、现有应用凭据代查。核对实际 Python/C#、旧直库工具、定时任务、远程用户的有效覆盖、认证插件、TLS、Host、授权及连接来源。网站可打开不足以确认模块可用。

## 停机规划，仅供排期

无库量或吞吐实测。设 S 为待迁单库数据加索引 GiB，假设普通 InnoDB、小对象数量有限、无长事务和大二进制、已解决身份问题、人员在线、镜像齐备。按每 GiB 导出及加密校验 2–5 分钟、恢复及建索引 4–12 分钟、源与目标两遍精确比对合计 4–8 分钟估算。固定暂停/排空 5–10、停旧建新并核身份和受限授权 10–20、重启与业务只读核验 10–15、QA 和放行等候 15–30、恢复客户端核验 5–10 分钟。合计 45–85 加 10–25 × S 分钟。旧库当前停机时长不计入计划窗口。

| 假设 S | 正常完成分钟 | 建议预约含回退 | 最迟中止（从暂停起） |
| --- | --- | --- | --- |
| ≤1 GiB | 45–110 | 150 分钟 | 120 分钟 |
| >1 至 5 GiB | 55–210 | 240 分钟 | 210 分钟 |
| >5 至 10 GiB | 95–335 | 375 分钟 | 345 分钟 |

每档至少保留 30 分钟（隔离停新及释放端口 10、启动并核旧身份样本 10、恢复客户端 10）。预计余时不足即提前中止，未获放行不得等过截止点。超过 10 GiB、慢盘、大表或复杂对象需重估。估算不是停机承诺，若新写入可能发生，普通回退预算不再适用。

原卷 V 原位保留。示例另备加密备份 2S、目标 2S、临时与日志 2S、增长 S 及 10 GiB 固定余量，即同盘增量 7S+10 GiB，5 GiB 示例需 45 GiB。按实际导出膨胀、最大表、日志和各磁盘余量重算，勿重复计入已占 V。由 Owner 指定 DBA 在工作树外专用加密存储保管逻辑备份，密钥由指定保管人分离托管，核摘要和解密可读，另批退役前保留。

## 后续待批计划

- 明确窗口、值守人、目标账户及样本。先停写入来源、调度与自动重连，再排空 API、直库客户端及事务，冻结 DDL，持续核水位。授权 DBA 单库一致性导出并建立冻结基线，不复制系统库、全局 GTID、root 或物理目录。核备份后正常停旧，新站点同端口创建，核挂载、参数、网络和新 UUID。禁止迁移工具代替恢复。
- DBA 仅经本地 socket 管理目标，定义者按依赖最小授权，临时恢复权用后撤销，事件关闭。B 仅准来源受限非 root 只读验证，业务写权限封闭。逐表精确计数和稳定键排序、类型区分的内容摘要，核对象定义、约束、索引、自增、迁移记录、孤儿和视图。经 Owner 选取历史计划及关联报工、观测或采集样本，比较业务键、状态、数量、关联和上海时间精度。新站点 stop/up 后复核身份和样本，独立复核后等待 C。
- C 另批后只开放指定单端必要业务权限，重新登录并核旧记录与目标，最后恢复其他获准客户端和调度，严禁双写。旧未停则核冻结后按授权恢复。旧已停且证明无新写入才可按预批条件停新、核原容器卷配置与端口、启动原容器并核 UUID 和样本。已写或不确定则隔离保全、另批对账。保留旧卷、原配置、容器、网络及失败候选。

## DEV 自检与交接

正式树仅新增本记录，未改 spec、checklist、源码和配置。git diff --no-index --check /dev/null tasks.md 无空白诊断（新增文件差异码 1），test -f spec.md 成功。未启停、拉取、连接 SQL、导出、迁移、探测写入或授予权限。无代码构建测试。请独立 Verification 仅复核上述脱敏证据、预算与阻塞，不连接真实库。目标未创建，旧库检查时已停，AC02–04 未执行。

Development 无临时资源。协调方记录另计。

## A 第二次离线交接 · 现有账号与启动条件

2026-12-27 上海约 14:00，r1 同一正式工作树。Owner 指示「那就按你的建议，先评估一下能不能用现有账号做只读检查，不要新建账号。确认安全后再启动原容器，继续 A 阶段预检，暂不执行迁移。」**启动条件未成立，继续保持原容器停止。** 仅追加本节，前次交接 SHA-256 为 31440c0efb7cf21037b78735b2e89767c9a63bb7744e955ef910cb3fa4c68c4f。已重读三文件及相关源码与历史，未执行任何应用或数据库预检入口。

### 现场脱敏记录

下列 I 为上文完整容器 ID，D 同上。均为只读，未显示账号、库名原值、连接串、密码或 UUID。除说明外退出 0。

- D container inspect I --format 定向核 State.Status、RestartPolicy.Name、PortBindings 及挂载和网络计数。仍 exited、no，HostIp 空，3307 至 3306，各一挂载、一网络。D ps -a --no-trunc --filter volume=<原卷> --format '{{.ID}}' 及同法 network=<原网络> 经 awk 对比 I，均为本容器 1、其他 0。D network inspect <原网络> --format '{{len .Containers}} {{.Internal}}' 为 0、false。仅说明检查时未见额外挂接，不能排除以后连接或宿主客户端。
- ps -axo comm | awk 按名汇总 API 候选 1、dotnet 3、所筛数据库 GUI 0，不推断其他程序用途。lsof -nP -iTCP:<端口> -t 对 3307、18128、18129、5191、8000、8100 无命中（lsof 1，计数 0），18108 和 5190 各 1（退出 0）。再用 lsof -nP -iTCP:<端口> -sTCP:LISTEN -Fpcn 和 lsof -a -p <命中进程> -d cwd -Fn 内存定向比对，两端均单进程回环监听。18108 为 .NET/API 类别，工作目录匹配 backend-csharp；5190 为 Node，目录匹配 frontend-javascript。未读进程环境、命令行和日志，不能断言实际生效配置或运行模式。已有 PW 客户端，恢复 3307 后请求、重连和后台任务可能写入。
- /sbin/ifconfig -a 经 awk 仅判断有 UP 非回环 IPv4，结果真。socketfilterfw --getblockall 经 awk 查 enabled 未命中，不能据此判断防火墙是否关闭或外部实际可达。ARCH-BE-025 tasks.md 第 301 行记载该端口曾双栈通配。当前无充分入站隔离证据，没有做网络试连。
- 项目 .venv/bin/python -IB 内存比对。按 scripts/local_preflight.py 的专用 HOME 规则，逐级 lstat 验证专用根至文件五项属当前用户、无链接、组和其他权限均空、类型正确。plutil -extract SharedDev:<字段> raw -o - <专用文件> 只取 Account、Database、ServerUuid、Isolation 四键，均非空。LocalBusinessDevelopment、非 root、可解析非零 UUID，可作为后续核对锚点，未验证与实际实例相同。D container inspect I --format 只在模板内筛 MYSQL_USER、MYSQL_DATABASE 各一项，内存比较后仅返回布尔值；Python 仅筛 .env 的这两个键，dotenv_values 不插值。原容器配置账号非空非 root，账号和库名分别等于专用 C# 两字段，均不同于当前 Python 静态项。C# 库名也不同于目标固定名。初始化值不能证明当前授权或库内事实。

### 账号判断及停止条件

- [ARCH-BE-025 历史](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 第 231、238 行记载原库同名主体有 SELECT、增改删及 CREATE、ALTER、DROP、INDEX 等，曾完成 TLS、UUID、Host 与只读事务回滚验证。该任务早期 3325/3326 隔离只读身份不能用于 3307。历史不能证明当前权限；没有已证实属于原库且获准的受限只读身份。
- SharedDatabase.Verify 的 preflight 分支要求 TLS、UUID、来源、严格模式、上海偏移和账号匹配，设置会话事务只读并核对变量；LocalQuerySettings.Verify 开事务，校验单库 ALL、元数据和目录，最后回滚。仅说明能约束特定连接内的操作。广权账号能改变会话，无法限制其他连接，回滚不覆盖全部副作用。单库视野也不能证明没有其他业务库、复制、隐藏对象、活动任务或其他连接。未尝试用它登录，未取密码或连接串。
- 先由 Owner/DBA 明确既有受限身份及元数据可见性，或提供可审计的既有授权证明。未明确前不使用广权账号或 root，不新建账号。先安排 PW 客户端、自动重连、任务和远端入口隔离，确认通配入站风险受控，并明确检查结束后的容器状态。启动本身可能恢复事件及写入，无法证明安全时不启动。若要改授权、使用广权身份替代受限身份或改变固定库名，交 PM 重新审定。未执行 SQL、服务或网络变更、迁移和 B/C。沿用前次条件预算，无新增容量实测。

DEV 自检：git diff --no-index --check /dev/null tasks.md 无空白诊断，新增文件差异码 1；test -f spec.md、test -f ../ARCH-BE-025-csharp-shared-dev-auth/tasks.md 均 0。仅本记录有本轮 Development 变更。developer_handoff → fresh-context Verification，仅复核追加离线证据及阻塞，不接触现场。无临时资源。

## r2 A · 启动前复核与送审清单

2026-12-27 上海时间。以上两次交接仍属 r1，第二次交接全文 SHA-256 为 6c8f6e1bfda3cdb5a694990c4d053cd72d3c84b4ddbf15ea1776c3f77310fa5b。当前 [r2 §7.5](spec.md) 批准记录所在文件 SHA-256 为 0341c54dec8fd8024b019f228958df0a76c57112770eacc42ad44e826450c0f9。正式工作树 HEAD 不变，仅更新本文件头部及追加本节。

Owner 原话「批准 ARCH-PW-011 r2，按你的建议推进 A 阶段。确认安全后再启动原容器，用现有账号做只读检查，检查完停回去。不要新建账号，不改权限，暂不执行迁移。」随后对自动写入给出「有相关配置或不确定，保持停机」，对 3307 隔离给出「没有可确认的隔离措施，保持停机」。**当前按最新指令保持停机，未启动，未连接。** 未安排执行窗口。以下仅供复核，任何查询均未执行，不因补齐某一证据自动启动。

### 离线证据

- 约 14:13。docker context show、docker context inspect desktop-linux --format 后 grep -qx 核对原本地 Unix 路径、D info --format 均 0。desktop-linux，Docker Desktop aarch64 29.7.2。D container inspect I --format（I 为 r1 上文完整 ID）退出 0。原项目、镜像 ID、唯一可写原卷及路径匹配，唯一网络，exited、restart=no。3307 到 3306 的 HostIp 仍为空。重复上节 D ps -a 两条定向 filter 和 D network inspect，均 0，按原卷和原网络各计源 1、其他 0，活动端点 0，非 Internal。
- D container inspect I 与 D image inspect <上文完整镜像 ID> 的 --format 仅比较 Config.Entrypoint、Cmd、User、WorkingDir，非空相同，test 0。未查配置文件内容或可写层，不证明没有启动脚本、持久化设置、复制或事件恢复。
- Owner 报告 14:10 已停 18108 和 5190。lsof -nP -iTCP:<端口> -t 对 3307、18108、5190 各退出 1，计数均 0。ps -axo comm 经 awk 汇总退出 0，前述 API、dotnet、数据库 GUI 和 Docker backend 候选数分别为 0、2、0、3。未确认全部后台写者或自动重连已受控。未重启任何应用。
- 收到保持停机补充指令前，socketfilterfw --getglobalstate、--getblockall 均显示 disabled；--getappblocked 对 Docker Desktop backend 常见路径的脱敏过滤未匹配明确结论（管道 0、0）。未证实实际转发路径受限，不能推断外部可达或确有写入。收到指令即结束现场核验。
- [BE-025 记录](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 第 231 行显式 socket 参数曾失败，改 localhost UNIX 管理通道，未取应用密码。236 行是历史结构快照，当时无事件，不能排除停机前变化和复制启动。238 行非 root 候选实际通过的是 TCP/TLS。303 行历史服务未强制安全传输不证明候选可用 socket。缺该主体在本地 socket 的认证政策、预期 Host、精确授权上限与有效期证据，不能替换账号、降级认证或试连。r1 专用 C# 非零 UUID 和库名仅作预期值。

### 拟议固定语句（仅供审定，禁止整段投送）

编号即逐项放行顺序。仅限原容器内客户端、唯一获批账号及预期源库作为默认数据库。所有行仅由可信控制端在内存解析，结果向外只给匹配布尔值和批准的汇总。不得输出授权文本、标识、定义或原始错误。任何拒绝仅走末尾回滚退出。不得自行追加诊断 SQL。

1. `SET SESSION TRANSACTION READ ONLY;`
2. `SELECT @@SESSION.transaction_read_only;` 唯一一行等于 1 方可继续。
3. `START TRANSACTION READ ONLY;`
4. `SELECT USER(), CURRENT_USER(), CURRENT_ROLE(), @@server_uuid, VERSION(), DATABASE(), @@SESSION.transaction_read_only;` 只接受一行，分别匹配已审登录名及来源、精确授权主体含 Host、NONE、专用 C# UUID、8.4.6、专用源库及 1。不匹配即终止。
5. `SHOW GRANTS FOR CURRENT_USER();` 对全部结果逐项与 DBA 预审的精确集合比对，须仅有 USAGE 和批准单库权限，核转义、主体、无额外角色、全局实权或转授权。无匹配证据不得过关。若源库名异于未来固定库名，须先有 Owner 明示准许继续统计；当前没有，止于此门。任何源身份不符不得适用该例外。
6. `SELECT @@lower_case_table_names, @@lower_case_file_system, @@character_set_server, @@collation_server, @@SESSION.sql_mode, @@GLOBAL.sql_mode, @@SESSION.time_zone, @@GLOBAL.time_zone, @@system_time_zone, TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW()), @@GLOBAL.gtid_mode, @@GLOBAL.event_scheduler;`
7. `SELECT COUNT(*), MIN(DEFAULT_CHARACTER_SET_NAME), MIN(DEFAULT_COLLATION_NAME) FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=DATABASE();` 应只有一个可见匹配库。
8. `SELECT TABLE_TYPE, ENGINE, TABLE_COLLATION, COUNT(*), SUM(DATA_LENGTH), SUM(INDEX_LENGTH), SUM(DATA_LENGTH IS NULL OR INDEX_LENGTH IS NULL) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() GROUP BY TABLE_TYPE, ENGINE, TABLE_COLLATION;` 视图与基表分列，未知长度不算空表。
9. `SELECT COUNT(*) FROM (SELECT CAST(LOWER(TABLE_NAME) AS BINARY) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() GROUP BY CAST(LOWER(TABLE_NAME) AS BINARY) HAVING COUNT(*)>1) AS folded;` 仅同库表和视图折叠初筛，不证明跨库、特殊字符或动态引用安全。
10. `SELECT COUNT(*) FROM information_schema.VIEWS WHERE TABLE_SCHEMA=DATABASE();`
11. `SELECT COUNT(*), SUM(CAST(TABLE_SCHEMA AS BINARY)<>CAST(DATABASE() AS BINARY)) FROM information_schema.VIEW_TABLE_USAGE WHERE VIEW_SCHEMA=DATABASE();`
12. `SELECT COUNT(*), SUM(CAST(UNIQUE_CONSTRAINT_SCHEMA AS BINARY)<>CAST(DATABASE() AS BINARY)) FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE();`
13. `SELECT COUNT(*), SUM(CAST(EVENT_OBJECT_SCHEMA AS BINARY)<>CAST(DATABASE() AS BINARY)) FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE();`
14. `SELECT ROUTINE_TYPE, COUNT(*) FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=DATABASE() GROUP BY ROUTINE_TYPE;`
15. `SELECT STATUS, COUNT(*) FROM information_schema.EVENTS WHERE EVENT_SCHEMA=DATABASE() GROUP BY STATUS;`
16. `ROLLBACK;` 收到成功状态后立即断开，失败或连接失效不得重连。

6–15 也须逐项核已审结果范围、时间和隔离，异常或发现可能写者即终止。空集的 SUM 为 NULL，不能当作已排除风险。只看源库可见出向引用，不探查其他库；存在触发器、例程或事件即标记正文依赖未核。未覆盖入向引用、隐藏对象、其他会话和复制状态。无业务行、对象定义、精确容量或历史时间核验。未要求显式锁或创建临时表，元数据查询仍可能等待元数据锁或产生内部临时开销。

### 控制方法与尚缺能力

- 当前无可放行实现。普通 mysql 批处理即使遇 SQL 错误退出，也不会因 SELECT 返回错误身份而停止。禁止整段脚本、交互粘贴、逐条新建连接或仅靠 shell 返回码。需另行批准并验证可信控制方式，本轮未制作或运行工具。
- 拟由值守人在已审时段核对上述全部条件，确保隔离持续有效。仅按原完整 ID 启一次。送密前核对挂载、网络、mysqld 及 socket 路径和归属。凭据持有人在可信本机终端独立无回显输入一次，录制关闭，密码不得进入参数、环境、文件、日志、聊天或 SQL 管道。禁默认配置及登录路径、重连、出错继续和客户端交互命令。未证实容器客户端在固定批处理下具备安全独立终端输入能力。
- 要求同一客户端进程和连接，每次只发一条，完整读取该条状态和全部行后才允许发下一条。须能区分结果边界、空集、错误、警告和断线；特别是多行授权与无行语句不能靠延时、行数猜测或缓冲输出来判断。须能在拒绝时阻断尚未发送的语句并回滚。当前未证明该客户端具备可验证分帧、超时取消和回滚控制，不能执行。无确认的时段、值守人、输入路径、授权精确集合、源名差异例外或查询审定。
- 用单调时钟，发出启动指令为 T，最迟 T+90 秒须就绪，连接开始为 C。输入和核对均计入窗口，保守从发起客户端即计 C。结束硬限取 C+60 秒和 T+180 秒较早者，须在此前完成回滚及断开。每步先确认剩余时间足以执行并退出，无法保证则不发。成功、失败、超时或隔离失效均停止后续查询，可用连接立即回滚并断开。按已批正常停回预案，至少留 120 秒，T+300 秒前核原 ID 正常退出、映射解除、原卷保留。不能安全停回或写入不明则保持隔离并立即交值守人，不强杀、不重试、不重启应用。

DEV 自检与交接：停机条件未解除，AC01 仍有缺证。无新实测容量，沿用 r1 条件预算。仅文档，无编译测试或客户端执行。git diff --no-index --check /dev/null tasks.md 无空白诊断（差异码 1），本地链接目标 test -f 通过。交 fresh-context Verification 仅独立复核 r2 A 离线证据、拟议语句及限制，不接触现场。B/C 未执行。无临时资源。

## r3 A · 唯一窗口已结束，原库已停回

2026-12-27 上海时间。按 [r3 §8.1](spec.md)「批准 ARCH-PW-011 r3 A，按 §8 执行并停回」。批准记录所在 spec SHA-256 为 e08e810199da11336c3a431d4c4fbf79f37ae665b12de4e6c87854006d9faa5c。§8 替代冲突的先前条件，Owner 已知原 3307 通配和启动瞬间自动写入残余风险。r2 交接前文原 SHA-256 为 9ec231902e6f3607a81cdf6bab54abcc610965cb6a0eebf2931abc0237d67967。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交。仅本 tasks.md 头部与本节为正式变更。

**结论：首批源身份通过，检测到一个无法确认归属的其他前台线程，按 §8 阻断第二批。原容器已正常退出。** 启动仅一次，未重试。源库与未来固定库名确实不同，迁移仍阻塞。不得将这个线程直接归因于外部连接、健康检查或业务写入。

### 命令、时间与证据

- T 为仓根 .local/ARCH-PW-011/r3，P 为 platform-world/backend-python/.venv/bin/python。umask 077 下创建 T 并编写非秘密脚本。P -IBS T/check.py offline 两次均 0，最终稿检查两批仅含显式只读事务、固定系统元数据 SELECT 和回滚，无业务表来源或写语句。现场前核脚本 SHA-256，见下文。未运行应用测试。
- P -IBS T/check.py r3 一次调用，整体退出 **1**，原因是首批结果触发第 117 行保护条件，脚本在 finally 停回并核实后才报告 ValueError。不是 SQL 失败。下列已执行 Docker 调用均返回 0，空端口、空进程目录的 lsof 无匹配为 1。未输出凭据、账号配置、实际 UUID、源库名、业务值或其他项目资料。
- 14:29:09 启动前。docker context show、context inspect、D info、D image inspect 核实原本地 socket、desktop-linux、Docker Desktop aarch64、mysql:8.4.6 原镜像 linux/arm64。D container/volume/network inspect 定向投影，D ps -a 分别筛原卷和原网络。I 为首节完整 ID，D 同首节。I 当时 exited、restart=no，项目和 mysql 服务、容器名、镜像、唯一原卷 RW 挂载路径、唯一原网络与 r1 相同，原卷和原网络标签匹配，筛选各仅 I，网络无活跃端点。HostIp 空，3307 到 3306，无活动映射。经专用目录权限核查、plutil 定向取 C# UUID、库名、隔离类别，并比对容器初始化库名。lsof 对 3307、18108、5190、18128、18129、5191、8000、8100 无匹配，ps 按名筛已知 API 与数据库客户端、lsof 核 PW 后端和前端工作目录均未见已知写者。快照不覆盖所有重连来源。
- 14:29:09 D start I 一次。运行中复核同一 ID、项目、镜像、挂载、独占网络及一个活动端点，3306/tcp 对应两项通配 3307 发布。轮询定向 State.Status 和 Health.Status，14:29:15 即 T+5.70 秒 healthy 后立即执行首批。
- 仅一次 D exec -i I sh -c，按 [BE-025 第 302 行](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 的 localhost 方式，在容器内就地使用已注入管理凭据。清除可能影响端点的主机、端口、socket 环境覆盖；mysql --no-defaults --no-login-paths --host=localhost -uroot --batch --skip-column-names --skip-reconnect --connect-timeout=5，使用已核库。没有 TCP 回退或试密。单批超时 32 秒，就绪上限 90 秒，查询截止 T+165 秒，整体 T+299 秒。首批 START TRANSACTION READ ONLY、两条固定 SELECT、ROLLBACK 完成并断开，客户端退出 0。
- 第一条核实登录及实际主体为预定本地 root，performance_schema.threads 本会话 CONNECTION_TYPE 为 Socket，版本 8.4.6，实际 UUID、DATABASE() 与 C# 预期值匹配；与新站点固定名不同。第二条仅查线程、活动事务、复制和事件元数据。排除本连接和名为 thread/sql/event_scheduler 的调度线程后，非空 PROCESSLIST_ID 的 FOREGROUND 计数 **1**。没有采集该线程的具体身份、连接类型、命令或来源。原健康检查使用 TCP mysqladmin ping，不能凭计数认定该线程为健康检查，也不能排除其他内部线程或短连接，因此保守中止。其他 INNODB_TRX 计数 0；复制连接配置、连接状态、应用状态及非 OFFLINE 组成员各 0；event_scheduler ON，启用事件 0。该时点未见其他活动 InnoDB 事务，不证明启动全程无写入。未执行第二批统计、未用其他账号补查。
- 14:29:16 D stop --timeout -1 I 正常停回，避免隐式强杀。复核原 ID exited，退出码 0，OOMKilled=false，活动映射消失，3307 无可见连接，原卷仍由 I 挂载、网络归属未变且无活动端点。启动至停回核验完成共 **6.63 秒**。未启停应用，未更改权限、配置或网络，未读取业务记录、导出、迁移或进行 B/C 操作。

### 风险、预算与交接

源库名已确认与目标不符，后续须先由 PM 重审目标命名与依赖，不能自动改名。新 UUID、C# Host 与授权、Python 多目标、通配与未知线程风险仍在。未得到非系统库数量、大小写冲突、引擎、容量、索引、对象和跨库引用、字符集、时区与 GTID 的本轮数据。不能把旧表数、镜像大小或本次秒级停启当成迁移量和吞吐。AC01 尚缺证，本次单次授权已用完。

仍按前文条件预算，正常完成 45–85 分钟加每 GiB 10–25 分钟，另留至少 30 分钟回退。假设不超过 1、5、10 GiB 三档上限分别预约 150、240、375 分钟，暂停起最迟第 120、210、345 分钟中止，预计剩余时间不足即提前中止。当前不能选档或承诺窗口。备份和恢复吞吐、逐表核对与 QA 放行未实测。仅在证明无新写入且另获授权时才允许回退，可能已写须冻结并另批核账。

复核定位：check.py 第 46–69 行核资源与客户端，第 70–78 行为身份与异常查询，第 79–94 行为未执行的统计，第 95–117 行组合事务、执行和阻断，第 122–168 行为启动与停回。window.jsonl 第 1–3 行记录启动前、运行和就绪，第 4–5 行记录身份及异常计数，第 6 行为停回，第 7 行为停回后报告的首批阻断。未单独分类健康检查，无法证明该线程是否为应用。
DEV 自检：shasum -a 256 T/check.py T/window.jsonl 均成功，分别为 d26361d0554748eefb9c160907f36c94ff9c84cb27dc983bc841e43afaeb5932、b679568ee197c7dcf0c80737435b956cd31c50fedd80c1abf1c1e1336f048a0d。git diff --no-index --check /dev/null tasks.md 无空白诊断（差异码 1），本地链接目标 test -f 通过。fresh-context Verification 仅审正式记录、T 下脚本与脱敏证据，禁止再启动、连接或运行现场流程。保持原库停止。

临时资源：现场启动已正常停回，无新增容器、卷或网络。保留 .local/ARCH-PW-011/r3/check.py 和 window.jsonl 供独立复核并防重复执行；验收后确认必要证据持久化且无依赖时定向清退。协调方资源另计。

## r4 A · 仅离线工具交接

2026-12-27，正式工作树延续上文基线。依据 [r4 §9.4](spec.md#health-review)「可以，那你直接通知一下总部署会话吧，批准 ARCH-PW-011 r4，按你的建议推进，优先保留原库名，控制测试范围，不要再扩大了。尽快完成只读预检，给出迁移方案和预计停机时间，暂不执行迁移。」当前仅授权离线开发和独立复核，spec SHA-256 为 65903e598a52fc0e97e9db2713ba5446bd2731c9a1eb38320729e9bd459d80bb。r3 交接原 SHA-256 为 bd3d6195cf6e3a0b8a2a567f7651fdc4e0715d08b72d9bc935b59c10e41256ad。本轮正式变更仅本文件头和本节。未调用 Docker、SQL、现场进程或端口核查、真实配置、凭据及应用。没有再次启动原库。QA4 旧线程仍无法归因。

### F-R3-QA4-01 的离线处理

T 为 .local/ARCH-PW-011/r4。T/review.py 复用 r3 非秘密源码中的身份、挂载和统计逻辑，独立文件，无参仅显示说明，未接通现场 CLI。T/cases.py 只输入合成记录，阻止子进程调用，共用同一判定与窗口控制函数。

- 第 244–339 行。预定严格比较健康检查命令模板及方式、正常间隔 10 秒、超时 5 秒、10 次重试、启动期 30 秒、启动间隔 5 秒（缺省或零按引擎默认），不输出命令和探针内容。以同一引擎时间校核单调时钟、启动时刻和重启计数。仅剥离可证实完全早于本轮启动的历史前缀。首个成功 End 严格早于首批前界，首批后界须在 End 加 4.75 秒前且严格早于连续下一探针真实 Start。自 End 最多 17 秒，丢失、失败、交叠、跨界、时钟异常均停回。只证明该采样间隙，不能排除其他瞬时连接。
- 第 103–155 行。按引擎线程名、类型、相对会话 ID、传输、账户和来源类别、命令联合分类，不按 ID 是否为空过滤。精确识别自身 Socket、无客户端特征的限定后台类别、与 ON 一致的内部调度器。另按协调方核对的 MySQL 8.4.6 源码，thread/sql/compress_gtid_table 只允许单个 FOREGROUND、其他 ID、无传输／账号／来源、Daemon 的组合。内部活动仍可能落盘，不能追认 r3 线程。未识别或字段矛盾一律阻断，不减一、不豁免探针。
- 第 166–242 行。每批仅一条容器内 root localhost Socket 短连接，禁自动重连。显式只读事务内核主体、版本、UUID、源库、线程、其他事务、复制及启用事件。第二批复核结果由控制端确认，才在该进程同一连接内发统计，固定分隔符按条核对，异常回滚退出。第 340 行起预留一次启动、finally 正常停回及原卷、退出、端口核实。就绪上限 90 秒，单连接控制 50 秒内，查询不晚于第 165 秒，整体第 299 秒前收尾，失败不得重试。
- 第 156–189 行。仅评估非系统库数、保守 ASCII 子集、小写兼容、下划线授权转义、库名与表视图折叠冲突、引擎、容量及依赖标志。名称风险保留统计并阻塞迁移。原名合规、唯一、无冲突且依赖可核时优先保留。另批适配管理器首建锁定名称，旧登记及默认值不变，核全生命周期与授权覆盖。不要改登记、另建旁库或全文替换备份。两路线均需核新 UUID、C# TLS/Host/权限和 Python 观测等绑定。

### DEV 自检、限制和资源

从 T 执行 ../../../platform-world/backend-python/.venv/bin/python -IBS review.py 退出 0，仅帮助；同解释器 -IBS cases.py 退出 0，最终 64 项断言通过。覆盖定义偏差、滚动旧日志、边界相等／缺失／跨界、时钟、成功与失败探针、内部线程及矛盾字段、同来源伪装、并发、无会话 ID、第二批新接入、复制与活动、分隔符、异常停回、超时、名称及折叠。正例一次统计，安全反例在相应门限中止，停回失败不重试。仅合成验证，未验证真实 Docker 模板、线程呈现、SQL 解析、管道交互、实际时间、停回或故障恢复。未知类别会保守阻断。未获得新容量或吞吐，沿用 r1 假设和 r3 条件预算，1／5／10 GiB 上界分别预留 150／240／375 分钟，含至少 30 分钟回退，当前无法选档。待离线复核后另批现场窗口；B、C、管理器变更及迁移均未批准。

shasum -a 256 成功，review.py 为 4787721866bc6049009fa61e1cef1775daf972f57ab4302f769c9c59844d15f7，cases.py 为 2af8569dc1174a880ca5783ffcc4391eadf76ece6146efc75dcd839b6f96b387。两脚本和 tasks.md 各 git diff --no-index --check /dev/null <文件> 无空白诊断，新增差异码 1。交独立 Verification 仅审离线代码、合成用例与记录，不执行现场函数。保留上述 T 下两个非秘密文件供复核及可能另批的窗口使用，r3 脚本和脱敏证据原样保留；验收且证据归档、确认无依赖后定向清退。本轮无其他临时资源。

## r4 A §9.5 · 启动前失败，未进入现场窗口

Human Owner 原话「批准 ARCH-PW-011 r4 A 现场只读窗口一次，按 §9 执行并停回」。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377。调用前 shasum -a 256 核对 [spec](spec.md) 为 0d193acf83d350ebd4527447d63cf772397a394c34dd4f475eae313e9dd055ab，[QA5](checklist.md) 为 62720dfdeda620977fd95f774651e5a45a9eefa51b69a3f0930a775fe33a3b4a，前次 tasks.md 为 e3d88176ea1a106bfce3e9d2f467c88c345392bacb6d968bad8b13d73e5d30c8。本次仅更新本文件交接头和本节，未改已审脚本。

- 2026-12-27 15:02:09 +08:00，仓根 umask 077，platform-world/backend-python/.venv/bin/python -IBS 在内存以 hashlib.sha256 核对 .local/ARCH-PW-011/r4/review.py 与 QA5 一致后，经 runpy.run_path 取 approved_window 调用一次。进程退出 1，唯一脱敏输出为 `{"at": "2026-12-27T15:02:09+08:00", "interrupted": true, "last_phase": "pre", "kind": "TypeError"}`。未重试。
- 第 371–380 行在 prepare 之前调用 Path.open('x', opener=...)。同一解释器 inspect.signature(Path.open) 退出 0，参数为 self、mode、buffering、encoding、errors、newline，不支持 opener。Path.exists 核对 window.jsonl 为 False。调用后 shasum -a 256 脚本仍为 4787721866bc6049009fa61e1cef1775daf972f57ab4302f769c9c59844d15f7。此前合成测试未覆盖独占创建日志的真实入口，这是 Development 缺陷。
- 未进入 prepare 或 window，未调用 Docker、启动或停止容器、读取现场配置、连接数据库或执行 SQL。没有本次启动需要停回，也未重新核验当前容器状态、映射或原卷。上次已停回证据限 r3。没有新增探针边界、线程分类、容量或名称兼容性结果。
- 解除条件为另行安排离线修复并覆盖独占创建、权限和重复拒绝，复核新摘要后再按明确授权处置。当前不重试。优先保留原名仍需判定冲突并另批管理器全生命周期适配、应用 UUID 和授权变更。无依据选定容量档，仍沿用上文 1／5／10 GiB 条件预约 150／240／375 分钟，含至少 30 分钟回退。未知写入不得直接回切。管理器、B、C 及迁移未执行。

DEV 自检：git diff --no-index --check /dev/null tasks.md 无空白诊断，新增差异码 1，test -f spec.md 和 test -f checklist.md 均 0。交独立 Verification 仅离线复核本次失败，不调用现场入口。无新增临时资源；r3 旧记录和 r4 两脚本仍保留供审计，验收后确认已归档且无依赖再定向清退。

## r4 A · F-R4-QA6-01 入口离线返工

按 [QA6](checklist.md) 返工，保留前节失败事实和旧摘要。正式树仅更新本文件头和本节。T 为 .local/ARCH-PW-011/r4。T/review.py 第 379 行仅改用内置 open 接收 pathlib 路径、独占 x 和 0600 opener。新增 T/entry.py，从相同 approved_window 入口进入临时目录，替换 prepare、Docker、外部命令、客户端连接和资源核验，禁止真实子进程和用户目录访问。以模拟时钟及引擎返回格式经过真实探针解析和窗口控制。无现场操作，不沿用 §9.5 授权。

DEV 自检：T 内运行 ../../../platform-world/backend-python/.venv/bin/python -IBS entry.py。调试期三次退出 1，修正模拟时钟步进和将探针 ExitCode 错当容器退出码的模拟分派，最终退出 0。两批成功和第二批模拟失败均恰好一次启动、一次停回并核验，模拟日志实测 0600，重复入口拒绝且原内容不变。同解释器 -IBS cases.py 退出 0，原 64 项通过，未扩大矩阵。test ! -e window.jsonl 退出 0。review.py、entry.py 和 tasks.md 各 git diff --no-index --check /dev/null <文件> 无空白诊断（差异码 1）。

shasum -a 256 成功。review.py 新摘要 df085adfe7899a07ce807158c38b9e2fe50094e6cbeeadff45ca33527f341ac5，entry.py 为 254b299a05b0757a5d58bd20bc23a2ad3dca9825ace2abe3e178da2d4916f33f，cases.py 保持 2af8569dc1174a880ca5783ffcc4391eadf76ece6146efc75dcd839b6f96b387。交独立 Verification 仅离线复核。未验证真实适配器、容量或原名兼容性，现场须另批。合成临时子目录及日志已自动回收，保留 T 下三脚本及 r3 既有证据，验收归档确认无依赖后定向清退。

## r4 A §9.6 · 修复版现场补检完成，原库已停回

2026-12-27 上海时间，Human Owner 新授权「批准 r4 A 修复版现场补检一次，按 §9 执行并停回」。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交。调用前 shasum -a 256 核 [规格](spec.md) a43c079326c73301035ceccfd51907e3b211556cf7fa6390b3dc804608242b0e、[QA7](checklist.md) b5274994704db3cc37690b8d472fd4ad9f53ed9267a8626628ce9f3dc268d256、前次 tasks.md b877495f0e618865bd27cb80112179c42a8ba53170c98e50de645478516fd83a，退出 0。仅更新本文件交接头和本节，旧记录保留。

### 一次调用及收尾

仓根 umask 077，platform-world/backend-python/.venv/bin/python -IBS 以内存 hashlib.sha256 核对 T/review.py（T 为 .local/ARCH-PW-011/r4）等于 df085adfe7899a07ce807158c38b9e2fe50094e6cbeeadff45ca33527f341ac5 后经 runpy.run_path 仅调用一次 approved_window，返回 True，退出 0。未改脚本、未重试。T/window.jsonl 为独占创建的脱敏结果，SHA-256 3542cbfda2219a42552c02a321ea6058ad174be2647ab007013bbd8c137fb9f3，事后核此文件及脚本摘要退出 0。

- 第 1–2 行。15:08:59 预检，D、I 沿用 r1 原本机引擎及完整容器 ID。定向核镜像、项目、原卷及网络独占、初始 exited、发布配置、相关端口和已知客户端。实际回环 TCP 前台探针模板和有效参数匹配。D start I 一次，15:09:00 核运行身份和两项 3307 通配映射。
- 第 3–8 行。按引擎启动时刻计秒，首次成功探针 5.056847461–5.104559044，第一批时钟上下界 5.319006294–5.460403628，连续下一成功探针 15.105941216–15.149434382，观察结束 15.366060382。严格分离，首批上界距前探针结束约 0.356 秒，后探针取证距前次结束约 10.262 秒，均在限时内。
- 两批分别经 D exec -i I 在容器内用已注入 root 经 localhost Unix Socket，禁重连。显式只读事务，核本地登录及实际主体、8.4.6、原 UUID 和源库名与专用预期一致，均回滚断开。各批后台 34、调度器 1、专用 GTID 内部线程 1、本连接 1、未知 0。其他 InnoDB 活动事务、复制检查项及启用事件均 0，调度器 ON。第二批仅通过复核后才在该连接发送统计。当前 GTID 内部线程不能用于追认 r3 线程。快照不能证明全程没有短连接、恢复或其他写入。
- 第 10 行。15:09:17 通过 D stop --timeout -1 I 正常停回及脚本第 395–402 行核验，原 ID exited、退出码 0、无 OOM、映射解除、3307 无可见连接，原卷、原网络及独占归属仍在。从启动指令至核验完成 **16.639 秒**。未启动应用、读取业务行、备份、变更账号权限或配置、迁移或切换。

### 第 9 行统计和保留原名建议

1 个非系统库，77 张基表均 InnoDB，估计 5,550 行，数据 5,292,032 字节、索引 2,686,976 字节，合计 7,979,008 字节（7.609375 MiB）。最大单表含索引 4,505,600 字节，约占 56.5%。两个估算缺项计数均 0。不是精确行数、备份大小或卷占用。34 个外键，入向及出向跨库外键均 0，视图、视图跨库引用、例程和事件均 0，触发器 3。

源 lower_case_table_names、lower_case_file_system 均 0，目标新 bind 为模式 1。服务及库默认 utf8mb4 / utf8mb4_0900_ai_ci。全局和会话 SQL 模式相同，含 ONLY_FULL_GROUP_BY、STRICT_TRANS_TABLES、NO_ZERO_IN_DATE、NO_ZERO_DATE、ERROR_FOR_DIVISION_BY_ZERO、NO_ENGINE_SUBSTITUTION。全局与会话时区 SYSTEM，采样偏移 +28,800 秒，不能证明历史时间语义。GTID OFF。

**优先评估保留原名，尚不能直接采用。** 原名与固定名不同，符合保守小写子集、非系统名，库名及表／视图折叠冲突各 0。含下划线，库级授权须按实际通配语义转义并复核唯一覆盖。第 156–163 行因 3 个触发器未排除正文依赖，name_candidate=false，migration_allowed=false。另批核其定义者、限定引用、执行顺序及最小权限，核大小写敏感的应用原生 SQL。不能推断已有跨库写入。另批适配管理器首建选名并冻结，保留默认值和旧登记，各生命周期入口核登记与容器，运行时复核 SQL。两路线均须处理新 UUID、C# Host/TLS/权限、Python 生效目标及各模块绑定，查清自动写者和通配端口使用方。不能手改登记或直接替换备份文本。

[BE-025 记录](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 第 236 行及 [a1c307f8d2e4 源码](../../backend-python/alembic/versions/20261124_1000_a1c307f8d2e4_acquisition_table_names.py) 第 24–51 行仅提供历史线索，涉及采集历史保护及同库事件写入。本次未查实际定义和 DEFINER。建议在未来已批窗口先核实际定义、定义者及依赖，符合预期后先导入数据再装回触发器并比对，避免恢复被拒或重复生成事件。本轮不额外启库。
### 停机预算与边界

同一项目解释器离线算术复核退出 0。按 r1 公式 S≈0.007431 GiB，正常约 **45–86 分钟**（45.07–85.19 向外取整），包括暂停和排空、备份、停旧建新、逻辑恢复、逐表核验、重启、人工 QA/放行及恢复客户端。前提是管理器和绑定已提前适配，触发器已确认，镜像、密钥、备份保管和值守安排齐备。吞吐、加解密、逐对象比对及实际放行等待未实测。小库以固定步骤为主，16.639 秒不能外推迁移耗时。

沿用 ≤1 GiB 档，建议预约 **150 分钟**，从暂停起最迟第 120 分钟中止，至少留 30 分钟正常回退，预计来不及即提前中止。原卷保留，按旧公式额外同盘空间约 10.05 GiB，建议预留至少 11 GiB 并重核各介质与 VM 余量。无新写入且已授权时才可停新启旧；可能已写则冻结、保全、另批对账。B/C、管理器和实际应用改动仍未获批。

DEV 自检：git diff --no-index --check /dev/null tasks.md 无空白诊断（差异码 1）；test -f spec.md 与 test -f checklist.md 均 0。交独立 Verification 仅审脚本及脱敏日志，禁止再次启动或连接。本次已正常停回，无新容器、卷或网络。保留 T/window.jsonl 供审计及防重复，T 下三脚本与 r3 旧证据同前，验收后确认已持久化且无依赖再定向清退。

<a id="r5-offline"></a>

## r5 A · 保留原名的离线准备

[§10.5](spec.md) 批准原话「批准 ARCH-PW-011 r5，按你的建议先做 A 阶段离线准备，控制测试范围。现有的 database-only 暂时不要动，先不执行迁移。」**建议保留原名，暂缓维护窗口。** r4 与 [QA8](checklist.md) 只证明当次停回和上文统计。原名符合小写规则，无折叠冲突。[012 终验](../ARCH-PW-012-database-only-name-selection/checklist.md) 与 [管理器](../../deployment/database-only.mjs) 已覆盖首建选名及登记一致性，取代上文“待开发选名”。实际同名首建与恢复仍未证实。AC01 未闭合。

### Owner 待定与开窗前置条件

- **首接建议**。按历史 5190 → 18108 → 3307 和原 UUID 匹配证据，建议另批适配后的本机 C# 为 C 阶段唯一首接端，由 Owner 指定使用人、历史样本及所需动作。B 由独立受限只读身份验数，不启动业务应用。C# 未就绪则延期，不自动换 Python。
- **另批最小适配**。[SharedDevStartup](../../backend-csharp/Configuration/SharedDevStartup.cs) 与 [SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 需使本地模式能显式绑定批准的账号来源，按服务端实见 Host 核验，不能由宿主回环推断。同步改逐连接 Verify 和 [LocalQuerySettings.Verify](../../backend-csharp/Configuration/LocalQuerySettings.cs) 的重复授权检查。现状要求 Host 为 %、USAGE 加单库 ALL，预检事务只读仍有 DDL 权。建议统一按只读 SELECT 或获准日常 DML 精确核权，拒绝额外授权、角色和转授权。partial_revokes=0 时库级授权逐个转义下划线，连接库名不转义。保留非 root、回环 3307、TLS Required 和 cipher、严格模式、上海偏移及会话状态检查。Runtime 的 CA、VerifyFull 和来源策略不能直接替代。
- **绑定清单**。切换前私下封存原应用版本、专用配置、驱动凭据引用、账号来源、库名、UUID、观测目录及权限版本。新配置逐一绑定目标实际 UUID，复核观测目录和角色。SharedDatabase.Bind 将 UUID 和库名纳入用户绑定，切换或退回均需重新登录。Python 静态目标不同，保持断开。若确认存在实际使用方，另核 [settings](../../backend-python/settings.py) 的进程覆盖、测试开关、原生 SQL 和限定名，分别核 [观测](../../backend-python/app/equipment_observation/services/guard.py) 的文件或内联目标、[集成](../../backend-python/common/integration/storage.py) 的采用记录及版本、[PLC](../../backend-python/app/plc_facts/crud/sync_v2_maintenance.py) 的目标。经批准成套重绑或恢复原件，禁止仅替换全局 UUID。
- **责任和隔离**。Owner 指定冻结负责人、DBA、放行和回退责任人、备份及独立密钥保管人、保留期。盘点前后端、直库工具、采集与报表、定时任务、登录自启、连接池、远端及容器调用者，逐项确认停写与防拉起。存在回环不可达的依赖先停。窗口前须证明对 Docker 实际 IPv4/IPv6 转发、宿主和容器直连均有效的隔离，保留本地管理及原探针通道；空闲端口不足为证。指定工作树外受限加密介质，分开保管恢复密钥，核余量、可解密读取和保留清单，原容器、卷、网络和配置不得清退。

### 另批 §10.3 后的核对卡

先核原实例仍停及独占，按 §9 复核启动、来源、写者和探针。复核表名／别名从模式 0 到 1 的语义、跨库引用、时间列与历史时区。对照 [a1c307f8d2e4](../../backend-python/alembic/versions/20261124_1000_a1c307f8d2e4_acquisition_table_names.py) 逐项比对实际历史表（含旧表名差异）、顺序、正文、DEFINER、创建 SQL 模式、字符集及排序规则。下表是源码预期，r4 只核到数量。

| 触发器 | 时机及必须保留的行为 |
| --- | --- |
| acq006_history_append | AFTER INSERT 校验追加序号、内容摘要、流位置和激活状态，通过后写同库事件 |
| acq006_history_immutable | BEFORE UPDATE 拒绝修改 |
| acq006_history_expiry | BEFORE DELETE 仅允许清理标识匹配、已到期且激活就绪的记录 |

建议 DBA 映射至锁定专用定义者，与应用和恢复账号分离。按实际正文核历史表 SELECT/TRIGGER、流表与激活表 SELECT、事件表 INSERT。另核创建者 TRIGGER、指定其他定义者的资格与 binlog 限制。差异未解释、需改全局策略、未知写者或授权不全均正常停回，不等待扩权。

1. **导出候选**。先核实 8.4.6 客户端版本、选项支持及默认组合。仅指定单业务库，不带建库、账号或系统对象。冻结写入及 DDL 贯穿两份导出和基线，单独快照不能保证跨文件同一时点。共用 `--single-transaction`、`--skip-lock-tables`、`--skip-triggers`、`--set-gtid-purged=OFF`、`--no-tablespaces`。结构用 `--no-data`、`--skip-add-drop-table`，数据用 `--no-create-info`、`--hex-blob`、`--skip-add-locks`、`--skip-disable-keys`。另存三份完整触发器定义。核有效选项、时区转换、产物语句边界、退出状态、摘要、对象清单和解密可读性，异常不进入恢复。
2. **同名恢复**。正常停旧并核释放，按 012 在新站点首建 bind，私下明确原名，拒绝默认名回退。[健康检查](../../deployment/docker-compose.database-only.bind.yml) 与管理器显式 socket 和 [旧客户端 2047](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 的调用组合不同，首次失败保留现场，不跳检。核回环、独占挂载、模式 1、上海偏移、库默认值、空库和新 UUID 登记；每段复核目标 ID 与 UUID。先结构、后数据，核外键后按审定顺序装回触发器，避免拒绝历史记录或重复生成事件。禁忽略错误、替换全文、重放旧 root、初始化或迁移代替恢复。撤销临时权。
3. **比对和回退**。逐表比定义、索引、自增、迁移记录、精确行数和按稳定唯一键排序、区分 NULL、二进制、数值及时间精度的分段摘要；无稳定键先审确定性方法。逐外键查孤儿，复核触发器及有效权限。目标停启一次再核身份和同一获准历史样本的关联、状态、数量、上海时间，未写测不证明触发成功。沿用 45–86 分钟条件估算，预约 150 分钟，第 120 分钟前决定中止，留至少 30 分钟及额外 11 GiB 空间，未实测吞吐。失败先回到停机状态。仅证实无新写入且另批恢复服务时才停新、还原整套旧绑定、启原 ID 并核旧 UUID 和样本。已写或未知则冻结保全另批对账。

### DEV 自检和交接

正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377。shasum -a 256 核 spec 28986a05ebfb4136278c631a51afc36754e2c27d4abd1946007fd87090b5dc93、旧 tasks 6842530f2ac7850c2b14630b5b6856defd8962c945b67af4b8925c16560c88a9、QA8 9f861280ad2e1ddac64142b08a52b9524031e6c0f7ba5a0615a8e99eb258234b。仅 cat、sed、rg 静态核对公开源码与记录。新增节链接核验退出 0，git diff --no-index --check /dev/null tasks.md 无空白诊断（差异码 1）。仅改本文件头和本节。未联网、未运行应用测试或接触现场，选项仅作候选，未验证真实客户端。交独立 Verification 离线复核。§10.3、B/C 未批准。本轮无临时资源。

<a id="r5-offline-update"></a>

## r5 A · QA9 补充与共库使用方更新

保留[首次交接](#r5-offline)。本节取代其中 Python 待确认和 C# 优先首接的建议。用户原话「python-ts C#-js 两个源码版本都会用这个库。如果本地的prod版本也会用。」**两套 Mac 宿主源码都纳入同一库计划，首接顺序待 Owner 指定。** 历史 Python 静态目标不同是待核差异。前端只经对应后端访问；[Docker Dev](../../deployment/README.zh-CN.md) 两组合用内置库，不纳入此次宿主切换。

### F-R5-QA9-01 · 先判断触发器能否恢复

- **实际参数**。[独立库入口](../../deployment/database-only.mjs) 第 188 行调用 [mysqlCommand(false,true)](../../deployment/bind.mjs)，仅增加表名模式 1；Dev 的禁用 binlog 和 TLS 文件参数不随之传入。独立库身份检查不查 binlog。[初始化助手](../../deployment/init-db.mjs) 第 112 行要求 log_bin=0 或 log_bin_trust_function_creators=1，仅说明助手的门槛。源 GTID OFF 也不能证明目标 binlog 关闭。
- **未来目标实核**。DBA 分别核实际版本、两个变量、创建主体在历史表的 TRIGGER 权限、为其他既存主体指定 DEFINER 的资格及目标账户保护限制。即使满足助手条件，仍须证明创建与指定资格。若 binlog 开且信任关闭，须先证实已批准的创建者满足额外权限要求；未证实、需扩权或改全局策略即停。不得套用 Dev 参数、运行初始化助手或照搬[外部库参考](../../deployment/windows/external.zh-CN.md)第 140 行的全局修改。第 177–192 行以迁移账号兼定义者为前提，本案另核锁定专用定义者实际存在、三项映射及运行有效权（历史表 SELECT/TRIGGER，激活和流表 SELECT，事件表 INSERT），不能用锁定代替授权或把创建者临时权留给应用。创建后复核实际 DEFINER、定义、顺序、授权，再撤临时权，运行权保留。未写测不宣称触发有效。
- **导出差异**。[Windows 备份实现](../../deployment/windows/backup.mjs) 第 52–61 行静态印证单库、utf8mb4、single-transaction、hex-blob、no-tablespaces 和 set-gtid-purged=OFF 的组合；它还删建临时账号、调整授权并显式带 triggers，不能运行或直接沿用。按 [§10.3](spec.md) 将默认可能带出的触发器在结构、数据两份中均显式 skip-triggers，三份完整定义另存。前节 no-data 与 no-create-info 分段、skip-lock-tables、skip-add-drop-table、skip-add-locks、skip-disable-keys 是方案候选，旧实现未印证。另批后核 8.4.6 实际客户端、默认选项组与显式参数顺序、字符集和时区处理、产物中无建删库、意外 DROP、锁表、授权或全局 GTID 操作。无法证明有效组合、出现对象漂移或需试错即停。单事务不能跨两份文件共享快照，持续冻结仍必需。

### 三类接入清单

| 使用方 | 另批后切换前核对及回退材料 |
| --- | --- |
| Mac Python–TS | 核宿主 .env 与导出环境覆盖、实际主库和测试开关、驱动 TLS、服务端所见来源与最小权限。旧静态目标不得直接覆盖。按实际启用项同步核观测、集成采用和 PLC 的 schema、UUID、权限与版本。封存原环境、配置引用及各模块绑定，回退整套恢复，原本指向其他库的端保持断开至另核。 |
| Mac C#–JS | 核 SharedDev 专用配置、回环 3307、服务端 Host、TLS、目标 UUID 与观测目录，沿用前节两个校验点和受限授权适配前提。封存旧版本和绑定，回退复核旧 UUID 后重新登录，禁止放宽至 % 和单库 ALL 来通过检查。 |
| 条件性本地 Prod | 先确认是否启用、宿主或容器、后端组合、启动覆盖和凭据来源。现行文档将生产与源码库分开，若需合并使用先另审隔离、权限、数据归属及网络。宿主版也须核实际端点和独立生产身份。容器内回环指向容器自身。[Python 生产基础文件](../../deployment/python-typescript/docker-compose.prod.yml) 挂载 PW_ENV_FILE，配置 host.docker.internal 网关和 unless-stopped；[内网覆盖](../../deployment/docker-compose.app-private.yml) 清空 extra_hosts 并加入外部 PW_DB_NETWORK。[C# 生产文件](../../deployment/csharp-javascript/docker-compose.prod.yml) 直接加入该外部网络，挂载只读 Runtime 配置，另核 [Runtime](../../backend-csharp/Configuration/RuntimeStartup.cs) 的来源、CA、VerifyFull 主机名、UUID 和权限档。均未证明能达宿主回环。保留原生产配置、网络登记、证书和绑定，未经另批不接入、不改网。 |

窗口前将以上各端及代理、任务、连接池、自动恢复全部列入冻结并逐项确认。仅 C 获批后按 Owner 顺序一次开一端，重新登录，用同一获批历史键比对关联、状态、数量和上海时间，同时核新 UUID、有效权限及可能写入起点，分别记录差异。不得双写或换端补写，新增持久化互验另批、分样本。失败按 §10.4 先隔离停回；仅确认无新增写入且另获恢复授权才按端还原原绑定，结果不明先对账。AC01 仍缺现场证据，§10.3 未批准。

DEV 自检：原 tasks SHA-256 d493e4486de12478ef48099d07b764aaf121bca3a69f24401776b3d4b28798b4，QA9 最终 80256fa15ab3e2c06aa15dff8bcb93cb0ef3725c8becd9e3f9a59c9ea5f528b8，spec 与上次一致。仅改本文件交接头和本节。cat、rg、sed、shasum 静态核对；新增链接检查退出 0，git diff --no-index --check /dev/null tasks.md 无空白诊断（差异码 1）。交独立 Verification 仅静态复核。未联网、接触现场、调用部署工具或新增测试。无临时资源。

<a id="r5-config-selection"></a>

## r5 A · 按生效配置确定迁移影响范围

用户最新指示「可以，那你直接通知一下总部署会话吧。源码和 Prod 都是按配置连接数据库，没有外置库才用本地的 database-only。不要把 Prod 共库作为这次迁移的前置条件，按你的建议继续推进，控制好范围，暂不执行迁移。」

本节取代[前次补充](#r5-offline-update)中两套源码默认共库、全部客户端一并冻结及必须先评估 Prod 共库的推断。Python–TS、C#–JS 宿主源码及 Prod 各按生效配置选库，有外置库用外置库，无外置库才显式选本地 database-only。连接失败不自动切库。这是部署选库原则，各入口仍受自身约束；C# LocalBusinessDevelopment 仅接受 127.0.0.1:3307，Runtime 另核来源、CA 和主机名。Docker Dev 内置库不变。Prod 共库方案、网络改造和联调均不作为前置条件。

- **影响范围**。只对实际依赖原库的客户端及其后台写者核停写、重连、权限、绑定和回退。已确认使用其他库者保持原配置，不随迁移停启。未知项列待核，无法排除原库写者时不开窗。历史 C# 专用配置曾与原库名、UUID 匹配，Python 静态目标曾不同，均不能证明当前选择。Prod 未确认依赖，不预设接入或首接端。
- **最小下一步**。先由 Owner 确认哪些端仍选本地、其中哪一端拟首接及必要权限。若本地 C# 需接入，另批协调 SharedDatabase.Verify 与 LocalQuerySettings.Verify 的来源及单库权限校验，不能靠放宽至 % 和 ALL 通过。实际接入端须核新 UUID、观测及模块绑定、凭据和重新登录，保留原绑定。三项触发器仍须在另批窗口核实际定义、定义者及有效权限。失败先停回；仅确认无新写入且另获授权才恢复旧绑定与服务，写入不明则冻结对账。

DEV 自检：仅改交接头及本节，静态核对摘要、历史正文、锚点和空白。未改代码、运行测试或接触现场。[§10.2](spec.md) 离线范围不变，AC01 仍待证，§10.3 未批准。交独立 Verification 静态复核。无新增临时资源。

<a id="r6-offline"></a>

## r6 · 同名迁移命令与值守清单（仅供审阅）

[§11.5](spec.md#short-window-review) 批准原话「批准 ARCH-PW-011 r6，按你的建议先离线准备迁移命令和检查清单，控制好范围。现有的 database-only 先不要动，准备好后给我看看，等我单独批准后再迁移。」

**AC01 仍受阻。以下均未执行。** 只准备原名、3307、单个新 bind 的路径。以 [QA8–11](checklist.md#r5-config-qa) 的历史证据为起点。实际使用方按生效配置认定，不预设首接端，不动外置库或 Docker Dev。按 [013 r4](../ARCH-PW-013-csharp-local-db-binding/checklist.md) 更新前文旧限制，源码 C# 已可配置目标，不要求固定 % 和单库 ALL。014/015 与 Prod 共库、改网均非前置项。

### Owner 开窗前确认单

- [ ] 另批一次 A 现场收尾及 AC01 全通过后继续 B，覆盖必要私有字段、隔离、一次启动与条件停回、源内现有 root Socket、预审查询与导出、历史样本、目标管理器及引擎归属检查和自清探针、目标 DBA 建号授权和恢复、只读验证及停启。明确连续窗口和每步超时，旧 r4 五分钟授权已耗尽。C、改真实应用配置、恢复旧服务均不在其中。
- [ ] 指定值守、DBA、备份及独立密钥保管人、QA、回退负责人和保留期。列出实际依赖、重连来源、旧绑定封存位置、拟首端及一组已有计划和关联报工的任务键、数量字段与预期值。不明依赖、仍在运行或需要非回环访问就延期。
- [ ] 私下锁定下表参数、命令版本与 SHA-256，核对分阶段放行、错误阻断、写者监控、加密介质和恢复路径。原 r4 工具会自行停回，不能直接承担连续窗口。无法落实这些控制就不开窗。

| 私下输入 | 核对来源和边界 |
| --- | --- |
| SRC、VOL、NET、OLD、DB | 本文首节原完整 ID、卷、网络，另据受信记录取源 UUID 和原库名。仅允许管理器的非系统小写子集，原样传库名。 |
| DST、NEW | 仅首建成功后从新随机项目实际容器取完整 ID，交叉核登记及 SQL UUID，与源各异。不得从端口反推。 |
| V、PART、OPTIONS | 仓外新建的独占加密备份卷内空目录、固定文件名、下列两组参数之一。禁链接、覆盖和明文落到其他介质。 |
| DEF、RO、KEY、SAMPLE_JSON_PATH | 已审的锁定定义者、来源受限非 root 只读验证身份、历史键及实际数量 JSON 路径。映射及授予清单分开保管。 |

以下是**分段模板**，每阶段须由值守方按独立条件放行。尖括号为未填参数，SQL 标识符只用核过的 ASCII 字母数字下划线并加反引号，值走绑定或受审字面量。禁 eval、整段粘贴、历史、录屏、跟踪和原始输出入日志。Shell 用私有 Bash，启用 pipefail、noclobber、umask 077。D 表示 `docker --context desktop-linux` 命令前缀，非现成工具。每段在独立进程使用 `: "${R6_WINDOW:?未获本阶段授权}"` 并核对阶段与审批单，缺参拒绝。SQL 仅经核定完整 ID 的容器本地 Socket，禁重连、出错继续及 TCP 回退。出现非零退出、截断、身份变化、隔离失效或超时，立即转末节，禁止试错。

**唯一退出码例外，优先于上条。** 启源前、停回、释放及复用端口时，以下 lsof 命令单独取原始退出码。仅本机该版本已确认 1 表示无匹配、标准输出及错误均空、权限和可见性完整，且引擎侧核实无活动发布时，才将这次 1 记为无匹配。命中（含退出 0）、失败、诊断、部分可见或不明确均阻断，不能统一吞掉 1。

**按批核诊断。** 原生 mysql 用 `--batch --show-warnings --skip-reconnect`，禁 force。SQL 错误终止当前批。Warning 不保证打断批内后续语句，发现即禁止下一阶段，按可能部分提交处理。私下核完整 stdout、stderr、退出码及预期结果边界。只接受预审到具体阶段、代码和含义的普通 Note，默认无例外。未知诊断、截断、缺失或多余结果均停。诊断和结束标志不得计入摘要，交接只留脱敏类别、代码及数量。只读批、生成查询和绑定样本同样核结果与诊断，A 的两批及第二批同连接复核仍须分步放行。

### A · 一次启源，核定冻结点

1. T0 开始核现场。复核本地 desktop-linux 端点、Node 22.19.0、Compose 2.24.4+ 或 v5、缓存 mysql:8.4.6 linux/arm64 原摘要、8.4.6 客户端选项、介质与 Docker VM 余量（总增量至少 11 GiB，分盘核算）、站点整个目录不存在、父目录私有可写。管理器 [prepare](../../deployment/prepare.mjs) 缺镜像会拉取，须锁定缓存、禁止未批拉取。原项目、镜像、挂载、网络、restart=no、正常退出和端口配置按首节匹配。只看必要字段。
2. 证明原库和实际客户端均停，覆盖宿主、双栈 Docker 转发、容器直连、连接池、任务和自启，持续隔离至放行。排除启动脚本、事件和复制自恢复风险。lsof 仅在权限和可见性完整、无诊断且明确为无匹配时作辅助，结合引擎实际发布复核。命中、工具失败、不可见或返回码含义不明均停止。预核[旧健康检查](../../deployment/docker-compose.database-only.yml)定义，禁止打印命令、环境和输出。

```text
D container inspect "$SRC" --format '{{.Id}} {{.Image}} {{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}} {{.HostConfig.RestartPolicy.Name}} {{json .Mounts}} {{json .HostConfig.PortBindings}}'
D ps -a --no-trunc --filter "volume=$VOL" --format '{{.ID}}'
D ps -a --no-trunc --filter "network=$NET" --format '{{.ID}}'
D network inspect "$NET" --format '{{len .Containers}}'
lsof -nP -iTCP:3307 -t
# 两次筛选均仅 SRC，端点 0，无占用且上述前提均成立才放行一次
D start "${SRC:?}"
D inspect "$SRC" --format '{{.State.StartedAt}} {{.RestartCount}} {{.State.Health.Status}} {{range .State.Health.Log}}{{.Start}} {{.End}} {{.ExitCode}} {{end}}'
D info --format '{{.SystemTime}}'
```

按 [§9.1](spec.md#health-review) 复核运行中原卷、网络、映射和探针。单次前台回环 ping，间隔/超时/重试/启动期/启动间隔为 10s/5s/10/30s/5s。引擎时钟夹取首批上下界，首个成功 End < 下界 ≤ 上界 < 连续下一成功 Start，且上界距 End 小于 4.75 秒，等下一条最长 17 秒并受剩余期限限制。日志断档、相等、重启或异常即停回，不重采。

```text
D exec -i "$SRC" sh -ec 'unset MYSQL_HOST MYSQL_TCP_PORT MYSQL_UNIX_PORT; MYSQL_PWD="${MYSQL_ROOT_PASSWORD:?}" exec mysql --no-defaults --no-login-paths --host=localhost -uroot --batch --show-warnings --skip-column-names --skip-reconnect --connect-timeout=5 --unbuffered --database "$1"' sh "${DB:?}"
```

两批各用一次上述短连接，先 `START TRANSACTION READ ONLY`，逐项核下列结果，结束 `ROLLBACK` 并断开。第二批只在首批及间隙通过后开始，先重复身份与线程检查，通过才在该连接发对象查询。不得把 SELECT 返回错值视为命令失败已自动阻断。

```sql
SELECT USER(),CURRENT_USER(),CURRENT_ROLE(),@@server_uuid,DATABASE(),VERSION(),
 @@lower_case_table_names,@@lower_case_file_system,@@event_scheduler,@@gtid_mode,
 @@sql_mode,@@global.sql_mode,@@time_zone,TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW());
SELECT TYPE,NAME,CASE WHEN PROCESSLIST_ID IS NULL THEN 'missing'
 WHEN PROCESSLIST_ID=CONNECTION_ID() THEN 'self' ELSE 'other' END,CONNECTION_TYPE,
 PROCESSLIST_USER,PROCESSLIST_HOST,PROCESSLIST_COMMAND FROM performance_schema.threads;
SELECT (SELECT COUNT(*) FROM information_schema.innodb_trx WHERE trx_mysql_thread_id<>CONNECTION_ID()),
 (SELECT COUNT(*) FROM performance_schema.replication_connection_configuration),
 (SELECT COUNT(*) FROM performance_schema.replication_connection_status),
 (SELECT COUNT(*) FROM performance_schema.replication_applier_status),
 (SELECT COUNT(*) FROM performance_schema.replication_group_members WHERE MEMBER_STATE<>'OFFLINE'),
 (SELECT COUNT(*) FROM information_schema.events WHERE STATUS='ENABLED');
```

本地 root、Socket、OLD、DB、8.4.6 和 r4 基线须一致。两批及后续同类复核均只在内存按 r4 联合分类，原始标识不落盘。self 只能是唯一已核本地前台 Socket 查询。missing 仅容许已证实的内部后台线程，无客户端传输、账号或来源。other 是其他非空 ID，仅接受与 ON 相符的专用 thread/sql/event_scheduler（内部调度主体、Daemon、无客户端传输）和至多一个 thread/sql/compress_gtid_table（FOREGROUND、Daemon、无传输、账号及来源）。均须与预审的引擎名、类型、账号、来源和命令一致。缺 ID 不享受这两项例外，矛盾、未知或疑似探针一律拒绝，六计数均零。

第二批沿用本文 r2 语句 6–15 并核唯一非系统库、双向跨库外键为零，77 InnoDB、34 外键、3 触发器，无视图、例程、事件。核 0→1 折叠、别名、限定名和应用动态 SQL，核 utf8mb4、排序规则、严格模式、上海偏移 28800 及历史时间含义。取下列元数据，三项分别核 [源码](../../backend-python/alembic/versions/20261124_1000_a1c307f8d2e4_acquisition_table_names.py) 与上文 r5 行为表、实际定义者授权和预审映射。差异未解释或依赖跨库即停。

```sql
SELECT * FROM information_schema.triggers WHERE trigger_schema=DATABASE()
 ORDER BY event_object_table,action_timing,event_manipulation,action_order;
SHOW CREATE TRIGGER `<已核名称>`;
SHOW GRANTS FOR '<已核主体>'@'<已核来源>';
```

### B · 同一冻结点备份

仅 AC01 全部满足且 B 已批才继续。隔离负责人持续控制访问和 DDL，逐段核原 ID、启动时间、UUID、线程和事务，并比对 `performance_schema.table_io_waits_summary_by_table` 本库逐表 COUNT_WRITE 与对象定义前后水位。核仪表启用、覆盖与未重置，不能单凭快照证明冻结。仅计入受控检查和导出连接，未知变更即停。先取下节全量源基线与历史样本，再各导出一次。

```text
# Bash 数组和文件名二选一，分别放行
OPTIONS=(--no-data --skip-add-drop-table)                       # schema.sql
OPTIONS=(--no-create-info --hex-blob --complete-insert)         # rows.sql
D exec "$SRC" sh -ec 'unset MYSQL_HOST MYSQL_TCP_PORT MYSQL_UNIX_PORT; MYSQL_PWD="${MYSQL_ROOT_PASSWORD:?}" exec mysqldump --no-defaults --no-login-paths --host=localhost -uroot --default-character-set=utf8mb4 --single-transaction --no-tablespaces --set-gtid-purged=OFF --skip-triggers --skip-routines --skip-events --skip-add-locks --skip-disable-keys --skip-lock-tables --tz-utc "$@"' sh "${OPTIONS[@]}" "${DB:?}" > "${V:?}/${PART:?}"
```

按 [QA10](checklist.md#r5-qa10) 核真实选项及默认组合。TIMESTAMP 按 UTC 成对导出导入，核产物会话设置和复原，DATETIME 原值不换算。V 使用已批准且验证加密的专用可卸载介质，挂载点、卷身份、私有权限及空目录先核，密钥独立保管。三份 SHOW CREATE 全字段按客户端可逆转义格式分别保存在 V，连同顺序、创建环境、定义者映射、基线与样本纳入固定清单。原定义只作核对，不直接执行。

```text
# V 内，五份主件及包含元数据、基线和样本的封存件
shasum -a 256 schema.sql rows.sql append.tsv immutable.tsv expiry.tsv baseline.tsv > SHA256
# 独立保管摘要，关闭文件、卸载后由保管人独立解锁重挂，核卷身份和清单摘要
shasum -a 256 -c SHA256
```

逐件核退出码、非空、完整尾标、对象集合与可解码性。按 MySQL 语法审查含版本注释、客户端指令及会话设置的实际语句，结构仅预期建表，数据仅本库指定列 INSERT，核空表、列覆盖、生成列和记录数。拒绝 DROP、USE、建删库、授权、锁表、全局设置、GTID 注入、外部文件、触发器、跨库及未审语句。无法完成审查就停回。封存只读并核冻结及身份后才 `D stop --timeout -1 "$SRC"`，复查 exited/0、无 OOM、原卷网络保留、活动发布解除、3307 空闲。解密成功仅证明可读。

<a id="r6-import"></a>

### B · 首建和分段恢复

在 [部署目录](../../deployment/storage.zh-CN.md) 单次 `node database-only.mjs create 3307 --storage bind --database "${DB:?}"`。核 [管理器](../../deployment/database-only.mjs) 成功、私有 db.env 和 storage.json、项目与唯一网络、镜像、实际回环发布、独占 RW bind 到 /var/lib/mysql、目录身份与探针、参数和锁。通过 `D inspect "${PROJECT:?}-mysql" --format '{{.Id}} {{json .Mounts}} {{json .NetworkSettings.Ports}}'` 取 DST，PROJECT 仅取自登记。SQL 同名唯一空业务库，默认字符集和排序规则同源，8.4.6、上海偏移、模式 1、文件系统实值与探针相符，NEW 等于登记且不同于 OLD。pending、2047、UUID 冲突或首建失败禁止接管、重建或重试。

每段先核原库停、目标 ID/启动时间/登记、附件摘要、阶段前态和本地 DBA 授权（`SHOW GRANTS FOR CURRENT_USER()`、`SELECT @@log_bin,@@log_bin_trust_function_creators,@@partial_revokes`）。仅在明确批准使用新实例已注入的本地 root 时用下例。不得用旧 root 或复制账号表。

接受 8.4.6 标准版本注释对，如 `/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;` 与 `/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;`。仅暂抑本会话 Note，不关闭 Warning 或 Error。核 SQL_MODE、外键、唯一性、时区及字符集相关设置同样按实际头尾成对保存恢复。拒绝额外设置、缺尾或覆盖下列私有变量，原文件不改写。每批在同一连接顺序输入以下 HEAD_SQL、原文件、TAIL_SQL。前置身份不符时标量子查询返回多行，SQL 报错即阻断正文。

```sql
-- HEAD_SQL
SELECT IF(@@server_uuid='<NEW>' AND CAST(DATABASE() AS BINARY)=CAST('<DB>' AS BINARY)
 AND @@lower_case_table_names=1 AND CURRENT_USER()='<目标实际主体>',
 1,(SELECT n FROM (SELECT 1 n UNION ALL SELECT 2) AS denied));
SET @r6_id=CONNECTION_ID(), @r6_notes=@@sql_notes, @r6_mode=@@sql_mode,
 @r6_fk=@@foreign_key_checks, @r6_uq=@@unique_checks, @r6_tz=@@time_zone,
 @r6_client=@@character_set_client, @r6_results=@@character_set_results, @r6_coll=@@collation_connection;
-- TAIL_SQL
SELECT 'R6_END',CONNECTION_ID()=@r6_id AND @@server_uuid='<NEW>'
 AND @@sql_notes=@r6_notes AND @@sql_mode=@r6_mode AND @@foreign_key_checks=@r6_fk
 AND @@unique_checks=@r6_uq AND @@time_zone=@r6_tz AND @@character_set_client=@r6_client
 AND (@@character_set_results <=> @r6_results) AND @@collation_connection=@r6_coll;
```

HEAD_SQL、TAIL_SQL 为分别填妥并核准的私有 Bash 字符串，PART 只取本阶段文件名。INPUT_ERR、OUT、ERR 为加密介质上与只读备份分开的私有新文件，禁止覆盖。独立 Bash 进程执行，管道整体失败即退出，完整核读前不得继续。

```text
set -o pipefail
{ printf '%s\n' "${HEAD_SQL:?}" && cat "${V:?}/${PART:?}" && printf '\n%s\n' "${TAIL_SQL:?}"; } 2>"${INPUT_ERR:?}" |
  docker --context desktop-linux exec -i "${DST:?}" sh -ec 'MYSQL_PWD="${MYSQL_ROOT_PASSWORD:?}" exec mysql --no-defaults --no-login-paths --protocol=socket -uroot --batch --show-warnings --skip-column-names --skip-reconnect --connect-timeout=5 --binary-mode --local-infile=0 --database "$1"' sh "${DB:?}" >"${OUT:?}" 2>"${ERR:?}" || exit 1
```

1. 确认空库后导入 schema.sql，确认 77 表均空、触发器 0 后再独立导入 rows.sql。每批要求输入端诊断 INPUT_ERR 和 ERR 均空，OUT 首行 1，末行唯一 `R6_END` 与制表符分隔的 1，其余仅允许上文已审 Note。再核对象、数据、外键检查恢复及下节孤儿结果。异常禁续灌。禁止 Alembic、初始化助手、旧值 0 演练。
2. 仅核准新实例本地 DBA 有历史表 TRIGGER、指定其他定义者资格（按版本核 SET_ANY_DEFINER 等）且满足 binlog 条件时才建触发器。独立库未继承 Dev 禁用 binlog 参数。日志开且信任关须证实额外创建资格，否则停。不得改全局策略。下列模板按实际表核过后使用，锁定定义者与恢复、验证、应用账号分离。授权与触发器另分批，沿用同连接身份断言和诊断规则。由 mysql 原生处理 DELIMITER，每项切回分号后核完成标志和连接，触发器专用会话按原创建环境核验后断开，不套用 dump 的会话复原尾部。

```sql
CREATE USER '<DEF>'@'localhost' ACCOUNT LOCK;
GRANT SELECT,TRIGGER ON `<DB>`.`acq_plc_facts_history` TO '<DEF>'@'localhost';
GRANT SELECT ON `<DB>`.`acq_consumption_activation` TO '<DEF>'@'localhost';
GRANT SELECT ON `<DB>`.`acq_consumption_streams` TO '<DEF>'@'localhost';
GRANT INSERT ON `<DB>`.`acq_consumption_events` TO '<DEF>'@'localhost';
SET SESSION sql_mode='<原创建模式>';
SET NAMES <原字符集> COLLATE <原连接排序规则>;
DELIMITER $$
CREATE DEFINER='<DEF>'@'localhost' TRIGGER `<原名>` <时机> <事件>
 ON `acq_plc_facts_history` FOR EACH ROW <逐字核准的原正文>$$
DELIMITER ;
```

3. 按源 ACTION_ORDER（同表同时机同事件内）核序，本例三组各一项，依次 append、immutable、expiry。每项恢复创建环境并核库排序规则，分隔符不得出现在正文内。仅按结构替换已批定义者，禁全文替换。核 SHOW CREATE、正文、顺序、创建环境、锁户与有效授权，撤销临时权。若需库级授权，partial_revokes=0 时仅在授权库名模式逐个转义下划线，如 `plant\_demo`，复核无越界、转授或额外角色。应用写权不开放。

### B · 一次全量比对及重启

源、目标分别在冻结的已核连接中按同一规则计算，目标孤儿检查在装触发器前。按表名排序执行 `SHOW CREATE TABLE`，核 77 份定义含列类型、生成列、约束、索引、字符集、排序规则、自增位置及全部版本记录。仅接受已批标识符规范化。以下 SELECT 生成核对语句，**不自动执行结果**。先确认表列名满足前述限制、无跨库引用，按两端同一映射核每条，生成结果按原始文本取回，不经客户端反斜线二次转义，生成时会话 `SET SESSION group_concat_max_len=1048576`，检查无截断、警告或空语句。时间会话统一 +08:00，TIMESTAMP 比对另核 epoch 精度。对浮点、空间等不能证明文本无损的类型先停审专用编码。

```sql
SELECT CONCAT('SELECT COUNT(*) FROM `',TABLE_NAME,'`; SELECT SHA2(CONCAT_WS(''|'',',
 GROUP_CONCAT(CONCAT('IF(`',COLUMN_NAME,'` IS NULL,''N'',CONCAT(''V'',HEX(CAST(`',
 COLUMN_NAME,'` AS BINARY))))') ORDER BY ORDINAL_POSITION SEPARATOR ','),
 '),256) AS h FROM `',TABLE_NAME,'` ORDER BY CAST(h AS BINARY);')
FROM information_schema.columns WHERE TABLE_SCHEMA=DATABASE()
GROUP BY TABLE_NAME ORDER BY CAST(TABLE_NAME AS BINARY);

SELECT CONCAT('SELECT COUNT(*) FROM `',TABLE_NAME,'` c WHERE ',
 GROUP_CONCAT(CONCAT('c.`',COLUMN_NAME,'` IS NOT NULL') ORDER BY ORDINAL_POSITION SEPARATOR ' AND '),
 ' AND NOT EXISTS (SELECT 1 FROM `',REFERENCED_TABLE_NAME,'` p WHERE ',
 GROUP_CONCAT(CONCAT('p.`',REFERENCED_COLUMN_NAME,'`=c.`',COLUMN_NAME,'`')
 ORDER BY ORDINAL_POSITION SEPARATOR ' AND '),');')
FROM information_schema.key_column_usage
WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_SCHEMA=DATABASE()
GROUP BY TABLE_NAME,CONSTRAINT_NAME,REFERENCED_TABLE_NAME
ORDER BY CAST(TABLE_NAME AS BINARY),CAST(CONSTRAINT_NAME AS BINARY);
```

逐表按列序，N 与 V+十六进制区分 NULL、空值和二进制，列类型由结构固定。每行一个 64 位十六进制 SHA-256，按摘要字节序排序，保留重复行，无主键也可比。逐表把无标题、每行 LF 的摘要流送 `shasum -a 256`，核行数等于 COUNT(*)，空表也登记。核 77 组表名、计数、摘要逐项一致。按约束名和列序另核 REFERENCES 与更新/删除规则，34 条复合键检查均须返回 0，任一子列 NULL 按 MySQL 语义豁免。结合三份触发器及权限比对判断实际恢复，未做触发写测。

按管理器 `node database-only.mjs stop` 核干净退出和端口释放，再 `node database-only.mjs up` 一次。核相同 DST、NEW、目录、网络、参数、发布与 SQL 实值。源冻结时在 B 明确授权的原库本地管理连接只读事务内留样，不另建源账号，目标重启后仅用单独批准的受限非 root 只读身份（仅授两表 SELECT）核同一组。先核 CURRENT_USER、来源、角色、授权及各自 UUID，结束回滚。按 [Plan](../../backend-python/app/plan/models/plan.py) 和 [Performance](../../backend-python/app/performance/models/performance.py) 选已核数量路径和实际列，例取报工 sync_values，缺值、非唯一或无关联即停。

```sql
START TRANSACTION READ ONLY;
SELECT p.task_no,p.production_status,f.production_status,
 JSON_EXTRACT(f.sync_values,?),p.created_at,f.updated_at
FROM plan_main p JOIN performance_main f ON f.task_no=p.task_no
WHERE p.task_no=?;
ROLLBACK;
```

上例问号须由支持绑定的受审连接传 SAMPLE_JSON_PATH、KEY，mysql 文本入口不得裸发问号。核关联、状态、数量和上海时间至原精度。禁止登录应用或造单。

### 交接、放行及停回

- 每段仅交接上海时刻、单调耗时、命令版本与摘要、退出码、身份匹配标志、探针相对边界、冻结覆盖、对象计数、差异数、备份复读、权限、样本匹配、保留项和剩余时限。私有清单不进日志或 Git。独立 QA 复核同一脱敏证据，不重复现场操作。
- T0 起 A、备份、恢复、比对、QA 依次估 1–3、2–4、2–6、2–6、3–5 分钟，合计 10–24 分钟，未实测。工具或人工审查未就绪按含 QA、等候和切端的 45–86 分钟排期。预约 150 分钟，T+25 未完成即报告，预计不足提前止，最迟 T+120（含等待）停止推进。业务不可用时间从原停机到首端恢复按时间线去重，原停机起点未知另注。
- QA 后另批 C 才开放指定一端最小权限，核新 UUID、实际来源和 TLS（C# 受信 127.0.0.1 无 CA 用 Required，其余支持目标按 VerifyFull 核 CA 和名称）、Python 观测/采用/PLC 或 C# 用户及目录绑定，重新登录核同一样本。记录首次可能写入时刻，禁止双写、自动补写和换端。立即放行另估 5–10 分钟，合计 15–34 分钟，额外等候另计。再交独立复核及 Owner 终验。
- 失败或等候逾限先隔离，关闭受控连接，仅正常停回本次启动且归属确定的实例。源按完整 ID 停，目标按管理器 stop，核退出和端口。管理器可能已自行停回，先核状态，不重复停。冲突、停机不明或超时保持隔离上报，禁强杀、改登记或清锁。预留至少 30 分钟，各 10 分钟用于停新释放端口、启旧核验、恢复客户端。后两步须证明无新增业务写入并另获恢复授权，核原容器、卷、网络、配置、端口，恢复整套旧绑定，启原 ID 并核 OLD、样本与客户端。已有或不确定写入冻结两端、保全证据，另批对账。原资产、配置、加密备份与失败候选一律保留至另批退役。

### r6 DEV 自检与交接

正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，仅改本文件第 2、6 行及追加本节，未提交。用 cat、rg、sed 核对公开资料和任务记录，git rev-parse HEAD、shasum -a 256 核对基线。spec 为 `488b911bf903ad3857116cf503d90a3fb6c5f5f448d8831a13267910c93f804e`，旧 tasks 为 `c69ebe92f744e61601c39eb4677022809f94850b029f22a8550f095cf1828fe4`，QA11 为 `59638cf4773311d694b71fd6c0cdf56d917e61a614eabab0bc0670a5e5a01b08`。公开 database-only.mjs 和 a1c307f8d2e4 文件 SHA-256 分别为 `5b9e695da4789cb47ab5914b0debdfa3f48257ce36dca448b12e4f95d01f2793` 和 `f0dc02dfb5376dd1a1744dee07f00d5e30d8468a1fc0caa4be053b3c5a96238b`。Python 内存核历史正文第 9–288 行摘要及增量相对链接和锚点退出 0，git diff --no-index --check /dev/null tasks.md 差异码 1，无空白诊断。

交 fresh-context Verification 仅静态复核 [r6 命令与清单](#r6-offline)。未调用模板、现场工具或测试，未查私有配置、临时目录、服务及数据库。现场状态、工具选项、隔离、权限、恢复与时限均待证，未交付可直接运行的一键入口。无新增或清退临时资源。沿用 QA11 所列 r3、r4 证据供审计及防重复，验收归档并确认无依赖后定向清退。

<a id="r6-qa12-rework"></a>

### r6 · QA12 定向返工交接

仅按 [QA12](checklist.md#r6-qa12) 修订本文件 r6 当前模板及交接头。01 区分自身、其他非空和缺失会话 ID。02 明确 lsof 唯一例外与停回时同一判据。03 加入单句诊断、完成边界和逐句恢复要求，改用 CAST 避免一元 BINARY。初交 tasks SHA-256 为 `018a33b3a48e71c0ec6583a4cfcdaa7af0e1920ff0e9818ab1665cffec8e84bb`，QA12 为 `49f61049012535bec837bb9f0b86c4dfddae2028fdc190e4c20b8e87d9e95da5`，spec 与正式树基线同初交。

DEV 仅用 sed、nl、rg、shasum、git diff 核文本、链接、摘要与空白，历史第 9–288 行摘要不变，git diff --no-index --check 对 /dev/null 差异码 1，无空白诊断。交新的独立 Verification 静态复核。未运行模板、脚本或测试，未接触现场，AC01 仍受阻。无新增或清退临时资源，原有证据保留条件同初交。

<a id="r6-import-review"></a>

### r6 · Owner 审阅后 SQL 导入兼容调整

依据 [Owner 审阅记录](checklist.md#r6-qa13-owner-review) 仅更新本文件当前 r6 的 [SQL 导入](#r6-import)及相关诊断，替代 QA12 返工中的逐句诊断要求，其余沿用 [QA13](checklist.md#r6-qa13)。调整前 tasks 和 checklist 的 SHA-256 分别为 `6a99ecad31e0b3afd2968b2277f2ec7cff7ef982ec9348fbb55602efad1cb701`、`ec846e2be481e98cbdc280690238fd61f92bede3fd6a6aa8482df1e827b83921`。正式树基线、spec 不变。

DEV 用 sed、rg、nl、shasum 核原文、摘要和链接，git diff --no-index --check 对 /dev/null 差异码 1，无空白诊断。仅交独立静态增量复核。未执行或试跑。客户端实际选项、诊断输出、dump 头尾和现场条件仍待另批核实，AC01 未闭合，未迁移。无新增或清退临时资源，既有证据保留条件同初交。

<a id="r6-prestart"></a>

### r6 §11.6 · A 启动前核查受阻

[本次批准](spec.md)「批准 ARCH-PW-011 r6，按你的建议执行一次 A 阶段收尾，确认条件满足后直接进行 B 阶段迁移，保留原库和回退条件。控制好测试范围，完成后提交独立 QA，暂不切换业务客户端。」

**AC01 未满足，止于启源前。** 上海时间 2026-12-27 17:31:25 为 T0，17:32:18 已完成现场收束，按墙钟约 53 秒，未跨进程测单调总耗时。原库启动 0 次、未连接，无需停回。未造成新增业务停机，原停机持续时长未核。无 B 备份、建站、恢复、SQL 验证或迁移，无 C、客户端启停、网络变更、其他项目操作或自行重试。

**只读证据。** 以下为 python3 -IBS 内存调用及脱敏投影，D 和原 ID 同首节。首组脚本退出 1，node -v、docker compose version --short、docker context show 及 context inspect 端点核对各 0，Node v22.19.0、Compose 5.4.0、desktop-linux 对应当前用户本地 socket。沙箱内 D info 退出 1 被拒，ps 启动遇 PermissionError，首次 lsof 受可见性限制。经自动审查获准后补核受限项目及以下定向归属，两个调用均退出 0。未执行旧窗口脚本。

- D info --format 核 Docker Desktop aarch64 29.7.2。D container inspect 原完整 ID --format 两次分别投影容器状态、挂载、网络、端口、健康检查及项目服务标签。ID、名称、项目、服务、镜像匹配，exited、退出 0、无 OOM、restart=no、重启计数 0。单卷 RW 挂载 /var/lib/mysql，配置 HostIp 为空、3307 到 3306，无活动发布。健康命令模板相同，间隔 10 秒、超时 5 秒、重试 10、启动期 30 秒，未显式设启动间隔，未实测调度。
- D volume inspect、network inspect 定向核原卷 local 和标签、原网络 ID 与项目匹配、活动端点 0。D ps -a --no-trunc 分别按原卷和网络过滤，均仅原 ID。D image inspect mysql:8.4.6 核本地 linux/arm64 镜像 ID 与原记录一致。上述 Docker 核查均退出 0，未拉取或启动。
- lsof -nP -iTCP:端口 -t 在 3307、18108、5190、8000、8100、18128、18129、5191 各退出 1，标准输出和错误均空，仅表示未见匹配。ps -axo comm 退出 0，按 Python、dotnet、uvicorn 和部分数据库工具名合计 1 个候选，未排除检查进程自身，不能归因为实际客户端。socketfilterfw --getglobalstate 及 --getblockall 均显示 disabled，ifconfig -a 汇总有非回环 IPv4、IPv6 地址，三项退出 0。不据此判断实际外部可达性。
- shutil.disk_usage 与 os.lstat/access 核宿主工作树所在盘可用约 356 GiB，仓根和 runtime 为当前用户所有、0755、无链接且可写可遍历，runtime/platform-world 尚不存在。未创建目录，未确认 Docker VM、备份介质余量和目标共享权限。

**阻塞与待核。** Human Owner 对 3307 覆盖 Docker 转发的入站隔离答「没有或不确定，保持原库停机」，对仓外独占加密备份卷和保管安排答「尚未准备，先保持停机」。据此保持停机，不再做现场核查或续开窗口。双栈转发、宿主与容器直连的持续隔离及实际使用方、自动任务、DDL 和重连受控均未证实。历史样本参数及完整值守分工待核，未搜索其他卷或目录。源 UUID、实时对象与触发器权限、时间语义、导出选项及目标恢复条件均未实核。保留原容器、卷、网络和配置。

DEV 仅更新本文件交接头及本节。正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，shasum -a 256 核 spec `aac514632dc7016c451dfbad686f216aaa5274edb1dc87f572dc8bdfa369831c`、前版 tasks `9e639461f6edf686cde192d8cfea1df32aa5a2c3efbb805cf00a42a1eb97677e`、[QA14](checklist.md#r6-qa14) `6ea30b042d923b577f965988190f36a2acbb792dbef10bd200d7040313de1dba`。git diff --no-index --check 对 /dev/null 差异码 1，无空白诊断。交独立 Verification 仅审本轮脱敏记录，禁止重跑现场。

无新增或清退临时资源。既有 `.local/ARCH-PW-011/r3/`、`r4/` 未访问，按原登记保留供审计及防重复，验收归档且确认无依赖后定向清退。

<a id="r7-dev"></a>

## r7 §12.4 离线准备 · developer_handoff

依据 [Owner 批准](spec.md#r7-offline-approval)，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。spec SHA-256 `f2a66a92fd662a93f00ae937aff6fd7445aed8a2d5e599c9cd6b918e130805b9`，本文件修改前 `8b9daa44c3e8712c66717f4af1fc9f800c0326f052000e417aeb41cde71ab921`。只更新本文件头和本节，新增以下三个本机文件，均位于 Git 忽略的 `.local/ARCH-PW-011/r7/`。交接绑定此工作树，不能仅据 HEAD 在其他树复现。

| 文件 | SHA-256 |
|---|---|
| freeze.mjs | 267a0f2d6653f0afe512ed51f8fc3ef69e6cb9564342230d32ef4a6e814387b2 |
| vault.mjs | 9cf8ba909197df32be8cf02b09109b5d82d0b6b49abb12576c78a5773bd9d820 |
| targeted.mjs | 672505c18c2bf543ebd4b090a54c14f4f84588d179ea1badb3a13a8d30a8fc4d |

### 读锁控制接口及现场前提

- 仅供另批窗口使用的 Node 22 模块，不自行连接或启动。延续 [r6 A 及 B](#r6-offline) 及 §12.1。先落实值守、受控网络或离线选择、客户端隔离、原完整 ID 与本次唯一启动归属、探针间隙、六计数和账号身份。首轮短连接退出后用原容器内独占 root Socket（原参数加明确 Socket 协议，禁重连）复核。持锁连接不在只读事务内取锁，其余只读核对串行在该会话由调度端执行，禁止与监测查询交错串包或阻塞监测。不得调用旧工具启停。
- 调用 `freeze({socket,expected,observe,backup,stop,deadline})`。deadline 为 performance.now() 毫秒绝对期限，受 §11.3 最早截止约束，预留正常停止时间。socket.reconnect 必须为 false，query(sql) 每次核退出、诊断、完整边界，SELECT 返回具名字符串行数组，FTWRL 成功仅返回 {ok:true}。expected 独立绑定 source 完整 ID、uuid、db、cid、tid、watermark（模块 writes 各行 k→v，含元数据锁丢失计数零）、objects（下述摘要）。锁前已核从启动至此无可疑变化，不能把第一份未审快照当作可信起点。
- 同一连接锁前后核身份、计数、会话、事务及 metadata_locks，持锁仅接受该线程 GLOBAL 和 COMMIT 两项 SHARED / EXPLICIT / GRANTED，拒绝 PENDING。取锁连同首检限 6.5 秒，普通采样限 2 秒，备份中间隔等待最多 350 ms，相邻完成超过或达到 2.5 秒停，取锁过渡限 7 秒。独立值守端须另有时限监督，不能依赖被阻塞的 Node 事件循环。若实际 8.4.6 不提供指定仪表、计数、锁形态、线程字段或探针可辨证据，停回，不放宽。
- observe(socket,seq) 须从受审连续记录按顺序返回 cid、tid、seq、covered、objects、unknown、writers、pending、reconnects、lockGaps、readers。沿用 r6 联合线程分类和事件、复制检查，按库表名排序核逐表 COUNT_WRITE 及定义摘要，纳入 objects SHA-256，核计数未重置、仪表全覆盖。每段覆盖上一段结束到本次，含短命会话、锁等待和异常断线。仅允许当前串行导出由受控进程独立关联的 {kind:'dump',cid,tid}，核唯一新会话归属、来源、实际只读语句、开始与结束，不能按 root 或出现时机猜测。仅该连接可有零修改行的单事务，登记不明、视图滞后矛盾或探针无法区分即停。轮询本身不能证实间隙无写入，缺连续证据必须拒绝，不能填默认成功值。
- backup(signal) 仅在锁后运行，完成 AC01、基线、导出、封存与复读才返回 reopen 结果，信号仅取消生产端，不得关闭持锁会话。最后复核无读者无排队后交独立 stop({source,valid,seq,cid,tid})，valid 仅表示此前候选状态。控制端再次核本次启动归属，接续观察到服务关闭，正常停止原完整 ID 一次，返回相同四项标识及 lockUntilShutdown、closedByServer、exit、oom、restarted、volumeAndNetworkRetained、portReleased 和 unknown、pending、writes、gaps。核服务关闭先于会话结束、正常退出、无重启及 OOM、卷网保留和 3307 释放。无先行解锁、断开或强杀。只有 freeze 成功返回的 digest 可进入后续审批范围内的恢复。
- 失败一律作废、保留证据并持续隔离。已核身份且未发停时独立给一次正常停回最多 60 秒观察余量，未确认身份不自动发停，超时或结果未知不重发。由值守端核是否已停，不能证明则保持隔离、报告，不继续或切回。工具信任受审适配器，未实现现场进程编排、间隙取证和停旧数据采集，不能鉴别伪造的外部证词。窗口前必须确认这些能力，未落实不得启源。

### 单文件处理接口

- 参照 [公开备份实现](../../deployment/windows/backup.mjs) 的 GCM 原理。location 的 repo 为真实仓库规范绝对路径，path 为仓外新文件规范绝对路径，调用方须先核本机非同步、非别名、无额外 ACL、独占及空间。模块核父目录 0700、属主、真实路径、文件独占新建 0600、无跟随链接、单链接及打开前后归属。id 为 source、uuid、db。Owner 独立密码管理器每包生成新随机 32 字节密钥，take 与 retrieve 分别以独立私有通道交付新 Buffer，用后擦除。禁参数、环境、剪贴记录、日志及同存。工具无法证明独立取回或随机性。
- `seal(location,id,parts,take)` 返回另存的密文 SHA-256。parts 固定 schema、rows、append、immutable、expiry、baseline、sample 七个非空 Buffer。清单 4096 字节，逐件长度和 SHA-256，随机 IV 12 字节，完整标签 16 字节。七件合计 ≤64 MiB，文件 ≤64 MiB + 4124 字节。生产端必须在收流时累计截断前即拒绝超限，诊断总计另限 4 MiB，超限禁止继续。加密与复读串行，释放原件再复读。建议专用进程总预算 512 MiB，含运行时、外部 Buffer、审查与管道，须由外部监督执行，V8 堆限制不涵盖 Buffer。模块限制包长，未提供进程级硬限。不能由表统计推断实际大小。
- 完全替换 r6 V、INPUT_ERR、OUT、ERR 等明文重定向。仅通过私有管道在有界内存收发，完整核退出码、诊断和尾标，敏感内容不得输出。关闭后执行 `reopen(location,id,digest,retrieve,review)`，导入前再次调用并追加 consume 参数。先核密文摘要、整包认证、清单身份和逐件边界，再由 review 按 [r6 语句审查与导入](#r6-import) 核真实尾标、对象、语法、诊断、顺序和样本，必须明确返回 true 且内容未变，才调用 consume 依批送入；回调完成即擦除明文缓冲。禁止持有副本、边解边导或直接执行原触发器。外部审查和导入回调未在现场运行，不含 SQL 解析器。复读不证明 AC03 或整机灾损可恢复。

### DEV 自检与交接

正式树 Node v22.19.0，工具目录执行 `node --check freeze.mjs && node --check vault.mjs && node --check targeted.mjs && node targeted.mjs` 退出 0。合成覆盖正常锁内导出及停旧、身份拒绝、失锁、排队、缺证、未知会话、非服务端断线，七件完整复读、错钥、错库、审查拒绝、覆盖、虚构仓界、超限、链接、权限、恶意改动及截断。仅合成回调，未使用外部资产。收尾后修正取消及身份边界并定向复验同一脚本。工具目录 `shasum -a 256 *.mjs`、`find . -maxdepth 1 -name 'fixture-*'` 退出 0，后者无结果。任务目录核本节相对链接及锚点，未改 spec 或 checklist。

交 fresh-context Verification 仅复核上述离线范围。未操作 Docker、网络、服务、端口、数据库、真实配置或私有数据，未执行备份、迁移、切换或重试。现场风险、适配及有效证据须另核，11–25 分钟未实测。合成 fixture 及密文已回收；仅保留上述三文件供独立复核及后续另批窗口，任务验收且不再依赖时按归属清退，未触及其他资源。

<a id="r8-dev"></a>

## r8 现场窗口 · developer_handoff

**A 未完成，原库已正常停回，未迁移。** [§13、13.1](spec.md#r8-window) 承接 [§12.5](spec.md#r7-window)。Owner 批准「批准 ARCH-PW-011 r8，按你的建议先完成迁移，保留原库和回退条件，控制好测试范围。C# 暂缓，后续用 Python + TS 验证，暂不切换业务客户端。」Owner 已确认开发网和使用方受控并保持停写，允许自动选最近一组有明确数量字段的关联样本。r7 准备期未启动。r8 已耗尽同一窗口的一次启源额度，未自行重试，未切端、放行业务写入或恢复旧服务。下一次启动须另批。

正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。spec SHA-256 `383686477bc235697be8c7eb6fcc930974d655952fb2a3b23c0fbeb8f343b2cb`，修改前 tasks `b3101644c15d64201e0a6ee774a5aca98ae9d08f609a88aa0adb66295eaca201`，交接前 QA16 checklist `a789fd42be5987fb89f44fd9039c09a093a5d06f28fa95fcbfaadb1e16b55f06`。Development 仅改本文件头并追加本节，未改产品、规格或 QA 记录。以下代码和证据位于本树 Git 忽略目录 `.local/ARCH-PW-011/r7/`，沿用 r7 目录，不因 r8 重新计时或重开窗口。

| 文件 | SHA-256 |
|---|---|
| source-engine.mjs | 43dd63308c51a2bffa2e9af4e7f0141e614285e340c62c714d96f299aa20a1b3 |
| source-monitor.mjs | 8887f096dfdb57c36b5ab5a97f96c8748871db71da69d62e746751a43f2bcad5 |
| source-sql.mjs | 2f482706e218f71f67bb46c0ad01d5852e02ee911e78c5ba57de35faf6e61f33 |
| source-watch.mjs | 17f13e1bc78f509792386d749519cfdbb512be77e13c17391088b7fe24ab7546 |
| source-window.mjs | 0d572a3fd1b67157b730633f8ddc487172a2101ea5b29b29a6449a40021797c8 |
| plain.mjs | d727b96de81e887c824a16c7af4923cc07f6cc3e462aee366f3824a0e6c5f222 |
| target.mjs | 2fc96f4d47f3ea1fbe97bafee0f506ac434baef68f5b1e180c8b72af86576ea4 |
| target-io.mjs | 5fd53db2711baff58cdfd0c4b05ee1fb8be3d113d8dd145b6711f919b43af96c |
| freeze.mjs（沿用） | 267a0f2d6653f0afe512ed51f8fc3ef69e6cb9564342230d32ef4a6e814387b2 |
| window.jsonl（本次六行脱敏证据，独占创建） | aaf054808448db01a9aeb18f3d88590b065a958d80c4182da50a65a6fe4daed3 |
| custody.mjs（r7 准备，r8 未调用） | 9fccf8d6fdc6f8137e789a178d3302e2ba513cca58a5394f8dd98682a7efa1f2 |
| custody.c（r7 准备，未生成可执行文件） | 47c861cde23043cb2dd7fa1d3dbd2f09d34bbe4be57fc98ef783d50171633891 |

### 准备与自检

- Darwin arm64，Node v22.19.0。D 为 `docker --context desktop-linux`，I 为首节登记的完整原 ID。D info 沙箱首次拒绝，自动审查获准后 D info、container inspect、image inspect、volume inspect、network inspect、ps -a --no-trunc 按原卷和网络过滤均退出 0。Desktop aarch64 29.7.2、Compose v5.4.0、缓存 8.4.6 arm64 镜像、原卷网、唯一使用者及旧健康检查与既有记录匹配。原来 exited/0、无 OOM、restart=no，无活动发布，原 3307 通配配置保持。lsof -nP -iTCP:3307,18108,5190,18128,18129,5191,8000,8100 -t 及四项目目录 cwd 筛选均为 1 且双流空。ps -axo comm 仅聚合已知客户端名，无匹配。宿主 df -g 可用约 357 GiB，Docker.raw 仅 stat 属性逻辑约 926 GiB、实际占用约 36 GiB，未读取镜像内容或测 VM 内部文件系统空闲量。目标站点目录不存在。
- 自动审查拒绝过一次包含 C# User Secrets 连接串的只读投影，因可能访问含密钥的配置。该命令未执行，未绕过。按 Owner 后续指示完全排除 C#，未读写 User Secrets。仅用 backend-python/.venv/bin/python -IB 在内存比较开发 .env 非秘密字段。源码和 Docker Dev 静态主连接均非本机 3307 且库名不同，不作为本次切换对象。源码观测 PW_TARGET_JSON 的 schema 和 serverUuid 分别与原容器 MYSQL_DATABASE 单字段及 `D cp I:/var/lib/mysql/auto.cnf -` 内存只读单文件投影相符。未连接外置目标。只读 preflight 首次因进程名输出缓冲过小失败，调整该限制后退出 0，均在启动前。
- 现场工具将已审 Socket 模板、探针间隙、连续水位、读锁、独立 Worker 监督、导出与正常停旧证据相连。目标适配负责管理器首建、受限身份、核对与停新。r8 明文单文件以 4096 字节清单和 64 MiB 七件合计上限替换密钥处理，关闭及导入前均需复读。上述取锁及后续路径未在现场到达。r7 早期辅助工作包括目标内存合成格式检查与 custody.c 语法检查（首次 explicit_bzero 不支持，改 memset_s 后 `/usr/bin/clang -fsyntax-only -Wall -Wextra -Werror -Wno-deprecated-declarations custody.c` 退出 0）。r8 未生成密钥或访问钥匙串，未重跑矩阵。对 source-*.mjs、plain.mjs 和目标模块分别 `node --check`、`node --input-type=module -e 'import "./source-window.mjs"'` 均退出 0，shasum -a 256 核上述文件退出 0。

### 一次执行、停止与限制

2026-12-27 上海时间，保守沿用 17:54:26 为 T0，含准备和等待。现场自动审查通过，在上述工具目录 umask 077，18:15:54 使用 `node --max-old-space-size=224 --input-type=module` 仅一次显式调用 source-window.mjs 的 `window({controlled:true,ownerConfirmed:true})`，失败捕获后进程退出 **1**。以 window.jsonl 的 wallMs（相对 T0）和 ms（相对执行入口）为准。

1. 第 1–3 行，预检与本机私有临时目录核验通过，T+1,291,600 ms（18:15:57.600）发起 `D start I` 一次，运行归属复核通过。探针取本轮首个成功记录，剥离明确早于本轮的历史前缀，取下界后经容器内已注入 root、localhost Socket 和禁重连客户端进入首批 READ ONLY。按执行到达位置，当前 UUID、库名、版本、模式、主体、线程分类、复制与事件等前序检查未拒绝。未完成探针上界和下一次成功间隙核证，不能据此确认 AC01。
2. 第 4 行，18:16:03.325，source-monitor.mjs 第 37–40、78–80、94 行从 performance_schema.global_status 查九个计数，实际结果按 VARIABLE_NAME 建 Map 只有 **7 个不同名称**，拒绝于 server counters。无具体缺项名记录，不把猜测作为实测结论。未到写水位复核、取锁、触发器正文、样本、导出或导入。后续需先离线核对该视图是否提供所需 Com_* 以及同类写计数，不能把缺失默认为零。未追查现场或临时放宽。
3. 第 5–6 行，18:16:03.683 按归属核验后 `D stop --timeout -1 I` 一次。18:16:08.106 确认原完整 ID exited/0、无 OOM、无重启、3307 释放，旧卷和网络归属、配置及独占关系保留。发启至停回核实约 10.5 秒。此次异常在首批显式 ROLLBACK 前发生，靠服务正常关闭结束只读连接。未执行写业务、建号、迁移或新实例创建。没有可用的新备份或迁移成果，仍维持停机。

交 fresh-context Verification 仅静态复核上述脱敏记录、window.jsonl 及相同摘要工具，不重复现场操作，不读取私有登记或任何真实配置。原服务重启、迁移新窗口、业务切换和恢复均未获本次后续授权。

**资源**。未生成 SQL、明文包或密文。仅创建一个仓外本人独占 0700 临时空目录，具体路径和 dev/ino 记录在上述工具目录的 0600 `plain-location.json`、`plain-directory.json`，不公开定位值。停回后用 Node lstat、realpath、readdir 按登记复核归属并确认为空，退出 0。按 §13 暂保留至 Owner 验收后定向清理并报告。工具、记录和窗口防重复标记保留供独立复核、审计及后续决策，无依赖并验收后清理。未清退原资产或其他任务资源。

### r8 停回后 · 仅计数采集离线候选

现场已关闭。上表是**本次失败执行版**，其中 source-sql.mjs 已逐字保全为同目录 `source-sql.r8-field.mjs`，SHA-256 `2f482706e218f71f67bb46c0ad01d5852e02ee911e78c5ba57de35faf6e61f33`。原 window.jsonl 保持不动。现场失败版交接内容固定时 tasks 摘要为 `df506bf09d322a2a7f4b68276cac7720ec017fe5eb361599d5aa54754a4cc7f4`。

据协调方核对的 [MySQL 8.4 状态变量表说明](https://dev.mysql.com/doc/refman/8.4/en/performance-schema-status-variable-tables.html)，performance_schema.global_status 不收录 Com_*。首批 9 项中的 Com_flush 和 Com_unlock_tables 正好属于该类，可以解释 7/9；这是文档和代码归因，现场没有逐名日志。后续写水位同样使用了 Com_*。参照 [SHOW STATUS](https://dev.mysql.com/doc/refman/8.4/en/show-status.html)，只在 source-sql.mjs 的同一原生会话发出前将两类查询投影换为 `SHOW GLOBAL STATUS WHERE Variable_name IN (…)`，保留原始名称列表、两列位置、连接登记、判定及缺项阻断。首探针、持锁、停旧均经此入口；未改 freeze.mjs 或历史证据。候选 SHA-256 `f84f21e150f4a9e4d728407d365655dda7e614dc8d31fd5c08009f8676717b72`。

工具目录 `node --check source-sql.mjs` 退出 0。仅用 `node --input-type=module` 从原两条 SQL 比较替换前后列表，首次因 IN 后换行未匹配退出 1，修正空白匹配后同一断言退出 0，9 项、18 项及无关 SELECT 保持预期。未执行 SQL，未访问现场，未证明服务器实际返回、取锁、关闭取证或 B 可行。技术适配未改变本次 A 受阻结论。后续窗口须另批，另定 T0、独占登记和证据名称，不能复用或覆盖本次 window.jsonl 和 plain-*.json。交 fresh-context Verification 仅离线审查本次真实失败版及这个候选差异。额外保留失败版适配源码供审计，清理条件同上，无新增现场资源。

<a id="r8-repair-dev"></a>

## r8 §13.2 · F-R8-QA17-02 离线返工 · developer_handoff

[同范围有条件批准](spec.md#r8-repair-window)的 spec SHA-256 为 `757b9d6d35e4ca31bca51cc154baa8b8a202e3007833b21728187a3641c0c773`，返工前 tasks `d56615f373fd9685d049537a17898be003005a279faf4938a596bbc7a9efbe70`，QA17 checklist `5be72470994465256736250956ada1c5f8557cf738c304479542369cf9e974aa`。正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交。仅改本文件头、本节和原 `.local/ARCH-PW-011/r7/` 的以下离线文件。

| 文件 | SHA-256 |
|---|---|
| source-monitor.r8-field.mjs（保全原执行版） | 8887f096dfdb57c36b5ab5a97f96c8748871db71da69d62e746751a43f2bcad5 |
| source-window.r8-field.mjs（保全原执行版） | 0d572a3fd1b67157b730633f8ddc487172a2101ea5b29b29a6449a40021797c8 |
| source-monitor.mjs | f8bf21fbb49037998dcb430ce3692950b43c7bd7769b4a5c168f660cb3b39b72 |
| source-window.mjs | efcf28c274f720a785e5f4cbc4cadf24b08dcac248942014e6f628f2a94a38a6 |
| handoff.mjs | 32286ecb8cb49af830a06b2cfc8303673b39d15a43ae48bab74960bb2421a23c |
| repair-check.mjs | 9d1ac88814d69ab59e59773ae9d856edfb1375da6a353061cf05d4eb819d93c5 |

- [原失败版及证据](#r8-dev)不变。沿用 QA17 核对的 source-sql.mjs `f84f21e150f4a9e4d728407d365655dda7e614dc8d31fd5c08009f8676717b72` 和 freeze.mjs `267a0f2d6653f0afe512ed51f8fc3ef69e6cb9564342230d32ef4a6e814387b2`。前次三份现场源码按 *.r8-field.mjs 复核。
- 首批取得 MDL 等待 COUNT_STAR，后续与瞬时 PENDING 同核。停旧发出前及发出后在同一持锁会话紧密核锁、连接与线程、事务、累计等待和 18 项写水位，发停后必须有完整新样本。最终按原容器 StartedAt 及退出后保留的探针日志对账 Connections，不依赖停旧时仍健康。短连接增加、无法归因的等待、停旧段跨探针、计数或时间缺口一律作废。
- 因数据库关闭监听与结束会话可能紧邻，不假设关闭后还可发 SQL。停旧前在同一原容器内以一条只读 shell 旁观，核网络和 PID 命名空间、PID 1 和经原生客户端报告的 PID，限制可见进程。监听尚在与 TCP、Unix 监听均关闭后分别取 TCP PassiveOpens，增量须零。按原容器过滤 Docker exec_create、exec_start 仅取 execID，要求仅旁观进程一对同 ID。结合 SIGTERM、die/0、stop、服务端断线与时序核验。该机制依赖受控网络及写者约束、独占环境、容器 shell 和 proc 可见性、Docker 留存完整事件及计数仪表。无法证明时拒绝候选。未实测其现场兼容性。
- 新入口调用时以当次时钟记录 T0，独占创建 repair-window.jsonl、repair-plain-location.json 和 repair-plain-directory.json，私有备份目录重新随机创建。**本轮未调用**，未创建新现场记录或目录。独立 QA 无阻断且现场停写和原约束重新落实后才可开启一次新窗口。
- Node 22.19.0，工具目录分别 `node --check` 四个修复文件、`node --input-type=module -e 'import "./source-window.mjs"'`、内嵌 shell 文本经 `/bin/sh -n`、`node repair-check.mjs` 和 `shasum -a 256` 均退出 0。定向合成仅核停旧证据判断，1 组完整证据通过，13 组异常拒绝，含额外短连接、TCP 增量、未知线程、写者、排队、累计等待、写水位缺项、额外 exec、探针变化、缺发停后样本、缺待锁证据、监听关闭过早及信号顺序错误。未连接 Docker 或数据库，未运行现场命令、访问真实配置、私有登记、样本或其他服务。
- 交 fresh-context Verification 仅复核候选和同一失败记录。无新增现场资源。上述本机代码及保全副本保留至验收、归档且不再依赖；原空目录和定位记录依 §13 保留，未再次访问。

<a id="r8-repair-field"></a>

## r8 §13.2 修复版一次新窗口 · developer_handoff

**A 受阻，已正常停回。** [§13.2 批准](spec.md#r8-repair-window)「批准 r8 修复版一次新窗口，继续保持停写，按原范围执行」。沿用 Owner 确认的可信开发网、实际使用方与重连控制、持续停写和自动选历史样本规则。仅在 [QA18 离线复核](checklist.md#r8-qa18) 后使用本次唯一启动额度，未重试。C# 暂缓，未启用 Python + TS 验证或切换客户端。

- 正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交。开始前 `shasum -a 256` 核 spec `757b9d6d35e4ca31bca51cc154baa8b8a202e3007833b21728187a3641c0c773`、tasks `a7695d47bb005aee6d478d7394152720331abe51ad17ecd5cf6c114281acee61`、QA18 checklist `532b8f2b82a3ed38cf3df513847bb0db0ebbeca04c601865e3d23122d307cf1b`。原工具目录 `.local/ARCH-PW-011/r7/` 的 source-{window,engine,monitor,sql,watch}.mjs、freeze.mjs、handoff.mjs、plain.mjs、target.mjs、target-io.mjs、repair-check.mjs 全部与 [QA18 候选](#r8-repair-dev)及其沿用摘要一致。未改任何执行代码、参数、产品、spec 或 checklist。
- 自动审查通过后，在原工具目录 `umask 077`，`node --max-old-space-size=224 --input-type=module` 显式导入 source-window.mjs 并仅调用一次 `window({controlled:true,ownerConfirmed:true})`。控制器捕获中止后退出 **1**。本次独占创建六行脱敏日志 `repair-window.jsonl`，SHA-256 `aa7f0546fcf10876ae3185d7e4efc5989482901a875f5a3aa92c46848234b6da`。§13.1 的 window.jsonl 仍为 `aaf054808448db01a9aeb18f3d88590b065a958d80c4182da50a65a6fe4daed3`。
- **第 1–3 行**。2026-12-27 上海时间 T0 18:28:53.766。source-engine.preflight 按上一节同口径复核本机 Docker 端点、缓存镜像、旧完整 ID、正常停机、卷网独占与映射、客户端和端口、容量及目标目录、探针配置、.env 观测绑定和已停原容器非秘密源身份。经本人独占非同步本机临时目录检查、再核 quiet 和 ownership(false)，T+3.063 秒发起一次 D start I，核运行归属。D 和 I 同首节。不读写 User Secrets、钥匙串或外置主库。
- **第 4 行**。18:29:02.309 在首批 READ ONLY 连接的 source-monitor.mjs 第 109 行触发 `startup writes`。按控制流，首个探针下界、Socket 实例身份、当前线程及事务、复制事件、MDL 等待查询、九项计数和本机两次连接归类均未拒绝。QA17 的 7/9 问题本次没有重现。第 108 行经修正版 SHOW GLOBAL STATUS 取 freeze.mjs 第 16–21 行写水位，检查返回对象中除 Innodb_ 前缀外其余值均须为字符串 0，实际条件不成立。已请求 14 个 Com_*、3 个 Innodb_rows_* 和 Performance_schema_metadata_lock_lost；此处没有逐名日志，也未到后续 18 项齐备核验。无法确认具体项目、数值、主体或业务表影响，不能据此宣称有或无业务写入。未完成首批回滚和探针上界核验，未取锁、读业务样本、备份、建目标、恢复或执行 B。
- **第 5–6 行**。18:29:02.658 核归属后正常 D stop --timeout -1 I 一次，服务关闭结束只读会话。18:29:07.130 核实原库 exited/0、无 OOM、无重启、3307 释放、原卷网独占与配置保留。入口至核实 13.364 秒，发启至核实 10.301 秒。此为失败停回，正常持锁移交及监听终止旁观路径未运行。AC01 未通过，AC02–03 未执行。保持停机及回退条件，不自行重试、恢复或放行业务。
- 交 fresh-context Verification 仅复核上述六行日志、同版源码和任务记录。不得访问现场、真实配置、定位登记或临时目录，不重跑控制器。新窗口已消耗，再次启源或补查均需另批。

**资源**。只改本文件头及追加本节，新增 repair-window.jsonl、0600 私有定位 `repair-plain-location.json` 和 `repair-plain-directory.json` 及一个仓外 0700 本人独占目录。用 Node lstat、realpath、readdir 按新登记、属主、设备及 inode 核实本次目录为空，退出 0。未创建备份文件，无候选实例。两次窗口的空目录、定位和工具均按 §13 留存，Owner 验收后核登记定向清理并报告。本次无清退，原容器、卷、网络及配置不清理。

<a id="r9-dev"></a>

## r9 §14.1 · 单个隔离空库对照 · developer_handoff

**空库正常重启也触发了原判据。** 本次 14 项语句计数中仅 `Com_create_table=35` 非零。元数据锁仪表丢失为 0，InnoDB 插入、更新、删除行计数均为 0。没有据此豁免任何项。35 是此次观察到的语句计数，不能解释为创建了 35 张业务表，也不能追认 [r8 原库触发项](#r8-repair-field)、来源或是否有业务写入。原 AC01 仍受阻。

[§14、14.1](spec.md#r9-review) Owner 原话「批准 ARCH-PW-011 r9，按你的建议先用一个隔离空库验证启动计数，控制好测试范围。验证完清理临时资源，再给我一份精简后的迁移方案，原库保持停机，暂不执行迁移。」正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交，spec SHA-256 `68c175222f1814f6f80646b0af67029feb29fe2441f0b241544d40e4f1e9e75f`、修改前 tasks `c5aafbb5fdbe95c124d730486adb1fd6b485f1fb04e0e7180d0057327ed081c5`、QA19 checklist `541c62b5e16e8f8a9a4ecd0ff500d84c124848d18e19bc06f82c7fbc1dd703f2`。仅改本文件头和本节，新增 Git 忽略的 `.local/ARCH-PW-011/r9/` 两项，未改产品、历史工具或记录。

| 文件 | SHA-256 |
|---|---|
| compare.mjs | 464474c5bee9b6030309affea58ff335072cfc9056ed45b9da4735e93bf75186 |
| comparison.jsonl（十行脱敏登记与证据） | a80088e44379a81a7dafb8ce37731c5a8b1213bcbb13d69e35d4cfe7fa7e789b |

### 一次执行及清退

2026-12-27，上海时间。工具目录 `node --check compare.mjs` 退出 0；自动审查批准后 `node compare.mjs` 仅一次，退出 **1**（计数条件拒绝，仍执行 finally 定向清退）。`shasum -a 256 compare.mjs comparison.jsonl` 退出 0。未导入迁移入口，未访问任何原库资产、真实配置、外置库或 C#。未建业务表、造数据、取锁、备份、恢复、改判据或重试。

1. 第 1–2 行。18:41:47.482，指定本机 desktop-linux，核本机用户 Docker socket、Desktop aarch64 和已缓存 mysql:8.4.6 linux/arm64 镜像 `sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9`。随机名与归属标签先查重、登记并 fsync。唯一容器 `pw011-r9-23aae4aa0ac1b3946aa4c7a8`，完整 ID `b29c01c2063c96fa6c04653e0a3d1301f162169e68c621e64f2373347d4b9e98`。唯一新卷 `pw011-r9-23aae4aa0ac1b3946aa4c7a8-empty`，二者标签 `aiis.pw011.r9=23aae4aa0ac1b3946aa4c7a8`。volume create 后按镜像 ID 执行 create，--pull=never、--network none、--restart=no、无发布端口，仅该 local 命名卷读写挂载 /var/lib/mysql。凭据为本次随机合成，仅向该容器注入。按 ID、标签、镜像、挂载、网络、端口和卷唯一使用者复核。
2. 第 3–6 行。初始化就绪 18:41:53.120，未查询初始化计数。正常 stop --timeout -1 后 18:41:54.310 核退出 0、无 OOM。仅对同一完整 ID 再 start 一次。每次以各自 StartedAt 界定 logs，仅在内存判最终 8.4.6、3306 ready，不落原始日志。18:41:55.478 正常启动就绪，容器内仅一次 mysqladmin 回环 ping 成功，随后仅一条禁重连本地 Socket 会话，START TRANSACTION READ ONLY、身份与模式核验、两条 SHOW GLOBAL STATUS WHERE Variable_name IN 查询、ROLLBACK 和结束标识。没有后续查询。
3. 第 7 行。18:41:55.685，实际 8.4.6、本地 root Socket、模式 0。沿用 source-monitor.mjs 的 9 项和 freeze.mjs 的 18 项，分界、总数、逐名唯一性和合法无符号整数均通过。9 项中的 6 项必须为零的安全计数全部为 0，Connections、Com_flush、Com_unlock_tables 沿用基线类别，未记录原始值。18 项中其余 13 项 Com_* 为 0，Performance_schema_metadata_lock_lost 为 0；Innodb_rows_inserted、Innodb_rows_updated、Innodb_rows_deleted 均为 0。仅按 Com_create_table 非零拒绝，结果 reproduced。该单次样本不验证具体内部成因，也不构成阈值或白名单。
4. 第 8–10 行。18:41:57.643 同一实例正常停止核退出 0、无 OOM。再次核归属后仅按完整 ID 执行 container rm，按名称与 ID 筛选无匹配。核标签及无使用者后仅按本次卷名 volume rm，按名核无残留。18:41:58.229 清退完成。未创建专属网络、发布端口或删除缓存镜像。

交 fresh-context Verification 仅静态复核同一脚本、十行证据和本节，禁止重跑。PM 后续精简迁移方案另供 Owner 审阅，此次不授权原库操作、判据变更或切端。已回收本次唯一容器和空卷，未创建其他测试运行资源。暂保留本节列出的脚本和脱敏证据供独立 QA，复核后由协调方归档必要证据并清理无依赖文件，保留其他任务与 notifier 资源。

<a id="r10-dev"></a>

## r10 §15.3 · 离线计数修正 · developer_handoff

依据 [§15–15.3](spec.md#r10-review)「批准 ARCH-PW-011 r10，接受上述历史不确定性，按你的建议执行精简迁移方案，控制好测试范围，保留原库和回退条件，完成后提交独立 QA，暂不切换业务客户端。」本轮只做先行离线修正。协调方转达 Owner 确认「仍受控并保持停写，没有已知异常」。不追认上次触发原因，现场条件须在通过独立复核后另核。

正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交，spec SHA-256 `0f427f6dfc2dd13d62cf4adaf4ff8404cfa4b5dfe544f78934b991877e977a8c`，修改前 tasks `3de4d3f694b66f9b1480a6784a76fc25a12efc2f78a5830bb00067faef347d72`，QA20 checklist `b4f777e3d50d8637e44f0a92c7aa62cc110f453685a89f964d74807e8efd348f`。仅改本文件头及本节，在原任务工具目录 `.local/ARCH-PW-011/r7/` 新增以下文件，不覆盖 [r8 工具和两次证据](#r8-repair-field)。未改产品、spec 或 checklist。

| 文件 | SHA-256 |
|---|---|
| r10-counts.mjs | fcc4e8683cdaff594e77c6cdcb7c6ea98747c7a95464134ee5f3f11053648e49 |
| r10-tables.mjs | ea1a15d20ab1d6917627e555c07017c427f09ad9b9b2f77a3444883aa47e6b58 |
| r10-monitor.mjs | 2613b4fc4bdac2e3f3fc8743afaf575f7af53594d54f813fdc1da54aa8d6e6ff |
| r10-freeze.mjs | f8e1ccfb2b5ea933fa72f0b4d4e63c03efb557b6bcde7059c55834e6dd314b83 |
| r10-window.mjs | a2f429acca9294523c49565ce75e6b77f7716767a9ec9348c333a3fd99a5dc60 |
| r10-check.mjs | b2a0f9d3e294c0be19947bf2eedef4dc25b85912d6dc8f54f96daaced081c022 |

- r10-window、monitor、freeze 从 QA18 同名职责模块派生，沿用 source-sql、source-engine、source-watch、handoff、plain、target 和 target-io。9 项和 18 项核两列、逐名唯一、无额外项及规范无符号整数，9 项安全条件不变。首批仅暂存 Com_create_table 实值，未固定为 35；其他 13 个 Com_* 及元数据锁仪表丢失必须为零，三项 InnoDB 行计数分列。以首批冻结的 18 项逐项比到停旧，不允许任何增减。计数异常只带预定名称、类别及合法数值。内层异常通过 cause 保留，交接日志仅取白名单类别、阶段和工具文件行号。
- 首批只读事务内先核 77 个唯一合法表名、引擎和排序规则，用 WHERE 0 联合只读打开定义。取锁刷新缓存后同样打开定义。I_S 和 P_S 的库、表名按二进制精确关联，每次均须有 77 个实际 COUNT_WRITE 且全零，缺值不补零。首批取得的对象摘要供取锁前后、备份和停旧对照。实际仪表覆盖、缓存刷新、时限与服务关闭时序尚未实测，缺证照常停回。
- 工具目录 Node 22.19.0 对六个 r10-*.mjs 逐一 `node --check`，仅运行 `node r10-check.mjs`，均退出 0。定向内存合成检查 9/18 项缺漏、重复、额外和非法值，多个建表起值与 18 项分别改变、其他语句与丢失项非零、两轮零行打开及缺失仪表或业务写计数拒绝，并核取锁前模拟 35→36 异常可保留触发名、基线、实值和内层行号。未知异常文本不回显。工具 `shasum -a 256` 退出 0。未执行现场入口、启动数据库、检查进程端口、访问真实配置、备份或私有登记，未开测试库。
- 交 fresh-context Verification 仅复核本候选，窗口不随离线交接启动。仅无阻断并重核现场前提后才可调用 r10-window.mjs 一次，独立 T0 和独占 r10-window.jsonl、r10-plain-location.json、r10-plain-directory.json；后续结果再单独交接。B 仍以 AC01 全通过且冻结可信为前提。未授权切端、业务写入、恢复旧服务或重试。
- 本轮无现场资源、无清退。仅保留上述六个非秘密文件供复核及获批执行，验收归档且无依赖后清理。原有历史工具、记录、空目录和回退资产未改动。

<a id="r10-field"></a>

## r10 §15.3 · 现场启动前中止 · developer_handoff

**本次启动前即阻断。中止后单次状态核实确认原容器正在运行，本控制器未启停。** [§15 批准](spec.md#r10-review)及 [QA21 离线复核](checklist.md#r10-qa21) 后，协调方转达 Owner 新确认「仍受控并保持停写，没有已知异常」。正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交。启动前 `shasum -a 256` 退出 0，spec `0f427f6dfc2dd13d62cf4adaf4ff8404cfa4b5dfe544f78934b991877e977a8c`，tasks `2365e2a54c28413742cdc94d624334aa61a9e54afc51e7815538afcf5210d69e`，checklist `9bdcf30ba21f0bf5b2654411618d32e070fa3dc9f22a9d69bd43f5a39232e90a`，六个 r10 文件与沿用七个模块均与[离线交接](#r10-dev)及 QA21 一致。未改工具或参数、规格、QA 记录、产品及配置。

- 自动审查批准后，仅在 `.local/ARCH-PW-011/r7/` 以 `umask 077`、`node --max-old-space-size=224 --input-type=module` 显式导入 r10-window.mjs 并调用一次 `window({controlled:true,ownerConfirmed:true})`。控制器捕获中止，进程退出 1。独占新日志 `r10-window.jsonl` 两行，SHA-256 `631812e6bf1a09ed1bd2a741d6c90a2d79377a73f36e81f8b26dbfe0804f7628`。
- 2026-12-27 上海时间 T0 18:53:30.259，T+28 ms 进入 preflight，T+822 ms 拒绝。source-engine.mjs 第 48–50 行已核本机 Desktop aarch64、缓存 8.4.6 镜像和本机 Socket 上下文。按原完整 ID 定向 inspect，失败于第 37 行 ownership(false) 的组合字段比较。该判定同时要求预期容器及镜像、exited、无 OOM、退出码与重启次数为 0、restart=no、原 Compose 项目、服务、名称、单个命名卷的挂载与读写属性及单个原网络。两行记录仅提供位置及 guard 分类，无法确定哪项不同。不能由此推断容器正在运行、已停机或卷网已变更。
- 未进入后续端口、独占、客户端、容量或源身份检查。没有发出 start 或 stop，没有连库、取锁、备份、迁移、切换、访问 C# 或其他业务库。无本次启动的实例可停回。未重试或改参数。原 AC01 仍受阻，AC02–03 未执行，业务不放行。不得将启源 0 次视作自动重试依据。
- 中止后按协调方指示，自动审查批准，仅一次以 Node 导入已审 source-engine.mjs 的 inspect 函数，用原第 36 行管道前同一投影执行 `docker --context desktop-linux container inspect <原完整ID> --format <仅原头字段>`，退出 0。仅输出差异字段名和状态。与第 37 行预期逐项比较，唯一差异为 status=running、exited=false，State.ExitCode=0。该退出码不能用作运行中实例的正常停止证明。其余头字段一致，未查实际会话、写入、启动主体或时点。原库并非由本次控制器启动，不擅停；现有停写前提需重新确认。
- 交 fresh-context Verification 仅核本次两行日志、已审代码和任务记录，不运行现场入口或补查现场。后续须先明确本次以外的启动归属、用途与写入状态，未核清不得继续。本轮仅更改 tasks 头和本节并保留独占 r10-window.jsonl 供审计；未创建本次仓外目录、定位登记、备份或候选，无临时现场资源清退。历史资源及原有回退资产未变更，待验收、归档且无依赖后按登记清理本任务临时材料。

<a id="r10-field-two"></a>

## r10 另批正常停原库及一次新窗口 · developer_handoff

**原库正常停回，备份前因自动历史样本未命中而中止。** [QA22](checklist.md#r10-qa22) 后协调方转达 Owner「我启动的，确认没有业务使用或写入」，另批「批准正常停原库并执行一次 r10 新窗口，继续停写」。沿用 [§15](spec.md#r10-review) 及此前网络、客户端与值守受控、自动选历史样本确认。未自行重试，未恢复业务、切端或放行写入。

正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。执行前 spec SHA-256 `0f427f6dfc2dd13d62cf4adaf4ff8404cfa4b5dfe544f78934b991877e977a8c`，tasks `b84077e77a4099dee83d99884077aef647917842d553adac86e16fcad50f786c`，checklist `6c8e12f88bce4deada3d95ccaee0042225acf124c69464091403964fa8721dc6`。在 `.local/ARCH-PW-011/r7/` 用 `shasum -a 256` 核六个 r10 模块及沿用七个模块，与 [QA21 已审候选](#r10-dev)一致。未改任何工具、配置、产品、规格或 QA 记录。

| 本机脱敏记录 | 行数 | SHA-256 |
|---|---:|---|
| r10-qa22-preflight.jsonl（上次中止原记录） | 2 | 631812e6bf1a09ed1bd2a741d6c90a2d79377a73f36e81f8b26dbfe0804f7628 |
| r10-owner-stop.jsonl（本次另批正常停旧） | 3 | 66f7024537b9bcacf8f0719c6d91f983866c01c02e1b6062461c87a5b3f6a93b |
| r10-window.jsonl（本次独占新建） | 12 | 9779649f5cf456ad67269e0baf0612c5507353ee9c91e190954e462294aa3e45 |

1. **前次记录归档。** [上次启动前中止](#r10-field) 的 r10-window.jsonl 用 Node 核属主、常规单链接文件与原摘要，COPYFILE_EXCL 复制到 r10-qa22-preflight.jsonl 并 fsync，两份再核原摘要后释放旧文件名。归档和摘要核对退出 0，新窗口未覆盖上次证据。
2. **另批停机。** 自动审查批准后工具目录 umask 077，`node --max-old-space-size=224 --input-type=module` 通过标准输入编排已审函数，先以 wx/0600 新建 r10-owner-stop.jsonl。2026-12-27 上海时间 18:57:06.911 开始，ownership(true) 核完整 ID、项目、镜像、挂载、卷网、发布及唯一归属，quiet(false) 核已知客户端进程名、目录及相关应用端口，`lsof -nP -iTCP:3307 -sTCP:ESTABLISHED -t` 退出 1 且双流空。未借此推断历史无写入。18:57:08.082 仅按原完整 ID 执行 D stop --timeout -1，18:57:10.128 通过 ownership(false) 与 quiet() 核正常退出、原资产及端口释放。
3. **新窗口第 1–6 行。** 同进程仅调用一次 r10-window.mjs 的 window({controlled:true,ownerConfirmed:true})，独立 T0 18:57:10.136。重核停机、归属、容量、身份、站点和客户端条件，新私有目录就绪。18:57:12.487 发起一次原 ID 启动。首批 9/18 逐名检查通过，Com_create_table=35，其他 13 项语句计数及元数据锁丢失为 0，三项 InnoDB 行计数各 0。77 张表实际 COUNT_WRITE 均为 0。上次异常项未知，仍不能追认 r8 原因。首批上下界距首个成功探针结束分别 187、506 ms，下个探针起点距其 10002 ms。
4. **第 7–9 行。** 18:57:28.509 进入持锁阶段，18:57:28.612 源端 metadata 核 77 表、34 外键、3 触发器。18:57:28.809 在 r10-window.mjs:69 → target.mjs:118、87 → one 第 7 行拒绝。自动样本查询以计划和报工任务号关联、启用的数值字段、指定作用域、数量名或标签以及槽内数值格式联合筛选，按更新时间等排序 LIMIT 1，未得到要求的一行。不能据此确定缺少的是关联、字段、标签或值，亦不说明无历史业务数据。表基线与触发器核对已走到只读样本阶段，未完成七件封存、SQL 导出及完整复读，不能证明全程冻结或目标一致性。
5. **第 10–12 行。** 18:57:29.328 按无效候选仅一次正常 D stop --timeout -1，18:57:33.809 核完整原 ID exited/0、无 OOM、无重启、3307 释放、原卷网及配置保留。18:57:33.818 记录 freeze backup 和内层拒绝位置，编排捕获失败后退出 1。新窗口至确认停回 23.673 秒。未进入有效备份交接、目标创建、恢复或比对，无迁移成果。保持停机，不能由此次授权再启源或补查。

交 fresh-context Verification 仅复核本节、已审代码、三份脱敏日志，不读取私有登记、样本、真实配置或运行现场入口。本轮只改 tasks 头和本节及上述归档、日志与新登记。新建 0600 的 r10-plain-location.json、r10-plain-directory.json 记录仓外专属 0700 目录。停回后仅按该登记 Node lstat、realpath、readdir 核对设备、inode、属主和权限，确认为空，退出 0。未生成 SQL、备份文件或候选实例。保留本轮和既有空目录、工具及证据，待验收后核归属和依赖定向清理。未清退原容器、卷、网络或配置。

<a id="r12-field"></a>

## r12 §17.1 · 一次原生 SQL 窗口 · developer_handoff

**未获得备份，未迁移。** [§17、17.1](spec.md#r12-review) Owner 原话「批准 ARCH-PW-011 r12 及一次新迁移窗口，接受上述简化和剩余风险，继续保持停写。先完成备份并报告，条件满足后直接迁移，保留原库和回退条件，控制好测试范围，完成后提交独立 QA，暂不切换业务客户端。」沿用本次受控开发网、值守及持续停写确认。原生导出命令在 Shell 设置重定向时失败，已向协调方单独报告，未重试。已正常停回。

正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交。执行前 `shasum -a 256` 退出 0，spec `04fefb5390d09f9ed90a9956011747eaea8d43302c9fdfae71f02e51ff8c5763`，tasks `ba58a0a40e8ad34cdb5ca8aaa26bbabaedad764e9a3fa2306bbae61ca3aec1c5`，QA23 checklist `0a99707264530f23e7048ab969f89beee58580bb0dd5436f93daf3f5ccaf9cbd`。本次仅更新本文件、在 `.local/ARCH-PW-011/r12/` 新登记记录及在仓外建立独占私有目录。未编写或运行迁移控制器，不使用历史窗口代码，不重跑测试、业务抽样或逐行摘要。未改产品、规格、QA 记录或真实配置。

### 现场顺序和证据

2026-12-27 上海时间，D 为 docker --context desktop-linux，I 为首节原完整容器 ID。各现场命令经自动审查批准，umask 077。下述普通命令除单列状态外退出 0。所有 SQL 通过容器内现有凭据，凭据、原始 DDL、库名、业务值及私有路径不回显。

1. **19:08:34 新 T0**。D context inspect、image inspect、container inspect、volume inspect、network inspect 及按卷和网络过滤的 ps -a --no-trunc 核本机端点、原 ID、项目、已停 exited/0、无重启/OOM、旧通配发布配置及无活动映射、原镜像摘要 linux/arm64、独占命名卷和网络。lsof 按相关八个端口和四目录筛选，原始退出 1 且双流空；ps -axo comm 聚合已知客户端名无匹配。宿主、临时目录所在盘可用各约 356 GiB，同盘不叠加，Docker.raw 仅核稀疏文件容量属性。目标站点未存在。TMPDIR 规范路径下 mktemp -d，核独占 0700、属主、无额外 ACL、设备及 inode。仅目标非秘密字段比对原 MYSQL_DATABASE 和已停原容器 auto.cnf 内存投影与 Python .env 观测绑定，无外置连接。
2. **19:09:10 启源一次**。D start I，等健康后核运行完整 ID、镜像、卷、零重启及容器内 `mysqldump --no-defaults --version` 为 8.4.6。专用 D exec -i I，清除其他端点覆盖，原生 mysql --no-defaults --no-login-paths --host=localhost -uroot --batch --show-warnings --skip-column-names --skip-reconnect --unbuffered --connect-timeout=5 --default-character-set=utf8mb4 --database 指定原库。身份留在该会话变量，命令输出仅保留数字判定。
3. **lock.txt 第 1–5 行**。第 1 行六个 1 分别核会话号、UUID、原库名、实际账号、登录主体及 Socket，随后无其他传输连接、无他人事务、无 PENDING、尚未持锁。第 2 行版本符合，模式和文件系统均 0，偏移 28800 秒，77 InnoDB 表、折叠后 77 唯一、非系统库 1、非小写表名 0、触发器 3、外键 34、双向跨库外键 0。第 3 行无视图、例程、事件、复制及未知前台连接。专用会话取得 FLUSH TABLES WITH READ LOCK，第 4 行复核六项身份、无他人连接/事务/等待及 GLOBAL、COMMIT 两个显式已授予共享锁。第 5 行表名和引用列名符合受限字符集，预期三触发器均在历史表，同一定义者，非默认本机 root，库字符集和排序规则与既有记录一致。
4. **锁内基线**。原生 mysql 生成并在同库执行只读 SHOW CREATE TABLE、精确 COUNT(*)、自增值、逐外键关联定义和无孤儿检查、触发器元数据及顺序，awk 严格筛类型及数量，shasum -a 256 仅留有序元数据和逐表行数摘要。77 表合计 5864 行，34 项孤儿查询均为 0，3 触发器。source.baseline-sha 内值 `a93df3d4ef731ff82ec309ef88b39aa2326effcf44a27a11f849541d2cec2165`，source.row-sha 内值 `79a966e29f3489e70135d2559135991576c239ad5caccc6b075ab11543886c81`。lock.txt 第 6 行导出前复核同一锁及无其他连接、事务或排队，第 7 行源端三个触发器定义者均存在且有 TRIGGER、SELECT 和 INSERT，未证明目标存在对应身份。若后续需改写定义者或扩权仍应停止另议。
5. **导出未启动**。Bash 开启 `set -euo pipefail` 和 `set -C`，计划单库 mysqldump 使用 §17 所列选项，另以 --skip-extended-insert 方便核对每表插入行数。左段 `D exec … mysqldump … 2> >(awk … > dump-diagnostics)`、右段 `tee … | shasum -a 256 | cut … > dump-stream-sha`。Bash 第 21 行在设置重定向时分别报告 dump-diagnostics 与 /dev/fd/62 的 `cannot overwrite existing file`。其中 /dev/fd/62 是左段命令执行前必须建立的 stderr 重定向，未成功发起该次 docker exec 导出。**流水线退出 1 不是 mysqldump 退出码**。右侧 tee 只创建 0600 的 database.sql 占位，stat 实测 0 字节，流摘要为标准空输入 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`。诊断计数文件不能证明导出无异常。没有完成 SQL 尾标、覆盖或恢复验证，明确判废，未运行目标管理器。另批时建议仅在全新 0700 目录用防覆盖的普通文件分别承接 stdout 和 stderr，不组合进程替换及 tee，待原生进程退出后再验诊断、大小、摘要和覆盖。本次没有试跑该修正。
6. **19:11:47–19:11:50 停回**。lock.txt 第 8 行失败后、停旧前六项同一会话证据一致、其他连接/事务/等待均 0，仍有双锁。未先解锁或断开。另端复核运行身份并仅一次 D stop --timeout -1 I，核原 ID exited/0、无 OOM、无重启、卷网保留和独占、无活动映射，lsof 3307 无匹配（原始退出 1 且双流空）。停旧后关闭本地输入，专用 D exec 管道退出 137，单列记录，不与容器退出码 0 混用。未发出强杀。新窗口至确认停回约 196 秒，包含命令审批和检查。未切换业务端或恢复旧服务，不再启源。

### 脱敏记录与保留

工具目录 `shasum -a 256` 退出 0。下列为文件摘要，区别于上文文件中的基线摘要值。

| 文件 | SHA-256 |
|---|---|
| t0 | 1f49dc7a8e16831617559e02068a6c187dc027bfd9903ecc62799e83c6b63e8a |
| start-once | 84c4493c3b1bf8fdb73c686177c44a93271d66dc933c7dabb28d8df1ee9270b2 |
| lock.txt | b646a9607802da966d2af603b2980dfd8cee18ac3346ce02d90426c3b4aead9e |
| source.counts | 2a358cdb08b900ea7e7a824da00fde6a257e8b70083c463525d1bb45ce7c3cec |
| source.baseline-sha | 73bc6a1ed0a7f4860b5a968059e66015d2987e6c5dcdf5e1ae9a97e5fceac3c6 |
| source.row-sha | 806924dfaf6867ed775cf71223eaa6d73b23729562184ccc0755978c6844a90b |
| dump-stream-sha | 38acb15d02d5ac0f2a2789602e9df950c380d2799b4bdb59394e4eeabdd3a662 |
| dump-diagnostics | 9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa |
| stop | 5127f14cf1dbb3639efad7f57d2e03eb56e1ba8fef584fb8304dd7713855ed7b |
| source-off | 9cdeec965b5c06372d8d4e057b894244dfb7ea2f8890d910bdf0400463ae368b |

交 fresh-context Verification 仅审同一脱敏证据和任务记录，不重复现场操作或读取私有定位、配置和文件。Shell 诊断及退出码来自 Development 命令回执，未另存敏感原始输出。原资产仍保留。本轮未清退；仓外专属临时目录及无效 0 字节占位按 backup-path、backup-dir 两份受限登记定位，不公开路径。保留至 Owner 验收后按归属清理并报告；未创建目标实例、其他测试库或有效备份。

<a id="r12-field-two"></a>

## r12 第二窗口 · developer_handoff

**备份完整性检查通过，未导入。** [首窗](#r12-field)和 [QA24](checklist.md#r12-qa24) 后 Owner 另批「批准修正后再执行一次 r12 窗口，继续停写」。沿用 [§17](spec.md#r12-review) 与受控网络、使用方及停写确认。正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交。交接前 shasum -a 256 退出 0，spec 04fefb5390d09f9ed90a9956011747eaea8d43302c9fdfae71f02e51ff8c5763、原 tasks 9ed7f26c8c6915a0ad9950cdcb45d47c0cab56abbb3f4a5f5c52fcfe23e5c129、QA24 checklist b41df1b40da2d543c710cf8680fb8e21d250d0c4fd57fd53e18d35d2b06106d3。只更新本文件及本次独立现场资源与登记，不改产品或旧配置。

1. 上海时间 2026-12-27 19:15:09 T0。原生命令按首窗核完整 ID、镜像、卷网独占、3307、客户端、空间及新私有目录，19:15:31 docker start 唯一原 ID 一次。容器内 mysql --host=localhost --skip-reconnect 专用 Socket 会话核原名、UUID、8.4.6、时差 28800、大小写模式 0，77 张 InnoDB 折叠无冲突、无跨库外键，未见其他连接、事务、复制或活动事件。FLUSH TABLES WITH READ LOCK 成功，lock.txt 第 5、7、8、9 行对应取锁后、导出前后及停旧前，身份同一、GLOBAL/COMMIT 两锁已授予、其他连接事务及排队均零。未先解锁。第 6 行核三对象同一通配 Host 定义者存在且具相关权限。
2. 锁内 77 表共 5864 行、34 外键孤儿检查均零、3 触发器。结构等基线 SHA-256 a93df3d4ef731ff82ec309ef88b39aa2326effcf44a27a11f849541d2cec2165，逐表计数 SHA-256 79a966e29f3489e70135d2559135991576c239ad5caccc6b075ab11543886c81。同版 mysqldump 按 §17 全部参数加 --skip-extended-insert，umask 077、set -C，直接分别重定向到新 0700 私有目录内 database.sql 与 export.err，0600、独占普通文件、无链接或附加 ACL。退出 0，诊断 0 字节。关闭后完整复读 **4404895 字节**，SHA-256 b375190a0d1af431876ba4decb5c9ca2510c25d840b1507f8bd73a5a1ce3cc3b。首次离线解析退出 1，因只计无显式列名形式得 5861。只复读同文件兼容两种形式，退出 0，5864 条单行 INSERT 逐表匹配，48 非空、29 空，77 建表、34 外键、3 触发器、例程及事件段和尾标齐全，无建删库和账户操作。已在停旧前单独报告。最终同摘要复读再次核到全部三份原定义者 CREATE TRIGGER 均在所属表最后一条 INSERT 后，未验证实际恢复或逐值一致性。
3. 19:17:40 docker stop --timeout -1 原 ID，19:17:43 正常退出并释放端口。持锁客户端随停机结束，本地管道送 EOF 后返回 137，不能作为服务端退出码。未主动杀进程。19:18:34 在 platform-world/deployment 执行 node database-only.mjs create 3307 --storage bind --database "$DB" 一次，退出 0。核新 ID、登记、唯一 bind 至 /var/lib/mysql、回环 3307。target-pre 第一行依次核原名、登记 UUID、与原 UUID 不同、8.4.6、模式 1、时差 28800、Socket，表及触发器、例程、事件数全零。第二行依次为原定义者精确匹配 **0**、本机管理员相关权限 1、其 SET_ANY_DEFINER 1、log_bin 1、信任函数创建者 0、外键及唯一检查各 1。不同 Host 不能等同。两行计数已取得，但过滤器还拒绝了未解释输出，管道退出 2，未留原文，无法排除告警或据此确认全部查询正常。两项均阻断放行。未改定义者、建账号、扩权、导入或重启验证。
4. 19:20:58 再核新 ID 和 bind 后 node database-only.mjs stop，SQL verified、Normal stop confirmed，退出 0。19:21:00 docker inspect 两端 exited/0、无 OOM 或重启，原卷网仍独占，lsof 3307 无结果。未重试、未切端、未启应用或操作 C#。当前两端不可用。另批后仅在持续停写、源身份及冻结基线未变、备份完整且私有、目标登记及空库重核通过、定义者和异常输出有明确处置时考虑复用，不重复首建。写入不明即冻结另批对账，无新增业务写入且另批才可恢复旧服务。

交 fresh-context Verification 仅审上述回执和下列脱敏登记，禁止重跑或读私有定位、原始 SQL、配置和数据。未新增测试或程序。证据目录为 .local/ARCH-PW-011/r12/second/，以下为 shasum -a 256。

```text
8584ebe5d2fbffb680c56f91efcbcb7b86cc1e00aee860847a4b5d8937e39532  t0
3574b94fe007a0204b132c4e9074a85762edac9ba330a812890dfff1131c3add  start-once
2c7de3067fce06b4559b82d3102c1f87d091e946e69db8f976ffe9002ba1af85  lock.txt
73bc6a1ed0a7f4860b5a968059e66015d2987e6c5dcdf5e1ae9a97e5fceac3c6  source.baseline-sha
2a358cdb08b900ea7e7a824da00fde6a257e8b70083c463525d1bb45ce7c3cec  source.counts
806924dfaf6867ed775cf71223eaa6d73b23729562184ccc0755978c6844a90b  source.row-sha
e2562f96cd17c0f6fe5062b18d88c6064f608f46819d47a54c5b08d7b1ced8c3  backup-sha
37081f85bee56be6fb1e3ead79b5a5ca1e071272f17df35ce7d0f1d61012c9a3  stop
4658e2d593cb0bbf11368b8dfb3973e7cb5b5ccc8eb10df5b1288fa6fd5b2619  source-off
33427657ae45bda9799c53fae38dec49fcb18b094ca2b07c92ae006364ae2217  create-once
a52a528cb87b783832daf8b368f41c0e8a0253ec6542cdb76f80c8c17f4e8416  target-id
ee5ff782365f9c482129be719768fc166dc59209be0542428615b379d3aead38  target-pre
d3563b27c846618320dcf0aa1aa7602087bee78b3d951d919c5c327464622bd4  target-stop
1b351b1da33fb943d2c8d847f976144dc50fa72fbb040989fb6d3abbb1945f62  target-off
```

未清退。原容器、卷、网络和配置仍保留供回退。新目标容器及网络、runtime/platform-world/database-only/ 登记和 mysql 空候选留待另批处置。两窗仓外目录分别按各自 backup-path、backup-dir 私有定位保留，首窗空文件和本窗明文、诊断及任务证据待 Owner 验收后核归属定向清理并报告。

<a id="r13-field"></a>

## r13 · 一次目标恢复窗口 · developer_handoff

**预检中止，未恢复。** [§18、18.1](spec.md#r13-review) Owner 原话「批准 ARCH-PW-011 r13 及一次目标恢复窗口，按你的建议复用现有备份和空库，允许创建专用锁定账号并调整三个触发器的定义者。原库保持停机，保留回退条件，控制好测试范围，完成后提交独立 QA，暂不切换业务客户端。」正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交。shasum -a 256 退出 0，spec 99d0c829c7ad673e633e00274995e98a26f95be5cb6eb867d2c275c1eaa91ce1、写前 tasks 718d084f451739850747c9c35b63d4b32b7b4a66a012693c9aef66dcfa17f057、QA25 checklist bf80600c9a110647536bc5b034cd35f3c69e2d642ab243dcc46025d9db0fae54。仅更新本文件和本窗登记及诊断。

1. 上海时间 2026-12-27 19:31:39 T0。沿用持续停写及受控网络要求。按 [r12 第二窗](#r12-field-two) 的 14 份记录 shasum -a 256 -c - 全通过，持锁和冻结基线沿用原证据。docker inspect 核原 ID、镜像、停机记录、卷网归属与独占、目标原 ID、已登记新 UUID、原名、回环端口和唯一 bind。原库始终停于 19:17:43，无启旧、连接或重导。复用原先非秘密身份投影，仅内存比对。lsof 未见 3307 占用。只读复核目录及文件权限、属主、无附加 ACL、普通文件单链接及完整复读 4404895 字节，SHA-256 b375190a0d1af431876ba4decb5c9ca2510c25d840b1507f8bd73a5a1ce3cc3b。上述核查退出 0，未直接读取卷内容，未证明停机期间不存在任何外部修改。
2. 19:32:06 在 platform-world/deployment 执行 node database-only.mjs up 一次，Start and SQL verified，目标 running healthy。容器内 mysql --host=localhost --batch --show-warnings --skip-column-names --skip-reconnect 分收两次只读查询输出，均退出 0、各一行、stderr 0 字节。identity 依次为原名、登记 UUID、区别于旧 UUID、8.4.6、模式 1、时差 28800、Socket 均符合。empty 前四项表、触发器、例程、事件均零。为核客户端隔离，Development 同行附查 performance_schema.threads 的 TYPE='FOREGROUND' AND PROCESSLIST_ID<>CONNECTION_ID()，预期 0 实得 2，awk 比对退出 1，未将不匹配行写入 pre，已从私有原始输出按精确字节核回 rows。该条件会包含非空零 ID 及内部前台线程，未经分类，无法认定为两个客户端或存在业务写入。此次未收集线程类型细分、事务或等待信息。不能以此前内部线程记录替代此次归属。未继续账号、权限及 binlog 查询，未解除上窗诊断疑点。
3. 19:32:38 核已登记目标后 node database-only.mjs stop，SQL verified、Normal stop confirmed，退出 0。19:32:41 两端 exited/0，原库起止时间未变，目标未 OOM 或重启，3307 已释放。未重试、拆分、导入、授权、安装触发器、重启验证、切端、启应用或操作 C#。目标不可交付。此窗口结束，后续另批，若有新窗口宜在同一只读检查按线程归属核实客户端，保留未知即停，不能靠前台总数认定写入。旧服务恢复须另批且确认无新增写入，写入不明冻结另批对账。

交 fresh-context Verification 仅审上述回执与 .local/ARCH-PW-011/r13/field/ 脱敏登记，不重跑或读取私有路径、输出、SQL 和配置。仅原生命令，无新程序或测试。以下为 shasum -a 256。

```text
870bd54490b5130976ed9005974809cd9d6faacadf781ac1594f6c5a7334eef5  t0
9d918720ac6f4336ade2e40cd8c2e4d6545bae47b49799bb8183d15f7b463ed1  states
fbfd499cf629db9d7c15f5351754f6f8169885c47d7318988d2a9c8e352105a9  up
645ae746197ca3ac4e4b7729fc204c782c497d9b1116cb8b4a917064aa677637  pre
962f56e963c5bc811a89fa995b4a9d3f3f03aa938c5af9efc43ff7c5bea7bf90  rows
aadce8c60b89860d6502fdaaddc5aab9bf62cc3e522cfc8958213f7e264dc886  stop
7a361ac7826b1c7b935cb619c82699bb040f2b3a871ed5b63f6a896c6f34abff  endstates
18b0c7f3bdbda05df3df49ffbb3907ba815551f48b5881a06591ab3557e594f7  off
```

未清退。原容器、卷、网络及配置供回退，目标容器、网络及 runtime/platform-world/database-only/ 空候选保留。上窗备份和首窗占位不变，第二窗私有目录下新增 r13/（0700，identity 与 empty 各一份 .out 及 .err，umask 077）。无工作 SQL 副本。验收后按原登记核归属定向清理临时明文、诊断和无需保留的任务记录并报告。

**Development 自检修正。** 本次为减少输出，误将客户端隔离简化为非自身前台总数为零，遗漏本文件第 346–357 行已有 r4 联合判据，造成未能区分内部线程与外部连接，不能据此断定现场确有异常客户端。若另批新窗口，同次只读检查直接沿用该 SQL 和规则，按类型、名称、ID 类别、传输、账号、来源及命令在内存联合分类，仅留 self、合规后台、与 ON 相符的内部调度、合规 GTID 压缩线程及未知各类计数和六项风险计数。仅唯一已核 Socket 自身、明确内部后台和符合全部条件的两类例外可接受，未知或矛盾即停。未补查现场。

<a id="r13-field-two"></a>

## r13 第二次目标窗口 · developer_handoff

**未取得有效线程分类，未迁移。** [§18](spec.md#r13-review) 沿用 [第一窗](#r13-field) 边界，QA26 F-R13-QA26-01 后 Owner 另批「批准纠正后再执行一次 r13 目标窗口，继续停写」。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交。shasum -a 256 退出 0。spec 99d0c829c7ad673e633e00274995e98a26f95be5cb6eb867d2c275c1eaa91ce1、写前 tasks d50631c7559f8bd0b2086554fc7c04e6b1c1a914d8f2d8edecded9d6e3fc588f、QA26 checklist efa015413f3c24808f05400a94f55ac048a5bc186060d663a73febcb6f6673bb。仅本文件及本窗独立诊断和登记。

1. 上海时间 2026-12-27 19:35:27 T0。沿用停写确认。按上窗相同命令核归属、身份、卷网、挂载、端口及私有备份，14 份 r12 记录复核相符，cmp 上窗 endstates 退出 0。SQL 原件复读 4404895 字节，SHA-256 b375190a0d1af431876ba4decb5c9ca2510c25d840b1507f8bd73a5a1ce3cc3b，观察到三对分隔符及设置、复原位置，未拆分或验证重组。19:35:58 node database-only.mjs up 一次，Start and SQL verified，已登记目标 running healthy。
2. 原生 mysql 参数沿用上窗。独立只读查询 identity、empty、privileges、policy、objects、risks 各退出 0，错误输出均空。identity 全符。因下述替换错误，empty **实际为账号检查**，依次为原通配定义者 0、拟用账号同名 0、当前本机管理员 1。privileges 为本机管理员具 SUPER、TRIGGER、CREATE、INSERT、SELECT、GRANT、CREATE USER 的匹配数 1 及 SET_ANY_DEFINER 1。policy 依次为 binlog 开、信任函数创建者关、外键及唯一检查开、无强制角色。首次过滤器因多一行退出 1，同一输出核实为读取 log_bin_trust_function_creators 的弃用 Warning 1287，未重查，不能追认 r12 原诊断。继续本次尚未执行的 objects 四类对象均零，risks 调度 ON、其他事务、复制配置、连接、应用、在线组成员及启用事件六项为零。
3. **Development 失误。** 为复用预检命令使用 JS String.replace 的字符串替换参数。Shell 单引号前的美元符及 r4 REGEXP_LIKE 末尾的美元符紧跟单引号，被展开为匹配后缀，导致上述错标及分类 SQL 中夹入非预期文本。检查了局部未核完整展开文本。classes 原生命令报 ERROR 1064，退出 1，未得到有效分类，未执行分类汇总。无依据认定有或无外部连接。没有再次提交分类查询。F-R13-QA26-01 仍未现场闭合。**离线纠正方式**为直接使用 .local/ARCH-PW-011/r4/review.py 第 104–124 行三引号内的完整静态 THREADS SQL，原样通过单引号定界的 here-document 送入原生客户端，不使用 JS 正则替换、不构造替换文本、不运行旧控制器。可在提交前逐字比对实际输入与原文，核七类字段及计数列，按该文件第 133–155 行及本文第 346–357 行规则联合判定。此处仅记录方法，未再测。
4. 19:36:53 node database-only.mjs stop，SQL verified、Normal stop confirmed，退出 0。19:36:56 核两端 exited/0、目标无 OOM 和重启、3307 释放，旧库停于 19:17:43，未启旧、连接旧库或重导。没有导入、创建账号、授权、调整触发器、重启验证或切端，不触及应用或 C#。不可交付使用。新窗口或恢复旧服务均须另批，写入不明冻结对账。

交 fresh-context Verification 仅审命令回执与 .local/ARCH-PW-011/r13/second/ 下列脱敏登记，不重跑或读取私有资产。pre 仅记成功返回的六组结果及弃用警告，1064 和停回退出码来自本次原生命令回执，未公开原始错误。无新程序或测试。

```text
e69e561672f681487628b29e6fc35222fa85bd9fc896a57e04a17c41a317cb98  t0
7a361ac7826b1c7b935cb619c82699bb040f2b3a871ed5b63f6a896c6f34abff  states
62e8ee5d7ddd8a11c5ecb16a0f202138aaeba2a0265501cdef8a13d46ead438a  up
d08525613b76defd1f2f6e8a5efb4e933c3db918cc4ac853b4787bad30442c48  pre
42dead1123572004b81691c2a6777035a5dd8da9bc0e4fd573e56e06bf0a5832  stop
907c158d8510db137d12e3ea4f5c312b0941a1bda7360630040b98a1e555f224  endstates
e36938877580e4438a147ec34889e7e74adf4f11c5d5c7bb510a27468a4fae74  off
```

未清退。旧容器、卷网、配置及备份、空目标和既有登记保留。r12 第二窗私有目录新增 r13-second/（0700，七对 .out 和 .err，umask 077），未生成工作 SQL 副本。验收后按登记核归属定向清理临时明文、诊断和无依赖记录并报告。

<a id="r13-field-three"></a>

## r13 静态 SQL 目标窗口 · developer_handoff

**已完成目标恢复、重启复核和正常停回，未切端。** [§18、18.1](spec.md#r13-review) 及 [第二窗](#r13-field-two) 后 Owner 另批「批准静态 SQL 方案及一次 r13 目标窗口，继续停写」。工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交。shasum -a 256 退出 0，spec 99d0c829c7ad673e633e00274995e98a26f95be5cb6eb867d2c275c1eaa91ce1、写前 tasks 6fb5c03b982fc40b09a0498ad0d707cf32179e96289b6d824d678273a3465315、QA27 checklist a6ada98c49db1988b627d9a9d1339a0f693f8758b115ec2853bd11789c3cdce4。仅更新本文件、独立登记及批准的现场资源。未改产品、配置、全局策略或历史证据。

1. 上海时间 2026-12-27 19:41:17 T0。Python 只读提取 .local/ARCH-PW-011/r4/review.py 第 104–124 行 THREADS 三引号内原始字节，独占保存 threads.sql，1570 字节，启前复核指定摘要。未执行旧脚本或改写 SQL。沿用停写确认。按首窗 docker inspect、lsof、cmp、shasum -a 256 -c - 及私有文件权限和完整复读核验，退出 0。上窗两端退出记录逐字节相同，r12 第二窗 14 份证据均符。原容器完整 ID、镜像、卷网及停机记录未变，未启动、连旧或重导。原始 SQL 4404895 字节、SHA-256 b375190a0d1af431876ba4decb5c9ca2510c25d840b1507f8bd73a5a1ce3cc3b，收尾复读仍符。未直接检查物理卷内容。
2. /bin/bash -n 核主要命令语法退出 0。19:42:45 platform-world/deployment 下 node database-only.mjs up 退出 0。仅启动 r12 既有目标，核 ID、新 UUID、同名、唯一 bind、回环 3307、MySQL 8.4.6、模式 1、上海时差 28800、Socket、四类对象零。容器内原生 mysql --host=localhost --batch --show-warnings --skip-column-names --skip-reconnect 各项分收，均退出 0，无 stderr。直接以 threads.sql 重定向输入，按 r4 七字段加计数核自身 1、内部后台 34、GTID 压缩 1、调度器 1、未知 0，调度 ON，其他事务、复制和事件六项风险零。仅本次采样，不追认前两窗。原定义者和拟用账号均不存在，当前本机 DBA 具 SUPER、TRIGGER、CREATE、INSERT、SELECT、GRANT、CREATE USER 和 SET_ANY_DEFINER。binlog 开、信任函数创建者关、外键与唯一检查开、无强制角色。仅读取 log_bin_trust_function_creators 的已知弃用提示 1287。
3. 只读解析首个严格行尾断言退出 1，尚未落副本或导入。逐行核 36 个 SET 均为固定 `*/ ;` 加换行，按实际空格保留原字节。每块含前 8 个设置、双分号分隔符及 CREATE、恢复分隔符和后 4 个复原，按原位拼回逐字节相等。余下 SQL 无触发器。每个 CREATE 头仅精确改一个 DEFINER，逐块逆变换字节一致，顺序不变。三文件长度及摘要见 split。原生 mysql 指定目标库、不用 force，仅一次导入 tables.sql，退出 0。严格空输出检查返回 1，复核 stdout 34 条完全相同 1681 均为整数显示宽度弃用，stderr 空，无截断。
4. 依 r12 基线口径 SET SESSION information_schema_stats_expiry=0、SHOW CREATE TABLE、逐表 COUNT、AUTO_INCREMENT、外键列与规则、逐约束反查孤儿、触发器元数据，192 行查询输入。首次结构字节断言退出 1，仅在已收结果离线定位。5 表 8 处 COLLATE 前目标显式列出 CHARACTER SET utf8mb4，原文对应表 DEFAULT CHARSET=utf8mb4，逐处核仅冗余显示不同，其他字节全同。离线诊断一次 Shell 引号错误未执行，纠正后仅使用同批结果。确认 77 表结构、自增值、5864 行逐表计数摘要 79a966e29f3489e70135d2559135991576c239ad5caccc6b075ab11543886c81、34 外键零孤儿、触发器零。此时 299 行结果，未重灌。
5. CREATE USER 专用 pw011_trigger@localhost 创建即 ACCOUNT LOCK。只授 acq_plc_facts_history 的 SELECT、TRIGGER，acq_consumption_activation 和 acq_consumption_streams 的 SELECT，acq_consumption_events 的 INSERT。一次执行退出 0，严格空输出检查返回 1。4 条相同 1285 为 skip-name-resolve 提示，已核 [8.4.6 表权加载对 localhost 的例外](https://github.com/mysql/mysql-server/blob/mysql-8.4.6/sql/auth/sql_auth_cache.cc#L2496-L2504)，未改任何参数。pre 中 rights 两次均按锁定、本机账号额外全局静态权、动态权、库权、列权、例程权、角色、实际表权行、精确匹配表权行顺序为 1/0/0/0/0/0/0/4/4。SHOW GRANTS 核仅 USAGE 加上述四行，无转授。未登录锁户。install.sql 按源顺序首次安装三触发器，退出 0 且无输出。
6. 目标 302 行原始核对结果 SHA-256 1711ddd202d801460b76887a658ceff7d868a2a69bcc10e273d27aaedf0590c1。先确认三个定义者均精确为新主体，仅将三行第 12 字段还原为原主体，得 dacfde52a12dba36c4937f8df3a711def5e2540186da193f1d5921d482895f5e，与源直接比较断言退出 1。再仅对同批内存结果按第 4 项已核等价显示还原，整组 SHA-256 **a93df3d4ef731ff82ec309ef88b39aa2326effcf44a27a11f849541d2cec2165** 与源相同。覆盖正文、时机、事件、动作顺序、表、SQL_MODE、字符集、排序规则及方向。未修改库内定义来迎合摘要。所有上述诊断只解释同次输出，无失败 SQL 重试。
7. 19:46:45 管理器 stop、up 正常重启一次。复核同一目标 ID、UUID、库名、挂载、版本、时区、模式与健康，锁定和最小权限不变。cmp 两次 SHOW GRANTS 及 302 行原始结果均退出 0，规范化后源摘要相同。19:47:05 管理器 stop，SQL verified、Normal stop confirmed。19:47:09 docker inspect 两端 exited/0，原库仍停于 19:17:43，目标无 OOM 或重启故障，3307 释放。本窗 5 分 52 秒。没有业务写入测试、逐值数据证明或实际触发验证。Python + TS 验证及切换须另批，C# 暂缓。原库恢复须无新增业务写入且另批，结果不明冻结对账。

交 fresh-context Verification 仅核上述回执及 .local/ARCH-PW-011/r13/third/ 下列脱敏证据。不得访问私有路径、SQL 副本、配置或数据库。threads.sql 是公开分类查询原文，无业务内容。comparison 是私有输出的行数及摘要，installed 和 restarted 的摘要为规范化结果。未扩测。

```text
275becd6f458d41b18425303540bef54a7f01651cf665abe893fefa4f377969b  t0
907c158d8510db137d12e3ea4f5c312b0941a1bda7360630040b98a1e555f224  states
c40550c60a942519d3f2ce9c765793adc9324b5008a6cb0506c66b0d353e2653  threads.sql
4a1285fb9e617396f4f91cafa1d9b92f166328368f921297103baa068d6ac598  up
908338afd75ef70206c2db1368309fabb677421880c5f9ce0f3b9156c998996b  pre
2ada5cd68f9bbff4d6220f5adc8313acc933c425084227bf6091211d07ffb707  split
5c074e05656ad0302f9ea990b1c1b5a3d0451624d13ef81fcb5991a85b948d04  actions
1fd5d91cd781f657925e84364e398fd1c91cd435fba3357a4ec1e2e08d66a691  loaded
fc36b26c64b2acd744d278d2b94a65fe1b5fb6bcc635571b283354dace0e1a7c  installed
898e94da3143460fbe8cde485b0d6bda854525501b58e886e256690de18d2a42  restart
fc36b26c64b2acd744d278d2b94a65fe1b5fb6bcc635571b283354dace0e1a7c  restarted
f4ab6aaa71ef317f82c202e900b1842553ce402b05b200460a267c201837387e  stop
5d801c00c9359edcb2a441956035eb416dbc3a56612cd0d1393e4ad8b5dfe3d2  endstates
49aefdfa1c0501a95325fdbd6bf770bd374d02b53098c05ca040a3360153bfbb  off
cd94c1b37b3bf09cce47d02e45f2425d9eafd94e5933341f4cd434aa1903de6c  comparison
```

未清退。旧容器、卷、网络及配置保留供回退，目标容器、网络、runtime/platform-world/database-only/ 登记和已恢复 bind 数据、锁定定义者及触发器均须保留。r12 第二窗受限定位目录内新增 r13-third/（0700，47 个 0600 单链接普通文件，含 3 份明文工作 SQL、诊断和核对结果），与前窗临时资源、原备份和脱敏记录分开登记。Owner 验收后按归属清理备份、工作副本、临时诊断及无依赖项并报告，保护两端真实资产。

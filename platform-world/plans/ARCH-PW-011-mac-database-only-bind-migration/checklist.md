Task ID: ARCH-PW-011
Revision: r13
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: QA28 · r13 目标恢复、重启与停回证据通过，交 Human Owner 验收。两端停机停写，未切端，未开放业务。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# QA1 · 2026-12-27 · A 阶段只读预检

**qa_blocked，建议暂缓迁移。** [批准范围 §6](spec.md)仅含 R1。[Development 交接](tasks.md)足以说明为什么必须暂停。检查时原容器已停，缺少获准的 SQL 只读身份。尚不能确认唯一业务库、实际客户端、兼容性或维护窗口。新站点未创建，旧库当前可用性未经 QA 实测。

| 验收项 | 独立复核结果 |
| --- | --- |
| AC01 · R1 | **阻塞**。离线元数据、静态约束和假设预算可追溯。源 SQL 身份和在线依赖未核实，风险未解除，详见下文。 |
| AC02 · R2 | **未批准、未执行**。A 未通过，B 未获授权。无冻结、备份、停旧建新、恢复或授权核对证据。 |
| AC03 · R3 | **未批准、未执行**。依赖 B 的冻结基线、恢复结果、业务样本及重启前后身份核对。ARCH-PW-010 r2 新站点验收不能替代。 |
| AC04 · R4 | **未批准、未执行**。尚无 C 放行、实际应用接入、历史业务读取或首次写入边界证据。 |

## 证据与依赖

- 交接记录指向本机 desktop-linux、项目 aiis-ics-arch-database-only、容器前缀 46b6f20309d5、同项目 mysql_data 命名卷及 3307 → 3306，与旧 Compose 结构相符。退出码 0、遗留 unhealthy、无活动映射及镜像 8.4.6 均不能证明数据健康、实际 SQL 版本或 UUID。HostIp 为空，进程名统计不能排除远端、共享用户、任务或自动重连。未见监听不保证后续可绑定。
- 静态复核 deployment 下 database-only.mjs:56–78、117–125，旧 Compose 和 bind 覆盖、mysql-policy.json、bind.mjs:138–142、storage.mjs 与 prepare.mjs。新站点要求路径不存在、端口空闲、回环发布、固定库名 aiis_ics_architecture、MySQL 8.4.6 和表名模式 1。需核实目录共享、独占、权限、实际大小写行为和新旧 UUID。管理入口会调用引擎，创建还可能拉取镜像和运行探针，A 不调用。
- 原容器初始化库名与目标不符只是风险信号。Python 静态地址和端口不指向常规本机 3307，观测 schema 又与默认库不一致。无法据此确定现存库或生效目标。核对 backend-python/settings.py、观测 profile.py:183–187、services/guard.py、common/integration/storage.py 和 PLC sync_v2_maintenance.py，模块可依赖 schema、UUID 或采用记录。仅改端口不能解决绑定。
- backend-csharp/Infrastructure/Persistence/SharedDatabase.cs:43–69、123–165 和 Configuration/LocalQuerySettings.cs 支持交接中的风险判断。若实际为 LocalBusinessDevelopment，要求本机 3307、TLS、指定 UUID、无角色、Host 为 % 和单库 ALL。设置只读事务仍保留账号权限，不能用作 A 指定只读身份。此模式与后续来源限制和最小授权有冲突，需先核实使用方及模式，不能推定 Runtime 相同或自行扩权。

## 独立复算

S 为待迁数据及索引 GiB。固定 45–85 分钟，加每 GiB 10–25 分钟，分档下界按区间端点保守取值。起点为暂停客户端，不含原库此前停机。

| 假定 S | 正常完成（分钟） | 预约 / 最晚中止（分钟） | 正常上界距中止 |
| --- | --- | --- | --- |
| ≤1 | 45–110 | 150 / 120 | 10 |
| >1 至 5 | 55–210 | 240 / 210 | 0 |
| >5 至 10 | 95–335 | 375 / 345 | 10 |

算术成立。各档预留回退 30 分钟，中档按上界没有额外缓冲。应在预计无法按期完成时提前中止，不能等到截止才决定是否开放写入。一旦可能新增写入，禁止按此预算直接切回。原卷原位保留，同盘增量估算 7S + 10 GiB，S 为 5 时需 45 GiB。宿主约 357 GiB 可用不能证明 Docker VM、备份介质及目标均有足够空间。未实测容量、吞吐、锁等待、重启和放行耗时，以上仅供排期，超过 10 GiB 或复杂场景重估。

## 复核方法与限制

- 独立 fresh context，Darwin arm64，Node v22.19.0。正式树 `git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。用 `git status -uall --short` 限定任务目录、`git diff -U0` 审阅四个 PW 索引对应行，交接时两文件未提交，索引为 r1 A developer_handoff。其他工作树改动不归入本次验证。
- `shasum -a 256` 复核 spec.md 为 `806cbea288b6e016dea3eb0ce5934b5db20c3d5f6af5278845990536af18fd39`，tasks.md 为 `31440c0efb7cf21037b78735b2e89767c9a63bb7744e955ef910cb3fa4c68c4f`。与交接一致。索引 `git diff --check` 退出 0。新增文件逐份 `git diff --no-index --check /dev/null <文件>` 无空白诊断，差异码 1。用 `node --input-type=module` 内存断言核验任务 ID、Revision、文档本地链接目标、四个索引和上述预算，退出 0。
- 仅用 cat、rg、sed 等审阅公开源码和文档。现场数据仅来自脱敏记录，未附原始输出，部分拒绝、缺项及筛选命令无逐项数字退出码，不能独立还原。QA 未访问 Docker、数据库、运行目录、私有配置或进程，未重做现场检查。无源码变更，未构建或运行应用测试。

## 解除条件与交接

1. 由 Human Owner 确认原实例、使用方和隔离措施，指定有足够元数据可见性的受限只读身份，另行授权原容器启动时段、执行人及检查后状态。不能隔离写者或存在未经确认的连接时保持暂停。
2. Development 在授权内补齐 SQL UUID、版本、库清单、有效连接与权限，核查大小写冲突及动态引用、跨库依赖和定义者、字符集与排序规则、严格模式、历史时间、引擎、复制、GTID 和事件。补齐容量、备份保管、样本、停复顺序和窗口依据。确认库名不匹配、另有应迁库、远端依赖或需改变权限与绑定策略等实质变化时，停下交 PM 修订并重新审批。
3. 补证后重新交接并独立复核 AC01。B、C 各自另批。无 Human Owner 最终验收，未授权迁移、开放写入、回退、清理旧资产或实机部署。

Development 与本次 QA 均无临时资源。原容器、卷和配置为既有资产，原样保留。协调方资源由协调方另报。

# QA2 · 2026-12-27 · A 第二次离线交接

**AC01 仍为 `qa_blocked`，原容器启动条件未满足。** 按 [第二次交接](tasks.md) 第 58–77 行，Owner 已指示确认安全后再启动原容器，且不新建账号、不迁移。当前缺少可用于 R1 的既有只读身份和启动隔离证据。Development 保持停止符合该条件。AC02–04 仍未批准、未执行，未形成迁移或最终验收结论。

## 账号与启动条件

- [历史记录](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 第 231、238 行证明当时存在写入和 DDL 授权。[SharedDatabase.cs](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 第 43–75、123–166 行区分 3325/3326 隔离身份与本机 3307。后者在 LocalBusinessDevelopment 预检中要求单库 ALL、无转授权、会话只读且全局两项只读开关均关闭。[LocalQuerySettings.cs](../../backend-csharp/Configuration/LocalQuerySettings.cs) 第 50–101 行在该连接上查授权、核对本库元数据并回滚。此路径不能证明账号仅有读权，也不能排除其他库、连接或任务。当前有效授权未知，不能认定原库没有其他既有只读账号。
- [专用配置检查](../../backend-csharp/scripts/local_preflight.py) 第 19–20、221–244 行与交接的路径规则相符。容器初始化项与 C# 静态项相符仅提供候选身份，未证实 SQL UUID、当前库名和实际连接。与 Python 静态项、目标固定库名的差异仍须核实。
- [旧 Compose](../../deployment/docker-compose.database-only.yml) 未限定回环，历史第 301 行记录过双栈通配。交接时源已停，未见额外挂接或 3307 监听，不能证明启动后入站受限。18108、5190 的进程归属提示客户端风险，不能证明实际连接或写入模式。未排除自动重连、定时任务及库内事件，不能以只读会话保障启动安全。

## 复核记录与交接

独立 fresh context，Darwin arm64。正式树 `git rev-parse HEAD` 与 QA1 相同，`shasum -a 256` 核对 spec 未变、tasks 为 `6c8f6e1bfda3cdb5a694990c4d053cd72d3c84b4ddbf15ea1776c3f77310fa5b`。用 `node --input-type=module` 内存断言确认前 10913 字节匹配 QA1 摘要，仅追加 5083 字节，三文件 ID、Revision 与本地链接目标核验通过，退出 0。定向 `git diff` 核对四个索引状态和上述公开文件，索引 `git diff --check` 退出 0。三文件未跟踪，逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。现场仅依据脱敏交接，未独立访问 Docker、SQL、运行目录、私有配置或进程，未运行应用。无新容量证据，QA1 预算仍为假设。

交 Human Owner / DBA 确认既有身份的只读授权及元数据可见范围、客户端与入站隔离、启动时任务风险和检查后状态。条件具备后由 Development 按授权补齐 QA1 所列 R1 证据并重新交接。若只能使用广权身份、需改权或改变目标库名，先交 PM 复审。当前不启库、不建账号、不迁移。

本轮 Development 与 QA 均无临时资源。原容器、卷及配置为既有资产，未清退。

# QA3 · 2026-12-27 · r2 A 启动前离线复核

**AC01 仍为 `qa_blocked`，保持原库停止。** [§7.2–7.5](spec.md) 的条件批准和 [Development 第 79–123 行](tasks.md) 的两项补充指示一致。自动写入有相关配置或不确定、3307 没有可确认的隔离措施，任一项即禁止启动。两项均未解除。AC02–04 未批准、未执行。没有实测容量或新停机估算，QA1 的预算仍为假设。无迁移、切换或最终验收结论。

## 启动前证据

- 第 87–90 行仅记录当次原容器已退出、原卷及网络定向计数和端口观察。入口参数与镜像一致无法排除持久化设置、事件、复制恢复、启动或连接时脚本。须由 Owner/DBA 提供与该实例及停机时点相符、仍有效的记录和启动策略。禁止先启动取证。
- [旧 Compose](../../deployment/docker-compose.database-only.yml) 的端口未限定回环，且定义了容器内经 TCP 的 mysqladmin 健康检查。须核实原容器实际健康检查及其连接影响，不能将只用 socket 的检查计划视为实例没有其他连接。历史双栈通配、HostIp 空、停机时无监听或 5190/18108 已停，均不能证明 Docker 实际转发路径、宿主、容器直连、连接池和定时任务已隔离。两应用不代为重启。
- [BE-025 第 231、236、238、301、303 行](../ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 区分了历史管理通道与应用 TCP/TLS，历史无事件及广权账号核验不证明当前状态。[C# 连接校验](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 也不能证明本地 socket 的匹配主体和认证政策。缺 DBA 对候选账号可用该通道、精确 Host、授权上限、源库与 UUID 的有效确认。禁止试密、换号、改权或降级认证。

## 查询与控制复核

- 第 97–112 行共 16 项。1–5 先设并核会话只读、显式开只读事务，再按主体、角色、版本、UUID、源库与完整授权集合逐项放行。会话变量不能单独证明实际事务状态，须确认开启成功并持续同连接。任何身份不符立即退出。仅未来目标名不同也缺 Owner 明示的统计例外，不能进入 6–15。失败时连接仍可用则回滚并断开。
- 6 为变量，7–15 为按默认库限定的可见元数据统计。第 9 项仅初筛名称折叠，11–13 的出向关系或触发对象统计不覆盖正文、隐藏及入向依赖。空集、NULL 或不可见均不能证明无风险。16 为回滚。未验证 SQL 语法、实际可见性、授权匹配或客户端行为，清单不具备执行放行条件。
- 第 118–121 行覆盖就绪 90 秒、客户端起算 60 秒和启动后 180 秒取早结束、总计 300 秒留至少 120 秒正常停回并核退出、端口解除和原卷。缺已审时段、值守人、固定查询及结果判据、正常停回预案，也未证明安全无回显输入、禁默认配置及重连、同连接逐条判定、结果分界、脱敏、限时取消和失败回滚能力。普通批处理无法替代上述控制。本次未授权制作或运行工具。

## 方法与交接

独立 fresh context，正式工作树 Darwin arm64，Node v22.19.0。`git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。`git status --short -uall` 定向确认三文件均未跟踪。`shasum -a 256` 核对 spec 为 `0341c54dec8fd8024b019f228958df0a76c57112770eacc42ad44e826450c0f9`，tasks 为 `9ec231902e6f3607a81cdf6bab54abcc610965cb6a0eebf2931abc0237d67967`，更新前 checklist 为 `fad6cb772550bd84dea894093d259db3382146422bb9cf17983571170716a289`。r1 tasks 摘要与 QA2 记录一致，未持有旧文件作逐字差异复原。

定向 `git diff -U0 HEAD` 核对四个索引交接行，`git diff --check HEAD` 退出 0。三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。`node --input-type=module` 内存核查摘要、ID、Revision、QA1/QA2 正文、链接目标、索引、语句顺序与时间余量，退出 0。仅审文档与公开源码。现场状态依赖脱敏交接，未访问 Docker、数据库、网络、端口、进程、真实配置或私有材料，未运行应用、构建或 SQL。

交 Human Owner。维持停机，待上述证据齐备及 §7 所需事项全部审定，再由 Development 按有效指示重新核实原实例身份、独占和隔离条件并交接。不得自动启动。即使后续完成单次检查，仍须补齐 R1 可见性、依赖、兼容性与预算并独立复核。

本轮 Development 与 QA 均无临时资源。既有原容器、卷和配置未动。

# QA4 · 2026-12-27 · r3 A 单次预检离线复核

**r3 A 为 `qa_failed`，AC01 仍为 `qa_blocked`。** [§8、§8.1](spec.md#root-review)批准一次启动、容器内已有 root 只读查元数据并停回。按[交接第 125–150 行](tasks.md)，遇到未知线程即停止统计并正常停回，处理正确。第 3 项要求的健康检查区分没有实现。源库名与固定目标名不符，容量未测。单次授权已用尽，保持停机。AC02、AC03 所属 B 和 AC04 所属 C 均未批准、未执行。未迁移，未放行，未经 Human Owner 终验。

## 现场证据与判据

- §8 第 1、2 项。脚本第 32–69、124–147 行和 JSONL 第 1–3 行支持启动前已核本机引擎、原项目、完整 ID、镜像、原卷、网络、端口及已知客户端。一次启动路径使用原 ID，运行时复核独占挂载和网络，3307 有两项通配映射，5.70 秒就绪。记录为汇总，无法独立排除其他客户端、自动重连、启动写入或证明网络隔离。§8 已接受相应剩余风险。
- 第 3、4 项。第 70–78、95–117 行显示首批为显式只读事务、两条固定元数据查询、回滚。容器内使用已有凭据，未见检查命令将密码值放入参数、文件或回传日志。客户端禁重连。第 4 行证明检查连接命中本地 root、Socket、8.4.6、预期 UUID 与源库名，且源库名不同于[固定目标](../../deployment/database-only.mjs)。仅此差异按 §8 允许继续统计。
- 第 5 行依次为其他前台线程、其他 InnoDB 事务、复制连接配置、连接状态、应用状态、非离线组成员，结果为 `[1,0,0,0,0,0]`。调度器 ON，启用事件 0。第 117 行要求六项和启用事件均为零，唯一触发项是前台线程 1。客户端正常返回后才进入结果判断。第 7 行的 first / ValueError 与脚本整体退出 1 相符。未执行第二批，不能推断期间有业务写入，也不能证明全程无写入。
- 第 5 项。第 154–168 行的 finally 先对原 ID 正常停回并核验，再报告中止。第 6 行记录上海时间 14:29:16，距启动 6.63 秒，退出码 0、无 OOM、映射已解除、原卷保留。满足就绪 90 秒、单连接 60 秒、查询 180 秒、总计 300 秒及至少 120 秒停回余量。只证明此次路径，未演练超时或停回失败。未见读业务行、建号、改权、备份、切换、重启应用或更改既有配置的执行路径。

## F-R3-QA4-01 · 未区分原健康检查

[旧 Compose](../../deployment/docker-compose.database-only.yml)第 15–17 行声明回环 TCP 的 mysqladmin ping。脚本第 69 行只取健康状态，第 72 行只排除本连接与事件调度线程，对其余有 PROCESSLIST_ID 的前台线程统一计数。脚本未核对实际健康检查定义，也未保留可关联探针与该线程的依据。本次健康状态、检查连接的 Socket 类型和其他事务为零均不能确定该线程是谁。不能把它归为探针、业务客户端或外部写者，也不能直接扣减一个计数。

交 Development 说明可核实的区分依据和无法确认时的停止规则。现有记录不足以追认线程归属。不得据此返工交接重跑现场。若需新增取证或调整判据，先交 PM 修订并获 Human Owner 明确批准，仍须对未知连接立即停回。

## AC01、停机估算与交接

即使解决线程归属，源库名差异仍须 PM 重审。还缺非系统库清单、表名折叠冲突、引擎、数据和索引大小、对象及跨库依赖、时区与 GTID 等统计，以及新 UUID 下的实际应用绑定、授权与写者隔离证据。不得自动改名或变更权限。

复算 QA1 的条件预算成立。自暂停客户端起，固定 45–85 分钟，加每 GiB 数据及索引 10–25 分钟。按 1、5、10 GiB 上限，正常上界分别为 110、210、335 分钟，预约 150、240、375 分钟，最迟第 120、210、345 分钟中止。各留 30 分钟回退，中档无额外缓冲。只有另批并确认无新写入时才能按此回退。当前无容量和吞吐实测，无法选档。6.63 秒仅是本次预检窗口。

## 独立检查与资源

Fresh context，Darwin arm64，Node v22.19.0。正式树 `git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。定向 `git status --short -uall` 确认三文件未跟踪，`git diff -U0 HEAD` 核对四个 PW 索引均指向本次交接，索引 `git diff --check HEAD` 退出 0。三文件各自 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。

`shasum -a 256` 与 `node --input-type=module` 内存核验通过，退出 0。spec 为 `e08e810199da11336c3a431d4c4fbf79f37ae665b12de4e6c87854006d9faa5c`，tasks 为 `bd3d6195cf6e3a0b8a2a567f7651fdc4e0715d08b72d9bc935b59c10e41256ad`，原 checklist 为 `76a239ddcb780bb876c2661870444e06664ea01819bb6c83cb59e534cef16cca`。r2 tasks 历史摘要与 QA3 相符，未持有旧文件逐字比对。复核本地链接、索引、QA1–3 历史、时间和预算。仅读脚本与七行 JSONL，未执行任何预检入口、Docker、SQL、应用或现场探测，未访问真实配置或凭据。无交付源码变动，不涉及应用构建。

QA 无临时资源，未清退。Development 未新建容器、卷或网络。保留 Git 忽略的 `.local/ARCH-PW-011/r3/check.py` 和 `window.jsonl`，摘要分别为 `d26361d0554748eefb9c160907f36c94ff9c84cb27dc983bc841e43afaeb5932`、`b679568ee197c7dcf0c80737435b956cd31c50fedd80c1abf1c1e1336f048a0d`，供复核并保留独占创建日志的防重复条件。验收后由协调方确认必要证据已持久化、无依赖再定向清退。既有容器、卷、网络和配置保留。

# QA5 · 2026-12-27 · r4 A 离线复核

**仅 [§9.3–9.4](spec.md#health-review) 离线判据与合成验证为 `qa_passed`。** [Development 交接](tasks.md)与正式工作树一致。F-R3-QA4-01 在离线工具中已有探针时间和线程两项独立检查。r3 旧线程仍无法归因，原窗口已用尽。交 Human Owner 决定是否另批一次现场只读窗口，获批前保持原库停止。

| 复核范围 | 独立结果与证据 |
| --- | --- |
| §9.1 第 1、2 项 | `review.py` 第 243–339、361–388 行与[旧 Compose](../../deployment/docker-compose.database-only.yml)的回环 TCP 前台探针、10 秒间隔、5 秒超时、10 次重试和 30 秒启动期一致。按 5 秒启动间隔保守留出 250 毫秒。合成正例首探针结束、首批下界、上界和紧接探针起点依次为本轮第 6、7、8、16 秒。须核实际相邻记录、同一启动及重启计数、引擎时钟与单调时间。旧记录单独出现、混入、跨启动、下一条缺失或失败、相等、交叠、倒退、跨界及等待达 17 秒均未进入统计。 |
| §9.1 第 3–5 项 | 第 69–77、103–155、166–242 行按七个字段联合分类并核计数，保留无会话 ID 的线程。仅精确自身 Socket、限定后台、状态相符的调度器及至多一个特定 GTID 内部组合可通过。未知、同源伪装、并发、字段矛盾及等待后新接入均阻断。第二批同一只读连接先复核身份、线程、其他事务、复制和启用事件，控制端通过后才发统计。未按数量扣除探针。正例只发生一次第二批和一次统计，安全反例无统计、无重试。 |
| §9.2 原名 | 第 78–93、125–128、156–188 行和 `cases.py` 第 109–113 行覆盖小写下划线候选、混合大小写、系统名、保守字符集外名称、多库、库名及表视图折叠冲突。风险样本保留容量汇总并排除候选，所有样本均禁止迁移。下划线标志仅提示授权转义，未核实实际授权。优先保留合规原名仍需另批[管理器](../../deployment/database-only.mjs)首建和后续校验适配，核查新 UUID、Python 绑定与 C# 连接、TLS 和权限。 |
| §9.3 失败与停回 | 第 225–242、294–360、377–403 行有连接回滚退出和窗口最终停回路径。就绪限 90 秒，单连接预算 50 秒，查询截止第 165 秒，总预算 299 秒。第 44–108 行合成用例核启动、停回各一次，停回异常不重试、不报核验成功。分隔符用内存流核对。未实测客户端超时退出、实际回滚或停回。 |
| AC01–04 | AC01 仍为 `qa_blocked`。无本轮实际探针边界、线程分类、容量、依赖或原名兼容性结论，QA1 预算仍仅为假设。通配发布、启动自动写入、采样之间短连接风险仍在。管理器变更、B（AC02–03）、C（AC04）、备份、迁移及切换均未批准、未执行，无 Human Owner 终验。 |

## 独立检查与资源

Fresh context，Darwin arm64。正式树 `git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。定向 `git status --short -uall` 显示三文件未跟踪，`git diff -U0 HEAD` 核 PW 双语 PLAN 与任务目录的交接行，`git diff --check HEAD` 限四个索引退出 0。三文件和两个脚本逐份 `git diff --no-index --check /dev/null <文件>` 均为新增差异码 1，无空白诊断。仅改本文件头部及追加 QA5，其他既有改动不归入本次。

`shasum -a 256` 退出 0。spec、tasks 和更新前 checklist 依次为 `65903e598a52fc0e97e9db2713ba5446bd2731c9a1eb38320729e9bd459d80bb`、`e3d88176ea1a106bfce3e9d2f467c88c345392bacb6d968bad8b13d73e5d30c8`、`fd6bcaf8beb64ba65859e41cd0ff7012f87db62bc0663c1f71d0594851a0b686`。review.py 与 cases.py 分别为 `4787721866bc6049009fa61e1cef1775daf972f57ab4302f769c9c59844d15f7` 和 `2af8569dc1174a880ca5783ffcc4391eadf76ece6146efc75dcd839b6f96b387`。

先审查两脚本，确认合成入口替换现场调用、禁用子进程。仓根仅运行一次 `platform-world/backend-python/.venv/bin/python -IBS .local/ARCH-PW-011/r4/cases.py`，退出 0，输出 `offline checks: 64 passed`。未调用现场入口、Docker、数据库、端口、进程或网络探测，未访问真实配置或凭据。实际引擎默认值、线程字段、SQL、管道、时限及退出结果仍待另批窗口核验，任何不明条件均须停止，禁止自行重试。

QA 无临时资源，未清退。保留 `.local/ARCH-PW-011/r4/` 的 review.py、cases.py 供后续核对和可能获批的现场窗口使用，保留 QA4 所列 r3 脚本与脱敏记录供审计和防重复。验收后由协调方确认必要证据已归档且无依赖再定向清退。原容器、卷、配置和应用均未动。

# QA6 · 2026-12-27 · r4 A §9.5 入口失败复核

**F-R4-QA6-01 · 入口 `qa_failed`，AC01 仍为 `qa_blocked`。** [本次交接](tasks.md)记录 15:02:09 +08:00 退出 1、`pre / TypeError`。正式树 HEAD 同 QA5，`shasum -a 256` 核对 [§9.5](spec.md#health-review)、原 checklist 和 review.py 与交接一致，tasks 为 `af9cf6c7857ff31a7da44a23a2efebcff9a18ffc56f2d3d386490414f23a46ca`。独立离线执行项目 Python 3.13.3 `-IBS` 的 `inspect.signature(pathlib.Path.open)`，两项命令均退出 0。

`review.py:379` 的 `opener` 不在签名中，参数绑定即失败，未创建日志。第 371–376 行捕获异常并返回 False，未到第 380 行 `prepare()` 或第 402 行 `window()`。该调用未接触 Docker、配置或 SQL，无本次启动需停回。QA 未运行脚本、合成用例或现场检查。当前容器状态未复核，容量及原名兼容性仍缺证。

交 Development 仅离线修复并覆盖真实入口的独占创建、0600 权限及重复拒绝。新摘要经独立复核通过后，现场须由 Human Owner 另批，不得沿用本次授权重试。B、C 和迁移未批准，未终验。

QA 无新增临时资源，未清退。QA5 所列 r3、r4 资源保留供审计及返工，验收归档且无依赖后定向清退。

# QA7 · 2026-12-27 · r4 A 入口离线回归

**仅 [F-R4-QA6-01 离线返工](tasks.md) 为 `qa_passed`，该缺陷关闭。** AC01 仍为 `qa_blocked`。未核现场状态、探针与线程、容量或原名兼容性。交 Human Owner 决定是否另批 [§9](spec.md#health-review) 现场只读窗口，不沿用 §9.5 重试。管理器改造、AC02–04、迁移及切换未批准，未终验。

独立 fresh context，Darwin arm64，正式树 HEAD 同 QA5。四个 PW 索引的 `git diff --check HEAD` 及 `shasum -a 256` 均退出 0。spec 同 §9.5 交接，tasks 为 `b877495f0e618865bd27cb80112179c42a8ba53170c98e50de645478516fd83a`，原 checklist 为 `e4ad51f35332e671a76c501b0755b6ab03964c16b88544c26d40998aff6ab451`。review.py 为 `df085adfe7899a07ce807158c38b9e2fe50094e6cbeeadff45ca33527f341ac5`，entry.py 为 `254b299a05b0757a5d58bd20bc23a2ad3dca9825ace2abe3e178da2d4916f33f`。用 sed 仅在管道中还原第 379 行即得到 QA5 摘要，确认只将 Path.open 改为内置 open。cases.py 摘要未变，复用 QA5。

静态确认现场依赖已替换，子进程和用户目录访问被拦截。仓根仅运行一次 `platform-world/backend-python/.venv/bin/python -IBS .local/ARCH-PW-011/r4/entry.py`，退出 0。日志实测 0600，重复调用被拒且原内容不变。模拟两批成功及第二批异常均各启动、停回和核验一次。未调用真实 Docker、SQL、进程、端口或网络探测，未访问配置与凭据。

临时子目录及合成日志已自动回收，r4 根未生成 window.jsonl。保留 `.local/ARCH-PW-011/r4/` 三脚本及 QA4 所列 r3 证据供审计，验收归档且无依赖后由协调方定向清退。

# QA8 · 2026-12-27 · r4 A 修复版现场补检离线复核

**[§9.6](spec.md#health-review) 单次补检交接为 `qa_passed`，迁移准备 AC01 仍为 `qa_blocked`。** [交接第 190–218 行](tasks.md)与脚本及十行脱敏记录相符。原库已正常停回，不再重试。交 Human Owner 审阅，管理器及应用改动、B（AC02–03）、C（AC04）未批准、未实施，未终验。

- **探针与时间**。日志第 1–6 行及 review.py:243–339 核对定义、同一次启动与连续成功记录。相对引擎启动，探针一 5.056847461–5.104559044 秒，首批上下界 5.319006294–5.460403628 秒，探针二 15.105941216–15.149434382 秒。严格分离。首批上界、第二次取证分别距首次结束 0.356、10.262 秒，小于 4.75、17 秒。
- **只读及停回**。第 3–4、7–8 行与脚本第 69–242 行支持两批均核本地 root Socket、8.4.6、预期 UUID 和源库。各有后台 34、调度器 1（ON）、内部 GTID 线程 1、自身 1，未知 0。其他活动事务、复制检查项及启用事件均 0。显式只读事务，第二批同连接复核通过后才发元数据统计，均回滚断开。不能追认 r3 未知线程或排除通配发布期间短连接、启动写入。第 2、10 行及脚本第 46–59、340–403 行支持原 ID 一启一停，上海时间 15:09:17 核验完成，共 16.639 秒，退出码 0、无 OOM、两项 3307 映射已解除，原卷和网络保留。满足 §8 各时限及停回余量。
- **原名和阻塞**。第 9 行为 1 个非系统库、77 张 InnoDB 表、约 5,550 行、34 个外键，跨库外键、视图、例程、事件均 0。源大小写两变量均 0，目标模式 1。原名符合小写子集，库及表／视图折叠冲突均 0，与固定名不同。3 个触发器仍须核定义者、限定引用、顺序和权限，因此 `name_candidate=false`、`migration_allowed=false`。优先保留原名仅为建议。需另批管理器首建锁名及全周期校验，核下划线授权范围、应用 SQL、新 UUID、Python 绑定、C# TLS 与权限、历史时间及写者隔离。
- **排期**。数据与索引合计 5,292,032 + 2,686,976 = 7,979,008 字节（7.609375 MiB），为元数据估算。复算 QA1 公式得 45.07–85.19 分钟，向外取整约 **45–86 分钟**。假设上述阻塞已解除且人员、镜像和备份条件就绪，吞吐及放行等待未实测。建议同盘额外预留至少 11 GiB，预约 150 分钟，自暂停起最迟第 120 分钟中止，留至少 30 分钟回退。另获授权且确认无新写入方可切回，否则冻结、保全并另批对账。

独立 fresh context，Mac 正式树 HEAD 同 QA5，三文件未跟踪。复用 QA5、QA7，仅静态审阅。定向 `git diff --check HEAD`、`test -f`、`stat`（日志 0600）、`awk` 复算及 `shasum -a 256` 均退出 0。spec、tasks、更新前 checklist 依次为 `a43c079326c73301035ceccfd51907e3b211556cf7fa6390b3dc804608242b0e`、`6842530f2ac7850c2b14630b5b6856defd8962c945b67af4b8925c16560c88a9`、`b5274994704db3cc37690b8d472fd4ad9f53ed9267a8626628ce9f3dc268d256`。review.py 同 QA7，window.jsonl 为 `3542cbfda2219a42552c02a321ea6058ad174be2647ab007013bbd8c137fb9f3`。五份文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。未执行脚本或接触现场、配置与凭据。

QA 无新增临时资源，未清退。保留 `.local/ARCH-PW-011/r4/` 三脚本及 window.jsonl 和 QA4 所列 r3 证据供审计、防重复，验收归档并确认无依赖后由协调方定向清退。

<a id="r5-offline-qa"></a>

# QA9 · 2026-12-27 · r5 A 离线准备

**[§10.2 离线交接](tasks.md#r5-offline)为 `qa_failed`，AC01 仍为 `qa_blocked`。** [§10.5](spec.md#keep-name-review) 仅批准公开源码和既有脱敏记录复核。失败项可在此范围内处理。现场缺证单列，不要求启动原库或验证真实客户端。AC02–04 未批、未执行，未迁移、未切换、未终验。

## F-R5-QA9-01 · §10.2 第 4 项离线核对不完整

[交接第 243–245 行](tasks.md#r5-offline)列出导出候选及定义者运行权限，将创建者资格、binlog 限制和选项组合留作后续核实，缺少现有入口实际提供哪些条件、哪些不能沿用的核对结果。这会影响能否按原方案装回三个触发器。

- [独立库入口第 188–190 行](../../deployment/database-only.mjs)调用 [mysqlCommand(false,true)](../../deployment/bind.mjs)，只传表名模式 1。Dev 的 `--skip-log-bin` 不适用。[初始化助手第 112 行](../../deployment/init-db.mjs)另检查 `log_bin=0` 或 `log_bin_trust_function_creators=1`，独立库首建的 SQL 身份检查没有此项。该助手的判据不能直接证明 DBA 可指定其他定义者或证明目标当前取值。请 Development 写明创建者与锁定定义者分别需要核什么、现有证据及缺项，结合[授权参考第 140、177–192 行](../../deployment/windows/external.zh-CN.md)列明不能证明获准创建、需要扩权或改全局策略时的停止条件。禁止套用其他入口的改参或初始化步骤。
- [现有备份源码第 52–57 行](../../deployment/windows/backup.mjs)有单事务、二进制、表空间、GTID 选项，也会建账号并带出触发器，不能直接复用。请按 §10.2 第 4 项区分可静态印证的选项、与旧组合的差异、仅有方案依据或仍待核实的默认行为。没有离线证据的版本细节保持待证。仅补文档，重新交独立 QA，不运行工具或扩大测试。

## 其余核对与待确认事项

- **§10.2 第 1–3 项**。[逐连接校验第 33–76、102–166 行](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)与[预检第 39–79 行](../../backend-csharp/Configuration/LocalQuerySettings.cs)支持本地 Host 为 %、单库 ALL、无角色和转授权、TLS、时区及 UUID 约束，预检只读仍保留广权。收窄授权需另批适配两处并复核目录与登录绑定。Python [观测](../../backend-python/app/equipment_observation/services/guard.py)、[集成](../../backend-python/common/integration/storage.py)和 [PLC](../../backend-python/app/plc_facts/crud/sync_v2_maintenance.py)均有各自目标约束。交接已列出隔离、保管与回退清单，实际覆盖、责任人、样本、首接端与权限仍待确认。
- **交接后新增输入**。协调方转达用户原话「python-ts C#-js 两个源码版本都会用这个库。如果本地的prod版本也会用。」不倒推为本快照失败原因。后续在 §10.2 内分列两套源码及本地 Prod 的使用路径、连接来源、回环可达性和绑定、隔离与回退条件。确认 Prod 实际形态及是否接入，不能推定已授权重配、放宽网络或同时切换。
- **§10.2 第 4 项及 AC01**。[触发器源码第 24–46 行](../../backend-python/alembic/versions/20261124_1000_a1c307f8d2e4_acquisition_table_names.py)支持追加校验并写事件、拒绝更新和限制删除。先结构后数据再装触发器、逐表比对、无新增写入且另批才恢复旧服务的顺序符合 r5。QA8 只确认当次停回、三个触发器数量及原名初筛。[012 终验](../ARCH-PW-012-database-only-name-selection/checklist.md)限离线选名与登记。历史 2047 不能推断新版 socket 调用结果。仍缺持续隔离、有效身份与权限、实际定义和依赖、时间语义及回退条件。原库现状和目标可用性未核。沿用 7,979,008 字节估算，复算约 45–86 分钟，预约 150 分钟，最迟第 120 分钟中止，余 30 分钟，另留至少 11 GiB。吞吐、人员与等待未实测。

## 独立检查与资源

Fresh context，Darwin arm64，Node v22.19.0。正式树 `git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。定向 `git status --short -uall` 确认三文件未跟踪，`git diff -U0 HEAD` 核 PW 双语 PLAN 和目录交接行，四索引 `git diff --check HEAD` 退出 0。三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。以 cat、rg、sed 审公开源码及记录，`shasum -a 256` 核管理器两文件与 012 交付摘要一致。

spec、tasks、更新前 checklist 的 SHA-256 分别为 `28986a05ebfb4136278c631a51afc36754e2c27d4abd1946007fd87090b5dc93`、`d493e4486de12478ef48099d07b764aaf121bca3a69f24401776b3d4b28798b4`、`9f861280ad2e1ddac64142b08a52b9524031e6c0f7ba5a0615a8e99eb258234b`。tasks 第 9–218 行含末尾换行摘要 `f73d3ff4e4297ca2d74fca7c7bff0a71f1e83c2b88f553c07927669e499ff2e5` 与交接基线一致。仅更新本文件头和追加 QA9。`node --input-type=module` 内存核对摘要、历史正文、元数据、本地链接与预算，退出 0。未联网或读私有材料、运行目录与临时记录，未查进程、端口或调用 Docker、数据库、服务及测试矩阵。

上述内存检查首次退出 1，原因是四索引已由交接时的 `developer_handoff` 同步为 `qa_failed`。按实际阶段复核后退出 0，127 处本地链接含 17 处锚点均通过，QA1–8 正文未变。

本轮 Development 与 QA 无新增临时资源，未清退。按 QA8 登记保留 `.local/ARCH-PW-011/r3/`、`.local/ARCH-PW-011/r4/` 供审计及防重复，未复查目录。验收归档并确认无依赖后由协调方定向清退。既有资产不动。

<a id="r5-qa10"></a>

# QA10 · 2026-12-27 · r5 A 离线返工复核

**仅 [§10.2 离线准备](spec.md#keep-name-review) 为 `qa_passed`，[F-R5-QA9-01](#r5-offline-qa) 关闭。AC01 仍为 `qa_blocked`。** [返工交接第 253–275 行](tasks.md#r5-offline-update)补足了可由公开源码核实的条件。沿用 QA9 未受影响的结论。交 Human Owner 审阅离线结果，未作最终验收。

| 验收范围 | 独立复核与限制 |
| --- | --- |
| §10.2 第 4 项 · 导出 | [备份实现第 52–61 行](../../deployment/windows/backup.mjs)支持单库、utf8mb4、单事务、十六进制二进制值、排除表空间和关闭 GTID 注入的组合。该入口还改账号权限并显式带出触发器，不能照用。两份导出均排除触发器、三份定义另存，冻结写入与 DDL 贯穿基线和两次快照。结构与数据分段及抑制删表、锁表、禁用索引等选项仍为候选。8.4.6 实际客户端、默认组选项顺序、字符集与时间转换、产物语句边界未实测，无法确认即停。 |
| §10.2 第 4 项 · 创建与运行 | [管理器第 56、188 行](../../deployment/database-only.mjs)与 [bind 第 6–10 行](../../deployment/bind.mjs)证实独立库未传 Dev 的禁用 binlog 和 TLS 文件参数，身份查询未取日志策略。[初始化助手第 112 行](../../deployment/init-db.mjs)的二选一判据不能证明目标实值或创建资格。交接分别要求核创建者的 TRIGGER、指定其他主体的资格和日志开启且信任关闭时的额外权限，核锁定定义者的存在、三项映射及各表运行权。与[外部库参考第 140、177–192 行](../../deployment/windows/external.zh-CN.md)的账号安排有别。不得改全局策略或自行扩权。需撤销临时权并保留运行权。未核实际定义、权限或触发效果。 |
| §10.2 第 1–3 项 · 使用方 | 两套宿主源码均纳入，共库首接顺序待 Owner 指定。Python 旧静态目标及模块绑定须逐项核实，C# 受限授权仍须另批适配。分端冻结、重绑、重新登录、比对和回退已列明。C 只准放行指定一端，其他端仍须另批。Docker Dev 使用内置库。[部署说明](../../deployment/README.zh-CN.md)区分源码与生产库。本地 Prod 仅列潜在使用方。[Python 基础文件](../../deployment/python-typescript/docker-compose.prod.yml)有宿主网关和自动重启，[内网覆盖](../../deployment/docker-compose.app-private.yml)清除该映射并加入外部网络。[C# 生产入口](../../deployment/csharp-javascript/docker-compose.prod.yml)依赖外部网络和只读配置，[Runtime](../../backend-csharp/Configuration/RuntimeStartup.cs)与 [SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)另核 CA、VerifyFull、来源及权限档。均不能证明容器能访问宿主回环。启用状况、形态与合库边界待确认，未批准接入。 |
| AC01–04 | 仍缺有效客户端与写者清单、持续隔离、源端实际触发器和依赖、时间语义、权限与新身份绑定方案、保管和回退责任及窗口授权。须按 §10.3 另批并补证后复核 AC01。AC02–04 未批、未执行。未重新核原库现状，无目标可用、恢复或切换结论。 |

独立 fresh context，Darwin arm64，Node v22.19.0。正式树 `git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。定向 `git status --short -uall` 确认三文件未跟踪，按当前工作树审阅公开源码及差异，未将既有改动归入返工。四个 PW 索引交接行经 `git diff -U0 HEAD` 核对，`git diff --check HEAD` 限四索引退出 0。三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。

`shasum -a 256` 核 spec、tasks、原 checklist 依次为 `28986a05ebfb4136278c631a51afc36754e2c27d4abd1946007fd87090b5dc93`、`f7a022143b2d528bedb45f8e3ecbbc85915ffdd3fe0184dd302aa095609c315f`、`80256fa15ab3e2c06aa15dff8bcb93cb0ef3725c8becd9e3f9a59c9ea5f528b8`。tasks 第 9–251 行含换行摘要 `834351b108e986923d3097af71bdd862eed22c7aa77b8be268fe49b4670f7444` 匹配交接。以 cat、rg、sed、nl 核对源码，`node --input-type=module` 内存核对本地链接、锚点与历史正文，退出 0。仅改本文件头和追加 QA10。未联网、读取真实配置或凭据、访问现场及临时目录、查询端口或进程、运行部署工具、SQL 或测试。

本轮无新增临时资源，未清退。沿用 QA8 登记的 `.local/ARCH-PW-011/r3/`、`.local/ARCH-PW-011/r4/` 供审计及防重复，未复查。验收归档并确认无依赖后由协调方定向清退。原库及既有资产未动。

<a id="r5-config-qa"></a>

# QA11 · 2026-12-27 · r5 A 使用方澄清

**[§10.2 使用方增量](tasks.md#r5-config-selection) 静态复核 `qa_passed`，AC01 仍为 `qa_blocked`。** 本节更新 [QA10](#r5-qa10) 中两套源码均纳入的判断，其余结论沿用。源码与 Prod 各自按配置选库，有外置库用外置库，没有才显式选择本地独立库，连接失败不自动换库。仅实际依赖原库的客户端及后台写者纳入停写与回退。Prod 共库、改网和联调不构成前提。[Docker Dev](../../deployment/README.zh-CN.md) 仍共用内置库。

选库原则不能证明实际连接或可达性。[Python 设置](../../backend-python/settings.py)按配置取目标，[C# 本地模式](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)限回环 3307，若需接入，收窄来源与权限仍须另批适配并同步[预检](../../backend-csharp/Configuration/LocalQuerySettings.cs)。交 Human Owner 确认实际使用方、拟首接端及所需权限。未知写者未排除不开窗。仍缺隔离、新 UUID 与模块绑定、三个触发器定义与权限及回退条件等证据。仅无新写入且另批才可恢复旧服务。未批准 [§10.3](spec.md#keep-name-review) 或执行 AC02–04，未确认现场可用性，未终验。

独立 fresh context，Darwin arm64，Node v22.19.0，正式树 HEAD 同 QA10。三文件未跟踪，`shasum -a 256` 核 spec 同 QA10，tasks 为 `c69ebe92f744e61601c39eb4677022809f94850b029f22a8550f095cf1828fe4`，第 9–275 行含换行与交接摘要一致，原 checklist 为 `88800bb8dd2ba87b593d6ec7692f2ac45cea70c926647aa37f1df0e2c43dc7d7`。以 rg、sed、git diff 核公开材料和四索引，索引 `git diff --check HEAD`、Node 内存核对增量链接、锚点及历史正文均退出 0。三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅更新本文件交接头及追加 QA11，未重跑测试、联网、访问现场、私有配置或临时目录。

本轮无新增或清退资源。QA8 登记的 `.local/ARCH-PW-011/r3/`、`.local/ARCH-PW-011/r4/` 仍供审计及防重复，验收归档且无依赖后由协调方定向清退。

<a id="r6-qa12"></a>

# QA12 · ARCH-PW-011 r6 离线命令与清单

**[r6 交接](tasks.md#r6-offline) 静态复核为 `qa_failed`。** 按 [§11.5](spec.md#short-window-review) 交 Development 仅返工审阅文本，再交新的独立 Verification。禁止试跑。现场 AC01 仍为 `qa_blocked`，AC02–04 未批准、未执行。无迁移、可用性或 Human Owner 终验结论。

## 需返工的命令与判据

1. **F-R6-QA12-01 · 线程分类缺失 ID 类别。** tasks.md 第 342–343、352 行要求沿用 §9.1 与第 161 行的联合判据，其中 GTID 特例要求存在其他会话 ID。但 `PROCESSLIST_ID <=> CONNECTION_ID()` 对缺 ID 和不同于自身的非空 ID 均返回 0。其余字段相同时，值守方无法排除字段矛盾。两批及后续同类检查须在内存保留“自身、其他非空、缺失”三类，明确允许的组合，异常阻断，不记录原始标识。QA5、QA8 的历史结果不覆盖本模板。
2. **F-R6-QA12-02 · 端口检查退出码冲突。** 第 311 行规定所有非零退出立即中止。第 316、323–325 行要在无匹配时继续，而第 67、89 行同一 `lsof` 形式无匹配返回 1，命中返回 0。照总则处理会使空闲路径也停在启动前。请明确仅此检查的判定优先级，区分已确认无匹配、命中和工具失败。保留权限、完整可见性、诊断与引擎发布复核条件，禁止将所有 1 一律放行。停回及释放端口复核使用同一规则。
3. **F-R6-QA12-03 · 恢复与比对缺少逐句警告判据。** 第 311、387–401、422 行要求意外警告、截断即停。第 333、390 行批处理未显式要求显示警告，模板也未规定在同连接送下一条前如何取得上一条的警告计数、详情和完成标志。成功退出不能证明每条语句无警告。文件内后续语句可能覆盖早前诊断，尤其涉及数据导入和生成比对 SQL。请写明逐句取得并核验诊断及分界的方法、预期项、缺证或截断时的停止条件，避免警告正文泄露业务值。无需新增控制程序或测试。

## 其余静态复核与限制

| 对应范围 | 核对结果 |
| --- | --- |
| §11.1、AC01 准备 | 第 296–330、352–363 行按实际依赖冻结，未预设 C# 首接。保留一次启源、双栈及容器直连隔离、相邻实测探针边界、事务和复制等检查。QA8 的 7.609375 MiB 和 16.639 秒只属历史估算和一次补检。持续隔离、实际对象及授权、时间语义、样本、保管人、控制能力和新窗口均待证。 |
| AC02 准备 | 第 363–418 行在同一冻结期分结构、数据两份排除触发器，三份定义另存。仓外加密介质、分离保管、重挂复读、清单和语句审查先于停旧。[管理器](../../deployment/database-only.mjs)第 16–63、104–137、184–232 行及 [bind](../../deployment/bind.mjs) 第 138–142 行支持指定原名、回环 3307、独占新目录、模式 1、独立 UUID。先结构后数据再装[三触发器](../../backend-python/alembic/versions/20261124_1000_a1c307f8d2e4_acquisition_table_names.py)，分开核创建资格、binlog、锁定定义者和运行权。真实客户端选项、产物安全及恢复能力尚未验证。 |
| AC03 准备 | 第 420–456 行要求 77 表定义、自增、版本、精确计数与保留重复行的排序摘要，34 项外键定义及复合键孤儿检查、三项触发器及权限复核。重启目标一次，核身份及非 root 只读样本。[计划](../../backend-python/app/plan/models/plan.py)与[实绩](../../backend-python/app/performance/models/performance.py)支持示例字段和任务号关联。实际数量路径、绑定执行能力、类型编码与 SQL 行为待证，不能证明触发效果。 |
| §11.3–11.4、AC04 准备 | 第 458–463 行从现场核查 T0 至 QA 为 7–19 加 3–5，即 10–24 分钟。立即获批切端后共 15–34 分钟。保守 45–86 分钟已含等待和切端，均未实测。T+25 报告，最迟 T+120 停止推进，预约 150 分钟中留 30 分钟。实际停机按时间线去重。C 另批，核新绑定、TLS、权限、重新登录和首次可能写入时刻，符合 [013 r4 离线范围](../ARCH-PW-013-csharp-local-db-binding/checklist.md)。失败先隔离并仅正常停止归属确定的实例，旧资产、备份及失败候选保留。无新增业务写入且另批才恢复旧服务，已写或未知冻结对账。 |

## 复核依据与资源

独立 fresh context，Mac 正式工作树，`git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。定向 `git status -uall --short` 显示三文件均未跟踪。用 `git diff -U0 HEAD` 核 PW 双语 PLAN 和任务目录的 011 交接行，四索引 `git diff --check HEAD` 退出 0。以 cat、sed、nl、rg 审阅三文件、增量、锚点和公开源码。三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。

`shasum -a 256` 退出 0。spec、tasks、更新前 checklist 分别为 `488b911bf903ad3857116cf503d90a3fb6c5f5f448d8831a13267910c93f804e`、`018a33b3a48e71c0ec6583a4cfcdaa7af0e1920ff0e9818ab1665cffec8e84bb`、`59638cf4773311d694b71fd6c0cdf56d917e61a614eabab0bc0670a5e5a01b08`，管理器和触发器源码摘要均与第 467 行相符。r5 tasks 摘要与 QA11 登记一致，未持有旧全文作逐字差异还原。现第 9–288 行含换行摘要为 `0b6e49ac3e523c6338ea1a15fa767a56926a7e96aa30cfe4b86f2b3e90cc6d31`，本次重点复核第 2、6 行及第 290–469 行。仅更新 checklist 头与追加本节。未执行模板、脚本、编译或测试，未联网或触碰私有配置、临时目录、Docker、镜像、服务、进程、端口和数据库。

本轮无新增或清退临时资源。沿用 QA8 登记的 `.local/ARCH-PW-011/r3/`、`.local/ARCH-PW-011/r4/` 供审计及防重复，未复查，验收归档且无依赖后由协调方定向清退。

<a id="r6-qa13"></a>

# QA13 · ARCH-PW-011 r6 三项返工静态复核

**仅 [§11.5 离线命令与清单](spec.md#short-window-review) 为 `qa_passed`。** [QA12](#r6-qa12) 三项均在[本次交接](tasks.md#r6-qa12-rework)中关闭，其余静态结论沿用。交 Human Owner 审阅，尚未终验。AC01 仍为 `qa_blocked`，AC02–04 未批准、未执行。

| 返工项 | 独立复核依据（tasks.md 当前行号） |
| --- | --- |
| F-R6-QA12-01 | 第 348、354–367、378 行先判空，再区分自身与其他非空会话。两批与后续复核仅认唯一自身 Socket、已证实的内部后台及受限调度器和 GTID 组合。缺 ID 不得走两个前台特例，矛盾、未知或疑似探针均阻断，原始标识不落盘。 |
| F-R6-QA12-02 | 第 311–313、328–337、396、460、478 行将端口检查设为唯一例外，贯穿启源、停回、释放和复用。仅在版本语义确认、输出和错误均空、可见性完整且引擎无发布时接受无匹配码 1。命中、失败或含义不明即停。 |
| F-R6-QA12-03 | 第 315–323、345、405–416、427–430、437–458、471 行规定同连接每次只发一条工作语句及诊断尾部，先读明细和总数，再核唯一标记、连接 ID 与结果边界。要求零诊断，缺失、截断、异常或超时均阻断下一句。逐句覆盖恢复、触发器、生成器及其结果和绑定查询，诊断不混入摘要，不留消息正文。库名比较与排序改用显式 CAST。 |

**现场限制。** 未交付或验证执行控制程序。须另批核实实际客户端、导出文件的会话设置及逐句诊断能力。若导入中不能保持 `sql_notes=1`、可靠分句或及时阻断，不能按此放行。仍缺使用方与持续隔离、实际触发器定义和权限、历史时间语义及窗口授权等证据。未核现库状态、目标可用性或停机耗时，不授权备份、迁移、切换、恢复或部署。

独立 fresh context，Mac 正式工作树。用 `git rev-parse HEAD` 核 `4984dad28eb55418d1dd8ad8ee46803b5c005377`，定向 `git status -uall --short` 显示三文件未跟踪。`git diff -U0 HEAD` 核四个 PW 索引交接行，索引 `git diff --check HEAD` 退出 0。用 cat、nl、sed、rg 审阅三文件、返工行与锚点。三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。

`shasum -a 256` 退出 0。spec、tasks、更新前 checklist 依次为 `488b911bf903ad3857116cf503d90a3fb6c5f5f448d8831a13267910c93f804e`、`6a99ecad31e0b3afd2968b2277f2ec7cff7ef982ec9348fbb55602efad1cb701`、`49f61049012535bec837bb9f0b86c4dfddae2028fdc190e4c20b8e87d9e95da5`。初交摘要与 QA12 记录相符，现 tasks 第 9–288 行摘要仍与 QA12 一致。未持有初交全文作逐字差异还原。仅改本文件第 3、6 行并追加 QA13。未执行模板、脚本或测试，未访问现场、私有配置、网络、Docker、镜像、进程、端口、服务或数据库。

本轮无新增或清退临时资源。沿用 QA8 登记的 `.local/ARCH-PW-011/r3/`、`.local/ARCH-PW-011/r4/` 供审计及防重复，未访问，验收归档且无依赖后由协调方定向清退。

<a id="r6-qa13-owner-review"></a>

## Human Owner 审阅通过 · 仅限 r6 离线准备

经 Human Owner 委托转达的原话「可以，那你直接通知一下总部署会话吧。011 r6 离线准备审阅通过，按你的建议解决 SQL 导入和 sql_notes 的兼容问题，简化过度校验，不要再扩大测试范围了。确认具备实际执行条件后直接提交迁移审批，现有的 database-only 先不要动，等我单独批准后再迁移。」

本次审阅对应 [QA13](#r6-qa13)，审阅时 checklist SHA-256 为 `1098ed6cf658bbdd389015b134a7517f9109e4c03b01c3b16d30c62f0d5535db`。交 Development 仅在同一 r6 离线命令中处理 SQL 导入与 `sql_notes` 的兼容问题并简化相关校验。QA13 结论保留，未复跑或扩测。AC01 仍待现场核实，AC02–04 未批准。现有 database-only 保持原状，执行条件确认后另提迁移审批。ARCH-PW-011 尚未终验。

<a id="r6-qa14"></a>

# QA14 · ARCH-PW-011 r6 SQL 导入兼容调整

**[导入增量](tasks.md#r6-import-review)独立静态复核为 `qa_passed`。** 按 [§11.5](spec.md#short-window-review) 和 [Owner 审阅意见](#r6-qa13-owner-review)，仅更新 QA13 对逐句放行、诊断及全程 `sql_notes=1` 的判断，其余结论沿用。可以提交有条件的窗口审批，尚无实机执行或恢复成功证据。

- **AC02 导入前。** [模板](tasks.md#r6-import)第 388–407 行保留原文件、摘要和语句审查。与委托说明的 8.4.6 标准导出相符，允许本会话保存原值、临时设 `SQL_NOTES=0`、结尾还原。期间的 Note 可能不可见，Warning、Error 仍须处理。每批独立核目标容器、登记及前态，同一 Socket 连接先核新 UUID、原库名字节、模式 1 和实际主体。不符时走多行标量子查询引发 SQL 错误，禁用 force 和重连，阻断正文。
- **AC02 批次边界。** 第 311–315、337、398–424 行改用原生 mysql 批处理和 `--show-warnings`。输入、客户端任一失败均拦截，成功还须核两路错误输出为空、首行 1、唯一尾标 `R6_END` 为 1、同一连接与会话设置复原。仅允许按阶段、代码和含义预审的普通 Note。SQL 错误中止当前批，Warning 不保证中止批内后续语句。警告、截断、未知诊断或边界不全均按可能部分提交停下，不续灌、不重试。授权和触发器另分批。A 两批的分步放行仍保留。
- **AC03 与回退。** 批尾成功不能代替 77 表全量比对、34 个外键及孤儿核查、三项触发器与权限复核、重启和只读样本。失败按第 485 行隔离停回，保留原资产、备份和候选。只有证明没有新增业务写入且另获授权才恢复旧服务，已有或不确定写入须冻结对账。

**待审批和实核。** AC01 仍为 `qa_blocked`。须另批一次 A 收尾和仅在 AC01 全通过后衔接的 B。按第 300–302、319–320 行落实人员、参数、介质、持续隔离、写者监控和时限。各阶段须核实际客户端选项及诊断可见性、导出头尾与对象、目标身份及权限，无法确认即停。10–25 分钟为未实测目标。AC02–04 未批准、未执行，C 放行和恢复旧服务分别另批，无终验结论。

独立 fresh context，Mac 正式工作树，`git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。`git status --short -uall` 限本任务显示三文件未跟踪。以 cat、sed、nl、rg 和定向 git diff 核阅三文件、交接行、锚点及四个 PW 索引。`shasum -a 256` 退出 0，spec、tasks、更新前 checklist 依次为 `488b911bf903ad3857116cf503d90a3fb6c5f5f448d8831a13267910c93f804e`、`9e639461f6edf686cde192d8cfea1df32aa5a2c3efbb805cf00a42a1eb97677e`、`ec846e2be481e98cbdc280690238fd61f92bede3fd6a6aa8482df1e827b83921`。前版 tasks 摘要与 QA13 记录一致，第 9–288 行摘要与 QA12 一致，未持有前版全文作逐字差异还原。`git diff --no-index --check /dev/null` 核 tasks 和 checklist 均无空白诊断，新增差异码 1。仅改本文件交接头和追加本节，未执行模板、脚本或测试，未联网或访问私有配置、临时目录、Docker、镜像、服务、进程、端口或数据库。

本轮无新增或清退临时资源。沿用 QA8 登记的 `.local/ARCH-PW-011/r3/`、`.local/ARCH-PW-011/r4/` 供审计及防重复，未复查。验收归档且确认无依赖后由协调方定向清退。

<a id="r6-qa15"></a>

# QA15 · 2026-12-27 · ARCH-PW-011 r6 A 启动前复核

**AC01 为 `qa_blocked`，保持原库停机。** [§11.6](spec.md#r6-window) 仅批准一次 A 及满足条件后连续进入 B。[交接第 513–524 行](tasks.md#r6-prestart)记录 Owner 对 3307 入站隔离答「没有或不确定，保持原库停机」，对独占加密备份卷和保管安排答「尚未准备，先保持停机」。任一项均足以阻断启动。按指示停止符合批准范围。[QA14](#r6-qa14) 仅覆盖离线导入调整。

- **停止点。** 上海时间 17:31:25–17:32:18 墙钟约 53 秒，仅为现场核查至收束，未测单调总耗时，原停机时长未知。原 ID、镜像、卷及网络归属记录相符，容器已退出，退出码 0，无活动发布。本轮启动 0 次，未连接，无需停回。首组受限退出 1，授权后两次只读补核退出 0。HostIp 为空、端口未见匹配及一个未归属的进程候选均不足以证明持续隔离，也不能判定外部可达。宿主余量不能替代备份介质和虚拟机余量。
- **范围。** B 的 AC02、AC03 条件未触发，未备份、建站、恢复或验证。C 的 AC04 未批准、未执行。未迁移、未切端、未终验。保留原容器、卷、网络和配置。C 与恢复旧服务分别另批，恢复须先证实无新增业务写入，已写或不明则冻结保全并另批对账。
- **解除条件。** 交 Human Owner 落实覆盖 Docker 双栈转发、宿主与容器直连的持续隔离，确认实际客户端、任务、DDL 和重连受控，备齐仓外独占加密介质、独立密钥保管、空间、值守、时限及样本参数。须重新明确授权窗口，不沿用本次授权重试。按清单核齐启动条件后才可启源，补证源 UUID、探针与写者、对象兼容性、触发器权限及时间语义等，AC01 全通过且冻结有效方可进入获批的 B。

独立 fresh context，Mac 正式树。用 `git rev-parse HEAD` 核对 `4984dad28eb55418d1dd8ad8ee46803b5c005377`，定向 `git status -uall --short` 显示三文件未跟踪。用 cat、sed、nl、rg 和 `git diff -U0 HEAD` 核三文件、锚点及四个 PW 索引交接行。`shasum -a 256` 退出 0，spec、tasks、更新前 checklist 依次为 `aac514632dc7016c451dfbad686f216aaa5274edb1dc87f572dc8bdfa369831c`、`8b9daa44c3e8712c66717f4af1fc9f800c0326f052000e417aeb41cde71ab921`、`6ea30b042d923b577f965988190f36a2acbb792dbef10bd200d7040313de1dba`。前版 tasks 摘要与 QA14 相符，未持有旧全文逐字比对。仅复核脱敏记录，未执行模板、编译或测试，未访问现场、网络、私有配置或临时目录。

本轮无新增或清退临时资源。沿用 QA8 登记的 `.local/ARCH-PW-011/r3/`、`.local/ARCH-PW-011/r4/` 供审计及防重复，验收归档且确认无依赖后由协调方定向清退。

<a id="r7-qa16"></a>

# QA16 · 2026-12-27 · ARCH-PW-011 r7 两项离线准备

**仅 [§12.4](spec.md#r7-offline-approval) 的[读锁控制逻辑和加密文件处理](tasks.md#r7-dev)独立离线复核为 `qa_passed`。** 可交 Human Owner 审批一次现场 A 收尾及有条件的 B。AC01 仍为 `qa_blocked`，现场 A/B 未批，AC02–04 未执行。原库按指示保持停机，未复核现场状态。[QA15](#r6-qa15) 的窗口已结束。未迁移、未放行、未终验。

| 核对项 | 本轮证据与适用边界 |
| --- | --- |
| §12.1 读锁与停旧 | `freeze.mjs:25–118` 要求禁重连，锁前后比对同一 Socket 主体、库、UUID、连接和线程、水位、锁及连续观察结果。只在锁内允许登记的导出读者。最后核无读者、无排队，交独立控制端正常停旧，核会话随服务关闭及退出、保留与端口证据后才返回摘要。未见主动解锁、主动断开或重复停旧。合成正例完成至少五次采样和一次停旧。身份不符未发停，失锁、排队、覆盖缺失均取消生产端，未知会话或非服务端关闭均未返回可用摘要。 |
| §12.2 加密单文件 | `vault.mjs:11–109` 核规范路径、仓外边界、属主及 0700/0600、独占创建与链接，固定七件合计最多 64 MiB。清单含身份、长度和逐件摘要。AES-256-GCM 使用随机 12 字节 IV、16 字节标签。关闭后复读，核密文摘要、整包认证和清单，审查同意且内容未变才交消费者。合成七件成功交付一次。错钥、错库、审查拒绝、覆盖、虚构仓内、超限、链接、权限异常、改动及截断均拒绝。后两项用改动后的摘要复核，未向消费者交付。 |

**执行限制。** `targeted.mjs:15–54` 模拟查询、连续观察、备份和停旧，单文件用例单独执行。两者未做现场串接。真实 Socket 分帧与诊断、短连接及采样间隙的连续证据、受控导出归属、持锁至服务关闭的独立取证均依赖外部适配，交接未提供现场编排。计时器不能代替独立值守。七件限长不覆盖上游收流、诊断及进程总内存。仓外非同步目录、ACL、独立密钥保管和取回、实际 SQL 与样本审查均未验证。上述执行条件无法落实不得启源，不能以模拟返回值或轮询快照代替连续证据。复读不证明恢复成功。

按 [§12.1–12.3](spec.md#r7-review) 另请 Owner 确认网络与值守方案、实际写者和重连控制、通配访问及锁前或失锁风险、同机单文件和密钥遗失风险。AC01 全通过且冻结持续可信才可进入获批的 B。11–25 分钟未实测。C 与恢复旧服务分别另批，写入未知须冻结对账。

**复核记录。** 独立 fresh context，Darwin arm64，Node v22.19.0。正式树 `git rev-parse HEAD` 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。定向 `git status --short -uall`、`git check-ignore` 确认三文件未跟踪，三个本机模块被忽略，交接依赖本工作树。用 sed、nl、rg、`git diff -U0 HEAD` 审阅三文件、增量、模块和四个 PW 索引。四索引 `git diff --check HEAD` 退出 0，三文件及模块逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅更新本文件交接头及追加 QA16。

`shasum -a 256` 退出 0。spec、tasks、原 checklist 依次为 `f2a66a92fd662a93f00ae937aff6fd7445aed8a2d5e599c9cd6b918e130805b9`、`b3101644c15d64201e0a6ee774a5aca98ae9d08f609a88aa0adb66295eaca201`、`a9542191143ebf042871eab94b0d9f07624a83aa58e3d3b0fd5fe25df4662a01`。前版 tasks 摘要与 QA15 一致，未持有前版全文逐字比对。三个模块复跑前后均匹配交接摘要。审查源码后仅在 `.local/ARCH-PW-011/r7/` 执行一次 `node --check freeze.mjs && node --check vault.mjs && node --check targeted.mjs && node targeted.mjs`，退出 0，输出 `freeze synthetic checks passed` 和 `vault synthetic checks passed`。未扩测，未访问真实配置、私有数据、Docker、网络、服务、进程端口或数据库。

合成目录及密文已自动回收，`find . -maxdepth 1 -name 'fixture-*'` 退出 0，无结果。保留 r7 三文件供后续审批与核验，r3、r4 按 QA15 登记保留供审计及防重复，未访问。任务验收、证据归档且无依赖后由协调方定向清退。

<a id="r8-qa17"></a>

# QA17 · 2026-12-27 · ARCH-PW-011 r8 单次现场中止与计数修正静态复核

**执行工具 `qa_failed`，AC01 `qa_blocked`。** [本次交接](tasks.md#r8-dev)与[批准范围](spec.md#r8-window)相符的一次启源额度已用尽。现有证据支持中止及正常停回。未取得读锁，不能确认冻结或全过程无写入。AC02、AC03 未执行，未生成备份、未建目标、未迁移。AC04 未授权。C# 暂缓，后续 Python + TS 另行安排。未切端、未放行业务写入、未恢复旧服务，目标不可用，未终验。

## 单次窗口证据

按上海时间 T0 17:54:26 复算 `window.jsonl` 六行。预检及私有临时目录准备后，18:15:57.600 记录一次 start-once，18:16:03.325 在 probe 阶段记录 server counters、counter-count 7。18:16:03.683 正常停旧，candidate 为 false。18:16:08.106 记录 source-off、退出 0、无 OOM、端口已释放。发启至确认停回 **10.506 秒**，距 T0 **21 分 42.106 秒**，已在 25 分钟前中止。工具整体退出 1 据 Development 记录。原先已停，业务仍未恢复，以上不代表业务停机总长或成功迁移耗时。

`source-window.mjs:177–201,224–233,125–161` 及 `source-engine.mjs:22–46` 显示进入首批前已核运行归属，失败走一次正常停旧，在核原 ID、exited/0、无重启、无 OOM、卷网独占、原端口配置保留且无活动发布及客户端静默后才发出 source-off。记录无第二次尝试。没有探针上界及下一次成功的间隙证据，也未到触发器正文、基线或样本。未直接复查实际资产、客户端或现场状态。

## F-R8-QA17-01 · 现场计数失败，候选仅查询改动静态通过

现场版 `source-sql.r8-field.mjs` 原样发送 `source-monitor.mjs:37–40,77–82,94` 的九项查询。MySQL 8.4 [状态变量表](https://dev.mysql.com/doc/refman/8.4/en/performance-schema-status-variable-tables.html)不收集 Com_*。Com_flush 和 Com_unlock_tables 可解释 7/9，现场仅记录不同名称数，未逐项确认。相同问题也影响 18 项写水位中的 14 个语句计数。

候选 `source-sql.mjs:36–40,86` 在同一连接发出前改为 [SHOW GLOBAL STATUS WHERE](https://dev.mysql.com/doc/refman/8.4/en/show-status.html) 并保留原清单和两列次序。正则覆盖九项 IN 后换行和十八项 k/v 别名、WHERE 前换行。① 首探针 `initial` 的 stats 与 writes，② 持锁 `observe` 的 stats 与 `freeze.mjs:55–58` 的 writes，③ 停旧前最后一次 observe 和 `source-window.mjs:92–100` 的 writes 均经该入口。适配器以原 SQL 映射字段。首批写水位未单独验齐，锁前 sample 仍要求 18 项逐名与基线相等，未把缺项补零。未执行 SQL，实际返回和目标环境仍待证。

## F-R8-QA17-02 · 停旧前最后一次完整观察后漏核新连接

按 [§12.1、§12.5](spec.md#r7-window)及 [QA16](#r7-qa16)，未知会话、重连或覆盖不足必须阻断。静态反例为最后一次 `mon.observe` 完成后、发出停止前，有一个未登记的短连接登录后退出，无写入也不留待锁。此时 Connections 会变化。`source-window.mjs:131–175` 后续只复查锁（包括瞬时 PENDING）、持锁身份和写水位，未再对账连接或复查其他线程。返回值沿用发停前的 unknown、pending、writers，gaps 只依据末段锁检查、关闭信号和时差。`source-monitor.mjs:131–144` 的 covered 由采样顺序、连接存活和整数检查得到，无法补证这段间隙。即使该短连接存在，工具仍可能返回可恢复摘要。此路径本轮未到达，不推断现场发生过未知连接。

**退回 Development。** 保留查询修正，补齐正常停旧交接时段的连接、探针、写者及排队证据，无法确认覆盖时须拒绝候选。仅增加一次瞬时查询仍有同类间隙。返工后重新交独立离线复核。任何再次启源须 Owner 明确另批，另定 T0、独占证据和私有目录登记，禁止重用或覆盖原窗口。重新核值守、网络及所有实际写者停写和重连控制、身份归属、备份条件及预算。仅 AC01 全通过且冻结可信可进获批 B。恢复旧服务须另批并证实无新业务写入，写入或结果不明先冻结、另批对账。

## 方法与保留项

独立 fresh context，Darwin arm64，正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。读根及 PW 规则和索引、完整三文件、交接工具与日志。用 `git rev-parse HEAD`、`git status --short -uall -- <任务目录>`、`git check-ignore` 核三文件未跟踪、交接工具及日志被忽略。首次 PW 索引通配误含不存在的 plans/PLAN，zsh 未执行该项。改用 `git diff -U0 HEAD -- platform-world/PLAN*.md platform-world/plans/README*.md` 核四索引，`git diff --check HEAD` 同范围退出 0。三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。用 cat、nl、sed、rg 读证据及查锚点，`diff -u source-sql.r8-field.mjs source-sql.mjs` 差异码 1，仅上述两处改动。

`shasum -a 256` 退出 0。spec、tasks、写前 checklist 依次为 `383686477bc235697be8c7eb6fcc930974d655952fb2a3b23c0fbeb8f343b2cb`、`d56615f373fd9685d049537a17898be003005a279faf4938a596bbc7a9efbe70`、`a789fd42be5987fb89f44fd9039c09a093a5d06f28fa95fcbfaadb1e16b55f06`。交接表 12 项及修正版均匹配。现场 SQL 版 `2f482706e218f71f67bb46c0ad01d5852e02ee911e78c5ba57de35faf6e61f33`，候选 `f84f21e150f4a9e4d728407d365655dda7e614dc8d31fd5c08009f8676717b72`，六行日志 `aaf054808448db01a9aeb18f3d88590b065a958d80c4182da50a65a6fe4daed3`。仅静态审阅，不执行工具或测试，不读私有登记、实际配置或备份，不访问仓外临时目录、Docker、端口、服务或数据库。

QA 无新增或回收临时资源。保留 `.local/ARCH-PW-011/r7/` 工具、两版 SQL 适配、日志和防重复登记供返工及审计，历史项同 QA16。按交接，仓外 0700 空目录沿用私有登记，未产生明文备份。验收后按登记、归属和依赖定向清理并报告。保留原容器、卷、网络与配置，不清退回退资产。

<a id="r8-qa18"></a>

# QA18 · 2026-12-27 · ARCH-PW-011 r8 修复版离线复核

**仅 [§13.2](spec.md#r8-repair-window) 的[修复候选](tasks.md#r8-repair-dev)为 `qa_passed`，未发现阻止进入新窗口现场条件核查的离线缺陷。** [QA17](#r8-qa17) 的原窗口失败记录不变。新窗口未由 QA 调用。AC01 仍缺现场证据，AC02–03 未执行，AC04 未授权。未迁移、未恢复业务、未终验。

- **F-R8-QA17-01**　现场版和六行日志仍对应 7/9 中止、正常停回。候选 `source-sql.mjs:36–40,86` 与 QA17 复核版本同摘要。对照 `source-monitor.mjs:37–40,77–83,103–110,143,165–170` 与 `freeze.mjs:16–21,55–58`，九项计数及十八项写水位经原会话改发 SHOW GLOBAL STATUS，缺项不能通过持锁前检查。实际返回和首批探针间隙仍须现场核实。
- **F-R8-QA17-02**　`source-window.mjs:126–192` 在最后观察前启动旁观，发停前及发出后取完整样本。原反例中的额外短连接会使连接增量或累计对账不符。`source-monitor.mjs:84–92,141–187` 同核线程、事务、写计数、累计 MDL 等待和瞬时排队，按同次 StartedAt 与退出后的探针日志对账。`handoff.mjs:8–114` 用监听关闭前后的 TCP PassiveOpens、容器内进程约束和唯一一对 exec 事件补充末次 SQL 至监听关闭的观察。缺完整样本、跨探针、等待或计数变化、旁观失败、关闭顺序不符均不能交付可恢复摘要。合成用例只校验判据，未实测容器 shell、proc 可见性、事件留存、实际断线诊断与采样时序。现场证据不足必须停回，不能放宽。
- **独立窗口**　`source-window.mjs:14–18,103–114,194–213` 和 `plain.mjs:prepare` 使用新 T0、独占新建的 `repair-window.jsonl` 与两份 `repair-plain-*.json`、仓外随机目录，保留旧窗口及旧登记。现场开始核状态和冻结条件即计时，若早于入口须按较早时刻执行 §11.3 时限。先核值守、可信网络、所有实际写者停写和重连控制、归属、容量及私有非同步备份条件。3307 通配、锁前写入、意外失锁和同机明文风险仍在。条件齐备才可按既有批准启源一次，AC01 全通过且冻结可信才进入 B，失败停回，不自行重试。交接后独立复核同一批证据。切端、写入、恢复旧服务均另批，写入未知先冻结对账。

**复核记录**　fresh context，Darwin arm64，Node v22.19.0。正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交。读根与 PW 契约、索引、三文件及交接代码。用 `git rev-parse HEAD`、`git status --short -uall -- <任务目录>`、`git check-ignore`、`git diff -U0 HEAD` 核三文件未跟踪、本机工具被忽略及四索引变更。四索引 `git diff --check HEAD` 退出 0，三文件逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。对三组现场保全版及候选做 `diff -u`，差异码 1。工具目录仅复核原 `node repair-check.mjs`，两次均退出 0，各接受 1 组、拒绝 13 组。未扩测，未访问私有登记、真实配置、备份、Docker、进程端口或数据库。

`shasum -a 256` 退出 0。spec、tasks、写前 checklist 依次为 `757b9d6d35e4ca31bca51cc154baa8b8a202e3007833b21728187a3641c0c773`、`a7695d47bb005aee6d478d7394152720331abe51ad17ecd5cf6c114281acee61`、`5be72470994465256736250956ada1c5f8557cf738c304479542369cf9e974aa`。返工表六项、两版 SQL、freeze、engine、watch、plain、target、target-io 与原日志均匹配。候选 window、monitor、handoff 摘要依次为 `efcf28c274f720a785e5f4cbc4cadf24b08dcac248942014e6f628f2a94a38a6`、`f8bf21fbb49037998dcb430ce3692950b43c7bd7769b4a5c168f660cb3b39b72`、`32286ecb8cb49af830a06b2cfc8303673b39d15a43ae48bab74960bb2421a23c`。

QA 无新增或回收临时资源。保留 `.local/ARCH-PW-011/r7/` 的候选、现场保全版、日志及防重复记录供执行与审计。QA17 登记的仓外空目录未访问。Owner 验收后按登记定向清理本次临时备份并报告，工具与历史证据归档且无依赖后清理。原容器、卷、网络及配置继续保留。

<a id="r8-qa19"></a>

# QA19 · 2026-12-27 · ARCH-PW-011 r8 修复窗口中止复核

**AC01 为 `qa_blocked`。** [§13.2](spec.md#r8-repair-window) 批准的单次启动已用尽。[现场交接](tasks.md#r8-repair-field)与六行记录支持取锁前中止、正常停回。锁前有无业务写入仍无法判定，符合 §12.1 缺证即停的要求。[QA18](#r8-qa18) 仅覆盖离线修复。未进入 B，AC02–03 未执行，无备份、目标站点或迁移成果。AC04 未授权，未切端、放行业务写入或恢复旧服务，未终验。

- **第 1–3 行**　`repair-window.jsonl` 的 T0 为上海时间 18:28:53.766，18:28:56.829 记录一次启源。`source-window.mjs:103–114,194–214` 独占新建日志，先核归属、已知客户端静默和私有目录条件，再启动原完整 ID，核运行归属。可信网络、实际使用方与重连控制依赖 Owner 确认和交接，静默快照不能证明持续隔离。
- **第 4 行**　18:29:02.309 在 `probe` 阶段报 `startup writes`。`source-monitor.mjs:94–109` 首批只读事务已越过身份、线程、事务、复制与事件、等待、九项计数和本地连接汇总判据。前次 7/9 未重现。`source-sql.mjs:36–40,86` 与 `freeze.mjs:16–21` 请求 14 项 Com_*、3 项 Innodb_rows_* 和一项 Performance_schema_metadata_lock_lost。第 109 行只能证明结果对象中至少一个键不以 `Innodb_` 开头且值不等于字符串 `0`。语句计数和仪表丢失共用这一报错，日志无逐项名称、数值或完整性标志，不能确定原因、写者、影响表或提交结果。未到显式回滚、探针上界和下一探针核验，也未到锁前 18 项逐名校验、取锁或业务读取。
- **第 5–6 行**　18:29:02.658 记录 `normal-stop`、`candidate=false`，18:29:07.130 记录 `source-off`、退出 0、无 OOM、3307 释放。`source-window.mjs:126–170,241–250` 与 `source-engine.mjs:22–46` 要求正常停原 ID 一次，再核退出、零重启、卷网独占、原端口配置保留、无活动发布及静默。日志未见重试。控制器退出 1 据 Development 记录。发启至停回核实 10.301 秒，入口至核实 13.364 秒，业务未恢复。失败路径没有持锁移交和关监听旁观证据，不能据此证明成功路径或全程无写入。

**解除条件**　交 Human Owner 审阅。建议 Development 先离线补齐原查询的脱敏诊断，核 18 项是否齐全，区分缺项、格式异常、仪表丢失与语句计数，限记预定计数名及数值。不把未知项补零或直接豁免。当前记录不能追溯缺失值，下一次启动的新计数也不能证明本次无写入。保持停机、停写并保全证据，对账、现场补查或新窗口均须另批。AC01 全通过且冻结持续可信才可进入获批 B。恢复旧服务须证实无新增业务写入并另获批准。

**复核记录**　独立 fresh context，Mac 正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，现场环境据交接为 Darwin arm64、Node v22.19.0。用 cat、sed、nl、rg 复核规则、索引、三文件、同版源码及两份脱敏日志。`git rev-parse HEAD`、定向 `git status --short -uall`、`git check-ignore`、四索引 `git diff -U0 HEAD` 和 `git diff --check HEAD` 均退出 0。三文件未跟踪，逐份 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅改本文件头和追加 QA19。未运行现场工具或测试，未访问私有登记、仓外目录、真实配置、Docker、网络、端口、进程、服务或数据库。

`shasum -a 256` 退出 0。spec、tasks、写前 checklist 依次为 `757b9d6d35e4ca31bca51cc154baa8b8a202e3007833b21728187a3641c0c773`、`c5aafbb5fdbe95c124d730486adb1fd6b485f1fb04e0e7180d0057327ed081c5`、`532b8f2b82a3ed38cf3df513847bb0db0ebbeca04c601865e3d23122d307cf1b`。11 份 .mjs 均匹配交接，修复窗口日志 `aa7f0546fcf10876ae3185d7e4efc5989482901a875f5a3aa92c46848234b6da`，原日志 `aaf054808448db01a9aeb18f3d88590b065a958d80c4182da50a65a6fe4daed3` 未变。

QA 无新增或清退临时资源。保留 Git 忽略的 `.local/ARCH-PW-011/r7/` 工具、两份日志及私有登记供审计和防重复。两次仓外目录均为空据 Development 记录。Owner 验收、证据归档且无依赖后按登记定向清理并报告。历史资源沿用 QA18，原容器、卷、网络和配置保留。

<a id="r9-qa20"></a>

# QA20 · 2026-12-27 · ARCH-PW-011 r9 单个隔离空库对照

**仅 [§14、14.1](spec.md#r9-review) 的对照和清退证据为 `qa_passed`。** [Development 交接](tasks.md#r9-dev)与十行脱敏记录相符。空库正常重启后复现拒绝，唯一非零语句计数为 `Com_create_table=35`。这是一次全局计数观测，不能推断业务建表数、内部来源或放行阈值。

| 核对项 | 独立静态复核结果（时间均为上海时间） |
| --- | --- |
| §14 第 1 项，隔离 | `compare.mjs:7–38,121–136` 与记录 1–2。18:41:47.482 在本机 desktop-linux 先查重并登记。锁定缓存 MySQL 8.4.6 linux/arm64 镜像 ID，禁拉取，随机合成凭据。只建一个容器和一个新 local 命名卷，核完整 ID、标签、卷独占及唯一挂载 /var/lib/mysql。网络 none、无发布端口、禁自动重启。交接所列镜像、容器、卷及标签与记录一致。 |
| §14 第 2 项，重启与采样 | 第 39–67、87–110、137–142 行与记录 3–6。初建就绪后未采样，18:41:54.310 正常停止，退出 0、无 OOM。同 ID 仅重启一次，以新 StartedAt 核就绪，18:41:55.478 后一次容器内回环 ping，一次禁重连 Socket 只读事务，核版本、模式 0、本地身份及连接类型，分两组查全局状态并回滚。未见业务操作或迁移入口。 |
| §14 第 3 项，逐项判据 | 第 68–85、107–119 行与记录 7。分隔、行数、两列格式、名单、唯一性和无符号整数范围均须通过。18:41:55.685 两组齐备 9/9、18/18。首组 6 项安全计数为零，Connections、Com_flush、Com_unlock_tables 原值未留存。第二组其余 13 项语句计数为零，Performance_schema_metadata_lock_lost 为零，Innodb_rows_inserted、Innodb_rows_updated、Innodb_rows_deleted 均为零。仅语句项触发 `reproduced`，与交接所记执行退出 1 一致，未见重试、原始回显或凭据。 |
| §14 第 4 项，清退 | 第 39–48、145–164 行与记录 8–10。18:41:57.643 正常停机，退出 0、无 OOM。复核归属后按完整 ID 删除容器，按名和 ID 核无匹配。核卷标签及无使用者后按登记名删除并核无匹配。两项均记 verified=true，18:41:58.229 结束。未创建专属网络或发布端口。 |

**限制和交接**　[QA19](#r8-qa19) 原库仅有合并拒绝，缺少逐项值及完整性证据。不能追认同因或排除业务写入，AC01 仍为 `qa_blocked`，原窗口已用尽。原库保持停机，AC02–03 未执行，AC04 未放行。交 Human Owner 审阅，PM 可另提精简方案。不得据此豁免计数、补查原库、对账、重启、迁移或切端，这些操作须另批。

**复核记录**　fresh context，Darwin arm64 正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。用 cat、rg、nl、sed 核项目规则、索引、三文件和本轮两份材料。定向 `git rev-parse HEAD`、`git status --short -uall`、`git check-ignore`、四索引 `git diff` 及 `git diff --check HEAD` 退出 0。三文件未跟踪，两份材料被忽略，逐件 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅更新本页头和 QA20。未重跑脚本或测试，未访问真实配置、私有登记、Docker、服务或数据库。清退结论来自同版代码与记录，未现场重查。

`shasum -a 256` 退出 0。spec、tasks、写前 checklist 依次为 `68c175222f1814f6f80646b0af67029feb29fe2441f0b241544d40e4f1e9e75f`、`3de4d3f694b66f9b1480a6784a76fc25a12efc2f78a5830bb00067faef347d72`、`541c62b5e16e8f8a9a4ecd0ff500d84c124848d18e19bc06f82c7fbc1dd703f2`。compare.mjs 为 `464474c5bee9b6030309affea58ff335072cfc9056ed45b9da4735e93bf75186`，comparison.jsonl 为 `a80088e44379a81a7dafb8ce37731c5a8b1213bcbb13d69e35d4cfe7fa7e789b`。

**资源**　QA 无新增或清退。已清退本次唯一容器和空卷。必要脱敏证据已写入交接与本页，QA 不再依赖 `.local/ARCH-PW-011/r9/` 的 compare.mjs 和 comparison.jsonl，协调方可依 §14.1 核归属后定向删除这两项及空 r9 目录。QA19 历史材料和原库回退资产不在本次清理范围内。

<a id="r10-qa21"></a>

# QA21 · 2026-12-27 · ARCH-PW-011 r10 离线计数修正

**仅 [§15.1–15.3](spec.md#r10-review) 的[离线候选](tasks.md#r10-dev)为 `qa_passed`，未发现阻止核查现场条件的离线缺陷。** Owner 已接受 [QA19](#r8-qa19) 的历史不确定性。原窗口有无业务写入仍未知，[QA20](#r9-qa20) 的 35 未用作放行阈值。AC01 仍待本次现场证据，AC02–03 未执行，AC04 未放行。

| 核对项 | 独立复核结果 |
| --- | --- |
| 首批及计数不变 | `r10-counts.mjs:2–49`、`r10-monitor.mjs:79–122` 和 `source-sql.mjs:37–40,86`。两组均取 SHOW GLOBAL STATUS，严格两列、逐名唯一、无额外项、规范无符号整数。9 项中 6 项须为零。首批仅允许建表语句计数取实值，另列 3 项行计数，其他 13 项语句及锁仪表丢失均须为零。首次 18 项冻结后从开表复核到停旧均按原值比对。 |
| 业务表与监测 | `r10-tables.mjs:5–34`、`r10-monitor.mjs:39–76,118–192`、`r10-freeze.mjs:43–106`。首批及取锁后以 WHERE 0 打开定义，按二进制库表名关联 77 张唯一 InnoDB 表，每项 COUNT_WRITE 须存在且为零。摘要覆盖表名、引擎、排序规则及写计数。锁前后、备份、停旧核同一摘要。沿用探针、连接归属、事务、复制、事件、等待和锁核验。完整结构和触发器仍须在锁内核对。 |
| 停旧、诊断和独占登记 | `r10-window.mjs:15–20,94–126,138–205,207–268`、`handoff.mjs:103–114`。停旧前后完整样本、旁观、连接及探针对账均保留。计数异常由 cause 保留，输出限分类、预定项名、合法值及工具位置，未见回显原始查询或未知异常正文。新 T0、wx 0600 独占创建 r10-window.jsonl 与两份 r10-plain 登记，沿用仓外随机目录，旧记录不覆盖。 |

**定向检查**　独立 fresh context，Darwin arm64，Node v22.19.0，正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377` 未提交。审阅根与 PW 规则、索引、三文件、交接代码和差异。在 `.local/ARCH-PW-011/r7/` 对交接六文件逐一执行 `node --check`，再执行一次 `node r10-check.mjs`，均退出 0，输出 `r10 offline: lists, baselines, table coverage, freeze diagnostic OK`。同一合成集覆盖名单异常、多个起值、18 项分别变化、业务表缺失或非零，以及模拟锁前 35→36 拒绝、一次停回回调与脱敏诊断。未调用现场入口，未访问私有登记、真实配置、备份、Docker、进程端口、服务或数据库。

`git rev-parse HEAD`、定向 `git status --short -uall`、`git check-ignore`、四索引 `git diff -U0 HEAD` 与 `git diff --check HEAD` 退出 0。三文件未跟踪，六个工具被忽略，逐件 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。与 QA18 的 monitor、window、freeze 分别 `diff -U0` 差异码 1。仅更新本文件头及本节。

`shasum -a 256` 退出 0。spec、tasks、写前 checklist 分别为 `0f427f6dfc2dd13d62cf4adaf4ff8404cfa4b5dfe544f78934b991877e977a8c`、`2365e2a54c28413742cdc94d624334aa61a9e54afc51e7815538afcf5210d69e`、`b4f777e3d50d8637e44f0a92c7aa62cc110f453685a89f964d74807e8efd348f`。六文件检查前后均与交接表相符，沿用的 source-sql、source-engine、source-watch、handoff、plain、target、target-io 与 r8 修复版交接摘要一致。

**限制与交接**　实际仪表覆盖、取锁刷新、计数、时序及停旧证据未实测。须按 §15 重核网络与值守、实际客户端停写和重连、身份归属、容量及私有非同步备份条件。现场核查开始即计时。条件全满足才可按既有批准启源一次，AC01 全通过且冻结可信才进入 B。任一缺证或出现未决写入线索即停止，按 §11.3 停回隔离，不自行重试。现场另交独立 QA 复核同份脱敏证据，最终验收归 Human Owner。不得切端、开放写入或自行恢复旧服务。

**资源**　QA 无新增或清退。保留 `.local/ARCH-PW-011/r7/` 工具、历史记录和既有登记供执行、防重复和审计，验收归档且无依赖后定向清理。若产生本次临时备份，仅在 Owner 验收后按登记清理并报告。原容器、卷、网络及配置保留。

<a id="r10-qa22"></a>

# QA22 · 2026-12-27 · ARCH-PW-011 r10 现场启动前中止复核

**[§15.3](spec.md#r10-review) 本次[现场交接](tasks.md#r10-field)为 `qa_blocked`。** 中止处理符合 §11.3 和 §15。原容器未满足启动前须已正常退出的条件，AC01 缺少现场身份、停写和冻结证据。AC02–03 未执行，AC04 未放行。保留 [QA21](#r10-qa21) 离线结论，未完成迁移或终验。

- **控制器证据。** `.local/ARCH-PW-011/r7/r10-window.jsonl` 只有两行，SHA-256 `631812e6bf1a09ed1bd2a741d6c90a2d79377a73f36e81f8b26dbfe0804f7628`。上海时间 T0 为 18:53:30.259，+28 ms 记录 preflight，+822 ms 在该阶段报 guard，Development 记录进程退出 1。调用链 `r10-window.mjs:211 → source-engine.mjs:50,37 → source-sql.mjs:7` 对应 ownership(false) 的组合比较。仅凭日志无法定位差异字段。尚未核端口、独占性、实际客户端、容量和数据库身份。
- **中止路径。** `r10-window.mjs:115–128,207–268` 在准备备份目录、启动和连库前抛错，attempted 仍为 false，未触发停库分支。`source-watch.mjs:8–26` 也未获活动标志。本控制器启停均为 0 次，无本次应停回的实例，未取锁、备份、建目标或切端。822 ms 仅为预检到拒绝的耗时，业务不可用时长未知。
- **事后证据。** Development 另记一次限定头字段的只读 inspect 退出 0，仅状态为 running，与预期 exited 不符。运行时 ExitCode=0 不能证明正常停机。该次观察独立于两行日志。协调方在中止后转达 Owner「我启动的，确认没有业务使用或写入」。这说明启动归属及 Owner 所知使用情况，不能替代实际连接、事务和写入证据，也不授权停库或重试。QA 未查实时状态。

**复核范围。** 独立 fresh context，Darwin arm64，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，三文件未跟踪。按根与 PW 规则、完整任务记录和四索引核对。`git rev-parse HEAD`、`git status --short -uall`、定向 `git diff -U0 HEAD`、`git diff --check HEAD`、`git check-ignore`、`shasum -a 256`、`cat`、`nl -ba`、`rg` 和 `TZ=Asia/Shanghai date -r 1798368810` 均退出 0。三文件逐件 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。上述四个源码摘要均与交接一致。spec、tasks、写前 checklist 的 SHA-256 依次为 `0f427f6dfc2dd13d62cf4adaf4ff8404cfa4b5dfe544f78934b991877e977a8c`、`b84077e77a4099dee83d99884077aef647917842d553adac86e16fcad50f786c`、`9bdcf30ba21f0bf5b2654411618d32e070fa3dc9f22a9d69bd43f5a39232e90a`。仅更新本文件头及本节，未运行工具入口、测试或现场命令，未访问 Docker、数据库、真实配置、私有登记及备份。

**解除与交接。** 交 Human Owner 决定是否自行正常停库或明确授权定向正常停库，并另批一次新窗口。启源 0 次不续用本次授权。保留独占日志，后续使用新 T0 和新独占记录，重核正常停机、归属及 §15 前提。AC01 全通过且冻结可信才可进入 B。有未决写入线索则保持隔离另批对账。禁止自行恢复业务、切端或放行写入。

**资源。** QA 无新增或清退。保留 `.local/ARCH-PW-011/r7/` 中本次日志、工具及历史材料供审计和防重复，验收归档且无依赖后按登记清理。本窗口没有新增仓外备份目录、备份或目标。原容器、卷、网络及配置继续保留。

<a id="r10-qa23"></a>

# QA23 · 2026-12-27 · ARCH-PW-011 r10 另批停库及新窗口复核

**[本次交接](tasks.md#r10-field-two) 为 `qa_blocked`。** 依 [§15.3](spec.md#r10-review) 与 Owner 另批「批准正常停原库并执行一次 r10 新窗口，继续停写」，中止和正常停回符合要求。AC01 身份、启动计数、取锁和源对象检查已走通。AC02 在采集历史样本时受阻，未完成冻结至停旧的证据链，未导出 SQL、创建目标或迁移。AC03 未执行，AC04 未授权，未终验。

- **授权与时序。** `.local/ARCH-PW-011/r7/` 下 r10-qa22-preflight.jsonl、r10-owner-stop.jsonl、r10-window.jsonl 分别为 2、3、12 行，SHA-256 逐一与本次交接表相符，前次内容与 [QA22](#r10-qa22) 一致。上海时间 18:57:06.911 开始另批停机检查，08.082 发出停止，10.128 核停。三行只记阶段和时间，具体归属核查和连接筛查依据 Development 记录。独立窗口 T0 为 18:57:10.136，至核停 23.673 秒，从前置停机检查计共 26.898 秒。业务尚未恢复，总不可用时长未知。
- **首批与取锁。** 新日志第 1–8 行及 r10-monitor.mjs:79–112、r10-counts.mjs:16–50、r10-tables.mjs、r10-freeze.mjs:43–89 表明仅一次启源，9/18 项齐全，建表起值 35，其他语句、锁仪表丢失、三项行计数及 77 表写计数均为 0。探针间采样 187–506 ms，下次探针起点 10002 ms。取锁前后核水位和会话，持锁后核源端 77 表、34 外键、3 触发器。不能据此追认 r8 原因或证明一直到停机都无写入。
- **阻塞点。** 第 9、12 行的内层调用链为 r10-window.mjs:69 → target.mjs:118,87,7,4。只读自动查询带 LIMIT 1，返回行数未达一行，尚未进入按选定键复读。计划与报工关联、字段启用与类型、作用域、数量名称或标签、槽位和值格式均参与筛选。证据无法定位哪项未满足，也不能推断没有历史数据。外层 freeze backup 是阶段名。r10-window.mjs:70–90 的封存、导出、打包未执行。
- **安全停止。** 第 10–12 行与 r10-freeze.mjs:96–113、r10-window.mjs:138–183,240–263、source-engine.mjs:22–45 相符。无效候选仅发一次正常停止，18:57:33.809 核原 ID 正常退出、退出码 0、无 OOM 或重启、原卷网归属及 3307 释放。随后记录 blocked，开发编排退出 1。无有效备份的最终持锁证明或目标比对。QA 未现场复查。

**方法。** fresh context，Darwin arm64，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，三文件未跟踪。spec、tasks、写前 checklist 的 SHA-256 依次为 `0f427f6dfc2dd13d62cf4adaf4ff8404cfa4b5dfe544f78934b991877e977a8c`、`ba58a0a40e8ad34cdb5ca8aaa26bbabaedad764e9a3fa2306bbae61ca3aec1c5`、`6c8e12f88bce4deada3d95ccaee0042225acf124c69464091403964fa8721dc6`。核完整任务记录、四索引和 [QA21 候选](tasks.md#r10-dev) 六个模块及七个沿用模块，摘要一致。`git rev-parse HEAD`、定向 `git status --short -uall`、`git diff -U0 HEAD`、`git diff --check HEAD`、`git check-ignore`、`shasum -a 256`、`wc -l`、`cat`、`nl -ba`、`TZ=Asia/Shanghai date -r 1798369030` 均退出 0，三文件逐件 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅更新本文件头和本节。未执行工具、测试、Docker 或数据库操作，未访问真实配置、私有登记、样本或备份。

**解除条件与交接。** 交 Human Owner 决定如何确认一组符合要求的历史关联样本。不得跳过样本、造单或复用本窗口。若改变验收标准或范围，先回 PM 修订。任何再启源、现场补查或新窗口均须另批，重新核停写、归属和独占记录。继续停机停写，禁止切端。恢复旧服务须确认无新增业务写入且另获批准，结果未知则保持隔离并另批对账。

**资源。** QA 无新增或清退。按 Development 空目录核对记录，本轮仅新增私有目录和登记、归档及日志，无备份文件或目标。保留本任务工具、证据、登记与仓外空目录供审计和防重复，Owner 验收归档且无依赖后按登记定向清理。原容器、卷、网络和配置继续保留。

<a id="r12-qa24"></a>

# QA24 · 2026-12-27 · ARCH-PW-011 r12 首次原生导出中止复核

**异常中止与正常停回符合 [§17 第 4 项及 §11.3](spec.md#r12-review)。本次[执行交接](tasks.md#r12-field)为 `qa_failed`。** AC02 的备份命令在启动导出前失败。没有有效备份、目标或迁移，未恢复旧服务，未切端。AC02 恢复及 AC03 未执行，AC04 未授权，未终验。

- **AC01 与锁内基线。** §17.1 批准一次新窗口。上海时间 T0 19:08:34，19:09:10 记一次启源。按交接字段释义，`lock.txt` 第 1–5 行支持源身份、Socket、模式 0、时差 28800 秒、77 表折叠无冲突及取锁检查。第 4、6、8 行的六个身份判定均为 1，其他连接、事务及等待均为 0，显式锁数均为 2。第 7 行只核源端定义者。两项基线摘要与交接一致，`source.counts` 记 77 表、5864 行、34 次孤儿检查、3 个触发器。检查次数不表示孤儿数量，零孤儿依据 Development 记录。快照不能排除锁前、观察间隙或此前窗口的写入。
- **F-R12-QA24-01 · 退 Development。** [交接第 5 步](tasks.md#r12-field)记 Bash 开启 `set -C` 后，诊断文件及左段 stderr 的 `/dev/fd/62` 重定向被拒，导出未启动。退出 1 属流水线，无 mysqldump 成功回执。`dump-stream-sha` 内容为标准空流摘要，与所报 0 字节占位一致。`dump-diagnostics` 中的 0 不能证明无异常。未取得尾标、对象及数据覆盖、关闭后复读或可恢复证据，必须判废。
- **停回核对。** 第 8 行为发停前最后一次持锁复核。19:11:47 发停，19:11:50 核停，距 T0 196 秒，未触及时限。按交接仅对原完整 ID 执行一次无限等待的正常停止，原容器 exited/0、无 OOM 或重启、无活动映射、卷网保留，3307 的 lsof 退出 1 且双流空。专用 exec 管道退出 137 与原容器退出 0 分属不同对象，无法单凭 137 推断强杀原库或提前失锁。未见重试或继续建目标。停回文件只记时刻，具体命令、退出状态和归属依交接回执，QA 未核实时状态。196 秒仅计至停回，业务不可用时长未知。

**交接边界。** 协调方转达 Owner 另批本次中止合规确认后仅修正重定向并另开一次同范围窗口。原 §17.1 窗口已用尽。按独立新授权另起 T0、登记及全新私有 0700 目录，重核 §17 停写、身份、取锁和基线，以防覆盖的独占 0600 普通文件分接输出和诊断，直接取得原生进程退出码。仅在完整性核对通过并单独报告后才可按授权继续。修正未试跑，不扩展控制器或测试。再交 fresh-context QA。恢复旧服务须确认无新业务写入并另批，写入或结果不明则冻结、另批对账。Python + TS 和放行业务另批。

**方法。** fresh context，Darwin arm64，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，三文件未跟踪。核完整任务记录与双语索引。spec、tasks、写前 checklist 的 SHA-256 依次为 `04fefb5390d09f9ed90a9956011747eaea8d43302c9fdfae71f02e51ff8c5763`、`9ed7f26c8c6915a0ad9950cdcb45d47c0cab56abbb3f4a5f5c52fcfe23e5c129`、`0a99707264530f23e7048ab969f89beee58580bb0dd5436f93daf3f5ccaf9cbd`。定向 `git rev-parse HEAD`、`git status --short -uall`、`git diff -U0 HEAD`、`git diff --check HEAD`、`git check-ignore`、`cat`、`nl -ba`、锚点 `rg` 及 `shasum -a 256` 退出 0，交接表 10 份脱敏记录摘要全部相符。三文件分别 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅写本文件，未测试、访问 Docker、数据库、真实配置、私有登记或备份位置。

**资源。** QA 无新增或清退。保留原容器、卷、网络和配置供回退，保留 `.local/ARCH-PW-011/r12/` 的证据和登记及仓外私有目录、无效占位供审计，Owner 验收归档且无依赖后按登记定向清理临时项并报告。

<a id="r12-qa25"></a>

# QA25 · 2026-12-27 · ARCH-PW-011 r12 第二窗口

**[第二窗口](tasks.md#r12-field-two) 为 `qa_blocked`。** Owner 另批「批准修正后再执行一次 r12 窗口，继续停写」。按 [§17](spec.md#r12-review) 复核，[QA24](#r12-qa24) 的重定向问题已解除。备份完整性检查有据，恢复能力未证。目标预检受阻后停回符合要求。AC02 未完成，AC03 未执行，AC04 未授权，未终验。

- **AC01 和冻结。** 按交接释义，`lock.txt` 第 1–6 行支持源身份、Socket、8.4.6、模式 0、时差 28800 秒、77 表折叠无冲突及源定义者检查。第 5、7、8、9 行六项身份均为 1，其他连接、事务和等待均为 0，双锁计数均为 2。覆盖取锁后、导出前后与停旧前。快照不能排除观察间隙或锁前写入。两项源基线摘要与首窗相符。
- **AC02 备份。** 本窗原生导出与诊断分接独占普通文件。按 Development 回执，目录 0700、文件 0600，导出退出 0、诊断 0 字节，关文件复读 4,404,895 字节。`backup-sha` 内值为 `b375190a0d1af431876ba4decb5c9ca2510c25d840b1507f8bd73a5a1ce3cc3b`。首次解析漏计带列名语句，兼容两种形式复读同一文件后由 5861 修正为 5864，逐表匹配，48 非空加 29 空共 77 表。与 `source.counts` 的 77 表、5864 行、34 项孤儿检查、3 触发器一致。零孤儿、对象覆盖、尾标、定义在所属表数据之后及停旧前单独报告依据交接回执。QA 未接触 SQL，未独立计算 SQL 摘要，也未证明逐值一致。
- **两项独立阻塞。** `target-pre` 第 1 行支持同名、新 UUID、模式 1、空库。第 2 行原定义者精确匹配数为 0。本机管理员权限及 SET_ANY_DEFINER 为 1 不能替代原账号与 Host 的匹配和执行权限。log_bin 为 1、信任函数创建者为 0，仍须核创建资格。另有过滤器拒绝未解释输出，管道退出 2，无原文，无法判定来源、严重性或确认全部查询无异常。交 Development 在获批范围内厘清诊断并取得无未解释异常的预检结果。不得推测为无害提示。未改定义者、扩权、导入或执行恢复后重启。
- **时序及停回。** 上海时间 19:15:09 T0，19:15:31 启源，19:17:40 发停，19:17:43 核停，19:18:34 首建，19:20:58 停新，19:21:00 核停。至两端停回 351 秒，未触及 §11.3 时限。按回执，旧端释放 3307 后才首建独占 bind、回环 3307，两端 exited/0、无 OOM 或重启、端口释放。持锁客户端管道 137 与容器退出状态分列。时刻文件不单独证明停机细节。两端不可用，业务不可用总时长未知。

**交接。** 本窗口结束，保持停机停写。交 Human Owner 决定定义者处置和新窗口。改写定义者、建账号或扩权均不在本次授权内，实质变更先回 PM 修订并另批。仅在新授权下，持续停写及持锁至停旧可信、源身份和冻结基线未变、备份私有且完整复读摘要相符、原候选登记与身份、挂载、空库及权限重核通过、两项阻塞解除时，方可复用本窗备份和候选，不重复导出或首建。失锁、停写或完整性不明禁用备份。无新增业务写入且另批才可恢复旧服务，写入或结果不明则冻结另批对账。Python + TS、切端和放行另批，C# 暂缓。

**方法。** fresh context，Darwin arm64，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，三文件未跟踪。spec、tasks、写前 checklist SHA-256 依次为 `04fefb5390d09f9ed90a9956011747eaea8d43302c9fdfae71f02e51ff8c5763`、`718d084f451739850747c9c35b63d4b32b7b4a66a012693c9aef66dcfa17f057`、`b41df1b40da2d543c710cf8680fb8e21d250d0c4fd57fd53e18d35d2b06106d3`。读取完整三文件及双语索引，定向 `git rev-parse HEAD`、`git status --short -uall`、`git diff -U0 HEAD`、`git diff --check HEAD`、`git check-ignore`、`cat`、`nl -ba`、`rg`、`shasum -a 256` 和按 tasks 第 782–795 行执行的 `shasum -a 256 -c -` 退出 0，14 份脱敏记录全部相符。三文件逐个 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅更新本清单。未运行现场命令或测试，未访问 Docker、数据库、配置、私有定位及备份目录。

**资源。** QA 无新增或清退。保留旧容器、卷、网络、配置供回退。新容器、网络、`runtime/platform-world/database-only/` 登记及空 bind 候选留待另批。保留 `.local/ARCH-PW-011/r12/`（含 `second/`）证据和两窗仓外私有目录，首窗无效占位、本窗明文与诊断待 Owner 验收后按登记核归属定向清理并报告。

<a id="r13-qa26"></a>

# QA26 · 2026-12-27 · ARCH-PW-011 r13 目标恢复窗口

**[本次执行](tasks.md#r13-field)为 `qa_failed`，中止和正常停回符合[§18、§18.1](spec.md#r13-review)。** 目标预检未能判定客户端隔离，退 Development。窗口已结束，未导入、建号、授权或安装触发器。两端保持停机，目标不可交付，未终验。

- **AC01、AC02 复用依据。** `states` 和 `endstates` 的原库起止记录相同，上海时间 19:17:43 正常退出，与[上窗](#r12-qa25)一致。按 Development 回执，原身份、卷网、冻结基线及 14 份记录已核，第二窗私有备份复读 4,404,895 字节，SHA-256 与 QA25 一致。QA 未读取备份或卷，不能独证停机期间无外部修改或已可恢复。
- **F-R13-QA26-01 · §18 第 2 项。** `pre` 记两次查询各退出 0、单行、无 stderr，第二行数值由 `rows` 补证。按交接列序，身份、模式 1、时差 28800 秒及 Socket 符合，表、触发器、例程、事件均为零。末列为 2，失败的是预期零的比对（退出 1）。`TYPE='FOREGROUND' AND PROCESSLIST_ID<>CONNECTION_ID()` 会计入非自身的内部前台线程，同时漏掉 NULL ID。不能据此认定两个外部客户端、有写入或无写入，也不能套用 r4 旧库的两条例外。未取得本次分类、事务或等待详情，缺少后续账号、权限、binlog 等检查，未完整替代 QA25 的异常输出。
- **纠正与解除条件。** [交接末段](tasks.md#r13-field)提出的纠正静态可行。沿用 [r4 §9.1](spec.md#health-review) 和 tasks 第 346–357 行的分类部分，核当前目标身份和调度状态，按类型、名称、ID 类别、传输、主体、来源及命令在内存联合判定。仅接受唯一已核 Socket 自身、明确内部后台、与 ON 相符的专用调度器和至多一个符合全部条件的 GTID 压缩线程。缺 ID 仅容许明确内部后台，未知、冲突、疑似探针或六项风险计数非零即停。只留脱敏计数。不得按数量扣减、照搬源身份或补判本次归属。此项纠正无需扩大 r13 范围，尚无现场通过证据。
- **停回及其余验收。** T0 19:31:39，19:32:06 发起启动，目标实际起止为 19:32:08 至 19:32:41，19:32:38 发停。至核停 62 秒，在 §11.3 时限内。两端均 exited/0。正常停止、3307 释放及未重试依交接回执，时刻文件不能单独证明端口状态。业务不可用总时长未知。AC02 恢复及权限核验未完成，AC03 的 77 表、5,864 行、34 外键、3 触发器及重启核验未执行，AC04 未授权。

**交接。** 仅在 Human Owner 明确另批一次同范围目标恢复窗口后，新 T0 独立登记，重核 §18 复用条件、持续停写、目标身份、空库及完整分项预检，通过才可按原顺序继续。不得启旧、重导、重建目标或自行重试。写入或结果不明则冻结另批对账。恢复旧服务须确认无新增业务写入且另批。后续交 fresh-context QA。Python + TS、切端和业务写入另批，C# 暂缓。

**方法。** fresh context，Darwin arm64，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，三文件未跟踪。spec、tasks、写前 checklist 的 SHA-256 依次为 `99d0c829c7ad673e633e00274995e98a26f95be5cb6eb867d2c275c1eaa91ce1`、`d50631c7559f8bd0b2086554fc7c04e6b1c1a914d8f2d8edecded9d6e3fc588f`、`bf80600c9a110647536bc5b034cd35f3c69e2d642ab243dcc46025d9db0fae54`。核三文件及双语索引，定向 `git rev-parse HEAD`、`git status --short -uall`、`git diff -U0 HEAD`、`git diff --check HEAD`、`git check-ignore`、`cat`、`nl -ba`、`rg`、`shasum -a 256` 退出 0。按 tasks 第 813–820 行执行 `shasum -a 256 -c -`，8/8 相符。以制表符和末尾换行复算 `rows` 两行数值摘要均相符。三文件逐个 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。仅写本清单，未运行测试、操作 Docker、连接数据库或访问私有登记、配置、备份和原始诊断。

**资源。** QA 无新增或清退。保留 QA25 登记的原库回退资产、目标及空 bind 候选、备份和记录，另保留 `.local/ARCH-PW-011/r13/field/` 脱敏证据与第二窗私有目录下的 r13 诊断供审计。无工作 SQL 副本。Owner 验收归档且无依赖后按登记定向清理临时项并报告。

<a id="r13-qa27"></a>

# QA27 · 2026-12-27 · ARCH-PW-011 r13 第二次目标窗口

**[本窗](tasks.md#r13-field-two)为 `qa_failed`。** Owner 另批「批准纠正后再执行一次 r13 目标窗口，继续停写」。[§18](spec.md#r13-review) 第 2 项线程分类查询失败，[QA26](#r13-qa26) 的隔离判定仍未完成。退 Development。中止和正常停回符合要求，授权已用完，两端保持停机停写，未迁移、未终验。

- **AC01、AC02 复用依据。** `states` 的摘要与上窗 `endstates` 一致。本窗前后原库起止时间相同，上海时间 19:17:43 退出 0。按交接，原容器、卷网、冻结基线、14 份记录和私有备份已复核，复读 4,404,895 字节及摘要与 [QA25](#r12-qa25) 一致。未启旧、连接旧库或重导。QA 未读原件，不能独证停机期间无外部修改、拆分可逆或实际可恢复。
- **§18 第 2 项已取得的证据。** `pre` 六组均退出 0、stderr 空。按交接列义，identity 支持同名、登记的新 UUID、8.4.6、模式 1、时差 28800 秒、Socket。错标 empty 的 0/0/1 仅支持原定义者和拟用账号均未匹配、本机管理员匹配，空库依据是独立 objects 四项均零。privileges 两项均 1，支持所列管理员及指定定义者资格。policy 为 1/0/1/1/1，按交接指 binlog 开、信任函数创建者关、外键与唯一检查开、无强制角色。过滤器退出 1 的额外一行已从同次输出识别为读取 `log_bin_trust_function_creators` 的弃用 Warning 1287，不追认 r12 旧输出。risks 调度 ON、六项为零，不能排除闲置或未识别连接。以上只覆盖相应快照，不能据此放行或证明新账号有效权限。
- **F-R13-QA27-01 · 分类 SQL 拼接错误。** 按 tasks 第 835 行回执，classes 报 1064、退出 1，无有效分类、未汇总或重试。`pre` 不含这条失败命令。JS `String.replace` 的字符串替换参数会将 `$'` 展开为匹配之后的原文，足以解释正则末尾或 Shell 引号附近的文本插入风险。未见完整展开命令，无法独立重建错标及语法错误的具体位置。不得推断有无外部连接或写入。
- **返工边界。** 交接提出的静态 SQL 配合单引号定界 here-document 可避开这层替换与 Shell 展开。仅复用分类 SQL，核最终输入全文、标签及对应列，不拼接、不执行旧控制器、不照搬旧库身份。按 [§9.1](spec.md#health-review) 与 tasks 第 346–357 行在内存联合判定七类字段，仅留脱敏计数。须唯一已核 Socket 自身，缺 ID 限明确内部后台，调度器和 GTID 压缩线程仅按原例外全部条件接受，未知、冲突或六项风险非零即停。此为静态方法评估，未验证具体脚本文本或执行效果。
- **停回与余项。** T0 19:35:27，19:35:58 发起启动，目标实际运行约 19:36:00.518 至 19:36:55.771，19:36:53 发停，19:36:56 核停，共 89 秒，在 §11.3 时限内。`endstates` 两端 exited/0。正常停止命令退出 0、无 OOM 或重启、3307 释放按交接回执，时间文件不独证。业务不可用总时长未知。AC02 未拆分、导入、建号或授权，AC03 未核目标 77 表、5,864 行、34 外键、3 触发器及重启保留，AC04 未授权。

**交接。** 仅在 Owner 另批新目标窗口后重核 §18 的持续停写、复用条件和完整分项预检，全部通过才可继续。不得启旧、重建、自动重试或续灌。写入或结果不明则冻结另批对账，确认无新增业务写入且另批方可恢复旧服务。后续另交独立 QA。Python + TS、切端和业务写入另批，C# 暂缓。

**方法。** fresh context，Darwin arm64，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，三文件未跟踪。spec、tasks、写前 checklist SHA-256 依次为 `99d0c829c7ad673e633e00274995e98a26f95be5cb6eb867d2c275c1eaa91ce1`、`6fb5c03b982fc40b09a0498ad0d707cf32179e96289b6d824d678273a3465315`、`efa015413f3c24808f05400a94f55ac048a5bc186060d663a73febcb6f6673bb`。核三文件及双语索引，定向 `git rev-parse HEAD`、`git status --short -uall`、`git diff -U0 HEAD`、`git diff --check HEAD`、`git check-ignore`、`cat`、`sed`、`rg`、`shasum -a 256` 退出 0。按交接表在 `.local/ARCH-PW-011/r13/second/` 执行 `shasum -a 256 -c -` 退出 0，7/7 相符。三文件逐个 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。只写本清单，未测试、操作 Docker、连接数据库或访问私有登记、配置、备份和原始诊断。

**资源。** QA 无新增或清退。保留 QA26 所列回退资产、目标及空 bind 候选、备份和记录，另保留本窗 second/ 脱敏证据与第二窗私有目录下 r13-second/ 诊断供审计，无工作 SQL 副本。Owner 验收后按登记核归属定向清理临时明文、诊断和无依赖记录并报告。

<a id="r13-qa28"></a>

# QA28 · 2026-12-27 · ARCH-PW-011 r13 静态 SQL 目标窗口

**[本窗](tasks.md#r13-field-three)限定范围 `qa_passed`，交 Human Owner 验收。** 依据[§18、§18.1](spec.md#r13-review)及另批「批准静态 SQL 方案及一次 r13 目标窗口，继续停写」。仅确认复用备份恢复既有 bind 目标、重启核对及停回的脱敏证据。两端均停机，未放行，业务不可用。AC04 未授权，未完成应用切换或整体验收。

| 验收项 | 独立复核结果 |
| --- | --- |
| AC01、AC02 · §18 第 1 项 | 本窗 `states` 摘要与上窗 `endstates` 一致，前后原库行逐字节相同，仍于上海时间 19:17:43 退出 0。沿用 [QA25](#r12-qa25) 的源端持锁及停旧证据。将[第二窗](tasks.md#r12-field-two)第 775 行结构、逐表计数、备份三项摘要分别加换行再散列，均与第 785、787、788 行相符。原库身份、卷网及备份原件前后复读、持续停写依回执，未启旧、重导或重建。无法独证停机期间卷内容未被外部修改。 |
| AC01 · §18 第 2 项 | [F-R13-QA26-01](#r13-qa26) 和 [F-R13-QA27-01](#r13-qa27) 在本窗闭合。静态分类输入 1,570 字节，摘要匹配。`pre` 记录自身、后台、GTID 压缩、调度器、未知为 1/34/1/1/0，调度 ON，六项风险为零。按回执为七字段联合判定，仅支持此次快照。身份七项与重启后相同，四类对象为零。账号 0/0/1、资格 1/1、策略 1/0/1/1/1，符合原定义者缺失、新账号未建、本机 DBA 可创建和指定定义者的预期。1287 为读取旧变量的弃用提示。本窗完整分项结果替代旧混合输出，不追认旧异常。 |
| AC02 · §18 第 3 项 | `split` 中 4,400,735 + 4,160 = 4,404,895 字节，重组摘要与 `comparison`、QA25 原件一致。按回执保留设置和分隔符，三个块仅改各自 DEFINER，逆变换一致。`actions` 表导入一次退出 0、stderr 空，34 条 1681 均为整数显示宽度弃用。`loaded` 在建号前已达 77 表、5,864 行、34 外键、零孤儿、零触发器，299 行结果摘要与 `comparison` 一致。 |
| AC02、AC03 · §18 第 4 项 | 授权及安装均退出 0。按回执，专用 localhost 账号创建即锁定，仅为事实历史表 SELECT、TRIGGER，激活表和流表各 SELECT，事件表 INSERT。两次 rights 均为 1/0/0/0/0/0/0/4/4，支持锁定、无额外权或角色、四项表权均精确匹配。4 条 1285 的 localhost 例外依据交接解释，两次 SHOW GRANTS 均 5 行且摘要一致，回执核无转授。按源顺序安装后触发器由 0 到 3。未尝试登录、试写或实际触发。 |
| AC03 · §18 第 5 项 | `installed`、`restarted` 逐字节相等，77 表、5,864 行、结构及自增差异零、34 外键零孤儿、3 触发器。重启前后各 302 行原始结果摘要相同。与源比较须按回执还原 3 个定义者及 5 表 8 处冗余 utf8mb4 显示，规范化摘要 `a93df3d4…2cec2165` 与源相同，含触发器正文、时机、事件、顺序和创建环境。逐表计数摘要 `79a966e2…43886c81` 依回执与源相同。格式、空输出与原始摘要断言失败均有同批结果解释，无失败 SQL 重试记录。按 §17、§18 未逐值比对或抽样。 |

**时间及边界。** 上海时间 19:41:17 至 19:47:09 共 352 秒，未触及 §11.3 时限。19:46:45 发起正常重启一次，目标末次运行约 19:46:50 至 19:47:08，`endstates` 两端 exited/0。完整 ID、新 UUID、同名、唯一 bind、回环 3307、8.4.6、模式 1、时差 28,800 秒及停回后端口释放结合回执判断。窗口耗时不代表业务停机总长。维持停机停写，Python + TS 验证、切端和写入另批，C# 暂缓。仅确认无新增业务写入且另批才可恢复旧服务，写入或结果不明则冻结另批对账。

**复核方法。** fresh context，Darwin arm64，正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，三文件未跟踪。spec、tasks、写前 checklist SHA-256 分别为 `99d0c829c7ad673e633e00274995e98a26f95be5cb6eb867d2c275c1eaa91ce1`、`6f5a45686da6b4c8f4ead740f76ecdfe7800ee8dd55b04b6d48ebf40748e6ceb`、`a6ada98c49db1988b627d9a9d1339a0f693f8758b115ec2853bd11789c3cdce4`。核完整三文件与双语索引，定向 `git rev-parse HEAD`、`git status --short -uall`、`git diff -U0 HEAD`、`git diff --check HEAD`、`git check-ignore`、`cat`、`rg`、`sed`、`wc -c`、`awk`、`cmp`、`shasum -a 256` 退出 0。按 tasks 第 869–883 行执行 `shasum -a 256 -c -`，15/15 相符。三文件逐个 `git diff --no-index --check /dev/null <文件>` 差异码 1，无空白诊断。分类 SQL 仅核长度和摘要。未读私有登记、配置、备份、副本及原始结果，未独立重算私有数据摘要或重做权限查询。未操作 Docker、数据库或运行测试，仅更新本清单。

**资源。** QA 无新增或清退。保留原容器、卷网、配置供回退。保留目标容器、网络、`runtime/platform-world/database-only/` 登记与已恢复的 bind 数据、锁定账号及触发器。保留 `.local/ARCH-PW-011/r13/third/` 及前窗证据供验收。Owner 验收后按登记核归属，定向清理仓外备份、各窗工作副本和临时诊断（含第二窗私有目录下 r13-third/ 的 47 个文件）及无依赖临时项并报告，保护两端资产。

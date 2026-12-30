Task ID: ARCH-PW-036
Revision: r4
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 仅批准 ARCH-PW-036 r4 A，交 Development 实施与定向离线自检，B1/B2 未批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 源码远程维护 MySQL、按操作核验权限和分机部署兼容
Owner: Platform World
Related Task: ARCH-PW-022, ARCH-PW-023, ARCH-PW-029
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# 用 Mac 源码远程初始化和升级 MySQL

**r4 A 已获范围批准，待 Development 实施。B1/B2 未批准。** 标准场景为 Mac 在已获准网络内，使用与交付版本匹配的 Python 源码和 uv，直接连接远端 MySQL。数据库机无需放项目源码，维护无需 Docker、Node 或 WSL，也无需启动 FastAPI 服务或前端。Python 依赖仍按锁文件安装。日常启动不做迁移。A 交付统一工具、按操作检查权限和分机指南，仅离线验收。Windows 本机完整初始化 B1/B2 降为后置可选项，不阻塞 A。

## 标准部署流程

| 位置 | 负责什么 |
| --- | --- |
| 数据库机 | DBA 用管理身份准备受支持的 MySQL、空业务 schema、触发器策略、备份、证书和来源受限的账号。管理口令不交维护工具。升级复用原库 |
| Mac 运维机 | 按交付版本准备 uv、源码、锁定依赖与受信 CA。以该机可达的数据库域名或证书匹配的 IP 和实际端口为目标。只在授权窗口运行维护工具，证据保存在本机私有目录 |
| API 机 | 按自身网络配置同一业务库和应用账号，不保留临时 DDL 凭据。通过现有受支持方式启动 Python，沿用 JWT、原权限及运行配置。C# 使用原入口 |
| Web 机 | 浏览器可通过 Web 同源 `/api/v1/` 反向代理到获准的 API 上游，可参考[原生 Nginx 示例](../../deployment/frontend/nginx/nginx-native.conf)，不配置 MySQL、数据库凭据或后端密钥。按既有域名、HTTPS、代理和跨域规则核对，不自动改网络 |

各 MySQL 客户端只用自己位置的一套五项连接值，不复制另一台机器的回环地址、容器服务名或授权来源。Mac 与 API 可以解析到不同地址，须由 DBA 确认指向同一实例和库。允许分机描述和新工具远端维护，不承诺旧 Compose 自动跨主机编排。远程维护 TLS 不会改变已部署 API 的连接方式。若目标要求 API 也验证远端证书，必须先确认所用运行入口具备该能力，否则阻断上线并另审，不能用维护成功代替 API 核验。

1. **初装**　DBA 确认目标、空库、无外部依赖和维护来源。Mac 运行 status，当前身份看不全时只报告无法判空，由 init 用维护身份重新验空。获批后 init → DBA 收权并复核定义者 → 按需 bootstrap-users → status。再按各自发布流程启动 API、Web，验证实际登录和授权读取。
2. **存量**　status → 判定支持路径 → 必要时另批停写、备份和 upgrade → 收权 → status → 另批恢复业务。已到目标直接复用，不创建新库、不重置管理员。失败按第四节处理。

**应用账号仅限 API 机时**，Mac 在授权窗口用同一来源受限的维护身份只读执行 status，再按批准范围 init 或 upgrade。操作后由 DBA 收权，Mac 不再使用该身份。可选首装和最终 status 在已有工具且来源获准的位置完成，首装使用具备相应读写权的非 DDL 身份，最终复核可用现有应用、首装或只读身份。若 Windows Server 应用机不安装 Python，可在获准的独立运维机用受限首装身份完成两步再撤权，或由 DBA 从已有受信入口执行等价的只读复核并记录实际方式。无合适身份则列为待办，不复制应用口令到 Mac，不为 status 单独建账号，不扩大来源或恢复 DDL 权限。

## 先看怎样使用

拟在 `platform-world/backend-python` 用 `uv run --offline --no-sync --no-python-downloads python scripts/maintenance/db.py status` 直接调用，末项可换成下表动作。该入口无需 Node、Docker 或 WSL。命令尚未交付。

| 动作 | 共用的 Python 维护逻辑 | 操作范围 |
| --- | --- | --- |
| `status` | `status` | 以当前获准身份只读确认实际连接、库、版本和下一步，不读业务行、不取维护锁、不建表 |
| `init` | `init-db` | 确认已建空库，完整 Alembic 迁移，不创建 Web 账号。Windows 原生条件见第三节 |
| `upgrade` | `upgrade-db` | 先报告计划，确认后只执行获支持的一步，已到目标则无写入退出 |
| `bootstrap-users` | `bootstrap-users` 的受限首装调用 | 按需单独创建首个 Web 管理员，不改已有用户 |

保留 r2 的可选快捷方式。在 `platform-world/deployment` 中 `./db.sh status`、PowerShell `.\db.ps1 status` 和 `node db.mjs status` 各自直接转发至同一 uv 入口，不串联依赖。按脚本位置定位后端目录，透传交互、参数与退出码。规则只在 Python 实现，main.py 显式维护分派复用同一核心，保留旧调用语义。新工具裸调用和 help 只显示帮助，非法参数非零退出，均不读取连接配置。status 区分可证实为空、待升级、已到目标、无法判定。看不到对象不能证明空库，连通不能证明有写权限。

## 一、当前依据和差距

基线 `49b8d83`，仅离线阅读。以下均为源码事实，不代表任何实例的现状。

- [main.py](../../backend-python/main.py) 现有 `schema`、`bootstrap-users`。前者调用[空库入口](../../backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py)，要求 `PW_EXPECTED_*`、操作号、停写标志和证据路径。它验空、加锁，按 40 个 revision 逐步迁移，从 `d4e6f8a0b2c4` 到 `e4122104c101`。现有 schema-maintenance 的 initialize / upgrade 只按 metadata 补整表，不能替代 Alembic。
- [部署初始化](../../deployment/init-db.mjs)、[Windows 托管](../../deployment/windows/database.mjs)和[外置库入口](../../deployment/windows/external.mjs)已在内部提供部分维护输入，并有账号授权、收权和站点校验。不能直接删除旧参数或假设一切调用方都用新镜像。
- [设置](../../backend-python/settings.py)还要求 JWT 等应用项，TESTING 可切到测试库。[Alembic 环境](../../backend-python/alembic/env.py)支持复用传入连接。现有 main 在解析命令前创建应用，不能假定只填五项就可独立运行。
- [空库特殊参数](../../docs/python-typescript-operations.zh-CN.md)涉及历史时间、清退窗口、空表证明、恢复证据和 Alembic 参数。[采集升级](../../backend-python/scripts/plc_facts_maintenance/README.zh-CN.md)有独立的存量前提。两类承诺不可混用。

[现有 Python 引擎](../../backend-python/database/engine.py)未在通用连接中显式提供本方案要求的 TLS 上下文。旧空库入口会精确比对 SHOW GRANTS，旧 external.mjs 对应用账号另有限制。r4 的远程 TLS 和按能力判断只用于新维护调用，不改变旧部署合同。

### 日常路径与例外

- 当前 [Performance 注册](../../backend-python/app/performance/manifest.py) 指向 [routes](../../backend-python/app/performance/api/routes.py)，包括 `/integration/performances/upsert`，经 async_workflow 处理。[采集](../../backend-python/app/plc_facts/crud/sync_v2_maintenance.py)的 runtime_now 检查结构、激活和业务时钟，target_now 才走显式维护的身份核验。不能因同文件存在 UUID SQL 就删除保护。
- 旧版实绩 [同步](../../backend-python/app/performance/crud/sync_integration.py) 和 [异步](../../backend-python/app/performance/crud/async_integration.py) storage_context 默认 unadopted 旁路，显式 shanghai-v1 配合 adoption 文件时经 probe_adoption 读 UUID，旧专用上报也可直接调用该探针。这些专用路径保留原合同，不把它们接回当前普通路由，不强制已采用站点退回默认模式。若某站点仍以此为日常业务链，不能承诺该站免读，须另审替代身份依据。
- 本版验收覆盖当前注册的普通 Python 路径，含业务上报、采集写入和间接依赖。不得查询、解析或缓存实例 UUID，包括连接池钩子、全量变量探查或借旧脚本代查。保留登录、动作权限、来源范围、事务和时区校验。发现实际注册路径依赖专用身份合同时停止并回 PM，禁用校验或改时区均不可接受。
- 既有部署器的站点启停、挂载归属、资源接管和旧 status、备份恢复、显式来源导入或清理、C# 校验均不在新 status 与普通 Python 范围内，仍保留各自身份保护。

## 二、拟议规则

### R1　一个目标，按阶段使用凭据

1. 默认从 `backend-python/.env` 读取 `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_DATABASE`、`MYSQL_USER`、`MYSQL_PASSWORD`，同名进程变量优先，显式空值报错。部署器或独立进程可直接提供完整五项，此时不读源码文件。不得跨站点拼接配置，不自动扫描其他 env 或新建文件。只传最终五项，不转发整份环境，提示覆盖来源和脱敏目标。旧调用的目标断言只用于旧入口，不能改变新目标。
2. 独立入口在导入 FastAPI、运行时 Settings 和引擎前分派新维护动作。保持原 main:app 导入、run.py 热重载和生产启动语义。维护专用加载过程不得依赖用户提供 JWT、PW 参数、额外证据路径或其他应用项。覆盖 Alembic 和账号工具的间接导入，禁止以弱默认密钥放宽日常应用配置。正常应用继续使用自身 JWT 等设置。
3. status 可用获准的应用、只读、受限首装或窗口内维护身份。首个 Web 账号仅用具备所需读写权的非 DDL 应用或受限首装身份创建。init 和确需改结构的 upgrade 使用 DBA 已授权的非 root 维护账号，按需交互输入临时用户名及隐藏口令，仅在当次维护连接替换 MYSQL_USER、MYSQL_PASSWORD，目标三项不变。也可由受控调用在进程内提供已授权五项。凭据经私有标准输入或等效受保护通道传递，不落盘、不进参数、镜像、容器检查信息或日志。维护临时权限不进入日常进程。沿用原授权、锁定、收权与复核，触发器定义者须保留必要表级权限。新脚本不代建库、创建数据库用户或自行提权。
4. 拒绝测试模式、非 MySQL、系统库、空目标、错误账号和无法确认的身份。核对有效连接、实际库、当前授权账号、MySQL 能力和上海会话时区。客户端端口与服务器内部端口分开核对，允许已确认的 3307 → 3306 映射，不用相等判断代替映射证明。
5. 比对生效地址、实际库、授权来源和既有站点或 DBA 记录。首装要有独立建库依据，存量须对照备份来源。status、账号创建、升级无操作及迁移计划被拒绝的路径均不读 UUID。确定要执行历史迁移后，在同一维护连接按脚本需要读取实例身份，内部传给历史检查并随进程销毁。已有独立实例登记须核对，不要求手抄，不新增长期绑定。当前查询值不能自证目标正确。无独立依据、连接漂移或中断即停。

### R2　远程信任和按操作分权

**TLS**　新工具对所有非本机回环目标强制验证 TLS，包括私网 IP、容器地址和 status。由运维预先把 CA 配入该 uv 解释器实际使用的可信根集合，使用 Python 默认可信上下文，开启证书链和服务端名称验证。域名匹配 DNS SAN，IP 匹配 IP SAN，不能仅凭 Mac 钥匙串已导入就认定 Python 已信任。五项 MYSQL 输入无需新增 CA 字段或信任开关。连接、换维护账号、账号初始化及 Alembic 均走同一策略，在认证及发出业务 SQL 前防止明文回落，认证后复核会话加密。锁定的 PyMySQL 1.1.2 不能仅靠传入 SSLContext 证明无降级。维护专用连接须在同一握手检查服务端 TLS 能力，未声明即在发送认证信息前拒绝。不得用另一次连接探测替代、全局修改驱动或在认证后才拒绝明文。若锁定驱动无法安全满足，阻断远程路径并回 PM。缺 CA、名称不符、TLS 不可用或必须另配客户端证书而当前入口不支持时停止，不降级。旧本机回环和既有部署合同保留。

**权限原则**　新入口按有效账号、字面目标和动作判断，取消授权行数、排列、空白与整串相等要求。每次换身份复核实际账号、来源和目标。能由只读查询确认的动作不要求预先拥有完整 DDL，不试写探权。

| 动作 | 必要能力与限制 |
| --- | --- |
| status / 无操作 | 上述获准身份（含窗口内的维护账号）只查可见元数据和版本，缺失与不可见分开报告，不要求临时维护权限 |
| init | 沿用当前链已知单库能力基线 SELECT、SHOW VIEW、TRIGGER、EVENT、CREATE、DROP、ALTER、INDEX、REFERENCES、LOCK TABLES、INSERT、UPDATE、DELETE。完整可见、停写及 binlog 触发器条件仍须成立 |
| upgrade | 仅按已批准的一步核对读取、锁定、索引和触发器可见性、目标表 ALTER 所需的 CREATE / INSERT 等依赖及版本行更新能力，不套用完整首装清单。缺权说明具体对象和动作 |
| bootstrap-users | 只以获准来源的非 DDL 账号读取及创建首个 Web 管理员，应用账号仅限 API 机时在该机执行或由 DBA 单独提供受限首装身份，不开放通配来源 |

- 对临时维护身份，在字面单库范围内允许额外普通权限，也可识别单库 ALL，优先最小权限。合并直接授权时核完整受权者和后缀，区分无实权的全局 USAGE 与全局实权。按实际授权语义识别转义下划线，不能直接删反斜杠或把通配当字面。root、全局实权、跨库、转授权、无限制来源、可能扩大范围的通配、角色或部分撤销无法证明有效范围时拒绝，提示 DBA 使用明确的受限直授权。首版不实现角色展开。不能将维护宽容度用于日常账号。
- **先判历史兼容再写。** `d8f2a4c6b915` 和 `c716ab3d90ef` 在已验空的同连接上才允许单库路径。后者仍解析原始 SHOW GRANTS，要求明确看到 SELECT、SHOW VIEW、TRIGGER、EVENT。若只返回单库 ALL 字样，或历史解析无法识别，必须在首条 DDL 前提示 DBA 改用兼容的显式授权。不得伪造解析结果、授全局权限或更改历史文件。`4e6a8b0d2f14` 的旧表授权检查照常保留。存量不得借用空库标记。
- **收权是单独结果。** 写入完成或中断后，DBA 锁定临时账号、结束遗留会话、撤销临时权限。按 [既有初始化](../../deployment/init-db.mjs) 核对三枚触发器定义、实际 DEFINER 和来源。若维护账号为定义者，保留锁定账号及对 acq_plc_facts_history 的 SELECT、TRIGGER，对 acq_consumption_activation 和 acq_consumption_streams 的 SELECT，对 acq_consumption_events 的 INSERT。不得删除定义者或长期保留单库 ALL。未确认收权及运行所需权限时，报告待 DBA 核对，不放行业务。

### R3　共用一次预检，分开执行

- 在任何 DDL 前报告动作、目标、当前和目标 revision、待做步骤、阻断原因。交互入口由操作者对照独立依据一次确认目标和停写，升级还要确认可恢复备份。拒绝或缺少确认即无写入退出。既有非交互部署沿用已验证的受控调用，不默认同意，也不增设通用跳过开关。操作号、私有证据位置由工具生成并告知，必要的历史输入仅限本次进程，拒绝冲突和遗留恢复标志。
- 结构写入命令共用原 `pw-init` 库级互斥锁，在同一连接锁内复核目标、起点、对象状态并交给 Alembic，逐步核对版本、释放锁。锁只防并发维护，业务停写、排空事务和防止自动重连须独立落实。失败返回非零，记录脱敏阶段、最后确认版本及下一步。无自动重试、换库、删库、stamp 或自动 downgrade。
- **初始化**仅支持已存在、可完整判空的业务库。核对表、视图、例程、触发器、事件和元数据可见性。单库 13 项不保证看全例程。若例程可见性不足，须另有 DBA 对刚建空库、无例程、持续隔离且无写入的独立确认，与本次窗口一起核对。零行不能单独证明无对象，证据不足即停，不为此索取全局授权或新增配置。沿用完整链的 MySQL 8.0.29 及以上兼容 8.x 条件、触发器策略和历史脚本门槛。只有证明空库并停写后才生成空库专属确认、`-x`、`pw_empty_bootstrap`、证据文件和采集上下文。保留旧表为空等逐步实查。任一对象已存在或执行中断均不得转入自动升级。
- **升级**首版支持下表。先用所交付代码审查整条待执行路径，不能执行一半才发现后续需要人工方案。禁用空库确认生成器。版本边界仅适用于显式维护。

| 实际状态 | 行为 |
| --- | --- |
| 当前单一目标 `e4122104c101` | 身份及相关完成条件一致则报告无需升级，不写库、不要求额外备份、不建账号。发现矛盾则阻断。无变更不证明全库健康 |
| MySQL 8.4 上单一前驱 `c716ab3d90ef` | 仅升级到 [e4122104c101](../../backend-python/alembic/versions/20261221_1200_e4122104c101_ingest_contract.py)。确认采集、消费、清理、直接写入全部停妥及前驱备份可恢复。传入已核实的 `plc_facts_maintenance`，沿用九表、索引、激活状态、触发器和前驱检查。验证新增可空 ingest_contract、旧行保留 NULL、版本及关键数据不丢失。前驱已有列按中断处理 |
| 更早版本、非空无版本、分叉、多版本、未知或更高版本、结构漂移、交付迁移图变化 | DDL 前停止，报告实际起点、缺失条件和对应模块手册。另审支持路径或恢复方案。不得自动确认旧任务上海历史时间、价格键 UTC、旧表清退、备份摘要及恢复证明，不裸跑 upgrade head |

### R4　管理员和兼容入口

- 结构成功、临时 DDL 权限收回后才按需使用获准的非 DDL 应用或受限首装身份走原 `bootstrap-users` 或部署器首装流程，二选一。新脚本交互询问 Web 管理员名及隐藏口令，复用原强度要求和安全通道，拒绝继承环境中的 reset 和其他账号开关。只启用既定管理员，禁止在新流程中启用 reset、激活、改角色或批量建用户。同名时核实有效 admin，禁用或角色不符即报告，不能只凭 `exists` 宣告成功。清空一次性口令并关闭开关。账号步骤失败只处理账号，不重跑建表。
- 保留 `schema` 作为既有空库调用的严格兼容入口，共用初始化核心。旧调用的独立期望值照常校验，缺失或冲突不静默降级。保留原函数入口、退出码、逐步输出和证据格式。旧版维护镜像继续配原部署器。新入口不要求使用者复制部署器内部变量。旧版显式账号维护合同不扩权。
- C# 与 Python 同环境共库，结构只走 Python Alembic。应用启动不读临时迁移口令，不调整现有业务读写、认证、权限或模块就绪判断。

## 三、原生运行与 Windows 证据边界

**先备环境，再做维护。** Mac、Linux、Win10、Win11 以及条件满足的 Windows Server 统一优先 uv。运维人员按同版源码、`.python-version`（当前 3.13）、`pyproject.toml`（最低 3.11）和 `uv.lock` 显式准备并核对 uv、解释器、依赖与平台包。准备阶段按项目工具链锁定同步，离线环境须预备匹配包。运行命令及快捷方式统一带上述三个限制参数，所备 uv 不支持时停止。运行阶段禁自动下载安装解释器、改锁、同步依赖、切系统 Python、调用容器或换机重试。缺少工具、环境不符或无法执行就说明缺项并退出。旧镜像继续使用原内置 Python，不能拿源码版本要求倒推旧镜像失效。

- **运维位置**　Windows Server 原生应用机可只运行现有应用，不强制安装 Python、uv、Node、Docker 或 WSL。独立运维机用同版源码和唯一一套连接输入，经现有获准网络、TLS 和账号来源访问目标。回环地址指向当前执行机，不能把数据库主机的 localhost 照搬到另一台机器。只在本机可达时须选本机可用入口，否则停止。禁止自动发布端口、改防火墙、放宽 TLS 或换库。Win7 排除，不保证全部 Windows Server、Windows 构建号或 Linux 发行版。
- **按动作判能力**　status、受限首装账号、已到目标和已支持的单步升级均不经过能源历史证据写入分支，不应因缺少 POSIX API 或 Docker 一律拒绝。仍须各自满足目标、权限和备份条件。完整 init 在首条 DDL 前额外核实下述能力；仅凭能启动 Python 不代表可完整初始化。
- **Mac / Linux**　保留私有目录、属主、权限、同卷硬链接、文件和目录同步、禁止覆盖及回读检查。特殊 Linux 文件系统能力不足也停止。旧 schema 仍走原严格约束。
- **Windows 完整 init 的阻点**　空库工具依赖 `os.geteuid` 和 POSIX 权限。历史 [e8c6b2a4d019](../../backend-python/alembic/versions/20261211_1200_e8c6b2a4d019_energy_curve_meter_bindings.py) 的 _reconcile 在文件不存在时创建临时文件、fsync、硬链接发布、以 O_DIRECTORY 打开父目录再 fsync。已有文件时读取并逐项比较实际身份、方向和全部原始行。仅绕开 geteuid、用 chmod 模拟 ACL 或删除目录同步均不可接受。

### 不改历史文件的 Windows 候选方案

1. 仅针对本次新建空库。首条 DDL 前对本地 NTFS 私有目录核对属主 SID、实际 DACL 及继承，拒绝广泛读写、共享盘、重解析点、路径替换和不明文件系统。用无业务内容的独占探针验证同卷硬链接、禁止覆盖和持久发布。候选采用受限临时文件、刷新数据、关闭写句柄后独占发布并重新打开核验文件标识和内容。必须独立证明目录项在异常退出后的持久性，不能以一次读回或单文件刷新代替。
2. 仅在本轮已验空、持续停写和持锁、同一连接刚完成 `63ee9a7124d0` 时，实查目标身份、唯一前驱、legacy 结构及 `energy_curve_group_configs` 无行。按原格式保存本次真实快照（revision、schema、serverUuid、direction、rowCount、rows），再由原 Alembic upgrade 自行检查目标、原始行、证据和迁移后结构。零行也要实查，不预填空 JSON。文件已存在、非空、重入、状态不明均停，禁止重造恢复证据或跳过该 revision。
3. **A 阶段**在 Windows 原生完整 init 首条 DDL 前拒绝。**B 阶段**只对验证通过的操作系统、文件系统和运行环境启用上述路径。禁止全局 monkeypatch、伪造证据、复制改写历史迁移或绕过 Alembic。过渡期只在原有网络和授权允许时用 Mac / Linux 运维机。仅本机可达且无既有受控入口时，先走 B，不能为赶进度开放数据库。

## 四、部署与已有现场影响

| 环境 | 连接与操作 |
| --- | --- |
| Source | 复用外置库或由 DBA 先准备空 schema。受管 `database-only.mjs create 3307` 只备库，已有库跳过。宿主机示例 `127.0.0.1:3307`。在可达的运维端先 status，首次空库按 init → 收权 → 按需 bootstrap-users → status，存量按 status → 必要时另批升级 → status。完成后按[源码指南](../../docs/python-typescript-development.zh-CN.md)启动 run.py 和前端 |
| Docker Dev | 既有平台沿用 dev.sh、dev.ps1 或 dev.mjs。首次由原部署器在私网 `mysql:3306` 运行匹配的 Python 维护镜像。已登记站点按原 up 启动，不发布 MySQL，不借重建做升级。升级另开窗口，在同网同版一次性维护进程执行，不自动发现、跨网接管或另建站点 |
| Prod | 沿用[现有部署手册](../../deployment/docs/prod.zh-CN.md)的手工、Windows 托管及 Linux 外置库路径。按现场实际网络选择内网服务名或外置库。Mac 已批准的容器访问宿主机示例为 `host.docker.internal:3307`。保留 TLS、目标登记、镜像配套、备份和切换审批，不改变 Prod 安装器策略 |

原 Docker 私网仅允许在获准的同网环境维护，不为 Mac 开端口或改变 TLS。现有部署器仍可能拒绝新入口接受的账号和库名。C# Prod 校验简化归 [014](../ARCH-PW-014-csharp-prod-db-checks/spec.md)，托管外置库脚本通用化归 [015](../ARCH-PW-015-external-db-deployment-scripts/spec.md)，本版不实施二者。

### 两处现场分别判断

下表依据既有现场回执和当前源码，未查询现场，历史数量不作新站点门槛。当前只改规格，两处均无须操作。将来采用候选代码时须逐阶段判断。

| 阶段 | Win11 外置库 Prod | 方德 V5 desktop-linux Dev |
| --- | --- | --- |
| 保留原部署 | 历史为 external.ps1 管理 Python + TS Docker Prod，宿主 MySQL 8.0.45:3306，pw_ics 已到 e4122104c101，77 表、3 触发器。继续旧镜像和原命令，无需新 init 或因 8.4 单步限制升级 MySQL | 历史为 Python + TS、内置 MySQL 8.4.6 私网命名卷。49b8d83 的登录恢复已有现场证据。保留原 desktop-linux、卷、网络、登记和自启，退出 255 与 Engine ID 变化仍走原恢复判断 |
| 拉取源码 | 原镜像内代码不因拉取自动替换，下一次宿主脚本调用可能使用新工作树。先核对实际部署版本至候选的全部差异 | [Dev 挂载](../../deployment/python-typescript/docker-compose.dev.yml)含 main.py、settings.py、scripts 等，[run.py](../../backend-python/run.py) 开启 reload。拉取到活动目录即可能重载或混用版本。先在非挂载副本审查，获批停应用后再成套更新，禁止直接在运行目录覆盖 |
| 更新或重建 | [external.mjs](../../deployment/windows/external.mjs) 的 checkMigrationFiles 对比已部署到候选的整个 versions 目录，非 DDL 改动也可能拒绝。r4 不改该目录。其他提交触发时另审，不绕过。沿用原更新器、私有配置、镜像和回退清单 | [dev.mjs](../../deployment/dev.mjs) 的 validateSettings 在原维护镜像上仅挂载 app.env 和当前 settings.py，不能假设带新工具。settings 顶层不得依赖新增维护文件或依赖包。保留 main:app、旧 schema 和既有镜像校验，不强制重建、下载或更换恢复策略 |
| 维护或失败 | 经另批才使用新工具。已到目标只需状态核对或无操作，不能把宿主 3306 当容器回环。更新失败恢复原应用组合，不重建业务库 | 宿主 uv 默认配置可能指向另一套 database-only。不可据此探测 Dev，也不自动把 mysql 改成 localhost。仅在已授权的原私网、目标和配套环境可确认时维护。失败恢复完整原源码与镜像组合，不接管其他引擎或新建卷 |

**升级与回退顺序**　明确实际客户端、停写并排空，保存原应用包和私有配置，取得与起点匹配的备份及隔离恢复证据。执行维护并复核结构、版本、关键历史摘要及触发器。收回临时权限后另获准才恢复应用、只读抽查并放写。MySQL DDL 可能隐式提交，失败时保留现场并停写。无新增写入时另批恢复到独立目标，核对后再切回兼容版本。有新写入或结果未知时先冻结、核对增量并另审修复。禁止覆盖原库或以回退应用代替数据恢复。

## 五、实施边界与验收

### A　统一入口和定向离线验收

若批准 ARCH-PW-036 r4 A，Development 可新增 `platform-world/deployment/db.mjs`、`db.sh`、`db.ps1` 及 deployment/tests 内对应离线测试。后端仅可改 `platform-world/backend-python/` 的 main.py、scripts/maintenance 下的 db.py、维护专用 TLS 连接与权限判断、相关入口和直接配套的无库测试，按需调整 settings.py 的维护分派及目标解析。限同步 backend-python 双语 README、PW docs 下 python-typescript-development / operations、deployment 双语 README 与相关操作页，结构变化时同步 CODE_INDEX.md。部署器走兼容入口，本版不改既有部署脚本、Compose、真实配置、历史 revision、数据库结构定义、C#、业务 API、前端、网络或基础设施。禁止动现有实例、发布或推送。

| 验收项 | 最小证据 |
| --- | --- |
| AC01 配置与分派 | 合成配置证明新入口无需 PW 或手输 UUID，角色覆盖只在维护进程有效。测试库、映射冲突、错实例、无确认拒绝。日常启动路径不调维护 |
| AC02 空库 | 模拟连接及迁移调用证明验空后才生成必要参数、顺序及输出正确。非空、锁忙、证据不可写和中断不继续，Windows 完整 init 未放行时首条 DDL 前拒绝 |
| AC03 存量 | 合成前驱、已完成、旧版及异常状态验证只允许指定一步或无操作。断言无空库确认、无账号变更、无自动重试，停写或备份不足不执行 |
| AC04 兼容与交付 | 定向核对旧 schema 调用、管理员同名与 reset 风险、跨平台命令及文档链接。交付一份从选库到回退的中英文操作说明，列清实施与实测边界 |
| AC05 跨平台 | 模拟子进程，核对四动作、薄入口转发、固定工作目录、帮助零副作用、退出码、五项独立可用、uv / 环境缺失和端口映射。直接 Python 入口不依赖 Node，四动作均不自动调用 Docker、WSL 或备用解释器。检查口令不泄漏，不启动容器 |
| AC06 日常免读 | 结合实际注册调用链与假连接 SQL 记录，定向覆盖启动和登录、普通读写、实绩上报、PLC 采集写入、新 status、首装账号和升级无操作。断言无实例 UUID 读取。另核对迁移内部兼容、旧显式采用探针未被绕过，不做业务全量回归 |
| AC07 旧现场 | 用合成文件和导入替身复核 Win11 已到目标的无操作、versions 零改动、方德旧镜像仅挂新 settings 和 app.env 时的导入、main:app 与原 schema 输出。核对私网目标和宿主配置不混用，不模拟整套部署或重跑恢复矩阵 |
| AC08 Windows 边界 | 无库替身验证 Win10、Win11、Server 的动作分派，非完整链不受 POSIX 文件检查误阻。完整链必须先拒绝，输出独立运维机方案。不得把模拟通过写成 NTFS 持久性或 Windows 实机通过 |
| AC09 Mac 远程 | 无网络握手替身覆盖可信域名和 IP、未知 CA、名称不符、服务器不声明 TLS 时零认证信息发送及无明文降级。核对四动作、切换凭据及迁移复用同一策略。分机示例中 Mac 无需 API 口令、收权后改由获准身份复核、Web 无库密钥，非预期回环和容器内网不自动改写 |
| AC10 权限 | 合成授权覆盖顺序变化、额外单库权、单库 ALL 的历史阻断、字面下划线、通配与角色歧义、跨库、缺权和转授权。核对收权提示与三触发器定义者保留项，旧 schema 及外置库调用不放宽 |

A 仅允许离线静态检查、定向无库模拟和文档核对。不得启动服务、执行 Docker、读取真实配置或连接数据库。真实远程 TLS 与分机联通、实际 DDL、权限回收、证据持久性和各系统运行效果需另批隔离验证，离线通过不能作为现场放行。验证资源仅放 `.local/ARCH-PW-036/`，交接列明保留及清退情况。

### B　后置另审，Windows 本机离线完整初始化

需另批 ARCH-PW-036 r4 B，指明隔离 Windows 环境、测试目录及故障演练范围，含 B2 时还要指明临时 MySQL。仅允许改后端 scripts/maintenance 下的 NTFS 证据适配和 init 分派、对应测试、上述双语操作页与必要代码索引。仅批 B1 时限适配候选和文件测试，不改 init 分派。沿用原依赖和历史文件。仅在本任务专属目录使用合成数据、隔离回环端口和全新临时库，不使用现有服务、站点或凭据。

- **B1 文件能力先验。** 若近期以 Windows 新装为主，可先单独批准 B1，仅在隔离 Windows 本地 NTFS 上验证第三节方案，不连库。拒绝错误 ACL、路径替换、既有目标与覆盖竞争。验证发布前后中断时原证据不被覆盖，成功发布后重启能按原身份及内容读回。须提供持久化机制依据和获批的隔离故障恢复记录，普通进程结束或正常重启不足以证明异常掉电安全。无法证明即停，维持 A 的拒绝。
- **B2 全链与启用。** A、B1 通过且另获 B 全阶段或 B2 授权后，选一个明确 Windows 构建和本地 NTFS，用预备好的 uv、Python、锁定依赖和独立原生 MySQL 8.4.6，在断外网、无容器环境按五项连接配置执行一次 status → init → 收权 → status。核实原脚本实际读取 B1 格式的本轮证据、40 步到目标、关键结构及三个采集触发器、定义者权限和重复 init 被拒。仅通过的组合经独立 QA 和 Owner 验收后可列入支持范围，不外推至其他 Windows 版本。
- **单机交付及失败。** 同组合新机另获现场授权后，运维人员离线备齐同版源码、解释器、依赖和空库，沿用本机回环地址和同一 init，随后按需创建管理员。预检失败不写库。中途失败停写、收权、保留证据和最后完成步骤，回退到 A 的拒绝行为，不自动复跑。隔离资源按登记验收后定向清退。不得自动删除或恢复现场库。

## 六、决策与交接

Human Owner 本轮仅批准 **ARCH-PW-036 r4 A**，优先 Mac 源码远程维护、按目标和动作校验授权及分机指南。B1/B2 后置，A 不授权 Windows 原生完整初始化、真实接入、切换或迁移。

r1 为 Python 双命令初稿，r2 加入统一脚本及免读 UUID，r3 转向 uv 原生优先和 Windows 分阶段验证，均未批准。r4 依据 Owner 新指示调整标准场景及权限边界。本次批准限 A，Windows 原生完整初始化 B1/B2 暂缓且未批准。

Human Owner 批准原文

> 可以，那就批准 ARCH-PW-036 r4 A，按你的建议推进，控制好测试范围，只做离线验证，保持现有部署兼容，现有数据库和部署实例不要动，Windows 原生完整初始化暂缓，完成后提交独立 QA。

现交 Development 使用 backend-arch、backend-script-tooling，统一脚本结合 project-tooling，按 project-governance 建立 tasks.md 并记录自检。交接后 fresh-context Verification 独立建立 checklist.md，终验归 Human Owner。真实迁移、恢复和切换分别另批。

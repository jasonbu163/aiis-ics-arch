Task ID: ARCH-PW-013
Revision: r4
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner → Development，按 ARCH-PW-013 r4 实施，仅限定向离线验证。现有 database-only 不动，不执行迁移或切换。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 源码业务入口按配置连接本机或外置数据库
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-011

# C# 源码业务入口按配置选择数据库

**r4 建议只放开数据库目标。** 和 [Python](../../backend-python/settings.py)、[Prod](../../backend-csharp/Configuration/RuntimeStartup.cs) 一样，从配置读取一个数据库地址和端口。外置库必须核实服务器身份。源码 API 仍只监听 `127.0.0.1:18108`。不改变登录、模块、读写模式或存储选择。

## r4 已批差异

r4 由本节和下方 r3 §1–4 共同定义。本节替换 §1 的仅回环目标与 TLS 规则、§4 AC01 中一律拒绝远端的要求，并增补一个文件。其余范围与验收沿用。下文“本机”指在 Mac 运行的源码业务进程，数据库可在外部。r3 §3 仅约束实际涉及 011 的接入，使用外置库无需参与本地迁移。

| 原配置中的数据库目标 | r4 连接规则 |
| --- | --- |
| 精确字面值 `127.0.0.1` | 保留原 TLS Required 和非空套件检查，无需 CA 配置。仅适用受信本机，不验证对端身份。 |
| 单个规范 IPv4 或 DNS 主机名，例如 `192.0.2.10`、`db.example.test` | 使用 VerifyFull 和明确指定的可信 CA。IP 必须与证书 IP SAN 匹配，域名必须与 DNS SAN 匹配。以配置的目标验证，不能把域名改成解析所得 IP。 |

1. **配置。** 两个源码启动入口继续使用[专属 User Secrets](../../backend-csharp/Configuration/SharedDevStartup.cs) 的 `SharedDev:ConnectionString` 五字段。Server 仅填主机，Port 显式填 1–65535。拒绝空值、多主机、URL、附带端口、通配或未指定地址、非规范数字 IP、重复字段和连接串内的 TLS 覆盖。仅精确回环字面值可走兼容路径。`localhost`、解析到回环的域名及其他合法 IPv4 均不得降级。首版与现有 Prod 地址范围对齐，IPv6 字面值暂拒绝。[锁定驱动 MySql.Data 26.10.0](../../backend-csharp/packages.lock.json) 对 IPv6 和仅有 AAAA 记录的目标未实证，不能承诺可用。
2. **信任。** 仅源码业务入口的非兼容目标新增必填 `SharedDev:SslCaPath`，由同一专属 Secrets 给出仓外受信 CA PEM 的绝对路径，沿用[私有文件检查](../../backend-csharp/Configuration/LocalPrivateFile.cs)。精确回环旧配置不加字段，若提供该字段也须 VerifyFull，不能静默忽略。禁止环境或命令行拼接、自动下载或信任首次连接证书。文件缺失、无效、证书链或名称校验失败均拒绝，不跳过、不降级、不换库。只记录脱敏错误。
3. **隔离。** [SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 目前在 `ca != null` 时解析 Runtime 账号并设置 source。源码 CA 用独立参数传入，仅选择驱动的 SslCa 与 VerifyFull，不设置 source，不触发 Runtime 授权分支。原生与旧管道仍为 `LocalBusinessDevelopment`，保留一个应用账号、每连接库名及 UUID 核对、默认只读和日常显式启动。Prod、其他隔离入口和 API 地址不改。不加存储模式、证书管理工具或依赖。
4. **批准后实施。** §4 原白名单仅增加 `platform-world/backend-csharp/Configuration/SharedDevStartup.cs`，复用原连接类、测试文件与双语 README。保留正式树中 r3 的八个实现与测试文件改动，批准后核差异，沿用符合 r4 的预检、公共表与模块工作，调整目标及相关断言。[tasks.md](tasks.md) 仍是 r3 过程记录，不代表交接、测试或 QA 结论。
5. **AC01 变更。** 在原定向无库用例中，以合成配置核原回环、外置 IPv4 和 DNS 的主机、端口、TLS、CA 以及源码身份。覆盖伪回环、多目标、缺 CA、错误配置和模拟握手失败不回退。保留 r3 其他 AC01 及 AC02–03，不跑全矩阵、不发 DNS 或网络请求。离线只证明配置和拒绝路径。真实接入须另批核驱动握手、信任链、证书有效期与 SAN 正反例、网络可达性、实际账号权限和实例绑定。不能证明证书校验符合要求时不接入。

**审批历史。** Owner 要求先审方案。r3 AC01 与新增外置目标冲突，已暂停。r3 的批准不延续到 r4，现有 database-only 不动，不执行迁移或切换。r3 已批版 SHA-256 为 `f2821bfeb3fa180f7ef2935156c2915ff401398c72f1fb0c4436707ed91f2497`。
**r4 范围批准。** Human Owner 已明确批准 r4，批准前草稿 SHA-256 为 `54ce913c37e432b73adc9d36bb511b8b85acc29dbcf71ba51c111264df28da6c`。

Human Owner 原话「可以，那你直接通知一下总部署会话吧。批准 ARCH-PW-013 r4，按你的建议推进，控制测试范围，只做离线验证。C# Prod 的校验简化和部署脚本通用化让 PM 单独出后续调整方案，Linux 部署前再处理，不要阻塞 Mac 的数据库迁移。现有的 database-only 先不要动，暂不执行迁移。」

C# Prod 校验简化和部署脚本通用化由 PM 另行规划，均不纳入本次批准范围，也不作为 Mac 数据库迁移前置条件。

---

# r3 已批历史正文及审批记录

**建议启动只核连接和公共身份表，业务依赖由实际使用的路径判断。** 沿用 Mac 源码 `LocalBusinessDevelopment` 的启动命令、现有配置和一个应用账号。存储方式对应用透明。相比 r2，取消启动时的全库对象禁令、全量列清单和采集预查，允许兼容的结构变化和角色授权，按读写模式核服务器状态。

## 1. 普通连接

Python 按[配置](../../backend-python/settings.py)生成 MySQL URL，[引擎](../../backend-python/database/engine.py)使用连接池和存活探测，未在此统一审核授权、表结构或 UUID。[观测](../../backend-python/app/equipment_observation/services/guard.py)按目标核实例和库名，[维护工具](../../backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py)另核身份与授权。C# 沿用这一分工。因[用户绑定](../../backend-csharp/app/User/SharedAccounts.cs)含实例与库名，C# 重连仍需防止同名错库。

| [本机连接](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) | r3 处理 |
| --- | --- |
| 目标和身份 | 沿用[专属配置](../../backend-csharp/Configuration/SharedDevStartup.cs)及五字段连接串，端口按配置取 1–65535，兼容 3307。TLS Required 不验证服务端身份，仍限 127.0.0.1。每次开连接核加密套件非空、实际库名与配置一致、实际 UUID 与配置 ServerUuid 均非空且相同。登录和实际授权用户名均须匹配配置的非 root 账号。失败拒绝，不自学习、不切库。 |
| 授权 | 延续 r2，去掉固定 Host 为 %、单库 ALL 及两处 SHOW GRANTS。再取消 CURRENT_ROLE 必须 NONE 和 partial_revokes 必须 0，授权实现形式不能证明业务权限。保留应用动作与 MySQL 实际授权双重约束。 |
| 只读与事务 | 不要求全局 read_only 和 super_read_only 一律关闭。只读服务可连只读实例。日常模式遇实例只读时拒绝进入可写状态，重连同样检查，绝不改服务器开关。保留严格模式、上海 +08:00 及实际偏移、autocommit=1 和会话 transaction_read_only 核对，避免截断、时间错位或隐式事务。 |
| 入口 | 裸 `dotnet run` 保持只读，仍须交互式 `--local-mode=daily` 才能写。两种启动预检都用只读事务并回滚。登录、令牌、路由和业务动作策略不变。拒绝写入即报错，不提权、不重试未知结果。 |

## 2. 启动与模块边界

[原生和旧管道](../../backend-csharp/Program.cs)的本机服务进程均在监听前预检一次。[旧启动器](../../backend-csharp/scripts/local_business.py)的独立 `--local-check=true` 进程只查一次即退出，不能替代服务自身检查。[脚本](../../backend-csharp/scripts/local_preflight.py)和 [C# 预检](../../backend-csharp/Configuration/LocalQuerySettings.cs)同步使用 `target_schema_catalog_ok`，仅代表公共检查与目录通过。保留目录不可用的返回码 4。

**公共身份表不兼容才阻止整个服务启动。** [SharedSchema](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs) 的本机检查只核 users 和 token_blacklist，不在普通连接重复扫表。保留实际读取字段的类型、可空性、比较语义、InnoDB、单列 id 主键及 username、token 各自完整单列唯一性。索引按列与约束判断，允许等效改名和普通附加索引。日常模式还核自增、写入字段及省略列的默认行为。新增可空备注列可通过。缺 password、唯一性仅覆盖前缀或变为复合键均拒绝。新加必填无默认且写入未提供的列阻止受影响的日常启动，不阻止纯读取。其他隔离入口和 Runtime 保持原检查。

**业务依赖失败只影响相关操作。** 删除通用启动对 [51 表、507 列](../../backend-csharp/read-columns.txt)的整体比对、六次采集检查及全库视图、例程、事件和触发器禁令。保留清单文件及 Runtime 用法。不另建依赖框架，不增加逐请求全库扫描或全库 revision 门槛。

- [本机输入](../../backend-csharp/Configuration/LocalBusinessInput.cs)默认装配采集、排班、维护等模块，[TaskModules](../../backend-csharp/Configuration/TaskModules.cs)还强制装配观测与能源。装配并不证明已经采用或有可用目录。未装配路径不查。[排班](../../backend-csharp/app/Scheduling/ModuleManifest.cs)和[采集](../../backend-csharp/app/Acquisition/Endpoint.cs)沿用 Adopted 判断。未采用时拒绝该路径，采集采用后在请求事务内复用 [FactStore.Verify](../../backend-csharp/app/Acquisition/FactStore.cs)。与 Python [read_target_now](../../backend-python/app/plc_facts/crud/sync_v2_maintenance.py) 按 `_READS[operation]` 核结构一致，例如历史选项只依赖历史表。观测目录缺失或 schema、serverUuid 错绑时依赖查询不可用，不得误用其他目标。
- [维护日志](../../backend-csharp/app/Maintenance/RecordService.cs)确有增删改，[读取](../../backend-csharp/app/Maintenance/RecordStore.cs)还用 SELECT *。仅本机实际访问日志记录时在原事务核所用列，避免漏列被当作空值。仅查询该表及相关约束，检查报错时拒绝该操作。写前若无法确认 InnoDB，或发现可能引发额外写入的级联或触发器，拒绝该写。普通外键冲突沿用原错误处理。其他台账和字段配置不受影响。低权限查询成功但未见触发器，不能证明其不存在，也不单凭不可见阻断、扩权或新增配置。完整对象由 011 的 DBA 在接入前独立核实。
- 其他路径复用现有模块校验和实际 SQL 错误处理，不新增全局探测。启动成功不能证明所有功能、写权限或对象均已核实。结构与权限漂移可能到使用时才暴露。计划内变更先停写，按需复核有效权限和相关对象，重启预检并确认受影响路径后再放行。

## 3. 与 011 的关系

按 [011 r5 §10.2](../ARCH-PW-011-mac-database-only-bind-migration/spec.md#keep-name-review)、[选库澄清](../ARCH-PW-011-mac-database-only-bind-migration/tasks.md#r5-config-selection)和 [QA11](../ARCH-PW-011-mac-database-only-bind-migration/checklist.md#r5-config-qa)，源码与 Prod 各自按配置选库，有外置库用外置库，无外置才显式选本地。只有实际依赖该库的 C# 接入才需此适配。Prod 共库、改网和联调均非前置。Docker Dev 内置库不变。

旧宽权账号仍可能连接，应用不再审出超额授权。新目标接入前由 DBA 核限定来源及含角色的单库有效权限，只读给 SELECT，日常按需补 INSERT、UPDATE、DELETE，不授 DDL 或转授权。另批迁移窗口核停写与隔离、源和目标身份、原库名、完整对象、三个触发器定义及定义者有效权限。保留旧卷和配置，人工将已核新 UUID 填入原字段并更新适用模块绑定，重启后重新登录。失败先停，仅确认无新写入并另获授权才核原实例、恢复旧绑定并重新登录。已有新写入或结果未知须冻结对账，禁止回退覆盖。

## 4. 批准后仅限离线改造

Development 按 `backend-arch` 适用规则与项目 .NET 工具链执行。白名单限 `platform-world/backend-csharp/` 下 `Infrastructure/Persistence/{SharedDatabase,SharedSchema}.cs`、`Configuration/LocalQuerySettings.cs`、`Program.cs`、`app/Maintenance/{RecordService,RecordStore}.cs`、`scripts/local_preflight.py`、`tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs`、双语 README。任务记录按角色另行维护。

| 验收项 | 合成配置、模拟响应与静态核对 |
| --- | --- |
| AC01 连接 | 两种入口和独立检查次数、输出一致。原端口与其他有效回环端口、角色授权和只读实例可按模式使用。远端、错用户、重连错实例、无 TLS、时间或事务异常均拒绝。默认只读和日常预检只读回滚不变。 |
| AC02 公共表 | 覆盖第 2 节增列、改名、唯一性和缺列正反例。普通连接不复扫结构，本机不查授权文本。Runtime 及其他入口不放宽。 |
| AC03 模块 | 无关对象、未采用采集、缺非必需表均不阻塞启动。核历史选项、观测错绑、日志读写缺列和级联风险的失败范围，其他模块可独立使用。 |

批准后建 tasks.md，定向编译、无库测试、文档及差异检查后交 fresh-context Verification 独立建 checklist.md，再交 Human Owner 验收。禁止真实配置、现有 database-only、联网、Docker、启服务、连库、授权、迁移、切换、部署或推送。离线通过不证明现场可用。

修订记录：r1 的存储专用配置提议和 r2 的通用启动检查均未批准、未实施。r3 取代前两稿，已获 Human Owner 范围批准。

- r1 SHA-256 `de1bc1c7d3a2053be7f29b12531852506acc8a796e81691e16cc4596be26c861`
- r2 SHA-256 `bcf62840a154acdb3d7040d6418a79eb77b4f790ad87da86d1074d078bef8530`
- r3 批准前草稿 SHA-256 `b04e463978fd00c0c1574956a6035ab1053dfd6c15e3468292888a892cfb72a1`

Human Owner 批准原话「批准 ARCH-PW-013 r3，按你的建议推进，控制测试范围，只做离线验证。现有的 database-only 不要动，暂不执行迁移。」

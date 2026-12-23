Task ID: ARCH-BE-025
Revision: r4
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 批准 r4 C1.1 并确认网络及输入来源。C1.2、C2 和常驻接入未批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# SharedDev 本人短时只读认证诊断
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-018, ARCH-BE-022, ARCH-BE-023, ARCH-BE-024

# r4 C1.1 仅调整只读预检的输入方式

[上次交接](tasks.md)停在 `waiting_confirmation`，当时未连库。Owner 要求代填并说明字段来源。下列批准与事实确认可在会话一次完成，工具不能代为确认。

> 建议回复「批准 ARCH-BE-025 r4 C1.1。我确认当前网络可信，接受 3307 的 IPv4、IPv6 通配绑定可能对外暴露的风险。Python 现用本机 database-only，以下四项来自 platform-world/backend-python/.env，无进程覆盖。允许取消旧等待并在本机代填这四项，执行一次只读预检。遇权限问题先停报，不读密码、不建号改权、不写库。」

1. 批准并确认后，Development 先核对 r3 本轮进程、脚本指纹和等待状态，仅取消仍在等待的旧预检，确认退出、未连库且无并发。不得向旧 Terminal 输入 YES、使用剪贴板、移除防重放标记后重跑或操作其他进程。若状态已推进或无法确认，立即停报。
2. 仅本次允许私有进程从仓根 `platform-world/backend-python/.env` 定向解析四个唯一字面值。`MYSQL_HOST`、`MYSQL_PORT` 仅核对固定回环目标 `127.0.0.1:3307`，`MYSQL_DATABASE` 提供库名，`MYSQL_USER` 提供同名候选账号。缺失、重复、歧义、非固定目标或标识不合规即停。不得 source、插值、加载整套配置、取密码或其他字段。仅在私有内存代入原管理通道只读初筛，禁止通过命令行、环境、日志、输出或文件传递或保存原值。不生成或修改应用配置。
3. 初筛异常或超权立即停报。通过初筛仍须按 r3 核实实际匹配身份与完整权限。需要应用密码时，仅由本人在本机私下无回显输入，不从文件读取。不能完成则列明缺口，不推断可复用。
4. 其余全部沿用下附 r3 C1.1 的目标、管理通道、权限判据、验收、角色与排除项。新单次辅助限仓根 `.local/ARCH-BE-025/r4/c11/`，旧资源按 r3 记录定向收尾。Development 在 [tasks.md](tasks.md) 保留历史并记录取消、防重放、四项校验、脱敏结果及清退。向 Owner 说明上述来源和用途，区分初筛与完整核验。交接后独立 Verification 仅在 [checklist.md](checklist.md) 复核，不读取真实配置或连库。C1.2、C2 另批。

## 附录 · r3 已批准 C1.1 全文及 r2、r1 历史

下一个 Task ID 至文件末尾原始字节 SHA-256 为 `e7eea4fc1f2bf01b6fc2820787f93afb7630c125ace2e4cf4cc04fe09747bad6`。输入方式与单次执行安排以上文为准。

Task ID: ARCH-BE-025
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 仅批准 r3 C1.1，交 Development 只读预检。遇权限问题先停报。C1.2、C2 及常驻接入未批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# SharedDev 本人短时只读认证诊断
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-018, ARCH-BE-022, ARCH-BE-023, ARCH-BE-024

# r3 开发库账号复用与本人只读认证

开发环境可共用现有 MySQL 业务库、表和经核实的 Python 应用账号，不要求另建只读账号。数据库账号用于连接，登录身份仅限 Owner 本人。两端配置、签名与会话独立，切换需重新登录。生产仍建议分账号。

[r1 A+B 已终验](checklist.md)。[r2 C1.1 记录](tasks.md)为 `dev_blocked`，当时没有找到直接同时获两表 SELECT 的专用账号，未查全间接授权，也未批准 C1.2。r1 曾记录 Python 账号有 DDL 广权，若仍存在则不能通过本稿。Owner 转达的纠正方向仅用于起草，两个阶段均须新批准。[026 r2](../ARCH-BE-026-csharp-task-fields-plan/spec.md) A+B 继续使用各自隔离库和分账号，本稿不改变该任务。

## r3 范围批准记录

Human Owner 仅批准 ARCH-BE-025 r3 C1.1。送审稿 SHA-256 为 `0a535f5a523b89d67a289f9441c23643998b820eba6c702c4a8939412f3710b1`。PM 代录与本任务有关的原话如下。

> 批准 ARCH-BE-025 r3 C1.1，只读核对现有 Python 应用账号、dev 数据库目标、认证表结构和完整权限。遇到权限问题先告诉我，不建号、不改授权、不写库。

## C1.1 仅核对目标和现有账号

建议批准句「批准 ARCH-BE-025 r3 C1.1，允许 Development 通过既有本机管理通道和本人私下提供的 Python 应用账号，只读核对 3307 目标、认证表元数据、实际身份和完整权限。遇缺口停报，不查业务行、不建号改权、不写库、不启动 C# 服务。」

1. 沿用下附 r2 C1.1 第 1 条的管理通道和保密限制。Owner/DBA 私下确认现用 Python 目标和账号来源。仅定向核对本机 database-only 服务、端口映射、库名及非零实例 UUID。r2 观察到 IPv4/IPv6 通配映射，须由 Owner 确认当前网络可信及暴露风险可接受，不能声称独占回环。比对管理通道与应用连接目标，核对严格模式、会话时区及偏移、TLS、触发器和 [SharedSchema](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs) 全部列与唯一索引，逐项验证四个单列唯一键，不沿用 r2 汇总推断。无触发器且结构匹配才通过。
2. 先经管理通道限定查询候选同名主体及关联角色的授权元数据，排除 root、管理账号和明显超权。仅由本人在本机私有无回显提示输入连接所需值，辅助程序用与正式服务相同的宿主回环 TCP 路径、驱动及 TLS Required 连接 `127.0.0.1:3307`，核实加密、完整 `USER()` 来源、`CURRENT_USER()` 匹配的 user@host、`CURRENT_ROLE()` 与自身授权。不得用容器内管理连接推断应用匹配项。只读事务后回滚，允许连接级时区设置和回读。无可信通道、无法区分同名来源或目标不一致即停。
3. 对实际匹配主体交叉核对直接授权、默认/当前/强制角色、登录自动激活设置、全部可启用角色及递归继承，区分当前有效和潜在权限。覆盖全局静态及动态、库、表、列、例程、通配范围、部分撤销、代理、转授权及角色管理。仅查权限字段，不读认证材料，不通过写操作试权。权限不可见、角色链不全或范围无法确定均不通过。

| 判定 | 验收要求 |
| --- | --- |
| 可复用 | 非 root、非管理应用账号。当前无需手动启用角色即可完整 SELECT `users` 和 `token_blacklist` 并看见所需结构。允许 USAGE，以及仅该业务库内既有 SELECT、INSERT、UPDATE、DELETE。分别记录两认证表可写性及库内其他 DML 类别，均不授权本轮执行 |
| 停报 | 包括潜在权限在内，任何超出上述范围的授权，如全局实权、跨库访问、DDL、临时表、触发器、事件、例程执行、FILE、管理、代理、GRANT OPTION 或 ADMIN OPTION。账号或密码不满足现有连接约束也停报，不截断或改密 |

仅交付脱敏判定和缺口。未通过记 `dev_blocked`，关闭连接交 Owner/DBA，禁止换用管理身份。通过后也须停止，待独立审查与 Owner 终验。不得把预检连接延伸为服务接入。

## C1.2 另批一次本人诊断

建议批准句「批准 ARCH-BE-025 r3 C1.2，接受已核实账号现有权限下的应用层只读限制，允许复核 C1.1 和隔离构建。本人本机确认后，仅启动一次最长 10 分钟的回环认证诊断，完成即清退，不调用退出、不写库、不切前端。」

1. 仅在 C1.1 终验后执行。先按 C1.1 同一边界重新核对目标、来源与授权，Owner 确认与上轮一致、窗口内无授权或身份恢复变更。沿用下附 r2 C1.2 第 4、5 条的构建、本人交互、配置和计时约束，将专用账号替换为本轮核准账号。仅用五字段连接串，库名和账号限 ASCII 字母数字及下划线，分别 1–64、1–32 字符，密码非空白且不含分号。不得复制或读取 Python .env、使用日常 secrets 或共享会话。
2. 核对正式树与构建副本指纹、启动参数和实际配置来源。显式设 `Modules:User:Enabled=true`、Store 为 `SharedDev`，`Modules:Plan:Enabled`、`Modules:Task:Enabled`、`Modules:PlanWorkflow:Enabled` 全为 false，旧连接与签名留空。仅临时 User Secrets 设置 `SharedDev:Isolation=None` 和 `SharedDev:AllowLogoutInsert=false`。[模块注册](../../backend-csharp/Configuration/TaskModules.cs)与[启动检查](../../backend-csharp/Configuration/SharedDevStartup.cs)须共同满足，禁止使用 026 隔离选项。核对唯一回环监听及 GET /openapi/v1.json 仅有 health 与四项认证操作。退出路由仍存在，禁止调用。
3. [每次打开连接](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)核对加密、库、UUID、两种账号名、严格模式、上海会话与结构。代码截取 @ 前用户名，不核对完整主机、角色或授权。预检仅证明当时的匹配。TLS Required 不验主机。**可写账号下只限制应用行为，数据库仍允许写入。** 辅助连接只读事务不覆盖服务连接。若要求数据库强制只读或逐连接完整授权证明，停止另审。
4. 本机辅助程序仅按下附 r2 第 6 条前三行依次发送 POST login、GET me、POST refresh、GET me，均须 200，身份、权限、时间和新票符合原判据。禁止第 4 行及其他认证请求。逐笔比对客户端与服务端请求方法、路径、状态和次数。复核[认证读路径](../../backend-csharp/app/User/SharedAccounts.cs)仅本人查询、撤销表存在性和本次 jti 查询，Revoke 在写事务前受开关阻断。核对无退出请求、无 `shared_revocation_committed`、无业务路由或异常流量。保留源码分支、配置来源、路由及请求对照的脱敏断言。该证据仅支持本轮应用路径只读，不能凭日志缺项证明全库零变化。发现偏差或疑似写入立即停止报告，不自行补偿。

## 两阶段交接和排除项

PM 仅本文件。批准后 Development 仅更新 [tasks.md](tasks.md)，各阶段私有辅助、副本、日志及隔离 HOME 限仓根 `.local/ARCH-BE-025/r3/c11/` 或 `c12/`。两阶段均沿用下附 r2 第 7 条的即时清退与脱敏要求，交接前核对资源回收。每阶段独立交接后 fresh-context Verification 仅更新 [checklist.md](checklist.md)，按 r2 第 8 条审查对应源码、脱敏证据与限制，不接触秘密、不重连。保留历史，缺证阻塞，不符失败。Development 与 Verification 使用 aiis、project-governance、backend-arch、interface-lineage-audit。QA 通过后分别交 Owner 终验。

不授权常驻接入、真实配置修改、建号改权、C2 退出写入、业务读写、修复、复跑、迁移、前端切换、生产、部署或发布，均另批。C2 前仍须查清历史时间和外部清理。共享结构仅由获批 Python Alembic 维护。每笔业务只经一个后端提交一次，禁双写、失败换端补写和结果未知自动重试。

## 附录 · r2 已批准 C1.1 全文及 r1 历史

下一个 Task ID 至文件末尾原始字节 SHA-256 为 `61c0a77b80916de9f2535facbcbc0bb1781debd0db7effdd615caf6d990acf1f`。仅上文明确引用的条款适用于 r3，冲突以上文为准。历史批准不延续。

Task ID: ARCH-BE-025
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 仅批准 ARCH-BE-025 r2 C1.1，交 Development 只读预检。无合适账号先报告并停止。C1.2、C2 和 ARCH-BE-026 未批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# SharedDev 本人短时只读认证诊断
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-018, ARCH-BE-022, ARCH-BE-023, ARCH-BE-024

# C1 仅验证本人能否用现有 dev 账号登录 C#

r1 A+B 已于 2026-12-22 [终验](checklist.md)，[开发记录](tasks.md)和下方 r1 原文保留，不重开。r2 只验证现有 FastEndpoints 认证入口在本机既定 MySQL 上能否只读使用。结果限本次实例、本人及诊断窗口，不能据此切换前端、推断其他账号可用或宣称 Python 接口已全面对齐。

## r2 范围批准记录

Human Owner 仅批准 ARCH-BE-025 r2 C1.1。送审稿 SHA-256 为 `3708b7213660685fb9ccc342151b7770be9822cc404454d4692874436ebec129`。PM 代录原话如下。

> 批准 ARCH-BE-025 r2 C1.1，只读核对现有 dev 数据库、认证表结构和账号权限。没有合适的只读账号先告诉我，不建号、不修改授权、不写库。

## C1.1 独立批准 · 只读预检

**建议批准句**「批准 ARCH-BE-025 r2 C1.1，允许 Development 经本机 database-only 既有管理通道，仅只读核对 3307 目标、两表元数据与现有专用账号权限。无合适账号即停，不建号、不改授权、不启动 C#。」

1. 批准后 Development 自动核对既定容器运行状态与回环端口映射，仅经 Owner 批准的既有本机管理通道核对 `127.0.0.1:3307` 对应库、实例 UUID、严格模式、时区、TLS 能力及两表结构、索引、排序规则和触发器元数据。与可信既有目标依据交叉确认。仅允许定向状态和端口查询、限定只读 SQL。仅允许容器内既有 mysql 客户端在私有进程中使用已注入的管理凭据原地认证，无此管理通道即停。禁止导出、打印凭据或传入宿主机、命令行参数，禁止自行查找密码、读取其他环境设置、真实 .env、日志、账号认证材料或业务行。禁止全量 inspect、启停容器、试密码和写操作试权。
2. 从授权元数据筛选既有专用账号，仅在本机私有进程内核对候选授权主机、直接权限、继承和可启用角色。仅目标库 `users`、`token_blacklist` 两表 SELECT，可有无附加权限的 USAGE。禁止其他表、库级或全局读、写、DDL、管理或转授权。不得输出原始账号、授权文本或秘密。管理账号、Python 应用账号及隔离账号均不得用于 C#。
3. **C1.1 验收**为脱敏记录目标和结构是否匹配、是否有获确认的专用最小权限账号及依据。无通道、无合适账号、来源不明、授权超限或无法核实时记 `dev_blocked`，停交 Owner/DBA 补核。建号、授权、改密和真实配置修改均另批。通过也只交预检结论，关闭连接，不启动诊断。当前偏移不能证明历史时间，Python 和外部清理是否可能提前删除撤销记录可记未知，留到 C2 启写前解决。

## C1.2 另行批准 · 本人短时诊断

**建议批准句**「批准 ARCH-BE-025 r2 C1.2，允许 Development 隔离构建和准备本机私有交互工具。由我在本机确认开始后，仅对本人执行一次最长 10 分钟的只读诊断并即时清退，不写库、不切 JS。」

4. C1.1 通过并单独获批后，Development 在仓根 `.local/ARCH-BE-025/c1/` 准备私有 HOME、DOTNET_CLI_HOME、日志目录及一次性交互工具。按[工程说明](../../backend-csharp/README.zh-CN.md)用固定 SDK 和锁构建与正式树一致的副本，排除个人设置、.env 和既有产物。确认 18108 空闲、可信回环、本人创建时间按上海保存、权限基线及窗口内无身份恢复或重建。无法确认即停。

   Owner 仅在本机私有提示中确认必要事实和开始窗口，无回显输入必要凭据，不编辑配置、不手发 HTTP、不向会话传值。辅助进程复核 C1.1 目标，用专用账号加密连接核对完整 `CURRENT_USER()` 授权主机、`USER()` 来源、`CURRENT_ROLE()` 和自身授权，错配即停。自动生成 JSON 经匿名管道交给副本内 `dotnet user-secrets set --project AIIS.Backend.Api.csproj`。User Secrets 为明文，仅写临时 HOME，私有目录 0700、秘密文件 0600。本人登录密码仅留内存。禁用命令行传密、回显、同步和持久化日常配置。无法安全交互即停。

| 配置位置 | 必填值或核对方法 |
| --- | --- |
| 子进程 | `DOTNET_ENVIRONMENT=Development`、`ASPNETCORE_ENVIRONMENT=Development`、`URLS=http://127.0.0.1:18108`。仅可信回环，不经代理 |
| 临时 User Secrets | `Modules:User:Enabled=true`、`Modules:User:Store=SharedDev`、`Modules:Plan:Enabled=false`。按已核对的 Python 许可设置 `Auth:PermissionMode` 为 `legacy` 或 `actions`，核对 `Auth:SupervisorPermissionsJson`、`Auth:OperatorPermissionsJson`。旧 UserDatabase 及 Auth 签名留空 |
| 仅临时 User Secrets 的 SharedDev 节 | `Isolation=None`、`AllowLogoutInsert=false`。ConnectionString 仅 `Server=127.0.0.1;Port=3307;Database=<库>;User ID=<专用只读账号>;Password=<不含分号的密码>`。Database、Account 与串一致，ServerUuid 为预先核准的非空 D 格式 UUID。SigningKeyBase64、BindingKeyBase64 各自新生成独立随机至少 32 字节再 Base64 编码，绝不复用。禁用其他来源覆盖 |

5. Development 在本人确认后受控启动唯一诊断实例，从启动起计时，最迟 10 分钟自动停止。副本根执行 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`，核对唯一监听地址与 SharedDev 分支。[配置检查](../../backend-csharp/Configuration/SharedDevStartup.cs)不连库，health 只证明存活。[每次连接](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)由驱动强制 TLS Required 且 Ssl_cipher 非空，仅保证加密，不校验证书或主机身份。代码仅比较账号名，故须前置核准主机。核实库、UUID、两种账号名、严格模式，允许连接级 `SET SESSION time_zone = '+08:00'` 并回读 +08:00 和 28800 秒，核对[结构及唯一键](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs)。不得 SET GLOBAL、放宽校验或回退其他库。

## C1.2 验收和分阶段交接

6. Development 的本机辅助进程自动发送并判定下列请求，禁用代理、历史及请求响应记录，票据仅在内存处理。沿用[现有端点](../../backend-csharp/app/User/Endpoints.cs)，前缀 `/api/v1/auth`。[数据访问](../../backend-csharp/app/User/SharedAccounts.cs)限本人用户名或 id 认证所需字段（含进程内验密摘要）、撤销表存在性及本次 jti 命中检查。禁止额外查询、导出、错误密码试探或自动重试。

| 顺序 | 自动检查与预期 |
| --- | --- |
| 1 | POST login 传本人 username、password，200，身份与权限相符，返回 access 和 refresh |
| 2 | GET me 用 Bearer access，200，核对本人资料、角色权限、创建时间 +08:00 |
| 3 | POST refresh 用 refresh_token，200，换发新票对。以新 access 调 GET me 仍为 200 且同一身份 |
| 4 | 新 access 无正文 POST logout，预期 503 且 detail 为 auth_unavailable。同票再 GET me 为 200。结合两表只读授权和写入前拒绝分支确认本轮零写入，不能仅凭 503 推断已禁写或已撤销 |

7. Development 在任一异常、超时、撤回或完成立即停专属进程，确认端口释放，关闭连接与客户端，清除票据、临时 secrets 和两把密钥及副本，不保留可重启的签发材料。票据寿命仍为 900/86400 秒，靠停服和永不复用密钥隔离。若疑似泄露立即报告 Owner，轮换真实凭据另批。仅留上海时间窗口、正式树指纹、检查项布尔结果、方法路径状态、命令模板及退出码、停止原因和清退确认。禁记真实标识、授权原文、用户资料、凭据、摘要、响应体、SQL 参数、截图或抓包。
8. 两阶段均禁止连接日常 JS、切换 5190、调用 Python 或其他业务、持久写库、迁移、维护、发布或部署。PM 仅本 spec。Development 每阶段仅更新 tasks.md，临时辅助及构建仅限上述私有目录，交接前清退。每阶段交接后 fresh-context Verification 仅更新 checklist.md，各自保留 r1 历史。按 `aiis`、`project-governance`、`backend-arch`、`interface-lineage-audit` 独立审查本阶段授权、脱敏证据及清退。C1.1 核对查询范围、目标和有效授权判据，C1.2 另核对正式源码、副本一致性、配置来源、只读分支和 HTTP 结果。QA 不接触秘密、不二次连库，区分本人在场诊断与独立审查。缺证记 qa_blocked，结果不符记 qa_failed。各阶段 QA 通过后交 Owner 终验，复跑、修复、C2 退出写入及后续业务另批。

## 附录 · r1 A+B 已批准全文

从下一行 Task ID 起至文件末尾的原始字节 SHA-256 为 `ef35a49a1b959d78a6fa11eaf3494d34b4e6387d00101551cee4bdab8da860ce`。以下仅供历史核对，所有授权及文件范围限原阶段。

Task ID: ARCH-BE-025
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-025 r1 阶段 A+B，交 Development 实施与自检，真实 dev 接入和写入另批
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 适配 Python 现有 dev 认证表
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-018, ARCH-BE-022, ARCH-BE-023, ARCH-BE-024

# C# 与 Python 共用现有 dev 账号

## 决策与批准

首批只让 C# 的登录、当前用户、刷新和退出适配现有两张表。Python 继续独占用户维护，既有结构只归 Alembic。两端各自签发会话，登录同一账号需分别取得令牌。先在隔离库证明适配可行，再决定是否接入真实 dev。

| 阶段 | 批准边界 | 完成条件 |
| --- | --- | --- |
| A | 正式树实现、双语说明、无库测试。不读写个人配置，不连接 dev | 无库验收通过。仅批准 A 时到此停止 |
| B | 另明确授权 Development 和独立 QA 各建一次性本机 Docker MySQL 8.4，允许拉取镜像、隔离建表授权、合成数据读写、故障测试、专属服务启动停止及终验后定向清退 | 两轮独立完成下列矩阵。A+B 为本次建议交付范围 |
| C1 | 真实 dev 只读接入另批，先由 Owner 确认目标、专用账号及权限、TLS、历史时间语义与运维约束。建号授权和本人配置需独立安排 | 仅本人以短时 HTTP 诊断登录、me、刷新。专用进程使用全新临时密钥，结束停服并销毁密钥，后续不得复用，确保诊断票失效。禁止接日常 JS。只读模式须明确禁写，退出返回 503，不能宣称已撤销 |
| C2 | 另批指定测试身份的最小退出写入与复查，明确可写条数及留存 | 每次最多两条本次 C# jti，核对撤销效果。禁止删除记录或重置数据 |

C1/C2 不在 A+B 授权或终验内。建议批准句为「批准 ARCH-BE-025 r1 阶段 A+B，含两轮隔离 Docker 验证及终验后定向清退，真实 dev 接入、授权和写入另批」。送审时尚无批准记录。

### 批准历史

2026-12-22，Human Owner 批准 ARCH-BE-025 r1 阶段 A+B。送审稿 SHA-256 为 `d92de0e029245efb9118f1eb53937a73fd7cacd597938bef5cc66ba7b78a75fd`。PM 代录原话如下。

> 批准 ARCH-BE-025 r1 阶段 A+B，C# 适配 Python 现有数据库表结构，不修改 dev 数据库结构，允许两轮隔离 Docker 验证及终验后定向清退，真实 dev 接入和写入另批。

## 只读依据与差异

沿用 [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md)、[022 r2](../ARCH-BE-022-csharp-api-migration-inventory/spec.md)、[023 r2](../ARCH-BE-023-csharp-auth-js-integration/spec.md) 和 [024 r1 A+B 终验](../ARCH-BE-024-csharp-persistent-auth/checklist.md)。024 C 暂停。按 [PW 规范](../../../contracts/pw-api-standard.zh-CN.md)、[接口索引](../../../contracts/pw-api-index.zh-CN.md)和[集成指南](../../../contracts/pw-api-integration-guide.zh-CN.md)复核，四项均为普通认证操作。

协调者提供的 2026-12-22 21:46 上海时间快照来自本机回环 3307 database-only MySQL 8.4.6。Python dev 非 root 应用账号只读事务核对元数据后 ROLLBACK，未查用户行、摘要、令牌或业务数据。该账号有读写及 DDL 广权，禁止复用。严格模式，UUID 可用，全局及会话时区 SYSTEM，系统 CST，当时偏移 28800 秒。两表 InnoDB、utf8mb4_0900_ai_ci，可见触发器 0。仅证明当时可见结构，未证明 .NET 驱动的 TLS 连接、真实密码兼容、历史时间或全部权限。

| 表 | 现有字段与约束 | C# 权限上限 |
| --- | --- | --- |
| users | id INT 自增主键，username VARCHAR(50) 唯一 ix_users_username，password/name/role 分别 VARCHAR(255/100/20)，phone/email VARCHAR(20/100) 可空，is_active TINYINT(1)，created_at/updated_at DATETIME 秒，其余非空，无 identity_id | SELECT |
| token_blacklist | id INT 自增主键，token VARCHAR(500) 唯一，expires_at/created_at DATETIME 秒，均非空，created_at 有服务端默认 | SELECT，启用退出写入时仅追加 INSERT |

补核两表各仅主键和一个唯一约束，撤销表 created_at 默认 now()，expires_at 无默认。合成字面量 Foo 与 foo、cafe 与 café 相等，test 与尾加空格不等。Asia/Shanghai 可用。服务端未强制 TLS，独立 PyMySQL 连接已协商加密，未验证证书或主机名，.NET 仍须实测。

未见 024 四张 auth_* 或旧 plans。plan_main.task_no 为 VARCHAR(50) ascii_bin 唯一。匿名 Plan 继续隔离，不切换其连接。后续按业务逐表核对读写、权限、时间和唯一键，每表明确单一业务写入方，另立范围。

## 实施要求

1. 保留 [正式入口](../../backend-csharp/Program.cs)、[024 启动分支](../../backend-csharp/Configuration/UserStartup.cs)和[独立库白名单](../../backend-csharp/Infrastructure/Persistence/AuthDatabase.cs)的既有安全边界。新增独立共享适配器。仅 Development、回环监听、User 显式启用、Plan 显式关闭、原生配置 Modules:User:Store=SharedDev 时进入，未设 Store 沿用既有行为。未知值、冲突、缺项启动拒绝，禁止回落到 Plan、内存或独立库。共享分支不消费 dotenv 数据库配置。SharedDev:AllowLogoutInsert 默认 false，仅允许本模式隔离 User Secrets 显式 true 开启，其他来源尝试开启或覆盖时拒绝启动。连接串、目标库名、预期账号、server_uuid、专属签名密钥及身份绑定密钥仅从开发 User Secrets 的 SharedDev 节取得，不从 Python、旧库或环境覆盖取值。测试仅注入隔离等价配置。
2. TCP 仅 127.0.0.1，真实目标限定 3307，B 仅专属测试配置允许 3325/3326，拒绝其他目标、root、别名冲突及额外连接选项。TLS 至少 Required，验证实际加密，禁止明文回退。Required 不验证服务器身份，限可信回环，不能外推远端。每次借出连接先在同连接核对实际库、账号、实例 UUID、严格模式；即使 SYSTEM 当时偏移正确也必须在借出时显式 SET SESSION time_zone = '+08:00'，回读会话值及有效偏移 28800 秒，核对依赖列、唯一性与排序规则后才能使用，禁止依赖全库 revision。配置检查无库完成，运行时错配先拒绝。最小授权清单由 DBA/Owner 在接入前核准，不自动授权。禁止 SET GLOBAL、维护入口、迁移、建表、seed、建号、密码回写和清理作业。
3. 复用现有 EF Core/Oracle Provider、请求级 Context、异步参数化查询与取消、Service 事务边界。按 [Python 查询](../../backend-python/app/user/crud/async_user.py)用列等值匹配登录名，遵循 ai_ci 大小写及重音等价，不自行 fold、trim 或模糊匹配。响应与 sub 使用库内原名，后续按 id 重查并逐字核对原名。[Python bcrypt](../../backend-python/core/security.py) 生成的 UTF-8 $2b$ 合成样本必须可验，超过 72 字节、异常摘要、未知角色、停用或无效身份均拒绝，禁止截断。沿用 [权限规则](../../backend-csharp/Common/Auth/UserPermissions.cs)，每次 me、刷新、退出复核当前用户与撤销状态，按实时 admin/supervisor/operator 和明确的 legacy/actions 配置求值，不依赖令牌旧角色。共表不会同步两端权限配置，接入前逐角色核对。
4. 共享模式独立于 [024 会话](../../backend-csharp/Infrastructure/Auth/SessionTokens.cs)。沿用 HS256、access 900 秒、refresh 86400 秒、零宽限及现有声明校验，固定并验证共享模式专用 issuer/audience，签名与绑定各用独立随机至少 32 字节密钥，不与 Python、024 或其他库共用。两类令牌均绑定 user_id、原名和身份标记。标记为专用 HMAC-SHA256 对版本、目标实例与库、id、原名、创建秒值、当前密码摘要的无歧义长度编码计算的值。只携带标记，恒时比较，不暴露摘要。改密、改名、同名换 id 或复用 id 但绑定材料变化时旧票失效。角色变化实时生效。

   缺少永久身份 UUID。完全复刻原行、恢复备份、状态恢复或停用再启用可能使未过期旧票恢复有效。禁止把此方案视作不可复用 UUID。恢复、重置自增、重导身份或可能完整复用前须停共享服务、全实例轮换共享密钥并要求重新登录。无法保证时禁止接入。若要求永久区分完全相同的重建行，须另审身份来源。
5. [Python 退出](../../backend-python/app/user/api/v1/auth.py)优先存 jti，无 jti 时可存原票。[Python JWT](../../backend-python/core/jwt.py)生成普通 UUID。C# 共享模式仅接受和保存自身带固定 pw-cs- 前缀的小写随机 UUID jti，隔离校验规则，绝不保存 JWT。按唯一键查到即拒绝，过期由 JWT 自身判断。撤销时间及 exp 转上海秒值显式写入，不依赖主机默认或历史行转换。唯一冲突仅在核实同一规范键且覆盖有效期后视作幂等，禁止覆盖旧行。
6. [Python 黑名单服务](../../backend-python/app/user/services/async_token_blacklist.py)命中过期记录可按 token 删除，另有无参批删分支，[CRUD](../../backend-python/app/user/crud/async_token_blacklist.py)按截止时间删除。当前 Python 源码未发现定时全量调用，外部任务未知。naive datetime.now/fromtimestamp 随主机，不能从数据库偏移推断 Python 运行时。真实启写前须确认 Python 及外部清理均按上海时间且不会提前删除有效撤销，否则停在只读。提前删除可令未过期凭据重新生效，前缀无法防止按时间批删。C# 不清理，留存增长另行治理。

## 验收矩阵

按 [端点](../../backend-csharp/app/User/Endpoints.cs)和 [JS 实际调用](../../frontend-javascript/src/api/auth.js)制作原报文回归，保留 User - Authentication、OpenAPI、响应字段与空值。统一前缀 /api/v1/auth。排除两个 PATCH、用户管理和其他业务接口。

| 项 | 必须独立复现的结果 |
| --- | --- |
| A 无库 | 锁定还原、编译、单测、配置负例、权限和时间边界、OpenAPI 四项、原 024 与 Plan 隔离回归。无连接启动，health 仅存活。共享模式无维护路径、匿名 Plan 路由或数据源回退 |
| B 隔离 | 每轮仅按上述结构复刻两表，测试管理员负责夹具，API 账号验证只读及最小追加两档。前后对照结构、授权、用户行和原黑名单，除测试夹具变动和预期 jti 外零变化。不得 dump dev |
| POST login | 正确 bcrypt 返回原名、权限及令牌对，覆盖大小写、重音、中文及 72/73 字节。错误凭据 401，结构错误 422 detail 数组。登录不写库 |
| GET me / POST refresh | access 返回当前资料、可空联系方式、创建时间 +08:00，refresh_token 换新令牌对。UTC 和上海主机结果一致。过期、类型错、篡改、跨端/跨模式、撤销、停用、删除重建、改密及换钥负例 401。覆盖同秒同 id 换摘要、完全复刻后轮换及实时降权。受保护 401 带 Bearer，权限不足沿用 403 |
| POST logout | 写开关关闭时有效请求 503 零写入。开启时先独立提交 access。JS 无 body 或空对象仅撤销 access，旧 refresh 仍可用。带有效同身份 refresh 再撤销第二条，成功 data=null。无效或他人 refresh 返回 401，保留首次提交。第二次失败返回 503。并发无重复行，跨实例及重启后已撤销票 401，Python 既有键不变 |
| 故障与泄露 | 错库、错账号、错时区、结构漂移、TLS 不可用、断库、拒权、提交未知均不放行或假报成功，运行时存储故障脱敏 503 字符串 detail。日志、异常、文档和证据无真实配置、个人资料、密码、摘要、令牌、密钥或 SQL 参数 |

### B 两轮资源与真实浏览器

| 执行人 | 容器 / 网络 / 卷 | 库 / 只读账号 / 追加账号 | 回环数据库端口 |
| --- | --- | --- | --- |
| Development | be025-dev-mysql / be025-dev-net / be025-dev-data | be025_dev / be025_dev_ro / be025_dev_web | 3325 |
| Verification | be025-qa-mysql / be025-qa-net / be025-qa-data | be025_qa / be025_qa_ro / be025_qa_web | 3326 |

两轮串行，分别在仓根 `.local/ARCH-BE-025/dev/` 和 `.local/ARCH-BE-025/qa/` 隔离 HOME、配置、密钥及前端副本。严禁复用 024 资源。每轮启动正式 C# 入口 127.0.0.1:18108，第二实例用空闲回环端口。仅在本轮合成库开启退出写入。

1. 原版 JS 副本排除 .env 系列及个人配置，依原锁安装。仅 Vite 子进程设 VITE_SUPERVISOR_PAGE_ACCESS_JSON、VITE_OPERATOR_PAGE_ACCESS_JSON 均为 `["monitor.temperature"]`，VITE_FRONTEND_MOCK_ENABLED 与 VITE_LOGIN_DEMO_ACCOUNTS_ENABLED 均为 false。在副本运行 `VITE_APP_PORT=5192 VITE_PROXY_TARGET=http://127.0.0.1:18108 VITE_API_BASE_URL=/api/v1 pnpm dev --host 127.0.0.1 --strictPort`。真实浏览器核对错密、登录、重载恢复、无正文退出、旧 access 重放 401、重登及失效重载回登录页。核对代理与正式 API 请求，不得 mock 或转发 Python。页面无自动续期，refresh 用独立 HTTP 验证。记录未迁移接口影响，不推断业务可用。
2. 另开真实浏览器上下文进入 `http://127.0.0.1:18108/docs`，Try it out 登录，Authorize 后 me 核对身份，执行无正文退出，以原 access 重放 me 得 401，清除授权。两项均使用全新非持久上下文与合成账号，关闭同步、密码保存及授权持久化。禁存截图、HAR、trace、响应正文和凭据，仅记脱敏断言、方法、路径与状态，结束关闭上下文。

## 文件范围、回退与交接

- PM 仅本 spec。批准后 Development 仅本目录 tasks.md、platform-world/backend-csharp 下 Program.cs、appsettings.json（仅默认关闭与空值示例）、Configuration/、Common/Auth/、Infrastructure/Auth/、Infrastructure/Persistence/ 新增共享适配文件、app/User/、tests/AIIS.Backend.Tests/ 下相关认证配置测试与合成夹具、tests/scripts/ 下新增 shared-dev-auth 专属验证脚本、README 双语及必要的 CODE_INDEX.md。索引仅协调者按阶段机械同步，Development 不写任务索引。仅改直接相关内容，禁止改 024 AuthDatabase 白名单、Maintenance、Plan、依赖锁、真实配置、Python、JS、共享合同及历史任务。QA 仅本目录 checklist.md。
- Development 与 fresh-context Verification 按 aiis、frontend-ui（浏览器验证）、backend-arch、interface-lineage-audit、project-governance 及索引变更时 code-document-indexer 执行。记录正式树差异、命令退出码、证据与未验证项。B 两轮资源分别登记在仓根 .local/ARCH-BE-025/ 下及独占容器、网络、卷清单，端口冲突即停。交接前停止本轮服务，终验后按授权定向清退。禁止动常驻资源、5190、真实数据库与配置、发布、部署或推送。
- 回退时停止共享实例并撤销其启用配置，按需由 Owner 轮换专用密钥和撤回专用授权，保留有效撤销记录。保持 Python 原服务及入口。不得自动启动其他模式。范围变化回 PM 修订，独立 QA 通过后交 Human Owner 终验，隔离结果不代表 dev 已采用。

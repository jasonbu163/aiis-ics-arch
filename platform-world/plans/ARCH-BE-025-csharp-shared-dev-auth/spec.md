Task ID: ARCH-BE-025
Revision: r8
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-025 r8 §8，交 Development 正式整合并换版一次，保持日常读写，仅核 API 接通，不试写。028 继续暂停
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 本机 JS 和 C# 复用 Python 开发库及应用账号
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-020, ARCH-BE-023, ARCH-BE-026, ARCH-BE-028, ARCH-DOC-004

# r5 本机 JS 5190 → C# 18108 → 现有开发库 3307

**当前生效版本为 r8，见 §8。** 保留 r7 及此前记录，冲突处以 §8 为准。

## 1. Human Owner 范围批准记录

PM 代录。ARCH-BE-025 r5 送审稿 SHA-256 为 `98723fd929251aa60c099e5d08a0eb17402ddf7b4188ecfdc6609a72e65373d8`。

**确认问题原文**

> 可以按 025 r5 选项 B 直接用 Python `.env` 里的现有账号吗？之前你选过网络不确定，3307 仍可能对其他设备开放，所以需要你本人确认。选第一项即确认当前网络可信、接受现有监听与本机 TLS 风险、`.env` 就是当前本机开发库配置，允许该账号保留仅限这个库的已有权限。我只核对并接通 5190，先供你登录查询，不建号、不改权、不改表。

**Human Owner 批准原话**

> 批准 025 r5 B，确认上述条件，直接用 .env 里的账号

本次批准选项 B，实际身份、权限和目标仍须按 §2 核验。先供本人登录查询，日常模式仍须本人按 §3 主动选择。尚无接入结果、独立 QA 结论或本版终验。

| 决定 | 已批准范围 |
| --- | --- |
| 配对 | 本机 Development 专用模式，JS 仅本次启动改为 127.0.0.1:5190 → 127.0.0.1:18108。保留 TS 5191 → Python 8000，未运行也不代启。不改全局默认或发布配置。 |
| 身份与风险 | 复用现有 Python 非管理应用账号和同一组表。Owner 确认本机 database-only、当前网络可信、接受 3307 通配暴露及 TLS Required 不验证服务器证书的风险，并已选下方 B。账号即使可写，首次服务仍限登录与只读查询。 |
| 人工使用 | 批准同时涵盖预检通过后本人在浏览器登录查询，以及本人主动选择日常模式后按业务权限手工操作。普通写入会立即影响 Python 共用数据，切回代理不能撤销。Agent 不代填个人登录密码，不提交真实业务、退出撤销或测试写入。 |
| 交付 | 先交独立副本供本机使用，028 稳定后定向合入并核对正式入口。仅执行本次接入差异的验证。Owner 一次终验，不授权生产、外网、设备操作或部署。 |

**账号选项只选一个。** A 仅允许 USAGE 及目标业务库内既有 SELECT、INSERT、UPDATE、DELETE。B 在 A 基础上接受已核清、仅限同一开发库的已有库级广权，包括建改删表、索引、视图、临时表、锁表、引用、例程、触发器及事件权限。B 意味着凭据泄漏或误用可能损坏该库数据和结构，应用层限制不等于数据库只读。仅允许持有，不授权调用例程、加管理锁、执行 DDL 或使用这些扩展权限。未选 B 不推定接受广权。两项均受 §2 硬停止条件限制，不改账号权限，不外推生产。

**送审时的建议措辞，仅供历史核对，实际批准原话见上文**

> 批准 ARCH-BE-025 r5，选 A 或 B（保留一项）。确认本机 database-only 3307 网络可信，接受现有通配映射和回环 TLS 风险，Python 本机开发目标及应用账号来自 backend-python/.env，无覆盖或测试库切换。授权取消旧等待、按 §2 定向读取应用配置含数据库密码、核验权限并私下代填独立 C# User Secrets。按 §3–5 用独立副本启动 JS 5190 → C# 18108，先由我登录查询，日常写入仅由我主动开启并操作，保留专用本机配置和服务供我使用。028 继续，按约定合入并统一终验，不改 TS、Python、数据库结构或授权。

## 2. 接库前必须核清的事实

1. Development 先核 [r3 记录](tasks.md) 的脚本摘要、属主、等待状态和连接，确认仍在原等待点才定向取消，若已退出只登记。禁止代输 YES、重放、接管其他 Terminal 或在状态不明时并行接入。旧辅助文件按原约定收尾。仅在已批准后查本机端口、容器标签和映射，按 [database-only](../../deployment/docker-compose.database-only.yml) 确认既有运行实例。历史 IPv4、IPv6 通配映射不代表仅本机可达。不改变网络、防火墙、Docker 生命周期或卷。
2. 私有进程只定向解析 `platform-world/backend-python/.env` 的 MYSQL_HOST、MYSQL_PORT、MYSQL_DATABASE、MYSQL_USER、MYSQL_PASSWORD，核 MYSQL_ENABLED、TESTING 及 [settings.py](../../backend-python/settings.py) 的来源优先级。仅接受无歧义的本机开发目标 127.0.0.1:3307 和非测试库。不得 source、整份载入、复制文件、读取 MYSQL_ROOT_*、JWT、PLC 或机器密钥，禁止探取其他进程环境。缺项、重复、插值歧义、实际覆盖不明即停。8000 不在运行时，只能证明与确认的 Python 开发配置同目标，不宣称双服务实测。
3. 沿用 r2 §C1.1 既有本机 UNIX Docker 管理通道，仅容器内 mysql 客户端原地用已注入管理身份，只读事务查询必要元数据并回滚。禁止导出管理凭据、全量 inspect、查看认证材料或业务行。先核目标、非零 UUID、候选同名账号及明显超权，再取应用密码。沿用 r3 §C1.1 完整授权核查，覆盖所有匹配 host、直接及递归角色、默认、当前、强制和可启用角色、全局静态与动态、库表列及例程、通配、部分撤销、代理及转授权。以正式驱动实际回环 TCP 路径核 USER()、完整 CURRENT_USER()、CURRENT_ROLE()、有效 grants、TLS 和管理侧结果，区分现有与潜在权限。root、管理或共享管理身份、任何全局实权、跨库或可匹配其他库、代理、GRANT OPTION、ADMIN OPTION、可越权的 definer 路径、信息不足或超过所选范围均停止。不得以库名相似、默认账号名或可登录推定合格。
4. 同实例同库核 C# 所需表、列、精度、索引、唯一性、排序规则、约束、触发器及读写依赖，含 users、token_blacklist 和四项单列唯一性，不用全库固定 revision 代替。认证关键结构、目标、账号、严格模式、加密、上海会话 +08:00 及 28800 秒任一不合即停。核撤销时间、既有清理与实际触发器副作用，不明时不得启用相应写入。按模块列出现有 SELECT、必要 DML 与锁读缺口，缺项只报不补，不以写入试权。不读历史业务内容、密码摘要或令牌核验权限。每次实际借出连接仍核目标、身份、TLS、严格模式和时区。预检失败记 dev_blocked，撤回本次配置，不改库、不借管理员运行应用。
5. 仅为还原现有权限及模块状态，允许同一私有解析器定向核 API_PERMISSION_MODE、SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON、SCHEDULING_ADOPTED、PLC_FACTS_V2_ENABLED、OBSERVATION_ENABLED 和 OBSERVATION_PROFILE_FILE，缺省按源码核实。JS 仅允许从 frontend-javascript/.env 定向读取 VITE_SUPERVISOR_PAGE_ACCESS_JSON、VITE_OPERATOR_PAGE_ACCESS_JSON、VITE_SCHEDULING_ADOPTED，缺省按项目规则最小授权，来源冲突不猜测。禁止下载或复制凭证。观测和能源只允许引用已确认同目标、私有且无秘密的现有业务目录配置文件，禁止复制设备数据或读取机器凭证。文件混有秘密、目标不明或配置缺失时关闭对应能力、逐项报告，禁止构造虚假设备或自动开启未采用模块。

## 3. 本机专用模式和防误写

1. 现有 [TaskModules](../../backend-csharp/Configuration/TaskModules.cs) 将全业务及 Performance 限于 FullApiDevelopment/Verification，[SharedDevStartup](../../backend-csharp/Configuration/SharedDevStartup.cs) 绑定 18128/18129，[SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 的 None 虽接受 3307，但不足以启用全业务。新增明确的 `SharedDev:Isolation=LocalBusinessDevelopment`，仅 Development、Modules:User:Enabled=true、Store=SharedDev、精确 127.0.0.1:18108、已核 3307 元组及专用 User Secrets 生效。默认关闭。旧 None、隔离组、匿名 Plan 禁用、无回落及混配拒绝保持。不得将 3307 加入 028 的测试名单。
2. 使用原生 appsettings.json 安全默认与工程 ID `aiis-ics-arch-backend-dotnet-dev`。专用私有 HOME 隔离用户原配置，按命名独立于 028。仅在无库启动与防误写测试通过、身份核准后，经内存管道一次写入专用 User Secrets 的五字段连接串、库、账号、UUID、模式、显式模块和权限配置。SigningKeyBase64 与 BindingKeyBase64 各独立随机至少 32 字节，禁止复制 Python 签名、会话或既有 secrets.json。User Secrets 为明文，仅本人可读，目录 0700、文件 0600，仓外本机专属目录 `~/.local/share/aiis/ARCH-BE-025-r5/`。同名非本任务资源不覆盖。禁止把秘密放在源码、环境变量、参数、终端、剪贴板、日志或证据。连接字符串须无损且保持五字段限制，无法表达即停，不改密码。切换模式时更换本次独立签名材料并重新登录，不靠复用旧票切换。
3. 按 Registry 逐项支持 User、Service、用户管理、项目、字典、任务字段、计划、实绩、排班、质量、维保、采集、观测、能源及其依赖。按现用角色和模块授权生效，排班和采集分别核 Adopted，观测及能源核 Observation:ProfileFile。不通过扩大角色、启用演示或回落 Python 补齐。按模块列可用、缺配置、缺权限、受限及未验能力。不得将 028 的 240 项等同本模式全部开放。
4. 两模式均由 C# 服务端在处理器、数据库副作用之前限制到明确的浏览器业务操作。禁止按前端按钮控制访问。禁用 ControlAgent、SchemaMaintenance，阻断所有机器、集成、公开发现、来源接入与租约、危险维护和隐藏旁路，含匿名和兼容别名。无外呼、轮询或设备执行。只保留必要本机无数据健康检查、文档、用户认证及获准的受保护业务。无真实写入探测，使用无库替身证明直接访问 18108 也受限。
5. 默认只读启动。仅允许本人登录、me 和已核实无副作用的授权查询。服务端拒绝其他写操作及退出撤销，AllowLogoutInsert=false，单凭该开关不能限制其他业务。禁自动刷新写入、导入、同步、回放、测试提交和故障注入。本人在全新本机浏览器上下文自行登录，无须向 Agent 提供密码或令牌。代理及 Agent 不截取凭据、正文或业务结果。验证结束关闭该上下文，不用写库退出，不声称服务端已撤销。
6. 日常能力须本人在本机明确选择独立启动入口并确认同库写入风险，默认启动和自动重启不得带入该选择。前置通过后仅本人可用已登录、获授权的日常业务表单和退出撤销，实际操作按业务权限和已核依赖限制。禁止 Agent 发起任何真实业务写入或代操作。每笔业务只经一端，失败或结果未知停写按业务键核账，不重试、不换端补写。不得共享登录态。服务接入批准不证明写入效果、生产适用或 028 已通过。

## 4. 与 028 并行、启动和恢复

1. 先核 028 当前正式候选及 QA1、返工差异，记录 HEAD、未提交清单、有关文件及锁摘要。不取 028 私有目录、密钥、端口或服务。仅从正式树公开必要源码及锁建 `.local/ARCH-BE-025/r5/` 隔离副本，排除 .env、日志、数据和生成物，单独保存本任务补丁、前像和可恢复构建。028 返工和 QA 持续期间不写其候选、共享源码及文档，不改动其摘要。若正式基底存在未解决的接入相关登录、安全、数据或一致性风险，先做无库准备，受影响能力不得开放。
2. 可在专属候选通过本节预检与无库验证后先启动本机只读入口，明确标注来自 025 副本、基底版本和已知限制。028 受验候选解冻、协调者核对无并行覆盖后，按正式树最新基底逐文件复核并仅叠加本任务差异，冲突不覆盖。重跑受影响验证并比对正式构建、启动与实际运行指纹。由本任务拥有且无人使用的只读实例可定向替换，已有人工会话或日常模式先保留并与本人约定重启。完成整合前不得报正式树交付。不得为合入中止或重跑 028 全量矩阵。
3. [JS Vite](../../frontend-javascript/vite.config.js) 默认 5190、监听所有网卡、代理回落 8000。用无真实 .env 的公开副本及显式子进程参数，按原锁 pnpm 启动，`--host 127.0.0.1 --strictPort --port 5190`，VITE_APP_PORT=5190、VITE_PROXY_TARGET=http://127.0.0.1:18108、VITE_API_BASE_URL=/api/v1，关闭自动开窗、mock、演示登录。显式传入已核页面授权与开关。服务单一目标，不改 JS 默认文件。核实际监听、API 请求归属和无 8000 回落。启动前逐次查端口，既有目标完全一致且归属已核可保留，否则停在该步，保留原进程，不抢占、不杀、不换端口。不得启停 TS、Python、Docker 或其他任务进程。
4. 本次只读服务允许交付给本人继续使用，不注册系统服务或开机启动。停止或失败时按 PID、工作目录、端口和指纹仅关闭自建实例，撤销子进程覆盖，恢复原 5190 启动方式，不自动启动原先未运行的服务。原配置、原账号和数据库不动。明确列出专用私有配置、启动入口、保留原因与移除方式。终验后按根规则核对整合、持久化证据并清退无依赖的任务临时副本。本人仍使用的服务及专用配置留至本人停用，经确认定向删除，不留明文中间副本。

## 5. 写面、最小验收与交接

- PM 仅本 spec。批准后 Development 仅本任务 tasks.md、§4 专属副本与 §3 本人专用配置。正式整合限 `platform-world/backend-csharp/` 的 Program.cs、Configuration/{TaskModules,SharedDevStartup,StartupConfiguration}.cs、Infrastructure/Persistence/SharedDatabase.cs、Common/Errors 下本模式请求限制、tests/AIIS.Backend.Tests 对应无库测试、scripts 下本机启动与安全代填入口、双语 README。仅结构变更时更新相应 CODE_INDEX.md。JS 仅运行参数，禁止改源码或其本地配置。禁止修改 028、Python、TS、AW、公共合同、依赖及锁、数据库结构、部署、Git refs。主会话仅同步必要索引。遵循 aiis、project-governance、backend-arch、backend-script-tooling、frontend-ui，结构索引按 code-document-indexer。
- DEV 以 global.json、NuGet.Config、locked restore、Release 构建及定向无库测试核旧模式隔离、目标混配、非回环拒绝、配置脱敏、只读与日常切换、禁用端点和无回落。检查脚本、链接、diff、实际入口。真实环境仅由 Development 执行已批只读预检和本机启动验证。本人在 `http://127.0.0.1:5190` 登录，核 me、计划列表与一个权限允许的实绩或质量列表，空数据可接受。只留本人确认、路径、状态、时间和服务归属，不记用户名、响应正文或截图。服务未登录只说明进程与代理连通，未获本人实测结果单列待验，不补造通过。
- fresh-context Verification 仅写 checklist.md，保留 r1 终验。独立核最终差异、无库配置与保护测试、正式入口、脱敏预检和本人结果。禁止读取真实秘密、再连库、复用会话或重演 028。报告正式整合、运行版本、页面结果、日常能力和未验写入、权限及网络残余风险、资源去留。未通过项明确阻塞或受限，QA 通过后由 Owner 终验。

## 附录 · r4 未批准原稿及此前历史

以下从下一行 Task ID 起至文件末尾原始字节 SHA-256 为 `b1520924bcc99b89fae999243ad5b948a236f38c9ad51db5956672e04761df4f`。旧阶段状态仅作历史，本次批准不追认旧阶段已完成。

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

---

## 6. ARCH-BE-025 r6 已批准增量：补齐本机页面只读查询

**Human Owner 范围批准记录**　PM 代录 Owner 原话，送审稿 SHA-256 为 `9185596cfa42554a036bff0f0bc40f89eddf81d2438eef06691aaca3531d55c4`。

> 先批准 ARCH-BE-025 r6，把 5190 的设备、监控、能源和采集页面都接通，我来手动测试。028 先暂停，不要再重复跑那么多 QA 了。
> 要不全部都接通吧。

本版覆盖 5190 全部已授权只读页面查询，保留 r5 已开放查询，新增仅限 §6.3 的 GET。沿用 r5 B 的目标、账号、风险和保密要求。不得扩大写面、角色或数据范围。按 §6.4 定向换版并由本人重新登录手测。未记录本人已保存操作，不得以批准替代切换前的在途检查。028 保持暂停，暂停不等于解冻，禁止合入其受验候选或重启其 QA。保留 [r5 预检及手测记录](tasks.md)。本次仅为范围批准，尚无 r6 手测、独立复核或终验结论。

**r5 复算**　取前 330 行，仅将第 2、6、18 行依次还原为以下三行。按 UTF-8、每行含 LF，r5 B 批准版 SHA-256 为 `b69efb3bbf6cd19c02f7a2a0c30a85ddb6a194370dc335786d9b3b181d36cb27`。

```text
Revision: r5
Handoff: Human Owner 已批准 ARCH-BE-025 r5 B，交 Development 按 §2 先核验，通过后接通 5190 供本人登录查询，待独立 QA 和终验
**当前生效版本为 r5，Owner 已选 B。** 保留 [r1 A+B 终验](checklist.md)、[r2 受阻及 r3 等待本人确认](tasks.md)，r4 仍为未批准的历史提案。本版替代尚未完成的 C1 分段预检、十分钟诊断和本次本机接入的分批批准。不得倒填旧阶段成功。与 [028 r6](../ARCH-BE-028-csharp-full-api-parity/spec.md) 分开执行，不接管其返工、验证或验收。
```

### 6.1 原因和范围

本机 r5 副本因观测配置可能混有机器摘要而关闭 Observation、Energy 及相关权限。[能源管理页调用](../../frontend-javascript/src/app/energy/api/observations.js)所需的样本列表与来源等也未列入 LocalBusinessBoundary。设备、监控有同类遗漏。[采集处理器](../../backend-csharp/app/Acquisition/Endpoint.cs)的普通读端原允许匿名，r5 边界拒绝此类请求。r6 仅在 LocalBusinessDevelopment 的只读副本补齐已存在的有权 GET。能源定价本身不依赖 profile，须核 Energy 模块装配和独立定价权限，不因观测配置缺失一并禁用已具备条件的价格查询。不能把开模块等同于允许模块内全部操作。

### 6.2 仅在内存读取现有业务配置

1. 沿用 r5 核验结果，先比对现用进程与私有配置归属、目标和权限是否漂移。仅定向核 r5 已批准的模块开关、角色权限、页面授权和 OBSERVATION_PROFILE_FILE，不重新提取数据库密码，不更改 Python。由本机可信加载器直接读取该指向的唯一文件，限已启用、仓库及发布目录外、本人所有且无组和其他人权限的普通文件，拒绝链接、替换、过大（超过 1 MiB）、非 UTF-8、重复键及含糊配置。不得搜索其他文件、使用示例、代理 Python 或生成复制件。
2. 依据 [Python 解析规则](../../backend-python/app/equipment_observation/profile.py) 与 [C# 读模型](../../backend-csharp/app/Observation/Profile.cs) 校验必需结构、类型、标识唯一性、范围引用和时效。允许加载器在私有内存处理混合文档，仅投影 target 的 serverUuid、schema，devices 的 equipmentId、nameZh、nameEn、staleAfterSeconds、futureToleranceSeconds，meters 的 meterId 和双语名，readScopes、meterReadScopes，historyRules 的 equipmentId、groupKey、metricKeys、intervalSeconds，groupSettings 的 equipmentId、groupKey、staleAfterSeconds。仅为既有 CheckProfile 冲突保护保留必要的 producerId 保留命名空间碰撞信息。不得清空冲突检查或由 producer 推导读权。旧 PLC 参数不传递。机器 token、tokenSha256、授权及映射材料仅允许在解析边界跳过或作必要格式校验，不得进入业务对象、输出、日志、证据、配置、缓存文件或网络。禁止向会话展示原件及摘要，禁止用该文件发起机器认证。
3. 目标必须与 r5 已核实例 UUID、库名和实际连接一致。保留 TLS、账号、时区、结构与现有权限验证，按实际 GET 补核必要表列的只读元数据和 SELECT，不改权、不加全库版本门槛。逐项核设备、表计目录与数据库配置的既有合并规则、角色范围和 admin 限制。不得默认全可见，不因登录或菜单可见扩大读域。配置失效、身份不符、格式不兼容或无法隔离秘密时关闭依赖项并报告原因。独立可用的采集及原有计划、实绩等保持可用，不用假成功或空列表掩盖故障。

### 6.3 GET 白名单和权限

以下路径相对 `/api/v1`，PW 号取 [逐项清单](../ARCH-BE-022-csharp-api-migration-inventory/spec.md#4-逐项清单)。限定真实路由模板、方法和本机模式。原有已授权 GET 保留，新增只限下表。每条通过有效的本端用户会话复核当前身份、角色和对应权限，既有管理员专属操作仍仅 admin。两个来源列表仅展示既有非秘密元数据。仅恢复已有配置明确授予的 equipment.read、monitor.read、energy.consumption.read、energy.pricing.read 等相应读能力，禁止补发管理或写入权限。数据范围须贯穿选项、筛选、分页、聚合、逐条详情及页面可下载内容。

| 页面及现有调用 | 本轮增补与验收 |
| --- | --- |
| [设备](../../frontend-javascript/src/app/equipment/api/observations.js) equipment/observations/admin、data 和设备卡片 | PW079 equipment/write-sources，PW067、069 equipment/admin/latest-snapshots 及 /{record_id}。复核选项、分组、指标、绑定、列、卡片、任务及最新值。 |
| [监控](../../frontend-javascript/src/app/monitor/api/observations.js) monitor/observations/admin、data 和历史曲线 | PW130、132 monitor/admin/history-samples 及 /{record_id}。复核设备共享配置、选项、曲线配置、历史上下文和查询。 |
| 能源 energy/observations/admin、data、monitor/consumption、auxiliary/price | PW043 energy/admin/consumption-samples、PW028 energy/write-sources。复核表计、采样组、指标、曲线、选项、定义、目标、样本、汇总和价格。JS 样本明细用已有返回数据，不把 PATCH 当作详情 GET。 |
| [采集](../../frontend-javascript/src/app/acquisition-data/api/index.js) acquisition-data/realtime、history、sources | PW011 latest/browse、PW012 options、PW008 history、PW009 history/{id}（含 fullSample=true）均以 acquisition-data/ 开头。PW016 admin/acquisition-sources 仅 admin。PW010 latest 仅见封装，须先证实本版页面实际依赖才可按实时页相同限制开通，否则关闭。 |

采集必须在本机模式对上述精确 GET 强制已有用户认证及权限判断，在读服务执行前拒绝无票、错票、过期、撤销或越权。不能只在认证前中间件放行匿名模板。仅按已核 Adopted、当前角色和可信服务端授权开放。实时与历史权限分开，options 按实际 view 核准。无对应服务端细分授权可证明时只允许已验证 admin，不将页面授权、请求头或查询参数当作授权。历史详情与原列表同域，禁止通过换 id、扩大 fullSample、includeDeleted、跨设备或表计读到额外数据。复核 [JS 页面清单](../../frontend-javascript/src/app/acquisition-data/manifest.js) 和原授权，禁改其他部署及 028 端点语义。

本次运行保持只读，除 r5 本人登录外不开放写入。禁止由新增模块激活已有日常变更名单，禁止匿名、Integration、消费者、租约、登记增改删、机器写入、控制、结构维护和隐藏旁路。不新增导出或批量拉取，不向外发送数据。不得改变 3307 结构、历史、账号、配置或映射。

### 6.4 副本、换版和最小验收

1. 仅在 `.local/ARCH-BE-025/r6/` 从已核 r5 本任务公开副本构建，保留 r5 运行副本、启动指纹和恢复入口。仅允许副本的 backend-csharp 下 Program.cs、Configuration/{TaskModules,SharedDevStartup}.cs、Common/Errors/LocalBusinessBoundary.cs、Common/Auth/UserPermissions.cs、app/Observation/{Profile,Sources}.cs、app/Acquisition/Endpoint.cs、必要的本机配置加载器、对应无库测试及本任务启动辅助。仅复用 r5 专属 HOME 的既有 User Secrets，允许同一受保护来源定向调整本次非秘密开关、路径和授权映射，优先仅对子进程设置原生非秘密选项。不得复制 secrets.json 或混入其他来源的 SharedDev 值。Development 另记 tasks.md，Verification 仅 checklist.md。正式树、JS、TS、Python、028 及其环境不动。r5 §4 的后续正式整合仍待 028 解冻，本增量不授权提前合入。
2. 换版前锁定构建并做定向无库测试。使用合成 profile 验合法混合配置、重复键、错库、角色收窄、摘要隔离、缺配置，逐条核新增路由、直接访问 18108 的认证与拒绝、非本机模式不变、写路径仍拒绝。仅以无库替身核非法访问及失败，不对真实库做故障注入。不重跑 028 或 025 历史全矩阵。
3. 换版可能短时中断，换版后由本人重新登录。新候选就绪后核 PID、工作目录、监听及启动指纹，只停换本任务 18108。现有 5190 单目标代理一致则原样保留，仅在必须刷新启动配置时同样定向停换。禁止接管其他进程或切至 8000。保留 TS 5191、Python 8000 和数据库现状。若有未保存操作、归属不明或日常写入在途，停止切换。失败按原指纹恢复 r5 本任务配置和服务，不留并行监听或多份秘密。
4. 本人在新浏览器上下文登录 5190，不向 Agent 提供密码或票据。先核计划与实绩未退化，再各选设备、监控的配置或数据页、能源管理页及采集实时和历史页，核有权列表、来源和一条可用详情，缺样本只报空态。以本人确认、脱敏状态和路由归属记录，分清 200 空数据、权限拒绝、配置缺失与异常。Agent 不读取真实业务正文。未解决的有权读取失败保留阻塞，不宣称全部可用。fresh QA 独立核副本差异、无库保护测试和脱敏证据，不再接真实库。保留 r5 最终整合、本人终验及资源收尾要求，PM 无临时资源。

**送审时的建议措辞，仅供历史核对，不是本人声明。实际批准原话见本节开头。**

> 批准 ARCH-BE-025 r6，按 §6 仅在本机只读副本内存提取现用 Python 观测配置的必要业务字段，隔离机器秘密，补齐已授权设备、监控、能源和采集 GET。允许定向停换本任务 18108，必要时停换 5190，我已保存操作并接受重新登录。保留 r5 回退，不改数据库、不代写业务、不动 028，按本节最小复核并统一终验。

---

## 7. ARCH-BE-025 r7 已批准增量：5190 日常写入和一次真实页面验证

**Human Owner 范围批准记录**　PM 代录，送审稿 SHA-256 为 `128085a2ed0b54025e075235a7e50df0aafe6e90890867ae11a2bcd439f71c2b`。

**确认问题原文**

> 是否批准 ARCH-BE-025 r7 §7？r6 只允许查询，按仓库 STD，开放 5190 日常写入和在共用 dev 库实测需要批准这次增量。请先保存页面输入。换版后你只需在专用浏览器登录一次，我会操作维保页面，新增、修改、删除一条随机测试记录，并只读核对已清除。样本会短暂可见，可能留下自增序号和审计记录。其他敏感操作只用合成数据验证。不动既有记录、表结构或账号权限，028 继续暂停。

**Human Owner 批准原话**

> 批准 025 r7 §7，已保存操作，启用写入并由你按上述范围实测

本次已选择启用日常写入。Development 按 §7.3 核对实例和在途状态，按 §7.4 在本人登录后仅实测一条随机维保样本。保留 [r6 开发交接](tasks.md) 和 [QA1 失败、QA2 只读副本通过](checklist.md)。本次为范围批准，尚无 r7 实测、独立复核或统一终验结论。028 继续暂停，不读其私有资源、不改其候选、不恢复其验证。

**r6 复算**　取前 385 行，仅将第 2、6、18 行依次还原为以下三行。按 UTF-8、每行含 LF，r6 批准版 SHA-256 为 `03198d1cd2b9e5374fb31b84c8fcaf2531df5464ef3788985d077209a140e432`。在复原的 r6 上按 §6 继续复算 r5。

```text
Revision: r6
Handoff: Human Owner 已批准 ARCH-BE-025 r6，交 Development 按 §6 补齐 5190 已授权只读查询，供本人手测。028 保持暂停，待本任务独立复核与终验
**当前生效版本为 r6，见 §6。** 以下保留 r5 选项 B 批准正文，除 §6 明确调整处外继续有效。 保留 [r1 A+B 终验](checklist.md)、[r2 受阻及 r3 等待本人确认](tasks.md)，r4 仍为未批准的历史提案。本版替代尚未完成的 C1 分段预检、十分钟诊断和本次本机接入的分批批准。不得倒填旧阶段成功。与 [028 r6](../ARCH-BE-028-csharp-full-api-parity/spec.md) 分开执行，不接管其返工、验证或验收。
```

### 7.1 一次批准的权限边界

1. 批准后仅在本机 LocalBusinessDevelopment 副本，按本节替代 §1、§3、§5、§6 对本次启动、日常写入和 Agent 测试的限制。沿用 r5 B 同一 127.0.0.1:3307 开发库、原账号、原角色及 r6 配置投影。5190 只代理 18108，均限 IPv4 回环。TS 5191、Python 8000 及现有数据库服务不动。禁止 Agent 新建账号、提权、建库建表、迁移、DDL、改授权、抄库或改动他人数据。
2. **本人使用。** 本次精确批准可同时选择启动一次日常写入模式供本人使用。仅本人通过既有登录和真实页面，在原有角色、对象权限、数据范围、业务状态及明确管理职责内操作。正常保存、修改、删除、启停和退出会真实提交，共库另一端立即可见，回退程序不能撤销。后续重新启动仍默认只读，日常模式必须本人显式选择，不缓存同意、不自动恢复写模式。
3. **Agent 测试。** 仅允许 Development 按 §7.4 操作一条本轮全新、可完整删除的维保样本。不得代操作本人资料、用户与权限、密码、退出、其他业务、来源、生产计划、价格、设备配置或真实数据清理。禁止绕开页面直接发写请求、改前端代码、导出数据、故障注入及任何后台重试。本人允许的日常功能不等于授权 Agent 使用这些功能。
4. 每次只经 C# 提交一次，不双写、不切端补写。真实登录只使用本人现有合法账号，本人亲自在网页输入，不把登录信息发给 Agent。Agent 不读取或传递密码、验证码、令牌、Cookie、浏览器存储、授权头或用户资料，不保存浏览器状态、视频、网络包、跟踪或含业务内容截图。用户自行选择的身份须有测试所需权限，不能通过创建用户、模拟管理员、替换身份或绕过鉴权补足。

### 7.2 全部日常页面动作清单

从 [JS Registry](../../frontend-javascript/src/app/moduleRegistry.js)、实际组件事件和 API 调用逐项对照当前运行副本及 C# manifest。Development 记录「页面和按钮、方法与正式模板、模块及原权限、允许角色与拒绝、持久化和删除语义、验证方式」。下表只覆盖确有 JS 操作且后端已实现的交集。每行均在服务端按方法和精确模板放行，禁止按前缀或整组开放。页面无按钮或仅有旧封装的列为未提供，不制造 CRUD 或打开孤立写 API。

| 实际页面与调用依据 | 本人可操作的既有能力与限制 |
| --- | --- |
| [登录及个人菜单](../../frontend-javascript/src/api/auth.js)、[用户管理](../../frontend-javascript/src/app/system/api/user.js) | 登录、本人资料和改密、POST auth/logout。用户页原有新增、保存、重置密码、停用及删除仅按原管理员和自保护规则，删除为停用，禁止物理删用户。Agent 禁建号或改权。未接入的 refresh 封装不据此开放。 |
| [计划](../../frontend-javascript/src/app/plan/api/index.js)、[实绩](../../frontend-javascript/src/app/performance/api/index.js) | plans/upsert、performances/upsert 新增修改、现有补计划与人工反馈动作。共享和本地字段配置保存、单删与两种批删按版本、锁和历史引用保护。保留实绩锁、字段及冲突规则，禁止恢复旧派工、退役动作或增造整单删除。 |
| [质量](../../frontend-javascript/src/app/quality/api/index.js)、[排班](../../frontend-javascript/src/app/scheduling/api/index.js) | 质量新增的直接 axios POST results、results/upsert 编辑和字段配置保存。SPC 保持查询。排班记录新增和字段更新，版本增改、复制、生效和停用，班次增改及启停、班组和字段增改。遵守采用开关、独立配置权限和已生效保护。旧跳转不另开写入口。 |
| [维保、故障、停机](../../frontend-javascript/src/app/maintenance/api/records.js) | logs、fault-logs、stop-records 的 POST、PUT、DELETE，按记录种类分别授权。三台账现有删除为物理删除，须保留确认、目标、引用和冲突校验。字段保存和类型配置增改仅限原配置权限。业务维保台账与库结构维护分开。 |
| [设备](../../frontend-javascript/src/app/equipment/api/observations.js)、[监控](../../frontend-javascript/src/app/monitor/api/observations.js) | 指标组、指标、槽位绑定、卡片、曲线的新增和编辑，管理员对快照、历史样本的既有标注 PATCH。设备与监控共用的来源列表仅开放原管理页登记、编辑、启停和逻辑删除，保留标识、样本与回执。不得直接写采集事实或启用机器接入。 |
| [能源](../../frontend-javascript/src/app/energy/api/observations.js)、[定价](../../frontend-javascript/src/app/energy/api/pricing.js) | 表计、采样组、指标、曲线 v2 增改、样本标注、来源登记编辑启停与软删，价格项目增改、小时价格保存。核查询参数和复合键、来源不可复用及既有范围。定价独立于观测 profile。 |
| [采集来源](../../frontend-javascript/src/app/acquisition-data/api/index.js) | 仅已采用且原管理员可用的 POST、PATCH admin/acquisition-sources，限库内管理登记和原更新动作。明确启停可能影响后续接收。实时和历史仍只读，禁止 PLC 通信、消费者、租约、发布、投递及机器上传。 |
| [系统导航](../../frontend-javascript/src/app/system/manifest.js)及其他入口 | 系统当前仅挂用户页。[字典](../../frontend-javascript/src/app/system/api/dict.js)虽有 CRUD 封装，未查见管理页。字典、项目 API、无页面别名、样例及历史兼容入口不作为本轮写入口。仅本地的筛选、偏好和导出不变，不新增外发、导入或批量写通道。 |

来源管理会改变后续接收资格，属于敏感配置，只能本人按既有权限明确操作。涉及机器凭据、真实命令、设备执行、外发或结构维护的动作继续关闭。原权限或依赖不能证明时，报告具体入口、原因与未开放项，不允许通过扩大 profile 投影、打开匿名接口、伪造成功或修改真实配置解决。

### 7.3 副本和切换

- 仅在 `.local/ARCH-BE-025/r7/` 从 r6 已核 C# 副本和 r5 现用 JS 公开源码建候选。核对正式 JS 与运行副本差异。保留 r6 可启动前像、辅助、指纹和私有 HOME。不得复制旧秘密或加载整套 .env。仅复用已批 r5 原生秘密来源及 r6 白名单投影，按需只读重核目标、权限、受影响表列、外键、触发器、撤销清理和事务条件。不扩大原账号权限。旧预检的阻断条件与可选目录故障隔离仍有效。
- r6 的 LocalBusinessBoundary 只放行查询与登录，SharedDevStartup 拒绝 daily，SharedDatabase.Verify 对连接设置 READ ONLY。按当前路由重算写名单，不能直接还原不完整的 r5 列表。仅显式日常实例可接受有权写入，校验每个实际借出连接的身份、授权和读写状态，默认及回退实例保持只读，不能仅以 AllowLogoutInsert、前端按钮或可写数据库账号作为放行条件。仅日常实例允许既有退出撤销追加，保留独立签名、原 jti、权限即时重查、事务、上海时间、错误和日志脱敏。核 [JS logout](../../frontend-javascript/src/store/user.js) 即使 API 失败也会清本地状态，不以跳转证明撤销，空正文仅撤销当前 access。
- 本轮明确批准后，Development 可在无未保存操作、无在途请求且 PID、属主、目录、端口和运行指纹相符时，定向切换本任务 18108 至本次显式日常实例。沿用现有 5190，仅确需刷新启动配置时停换本任务 5190。不得代输本人确认、伪造终端输入或永久改默认。将本次范围批准与以后本人手动启动区分，进程退出不自动恢复写模式。换版派生独立会话材料，重新登录。前置不足则保留 r6，切换失败或出现未受控写风险，停止本次写入并在核清在途后恢复原只读实例。禁止接管其他进程。
- 写面限副本内 Program.cs、Configuration/{SharedDevStartup,TaskModules,LocalQuerySettings}.cs、Common/Errors/LocalBusinessBoundary.cs、Infrastructure/Persistence/SharedDatabase.cs、必要的本机模式授权与路由装配、对应测试、启动和预检辅助。仅为日常操作放行与安全约束，禁止改业务合同、公共鉴权、原角色、数据库结构或删除实现。正式树、JS、TS、Python、依赖、部署、Git 和 028 不动。Development 仅另写本任务 tasks.md，fresh Verification 仅写 checklist.md，角色和工具链沿用 §5。

### 7.4 Development 唯一真实写入用例

1. **入口及前置。** 使用 [维保台账](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue) `http://127.0.0.1:5190/maintenance/log`。该页面按 equipmentCode 筛选，具备新增、编辑、删除确认和刷新。C# RecordStore 对 maintenance_logs 按 id 物理删除。核本人具备 maintenance.records.write、现有可用保养类型和必填配置可满足，不新建类型或改变配置。先用只读元数据排除下游引用、触发副作用、联动或不可清退风险。不能证明安全则不写。
2. **本人登录一次。** Development 以已有 Playwright 在本任务私有环境打开非持久、有头浏览器和普通登录页。暂停自动化交本人输入，等本人确认登录完成才继续。已经本人明确指定且可安全隔离的同版专属页面会话也可直接通过页面使用。禁止访问其他会话、自动读取登录输入、拦截请求或导出身份。仅操作可见业务控件，不利用页面脚本、开发者接口、重放或后台 API 提交。仅检查必要控件、样本行和计数，不采集、展示或保存其他记录。
3. **一条记录，三次写入。** 本轮生成唯一合成设备编码 `QA025-` 加 16 位随机十六进制字符。清除其他筛选后按编码查重，必须零匹配。使用当前已启用的合法保养类型、上海当日、合成操作人和内容 `QA025-A`，不绑定真实设备、产线或生产任务，不设周期。清除表单默认带入的本人姓名。若需真实身份、不可完成的自定义必填值或关联真实对象，停止。新增保存一次，刷新按编码确认仅一条，核详情与新 id。只把该条内容改为 `QA025-B` 一次，再刷新核对。删除前复核同一 id、编码、内容、未被他人变更且无引用，确认框 id 与编码均匹配才单次删除。刷新同筛选确认零条。全程只允许该样本的一次 POST、一次 PUT、一次 DELETE，禁止补写、批量、再建第二条或改动原记录。
4. **核账与清退。** 仅允许通过已核账号在只读事务参数化查询 maintenance_logs，限定本轮精确编码和已知 id，核行数、标记匹配和有无引用，回滚并保留脱敏断言。正常删除后独立确认已无样本。任何异常、超时、结果未知、标识冲突、会话失效或意外副作用立即停写，只读核账，不重发、不切端、不用 SQL 清理。未能完成删除则明确报告残留和具体处置需求，待本人决定，不再执行其他写入。删除不复位自增，可能留有审计、日志、备份记录和短暂统计影响。不得删除审计或其他数据。结束关闭专属上下文并销毁临时浏览器资料，不额外提交退出。
5. **无真实测试条件。** 缺少可用登录或权限、页面不可达、无法安全隔离时，可改用仅存在于独立测试工程的无库合成宿主，复用正式鉴权及路由并替换存储，或用无库事务替身验证提交与回滚。不得在真实 3307 内用回滚试写、创建测试用户、启动免鉴权服务或接入日常入口。仅列模拟证据，真实 CRUD 标为未测或阻塞，不作为真实通过。

### 7.5 验收与保留

1. 先锁定构建和定向无库验证，再切换。按 §7.2 逐操作核新增名单和拒绝面，覆盖未登录、过期、错票、只读直调、越权、仅查询、合法角色、模块停用、路径别名及机器端拒绝。重点验证来源变更、价格、排班生效、账号、改密、退出撤销、软删除和批量字段保护，使用合成身份和替身，不在真实库测试这些动作。核 r6 查询投影、启动失败及只读回退未退化。
2. 区分已接通、受限、无 UI、无库实测、本人反馈、真实浏览器与 SQL 核账。存在真实用例残留或未解决的越权风险时不得报通过。fresh QA 独立复核差异、定向无库测试及脱敏证据，不再连接真实库或重复 CRUD。保留 r6 QA 历史，按原要求等待正式整合和 Owner 终验。无权重启 028。
3. 交付本人当前入口、模式、停止和恢复方式。本人正在使用的日常实例及 r5/r6 回退资源按原条件保留，临时测试资料及时定向清退。记录路径、归属、原因和回收条件。PM 无临时资源。

**送审时建议问题，仅供历史核对。实际确认问题及批准原话见 §7 开头。**

是否批准 ARCH-BE-025 r7，按 §7 在现有 5190 → 18108 → 3307 本机副本启用本人原权限内的日常写入与退出，在无未保存或在途操作时仅切换本任务实例并保留 r6 只读回退？您在专属浏览器亲自登录一次后，允许 Development 仅通过维保页面新增、修改、删除一条全新随机样本并只读核账，接受共库短暂可见、自增和审计痕迹，异常停写不重发。其他敏感动作仅无库验证，不建账号、不改权限和表结构，028 继续暂停。

## 8. ARCH-BE-025 r8 正式源码接通增量（owner_approved）

本节已生效。 保留 [r7 开发记录](tasks.md) 和 [副本 API 接通 QA 结论](checklist.md)。本人已将目标收窄到 API 接通，真实 CRUD 未测。本节仅替代 §4–7 中等待 028 解冻、仅用副本、启动换版和本轮验收的相应要求。025 可先整合并独立交验。028 继续暂停，不改任务、原候选或失败证据，不启动验证，不宣称其通过。

### 8.1 正式交付范围

1. Development 先锁定当前正式树实际内容（含未提交和未跟踪文件），留存受影响文件前像、差异和摘要。以 025 的 r5/base 对 r7/work 做三方核对，只整合下列 11 个源码、测试和清单文件的本机模式增量。路径相对 `platform-world/backend-csharp/`，包括 `Program.cs`、`Configuration/{LocalQuerySettings,SharedDevStartup,TaskModules}.cs`、`Common/Errors/LocalBusinessBoundary.cs`、`Infrastructure/Persistence/SharedDatabase.cs`、`app/Acquisition/Endpoint.cs`、`app/Observation/Profile.cs`、`read-columns.txt`、`tests/AIIS.Backend.Tests/{Auth/SessionTests,Configuration/LocalBusinessTests}.cs`。特别保留采集、注册、认证和目录校验的原有非本机行为。逐处保留并行变更，不以副本覆盖目录、不复原 HEAD。语义冲突无法独立分离则停该项并报告。
2. 另限该工程 `scripts/local_business.py` 及 scripts 下必需的预检与目录投影辅助、双语 README、CODE_INDEX.md。吸收原辅助的必要逻辑，删除对临时源码、脚本、依赖、硬编码 PID 和旧构建路径的运行依赖。文档给出实际可复用的构建、只读启动、本人显式日常启动、停止及恢复命令。裸运行仅帮助。沿用 §5 技能、工具链与角色分工。禁止改 JS、TS、Python 后端、公共合同、依赖锁、部署和 Git 版本。
3. 直接使用正式 JS 工程及其依赖和正式 C# Release 产物。仅对子进程显式指定 IPv4 回环、5190 严格端口、相对 /api/v1、代理 http://127.0.0.1:18108，关闭 mock 和演示账号，禁止回落 8000 或通配监听。核 Vite 实际加载及暴露字段，不能安全限定则停止。沿用 r5 B 原专用 HOME、独立签名、3307 现有目标和账号及 r6 只读投影。仅按原授权读取必要配置并执行只读预检，不代填、改写、复制或输出真实配置和秘密。保留库级广权、现有网络及 TLS 风险边界，不改授权、结构、数据或现有数据库服务。

### 8.2 一次换版和最小验收

1. 仅在本人此次批准并确认已保存、无在途、属主与实例指纹相符、正式构建及预检通过后，定向停换本任务 5190 和 18108 一次，启用 §7 原角色的日常模式。会话独立，使用时重新登录。保留原只读回退，失败时核清在途后恢复已核只读入口，不自动恢复写模式，不接管其他进程。日常操作会真实提交，程序回退不能撤销。后续默认只读，日常模式仍需本人显式选择。
2. 只做锁定还原、Release 构建、差异和入口核对。静态比对 r7 的 83 个 GET、74 项日常名单及认证边界，不扩角色、机器、维护或匿名面。核正式运行路径、构建指纹、监听和代理，首页及健康 200、5190 代理未登录 me 401，结合只读预检分别说明目标与可达性。不要求本人配合登录，不发业务写请求，不做 §7.4 样本、SQL 核账、全量回归或 028 测试。未登录连通不能证明实际持久化。
3. Development 仅在 tasks.md 补交本次差异、构建、启动和脱敏结果。fresh Verification 仅在 checklist.md 定向核对差异与上述证据，不重复切换、连库或全测。列明正式整合、当前可用性和未测项，交本人终验。按 §7.5 保留回退至确认停用和终验后，保护专用配置和并行资源。

**Human Owner 批准原话（PM 代录）**

> 批准 ARCH-BE-025 r8，已保存操作，直接整合正式源码并换版，保持日常读写，仅验证 API 接通，028 继续暂停。

本次为范围批准，交 Development，尚未终验。

**历史复算**　取本文件前 475 行，将第 2、6、18、460、462 行依次还原为下列前五行，再追加第六行。UTF-8 每行含 LF，送审稿 SHA-256 为 `cfa2d8d96fe4fedee8d159b7da178ad1fdd5e08265c8ce6a6384ccf31467e39c`。取复原稿前 458 行即 r7 批准稿，SHA-256 为 `a94e013fabaaa9db73ac33e10b48bc69cff890a0ad3fae7385deb003c46cc8a3`。

```text
Revision: r7
Handoff: Human Owner 已批准 ARCH-BE-025 r7 §7，交 Development 启用本次日常写入并按 §7.4 实测一条维保样本。028 继续暂停，待独立复核与终验
**当前生效版本为 r7，见 §7。** 以下保留 r5 B 和 r6 批准正文，除 §6、§7 明确调整处外继续有效。 保留 [r1 A+B 终验](checklist.md)、[r2 受阻及 r3 等待本人确认](tasks.md)，r4 仍为未批准的历史提案。本版替代尚未完成的 C1 分段预检、十分钟诊断和本次本机接入的分批批准。不得倒填旧阶段成功。与 [028 r6](../ARCH-BE-028-csharp-full-api-parity/spec.md) 分开执行，不接管其返工、验证或验收。
## 8. ARCH-BE-025 r8 正式源码接通增量（draft，待 Human Owner 批准）
本节尚未生效。前 458 行仍为 r7 批准原文，含末行 LF 的 SHA-256 为 `a94e013fabaaa9db73ac33e10b48bc69cff890a0ad3fae7385deb003c46cc8a3`。保留 [r7 开发记录](tasks.md) 和 [副本 API 接通 QA 结论](checklist.md)。本人已将目标收窄到 API 接通，真实 CRUD 未测。本节获批后仅替代 §4–7 中等待 028 解冻、仅用副本、启动换版和本轮验收的相应要求。025 可先整合并独立交验。028 继续暂停，不改任务、原候选或失败证据，不启动验证，不宣称其通过。
**建议批准原话**「批准 ARCH-BE-025 r8 §8，已保存操作，允许整合正式源码并换版一次，启用原日常模式，仅核 API 接通，不试写，028 继续暂停。」
```

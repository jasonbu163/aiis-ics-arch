Task ID: ARCH-BE-020
Revision: r5
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r5，交 Development 按 R1–R3 只读预检并在当前窗口定向停换一次。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: JS 与 C# 正式工程独立开发启动
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Depends On: ARCH-BE-020 r4、ARCH-BE-025 r8 已终验

# r5 已批准 · 本机改用两个原生启动命令

将[025 r8 联合入口](../ARCH-BE-025-csharp-shared-dev-auth/checklist.md)换成[已验收 r4](checklist.md) 的原生入口。仅限原 macOS arm64 开发机一次短暂停机，保留 JS 5190 → C# 18108 → 现有开发库 3307。**成功后留在只读模式，原日常写入暂时不可用。** TS 5191 → Python 8000 不动。批准前不检查个人文件、端口或数据库。

## 1. R1 · 一次准备，原服务先保持运行

批准后由 Development 按 [C#](../../backend-csharp/README.zh-CN.md) 和 [JS](../../frontend-javascript/README.zh-CN.md) 使用正式树与既有锁定工具链。核对当前进程属主、启动路径、代理、原 Release 产物和依赖，保留原启动器、Release 和配置。用原 [local_business.py](../../backend-csharp/scripts/local_business.py) 的 `check` 核实只读预检及回退前提，不启动第二套服务。不得把历史无库替身当作真实预检。

旧管道隔离验证曾超时。[预检](../../backend-csharp/scripts/local_preflight.py) 会接受 DLL 返回 4 的 `catalog_unavailable`，外层退出 0 不能单独放行。原观测已启用时必须取得 `target_schema_grants_catalog_ok`，仅确认原观测已关闭时才允许不带目录。超时、结果不明、已启用的目录不可用、授权或能力不一致均不得停旧。

停旧前仅在本机内存一次性提取下表非秘密项，按两端样例准备选择文件及必要投影，不落盘。路径相对 `platform-world/`。禁用整份导入、执行、插值、转储和自动同步。原启动器预检与必要的回退沿用同一白名单。

| 仅准读取的来源 | 仅准新建的持久文件 |
| --- | --- |
| `backend-python/.env` 的 API_PERMISSION_MODE、SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON、SCHEDULING_ADOPTED、PLC_FACTS_V2_ENABLED、OBSERVATION_ENABLED、OBSERVATION_PROFILE_FILE | `backend-csharp/.local-business.json`，固定 source 为 native、permissionMode 为 actions，保留两角色动作顺序及采用开关，仅引用下述投影。 |
| 仅启用观测时，按 [025 投影规则](../../backend-csharp/scripts/local_preflight.py) 在内存校验上述唯一指向的私有目录文件 | `~/.local/share/aiis/ARCH-BE-020-r5/observation.json`，仅含[原生允许的查询字段](../../backend-csharp/Configuration/LocalObservationCatalog.cs)。不保存机器密钥、摘要、写授权或原文件。 |
| `frontend-javascript/.env` 的 VITE_SUPERVISOR_PAGE_ACCESS_JSON、VITE_OPERATOR_PAGE_ACCESS_JSON、VITE_SCHEDULING_ADOPTED | `frontend-javascript/.local-business.json`，仅两角色页面列表和排班标志。 |

本人属主、私有新目录 0700、文件 0600、无链接。选择文件须已忽略且不对外提供。已有同名文件、来源冲突、权限或目录能力不一致即停，不覆盖、不降级切换。只允许既有启动及预检代码只读使用 `~/.local/share/aiis/ARCH-BE-025-r5` 下专属 User Secrets。禁止人工或代理列值、复制、改写、重置、读取 Python 数据库参数或切换 compatibility。此后源授权变化需同步审查原生快照，不能假定自动跟随。

## 2. R2 · 一次切换与失败恢复

1. 确认原可信网络和风险仍被接受。仅原 127.0.0.1:3307 同库同表同应用账号。核对 UUID、实际身份和授权、TLS、SQL 模式、上海时间、所需表列和约束、只读事务及回滚。保留原库级广权、可能通配监听和 TLS 未校验服务器身份风险。应用只读不能证明数据库账号强制只读。缺证、变化或预检失败，保持旧服务。
2. 本人已保存、无在途及结果未知的操作，停机窗口仍有效时，仅停已识别的联合实例，确认两端口释放。此时才按表独占新建必要投影及两份私有选择文件。在后端交互终端运行 `dotnet run`，真实只读预检通过并显示 `local_read_only` 后，在 JS 目录运行 `pnpm dev`，仅此启动进程不继承 `VITE_*` 覆盖。不更换端口或回落 8000。无可持续交互终端或回退条件时不得停旧。
3. 停旧后如遇文件冲突、启动或核对失败、新端目录或其他能力意外降级，立即转入回退。排空并仅停新实例，撤出本次新建且未被他人修改的文件，按原入口 `local_business.py read-only` 恢复并复核下表通路。目标身份或安全条件失效时禁止重连，恢复受阻立即报告中断与原因。禁止自动恢复日常写入、重试未知提交、换端补写或回滚数据。
4. 切换、恢复或重启后本人重新登录。后续确需写入时，仅本人保存并排空后停止只读 API，交互执行 `dotnet run -- --local-mode=daily`，确认 `local_daily`。仅该进程有效，裸命令重启恢复只读。保存、退出可能真实写库，重启不能撤销。r5 不代启日常、不登录、不退出、不试写。

## 3. R3 · 只验换版

| 验收项 | 通过条件 |
| --- | --- |
| AC1 | 正式源码及旧入口可追溯，原生权限、页面、采用项、目录能力与原入口一致。既有 83 GET、74 项日常边界不变。只读预检有脱敏结果。 |
| AC2 | 进程来自正式目录，仅回环 5190、18108。首页与 API /health 均 200，经 5190 的匿名 /api/v1/auth/me 为 401。核实代理实际指向 18108，未干预 5191、8000。仅证明只读接通。 |
| AC3 | 记录切换后模式、原入口恢复条件和未测项。只审恢复路径，不注入故障。失败恢复成功仍不算原生换版通过。 |

按 aiis、project-governance、backend-arch、backend-script-tooling、frontend-ui 交接。除上表文件、正常构建缓存及运行日志，仅在 `.local/ARCH-BE-020/r5/` 存临时工作与脱敏证据。Development 续记 [tasks.md](tasks.md)。fresh Verification 仅在 [checklist.md](checklist.md) 独立核对正式入口、差异与脱敏证据，不重复停换、连库或读取私有文件。终验后定向清退临时资源，保留现用配置、服务和回退入口。禁改源码、依赖、数据库、授权和其他服务，禁重开 028、Docker、GitHub、tag、发布或部署。

## Human Owner 范围批准 · 2026-12-23（上海时间）

主协调者转达本人原话，PM 代录。

> 批准 ARCH-BE-020 r5，确认当前网络可信并接受既有开发库风险，允许按白名单生成原生配置、只读预检和一次停换，成功保留只读，失败按规格恢复只读。我已保存且无在途操作，现在可以切换。Windows 实机验证先不做。

仅批准本次 r5 范围，停机前仍须满足 R1、R2。未授权日常写入或 Windows 实机验证，尚未终验。送审稿 SHA-256 为 `fbbeb3742da77b9674a22810d1815ab908976f734c1065e9e1a2f109bcb883cd`。复算时将第 3、6、16 行依次还原为下列前三行，以第四行及一个空行替换本节至附录标题之前的全部内容，并将附录说明中的「r5 已批准，未终验」还原为「r5 未批准」。保持 UTF-8、LF。

```text
Status: draft
Handoff: 待 Human Owner 批准本机一次只读换版并确认可停机窗口。
# r5 待审 · 本机改用两个原生启动命令
**建议批准语**「批准 ARCH-BE-020 r5，确认当前网络可信并接受既有开发库风险，允许按白名单生成原生配置、只读预检和一次停换，成功保留只读，失败按规格恢复只读。我已保存且无在途操作，可在本次会话现在切换。」如另约窗口，写明上海时间起止，停机前再核保存状态。
```

## 附录 · r4 批准原文及此前历史

以下自 Task ID 至文件末尾原字节 SHA-256 为 `e35ee6db8bfd5500ea69d6ab948883c6d02820e33cb22955f96021d0719312c7`。r4 终验见 checklist，r5 已批准，未终验。

Task ID: ARCH-BE-020
Revision: r4
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r4，交 Development 实施 C# 和 JS 原生独立启动，仅隔离验证，不动现用服务和真实配置。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: JS 与 C# 正式工程独立开发启动
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-017, ARCH-BE-021, ARCH-BE-022, ARCH-BE-025, ARCH-BE-026, ARCH-BE-027

# 本机直接启动 JS 与 C# · r4 已批准

以 [025 r8 已终验入口](../ARCH-BE-025-csharp-shared-dev-auth/checklist.md) 为基线。保留 [020 r2 终验](checklist.md)和[开发证据](tasks.md)。r3 自动读取 Python 数据库密码的提议未批准，本版取消。现用 [启动器](../../backend-csharp/scripts/local_business.py) 和 [预检](../../backend-csharp/scripts/local_preflight.py) 保留至另批换版。本轮仅授权实现及隔离验证。

## 1. 开发者入口

本人一次性选择本机开发模式后，在两个正式目录各开一个终端，无需 Python、uv、.venv、启动包装器或临时工作树。沿用锁定的 .NET SDK、Node 与 pnpm。任一端均可独立停止或重启。

| 目录 | 命令 | 结果 |
| --- | --- | --- |
| `platform-world/backend-csharp/` | `dotnet run` | Development，127.0.0.1:18108，仅本机业务只读 |
| 同上，先停止只读实例 | `dotnet run -- --local-mode=daily` | 仅本人交互终端本次显式启用日常读写，退出后不记忆。重新执行裸命令恢复只读 |
| `platform-world/frontend-javascript/` | `pnpm dev` | 127.0.0.1:5190，/api/v1 仅代理至 127.0.0.1:18108 |

本人在各工程创建 Git 忽略的专用非秘密选择文件 `.local-business.json`，仅本机源码开发识别。示例、准确字段及禁用步骤写入两端 README。无文件保留原入口，有文件但无效则明确失败，禁止回落到 Python 8000。文件不纳入发布、构建或静态服务，禁止服务器将后端配置暴露给浏览器。旧入口和新入口不得同时占用相同端口。切换后重新登录，退出和保存可能真实提交，回退程序不能撤销。

## 2. 原生配置及原权限

1. **后端。** 将原管道输入和预检改为本机专用 C# 原生读取与验证，保留旧启动协议且禁止混用。仅 Development、正式源码目录、LocalBusinessDevelopment 允许启用。普通键沿用 ASP.NET Core 优先级，专用受保护键拒绝覆盖、重复或混源。只读加载本人原 `~/.local/share/aiis/ARCH-BE-025-r5` 下既有 .NET User Secrets，校验归属、权限、路径及链接。禁止修改 HOME、自动代填或复制密码、从 Python 读库连接、复用签名或会话。保留 SigningKey、BindingKey 分离及原强度、会话隔离和密钥轮换约束。缺失、无效或冲突即停。
2. **模块。** 按 025 同一集合显式装配 User/SharedDev、Task、PlanWorkflow、Performance、Service、UserManagement、Project、SystemDictionary、Scheduling、Quality、Maintenance、Observation、Energy、Acquisition。校验依赖和 Scheduling、Acquisition 的 Adopted 开关。ControlAgent、SchemaMaintenance 关闭。保留 actions、原用户角色及对象范围、原 83 个 GET 和 74 个日常操作边界及登录规则。不得通过开模块扩大用户、匿名、Integration、机器接收、控制或维护权限。日常模式仅按原授权单端提交一次，未知结果不重试。
3. **非秘密配置。** 后端选择文件明示 native 或 compatibility。native 独立提供采用开关、角色 actions 清单与已验证的非秘密观测目录，允许本人显式提供白名单投影，不自动导入。compatibility 仅按本人显式选择，由 C# 只读解析固定同级 backend-python/.env 的 API_PERMISSION_MODE、SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON、SCHEDULING_ADOPTED、PLC_FACTS_V2_ENABLED、OBSERVATION_ENABLED、OBSERVATION_PROFILE_FILE。禁止执行、插值、加载其他键、登录秘密或 Python 代码。不得因原生配置失败自动切源。两路同样严格校验类型、重复、角色过滤、五项观测附加权限及目录来源、目标、设备、producerId 冲突、表计、读域和历史规则。兼容读取 profile 仅在内存投影，机器凭据及摘要不得进入投影、日志或产物。权限不明拒绝。目录缺失或目标不符关闭相关能力，保留独立查询并报告受限。
4. **数据库。** 开始监听前保留 025 的只读预检、每连接校验和只读回退。仅已核 127.0.0.1:3307 同库同表同账号，核 UUID、身份、实际权限、表列和约束、TLS、SQL 模式、上海时区及事务读写状态。不锁全库 revision，不建库、改权、迁移或改历史数据。保留现有库级广权、通配监听和 TLS 不验证服务器身份风险，仅适用原可信开发环境。
5. **前端。** 选择文件只启用本机代理和既有公开页面配置。仅允许主管、操作员页面权限和排班采用标志，按原 Registry 校验，可显式沿用 JS 自身上述三项。禁用自动加载其他 VITE 键、mock、演示账号及浏览器自动打开，严格端口和回环，拒绝冲突覆盖。JS 不读后端配置、无需密钥。API 未启动时明确失败，不换端。TS 5191 与 Python 8000 不动。

## 3. 交付和验证

- 批准后 Development 仅改正式 backend-csharp 的 Program.cs、Configuration、既有 SharedDatabase 和本机边界必要衔接、项目输出排除及定向测试，frontend-javascript 的 Vite 开发配置、必要的配置辅助及测试，两工程选择文件样例、忽略规则、双语 README 和必要 CODE_INDEX。禁止修改业务实现、依赖锁、真实配置、旧启动脚本和默认非本机行为。沿用 aiis、project-governance、backend-arch、backend-script-tooling、frontend-ui。Development 仅记 tasks.md，fresh Verification 仅记 checklist.md。
- 仅用任务专属隔离 HOME、合成权限和无库替身，锁定构建并实跑两条入口。隔离端口验证健康、首页 200、匿名 me 401、后端离线不回落。用合成配置核两种来源、目录降级、身份或权限异常拒绝、只读与显式日常边界、重启回退、无秘密外泄及旧入口兼容。正式端口被占时不抢占，用隔离副本仅替换测试端口并静态核正式值。QA 仅定向复核差异与关键拒绝项。分列正式整合、隔离实测和目标尚未切换，待本人终验。
- 不访问真实配置或 3307，不试写、不停换现用服务，不恢复 028 或全量 QA。本人实际启用、只读接库预检与停换另批。JS + C# Docker 部署归 [021 r3](../ARCH-BE-021-csharp-docker-delivery/spec.md)，Windows 交付归 [017 r2](../ARCH-BE-017-csharp-windows-delivery/spec.md)，均独立审阅。无发布或部署授权。

**Human Owner 批准原话（PM 代录）**

> 批准 ARCH-BE-020 r4，先实施 C# 和 JS 原生独立启动，仅做隔离验证，现用服务和真实配置不动。

仅范围批准，未终验。送审稿 SHA-256 为 `67fed8a70f73fe8c1386c4f504bb9aa26391f24c2389979aa17ee48d13be6a92`。复算时将第 3、6、16、18 行依次还原为下列前四行，再将本段从批准原话标题至代码块末行（含）替换为第五行，保留其余内容及 LF。

```text
Status: draft
Handoff: 待 Human Owner 审阅 r4。仅本机原生启动与隔离验证，不授权换版。
# 本机直接启动 JS 与 C# · r4 待审
以 [025 r8 已终验入口](../ARCH-BE-025-csharp-shared-dev-auth/checklist.md) 为基线。保留 [020 r2 终验](checklist.md)和[开发证据](tasks.md)。r3 自动读取 Python 数据库密码的提议未批准，本版取消。现用 [启动器](../../backend-csharp/scripts/local_business.py) 和 [预检](../../backend-csharp/scripts/local_preflight.py) 保留至另批换版。此轮仅审阅。
**建议批准原话**「批准 ARCH-BE-020 r4，实施 C# 与 JS 原生独立开发启动，仅隔离验证，现用服务和真实配置不动。」
```

## 附录 · r3 未批准原稿及 r2 已验收历史

以下原文 SHA-256 为 `8fc098a9380c300c00c8d2f1fd80da26420f56b10560e60182e00d646361f4b2`。

Task ID: ARCH-BE-020
Revision: r3
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 审阅并精确批准 r3。仅拟实施宿主开发配置与隔离无库验证。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# SharedDev 原生连接优先与 Python 开发配置兜底
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-017, ARCH-BE-021, ARCH-BE-022, ARCH-BE-025, ARCH-BE-026, ARCH-BE-027

# C# 开发启动时复用 Python 的数据库连接

**审阅结论。** 已配好 C# 的开发者继续用原配置。首次接入可省去复制 MySQL 密码和拼连接串。完成独立目标确认、安全配置与授权后，在 `platform-world/backend-csharp/` 执行 `dotnet run`，原生连接全部缺失或为空字符串时自动读取同级 Python 工程的五项连接参数。仅有 Python 文件不能启动业务。当前源码仍按[原生配置](../../backend-csharp/Configuration/SharedDevStartup.cs)运行。

**现在可以暂缓手填 User Secrets。** r3 仍需一次可信配置，保留 User Secrets 作为开发安全配置来源。建议在 [025](../ARCH-BE-025-csharp-shared-dev-auth/spec.md) 后续单独审阅本机引导，核验目标并由本人确认后再安全填入独立配置，避免逐项手输。020 不提供引导、不自动制钥或写 Secrets、不把首次遇到的实例当成可信目标。

## 1. 连接选择

**R01 普通配置。** 沿用 ASP.NET Core，应用键从高到低为命令行、进程环境、仅 Development 的 User Secrets、环境 JSON、appsettings.json。宿主环境、地址、日志、上海时区和模块依赖仍按现有校验。正式入口要求显式启用 User。旧匿名 Plan 的 `Database:ConnectionString` 和独立认证的 `UserDatabase:ConnectionString` 均不参与兜底。

**R02 安全例外。** `Modules:User:Enabled=true` 且 `Modules:User:Store=SharedDev`，Store 仅一个来源。除下述连接特例，`SharedDev` 节仍仅允许 Development User Secrets，拒绝其他来源、重复、未知键和嵌套，即使同值也拒绝。新增布尔键 `SharedDev:UsePythonEnvFallback`，缺省 false，显式空或非法值拒绝。先校验模式、独立安全项和来源，再按下表选择一次。连接组仅指 `SharedDev:ConnectionString` 内的五个字段。

仅宿主源码 Development 的非隔离模式（Isolation=None）允许连接键单独来自一份 appsettings.json、appsettings.Development.json 或 User Secrets。逐层检查，只有一个来源可提供非空连接，低优先级空字符串可作占位。高层空串掩盖低层非空、多处非空（含同值）、任一 null 或纯空白均拒绝。仓内 appsettings.json 受版本控制，环境 JSON 也可能被提交或复制到输出。两类 JSON 的连接示例与验证只用隔离合成值，仓内 JSON 禁填真实秘密。原生实密首选 User Secrets。命令行或进程变量传入 SharedDev 键仍拒绝。所有专属隔离组仍只接受原有 User Secrets。

| 启动输入 | 唯一结果 |
| --- | --- |
| 原生连接完整合法 | 使用原生连接。即使开关开启也不探测文件是否存在。 |
| 原生连接为 null、纯空白、残缺、非法、重复、别名冲突或与确认值不符 | 启动失败，不读取文件，不补单项。 |
| 所有允许来源的原生连接键均缺席或为明确空字符串 `""`，且满足 R03 | 启动时从固定文件一次取齐五项。任何失败均停止。 |
| 其余情况 | 沿用原模式校验。SharedDev 缺连接即失败，其他模式不查文件。 |

不热切换，不在连接或认证失败后换来源。原生和文件均只接受 Server、Port、Database、User ID、Password 各一次。保留 [SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 的现有解析与限制，包括拒绝密码含分号。文件值经驱动构造并核对五项往返一致，禁止字符串拼接或附加驱动选项。

**R03 仅宿主源码开发可回退。** 开关为 true，Development，明确 `SharedDev:Isolation=None`，退出写入关闭，Task 和 PlanWorkflow 均关闭。仅认可从 API 工程目录启动、内容根与该目录一致且存在 `AIIS.Backend.Api.csproj` 的源码布局。容器标记、发布目录或路径不符均不得回退。唯一文件为该根的 `../backend-python/.env`，拒绝目录或文件链接、重解析点、非常规文件及越界。不得向上搜索、接受路径参数或查找其他模板。回退时若进程已有下列任一同名变量，拒绝歧义，不叠加 Python 进程覆盖。Python 进程的实际目标另行确认。

**R04 文件语法。** 对照[公开模板](../../backend-python/.env.example)，只取 `MYSQL_HOST、MYSQL_PORT、MYSQL_DATABASE、MYSQL_USER、MYSQL_PASSWORD`，依次映射 Server、Port、Database、User ID、Password。严格 UTF-8，允许文件头 BOM、LF/CRLF、空行、整行 # 注释和单行 KEY=VALUE。忽略其他合法单行赋值，不解释其值。白名单键必须大写且各出现一次。缺项、空白、大小写变体、重复同值、语法不明、跨行或不闭合均拒绝。忽略等号两边及值外空白。无引号值不含空白、引号或 #。成对单引号或双引号内保留空格、#、等号、普通美元符和另一种引号。仅引号外以空白分隔的 # 可开始尾注。目标值含分号、反斜杠转义歧义、变量插值、命令替换、反引号或控制字符即拒绝。禁止 source、执行、展开、加载整套 Python 设置、注入全局配置或环境。仅在内存中使用，不落盘或传给子进程。

**R05 目标与权限。** 文件仅允许字面 `127.0.0.1:3307`。库名、非 root 应用账号必须匹配独立提供的 `SharedDev:Database、Account`，另需非空 D 格式 `ServerUuid` 和不同的 `SigningKeyBase64、BindingKeyBase64`（解码各至少 32 字节）。禁止从 Python 派生或复用 JWT、权限、会话、开关。保留原生隔离端口 3325–3328、各库与分账号限制、互斥旧配置、TLS、实例和账号核验、严格 SQL 模式、上海时区及表检查。启动只解析，不连库。真实请求阶段的校验不前移、不跳过。回退时 `AllowLogoutInsert` 仅缺省或 false，禁止开启退出写入。可写账号下应用限制无法证明数据库强制只读。

## 2. 独立部署的约定

| 场景 | 后续交付要求 | r3 验收界线 |
| --- | --- | --- |
| [021 Docker](../ARCH-BE-021-csharp-docker-delivery/spec.md) | 部署端只注入获准的原生键和独立密钥。需复用外部参数时由部署端筛选五项并组装完整原生连接，核对容器网络目标。禁止整份 Python env_file、挂载开发 Secrets、镜像或构建参数带密。 | 合成进程验证容器不走源码回退。不改 Compose、不启容器。 |
| [017 Windows EXE](../ARCH-BE-017-csharp-windows-delivery/spec.md) | 原生配置优先，另可显式启用 EXE 目录旁独立受保护的 .env，仅按五项整组回退。禁止按工作目录搜索或随包分发实值文件。 | 模拟无源码目录及诱饵文件，验证当前入口不读取。不实现 EXE 旁读取、不打包。 |

两者均应脱离 Python 源码和开发 User Secrets。当前 [UserStartup](../../backend-csharp/Configuration/UserStartup.cs) 限 Development，[监听](../../backend-csharp/Configuration/ConfigurationSources.cs) 仅允许 HTTP 127.0.0.1。生产身份、密钥注入、网络与启动验收分别交 021、017 新修订另批，不通过设置 Development 绕开。

## 3. 实施边界和验收

**R06 批准后 Development 唯一写面。** 相对 `platform-world/backend-csharp/`，按需改 `Configuration/SharedDevStartup.cs`、新增 `Configuration/PythonDatabaseFallback.cs`、`tests/AIIS.Backend.Tests/Auth/SharedDevTests.cs`、新增 `tests/AIIS.Backend.Tests/Configuration/PythonDatabaseFallbackTests.cs`、`README.md`、`README.zh-CN.md`、`CODE_INDEX.md`。另仅同步 `platform-world/docs/backend-configuration-guide.md` 和中文同名 `.zh-CN.md` 对应段落。[027 r1](../ARCH-BE-027-python-csharp-configuration-guide/spec.md) 已通过 QA，待终验。保留其原验证基线，实施前协调并行文档差异，冲突停报。禁止新增依赖、改锁、模板、真实配置、业务逻辑、Python、前端或其他任务记录。

| 验收项 | 合成隔离环境中的可复核结果 |
| --- | --- |
| AC01 · R01–R03 | 验证普通键五层优先级和安全例外，分别覆盖两类合成 JSON、Secrets 单独提供连接、多来源碰撞及隔离组拒绝 JSON。用可计数的文件访问验证原生完整、残缺、null、纯空白、高层空串遮盖低层实值、冲突、开关关闭、非开发及隔离模式均零探测。缺失、单一空串、多层全空串分别验证有效回退只读一次，重启才生效。 |
| AC02 · R03–R05 | 逐项覆盖路径、链接、文件缺失、进程覆盖、编码、引号、注释、重复、插值、端口、库名账号不符、root、无效 UUID、同钥短钥及写开关。允许的特殊字符往返一致，密码含分号或尝试注入第六字段均拒绝。使用公开模板结构加合成值，验证非白名单项共存且不影响监听、模块或认证。 |
| AC03 · R01–R05 | 回环子进程分别以原生和文件启动，仅查 /health 与开发 /docs，来源可区分 AppSettings、UserSecrets 和 PythonEnv。配置失败退出 1，无成功事件。仅报稳定分类、键名和来源类别。终端、JSONL、异常、构建与拟发布清单无敏感值、路径、连接串或 .env 文件泄漏。复核两类部署负例及既有隔离模式。 |
| AC04 · R06 | 固定 SDK 10.0.403 和 NuGet.Config，两工程分别执行 dotnet restore --locked-mode 和 dotnet build --no-restore，运行 `dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'`。核对双语、链接、源码索引、差异白名单和正式树一致性。 |

按 aiis、project-governance、backend-arch、code-document-indexer 交接。仅在仓根 `.local/ARCH-BE-020/r3/` 新建分角色副本、隔离 HOME、APPDATA、缓存、日志和合成文件，不复制真实配置。干净副本核对构建和拟发布清单，另在隔离运行副本构建完成后注入合成 JSON，禁止带该配置重新构建或发布。含标准测试在内的全部构建和运行检查仅在这些副本内执行，杜绝误读正式目录相邻文件。Development 保留 [tasks.md](tasks.md) 历史并记录交接，fresh-context Verification 保留 [checklist.md](checklist.md) 历史并独立复验，最后交本人终验。记录命令、退出码、限制和资源归属。终验后核实整合及证据再定向清退。回退时关闭开关、恢复已核验原生连接并重启，必要时仅撤 r3 差异，保护并行工作。

## 4. 未授权事项与修订历史

- 025 r3 C1.1 仍待目标和网络确认，r4 仅拟代填四项非密码值。r3 的五项运行时逻辑不能用于该预检。须另核真实身份、来源主机、角色及有效权限，未知或高权即停。本人只读诊断、常驻接入和写入分别另批。
- [026 r2](../ARCH-BE-026-csharp-task-fields-plan/spec.md) A+B 已终验，仅适用专属隔离环境。C/D 另批。其余模块按 [022 清单](../ARCH-BE-022-csharp-api-migration-inventory/spec.md) 分批对齐，可并行准备隔离规格。共享结构变更仅走获批 Python Alembic，禁止双写或失败换端补写。
- 本稿不授权读取真实文件或密钥、连库、建号改权、迁移、切换、发布、部署、清退旧任务资源或取消 025 等待。r2 既有资源按 PW 计划已回收。r3 仅供审阅，未实施，未继承前版批准或验收。

## 附录 · 2026-12-22 已终验的 r2 批准原文

自下一行 Task ID 至文件末尾原始字节 SHA-256 为 `c6d0aa69d564799da520d0e30cc8d5b593a2f818002c06cd5131a2be78201328`。原文保留当时状态和 r1 链接，当前入口与修订范围以上文为准。

Task ID: ARCH-BE-020
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已精确批准 ARCH-BE-020 r2，交 Development 实施及隔离无数据库验证。r1 的开发与验证记录只适用于旧范围。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 原生配置、Docker 运行参数与启动地址
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-011, ARCH-BE-017, ARCH-BE-019, ARCH-BE-021, ARCH-BE-022, ARCH-BE-023
Created: 2026-12-22 Asia/Shanghai

# C# 原生配置与启动体验

**待审方案。** 与 Python 对齐可配置的能力和日常操作。C# 沿用 ASP.NET Core 内置配置、User Secrets 和 `dotnet run`，保留 r1 启动地址与脱敏诊断。移除 DotNetEnv、三份模板和 Python 专用键映射。Docker 通过原生环境变量注入。此稿未实施，正式工作树仍为 r1。

## 1. 开发者如何使用

在 `platform-world/backend-csharp/` 使用 SDK 10.0.403 并完成锁定还原。已有 [011 r3](../../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) 有效配置的开发者直接运行 `dotnet run`。首次配置沿用固定 UserSecretsId，无需 init。以下示例只适用于确认 127.0.0.1:65534 空闲的无库演示，不能用于业务读写。

**只看 Swagger 一次**，在 macOS zsh 用当前进程变量，不写入或覆盖已保存的配置。

```sh
Database__ConnectionString='Server=127.0.0.1;Port=65534;Database=docs_demo;User ID=demo;Password=demo_only' dotnet run
```

**希望以后只输一条命令**，仅在全新环境、没有需保留的同名键时，首次保存一次合成连接串。

```sh
dotnet user-secrets set 'Database:ConnectionString' 'Server=127.0.0.1;Port=65534;Database=docs_demo;User ID=demo;Password=demo_only' --project AIIS.Backend.Api.csproj
dotnet run
```

第二种方式的预期终端输出如下。第一种显示 `DatabaseSource=EnvironmentVariables`。端口占用时，在已有连接配置的前提下可用 `dotnet run -- --urls http://127.0.0.1:28108`。不需停掉 Python 8000。

```text
[INF] backend_started DatabaseSource=UserSecrets API=http://127.0.0.1:18108/api/v1 Swagger=http://127.0.0.1:18108/docs
```

打开实际日志中的 `/docs`。API 地址是业务前缀，`/health` 仅表示进程存活。真实凭据由开发者本人通过安全输入写入 User Secrets，避免命令历史。User Secrets 仅用于本地开发。若此前仅用 r1 的 .env，改用上面任一路径。应用不迁移、读取、打印或删除旧文件，不自动更改已保存密钥。

## 2. 配置合同

**R01 原生键与默认值。** 以 [appsettings.json](../../backend-csharp/appsettings.json)、[开发 profile](../../backend-csharp/Properties/launchSettings.json) 和 [Python 设置](../../backend-python/settings.py) 为核对入口。

| Python 用途 | C# 原生配置 | 约定 |
| --- | --- | --- |
| BACKEND_HOST、BACKEND_PORT | Urls，环境变量 URLS，命令行 --urls | 默认 http://127.0.0.1:18108，改一次地址即可 |
| MYSQL_HOST、MYSQL_PORT、MYSQL_DATABASE、MYSQL_USER、MYSQL_PASSWORD | Database:ConnectionString，环境变量 Database__ConnectionString | 使用一条 MySql.Data 连接串，含 Server、Port、Database、User ID、Password。仓内默认空，禁止默认演示凭据 |
| TZ | BusinessTimeZone | 固定 Asia/Shanghai，不随系统 TZ 自动变化 |
| DEBUG 所代表的开发体验 | DOTNET_ENVIRONMENT，兼容 ASPNETCORE_ENVIRONMENT | 唯一开发 profile 固定 Development。无 profile 且未指定环境时为 Production。两者同时设置须一致 |
| 模块、超时与日志 | Modules:Plan:Enabled、Database:ConnectionTimeoutSeconds、Database:CommandTimeoutSeconds、LoggingOptions:Directory | 默认 true、5、5、logs。环境变量用双下划线表达层级 |

**R02 由框架确定有效值。** 保持 WebApplication.CreateBuilder 和固定 ID `aiis-ics-arch-backend-dotnet-dev`。应用配置从高到低为命令行、无前缀进程环境变量、仅 Development 的 User Secrets、可选 appsettings.{Environment}.json、appsettings.json、宿主回退。环境名由宿主决定。保留无秘密 JSON 默认值，按需使用环境 JSON，无需为每个环境复制默认文件。profile 不写连接串或覆盖监听。按[微软配置说明](https://learn.microsoft.com/aspnet/core/fundamentals/configuration/?view=aspnetcore-10.0)，宿主 ASPNETCORE_URLS 可能被应用层 Urls 覆盖，教程统一以 URLS 或 --urls 覆盖地址。

移除 r1 手工重排、分键拼接和 AddInMemoryCollection 再注入。允许只读识别生效提供程序类别和区分缺项与显式 null。禁止引入新配置库、手写加载器、额外配置源或重复加载 Secrets。显式空值或非法值拒绝启动，不能回退。仅缺失所有 Urls 时保留回环默认值。无有效连接串继续以 database_configuration_invalid 失败。开发、发布和测试宿主均不查找 .env。BACKEND_*、MYSQL_*、TZ、DEBUG 不作为本服务配置别名，不因系统存在这些变量而失败。

**R03 地址、日志与安全。** 本机仅允许 HTTP 127.0.0.1，端口 1–65535。保留多地址逐个校验及拒绝额外 Kestrel 端点的保护。实际监听成功才逐地址记录 backend_started、数据库来源类别、完整 API 前缀和仅 Development 的 Swagger 地址。保留 [019 r1](../ARCH-BE-019-csharp-swagger-ui/spec.md) 的开发 UI 和双 JSON 路由。开发终端简洁文本，其余应用 stdout 与所有落盘日志为 JSONL，保留滚动、停止与刷新。

配置错误退出 1，输出稳定分类、固定键名和安全来源，不输出原值、密钥、异常正文或堆栈。保留 r1 QA2 对显式 null、非法 Plan 开关、两个 5 秒超时和不可写日志目录的防护。日志目录不可用时只用控制台，原生 JSON 无法解析时保留脱敏启动诊断。端口冲突不输出成功事件。禁止记录连接串、完整环境、Secret 文件路径或配置调试视图。

## 3. Docker 合同与写入边界

**R04 本轮只定义和模拟运行参数。** 后续 [021](../ARCH-BE-021-csharp-docker-delivery/spec.md) 采用同一 ASP.NET Core 镜像，Compose 分别指定 DOTNET_ENVIRONMENT=Development 或 Production，通过 URLS 提供容器内监听地址，通过 Database__ConnectionString 接收部署端运行时注入的完整密钥。只用一套原生键。镜像、构建参数、Compose 仓内文件及日志不得含真实凭据，不挂载开发者 User Secrets。运行环境变量对容器管理者可见，生产注入和轮换由部署环境控制。

021 r1 依赖的三套 .env 模板及 Python 分键方案已不适用于 r2，须另行修订审批。容器专用通配监听、宿主回环映射、映射后可访问地址、容器两模式 JSONL、Dockerfile、Compose 与容器实测均归 021。020 不放宽宿主回环限制。只在隔离进程用回环 URLS 和合成连接串模拟两模式，不宣称 Docker 已可用。

**R05 批准后的唯一开发写面。** 相对 `platform-world/backend-csharp/`，按需变更下列文件。

- 删除 r1 新增的 .env.example、.env.docker.dev.example、.env.docker.prod.example、Configuration/DotEnvConfiguration.cs 和 tests/AIIS.Backend.Tests/Configuration/DotEnvConfigurationTests.cs。逐项确认仍属 r1，保护用户文件及并行修改。保留构建和发布排除 .env* 的防护。
- AIIS.Backend.Api.csproj、Directory.Packages.props、packages.lock.json、tests/AIIS.Backend.Tests/packages.lock.json。移除 DotNetEnv 3.1.1，固定 SDK 重新生成两锁，核对仅它引入的 Sprache、NETStandard.Library、Microsoft.NETCore.Platforms 及项目引用边退出。无关版本不得漂移。
- Program.cs、Configuration/BackendOptions.cs、Configuration/StartupConfiguration.cs、Configuration/ConfigurationSources.cs、Infrastructure/Logging/BackendLogging.cs。仅保留必要的原生值校验、来源诊断与日志。无用辅助文件可删除。
- tests/AIIS.Backend.Tests/Configuration/ 下的 NativeConfigurationTests.cs、StartupAddressTests.cs，README.md、README.zh-CN.md、CODE_INDEX.md。双语教程说明配置一次、临时覆盖、旧文件迁移、错误诊断和容器边界。

不改实际配置、业务接口、权限、数据库、Python、JS、其他任务或 Windows 包。保留 [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md) 的独立后端边界。现有匿名 Plan 使用 plans.coil_no，未与 Python plan_main.task_no、权限和时区校验对齐，禁止直接共库。禁止部署、发布、推送、Docker 操作及真实数据库访问。

## 4. 验收与交接

| 验收 | 可复核结果 |
| --- | --- |
| AC01 · R01/R02/R05 | 两锁及编译输出无 DotNetEnv，无残留模板、加载逻辑或 Python 别名。隔离放置有效、损坏和带合成标记的 .env 均不影响结果，仅旧文件或 Python 变量无法提供连接。构建与拟发布清单无 .env* 或秘密。 |
| AC02 · R01/R02/R04 | 干净环境一次性命令成功且不写 Secrets。隔离 Secrets 设置一次，跨进程 dotnet run 成功。验证 CLI、进程、Secrets、环境 JSON、基础 JSON 逐层覆盖和显式空值失败，验证 URLS 与宿主回退的差异。模拟 Docker 开发和生产，验证环境隔离、特殊字符连接串、通配拒绝及无泄漏。 |
| AC03 · R03 | 默认 18108、自选及双监听逐个核对实际日志和 /health、/docs、/openapi.json、/openapi/v1.json。开发 UI 及资源可加载，pageSize=101 返回 422，关闭 Plan 后路由移除。Production、Staging UI 404 且无 Swagger 链接。复测 QA1 三处失败、非法超时、时区、损坏 JSON 和端口占用，核实退出码、脱敏、JSONL 与停止事件。若 18108 已被占，保留现有进程，用空闲端口实测并注明默认值验证限制。 |
| AC04 · R05 | 固定 SDK 10.0.403、仓内 NuGet.Config，两工程分别 dotnet restore --locked-mode、dotnet build --no-restore。dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL' 通过。核对双语链接、源码索引、允许差异及正式树与独立副本一致性。 |

按 aiis、project-governance、backend-arch、code-document-indexer 执行。仅使用仓根 .local/ARCH-BE-020/ 下新建的 r2 独立副本、HOME、APPDATA、缓存、临时目录、日志及合成凭据。保护 r1 证据。批准后 Development 在 [tasks.md](tasks.md) 保留 r1 历史并记录 r2 和 developer_handoff，再由 fresh-context Verification 在 [checklist.md](checklist.md) 保留旧结论并独立验证 r2。主协调同步索引，终验后核实证据再定向清退。若锁或现有入口有不相关变化，隔离差异，范围冲突退回 PM。回退仅撤 r2 本次差异，恢复核实过的 r1 候选，禁止整体重置或改用户配置。

## 5. 后续独立审批

沿用 r1 第 5 节顺序。[022 全量清单](../ARCH-BE-022-csharp-api-migration-inventory/spec.md) 逐项核对，[023 首批认证](../ARCH-BE-023-csharp-auth-js-integration/spec.md) 先用原版 JS 隔离联调登录、身份恢复、退出和单独续期。随后按任务字段、Plan、Performance 和其余模块推进。Integration 独立验证。无须等待 Docker 或 Windows 打包，以上均需各自批准。

## 6. 修订历史

- 2026-12-22 [r1 批准原文](evidence/spec-r1-superseded.md) SHA-256 为 `b5fbe349d55866bba211e7c8194304403dabcad0a7a38373f593a4770ba81577`。r1 已实施并通过 QA2，未获用户终验。当前 tasks 与 checklist 证据均属 r1。
- 2026-12-22 用户明确只对齐配置项和体验，C# 与 Docker 采用原生方案，无需 DotNetEnv。目录名沿用历史路径。r2 仅供审阅，尚未批准或实施，不继承 r1 的批准、测试或验收。

### 2026-12-22 r2 范围批准

Human Owner 原话如下。

> 批准 ARCH-BE-020 r2，采用 C# 原生配置方案，移除 DotNetEnv，保留启动地址日志和原有安全校验，按规格实施并进行隔离无数据库验证。完成后同步调整 ARCH-BE-021 的 spec 给我看一下。

审阅稿 SHA-256 为 `268968239e8a55c35737ab2c98e79057dd1fb52ce234130175989567fb21e020`。上文待审说明记录批准前的状态。此次仅批准 020 r2 的实施与隔离无库验证，未授予终验。021 后续仅修订规格供审阅。

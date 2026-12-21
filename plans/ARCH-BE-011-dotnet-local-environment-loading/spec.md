Task ID: ARCH-BE-011
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 于 2026-12-21 批准 ARCH-BE-011 r3，交 Development 实施原生配置、默认 Development 启动与日志规范，仅做隔离无数据库验证。历史审计已结束。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: C# 后端原生 appsettings/User Secrets 配置与配置一次后直接运行的开发体验
Owner: AIIS ICS Architecture Backend
Acceptance Chain Reference: 本 spec 第 10 节；PM -> Human Owner 精确 r3 批准 -> Development -> fresh-context Verification -> Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008
Created: 2026-11-05
Updated: 2026-12-21

# C# 后端原生配置与开发启动体验

## 1. 目标、修订与当前事实

[ARCH-BE-007 r2](../ARCH-BE-007-csharp-backend-architecture/spec.md) 已批准独立后端设计。[ARCH-BE-008 r1 QA2](../ARCH-BE-008-csharp-backend-plan-slice/checklist.md) 对原三接口学习切片通过，仍待 Human Owner 终验。保留原候选、QA1 失败和 QA2 证据，不把历史结果用于当前版本验收。

[入口](../../platform-world/backend-csharp/Program.cs) 已用 WebApplication.CreateBuilder(args)。[工程](../../platform-world/backend-csharp/AIIS.Backend.Api.csproj) 尚无 UserSecretsId 或默认开发 profile。[默认配置](../../platform-world/backend-csharp/appsettings.json) 连接串为空，地址为 127.0.0.1:18108。[启动校验](../../platform-world/backend-csharp/Configuration/BackendOptions.cs) 先校验配置，缺项会报 database_configuration_invalid，此时无法判断 MySQL 连通性。

沿用用户选择的原生方案。目标是在工程目录配置一次后直接 dotnet run。r3 按目录迁移后的正式树和当前隔离规则修订，并纳入开发入口日志区分。Windows EXE 交付另见 ARCH-BE-017 草案，业务接口和数据库对齐另批。

## 2. 范围与文件所有权

### 2.1 当前阶段

PM 只写本 spec。主协调保留 r2 原文并机械同步 PW 及 backend-csharp 的 PLAN 和 plans/README 双语索引。由 Development 创建 tasks，真实交接后由独立 Verification 创建 checklist。

### 2.2 r3 获批后的实现 allowlist

以下相对仓库根，只允许直接相关的最小修改。

| 路径 | 允许变化 |
| --- | --- |
| `platform-world/backend-csharp/AIIS.Backend.Api.csproj` | 添加固定 UserSecretsId；必要的无秘密复制元数据审查，不增加包 |
| `platform-world/backend-csharp/Properties/launchSettings.json` | 唯一默认 Development HTTP profile，无连接串/密码/秘密 |
| `platform-world/backend-csharp/Program.cs` | 仅传入环境和处理已知配置失败；保持原生 CreateBuilder 与薄入口 |
| `platform-world/backend-csharp/Configuration/StartupConfiguration.cs` | 若诊断需要，唯一最小 helper；不是新配置加载器/提供器 |
| `platform-world/backend-csharp/Configuration/BackendOptions.cs` | 仅配置诊断所需适配；原必填/绑定/超时校验不放宽 |
| `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/NativeConfigurationTests.cs` | 原生来源、profile、隔离 secrets、优先级与生产回归 |
| `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Contracts/HttpTests.cs` | 仅适配测试路径、空闲端口、当前 DLL、子进程退出与隔离环境 |
| `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Fixtures/ApiFactory.cs`、`platform-world/backend-csharp/tests/AIIS.Backend.Tests/Contracts/LoggingTests.cs` | 仅隔离路径、宿主定位与开发/部署日志格式验证 |
| `platform-world/backend-csharp/Infrastructure/Logging/BackendLogging.cs` | 仅区分开发终端与部署 stdout，保持落盘合同 |
| `platform-world/backend-csharp/README.md`、`platform-world/backend-csharp/README.zh-CN.md` | 用户一次配置、普通运行、原生优先级、错误定位与数据库核对边界 |
| `platform-world/backend-csharp/CODE_INDEX.md`、根 `CODE_INDEX.md` | 仅实际新增文件/入口的准确索引 |
| 本任务 `tasks.md` / `checklist.md` / `evidence/` | 相应角色分阶段形成真实记录，evidence 只保存必要脱敏输出 |

原有 `appsettings.json` 的非秘密默认和空连接串保持；没有实际非秘密差异就不新增 `appsettings.Development.json`。若确需新增开发 JSON 或调整默认，先回 PM 明确文件与差异，不在实现中自由扩大来源。

`Directory.Packages.props`、两个 `packages.lock.json`、NuGet 源与 SDK 版本不在写入 allowlist；本 r3 不增加任何新包，不写 dotenv loader、`.env.example` 或自制解析器，不因旧 r1 引入锁图变更。

### 2.3 排除项

不改 Python、API/DTO、业务事务、实体映射、时间校验、schema、依赖、认证、部署、打包、CI 或历史任务。不访问真实 User Secrets、.env、数据库、设备或外部服务（仅允许固定官方源还原依赖）。不改账号、权限、时区和全局工具配置。不新增全库 revision 门槛，不导入 Python 配置。

## 3. 原生配置与启动合同

### 3.1 固定 ID 与非秘密文件

1. API csproj 固定非秘密 `<UserSecretsId>aiis-ics-arch-backend-dotnet-dev</UserSecretsId>`，同一工程后续复用该 ID；教程不要求用户每次 `user-secrets init` 生成随机 ID 或修改 csproj。
2. `appsettings.json` 保存现有地址、模块开关、时区、超时、日志等非秘密默认；`Database:ConnectionString` 保持空值。密码由用户自行在 User Secrets 中设置。
3. 已有 Web SDK 与原生 CreateBuilder 自动处理 Development 的 User Secrets；不手动调用另一套 AddUserSecrets，不添加外部配置库，不复制 secrets 到工程目录。
4. User Secrets 是开发机上的用户级 JSON 配置，隔离于源码且不是加密保险箱；生产 secrets 来源仍由部署环境管理，不能把开发 secrets 当作部署工件。

### 3.2 唯一默认 Development profile

`Properties/launchSettings.json` 只定义一个名为 `AIIS.Backend.Api` 的 `commandName=Project` profile：HTTP `http://127.0.0.1:18108`，`launchBrowser=false`，并设置 `ASPNETCORE_ENVIRONMENT=Development` 与 `DOTNET_ENVIRONMENT=Development`。不配置 HTTPS，不生成或信任开发证书，不包含数据库配置。

从 `platform-world/backend-csharp` 直接运行 `dotnet run` 应自动选择该 profile，确实进入 Development 并加载固定 ID 的 secrets。首次加入 UserSecretsId 后必须重建程序集；首次直接 `dotnet run` 可自动编译，不能使用修改前的 `--no-build` 产物代替。

launch profile 是开发工具注入规则，其中设置的环境名称会覆盖同名继承值；它与应用配置的优先级是不同层次。需要保留外部运行环境时可使用 `--no-launch-profile`；在受控清除环境名称后，无 profile 的默认环境仍是 Production。

Production/Staging 不自动加载开发 User Secrets；直接执行 DLL/生产入口也不自动套用开发 profile，不在代码中把默认环境强制改为 Development。

### 3.3 原生优先级与键

应用配置从高到低为：**命令行 > 进程环境变量 > User Secrets（仅 Development）> appsettings.{Environment}.json > appsettings.json > host fallback**，保留 .NET 原生行为。

User Secrets 中沿用 `Database:ConnectionString`；外部环境变量沿用 `Database__ConnectionString`。不增加 Python `MYSQL_*` 兼容键，不自定义统一 env 文件。

已有外部配置可覆盖开发 secrets，CLI 可覆盖外部配置；显式空值仍进入原 typed Options 校验，不悄悄回退到较低优先级秘密。现有上海时区、五秒超时和 loopback 绑定校验不放宽。

### 3.4 一次配置教程

README 应说明：项目已固定 ID，不必先执行 init；用户在 `platform-world/backend-csharp/` 自行执行一次如下模板，将占位内容替换为自己的开发连接信息：

```bash
dotnet user-secrets set 'Database:ConnectionString' '<MySql.Data格式的开发连接串>' --project AIIS.Backend.Api.csproj
dotnet run
```

仅向已获授权的隔离开发目标配置，禁止直接套用 Python 库。提醒命令行历史风险，实际密码优先用本机安全输入方式经标准输入写入，禁止把真实值粘贴到共享记录。教程说明 secrets 持久保存在当前用户的工程专属存储，新终端/新进程仍可使用；不以 `user-secrets list` 打印真实配置作为常规验证。连接串需遵守 MySql.Data 的分号、引号和特殊字符规则，不复制 SQLAlchemy URL。

## 4. 最小启动诊断与工具链

保留已知数据库配置错误的受控诊断：事件 `configuration_invalid`、错误 key `database_configuration_invalid`、已知失败退出码 `1`；只允许配置键名、缺失字段名、当前环境名称及“Development 可使用 User Secrets”的来源提示。

不输出密码、完整连接串、secrets 文件正文、原始异常正文或长堆栈；未知编程错误不伪装成配置缺失。运行诊断沿用稳定机器 key，双语 README 解释修复；如新增自然语言终端文案，使用 i18n-workflow 对称管理。

SDK 仍为用户已安装的 10.0.403 / net10.0；核对实际路径/版本/架构后使用，不下载新 SDK、不改 PATH/用户工具配置。现有全部直接依赖及双锁保持不变。

[现有日志](../../platform-world/backend-csharp/Infrastructure/Logging/BackendLogging.cs) 无条件输出紧凑 JSON。按项目契约，Development 应用终端改为单行简洁文本，其他环境应用 stdout 及全部落盘日志保持 JSONL。保留事件名、错误 key、轮转、保留与 flush 行为。只检查应用自身输出，单独区分 SDK 构建和 profile 提示。

## 5. 历史数据库核对与当前差异

2026-11-05 独立授权仅覆盖已结束的只读审计。[脱敏记录](evidence/mysql-readonly-audit-2026-11-05.json) 与[收尾](evidence/readonly-audit-resources.json) 保留。当时 MySQL 8.4.6 的空 plans 表与旧 25 列和索引匹配，元数据可见 SELECT/INSERT 授权，未执行写入。r3 不复查现库，不能据此推断今天的表、数据、权限或时区。

| 对照面 | 当前源码与限制 |
| --- | --- |
| 模型 | [C# 映射](../../platform-world/backend-csharp/app/Plan/Persistence/PlanEntityConfiguration.cs) 依赖 plans.coil_no。[Python 模型](../../platform-world/backend-python/app/plan/models/plan.py) 使用 plan_main.task_no。[迁移 5f7a9c1e3b25](../../platform-world/backend-python/alembic/versions/20261111_1400_5f7a9c1e3b25_generic_task.py) 把 plans 列入旧表删除集合并创建 plan_main。不能假设已迁移的库仍可供旧切片使用。 |
| API | C# 旧 POST /api/v1/plans 按 coilNo 创建，无登录，另有详情与列表。[Python 路由](../../platform-world/backend-python/app/plan/api/routes.py) 包含按 taskNo 的 upsert、查询、登录权限及独立集成入口。改连接串无法对齐业务键、更新语义、权限和写入归属。 |
| 时钟 | 当时偏移 28800 秒，session/global 都是 SYSTEM。[PlanService.Create](../../platform-world/backend-csharp/app/Plan/Services/PlanService.cs) 要求偏移 28800 且两个名称各为 +08:00 或 Asia/Shanghai。若走到该检查仍为 SYSTEM，将得到 503 plan_database_unavailable。此为源码推断，未实测现库。 |
| 后续 | 先独立冻结目标接口、表结构、读写归属、历史时间语义、上海 DATETIME 与 API +08:00，再按独立批准验证隔离库。不能直接共写、放宽时钟检查或自动迁移。 |

## 6. 编号需求

| ID | 需求 | 位置 |
| --- | --- | --- |
| R01 | 原生 appsettings + 稳定 UserSecretsId，一次保存配置后直接运行 | 3.1、3.4 |
| R02 | 唯一默认 Development HTTP profile，首次重新编译且生产默认不改变 | 3.2 |
| R03 | 原生优先级、现有环境/CLI 兼容及开发 secrets 环境边界 | 3.3 |
| R04 | 已知配置错误稳定脱敏诊断，原校验不放宽 | 4 |
| R05 | 真实 secrets 与源码/构建隔离，开发终端简洁文本、部署及落盘 JSONL、双语说明与准确索引，无新包/锁图 | 2、3、4 |
| R06 | 历史只读观察、当前源码差异与实际采用边界清楚分离 | 5 |
| R07 | 合成 secrets 隔离验证、跨进程恢复、精确角色交接与资源收尾 | 7、8、10 |

## 7. 验收标准

| AC | 必需结果与证据 | 需求 |
| --- | --- | --- |
| AC01 | r3 元数据/精确批准/allowlist 合法，r1 与 r2 原字节历史附件可复核；旧 007/008 与任务外 dirty 保全 | R05、R07 |
| AC02 | SDK/全部直接包/双锁不变，locked restore/build 与必要非 MySQL 回归通过；无 dotenv 包/loader/示例引入 | R01、R05 |
| AC03 | API 编译产物包含固定 UserSecretsId；唯一默认 profile 实际进入 Development，原生 provider 自动读取任务合成 secrets | R01、R02 |
| AC04 | 合成 secrets 用原生命令设置一次，结束首进程后另起新进程仍可自动读取；不重复 set/export，health/OpenAPI 均成功 | R01、R07 |
| AC05 | 相互冲突的合成 appsettings、secrets、外部环境及 CLI 逐级证明原生优先级；显式空值不被低优先级值覆盖 | R03 |
| AC06 | `--no-launch-profile` 且无环境名称时确为 Production，不读开发 secrets；外部有效连接仍可启动；Staging 同样不读 secrets | R02、R03 |
| AC07 | 无 secrets/缺连接、空值/不可解析连接受控失败/exit1，诊断帮助区分配置来源与数据库连接失败，无任何秘密泄漏 | R04 |
| AC08 | 实际解析的测试 secrets 路径在新任务私有根；父用户 secrets 不读不写；合成空格/引号/`#`/`$`/分号值持久恢复保持原貌 | R05、R07 |
| AC09 | tracked appsettings/profile 无秘密；构建项/复制元数据证明真实 secrets 不进入 build/publish；没有自动导入 Python env 的代码 | R05 |
| AC10 | 正式源码一致性与 DLL 验证，仅 smoke health/OpenAPI；三业务API、无认证、loopback、时区/超时/DDL边界不变 | R04、R07 |
| AC11 | README pair 提供固定 ID 下的一次 set、直接 run、首次重建、原生优先级/Production 行为与复用前条件，链接本 spec 的只读观察且不复制为第二证据面，索引准确 | R01、R02、R05、R06 |
| AC12 | 历史审计与本次无库软件验证证据分别记录；DEV tasks/新 fresh QA checklist/Owner终验不相互替代 | R06、R07 |
| AC13 | 逐环境采集应用启动和已知配置错误，开发终端简洁文本，非开发 stdout 逐行解析 JSON，已初始化的文件日志均为 JSONL。保留轮转回归并检查合成敏感值未泄漏 | R05 |

## 8. 未来实现验证与资源隔离

精确 r3 批准后 Development 创建 tasks；先复现缺配置失败，再固定 ID/profile 与最小诊断。普通开发命令不要求每次 export；不实现其他配置框架或数据库采用逻辑。

在 macOS arm64 的仓库根 `.local/ARCH-BE-011/<角色>-<随机值>/` 建私有目录，隔离 CLI、缓存、合成配置、日志、构建和测试输出，关闭证书生成与遥测。可在该目录用与正式源码逐文件哈希一致的工程副本保留 SDK 默认相对布局，禁止复制已有 bin/obj、日志、秘密或用户配置。验证前后核对正式入口与候选，交付前确认所有改动已在正式源码。现有无库测试的固定临时目录、端口及 Debug DLL 路径按 2.2 最小适配，只结束本次拥有的子进程。

只允许固定官方源 locked restore、必要 build、纯原生配置测试及 `TestCategory!=MySQL` 回归；不新增包，不更新锁文件来掩盖漂移。首轮必须重建以生成固定 ID 的程序集元数据。

验证只写合成 User Secrets：所有相关 CLI、`dotnet test`/测试宿主及应用子进程均设置任务私有 `APPDATA`，利用 .NET 原生路径解析隔离 stores；已有 WebApplicationFactory 的 Development 默认也必须被该隔离覆盖。不得重设 HOME、用户全局环境或真实 secrets。写入前必须证明 CLI 与应用解析目标均位于私有根，若无法证明则停止写入并记录 blocker，不回退到真实用户路径。

测试进程使用受控环境，移除继承的数据库配置和环境名称，仅注入明确合成值；应用启动不连接数据库，新增进程冒烟仅访问 `/health`、`/openapi/v1.json`。配置成功不等于数据库可用。

默认 profile 的实际 `dotnet run` 验证可用应用 CLI 覆盖为任务空闲 loopback 端口，记录 profile/env 与实际 PID；最多一个任务 API，不抢占 18108、不停未知进程。直接运行由一致候选新构建的 DLL 验证 Production 语义。

Development/Verification 不继承历史现库只读授权去跑 MySQL category、数据库客户端或有效业务读写。既有无库测试只保留输入拒绝和禁用路由等不触库断言。不连接 Python 服务，不执行 Docker、DDL/DML、迁移、seed 或账号/时区变更。其他 OS、生产/现场与长期运行验证排除。

必要脱敏结果/命令退出码/失败/源码候选哈希持久化后，终验后主协调核对无 PID/端口/证据依赖，回收本任务已无依赖的工程副本、缓存、合成 secrets、日志、构建及测试输出，列明保留项与清退条件。真实用户 secrets、真实 env、数据库和他人资源始终保留。

## 9. 风险与回退

| 风险 | 控制与回退 |
| --- | --- |
| 只添加 ID 却复用旧 DLL，或环境实际是 Production | 首次重新 build；实际默认 profile/原生 provider 与跨进程恢复验证 |
| launch profile 与外部环境优先级被混为一谈 | 分开说明环境名称注入与应用配置来源；无 profile 的生产语义独立验证 |
| 配置/日志或测试路径泄露/污染真实 secrets | 只用隔离 APPDATA/合成 stores，先验路径归属；无真实 secrets list，私下秘密比对脱敏 |
| 只读现库结构匹配被当成安全共写证明 | 明确只读观察与未验证业务/历史/writer边界，不执行写入采用 |

经批准回退仅撤回本任务 ID/profile、诊断、日志格式及配套测试和说明变更，保留用户自行维护的 User Secrets，恢复原外部环境方式；不删除真实秘密/数据、不改 Python，也不执行数据库恢复。

## 10. 审批历史、角色与交接

| 日期 | 真实事件 | 当前含义 |
| --- | --- | --- |
| 2026-11-05 | PM 形成 r1 dotenv 草案 | 未批准、未实施；完整字节附件已归档，由 r2 替代 |
| 2026-11-05 | 用户明确改用原生 appsettings + User Secrets，并授权先只读核对 Python MySQL 开发库 | 授权修订当时的 r2 和指定只读审计，不是对未见过的精确 r2 软件范围批准 |
| 2026-11-05 | 主协调完成单独授权的只读现库审计，实际命名 PM `agent_type=pm` / `csharp_env_pm` 据脱敏证据修订本文 | 当时为 r2 draft，已记录只读观察，未获软件范围批准 |
| 2026-12-21 | 按新会话要求修订目录、隔离与启动合同，复核源码差异 | 当时为 r3 draft。未批准的 [r2 原稿](evidence/spec-r2-superseded.md) SHA256 为 `0adfac22bc1ba936b5a70ac0234c9355f68f31ab06b3104a345c5568036b93b9`，保留 [r1 原稿](evidence/spec-r1-superseded.md)。两份附件仅供追溯。 |
| 2026-12-21 | Human Owner 明确批准“批准 ARCH-BE-011 r3，按规格实施原生 appsettings + User Secrets、默认 Development 启动和日志规范，做隔离无数据库验证。同步把 spec 里的架构引用更新到 ARCH-BE-007 r2。” | 批准前 r3 SHA256 为 `c9eeb426b413e6d64c85462bf0ac23eb5c3ecd423c1ab1fc31d35097226d0890`。同步已批准的架构引用，范围、验收标准及排除项不变。 |

PM 配置入口 [.codex/agents/pm.toml](../../.codex/agents/pm.toml)；配置 model/effort 不作为独立运行遥测。PM 只维护 spec，不代写 Development/QA 事实。

主协调接下来调用命名 Development；真实 handoff 后以 `agent_type=verification, fork_turns="none"` 启动新的独立 Verification，再交 Human Owner 最终验收。版本、范围、优先级、真实秘密或数据库边界实质变化先回 PM 新 Revision。

本阶段使用 aiis、project-governance；后续实施使用 backend-arch、code-document-indexer，新增自然语言文案使用 i18n-workflow。没有前端、Celery、Docker、PLC 或生产打包范围。

## 11. 来源与成文检查

- 原生配置依据：[ASP.NET Core 配置](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/)、[开发 User Secrets](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets)、[dotnet run 与 profile](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-run)。
- 隔离测试方案参考 [.NET User Secrets PathHelper 源码](https://github.com/dotnet/runtime/blob/main/src/libraries/Microsoft.Extensions.Configuration.UserSecrets/src/PathHelper.cs)：读取 APPDATA/HOME 的原生规则；具体 SDK10.0.403 的 CLI/应用实际路径仍须后续验证，不把源码推断当作已运行证据。
- 本次仅登记范围批准并更新架构引用，尚无本任务开发交接、独立 QA 或终验结论。

Task ID: ARCH-BE-020
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-020 r1，交 Development 实施并执行隔离无数据库验证。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 本地 dotenv、Docker 进程变量合同和启动地址
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-011, ARCH-BE-017, ARCH-BE-018, ARCH-BE-019, ARCH-BE-021
Created: 2026-12-22 Asia/Shanghai

# 复制一次开发配置，启动后直接打开 Swagger

## 1. 用户审阅示例（拟交付）

已安装 SDK 10.0.403 并完成锁定还原后，在全新本地开发环境执行下列命令。仅当没有自己的 .env 时复制一次。示例提供合成的非空测试凭据和独立库名，仅供无库检查。先确认 127.0.0.1:65534 未监听，若已占用则在复制后把 MYSQL_PORT 改为另一个未监听端口。

```sh
cd platform-world/backend-csharp
cp -n .env.example .env
dotnet run
```

预期开发终端的关键信息如下，端口可用 .env 中的 BACKEND_PORT 调整，修改后重启。

```text
[INF] backend_started DatabaseSource=DotEnv API=http://127.0.0.1:18108/api/v1 Swagger=http://127.0.0.1:18108/docs
```

打开 /docs，展开 Plan 列表，用非法分页参数得到 422。API 地址是拼接业务路径的前缀，/ 和 /api/v1 均不保证有首页。访问同源 /health 只说明进程存活。启动不连接 MySQL，成功不证明凭据、表结构、时区或业务读写可用。不要用示例对真实库发请求。

已有 011 用户可继续直接运行。若显示 UserSecrets，旧演示连接串仍生效。先确认该键仅为可丢弃的演示值或已安全备份，且无更高层覆盖，再由本人在上述目录执行 `dotnet user-secrets remove 'Database:ConnectionString' --project AIIS.Backend.Api.csproj` 并重启，预期来源为 DotEnv。不得自动删除、列出或打印秘密。不愿调整原配置时保留原路径。

## 2. 基线与边界

[007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md) 为已批准设计，008 r1 仅 QA2 通过。[011 r3](../../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) 已终验原生配置与日志，[旧 r1](../../../plans/ARCH-BE-011-dotnet-local-environment-loading/evidence/spec-r1-superseded.md) 的旧目录、包选型和加载方案不继承。[019 r1](../ARCH-BE-019-csharp-swagger-ui/spec.md) 已获用户终验，保留开发 UI 和两个 JSON 路由。[017 r1](../ARCH-BE-017-csharp-windows-delivery/spec.md) 仍为草稿，实施前需按当时依赖重核 RID 锁与包内容。

Python [settings.py](../../backend-python/settings.py) 以源码或冻结程序目录定位 .env，进程变量优先，[run.py](../../backend-python/run.py) 使用 BACKEND_HOST/PORT 启动 Uvicorn。本次只对齐常用键与操作。C# 仍走 ASP.NET Core、MySql.Data 和独立配置。Python 的 plan_main.task_no 与 C# 的 plans.coil_no、权限和写入语义未对齐。保持创建时全局及会话时区与偏移校验，SYSTEM 仍可能失败。不共享数据库或复制 Python 整份文件。

## 3. 编号需求与决策

**R01 文件边界。** 仅 Development 从已核实的 C# API 源工程根（ContentRoot 与 API 工程文件及运行程序集对应）读取该目录唯一普通文件 .env，一次加载，不热更新。缺文件继续原生路径，文件不可读、链接逃逸或语法错误安全失败。任意工作目录、父目录、Python 目录、输出目录、模板和 Docker 文件均不作候选，不按外部路径变量查找。发布程序不探测 .env。保留唯一开发 profile、UserSecretsId 和 appsettings 默认值。环境由原生宿主在加载前决定，禁止文件切换环境。禁止污染进程变量。文件仅允许下表九键，按大写拼写，拒绝重复、未知或混入 Python 专有键。进程中的非合同变量不作 dotenv 输入，原生 .NET 配置照常有效。

**R02 三份独立模板与进程合同。** 三份同名文件位于 C# 根，均可提交，仅使用占位值。对照 Python 的 [.env.example](../../backend-python/.env.example)、[Docker 开发](../../backend-python/.env.docker.dev.example)、[Docker 生产](../../backend-python/.env.docker.prod.example)。保留 C# 的 18108，避免与 Python 8000 冲突。Python 本地模板使用 MySQL 3307，C# 无库示例用 65534 占位，避免指向常驻开发库。

| 键 | .env.example | .env.docker.dev.example | .env.docker.prod.example |
| --- | --- | --- | --- |
| MYSQL_HOST / MYSQL_PORT | 127.0.0.1 / 65534 | mysql / 3306 | replace-with-external-mysql-host / 3306 |
| MYSQL_USER / MYSQL_PASSWORD / MYSQL_DATABASE | 合成开发用户、假密码、独立示例库 | 独立开发占位值 | 三项均须替换，生产口令通过部署侧安全注入 |
| BACKEND_HOST / BACKEND_PORT | 127.0.0.1 / 18108 | 0.0.0.0 / 18108 | 0.0.0.0 / 18108 |
| TZ / DEBUG | Asia/Shanghai / True | Asia/Shanghai / True | Asia/Shanghai / False |
| 仅 Docker 进程注入 DOTNET_ENVIRONMENT 与 ASPNETCORE_ENVIRONMENT | 由 profile 设置，不写入 .env | 均 Development | 均 Production |

Docker 两份使用 raw 单行值，不加引号或转义，CSHARP_HOST_PORT 由 021 仅用于 Compose 插值，不是应用键。两份仅为 021 预备，部署端传入解析后的独立变量，不让 C# 自动读取这两份文件。020 对 0.0.0.0 必须拒绝启动。021 另批容器监听约束、构建、端口映射和验证。两种环境变量须一致，禁止生产以 DEBUG 打开 UI。DEBUG 可省略，指定时仅接受大小写不敏感的 true/false，并与 IsDevelopment 一致，否则失败。TZ 可省略，提供时只接受 Asia/Shanghai，保留 BusinessTimeZone 校验。无 MYSQL_ENABLED、ROOT 账号、池化、Worker、Mock、Token 或 Python 专有开关映射。

**R03 来源与校验。** 按配置项选最高显式来源，显式空值或无效值不得向下回退。命令行原生键 > 进程 > Development User Secrets > 本地 .env > 环境 JSON > appsettings.json > 宿主默认。只在进程与本地文件支持新增别名。原生 profile 的默认 applicationUrl 不得压住 .env 端口，必要时移除这一重复默认，保留 appsettings 回环默认。

- 数据库作为整体选择。命令行 Database:ConnectionString、进程 Database__ConnectionString 或进程 MYSQL 五键组、Secrets 连接串、文件五键组、JSON 连接串依次决策。进程同层串和任一分键共存拒绝。五键任一出现即为整组候选，选中后缺项、空白、非法端口或主机失败，不拼接来源。低层已被覆盖的组不作值校验，文件语法和键名检查始终执行。无有效配置继续 011 失败路径。用 MySqlConnectionStringBuilder 分属性赋值，保留两项 5 秒约束，禁止拼字符串。文件采用 UTF-8、单行键值、注释与引号，文档用单引号保护含空格、#、$、分号、等号和双引号的密码，含单引号的口令改用进程或 Secrets。进程值按原值传入。以 builder 回读逐字符核对，不输出值。
- 监听按同一优先级选择。原生 --urls 或进程 URLS、ASPNETCORE_URLS、DOTNET_URLS 保留回环覆盖，进程多种 URL 指定不一致或与 BACKEND_HOST/PORT 任一并存则拒绝。监听分键取同一最高层，单独指定时另一项使用固定默认值 127.0.0.1 或 18108，不跨层拼接。仅允许 HTTP 127.0.0.1，禁止通配、其他网卡、用户信息、路径、查询或片段。拒绝绕开校验的 Kestrel 端点配置。两个 PORT 分键只接受十进制 1–65535。TZ、DEBUG 分别按进程优先于文件校验。

**R04 日志。** 扩充现有 ApplicationStarted 的 backend_started，一次输出实际成功监听的每个地址对应的 API 前缀与数据库来源类别，Development 附完整可点击 /docs。其他环境不输出 UI 地址，保留 019 的 /openapi.json 和 /openapi/v1.json。不得拼写死端口、请求 Host 或代理外部地址。端口占用或配置失败不得输出成功事件。开发终端简洁文本，其他环境应用 stdout 及所有落盘均为逐行 JSON，保留轮转、停止和刷新。配置错误退出 1，保留 011 数据库错误键，其他错误使用稳定分类，仅输出固定键名、来源、环境，不带原行、配置值、异常正文、堆栈或秘密，覆盖解析器早期失败。

**R05 依赖与文档。** 仅新增 [DotNetEnv 3.1.1](https://www.nuget.org/packages/DotNetEnv/3.1.1) 一个 API 直接依赖，已核对 NuGet 版本存在，尚未还原。仅以 NoEnvVars 解析已检查的同一份内存文本，不向上查找。NoEnvVars 不关闭插值。调用包前用单行白名单限制输入，含美元符的行仅允许 KEY='字面量' 整行形式，内部无单引号，其他带美元符的行一律在解析前拒绝。简单值（字母、数字、点、下划线、连字符、斜线）可裸写或用完整双引号包裹，特殊字符用完整单引号字面量。注释独占一行，禁止多行、转义与双引号内变量展开，不自制取值解析器。测试设置继承变量哨兵，确认裸引用、双引号引用在解析前失败，单引号的 $NAME 和 ${NAME} 原样保留。获批后限官方源在隔离副本生成两锁并审查传递差异，既有直接版本和 SDK 不变。若无法满足解析、保密或锁约束，停止并回 PM。双语 README 含首启、覆盖、诊断、模板差异、Docker 限制与无库验证，更新 CODE_INDEX。禁止复制 .env 系列到构建或发布输出。

## 4. 验收与交接

| AC | 独立可复核结果 |
| --- | --- |
| AC01 R01/R05 | 三模板可跟踪，实值文件被忽略，输出无配置泄漏。干净副本无 .env 的 011 路径仍成立。父目录、其他 cwd、伪 Python 文件、链接、非开发、错误文件分别验证，进程环境不被覆盖。 |
| AC02 R02/R03 | 首次复制后 dotnet run 及两套 Docker 模拟进程注入（仅改回环）成功，原容器通配拒绝。覆盖各层胜出、同层冲突、空缺错、重复、Python 常用双引号写法（MYSQL_HOST="127.0.0.1"、MYSQL_DATABASE="sample_db"、TZ="Asia/Shanghai"）、特殊字符、单端口、时区和 DEBUG，合成标记不出现在 stdout、stderr 或文件。 |
| AC03 R04 | 真实独立进程默认与覆盖端口逐一对照日志、/health、开发 /docs 可加载与 422、双 JSON、模块关闭、Production/Staging UI 404、JSONL 解析、端口占用负例。18108 已占用时保留既有进程，记录默认值静态验证和占用负例，改空闲端口实测并注明限制。只做存活、文档、路由和非法参数 422 等无库验证，不连接 MySQL 或触发业务读写。 |
| AC04 R05 | 两工程各 dotnet restore --locked-mode 和 dotnet build --no-restore 成功，dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL' 通过，记录数量、退出码、锁差异、链接、正式树一致性及资源清单。 |

Development 写入白名单相对 platform-world/backend-csharp/ 为上述三模板、AIIS.Backend.Api.csproj、Directory.Packages.props、packages.lock.json、tests/AIIS.Backend.Tests/packages.lock.json、Program.cs、Properties/launchSettings.json、Configuration/BackendOptions.cs、Configuration/StartupConfiguration.cs、Configuration/DotEnvConfiguration.cs、Configuration/ConfigurationSources.cs、Infrastructure/Logging/BackendLogging.cs、tests/AIIS.Backend.Tests/Configuration/ 下的 NativeConfigurationTests.cs、DotEnvConfigurationTests.cs、StartupAddressTests.cs、README.md、README.zh-CN.md、CODE_INDEX.md。治理索引由主协调按流程同步。任务目录 PM 仅 spec.md，Development 仅 tasks.md，developer_handoff 后 fresh-context Verification 仅 checklist.md。按 development-team、aiis、backend-arch、project-governance 执行，结构变化使用 code-document-indexer，按 .NET 工程约束验收。

隔离 HOME、APPDATA、临时目录、日志和合成凭据置于仓库 .local/ARCH-BE-020/，禁读改真实配置、Secrets、数据库及其他任务数据。保护并行差异。风险为旧串覆盖、错库、配置泄漏、监听扩大及依赖漂移。回滚仅撤本任务变更与两锁，恢复 011/019 原生入口，保留用户文件。交接说明整合、实测环境、目标可用性及验收后定向清退。范围变化重提 Revision。

## 5. 后续独立审批

本次不改 Python、JS、业务 API、认证、表结构、既有任务、Docker 或 Windows 打包，不执行容器、部署、发版、tag 或推送。[021 r1 草稿](../ARCH-BE-021-csharp-docker-delivery/spec.md) 负责容器适配。以下仅为建议，每批另批。020 后即可按 [PW 操作索引](../../../contracts/pw-api-index.zh-CN.md) 逐组对照 Python、C# 和实际 JS 请求，无需等待 Docker、Windows 或全模块完成。

1. 对照 [JS 鉴权](../../frontend-javascript/src/api/auth.js) 与[会话状态](../../frontend-javascript/src/store/user.js)，先做 login、me、refresh、logout、capabilities。在独立 Vite 端口关闭 mock 实测登录、续期、退出及权限拒绝。登录打通前不整体切换主 JS 代理。
2. 对照 [Plan](../../frontend-javascript/src/app/plan/api/index.js)，实现 /task-field-configs、新版列表、详情与 upsert（taskNo），覆盖分页、错误、时区及隔离库读写，立即联验一个 Plan 页面。随后推进 [Performance](../../frontend-javascript/src/app/performance/api/index.js)。
3. 按依赖补齐用户管理、项目、字典和服务，再推进排班、质量、维护、采集、设备与监视观测、能源、控制代理。每批同步实测对应 JS 页面，前置依赖可提前。Schema Maintenance 单独评审权限和操作风险。
4. 非页面 Integration 随所属域独立验证机器调用、认证例外、登记与租约、幂等和错误响应，使用隔离客户端及合成数据。未迁部分继续使用 Python，最终全量比对和切换另批。

## 6. 审批历史

2026-12-22（Asia/Shanghai），Human Owner 原话如下。

> 批准 ARCH-BE-020 r1，按规格实施 .env 配置对齐、Docker 配置模板和启动地址日志，做隔离无数据库验证。完成后优先准备全量 API 迁移清单和首批认证联调的 spec。

审阅稿 SHA-256 为 `9946b6e353a18f32a5b0518ef60a70a29704c08db59935d92e8848157459597e`。本次批准范围限于 020 r1。后续清单和认证联调规格另行准备，实施另批。

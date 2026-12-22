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

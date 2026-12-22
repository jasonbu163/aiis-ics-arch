# C# Backend Source Index

Topology only; [README](README.md) explains runtime contracts, [root task](../../plans/ARCH-BE-008-csharp-backend-plan-slice/tasks.md) owns evidence.

## Program.cs

- [Program.cs](Program.cs) — 薄入口：配置/日志/静态模块/唯一 scoped Context；启动不连接或改变数据库。

- [Properties/launchSettings.json](Properties/launchSettings.json) — 默认 Development HTTP profile。

## Configuration

- [Configuration/ConfigurationSources.cs](Configuration/ConfigurationSources.cs) — 原生来源识别、环境与回环地址校验。
- [Configuration/StartupConfiguration.cs](Configuration/StartupConfiguration.cs) — 定位已知配置错误，不回显原值。

- [Configuration/BackendOptions.cs](Configuration/BackendOptions.cs) — typed 配置只从显式配置源读取；连接错误不包含原始字符串。

## Common

- [Common/Contracts/ApiResponse.cs](Common/Contracts/ApiResponse.cs) — 成功与错误信封；timestamp 只表示响应生成的 Unix 毫秒。
- [Common/Errors/DatabaseErrors.cs](Common/Errors/DatabaseErrors.cs) — 只对命名唯一键的 1062 判冲突；其他数据库失败保留明确分类。
- [Common/Errors/ErrorBoundary.cs](Common/Errors/ErrorBoundary.cs) — 统一异常信封与 requestId；保留稳定事件，绝不回显异常/正文/连接串。
- [Common/Errors/PlanException.cs](Common/Errors/PlanException.cs) — 共享稳定错误键与业务异常；不携带请求正文、SQL 或连接秘密。
- [Common/Modules/ModuleRegistry.cs](Common/Modules/ModuleRegistry.cs) — 静态模块组合只校验元数据；重复 ID、缺依赖、路由冲突启动失败。
- [Common/Serialization/CreatePlanJson.cs](Common/Serialization/CreatePlanJson.cs) — 单一平面创建合同的严格 JSON binder：检测重复键、缺失/null、Unicode 与无损 Decimal。
- [Common/Serialization/ExactDecimal.cs](Common/Serialization/ExactDecimal.cs) — 原始十进制文本先无损归一化并检查存储边界，绝不先转 double/有损 decimal。
- [Common/Serialization/PlanOpenApi.cs](Common/Serialization/PlanOpenApi.cs) — 文档适配真实绑定合同：Decimal为number|string，列明手动绑定的分页/过滤参数。
- [Common/Serialization/PlanOpenApiText.zh-CN.resx](Common/Serialization/PlanOpenApiText.zh-CN.resx) — OpenAPI 简体中文资源。
- [Common/Serialization/PlanOpenApiText.resx](Common/Serialization/PlanOpenApiText.resx) — OpenAPI 英文基础资源。
- [Common/Serialization/PlanOpenApiExamples.cs](Common/Serialization/PlanOpenApiExamples.cs) — 合成请求、响应与错误示例。
- [Common/Time/BusinessTime.cs](Common/Time/BusinessTime.cs) — 无时区 MySQL DATETIME 明确解释为上海日历；输出固定秒精度和 offset。

## Infrastructure

- [Infrastructure/Logging/BackendLogging.cs](Infrastructure/Logging/BackendLogging.cs) — 开发终端文本，其余 stdout 与文件 JSON Lines + 10MiB/5 文件滚动；不输出异常正文或 SQL 参数。
- [Infrastructure/Persistence/PlanDbContext.cs](Infrastructure/Persistence/PlanDbContext.cs) — 每请求 scoped EF Context；模型组装不打开连接、不创建表、不播种。

## app/Plan

- [app/Plan/Contracts/CreatePlanIn.cs](app/Plan/Contracts/CreatePlanIn.cs) — 计划创建 DTO；所有客户端省略默认由此明确提供，持久实体与 DTO 分离。
- [app/Plan/Contracts/PlanOut.cs](app/Plan/Contracts/PlanOut.cs) — 完整输出：Decimal 固定 scale 字符串，日历时间由共享上海工具转换。
- [app/Plan/Contracts/PlanQueryIn.cs](app/Plan/Contracts/PlanQueryIn.cs) — 查询参数按精确整数和已检查的 offset 绑定；未知键忽略。
- [app/Plan/Domain/PlanRules.cs](app/Plan/Domain/PlanRules.cs) — 纯卷号规则：精确列举 Python str.strip 空白，校验副本但保存原值。
- [app/Plan/Endpoints/CreatePlanEndpoint.cs](app/Plan/Endpoints/CreatePlanEndpoint.cs) — 创建入口仅绑定严格 DTO、调用 Service 并返回信封，无 SQL 或事务控制。
- [app/Plan/Endpoints/GetPlanEndpoint.cs](app/Plan/Endpoints/GetPlanEndpoint.cs) — ID 不使用路由 int constraint，以便格式和范围错误统一收敛到 422。
- [app/Plan/Endpoints/ListPlansEndpoint.cs](app/Plan/Endpoints/ListPlansEndpoint.cs) — 分页与过滤入参解析后交 Service，Endpoint 不访问数据库。
- [app/Plan/ModuleManifest.cs](app/Plan/ModuleManifest.cs) — 唯一 plan 模块声明：三个 Endpoint、一个 Service 和一个 Entity。
- [app/Plan/Persistence/PlanEntity.cs](app/Plan/Persistence/PlanEntity.cs) — 唯一 plans 实体：25 个显式列，无导航或数据库默认。
- [app/Plan/Persistence/PlanEntityConfiguration.cs](app/Plan/Persistence/PlanEntityConfiguration.cs) — plans 显式 SQL 类型、列名和四个命名索引；不声明 server defaults 或迁移。
- [app/Plan/Persistence/PlanQueries.cs](app/Plan/Persistence/PlanQueries.cs) — 只负责参数化查询和添加实体，不提交事务、不操作 HTTP。
- [app/Plan/Services/PlanService.cs](app/Plan/Services/PlanService.cs) — 创建事务唯一 owner：预查、一次 DB 时间、显式默认、保存和确认提交。
- [app/Plan/Validators/CreatePlanValidator.cs](app/Plan/Validators/CreatePlanValidator.cs) — FluentValidation 负责 DTO 的业务/存储范围；JSON 形状由严格 binder 验证。

## tests

- [tests/AIIS.Backend.Tests/Configuration/StartupAddressTests.cs](tests/AIIS.Backend.Tests/Configuration/StartupAddressTests.cs) — 回环监听与地址校验。
- [tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj](tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj) — MSTest HTTP/MySQL tests.
- [tests/AIIS.Backend.Tests/Contracts/HttpTests.cs](tests/AIIS.Backend.Tests/Contracts/HttpTests.cs) — 真实路由宿主的无库输入失败、模块开关与 OpenAPI 测试。
- [tests/AIIS.Backend.Tests/Contracts/SwaggerUiTests.cs](tests/AIIS.Backend.Tests/Contracts/SwaggerUiTests.cs) — 双入口、匿名操作、请求示例与分页错误测试。
- [tests/AIIS.Backend.Tests/Configuration/NativeConfigurationTests.cs](tests/AIIS.Backend.Tests/Configuration/NativeConfigurationTests.cs) — 隔离测试宿主与原生配置优先级。
- [tests/AIIS.Backend.Tests/Contracts/LoggingTests.cs](tests/AIIS.Backend.Tests/Contracts/LoggingTests.cs) — 实际日志解析、10MiB 轮转与五文件保留；输出写入专属临时根，不改变项目依赖。
- [tests/AIIS.Backend.Tests/Domain/InputTests.cs](tests/AIIS.Backend.Tests/Domain/InputTests.cs) — 纯规则/序列化测试，覆盖精度、Unicode、缺失与显式 null。
- [tests/AIIS.Backend.Tests/Fixtures/ApiFactory.cs](tests/AIIS.Backend.Tests/Fixtures/ApiFactory.cs) — 测试专用 HTTP 宿主：固定源码根和显式测试配置，无生产测试钩子。
- [tests/AIIS.Backend.Tests/Fixtures/MySqlFixture.cs](tests/AIIS.Backend.Tests/Fixtures/MySqlFixture.cs) — 真实 MySQL 测试仅消费显式 run-root，并核对任务标签/loopback/固定库与版本。
- [tests/AIIS.Backend.Tests/Persistence/MySqlTests.cs](tests/AIIS.Backend.Tests/Persistence/MySqlTests.cs) — B 专属 MySQL 集成测试：真实 HTTP/EF/Driver/独立 SELECT，不用 InMemory/SQLite。
- [tests/AIIS.Backend.Tests/packages.lock.json](tests/AIIS.Backend.Tests/packages.lock.json) — Exact resolved dependency graph.
- [tests/infra/mysql.compose.yml](tests/infra/mysql.compose.yml) — Owned disposable mysql8.4.6 resources.
- [tests/infra/plans.sql](tests/infra/plans.sql) — Frozen test-only 25-column plans schema.
- [tests/scripts/run-mysql-tests.sh](tests/scripts/run-mysql-tests.sh) — Explicit prepare/test/coordinator cleanup.

## Project and documentation

- [.gitignore](.gitignore) — Owned output and secret exclusions.
- [AIIS.Backend.Api.csproj](AIIS.Backend.Api.csproj) — Root API project; tests globs excluded.
- [Directory.Packages.props](Directory.Packages.props) — Exact central direct versions.
- [NuGet.Config](NuGet.Config) — Official source only.
- [PLAN.md](PLAN.md) — Module documentation / root task index.
- [PLAN.zh-CN.md](PLAN.zh-CN.md) — Module documentation / root task index.
- [README.md](README.md) — Module documentation / root task index.
- [README.zh-CN.md](README.zh-CN.md) — Module documentation / root task index.
- [appsettings.json](appsettings.json) — Non-secret loopback defaults.
- [global.json](global.json) — Fixed SDK; no roll-forward/preview.
- [packages.lock.json](packages.lock.json) — Exact resolved dependency graph.
- [plans/README.md](plans/README.md) — Module documentation / root task index.
- [plans/README.zh-CN.md](plans/README.zh-CN.md) — Module documentation / root task index.

## Isolated authentication

- [app/User/ModuleManifest.cs](app/User/ModuleManifest.cs) — 静态注册、Bearer 校验与拒绝响应。
- [app/User/Contracts.cs](app/User/Contracts.cs) — 用户、存储接口与 HTTP 对象。
- [app/User/Endpoints.cs](app/User/Endpoints.cs) — 四项 FastEndpoints 与 JSON 校验。
- [app/User/AuthService.cs](app/User/AuthService.cs) — 口令核验、当前身份、换发与退出。
- [Common/Auth/UserPermissions.cs](Common/Auth/UserPermissions.cs) — user 域两种权限模式。
- [Infrastructure/Auth/SessionTokens.cs](Infrastructure/Auth/SessionTokens.cs) — JWT 签发、校验与撤销。
- [tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj](tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj) — 独立无库宿主。
- [tests/AIIS.Backend.AuthHost/packages.lock.json](tests/AIIS.Backend.AuthHost/packages.lock.json) — 宿主依赖锁。
- [tests/AIIS.Backend.AuthHost/Program.cs](tests/AIIS.Backend.AuthHost/Program.cs) — 回环测试入口。
- [tests/AIIS.Backend.AuthHost/MemoryStores.cs](tests/AIIS.Backend.AuthHost/MemoryStores.cs) — 合成用户和内存撤销记录。
- [tests/AIIS.Backend.Tests/Auth/SessionTests.cs](tests/AIIS.Backend.Tests/Auth/SessionTests.cs) — 时钟、用户变化与角色规则回归。
- [tests/scripts/auth-check.mjs](tests/scripts/auth-check.mjs) — 独立 HTTP、正式入口与浏览器验证。

## Persistent User

- [Configuration/UserStartup.cs](Configuration/UserStartup.cs) — 独立配置校验与持久服务装配。
- [Common/Errors/AuthenticationBoundary.cs](Common/Errors/AuthenticationBoundary.cs) — 认证故障脱敏和请求事件。
- [Infrastructure/Persistence/AuthDatabase.cs](Infrastructure/Persistence/AuthDatabase.cs) — 目标防护与 scoped Context。
- [app/User/PersistentAccounts.cs](app/User/PersistentAccounts.cs) — 当前身份映射、撤销查询与独立提交。
- [Maintenance/Auth/AuthMaintenance.cs](Maintenance/Auth/AuthMaintenance.cs) — 维护子命令及交互。
- [Maintenance/Auth/001.sql](Maintenance/Auth/001.sql) — 首版认证结构。
- [tests/AIIS.Backend.Tests/Auth/PersistentTests.cs](tests/AIIS.Backend.Tests/Auth/PersistentTests.cs) — 无库故障验证。
- [tests/scripts/persistent-auth-check.mjs](tests/scripts/persistent-auth-check.mjs) — 专库 JS 与 Swagger 浏览器验证。

## SharedDev

- [Configuration/SharedDevStartup.cs](Configuration/SharedDevStartup.cs) — 原生来源、模式隔离与共享认证注册。
- [Infrastructure/Persistence/SharedDatabase.cs](Infrastructure/Persistence/SharedDatabase.cs) — 连接校验、身份绑定及请求级 Context。
- [Infrastructure/Persistence/SharedSchema.cs](Infrastructure/Persistence/SharedSchema.cs) — 依赖列、表和唯一索引校验。
- [app/User/SharedAccounts.cs](app/User/SharedAccounts.cs) — 共享用户查询与退出撤销。
- [tests/AIIS.Backend.Tests/Auth/SharedDevTests.cs](tests/AIIS.Backend.Tests/Auth/SharedDevTests.cs) — 无库配置、绑定、命名空间回归。

## Task and PlanWorkflow

- [Configuration/TaskModules.cs](Configuration/TaskModules.cs) — 仅在启动时选择正式模块。配置文件热更新不能更换路由、存储或授权模式。
- [Common/Auth/TaskAccess.cs](Common/Auth/TaskAccess.cs) — 已校验的会话来自本次请求。业务授权晚于模型校验，集成与退役操作不读取会话。
- [Common/Errors/TaskFailure.cs](Common/Errors/TaskFailure.cs) — TaskRoute 对齐。无请求体与显式 null 区分，JSON 语法错误先于会话检查。
- [Common/Serialization/TaskOpenApi.cs](Common/Serialization/TaskOpenApi.cs) — 手动 JSON 绑定的 schema 与参数由本地合同提供。路由、标签、安全策略仍取自已装配的 FastEndpoints。
- [Common/Contracts/TaskSchemas.json](Common/Contracts/TaskSchemas.json) — 字段与计划的 OpenAPI 参数和请求、响应模型。
- [tests/AIIS.Backend.Tests/Contracts/TaskHostTests.cs](tests/AIIS.Backend.Tests/Contracts/TaskHostTests.cs) — 正式宿主独立进程，随机密钥、独占 APPDATA。仅探测连接之前可判定的请求。
- [app/Plan/Workflow/Contracts.cs](app/Plan/Workflow/Contracts.cs) — 正式计划合同。保留原始 JSON 数值和属性存在性，区分省略与显式清空。
- [app/Plan/Workflow/Domain.cs](app/Plan/Workflow/Domain.cs) — 动态槽使用字符串持久化。十进制先核有效位和指数，最后才量化，避免二进制浮点及 decimal 预舍入。
- [app/Plan/Workflow/Endpoints.cs](app/Plan/Workflow/Endpoints.cs) — 仅正式读写检查会话。旧号查询直接复用集成行为，退役动作在解析前终止。
- [app/Plan/Workflow/ModuleManifest.cs](app/Plan/Workflow/ModuleManifest.cs) — 业务计划只依赖正式认证和任务字段。不装配旧匿名切片。
- [app/Plan/Workflow/Persistence.cs](app/Plan/Workflow/Persistence.cs) — 复用当前 SharedContext 连接。SQL 仅拼接内部列名和固定排序，所有请求值一律绑定。
- [app/Plan/Workflow/PlanSchema.cs](app/Plan/Workflow/PlanSchema.cs) — 核对写入和加锁依赖。无全库迁移版本限制，不依赖非业务索引名。
- [app/Plan/Workflow/Services.cs](app/Plan/Workflow/Services.cs) — 配置、同号计划与同号实绩按固定顺序锁定。只在提交成功后发出业务审计。
- [app/Plan/Workflow/Validators.cs](app/Plan/Workflow/Validators.cs) — FastAPI 结构校验先于角色权限，字段与目标等领域规则在权限通过后执行。
- [app/Task/Contracts/Fields.cs](app/Task/Contracts/Fields.cs) — 与业务表保持无符号版本号。对外修订号始终为十进制字符串。
- [app/Task/Endpoints/Fields.cs](app/Task/Endpoints/Fields.cs) — FastEndpoints 显式注册。模型校验先于角色授权，身份在认证中间件核验。
- [app/Task/ModuleManifest.cs](app/Task/ModuleManifest.cs) — 仅共享认证宿主显式启用，Integration 只开放配置读取。
- [app/Task/Persistence/FieldHistory.cs](app/Task/Persistence/FieldHistory.cs) — 删除前逐项锁核历史，主体记录及其版本使用凭据缺一不可。缺表或读异常交由宿主返回 503。
- [app/Task/Persistence/FieldSchema.cs](app/Task/Persistence/FieldSchema.cs) — 核验配置读写所依赖的列、精度及唯一键，允许无关模块和迁移独立演进。
- [app/Task/Persistence/FieldStore.cs](app/Task/Persistence/FieldStore.cs) — 配置读用一次外联。所有写操作在调用方事务内先锁单例，再按作用域、槽号锁当前定义。
- [app/Task/Services/FieldRules.cs](app/Task/Services/FieldRules.cs) — 业务属性改变发布完整版本，纯展示调整只更新当前行。
- [app/Task/Services/FieldService.cs](app/Task/Services/FieldService.cs) — 配置变更、历史检查与发布共用一个请求级连接及事务。只有确认提交后才记审计。
- [app/Task/Validators/FieldInput.cs](app/Task/Validators/FieldInput.cs) — 按 Python 请求结构的声明顺序报告首错，保留省略、显式 null 与原始大小写。
- [tests/AIIS.Backend.Tests/PlanWorkflow/WorkflowTests.cs](tests/AIIS.Backend.Tests/PlanWorkflow/WorkflowTests.cs) — 正式计划无库合同。事务、跨端与运行路由另验。
- [tests/AIIS.Backend.Tests/TaskFields/FieldTests.cs](tests/AIIS.Backend.Tests/TaskFields/FieldTests.cs) — 无库验证字段请求、版本发布和响应投影，真实锁与回滚在隔离环境验证。
- [tests/scripts/be026_http.py](tests/scripts/be026_http.py) — 双端 HTTP、SQL、授权、历史和并发隔离自检。
- [tests/scripts/be026-browser.cjs](tests/scripts/be026-browser.cjs) — 四组浏览器和 Swagger UI 检查。
- [tests/fixtures/BE026.md](tests/fixtures/BE026.md) — 两轮隔离目标、九表夹具和顺序。

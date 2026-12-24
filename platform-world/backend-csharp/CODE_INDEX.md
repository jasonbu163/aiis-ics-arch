# C# Backend Source Index

See the [README](README.md) for runtime contracts and the [development record](../plans/ARCH-BE-028-csharp-full-api-parity/tasks.md) for verification evidence.

## Program.cs

- [Program.cs](Program.cs) — 薄入口：配置/日志/静态模块/唯一 scoped Context；本机与包外配置入口按各自目标执行只读预检。

- [Properties/launchSettings.json](Properties/launchSettings.json) — 默认 Development HTTP profile。

## LocalBusinessDevelopment

- [LocalBusinessStartup.cs](Configuration/LocalBusinessStartup.cs) — 本机源码选择、专属配置来源和启动模式。
- [LocalPrivateFile.cs](Configuration/LocalPrivateFile.cs) — macOS arm64 文件身份、权限和链接检查。
- [LocalBusinessInput.cs](Configuration/LocalBusinessInput.cs) — 非秘密配置与角色动作过滤。
- [LocalObservationCatalog.cs](Configuration/LocalObservationCatalog.cs) — 观测目录验证和投影。
- [LocalBusinessStartupTests.cs](tests/AIIS.Backend.Tests/Configuration/LocalBusinessStartupTests.cs) 与 [LocalBusinessInputTests.cs](tests/AIIS.Backend.Tests/Configuration/LocalBusinessInputTests.cs) — 合成配置与拒绝路径。

- [scripts/local_business.py](scripts/local_business.py) — 本机正式 JS 与 Release API 联合启动及回环代理核验。
- [scripts/local_preflight.py](scripts/local_preflight.py) — 专用 HOME、权限、目录投影与只读预检。
- [Configuration/LocalQuerySettings.cs](Configuration/LocalQuerySettings.cs) — 校验管道输入、权限和目标元数据。
- [read-columns.txt](read-columns.txt) — 预检所需表列。
- [Common/Errors/LocalBusinessBoundary.cs](Common/Errors/LocalBusinessBoundary.cs) — 区分查询和日常模式的精确路由授权边界。
- [LocalBusinessTests.cs](tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs) — 目标与授权边界合成测试。

## Configuration

- [RuntimeStartup.cs](Configuration/RuntimeStartup.cs) 与 [RuntimeStartupTests.cs](tests/AIIS.Backend.Tests/Configuration/RuntimeStartupTests.cs) — 包外配置、权限、目标及就绪检查。
- [ContainerStartup.cs](Configuration/ContainerStartup.cs) 与 [ContainerStartupTests.cs](tests/AIIS.Backend.Tests/Configuration/ContainerStartupTests.cs) — 模式、私有文件、监听边界及镜像健康探测。

- [Configuration/ConfigurationSources.cs](Configuration/ConfigurationSources.cs) — 原生来源识别、环境与回环地址校验。
- [Configuration/StartupConfiguration.cs](Configuration/StartupConfiguration.cs) — 定位已知配置错误，不回显原值。

## Common

- [Common/Contracts/ApiResponse.cs](Common/Contracts/ApiResponse.cs) — 成功响应信封；timestamp 只表示响应生成的 Unix 毫秒。
- [Common/Modules/ModuleRegistry.cs](Common/Modules/ModuleRegistry.cs) — 静态模块组合只校验元数据；重复 ID、缺依赖、路由冲突启动失败。
- [Common/Serialization/ExactDecimal.cs](Common/Serialization/ExactDecimal.cs) — 原始十进制文本先无损归一化并检查存储边界，绝不先转 double/有损 decimal。
- [Common/Time/BusinessTime.cs](Common/Time/BusinessTime.cs) — 无时区 MySQL DATETIME 明确解释为上海日历；输出固定秒精度和 offset。

## Infrastructure

- [Infrastructure/Logging/BackendLogging.cs](Infrastructure/Logging/BackendLogging.cs) — 开发终端文本，其余 stdout 与文件 JSON Lines + 10MiB/5 文件滚动；不输出异常正文或 SQL 参数。

## tests

- [tests/AIIS.Backend.Tests/Configuration/StartupAddressTests.cs](tests/AIIS.Backend.Tests/Configuration/StartupAddressTests.cs) — 回环监听与地址校验。
- [tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj](tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj) — MSTest regression suite.
- [tests/AIIS.Backend.Tests/Contracts/HttpTests.cs](tests/AIIS.Backend.Tests/Contracts/HttpTests.cs) — 进程启动、配置脱敏与模块组合测试。
- [tests/AIIS.Backend.Tests/Configuration/NativeConfigurationTests.cs](tests/AIIS.Backend.Tests/Configuration/NativeConfigurationTests.cs) — 隔离测试宿主与原生配置优先级。
- [tests/AIIS.Backend.Tests/Contracts/LoggingTests.cs](tests/AIIS.Backend.Tests/Contracts/LoggingTests.cs) — 实际日志解析、10MiB 轮转与五文件保留；输出写入专属临时根，不改变项目依赖。
- [tests/AIIS.Backend.Tests/Domain/InputTests.cs](tests/AIIS.Backend.Tests/Domain/InputTests.cs) — 十进制精度与业务时区回归。
- [tests/AIIS.Backend.Tests/packages.lock.json](tests/AIIS.Backend.Tests/packages.lock.json) — Exact resolved dependency graph.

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
- [Common/Auth/UserPermissions.cs](Common/Auth/UserPermissions.cs) — 按装配域投影 legacy 和 actions 权限，校验角色上限和读写关系。
- [Infrastructure/Auth/SessionTokens.cs](Infrastructure/Auth/SessionTokens.cs) — JWT 签发、校验与撤销。
- [tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj](tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj) — 独立无库宿主。
- [tests/AIIS.Backend.AuthHost/packages.lock.json](tests/AIIS.Backend.AuthHost/packages.lock.json) — 宿主依赖锁。
- [tests/AIIS.Backend.AuthHost/Program.cs](tests/AIIS.Backend.AuthHost/Program.cs) — 回环测试入口。
- [tests/AIIS.Backend.AuthHost/MemoryStores.cs](tests/AIIS.Backend.AuthHost/MemoryStores.cs) — 合成用户和内存撤销记录。
- [tests/AIIS.Backend.Tests/Auth/SessionTests.cs](tests/AIIS.Backend.Tests/Auth/SessionTests.cs) — 时钟、用户变化与角色规则回归。
- [tests/AIIS.Backend.Tests/Auth/RequestValidationTests.cs](tests/AIIS.Backend.Tests/Auth/RequestValidationTests.cs) — 认证输入、错误顺序与敏感值保护。
- [tests/scripts/auth-check.mjs](tests/scripts/auth-check.mjs) — 独立 HTTP、正式入口与浏览器验证。

## Shared authentication checks

- [Configuration/UserStartup.cs](Configuration/UserStartup.cs) — 用户开关、旧配置拒绝和共享认证启动检查。
- [Common/Errors/AuthenticationBoundary.cs](Common/Errors/AuthenticationBoundary.cs) — 认证故障脱敏和请求事件。
- [Common/Errors/ApiInput.cs](Common/Errors/ApiInput.cs) — 共用整数词法、JSON 字符位置和脱敏错误。
- [tests/AIIS.Backend.Tests/Auth/PersistentTests.cs](tests/AIIS.Backend.Tests/Auth/PersistentTests.cs) — 验证缺失共享存储时拒绝回落，进程存活不代表登录可用。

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

## app/Performance

- [ModuleManifest.cs](app/Performance/ModuleManifest.cs) — 显式注册实绩、集成、兼容及退役入口，依赖用户、任务字段和业务计划。
- [Endpoints.cs](app/Performance/Endpoints.cs) — 请求与身份校验次序、业务及集成入口。
- [Input.cs](app/Performance/Input.cs) — 区分未知字段、缺省、显式空值与类型错误。
- [PerformanceRules.cs](app/Performance/PerformanceRules.cs) — 实绩部分更新、计划同步及状态转换。
- [PerformanceService.cs](app/Performance/PerformanceService.cs) — 统一锁序、历史引用、提交与审计。
- [PerformanceStore.cs](app/Performance/PerformanceStore.cs) — 同一共享连接的查询、锁定与参数化持久化。
- [OpenApi.cs](app/Performance/OpenApi.cs) 与 [Contract.json](app/Performance/Contract.json) — 实绩操作的文档转换与本地合同。
- [PerformanceTests.cs](tests/AIIS.Backend.Tests/Performance/PerformanceTests.cs) — 实绩与计划同步的无库测试。

## 共享业务路由与独立模块

- [Common/Errors/BusinessRoutes.cs](Common/Errors/BusinessRoutes.cs) — 仅为已注册的业务路由执行手动 JSON 绑定，不消耗登录或设备原始请求流。
- [app/Acquisition/ConsumerActions.cs](app/Acquisition/ConsumerActions.cs) — 消费租约及投递确认均在消费者行锁内变更。重放时复用已保存的成功响应。
- [app/Acquisition/ConsumerIdentity.cs](app/Acquisition/ConsumerIdentity.cs) — 消费服务授权仅接受独立合成凭证及其精确消费范围，用户票据不参与。
- [app/Acquisition/ConsumerState.cs](app/Acquisition/ConsumerState.cs) — 流的起点、消费游标和投递快照分别持久化；读 next 不推进游标。
- [app/Acquisition/Contract.json](app/Acquisition/Contract.json) — 本地 OpenAPI 操作、参数和响应定义。
- [app/Acquisition/Endpoint.cs](app/Acquisition/Endpoint.cs) — 采集请求按原始字节处理。用户授权与消费服务授权互不替代。
- [app/Acquisition/FactStore.cs](app/Acquisition/FactStore.cs) — 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
- [app/Acquisition/Layout.json](app/Acquisition/Layout.json) — 采集表结构描述。
- [app/Acquisition/ModuleManifest.cs](app/Acquisition/ModuleManifest.cs) — 管理员、匿名采集和消费服务身份使用独立门禁。
- [app/Acquisition/OpenApi.cs](app/Acquisition/OpenApi.cs) — 手动绑定的输入、响应及错误合同取自本模块冻结清单；标签和认证跟随实际端点。
- [app/Acquisition/Queries.cs](app/Acquisition/Queries.cs) — 历史按采集时间及 ID 排序，未指定窗口限最近 50 条；实时仅展示当前登记代次。
- [app/Acquisition/Registry.cs](app/Acquisition/Registry.cs) — PLC 登记、接管和删除均在锁定当前来源后检查版本与历史代次。
- [app/Acquisition/Rules.cs](app/Acquisition/Rules.cs) — 采集标识按 UTF-8 字节限制。历史与实时浮点值使用原始 JSON 数字文本。
- [app/Acquisition/SampleStore.cs](app/Acquisition/SampleStore.cs) — 行锁顺序为登记、流、消费绑定。事件由历史表触发器原子生成，提交前复核序号与失效时刻。
- [app/Maintenance/ConfigurationStore.cs](app/Maintenance/ConfigurationStore.cs) — 同类别配置加锁后更新，字段删除、改型和保留键冲突均拒绝。
- [app/Maintenance/Contract.json](app/Maintenance/Contract.json) — 本地 OpenAPI 操作、参数和响应定义。
- [app/Maintenance/Inputs.cs](app/Maintenance/Inputs.cs) — 模块内固定请求合同同时用于 Swagger 与输入校验。动态字典的键不进行大小写转换。
- [app/Maintenance/ModuleManifest.cs](app/Maintenance/ModuleManifest.cs) — 维保正式路径和兼容入口共享同一处理器，隐藏路径不参与文档。
- [app/Maintenance/OpenApi.cs](app/Maintenance/OpenApi.cs) — 手动绑定的输入、响应及错误合同取自本模块冻结清单；标签和认证跟随实际端点。
- [app/Maintenance/Operations.cs](app/Maintenance/Operations.cs) — 固定路由与业务分组。
- [app/Maintenance/RecordEndpoint.cs](app/Maintenance/RecordEndpoint.cs) — 区分旧停机错误、类型错误、HTTP 校验错误和保养详情原始响应。
- [app/Maintenance/RecordKind.cs](app/Maintenance/RecordKind.cs) — 表名与列名只来自固定映射，输出时还原稳定类型和动态状态。
- [app/Maintenance/RecordService.cs](app/Maintenance/RecordService.cs) — 三类台账按请求执行单事务，状态和下次保养日以业务事实重新计算。
- [app/Maintenance/RecordStore.cs](app/Maintenance/RecordStore.cs) — 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
- [app/Project/Contract.json](app/Project/Contract.json) — 本地 OpenAPI 操作、参数和响应定义。
- [app/Project/DataEndpoints.cs](app/Project/DataEndpoints.cs) — 正式路径与兼容路径共享校验、权限和持久化。
- [app/Project/ModuleManifest.cs](app/Project/ModuleManifest.cs) — 项目模块注册清单。
- [app/Project/Overview.cs](app/Project/Overview.cs) — 项目聚合读取同一事务快照。状态按库排序规则分组，再按 Python 字典精确取键。
- [app/Project/ProjectData.cs](app/Project/ProjectData.cs) — 项目读写仅提交主表，详情显式加载关联项。
- [app/Quality/Contract.json](app/Quality/Contract.json) — 本地 OpenAPI 操作、参数和响应定义。
- [app/Quality/Endpoints.cs](app/Quality/Endpoints.cs) — WEB 字段限管理员，集成端点独立放行。严格使用质量错误信封。
- [app/Quality/ModuleManifest.cs](app/Quality/ModuleManifest.cs) — 质量模块固定注册，兼容路径复用正式端点处理逻辑。
- [app/Quality/QualityService.cs](app/Quality/QualityService.cs) — 配置、任务号行按固定顺序加锁。只在本事务提交一次，未知结果不重发。
- [app/Quality/Rules.cs](app/Quality/Rules.cs) — 质量字段、任务号和结果项目按本地配置校验，保留业务自定义键。
- [app/Quality/Spc.cs](app/Quality/Spc.cs) — SPC 使用全部测点的总体方差和异常标记，控制限只取完整子组。
- [app/Scheduling/ConfigurationService.cs](app/Scheduling/ConfigurationService.cs) — 只有草稿可编辑。已发布版本由生成列 publication_day 约束同日唯一。
- [app/Scheduling/Contract.json](app/Scheduling/Contract.json) — 本地 OpenAPI 操作、参数和响应定义。
- [app/Scheduling/Contracts.cs](app/Scheduling/Contracts.cs) — 排班的时间、配置和记录合同。公开投影不包含联系方式、审核人或内部引用。
- [app/Scheduling/ModuleManifest.cs](app/Scheduling/ModuleManifest.cs) — 排班入口的装配与采用分离，未采用时拒绝所有已装配的排班接口。
- [app/Scheduling/OpenApi.cs](app/Scheduling/OpenApi.cs) — 手动绑定的输入、响应及错误合同取自本模块冻结清单；标签和认证跟随实际端点。
- [app/Scheduling/Operations.cs](app/Scheduling/Operations.cs) — 逐操作声明 FastEndpoints 路由、英文标签、权限和稳定 operationId。
- [app/Scheduling/RecordRules.cs](app/Scheduling/RecordRules.cs) — 只归一化来源提供的请求语义，不将当前配置或数据库分配的主键纳入重放判定。
- [app/Scheduling/RecordService.cs](app/Scheduling/RecordService.cs) — 记录采用当日有效版次快照；外部编号先查重放，再校验动态配置。
- [app/Scheduling/RecordStore.cs](app/Scheduling/RecordStore.cs) — 查询日期含首尾业务日。时点查询直接匹配保存的班次快照，跨午夜不改变归属日。
- [app/Scheduling/Requests.cs](app/Scheduling/Requests.cs) — 端点请求投影。选填日期按业务日解析，时点必须明确给出偏移量。
- [app/Scheduling/ScheduleStore.cs](app/Scheduling/ScheduleStore.cs) — 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
- [app/Scheduling/SchedulingEndpoint.cs](app/Scheduling/SchedulingEndpoint.cs) — 私有路由读取本次已校验会话。集成调用无会话，领域错误保留 HTTP 状态。
- [app/Scheduling/SchedulingService.cs](app/Scheduling/SchedulingService.cs) — 每次请求独占一个工作事务。外部编号并发冲突后只回查，不补写或重试。
- [app/Scheduling/Validation.cs](app/Scheduling/Validation.cs) — 对齐 FastAPI 的位置、错误类型与结构错误列表；只保留原请求体中的用户字段。
- [app/Service/ModuleManifest.cs](app/Service/ModuleManifest.cs) — 服务元信息与进程存活检查均不访问业务库。
- [app/System/Contract.json](app/System/Contract.json) — 本地 OpenAPI 操作、参数和响应定义。
- [app/System/DataEndpoints.cs](app/System/DataEndpoints.cs) — 正式路径与兼容路径共享校验、权限和持久化。
- [app/System/DictionaryData.cs](app/System/DictionaryData.cs) — 字典项按 sort 读取，按类型读取时只返回父项业务字段。
- [app/System/DictionaryRemoval.cs](app/System/DictionaryRemoval.cs) — 字典父行锁保护外键。与 Python ORM 一样，在同一事务先删子项再删父行。
- [app/System/ModuleManifest.cs](app/System/ModuleManifest.cs) — 兼容入口与正式字典入口共用权限及业务事务。
- [app/User/Management/Contract.json](app/User/Management/Contract.json) — 本地 OpenAPI 操作、参数和响应定义。
- [app/User/Management/DataEndpoints.cs](app/User/Management/DataEndpoints.cs) — 正式路径与兼容路径共享校验、权限和持久化。
- [app/User/Management/Endpoints.cs](app/User/Management/Endpoints.cs) — 自助改密只使用会话主体，后台重置及软删除需要 system 写权限。
- [app/User/Management/FoundationEndpoint.cs](app/User/Management/FoundationEndpoint.cs) — D 批保留 Python 的 HTTP 错误、业务错误和成功信封三种语义。
- [app/User/Management/FoundationInput.cs](app/User/Management/FoundationInput.cs) — 固定列白名单，camelCase 优先，保留显式 null 与未传的区别。
- [app/User/Management/FoundationStore.cs](app/User/Management/FoundationStore.cs) — D 批共用参数化命令。表名、列名仅来自模块内固定投影和字段白名单。
- [app/User/Management/ModuleManifest.cs](app/User/Management/ModuleManifest.cs) — 用户管理只由全量隔离宿主显式装配，依赖现有共享认证。
- [app/User/Management/UserChanges.cs](app/User/Management/UserChanges.cs) — 资料口令与后台重置共用强度规则。绝不记录或回显口令。
- [app/User/Management/UserData.cs](app/User/Management/UserData.cs) — 用户公开投影不含口令。管理员与主管的目标范围、字段限制按当前主体判断。
- [tests/AIIS.Backend.Tests/Acquisition/FactTests.cs](tests/AIIS.Backend.Tests/Acquisition/FactTests.cs) — 固定采集边界、租约及投递身份的跨实现样本，无库运行。
- [tests/AIIS.Backend.Tests/Contracts/FullApiModuleTests.cs](tests/AIIS.Backend.Tests/Contracts/FullApiModuleTests.cs) — 模块、权限和目标三者一致，旧隔离入口不能装配全量业务。
- [tests/AIIS.Backend.Tests/Foundation/FoundationTests.cs](tests/AIIS.Backend.Tests/Foundation/FoundationTests.cs) — 无库回归：用户管理、改密边界与公开/隐藏路由清单。
- [tests/AIIS.Backend.Tests/Foundation/RepairFoundationValidationTests.cs](tests/AIIS.Backend.Tests/Foundation/RepairFoundationValidationTests.cs) — 分页联合边界、日期、门控与请求校验回归。
- [tests/AIIS.Backend.Tests/Maintenance/RecordTests.cs](tests/AIIS.Backend.Tests/Maintenance/RecordTests.cs) — 只验证维保合同与纯规则，实际表及锁由隔离联调覆盖。
- [tests/AIIS.Backend.Tests/Quality/QualityTests.cs](tests/AIIS.Backend.Tests/Quality/QualityTests.cs) — 质量合同的无库边界与统计回归。
- [tests/AIIS.Backend.Tests/Scheduling/SchedulingTests.cs](tests/AIIS.Backend.Tests/Scheduling/SchedulingTests.cs) — 纯合同对照。重放样本由冻结 Python 服务使用无库输入计算。

## 观测、能源、授权与结构维护

- [app/ControlAgent/Contract.json](app/ControlAgent/Contract.json) — 本模块请求、响应和错误的本地 OpenAPI 合同。
- [app/ControlAgent/Gate.cs](app/ControlAgent/Gate.cs) — 门禁协议的 UTC 到期独立于上海审计时间。只允许自测，不触发外部执行。
- [app/ControlAgent/ModuleManifest.cs](app/ControlAgent/ModuleManifest.cs) — 公开契约按方法、路径和分组显式装配，受保护端点由共享认证复核身份。
- [app/ControlAgent/Scopes.cs](app/ControlAgent/Scopes.cs) — 授权动作目录只描述自测范围，不触发控制操作。
- [app/Energy/Catalog.cs](app/Energy/Catalog.cs) — 私有表计为初始目录，数据库中的显式覆写优先；登记删除保留原身份。
- [app/Energy/Configuration.cs](app/Energy/Configuration.cs) — 指标首次使用后冻结计量语义。曲线按旧版单表计及新版逐项表计投影。
- [app/Energy/Contract.json](app/Energy/Contract.json) — 本模块请求、响应和错误的本地 OpenAPI 合同。
- [app/Energy/Endpoint.cs](app/Energy/Endpoint.cs) — 配置和后台管理、按范围读取、匿名集成各自应用授权与响应合同。
- [app/Energy/EnergyStore.cs](app/Energy/EnergyStore.cs) — 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
- [app/Energy/Ingest.cs](app/Energy/Ingest.cs) — 登记来源行锁串行化相同时刻的事件。先验证整包，再写入回执、样本和首次使用时间。
- [app/Energy/Input.cs](app/Energy/Input.cs) — 正式路由与旧别名共用同一模式；动态项目键不转大小写。
- [app/Energy/ModuleManifest.cs](app/Energy/ModuleManifest.cs) — 公开目录只包含正式操作，旧集成入口复用同一处理器。
- [app/Energy/OpenApi.cs](app/Energy/OpenApi.cs) — 手动绑定的输入、响应及错误合同取自本模块冻结清单；标签和认证跟随实际端点。
- [app/Energy/Pricing.cs](app/Energy/Pricing.cs) — 项目按键顺序加锁，再锁小时元数据；未提供的分项与备注保持不变。
- [app/Energy/Reads.cs](app/Energy/Reads.cs) — 公开投影只含读数，后台查询按表计授权并附原始核查信息。
- [app/Energy/Statistics.cs](app/Energy/Statistics.cs) — 按同一事务快照核对任务边界。缺测、倒表、间隔冲突均报告原因，禁止补零。
- [app/Energy/Values.cs](app/Energy/Values.cs) — 目录键、报文和时间边界。价格按精确十进制处理，能耗事实保留微秒。
- [app/Observation/Configuration.cs](app/Observation/Configuration.cs) — 配置按固定模型列写入，历史已用槽位与曲线约束在同一事务中核验。
- [app/Observation/Contract.json](app/Observation/Contract.json) — 本模块请求、响应和错误的本地 OpenAPI 合同。
- [app/Observation/Display.cs](app/Observation/Display.cs) — 卡片与曲线使用真实快照、历史采样及配置映射，缺值与未采样分开。
- [app/Observation/Endpoints.cs](app/Observation/Endpoints.cs) — 设备与监控 API 的身份、参数及统一错误边界。
- [app/Observation/Ingest.cs](app/Observation/Ingest.cs) — 登记写入按来源串行，回执、快照与槽位首次使用在同一事务提交。
- [app/Observation/ModuleManifest.cs](app/Observation/ModuleManifest.cs) — 公开契约按方法、路径和分组显式装配，受保护端点由共享认证复核身份。
- [app/Observation/Profile.cs](app/Observation/Profile.cs) — 私有文件或本机受限投影提供设备、表计和读取范围。目标核验按库名与实例，不绑定迁移版本。
- [app/Observation/Read.cs](app/Observation/Read.cs) — 设备授权先于样本筛选。管理员可回看已删除来源，普通读取只显示有效登记。
- [app/Observation/Service.cs](app/Observation/Service.cs) — 按请求共享已核验连接。参数化数据，标识符限模块内部映射。
- [app/Observation/Sources.cs](app/Observation/Sources.cs) — 登记身份只取来源键，逻辑删除保留历史与回执。
- [app/SchemaMaintenance/Contract.json](app/SchemaMaintenance/Contract.json) — 本模块请求、响应和错误的本地 OpenAPI 合同。
- [app/SchemaMaintenance/ModuleManifest.cs](app/SchemaMaintenance/ModuleManifest.cs) — 公开契约按方法、路径和分组显式装配，受保护端点由共享认证复核身份。
- [app/SchemaMaintenance/Schema.cs](app/SchemaMaintenance/Schema.cs) — 仅检查已注册表。正式入口遇到缺失表拒绝维护，不提供建表实现或解锁选项。
- [app/User/Contract.json](app/User/Contract.json) — 本模块请求、响应和错误的本地 OpenAPI 合同。
- [tests/AIIS.Backend.Tests/ControlAgent/ScopeTests.cs](tests/AIIS.Backend.Tests/ControlAgent/ScopeTests.cs) — 自测授权目录不包含实际设备动作。
- [tests/AIIS.Backend.Tests/Energy/EnergyTests.cs](tests/AIIS.Backend.Tests/Energy/EnergyTests.cs) — 能源纯规则及请求绑定，真实交叉读写由专属共库脚本完成。
- [tests/AIIS.Backend.Tests/Energy/ParityInputRegressionTests.cs](tests/AIIS.Backend.Tests/Energy/ParityInputRegressionTests.cs) — 能源、采集及生产模块输入校验回归。
- [tests/AIIS.Backend.Tests/Observation/ObservationTests.cs](tests/AIIS.Backend.Tests/Observation/ObservationTests.cs) — 对照跨端规范化、事件身份和严格时间边界。
- [tests/AIIS.Backend.Tests/SchemaMaintenance/SchemaTests.cs](tests/AIIS.Backend.Tests/SchemaMaintenance/SchemaTests.cs) — 内存模拟最终维护边界。无数据库连接，不执行任何结构操作。

- [tests/scripts/be028-openapi.cjs](tests/scripts/be028-openapi.cjs) — 核对隔离发布进程、并发读取两条文档入口并验证取消后的可用性。
- [DictionaryInput.cs](app/System/DictionaryInput.cs) — 字典及字典项的长度、空值与整数入参校验。
- [DictionaryAndSpcTests.cs](tests/AIIS.Backend.Tests/Foundation/DictionaryAndSpcTests.cs) — 字典输入边界、SPC 日期比较和脱敏错误回归。

## Windows x64

- [WindowsWebHost.cs](Configuration/WindowsWebHost.cs) — Windows 目录包识别、同源资源和 HTML 导航。
- [WindowsWebHostTests.cs](tests/AIIS.Backend.Tests/Configuration/WindowsWebHostTests.cs) — 合成宿主分流与配置拒绝测试。
- [package-windows.ps1](scripts/package-windows.ps1) — 使用 [win-x64 锁](packages.win-x64.lock) 构建、打包并核验解压清单。

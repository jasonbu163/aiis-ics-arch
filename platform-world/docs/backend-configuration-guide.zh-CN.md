# Python 与 C# 后端配置对照

**可以指向同一个业务库和同一组表，配置与会话各自管理。** C# 不自动读取 Python 的 `.env`，整份复制或导出也无法满足 SharedDev 校验。[MySQL 允许同一账号同时建立多个连接](https://dev.mysql.com/doc/refman/8.4/en/user-resources.html)，受来源授权和连接上限约束，无须为此停止 Python。以下权限核对是本项目的接入要求。开发环境可评估共用现有 Python 应用账号。先核实实例、库、实际匹配的 MySQL 账号及来源主机、角色和有效权限，排除 root 和高权管理账号。缺证据时列出未核实项并停止。生产建议分账号。

## 按启动位置找配置

路径相对 `platform-world/`。下列地址和端口仅为模板或默认值，需另核实际覆盖项。Compose 用 shell 或 `--env-file` 展开 `${…}`，服务的 `env_file` 给容器进程注入变量，只读挂载则由应用读文件。

| 运行位置 | 配置来源和目标 |
| --- | --- |
| Python 宿主机 | [模板](../backend-python/.env.example)对应 `backend-python/.env`。[settings.py](../backend-python/settings.py) 优先取同名进程变量。冻结版在可执行文件旁找 `.env`。API 示例端口 8000，MySQL 示例 `127.0.0.1:3307`。 |
| 仅 MySQL 在 Docker | [开发](../deployment/docker-compose.database-only.yml)通过 `env_file` 注入 Python 的 `.env`，`MYSQL_HOST_PORT` 默认映射 3307 → 3306。[新项目](../deployment/docker-compose.database-only.private.yml)使用私网，不发布数据库端口。[旧版端口叠加文件](../deployment/docker-compose.database-only.prod.yml)清除开发 env_file，发布端口取指定生产 `--env-file` 的 `MYSQL_PORT`。 |
| [Python + TS 开发](../deployment/python-typescript/docker-compose.dev.yml) | 只读挂载 `backend-python/.env` 到 `/app/.env`，进程变量覆盖 `MYSQL_HOST` 和 `MYSQL_PORT`，目标为 `host.docker.internal:${MYSQL_HOST_PORT:-3307}`。栈内没有 MySQL。 |
| [Python + JS 开发](../deployment/python-javascript/docker-compose.dev.yml) | 按[模板](../backend-python/.env.docker.dev.example)准备 `backend-python/.env.docker.dev`，通过 `env_file` 注入后端和同栈 MySQL。容器内示例为 `mysql:3306`，宿主机发布端口由 `DEV_MYSQL_HOST_PORT` 控制，默认 3307。 |
| Python 生产 [TS](../deployment/python-typescript/docker-compose.prod.yml) / [JS](../deployment/python-javascript/docker-compose.prod.yml) | 按[首装手册](../deployment/windows.zh-CN.md)从[模板](../backend-python/.env.docker.prod.example)准备 `PW_ENV_FILE`，只读挂载到 `/app/.env`，私网连接 `mysql:3306`。独立包 [TS](../deployment/standalone/python-typescript/compose.yml) / [JS](../deployment/standalone/python-javascript/compose.yml) 的外层 `.env` 与挂载的 `backend/.env` 分开。 |
| C# 宿主机 | [开发配置](../backend-csharp/Properties/launchSettings.json)选择 Development。[appsettings.json](../backend-csharp/appsettings.json) 保存非秘密默认值，监听 `127.0.0.1:18108`。User 默认关闭，[启动校验](../backend-csharp/Configuration/StartupConfiguration.cs)会拒启。[Program.cs](../backend-csharp/Program.cs) 的 `/health` 仅证明进程存活。 |
| [JS](../frontend-javascript/.env.example) 5190 / [TS](../frontend-typescript/.env.example) 5191 | `VITE_API_BASE_URL` 指定 API 路径，`VITE_PROXY_TARGET` 指定开发代理上游，示例仍指向 Python 8000。`VITE_*` 不放数据库凭据或后端密钥。页面权限不能授权 API。 |

## C# 先选模式，再对字段

[普通配置](../backend-csharp/Configuration/ConfigurationSources.cs)优先级从高到低为命令行、进程环境、Development User Secrets、环境专属 JSON、appsettings.json。例如 `LoggingOptions__Directory` 对应 `LoggingOptions:Directory`。

- [旧示例与独立模式](../backend-csharp/README.zh-CN.md)中，008 的 `Database:ConnectionString` 只供历史匿名 Plan 夹具，正式入口保持 `Modules:Plan:Enabled` 缺省或 false。024 独立认证使用 `UserDatabase`，独立初始化不能用于共享库。
- [SharedDev](../backend-csharp/Configuration/SharedDevStartup.cs) 要求 `Modules:User:Enabled=true`，`Modules:User:Store` 只有一个来源且值为 `SharedDev`。整个 SharedDev 节只接受 Development User Secrets。appsettings、命令行或 `SharedDev__*` 环境变量混入，即使同值也拒启。
- macOS 默认路径为 `~/.microsoft/usersecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json`，目录名见[工程 UserSecretsId](../backend-csharp/AIIS.Backend.Api.csproj)。隔离时以获批独立 HOME 为准。文件未加密，不打印、不提交。

| Python 或外部输入 | C# SharedDev 核对项 |
| --- | --- |
| `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_DATABASE`、`MYSQL_USER`、`MYSQL_PASSWORD` | 依次对应 `SharedDev:ConnectionString` 的 `Server`、`Port`、`Database`、`User ID`、`Password`，只允许这五项各一次。按访问位置核对，[当前实现](../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)仅接受 `127.0.0.1`。库名、账号须匹配 `SharedDev:Database`、`SharedDev:Account`，另核实例 `SharedDev:ServerUuid` 和目标限制 `SharedDev:Isolation`。不能直接填 SQLAlchemy URL。运行时口令来自获准使用的 MySQL 应用账号，由本人私下提供。 |
| `MYSQL_ROOT_USER`、`MYSQL_ROOT_PASSWORD`、用户登录密码 | 管理凭据禁止用于应用连接。用户登录密码只用于应用认证。 |
| `JWT_SECRET_KEY` | 禁止复制。独立随机生成 `SharedDev:SigningKeyBase64` 与 `SharedDev:BindingKeyBase64`，须不同，解码后各至少 32 字节。`Auth:SigningKeyBase64`、`UserDatabase:ConnectionString`、`UserDatabase:InstanceId` 保持为空。切换后重新登录。 |
| `API_PERMISSION_MODE`、`SUPERVISOR_API_PERMISSIONS_JSON`、`OPERATOR_API_PERMISSIONS_JSON` | 依次核对 `Auth:PermissionMode`、`Auth:SupervisorPermissionsJson`、`Auth:OperatorPermissionsJson`。Python 模板为 legacy，C# 默认 actions，逐角色核对实际操作，不能假定等权。 |
| [Python 业务时间](../backend-python/common/integration/envelope.py) | 核对 [C#](../backend-csharp/Common/Time/BusinessTime.cs) 的 `BusinessTimeZone` 为 `Asia/Shanghai`、MySQL 会话为 `+08:00`、业务 DATETIME 保存上海本地时间。系统时区或端口相同不足以证明一致。 |

## 授权边界

[025 r4 C1.1](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) 仍是草案。另批并确认网络、输入来源且无进程覆盖后，拟仅一次定向解析 Python 本机 `.env` 中的 `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_DATABASE`、`MYSQL_USER`。缺失、重复、歧义或偏离 `127.0.0.1:3307` 即停。不读取密码、不生成 C# 配置、不改变常规启动。初筛无法证明完整权限。后续如需应用口令，仅由本人在本机私下无回显输入。

真实 3307 接入不在隔离授权内。`Isolation=None` 的端口校验不授予接入权。首次诊断仅限另批的只读认证操作，保持 `SharedDev:AllowLogoutInsert=false`（默认），不调用退出或业务写入，核对写入审计。应用只读无法约束可写账号，数据库强制只读须另核有效授权。共享结构仅走获批 Python Alembic。每笔业务只向一端提交一次，禁止双写、失败换端补写及结果未知时自动重试。

## 三个纸面案例

1. **宿主机**。Python 文件写 3307，进程另设 `MYSQL_PORT` 时以后者为准。来源不清就停止，不能按文件推断 025 目标。
2. **容器**。TS 从宿主机发布端口访问，JS 用同栈 `mysql:3306`。即使都标 3307，也须先确认发布者和实例，不能把容器服务名填给宿主机 C#。
3. **隔离 C#**。025 A+B 认证的 Development / Verification 分别用 3325 / 3326。[026 A+B](../plans/ARCH-BE-026-csharp-task-fields-plan/spec.md) 任务与计划的 TaskPlanDevelopment / TaskPlanVerification 分别用 3327 / 3328，启用 Task 后才可启用 PlanWorkflow。各用专属库和专属账号。若 Verification 仍指向开发端口或环境变量重复提供 SharedDev 键，停止并核对来源。

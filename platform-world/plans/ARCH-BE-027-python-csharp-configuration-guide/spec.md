Task ID: ARCH-BE-027
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: ARCH-BE-027 r1 已获范围批准，交 Development 编写双语指南与入口，主会话同步索引
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW Python 与 C# 后端配置对照说明
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-024, ARCH-BE-025, ARCH-BE-026

# Python 与 C# 后端配置对照指南

## 目标与写入范围

让维护者从启动位置判断配置来源，区分可核对的同一事实、各端独立配置和严禁复制的秘密。批准后仅新增 PW 下的 `docs/backend-configuration-guide.zh-CN.md` 和 `docs/backend-configuration-guide.md`，在 `docs/`、`backend-python/`、`backend-csharp/` 各自的 `README.zh-CN.md` 与 `README.md` 增加同语言入口。任务记录按 STD 分工。

## 需求与中文审阅稿

1. 开头直接回答能否共用。多语言服务常用各自的原生配置表达同一数据库目标。C# 当前不自动读取 Python 的 `.env`，整份复制或导出也不能满足 SharedDev 校验。开发环境可以评估共用同一个非高权应用账号，先核实目标实例、实际匹配的账号及来源主机、角色和有效授权。无法确认时列出缺口。生产建议分账号。

2. 先选运行位置。以下均为示例或默认值，实际生效值须另行核实。

| 运行位置 | 配置来源与判断 |
| --- | --- |
| Python 宿主机 | `backend-python/.env.example` 是模板，源码读取同目录 `.env`，同名进程变量优先。API 示例 8000，MySQL 示例 127.0.0.1:3307。冻结版查可执行文件旁的 `.env`。 |
| 仅 MySQL 在 Docker | 开发 database-only 用 Python `.env` 注入 MySQL，宿主机发布端口由 `MYSQL_HOST_PORT` 控制，默认 3307 → 3306。生产叠加文件清除开发 env_file，按指定生产 --env-file 的 MYSQL_PORT 发布。区分 Compose 插值与容器 env_file。 |
| Python + TS 开发 Compose | 只读挂载 `backend-python/.env` 到 `/app/.env`，进程环境覆盖 MYSQL_HOST 和 MYSQL_PORT，实际目标为 `host.docker.internal:${MYSQL_HOST_PORT:-3307}`。栈内不含 MySQL。 |
| Python + JS 开发 Compose | 由 `backend-python/.env.docker.dev.example` 准备 `.env.docker.dev`，通过 env_file 注入后端与同栈 MySQL。容器示例访问 `mysql:3306`，宿主机映射由 DEV_MYSQL_HOST_PORT 控制，默认 3307。 |
| Python + TS、Python + JS 生产 Compose | 两套均以 `backend-python/.env.docker.prod.example` 为模板，将 `backend-python/.env.docker.prod` 只读挂载到 `/app/.env`，host.docker.internal:3307 只是示例。独立部署包的外层 .env 与挂载的 backend/.env 分开。 |
| C# 宿主机 | appsettings.json 放非秘密默认值，Properties/launchSettings.json 的开发配置选择 Development。默认 127.0.0.1:18108，User 默认关闭，未启用会拒启。/health 仅证明进程存活。普通环境键如 LoggingOptions__Directory 对应 LoggingOptions:Directory。 |
| 前端 | JS 5190、TS 5191 为示例。VITE_API_BASE_URL 指定 API 路径，VITE_PROXY_TARGET 指向开发代理上游。VITE_* 不放数据库凭据、后端密钥，页面权限无法授权 API。 |

3. 再核对字段。给出下表并链接实际源码。列清普通 .NET 配置优先级和模式限制。SharedDev 需启用 User，Modules:User:Store 仅一个来源且值为 SharedDev。SharedDev 节只允许 Development User Secrets，存储未加密。即使值相同也拒绝 appsettings、命令行或 SharedDev__* 环境键混入。区分旧 Database、024 独立 UserDatabase 和共享模式。

| Python 或外部输入 | C# SharedDev 对应关系 |
| --- | --- |
| MYSQL_HOST、MYSQL_PORT、MYSQL_DATABASE、MYSQL_USER、MYSQL_PASSWORD | SharedDev:ConnectionString 的 Server、Port、Database、User ID、Password。按访问位置核对，库名与账号另与 SharedDev:Database、Account 一致。ServerUuid 另核实例，Isolation 选择受限目标。Python SQLAlchemy URL 不能直接填入。 |
| MYSQL_ROOT_USER、MYSQL_ROOT_PASSWORD、用户登录密码 | 管理凭据禁止作为应用连接。登录密码仅供用户认证，与 MySQL 应用口令分开。 |
| JWT_SECRET_KEY | 禁止复制。SharedDev:SigningKeyBase64 和 BindingKeyBase64 分别独立随机生成，解码后各至少 32 字节，旧 Auth:SigningKeyBase64 与 UserDatabase 连接及实例值须为空。切换后重登。 |
| API_PERMISSION_MODE、SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON | 分别核对 Auth:PermissionMode、Auth:SupervisorPermissionsJson、Auth:OperatorPermissionsJson。Python 模板 legacy，C# 默认 actions，逐角色核对实际操作，禁止假定等权。 |
| 业务时间 | 核对 Python 公共时间工具与 C# BusinessTimeZone 的 Asia/Shanghai、MySQL 会话 +08:00 和本地 DATETIME。系统时区或端口相同不能证明一致。 |

4. 单列授权边界。025 A+B 隔离认证用 3325/3326，026 A+B 任务与计划用 3327/3328，保留各自专属账号。隔离验收不授权真实 3307 接入。[025 r4 C1.1](../ARCH-BE-025-csharp-shared-dev-auth/spec.md) 仍为草案，拟经另批仅一次定向核对上述前四项，不读密码、不生成 C# 配置、不改变常规启动。初筛不证明完整权限。应用只读不能约束可写账号，说明禁用退出写入（AllowLogoutInsert 默认 false）、限制操作与核对写入审计，数据库强制只读另核授权。结构只走获批 Python Alembic，禁止双写和失败换端补写。

## 验收、风险与交接

- AC1 双语内容与入口一致，逐项回查 settings.py、示例文件、部署 Compose、C# Program.cs、Configuration/SharedDevStartup.cs 和前端模板。用宿主机、容器、隔离 C# 三个纸面案例说明地址差异、覆盖冲突和停止条件。
- AC2 全部新增相对链接可解析。核对键名、端口、状态和示例脱敏，确认仅两份指南和六个入口发生产品文档变更。记录静态检查命令与结果。
- AC3 仅静态阅读公开源码与模板。禁止读取真实配置、密钥，禁止运行服务、容器或测试程序、连库、改权、改代码、切换、发布或修改 025。防止示例被误当授权，使用占位符并链接任务现态。回退仅撤本次文档增量，保护并行工作。
- 批准后 Development 按 aiis、project-governance 记录 tasks.md，交接后 fresh-context Verification 独立复核并创建 checklist.md，最终验收归 Human Owner。自动转换、共享配置加载器和真实采用均另议。

## 修订记录

r1 送审稿 SHA-256 为 `99d7b2d5f1c5f85dfb1fbc9face3ca4a068ed72f498f2d033757d8b4dad8ddf3`。Human Owner 原话「批准 ARCH-BE-027 r1，仅文档与索引」。本次仅记录范围批准及交接，最终验收待定。

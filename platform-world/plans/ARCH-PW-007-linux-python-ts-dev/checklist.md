Task ID: ARCH-PW-007
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 2026-12-26 Human Owner 已终验 r1 双语手册和导航，Linux 实机部署由主会话另行逐步指导
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# ARCH-PW-007 r1 独立验证

依据 [owner_approved 规格](spec.md)与 [developer_handoff](tasks.md)，在全新上下文独立复核正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD `5c4fd53164792741d4aa1661923fc6c417340281`。已整合的[中文手册](../../deployment/linux-dev.zh-CN.md)、[英文手册](../../deployment/linux-dev.md)和两份部署 README 的 SHA-256 全部匹配交接记录，尚未提交。已核对根契约、双语入口和计划、当前差异及未跟踪文件，PW 无更近的 AGENTS.md。QA 仅新增本记录，索引由协调者维护。

## 验收结果

| 项目 | 结论 | 独立证据 |
| --- | --- | --- |
| AC1 | 通过 | 两版第 1–3 节给出 Bash、工具版本和容器依赖、本机上下文、端口、clone 与提交核对、工作目录、随机项目资源排查和停止条件。仓库地址与本地 origin 一致，未连接远端。 |
| AC2 | 通过 | 对照 [助手](../../deployment/init-db.mjs)第 19–47、70–110 行及两套 Compose 叠加结果。私有目录与文件分别为 0700、0600，MySQL 8.4.6 使用上海时区、内部网络和专属持久卷，无端口发布。后端同时接入应用网和同名外部库网，访问 mysql:3306，唯一 /app/.env 来自只读 app.env。启动后须核对健康、UUID、版本、28800 秒偏移和独占空库。 |
| AC3 | 通过 | [维护入口](../../backend-python/main.py)、[预检](../../backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py)和助手第 111–167 行吻合。只构建维护用 backend 镜像，核对证据卷、目标五项、停写、操作号及 binlog 前提。40 条迁移从 d4e6f8a0b2c4 至 e4122104c101。d8f2a4c6b915、c716ab3d90ef 检查全局权限，da6c32f8a701、a1c307f8d2e4 对应三条触发器。助手锁定 migrator、撤权、清会话，按四张表补回定义者权限。pwapp 只获目标库 CRUD。[建号入口](../../backend-python/scripts/maintenance/ensure_admin_user.py)只在一次性容器启用 admin，应用模板保持关闭。手册要求确认收权、建号、改密和清除初始密码文件。 |
| AC4 | 通过 | 核对 dev Dockerfile、run.py、[Vite 代理](../../frontend-typescript/vite.config.ts)、前端示例、登录路由、用户 API 和后端 registrar。热更新、同源 /api/v1、后端 127.0.0.1:8000 与唯一指定地址 5191 一致。第 1、5、6 节含可信来源限制、HTTP 风险、允许与拒绝访问、登录改密、读取用户、关闭 LAN 和可选接入限制。/health 只验证进程。 |
| AC5 | 通过 | 第 3、4、6 节区分变量恢复、首次初始化、日常保卷停启、日志与失败隔离。保留身份和迁移证据，复核锁、授权和会话，禁止盲重跑、stamp 或删卷。双语导航与本地路径已核对。 |

## 静态检查与限制

环境为 macOS arm64，Bash 3.2.57，Node 22.19.0，Python 3.9.6 仅用于文本与 AST 分析，Docker Compose v5.4.0。

- `git rev-parse HEAD`、`git status --short -uall`、`git diff`、`git diff --cached --stat`、`git diff --check`、部署目录 `shasum -a 256 linux-dev*.md README*.md` 及 `node --check init-db.mjs` 均退出 0。产品差异仅两份新手册和两条导航。
- `python3 -` 内联检查退出 0。四份文件哈希一致，手册、部署 README 与交接时两份任务记录共 148 个本地链接目标存在，新增文件无行尾空格。双语 10 对代码块逐字一致，20 次 `bash -n` 均退出 0。AST 核对 40 个迁移版本及唯一根、头。
- 部署目录用 `python3 -` 传入合成变量，运行 `docker compose --env-file /dev/null -f … config --no-env-resolution --format json`。分别叠加 database-only 与 private、python-typescript prod 与 app-private、python-typescript dev 与 app-private 及从手册提取的 stdin 覆盖。首次检查脚本退出 1，原因是网络对象额外包含空的 `ipam` 字段。改为断言网络名和 external 等实际属性后复验全部退出 0，192.0.2.10 与 127.0.0.1 两种映射均通过。未读取真实 env 文件。实际临时配置解析另见 Development 自检。

**独立静态验证 verdict 为 `qa_passed`，无文档阻塞项。** QA 交接时等待 Human Owner 最终验收。未联网、构建、启停、迁移、写库或修改防火墙。Linux 实机可用性、镜像获取、授权与回收、局域网控制、浏览器登录读库均待另批验证。QA 结论不授权部署或发布。

## Human Owner 最终验收

2026-12-26（上海），Human Owner 经主会话明确回复「验收通过。现在开始在 Linux 上部署吧，你一步一步指导我操作。」据此记录 ARCH-PW-007 r1 为 `owner_accepted`，验收范围为双语 Linux Python + TS Docker 开发简版手册、部署导航和上述 AC1–AC5 静态验证。复核四份文件 SHA-256 与交接记录一致。主会话另行指导用户在 Linux 上操作，实机部署与登录读库结果待验证。

无临时资源。Development 已记录清理自检目录，QA 证据不依赖该目录。

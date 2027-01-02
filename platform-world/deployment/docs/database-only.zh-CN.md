# 宿主机源码与独立 MySQL

[English](database-only.md) · [部署总览](../README.zh-CN.md) · [配置](configuration.zh-CN.md) · [排障](troubleshooting.zh-CN.md)

Mac/Linux 终端或 Win11 PowerShell 7 进入 `platform-world/deployment/`。每个应用按配置选一个库。禁止自动切库、双写或跨后端沿用会话。

| 当前条件 | 下一步 |
| --- | --- |
| 已获授权的外置库 | 与 DBA 核对主机、端口、库名、UUID、权限和结构。按[源码配置](configuration.zh-CN.md)填写实际目标，跳过本地 MySQL 操作。 |
| 已登记本地库 | 先用 `node database-only.mjs status`。仅已停且[存储和身份](storage.zh-CN.md)一致时执行 `node database-only.mjs up`。确认健康与已知记录后再用。 |
| 全新空站需要本地库 | 确认[工具](install.zh-CN.md)、目录独占和端口。获批后仅执行一次 `node database-only.mjs create 3307`。默认 bind，仅新建可选 `--storage volume`。应得到回环发布的 MySQL、空 schema 和本地 root。由 DBA 配置受限账号，另批初始化。 |
| 历史非托管卷 | 只按[原容器停启](#已有-mysql-的停启)操作。 |

Python + TS 按[宿主机手册](../../docs/python-typescript-development.zh-CN.md)，C# + JS 按[专用源码入口](../../backend-csharp/README.zh-CN.md)，Python + JS 按下文并使用所选目标。源码进程用 Ctrl+C 停止。所有客户端停用且写入已核清后，`node database-only.mjs stop` 保留托管数据和登记。重建与恢复另行安排。

## 命令起点

以下示例从 `platform-world/deployment/` 开始。Compose 文件内部路径按该文件所在目录解析。项目名和服务名以本站实际配置为准。

AW 工程入口见 [Field Flow Studio](../../../automation-world/field-flow-studio/README.zh-CN.md)。

## 手动测试顺序

Python + TS 请按[宿主机流程](../../docs/python-typescript-development.zh-CN.md)或[容器手册](../python-typescript/README.zh-CN.md)操作。

使用 database-only + `uv run run.py` + `pnpm dev` 时，按[宿主机源码开发](#宿主机源码开发与-database-only)执行。已登记的 bind 或命名卷先用 `node database-only.mjs status` 核对，停止时才用 `node database-only.mjs up`。只有旧非托管命名卷按[已有 MySQL 的停启](#已有-mysql-的停启)操作。

[生产按原入口单独验证，使用独立凭据](prod.zh-CN.md)

## 宿主机源码开发与 database-only

Python + JS 从部署目录开始。仅使用获批库，失败即停。

1. 缺少文件时，将 `../backend-python/.env.example` 复制为 `../backend-python/.env`，将 `../frontend-javascript/.env.example` 复制为 `../frontend-javascript/.env`；保留已有文件。在 `../backend-python/.env` 配置库名、非 root MySQL 用户及密码和 JWT secret。仅本地库使用 `MYSQL_HOST=127.0.0.1`、`MYSQL_PORT=3307`（或实际发布端口）。
2. 外置库跳过此步。已登记的库用 `node database-only.mjs status` 核对。健康时直接复用，已停止时核对登记后用 `node database-only.mjs up`。旧非托管命名卷按[已有 MySQL 的停启](#已有-mysql-的停启)核对并启动。身份或挂载不符立即停止。
3. 在 `../backend-python` 执行 `uv sync --frozen`。日常启停无需迁移。`database-only.mjs` 管理 MySQL 实例。获批后从源码初始化空库或升级已有库时，先查看[维护命令](../README.zh-CN.md#mysql-maintenance)，按[源码维护手册](../../docs/python-typescript-operations.zh-CN.md#源码维护-mysql)核对目标、授权和支持的版本。直接调用 Alembic 会绕过这些检查。若升级含 da6c32f8a701，DBA 须在执行任何 DDL 前确认 MySQL 8.x 至少为 8.0.29，详见[兼容性与失败处理](storage.zh-CN.md#兼容性与失败处理)。

4. 需要创建应用登录账号时，按下表前缀在 `../backend-python/.env` 配置。对需要的账号临时设置 `<PREFIX>_BOOTSTRAP_ENABLED=True`，指定 `<PREFIX>_BOOTSTRAP_USERNAME`、非空强密码 `<PREFIX>_BOOTSTRAP_PASSWORD` 和 `<PREFIX>_BOOTSTRAP_NAME`。首次创建保持 `<PREFIX>_BOOTSTRAP_RESET_PASSWORD=False`，不需要的账号保持关闭。

   | 前缀 | 默认用户名 | `<PREFIX>_BOOTSTRAP_ROLE` |
   | --- | --- | --- |
   | `ADMIN` | `admin` | `admin` |
   | `SUPERVISOR` | `supervisor` | `supervisor` |
   | `OPERATOR` | `operator` | `operator` |

   在 `../backend-python/` 显式执行：

   ```bash
   uv run python main.py --maintenance bootstrap-users
   ```

   **Alembic 负责建表；`uv run run.py` 和 `pnpm dev` 都不会创建登录账号。ENABLED 开关只允许这条维护命令执行相应操作。** 源码运行读取 `../backend-python/.env`，不读取 `.env.docker.dev` 或 `.env.docker.prod`；已导出的进程环境变量可覆盖文件值。MySQL 连接账号与 `users` 表中的应用登录账号彼此独立。

   三个账号均启用且尚不存在时，应出现以下摘要（自定义用户名会显示对应值）：

   ```text
   target=admin_user status=created username=admin role=admin
   target=supervisor_user status=created username=supervisor role=supervisor
   target=operator_user status=created username=operator role=operator
   ```

   RESET_PASSWORD=False 时重复执行会保留已有用户并报告 `status=exists`；关闭的账号报告 `status=skipped reason=bootstrap_disabled`。RESET_PASSWORD=True 会重置已有密码并重新激活账号，报告 `status=password_reset`，只用于明确需要的重置。成功后将启用开关改回 False、清空 bootstrap 密码，并保持重置开关 False；已创建的账号仍可使用。
5. 在 `../backend-python/` 启动 API：

   ```bash
   uv run run.py
   ```

   另开终端，在 `platform-world/deployment/` 操作。配置 `../frontend-javascript/.env`：`VITE_API_BASE_URL=/api/v1`、`VITE_PROXY_TARGET=http://127.0.0.1:8000`（匹配后端端口）、`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`，然后执行：

   ```bash
   pnpm --dir ../frontend-javascript install --frozen-lockfile
   pnpm --dir ../frontend-javascript dev
   ```

   打开 Vite 输出的地址，使用刚初始化的应用账号登录。API 已运行且连接同一数据库时，创建账号通常无需重启 API；修改后端连接配置后需要重启后端。

登录返回 HTTP 401 时，先检查 bootstrap 输出，以及 API 和维护命令是否使用同一数据库、是否存在环境变量覆盖，再核对输入的账号密码。仅凭 401 不能断定账号不存在。维护命令报缺表时核对迁移目标及迁移成功结果；连接失败时检查 MySQL healthy 状态和宿主机发布端口。前端角色/页面配置不会创建后端账号。

### 已有 MySQL 的停启

**下方步骤仅适用于旧非托管命名卷。** 已登记的 bind 或命名卷用 `node database-only.mjs status` 核对，停止时用 `node database-only.mjs up`，跳过以下步骤。

在原 Docker context 的 `platform-world/deployment/` 执行。任何命令失败、原卷缺失、内容为空或身份不符均须停止，保留现状并核对原始登记和备份。

1. 确认 MySQL 属于项目 `aiis-ics-arch-database-only`，并将 `aiis-ics-arch-database-only_mysql_data` 挂载到 `/var/lib/mysql`。将第一条命令显示的容器 ID 填入第二条命令的 `MYSQL_CONTAINER_ID`。若第一条命令未输出 ID，先停止操作，核对 Docker context 和 Compose 项目名。

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps -a -q mysql
   docker inspect --format '{{json .Mounts}}' MYSQL_CONTAINER_ID
   ```

2. 只读确认原卷存在，数据库管理员核对原 UUID 和数据完整性。确认无共享写入者后，仅启动已停止的原容器。需要更名、重建或更换挂载时单独安排停写、备份和恢复方案，不在日常启动中执行。

   ```text
   docker volume inspect --format '{{.Name}}' aiis-ics-arch-database-only_mysql_data
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml start mysql
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps mysql
   ```

3. 确认 healthy，复核 UUID、挂载和已知业务记录后再开放访问。

计划停止已核实的旧容器时先停写，再用 `docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml stop mysql`，保留容器和卷。

## 可选事实/业务集成入口

启动后现场接口可能已可达。当前采集按 [v2 与 v3 采集指南](../../../docs/acquisition-data-guide.zh-CN.md)配置，v1 仅供历史版本查阅。表结构就绪后仍须分开核对目标、来源登记、授权及消费状态。在网关封闭未采用的入口并防止绕行。

后续操作应按所属[事实维护](../../backend-python/scripts/plc_facts_maintenance/README.zh-CN.md)、[业务时间采用](../../backend-python/scripts/business_time_adoption/README.zh-CN.md)手册及精确任务的目标证据执行。本启动教程不接通DAA上传或SMA投递；本节只补导航与边界，不新增命令或数据库操作授权。

## 前置条件

以下仅用于隔离的 Python + JS 源码验证，无需本地库。新开终端进入 `platform-world/deployment/`。

- 安装与 `../backend-python/` 兼容的 Python 和 `uv`。
- 安装与 `../frontend-javascript/` 兼容的 Node.js 和 `pnpm`。
- 仓库中不得有已提交的 `.env`、客户输入、生成输出或真实连接地址。

## 顺序

使用隔离的占位配置。`no_db` 跳过公共数据库准备步骤。全量测试可能建库、创建用户、授权、删除并重建测试库中的表，仅限另行获批的隔离 MySQL 实例。确认 `TEST_MYSQL_DATABASE` 与 `MYSQL_DATABASE` 不同。

```bash
cd ../backend-python
uv sync --frozen
uv run python -m compileall -q app core database projection scripts tests main.py run.py settings.py build.py
uv run pytest -q -m no_db

cd ../frontend-javascript
pnpm install
pnpm build

```

只有单独获批的运行时任务才能使用项目自有的非生产环境。数据库迁移执行、Docker 生命周期、PLC 采集、打包和 Git/GitHub 操作不属于本源码基线。

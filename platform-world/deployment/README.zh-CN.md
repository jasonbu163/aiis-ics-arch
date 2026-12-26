# 初始化与本地验证

生产部署（外置 MySQL，任选一套，默认读写） · [Win11](windows/external.zh-CN.md) · [Linux](linux-prod.zh-CN.md)

**[Linux 全套 Docker dev · Python + TS](linux-dev.zh-CN.md)**

[Win11 首装与切换 · Python + TS 和 C# + JS 共用一个库](windows/shared.zh-CN.md) · 只安装一次，两套默认均可读写，分时运行。

[Windows x64 同机运行 JS 与 C#](windows-csharp.zh-CN.md) 说明自包含 ZIP 的构建、验包、包外配置和回退。Windows 实机验证待另批。

[Windows 单机运维入口 · Python 或 C# 配 TS / JS](windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

**[Windows 首装与日常启停 · Python + TS / JS](windows.zh-CN.md)**

English version: [English](README.md)

[Python + TS](#python-与-typescript) · [TS 独立交付](standalone/python-typescript/README.zh-CN.md) · [通用现场要求](#独立现场交付)

Python 后端可配 [TypeScript 前端](#python-与-typescript) 或原有 JavaScript 前端。两种开发组合的数据库入口不同。

| 入口 | 运行环境文件 | 运行内容 |
| --- | --- | --- |
| `python-typescript/docker-compose.dev.yml` | `../backend-python/.env`、`../frontend-typescript/.env.docker.dev` | Python 与 TS 热更新，共用宿主机开发库。 |
| `python-typescript/docker-compose.prod.yml` | [`PW_ENV_FILE`](python-typescript/.env.prod.example) | Python 与 Nginx 挂载预构建的 TS dist。首次迁移必须按下方专属 database-only 网络与收权流程操作。 |
| `python-javascript/docker-compose.dev.yml` | `../backend-python/.env.docker.dev`、`../frontend-javascript/.env.docker.dev` | 支持源码热更新的 Python 后端和 JavaScript 前端，以及 MySQL。 |
| `docker-compose.database-only.yml` | `../backend-python/.env` | 仅运行 MySQL，使用独立卷 `aiis-ics-arch-database-only_mysql_data`。 |
| `docker-compose.database-only.yml` + [private](docker-compose.database-only.private.yml) | `db.env` | 新项目专用内网，无数据库发布端口。[旧端口映射](docker-compose.database-only.prod.yml)不适用于首次初始化。 |
| `python-javascript/docker-compose.prod.yml` | [`PW_ENV_FILE`](python-javascript/.env.prod.example) | Python 与 Nginx 挂载预构建的 JS dist。首次初始化同 TS。 |

Docker 构建、启停与数据库写入须单独批准运行范围。

## 部署组合

统一运维入口另有验证范围。Python + TS 和 Python + JS 已在 Mac 分组演练，C# 两组均待补 PowerShell、应用与 Python 维护镜像及同批清单后实测。Windows 实机及现场另验。独立部署使用外置 MySQL，结构变更只走获批的 Python Alembic。

| 组合 | 支持状态 | Compose 入口 |
| --- | --- | --- |
| `python-javascript` | 现行 | [dev](python-javascript/docker-compose.dev.yml)、[prod](python-javascript/docker-compose.prod.yml) |
| `python-typescript` | [已做本机 Docker 验证](#python-与-typescript) | [开发](python-typescript/docker-compose.dev.yml)、[生产](python-typescript/docker-compose.prod.yml)、[独立现场](standalone/python-typescript/compose.yml) |
| `csharp-javascript` | Linux ARM64 隔离演练已验收，Windows x64 原生 ZIP 只验交叉构建与验包 | [开发](csharp-javascript/docker-compose.dev.yml)、[生产](csharp-javascript/docker-compose.prod.yml)、[原生 ZIP](windows-csharp.zh-CN.md) |
| `csharp-typescript` | 已验前端构建及静态编排，整组运行待验 | [统一运维入口](windows/README.zh-CN.md) |

## Python 与 TypeScript

日常开发推荐宿主机源码。先选运行方式，再按对应手册执行。两个前端代理同一 Python 时共享业务数据，浏览器登录状态按来源分开。

### 宿主机和共享开发库

[首次准备、日常启动和已有库升级](../docs/python-typescript-development.zh-CN.md)。浏览器 `5191` → Python `8000` → 开发 MySQL `3307`。已就绪的库直接复用。

### Docker 开发

[Python + TS 热更新](python-typescript/README.zh-CN.md#docker-开发)只启动应用，复用宿主机发布的开发库。默认与宿主机开发占用相同的 5191、8000。不要照搬下方 JS 全栈的独立 MySQL 和停库步骤。

### 生产和独立现场

| 手头有什么 | 使用哪份手册 | 默认入口 |
| --- | --- | --- |
| 有源码的部署主机 | [Windows 首装与日常启停 · Python + TS / JS](windows.zh-CN.md) | Web `127.0.0.1:18081` |
| 仓库外的交付目录 | [打包、传输和离线启动](standalone/python-typescript/README.zh-CN.md) | 仅 Web `127.0.0.1:18080` |
| 正在使用的系统 | [日常检查、排障和回退](../docs/python-typescript-operations.zh-CN.md) | 按实际发布端口 |

Python + TS 的 Docker 开发、生产和独立包已做过本机隔离启动验证。具体版本、目标主机、原生 Nginx、IIS 和现场恢复仍需分别核验。

## Python + JavaScript 兼容入口

以下命令、容器名和手动测试顺序适用于原有 Python + JS。TS 请使用上方手册。

## 命令起点

以下示例从 `platform-world/deployment/` 开始。仓库根可执行 `docker compose -f platform-world/deployment/docker-compose.database-only.yml config --quiet`。带 `--env-file` 的命令在仓库根执行时，将参数改为 `platform-world/backend-python/.env.docker.dev` 等仓库根相对路径。Compose 文件内部路径按该文件所在目录解析。

| 入口 | 服务键 | 默认项目的容器名 |
| --- | --- | --- |
| database-only | `mysql` | `aiis-ics-arch-database-only-mysql` |
| dev | `backend` | `aiis-ics-arch-dev-backend-python` |
| dev | `frontend` | `aiis-ics-arch-dev-frontend-javascript` |
| prod | `backend` | `<id>app-backend-python` |
| prod | `frontend` | `<id>app-frontend-javascript` |

Compose 命令使用服务键。这五个容器名使用当前 Compose 项目名作为前缀，对应服务以单实例运行。

AW 工程入口见 [Field Flow Studio](../../automation-world/field-flow-studio/README.zh-CN.md)。

## 可选事实/业务集成入口

普通启动不自动启用现场接入。当前采集按 [v2 与 v3 采集指南](../../docs/acquisition-data-guide.zh-CN.md)配置，v1 仅供历史版本查阅。表结构就绪后仍须分开核对目标、来源登记、授权及消费状态。未采用的集成保持关闭。

后续操作应按所属[事实维护](../backend-python/scripts/plc_facts_maintenance/README.zh-CN.md)、[业务时间采用](../backend-python/scripts/business_time_adoption/README.zh-CN.md)手册及精确任务的目标证据执行。本启动教程不接通DAA上传或SMA投递；本节只补导航与边界，不新增命令或数据库操作授权。

## 手动测试顺序

Python + TS 请按[宿主机流程](../docs/python-typescript-development.zh-CN.md)或[容器手册](python-typescript/README.zh-CN.md)操作。下方 Python + JS 组合切换仅适用于专属测试项目。保留共享数据库和在用服务，端口冲突时为测试另选端口。

使用 database-only + `uv run run.py` + `pnpm dev` 时，按[宿主机源码开发](#宿主机源码开发与-database-only)执行。复用已初始化的数据库时，按[已有 MySQL 的停启](#已有-mysql-的停启)操作。

生产按[单机部署](#单机部署)验证，保留专属网络和卷。[完整 dev](#源码开发栈)使用独立的开发项目与端口，禁止复用生产凭据。

## 前置条件

- 安装与 `../backend-python/` 兼容的 Python 和 `uv`。
- 安装与 `../frontend-javascript/` 兼容的 Node.js 和 `pnpm`。
- 仓库中不得有已提交的 `.env`、客户输入、生成输出或真实连接地址。

## 顺序

```bash
cd ../backend-python
uv sync
uv run python -m compileall -q app core database projection scripts tests main.py build.py
uv run pytest -q -m no_db

cd ../frontend-javascript
pnpm install
pnpm build

```

只有单独获批的运行时任务才能使用项目自有的非生产环境。数据库迁移执行、Docker 生命周期、PLC 采集、打包和 Git/GitHub 操作不属于本源码基线。

## 宿主机源码开发与 database-only

MySQL 使用 `docker-compose.database-only.yml`、后端和前端分别在宿主机通过 `uv` 与 `pnpm` 运行时，使用本节。从 `platform-world/deployment/` 开始，仅对获批开发数据库执行启停和写入命令；任何步骤失败都先处理再继续。

1. 缺少文件时，将 `../backend-python/.env.example` 复制为 `../backend-python/.env`，将 `../frontend-javascript/.env.example` 复制为 `../frontend-javascript/.env`；保留已有文件。在 `../backend-python/.env` 配置库名、非 root MySQL 用户及密码、root 密码和 JWT secret。宿主机使用 `MYSQL_HOST=127.0.0.1`、`MYSQL_PORT=3307`（或实际发布端口）。先停止端口冲突的完整 dev 栈；它的数据库卷和用户与 database-only 独立。
2. 启动 MySQL，等待 `ps` 显示 healthy。目标 database-only 服务已健康时可跳过启动。

   ```bash
   docker compose -f docker-compose.database-only.yml config --quiet
   docker compose -f docker-compose.database-only.yml up -d mysql
   docker compose -f docker-compose.database-only.yml ps
   ```

3. 安装后端依赖。首次建库或单独获批的结构升级执行 Alembic。

   ```bash
   cd ../backend-python
   uv sync
   uv run alembic upgrade head
   ```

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
   uv run python run.py
   ```

   另开终端，在 `platform-world/deployment/` 操作。配置 `../frontend-javascript/.env`：`VITE_API_BASE_URL=/api/v1`、`VITE_PROXY_TARGET=http://127.0.0.1:8000`（匹配后端端口）、`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`，然后执行：

   ```bash
   pnpm --dir ../frontend-javascript install --frozen-lockfile
   pnpm --dir ../frontend-javascript dev
   ```

   打开 Vite 输出的地址，使用刚初始化的应用账号登录。API 已运行且连接同一数据库时，创建账号通常无需重启 API；修改后端连接配置后需要重启后端。

登录返回 HTTP 401 时，先检查 bootstrap 输出，以及 API 和维护命令是否使用同一数据库、是否存在环境变量覆盖，再核对输入的账号密码。仅凭 401 不能断定账号不存在。维护命令报缺表时核对迁移目标及迁移成功结果；连接失败时检查 MySQL healthy 状态和宿主机发布端口。前端角色/页面配置不会创建后端账号。

### 已有 MySQL 的停启

在现有数据库所属的 Docker context 中，从 `platform-world/deployment/` 执行。容器已停止且只需恢复运行时，使用 `docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml start mysql`。需要采用新容器名时，在获批的短暂停机窗口按下列步骤操作。若命令失败，或项目、卷的核对结果与预期不符，先停止操作。

1. 确认 MySQL 属于项目 `aiis-ics-arch-database-only`，并将 `aiis-ics-arch-database-only_mysql_data` 挂载到 `/var/lib/mysql`。将第一条命令显示的容器 ID 填入第二条命令的 `MYSQL_CONTAINER_ID`。若第一条命令未输出 ID，先停止操作，核对 Docker context 和 Compose 项目名。

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps -a -q mysql
   docker inspect --format '{{json .Mounts}}' MYSQL_CONTAINER_ID
   ```

2. 执行普通 `down` 保留命名卷。重新启动 MySQL 前确认原卷仍存在。`-v` 和 `--volumes` 会删除命名卷。

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml down
   docker volume inspect --format '{{.Name}}' aiis-ics-arch-database-only_mysql_data
   ```

3. 启动 MySQL，等待 `ps` 显示 `healthy`。检查容器名是否为 `aiis-ics-arch-database-only-mysql`，按第 1 步检查新容器 ID 对应的挂载，并通过应用读取一条已知记录。

   ```text
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml up -d mysql
   docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps mysql
   ```

已有数据库复用原有结构和账号。获批的结构升级按需执行迁移，需要新增账号时执行账号初始化。

## 源码开发栈

开发栈固定使用 project name `aiis-ics-arch-dev`、MySQL `8.4.6`、源码热更新、独立 migration 服务，以及默认关闭的 bootstrap profile。

```bash
cp ../backend-python/.env.docker.dev.example ../backend-python/.env.docker.dev
cp ../frontend-javascript/.env.docker.dev.example ../frontend-javascript/.env.docker.dev
# 只替换本地开发占位值；所有 bootstrap flag 保持 false。

docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml config --quiet
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml build backend frontend
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml up -d mysql
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml up migration
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml up -d backend frontend

# 可选的 default-off 证明：三个 bootstrap 用户都必须被跳过。
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml \
  --profile bootstrap run --rm bootstrap

# 测试后停止，保留数据库卷和运行 env 文件。
docker compose --project-name aiis-ics-arch-dev \
  --env-file ../backend-python/.env.docker.dev -f python-javascript/docker-compose.dev.yml \
  down --remove-orphans
```

Vite `/api` proxy 会把原始路径传给 backend。健康检查使用 backend 直连 `/health`；可通过需要认证的 API 路径证明代理可达，而无需新增第二个健康路由。

## 单机部署

按[Windows 首装手册](windows.zh-CN.md)选择 TS 或 JS，依次准备配置、构建、核对 MySQL UUID、初始化、启动和登录。两个生产 Compose 都叠加[应用内网配置](docker-compose.app-private.yml)。旧 JS 的固定 `.env.docker.prod` 挂载、直接发布 8000 和裸跑 Alembic 的命令已退出本流程。已有站点不要直接套用新文件。

需要 DBA 逐项手工执行时，另见 [TS 详细流程](python-typescript/README.zh-CN.md#生产部署)。两条路径选一条。

## 独立现场交付

[Python + TS 打包与离线启动](standalone/python-typescript/README.zh-CN.md)使用 TS 专属文件。下方构建与组装示例使用 Python + JS。原生代理、清单、日志和恢复要求适用于两种组合。原生模板已静态检查，实际主机需单独验收。构建、载入镜像、启停、修改主机或数据库及流量切换须另批。

| 宿主机 | Web | Python FastAPI |
| --- | --- | --- |
| Linux 或运行 Linux 容器的 Windows Pro / Enterprise | 容器 Nginx | 同一 Compose 网络的 `backend:8000` |
| Linux | 原生 Nginx | 本机或远端 Linux 容器 |
| Windows Server | 原生 Nginx 或 IIS | 另一台获准的 Linux 容器宿主。排除 WSL2 和本机 Linux 容器栈 |

### 构建与复用

在构建机的 [frontend-javascript](../frontend-javascript/README.zh-CN.md) 使用项目 pnpm 版本和锁文件，核对含 shell 覆盖的最终生产值。依次运行 `pnpm install --frozen-lockfile`、`pnpm check:access --mode production`、`pnpm build`。VITE 仅填写公开值。

- `VITE_API_BASE_URL=/api/v1` 走同源代理。改值后须重建并核查跨域、Cookie 和 HTTPS。
- `VITE_SUPERVISOR_PAGE_ACCESS_JSON` 和 `VITE_OPERATOR_PAGE_ACCESS_JSON` 填启用且非 admin 专属的叶子 pageId。operator 必须是 supervisor 子集，`[]` 不授权页面。先排除未知、禁用、格式错误、管理员专属及已退役输入。接口权限、动作和数据范围另验。
- 默认 `VITE_SCHEDULING_ADOPTED=false`。采用证据、结构、权限及后端 `SCHEDULING_ADOPTED=true` 齐备后，才改 true 重建并逐角色测试。
- 设置 `VITE_FRONTEND_MOCK_ENABLED=false` 和 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。Mock 会改变请求来源，生产构建剔除开发演示入口和预填数据。用隔离账号验证真实 API。

源码、依赖或构建输入变化须重建。跨客户仅当前端版本、公开输入、模块、页面范围一致且 API 合同匹配兼容时复用。代理目标、域名、证书、数据库连线和兼容的后端设置可独立变更。无需前端运行时配置加载器。

### 组装现场目录

1. 将 [compose.yml](standalone/python-javascript/compose.yml)、[端口覆盖](standalone/python-javascript/compose.backend-port.yml) 和 [.env.example](standalone/python-javascript/.env.example) 放在同一目录。示例复制为 `site.env`，仅供 Compose 插值，镜像标签换为核实的本地标签。排除 shell 同名覆盖，每次命令使用本站专属项目名。
2. 按[生产示例](../backend-python/.env.docker.prod.example) 私下填写 `backend/.env`。设置 `BACKEND_HOST=0.0.0.0`、`BACKEND_PORT=8000`、可达的外置 MySQL 地址和端口、非 root 应用凭据、私有 JWT_SECRET_KEY，按启动策略明确 SUPERVISOR_API_PERMISSIONS_JSON 和 OPERATOR_API_PERMISSIONS_JSON。可选模块默认关闭。仅允许运维和服务身份读取，挂至只读 `/app/.env`。预建可写 `logs/backend/` 对应 `/app/logs`，保持 `LOG_DIR=logs`。[镜像](../backend-python/Dockerfile) 自带 config 和迁移，保留内置配置，外置 MySQL 无需挂 data。初始化和迁移另批。
3. Web 主机把 `dist/` 内容复制至 `wwwroot/`，确认服务可读 `wwwroot/index.html` 及资源。容器模式将该目录挂至 `/usr/share/nginx/html/current`，复制 [nginx.conf](../frontend-javascript/nginx.conf) 为 `nginx/nginx.conf` 挂至 `/etc/nginx/conf.d/default.conf`，两项均只读。纯后端宿主可省略这两项源文件。凭据、采用文件和备份置于 Web 根、源码、镜像及公开交付包以外。

通用实绩无需旧接入文件。下列私有路径仅按需添加。

**Python + TS 源码部署。** 按[只读 Linux 卷流程](../docs/python-typescript-operations.zh-CN.md)配置。旧镜像须独立核验后才能启用以下加载器。

- [TASK_INTEGRATION_PROFILE_FILE](../backend-python/app/task/eligibility.py)
- [OBSERVATION_PROFILE_FILE](../backend-python/app/equipment_observation/profile.py)
- [PLC_FACTS_V2_PROFILE_FILE](../backend-python/app/plc_facts/v2_config.py)
- [ACQ_CONSUMPTION_CREDENTIALS_FILE](../backend-python/app/plc_facts/consumption_config.py)

### 获批后的离线操作

从组装目录执行，选支持 pull_policy 和 create_host_path 的 [Compose](https://docs.docker.com/reference/compose-file/services/)。核对归档 SHA-256 后执行 `docker image load -i images.tar`，逐个用 `docker image inspect IMAGE` 对照清单的系统、架构、ID 和标签。缺失或不符即停止。Python 镜像须自带健康检查，Nginx 须支持 sh。下列模式二选一。

**容器 Web。** 默认仅向回环发布 Web。使用获准的入口代理，或调整 PW_WEB_IP 和 PW_WEB_PORT 并限制访问。外部 Web 不能直接使用 Compose DNS。

```sh
docker compose --env-file site.env -p pw-site-a -f compose.yml config --quiet
docker compose --env-file site.env -p pw-site-a -f compose.yml up -d --no-build --pull never
```

**原生 Web。** 在 site.env 明填 PW_BACKEND_IP 和 PW_BACKEND_PORT，同机例如 127.0.0.1 和 18000。跨机仅绑指定私网接口，使用对 Docker 生效的防火墙或网络策略仅放行代理来源。检查监听冲突，从允许及禁止的来源分别测试。来源未受限即停止。缺值时插值失败。合并配置仍含 frontend，务必指定 backend。

```sh
docker compose --env-file site.env -p pw-api-a -f compose.yml -f compose.backend-port.yml config backend
docker compose --env-file site.env -p pw-api-a -f compose.yml -f compose.backend-port.yml up -d --no-build --pull never backend
```

- [原生 Nginx](frontend/nginx/nginx-native.conf) 在加载 mime.types 的 http 块内引入。替换 192.0.2.10:18000、监听、站点名和根目录。Linux 可用 /etc/nginx/conf.d/pw.conf，由 systemd 管理。[Windows](https://nginx.org/en/docs/windows.html) 从 nginx.conf 引入 conf/pw.conf，路径用 C:/pw/wwwroot 等正斜杠形式，在安装目录运行。该测试版控制台程序需获准的守护方案支持无人登录启动和崩溃恢复。先 `nginx -t` 再 `nginx -s reload`。
- IIS 安装静态内容、默认文档、[URL Rewrite 和 ARR](https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing)。评估其他站点影响后在服务器 ARR 设置启用代理。站点指向 wwwroot，应用池身份授予读权限，放入 [web.config](frontend/iis/web.config)，替换两处上游。500.19 检查配置节委派。站点和池启用自动启动。核实[缓存策略](https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/clientcache)使首页重验证、哈希资产缓存一年。

HTTPS 在 Web 或获准网关终止。现场负责域名、端口绑定、证书链信任、私钥权限和续期。HTTP 样例限受控链路，跨不可信网络先加密。清理不可信转发头并逐跳验证原始协议和主机。Nginx 转发自身协议，上游卸载 TLS 时可能需先审核调整代理。

### 清单与更新

每版填写一份，保留验证过的上一版包、镜像、站点设置及私有配置备份，清单排除私钥和凭据。

```text
site / date (+08:00) / target OS / CPU =
frontend version / source ref / archive SHA-256 / public inputs summary =
Python image: name / version / platform / digest / image ID / archive SHA-256 =
Nginx image: name / version / platform / digest / image ID / archive SHA-256 =
native Web / modules / versions =
each config template: path / version / SHA-256 =
API contract version / OpenAPI SHA-256 =
Alembic revision / verified schema constraints / compatible combinations =
```

Alembic revision 仅供追溯和显式维护核对。检查实际结构及约束，启动和请求不设全库版本门槛。

- **前端** — 核查 API、模块及角色。保留挂载目录和 web.config，先写资源，最后替换 index.html，为已打开页面保留旧哈希文件。验版本、深链和登录，失败恢复完整旧包。通常无需重启，替换绑定目录时按原项目重建 frontend。
- **后端** — 对照当前前端、配置和结构检查 API。在批准窗口用新标签重建 backend，验健康、鉴权和读写。后端 IP 改变时重载 Nginx。结构和新增写入仍兼容才恢复旧镜像。
- **配置** — 检查差异及权限。原地修改 env 后重启后端。原子替换绑定文件或变更映射后重建受影响服务。Web 先校验再重载。失败恢复旧文件及绑定。VITE 变化重建前端。
- **数据库或联合** — 先核对目标身份、可恢复备份、迁移及过渡兼容性、暂停写入和增量捕获方案。先执行另批的兼容结构变更，再验后端和权限，最后切前端。不兼容组合需协调维护窗口。回退前保存并核对新增写入，结构回退、恢复或补偿另批。禁止旧备份覆盖新数据。

### 运维与证据

[Python](../backend-python/common/log.py) 生产 stdout 和文件均为 JSONL。LOG_MAX_BYTES=10485760、LOG_BACKUP_COUNT=5 含当前文件每个输出约 60 MiB。逐进程计算普通和错误文件，另计两个容器各自 json-file 流（各 10m × 5，含 Nginx）。核实服务写权限，限制运维读取范围。

原生 access/error 日志位于 /var/log/nginx 或 Windows 安装目录 logs，用 logrotate 或计划任务按日或大小轮转，再用 `nginx -s reopen` [重开](https://nginx.org/en/docs/control.html)。IIS 查看站点日志目录（通常为 %SystemDrive%\inetpub\logs\LogFiles\W3SVC{ID}），设置每日滚动和过期归档计划清理。按峰值日量乘保留天数并留轮转余量，剩余容量低于一天峰值之前告警。启用前审核请求日志，排除敏感查询、令牌及正文，证据脱敏。

按请求时间和站点关联 Web 状态与代理日志，检查首页缺失、宿主文件类型、守护进程所见路径和服务权限。502 查上游解析、监听、防火墙、容器健康、应用日志和应用身份到外库的连通性。缺日志查目录属主和磁盘空间。

各层记录版本、环境、时间、脱敏结果、失败项及待决条件。静态仅核对 Compose 解析、XML、路由、缓存、路径和链接。以下各层分别另批。共通检查含首页、SPA 刷新、登录、/assets/ 缺失文件 404、API 错误透传和 /api/v1/health 优先于通用 /api/v1/ 代理到 /health。

1. 专属 Docker 项目、网络、端口、测试库及账号。两模式离线免构建拉取，验平台、缺文件、来源限制、共通场景、静态免重启更新回退、轮转和含引擎启动的无人值守重启。
2. Linux 原生 Nginx 记录配置测试、身份、读取、上游、共通场景、日志及恢复。
3. Windows Server 实机分别验证 Nginx 与 IIS 的系统及组件版本、权限、证书、远程代理、共通场景和无人登录恢复。
4. 复核 [BE-015 r2](../plans/ARCH-BE-015-pw-api-standardization/tasks.md) 正式整合、交接、QA 和 Owner 决定后锁定配套静态包、镜像、模板与 API，排除隔离候选。验 admin、supervisor、operator 页面及动作、/api/v1/auth/me 能力、直接请求拒绝、匿名及机器边界、支持的新旧路径与授权模式、维保 002 至 006 和 006 退役项。现场核实主机、TLS、数据库兼容、配置、镜像、回退及管理员复验后由 Owner 明确验收。

- [JS + C# · 同源部署与恢复](csharp-javascript/README.zh-CN.md)

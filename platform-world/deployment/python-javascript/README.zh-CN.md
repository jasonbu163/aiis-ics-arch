# Python + JavaScript 兼容生产部署

新建手工单站应用在私有参数文件填 `COMPOSE_PROJECT_NAME=aiis-ics-arch-prod`，隔离任务示例为 `aiis-ics-arch-prod-pw026-01`。按[手工冲突检查](../docs/storage.zh-CN.md#手工-compose-首次构建与启动)确认最终项目名与资源。复用外置或已登记独立库只建应用组，沿用原库及网络。已有站点和自定义 DBA 栈沿用原参数。

[English](README.md) · [部署总览](../README.zh-CN.md)

新建 Docker Dev 请选择 [Python + TS 或 C# + JS](../docs/dev.zh-CN.md)。Python + JS 联调使用[宿主机源码](../docs/database-only.zh-CN.md#宿主机源码开发与-database-only)。退役开发栈的旧站保留原版本、私有文件和卷，禁止统一 Dev 接管旧卷。

- **Windows 新建独占生产站点**。按 [Windows 手册](../docs/windows.zh-CN.md)选择 `$variant = 'js'`，在 `frontend-javascript` 构建。准备阶段生成 `db.env`、`compose.env` 和 `app.env`。Web 默认在 `http://127.0.0.1:18081/login`，通过同源 `/api/v1` 连接。登录后核对获准的记录。
- **手工生产部署**。使用 [Compose](docker-compose.prod.yml)、构建后的 JS dist 和 [Nginx](../../frontend-javascript/nginx.conf)。按[部署示例](.env.prod.example)填写路径，`PW_ENV_FILE` 指向私有[应用配置](../python-typescript/app.env.example)。叠加[应用内网配置](../docker-compose.app-private.yml)时还要设置 `PW_DB_NETWORK`。
- **离线交付**。按[独立现场交付](#独立现场交付)使用 [JS 模板](../standalone/python-javascript/compose.yml)。

已有站点先核对原项目、挂载、网络和端口。相应 Windows 安装沿用[日常启停流程](../docs/windows.zh-CN.md)。不要重复初始化或覆盖原配置。

## 独立现场交付

[Python + TS 打包与离线启动](../standalone/python-typescript/README.zh-CN.md)使用 TS 专属文件。下方构建与组装示例使用 Python + JS。原生代理、清单、日志和恢复要求适用于两种组合。原生模板已静态检查，实际主机需单独验收。构建、载入镜像、启停、修改主机或数据库及流量切换须另批。

| 宿主机 | Web | Python FastAPI |
| --- | --- | --- |
| Linux 或运行 Linux 容器的 Windows Pro / Enterprise | 容器 Nginx | 同一 Compose 网络的 `backend:8000` |
| Linux | 原生 Nginx | 本机或远端 Linux 容器 |
| Windows Server | 原生 Nginx 或 IIS | 另一台获准的 Linux 容器宿主。排除 WSL2 和本机 Linux 容器栈 |

### 构建与复用

在构建机的 [frontend-javascript](../../frontend-javascript/README.zh-CN.md) 使用项目 pnpm 版本和锁文件，核对含 shell 覆盖的最终生产值。依次运行 `pnpm install --frozen-lockfile`、`pnpm check:access --mode production`、`pnpm build`。VITE 仅填写公开值。

- `VITE_API_BASE_URL=/api/v1` 走同源代理。改值后须重建并核查跨域、Cookie 和 HTTPS。
- `VITE_SUPERVISOR_PAGE_ACCESS_JSON` 和 `VITE_OPERATOR_PAGE_ACCESS_JSON` 填启用且非 admin 专属的叶子 pageId。operator 必须是 supervisor 子集，`[]` 不授权页面。先排除未知、禁用、格式错误、管理员专属及已退役输入。接口权限、动作和数据范围另验。
- 核对 manifest、结构、权限和网络隔离后才启用 `VITE_SCHEDULING_ADOPTED`，重建并逐角色验证。菜单开关不保护 API。
- 设置 `VITE_FRONTEND_MOCK_ENABLED=false` 和 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。Mock 会改变请求来源，生产构建剔除开发演示入口和预填数据。用隔离账号验证真实 API。

源码、依赖或构建输入变化须重建。跨客户仅当前端版本、公开输入、模块、页面范围一致且 API 合同匹配兼容时复用。代理目标、域名、证书、数据库连线和兼容的后端设置可独立变更。无需前端运行时配置加载器。

### 组装现场目录

1. 将 [compose.yml](../standalone/python-javascript/compose.yml)、[端口覆盖](../standalone/python-javascript/compose.backend-port.yml) 和 [.env.example](../standalone/python-javascript/.env.example) 放在同一目录。示例复制为 `site.env`，仅供 Compose 插值，镜像标签换为核实的本地标签。排除 shell 同名覆盖，每次命令使用本站专属项目名。
2. 按[生产示例](../python-typescript/app.env.example) 私下填写 `backend/.env`。设置 `BACKEND_HOST=0.0.0.0`、`BACKEND_PORT=8000`、可达的外置 MySQL 地址和端口、非 root 应用凭据、私有 JWT_SECRET_KEY，按启动策略明确 SUPERVISOR_API_PERMISSIONS_JSON 和 OPERATOR_API_PERMISSIONS_JSON。先落实[Python 换版检查](../docs/configuration.zh-CN.md#python-换版前检查)中的隔离清单。仅允许运维和服务身份读取，挂至只读 `/app/.env`。预建可写 `logs/backend/` 对应 `/app/logs`，保持 `LOG_DIR=logs`。[镜像](../../backend-python/Dockerfile) 自带 config 和迁移，保留内置配置，外置 MySQL 无需挂 data。初始化和迁移另批。
3. Web 主机把 `dist/` 内容复制至 `wwwroot/`，确认服务可读 `wwwroot/index.html` 及资源。容器模式将该目录挂至 `/usr/share/nginx/html/current`，复制 [nginx.conf](../../frontend-javascript/nginx.conf) 为 `nginx/nginx.conf` 挂至 `/etc/nginx/conf.d/default.conf`，两项均只读。纯后端宿主可省略这两项源文件。凭据、采用文件和备份置于 Web 根、源码、镜像及公开交付包以外。

通用实绩无需旧接入文件。下列私有路径仅按需添加。

**Python + TS 源码部署。** 按[只读 Linux 卷流程](../../docs/python-typescript-operations.zh-CN.md)配置。旧镜像须独立核验后才能启用以下加载器。

- [TASK_INTEGRATION_PROFILE_FILE](../../backend-python/app/task/eligibility.py)
- [OBSERVATION_PROFILE_FILE](../../backend-python/app/equipment_observation/profile.py)
- [ACQ_CONSUMPTION_CREDENTIALS_FILE](../../backend-python/app/plc_facts/consumption_config.py)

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

- [原生 Nginx](../frontend/nginx/nginx-native.conf) 在加载 mime.types 的 http 块内引入。替换 192.0.2.10:18000、监听、站点名和根目录。Linux 可用 /etc/nginx/conf.d/pw.conf，由 systemd 管理。[Windows](https://nginx.org/en/docs/windows.html) 从 nginx.conf 引入 conf/pw.conf，路径用 C:/pw/wwwroot 等正斜杠形式，在安装目录运行。该测试版控制台程序需获准的守护方案支持无人登录启动和崩溃恢复。先 `nginx -t` 再 `nginx -s reload`。
- IIS 安装静态内容、默认文档、[URL Rewrite 和 ARR](https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing)。评估其他站点影响后在服务器 ARR 设置启用代理。站点指向 wwwroot，应用池身份授予读权限，放入 [web.config](../frontend/iis/web.config)，替换两处上游。500.19 检查配置节委派。站点和池启用自动启动。核实[缓存策略](https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/clientcache)使首页重验证、哈希资产缓存一年。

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

[Python](../../backend-python/common/log.py) 生产 stdout 和文件均为 JSONL。LOG_MAX_BYTES=10485760、LOG_BACKUP_COUNT=5 含当前文件每个输出约 60 MiB。逐进程计算普通和错误文件，另计两个容器各自 json-file 流（各 10m × 5，含 Nginx）。核实服务写权限，限制运维读取范围。

原生 access/error 日志位于 /var/log/nginx 或 Windows 安装目录 logs，用 logrotate 或计划任务按日或大小轮转，再用 `nginx -s reopen` [重开](https://nginx.org/en/docs/control.html)。IIS 查看站点日志目录（通常为 %SystemDrive%\inetpub\logs\LogFiles\W3SVC{ID}），设置每日滚动和过期归档计划清理。按峰值日量乘保留天数并留轮转余量，剩余容量低于一天峰值之前告警。启用前审核请求日志，排除敏感查询、令牌及正文，证据脱敏。

按请求时间和站点关联 Web 状态与代理日志，检查首页缺失、宿主文件类型、守护进程所见路径和服务权限。502 查上游解析、监听、防火墙、容器健康、应用日志和应用身份到外库的连通性。缺日志查目录属主和磁盘空间。

各层记录版本、环境、时间、脱敏结果、失败项及待决条件。静态仅核对 Compose 解析、XML、路由、缓存、路径和链接。以下各层分别另批。共通检查含首页、SPA 刷新、登录、/assets/ 缺失文件 404、API 错误透传和 /api/v1/health 优先于通用 /api/v1/ 代理到 /health。

1. 专属 Docker 项目、网络、端口、测试库及账号。两模式离线免构建拉取，验平台、缺文件、来源限制、共通场景、静态免重启更新回退、轮转和含引擎启动的无人值守重启。
2. Linux 原生 Nginx 记录配置测试、身份、读取、上游、共通场景、日志及恢复。
3. Windows Server 实机分别验证 Nginx 与 IIS 的系统及组件版本、权限、证书、远程代理、共通场景和无人登录恢复。
4. 复核 [BE-015 r2](../../plans/ARCH-BE-015-pw-api-standardization/tasks.md) 正式整合、交接、QA 和 Owner 决定后锁定配套静态包、镜像、模板与 API，排除隔离候选。验 admin、supervisor、operator 页面及动作、/api/v1/auth/me 能力、直接请求拒绝、匿名及机器边界、支持的新旧路径与授权模式、维保 002 至 006 和 006 退役项。现场核实主机、TLS、数据库兼容、配置、镜像、回退及管理员复验后由 Owner 明确验收。

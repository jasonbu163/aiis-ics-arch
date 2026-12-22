# Python + TS 的 Docker 开发与生产部署

[English](README.md) · [部署总览](../README.zh-CN.md) · [宿主机开发](../../docs/python-typescript-development.zh-CN.md) · [运维排障](../../docs/python-typescript-operations.zh-CN.md)

所有命令从仓库的 `platform-world/deployment/` 执行。先确认 Docker context、项目名、端口、数据卷和获准操作的目标。示例使用 Bash，每步成功后再继续。只拿到交付包的主机请用[独立现场手册](../standalone/python-typescript/README.zh-CN.md)。

## Docker 开发

TS 开发组合只启动 Python 和 Vite，依赖已就绪的宿主机 MySQL。Python 通过只读挂载的 `../backend-python/.env` 取得开发库名和凭据，在容器内以 `host.docker.internal:${MYSQL_HOST_PORT:-3307}` 访问宿主机发布端口。用自定义端口时同时核对宿主机 `MYSQL_PORT` 和 Compose 插值变量 `MYSQL_HOST_PORT`。不使用旧 JS dev 的 `mysql:3306`、数据库卷或自动迁移。不要为这个组合启动另一套 MySQL。

```sh
test -f ../frontend-typescript/.env.docker.dev || cp ../frontend-typescript/.env.docker.dev.example ../frontend-typescript/.env.docker.dev
docker compose -f python-typescript/docker-compose.dev.yml config --quiet
```

Vite 读取独立的 Docker 开发配置并转发到 `http://backend:8000`。容器中默认关闭需要宿主机私有文件的任务、观测和 PLC 接入，不承诺这些页面的数据可用性。需要现有接入时使用宿主机 Python。与源码服务并行时给命令加 `DEV_FRONTEND_HOST_PORT=15191 DEV_BACKEND_HOST_PORT=18000`，在对应端口验证登录页和 `/health`。两套入口仍写同一开发库。

[开发模板](docker-compose.dev.yml)固定容器端口 5191 和 8000。先核对 `../backend-python/.env`、[Docker 前端示例](../../frontend-typescript/.env.docker.dev.example)及开发库健康状态。仅在获批环境启动。并行示例中的两个变量应在同一终端导出，后续命令沿用。

```sh
docker compose -f python-typescript/docker-compose.dev.yml up -d --build --wait
docker compose -f python-typescript/docker-compose.dev.yml ps
```

默认打开 `http://127.0.0.1:5191/login`，另查 `http://127.0.0.1:8000/health`。并行示例分别改为 15191 和 18000。登录后读取一条已授权的已知记录。日常暂停用 `docker compose -f python-typescript/docker-compose.dev.yml stop`，恢复用同一文件执行 `up -d --wait`。依赖或镜像定义变化时重新构建。不要为停止本组合而关闭共享库。

修改前端容器环境变量后须重建前端容器。Docker 开发文件中核对 `VITE_PROXY_TARGET=http://backend:8000`，宿主机 Vite 使用 `http://127.0.0.1:8000`。

## 生产部署

[生产模板](docker-compose.prod.yml)默认发布 Web 80 和后端 8000，未限定回环地址。按站点要求限制监听和防火墙。只发布 Web 可选[独立交付](../standalone/python-typescript/README.zh-CN.md)。

自管 MySQL 时，应用和数据库分属两个 Compose 项目。浏览器访问 Nginx（默认 80），Nginx 将 `/api/v1` 转到 `backend:8000`。Python 容器通过宿主机发布端口访问 MySQL。应用项目没有 `mysql` 服务，容器内的 `127.0.0.1` 也只指向自己。

| 场景 | Python 的 MySQL 地址 | 数据库项目与卷 |
| --- | --- | --- |
| 宿主机开发 / TS Docker 开发 | `127.0.0.1:3307` / `host.docker.internal:3307` | 原开发项目，卷 `aiis-ics-arch-database-only_mysql_data` |
| 独立生产主机 | `host.docker.internal:3307` | `aiis-ics-arch-database-only-prod`，卷 `aiis-ics-arch-database-only-prod_mysql_data` |
| 与开发同机并行 | `host.docker.internal:13307` | 同上，另给应用分配空闲端口 |
| 已有外部 MySQL | 实际 DNS/IP 和端口 | 由部署方提供库、账号和授权，跳过本地建库步骤 |

### 1. 准备生产文件

安装 Docker Engine 和支持 `!reset`、`!override` 的 Compose 插件（Docker Desktop 使用 Linux 容器），构建机准备项目指定的 Node 和 pnpm。以下命令在 `platform-world/deployment/` 执行。示例使用 Bash，PowerShell 可按相同路径准备文件，Compose 命令通用。先确认 Docker context、端口和目标库，任何一步失败都先停下来排查。

```sh
test -f ../backend-python/.env.docker.prod || cp ../backend-python/.env.docker.prod.example ../backend-python/.env.docker.prod
mkdir -p ../backend-python/logs/production
test -f ../frontend-typescript/.env || cp ../frontend-typescript/.env.example ../frontend-typescript/.env
test -f ../frontend-typescript/.env.production || cp ../frontend-typescript/.env.production.example ../frontend-typescript/.env.production
```

在 [生产示例](../../backend-python/.env.docker.prod.example)对应的私有 `.env.docker.prod` 中填写 `MYSQL_HOST` 和 `MYSQL_PORT`，设置独立的 `MYSQL_DATABASE`、非 root 的 `MYSQL_USER`、`MYSQL_PASSWORD`、`MYSQL_ROOT_PASSWORD` 和 `JWT_SECRET_KEY`。换掉所有适用的占位值，限制文件访问，保留 `BACKEND_HOST=0.0.0.0`、`BACKEND_PORT=8000` 和 `LOG_DIR=logs`，关闭调试、Mock 和账号初始化开关。两种 Python 生产组合共用这个文件，修改前确认使用方。凭据只在私有文件中维护，确认 shell 没有同名变量或 `COMPOSE_PROJECT_NAME` 覆盖配置，避免输出含密钥的完整 `config`。

**先选定数据库。** 若同机 3307 已用于开发，确认 13307 空闲后在 `../backend-python/.env.docker.prod` 设置 `MYSQL_HOST=host.docker.internal`、`MYSQL_PORT=13307`。保留开发文件原值。外部数据库跳过第 2 步。采用可选接入前先核对[私有文件限制](../README.zh-CN.md#组装现场目录)。

### 2. 启动独立生产库

必须同时指定基础文件和[生产覆盖文件](../docker-compose.database-only.prod.yml)。覆盖文件移除开发 `.env`，从 `--env-file` 仅选取库名、用户、两项密码和时区传给 MySQL。空卷首次启动时创建库和用户，已有卷修改 env 不会修改账号或密码。不要用开发项目名、开发卷或开发凭据启动生产库。

```sh
docker compose --env-file ../backend-python/.env.docker.prod -f docker-compose.database-only.yml -f docker-compose.database-only.prod.yml config --quiet
docker compose --env-file ../backend-python/.env.docker.prod -f docker-compose.database-only.yml -f docker-compose.database-only.prod.yml up -d --wait mysql
docker compose --env-file ../backend-python/.env.docker.prod -f docker-compose.database-only.yml -f docker-compose.database-only.prod.yml ps mysql
```

确认 `healthy` 和实际发布端口。生产覆盖使用同一 `MYSQL_PORT` 发布到容器的 3306，忽略开发用的 `MYSQL_HOST_PORT`。默认只绑定宿主机 `127.0.0.1`。Python + TS 已配置 `host.docker.internal:host-gateway`。原生 Linux 若网关无法访问宿主机回环地址，在执行数据库命令的 shell 设置 `MYSQL_BIND_IP` 为宿主机上对应网桥的可达地址，限制防火墙来源并复核连通性，不向公网开放 MySQL。

### 3. 构建并检查数据库连接

同机并行时，在执行应用命令的终端设置以下变量。独立主机沿用默认端口时跳过。

```sh
export FRONTEND_HOST_PORT=127.0.0.1:18081
export BACKEND_HOST_PORT=127.0.0.1:18001
```

复核 TS 的品牌、授权和排班。确保有效配置为 `VITE_API_BASE_URL=/api/v1`、`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。前端构建值公开可见，不能包含密钥。Nginx 只读挂载 `dist` 和 [Nginx 配置](../../frontend-typescript/nginx.conf)。

```sh
pnpm --dir ../frontend-typescript install --frozen-lockfile
pnpm --dir ../frontend-typescript check:access --mode production
pnpm --dir ../frontend-typescript build
test -f ../frontend-typescript/dist/index.html
docker compose -f python-typescript/docker-compose.prod.yml config --quiet
docker compose -f python-typescript/docker-compose.prod.yml build backend
docker compose -f python-typescript/docker-compose.prod.yml run --rm --no-deps backend python -c "from database import sync_engine; c=sync_engine.connect(); print(c.exec_driver_sql('SELECT DATABASE(), @@hostname, @@server_uuid').one()); c.close()"
```

核对返回的库名、主机名和实例 UUID。对外分享排障记录时隐藏这些标识。应用只读挂载生产文件到 `/app/.env`。同机并行时后续命令沿用上述端口变量。这两个变量控制 Compose 发布端口，不能只写入后端挂载文件。

### 4. 初始化、启动和验收

仅在目标已核对且获批后执行维护命令。首次空库执行下列 schema 命令。已就绪的库跳过，旧版库先备份并按获批的 Alembic 迁移方案处理。普通启动不自动建表。

```sh
docker compose -f python-typescript/docker-compose.prod.yml run --rm --no-deps backend python main.py --maintenance schema
```

首次创建网页登录账号时，在生产文件临时设置 `ADMIN_BOOTSTRAP_ENABLED=True`、`ADMIN_BOOTSTRAP_USERNAME` 和强密码 `ADMIN_BOOTSTRAP_PASSWORD`，保持 `ADMIN_BOOTSTRAP_RESET_PASSWORD=False`。执行下列命令，确认 `created` 或预期的 `exists` 后关闭开关并清空初始化密码。已有账号无需重复初始化。

```sh
docker compose -f python-typescript/docker-compose.prod.yml run --rm --no-deps backend python main.py --maintenance bootstrap-users
```

```sh
docker compose -f python-typescript/docker-compose.prod.yml up -d --wait backend frontend
docker compose -f python-typescript/docker-compose.prod.yml ps
```

两个服务都应为 `healthy`。检查 `http://127.0.0.1:8000/health` 和 `http://127.0.0.1/api/v1/health`，再打开 `http://127.0.0.1/login`，用应用账号登录并读取一条已知记录。并行时 API 换为 18001，Web 换为 18081。健康接口不查询数据库，不能代替连接检查。静态文件缺失应返回 404 和 `Cache-Control: no-store`。

### 5. 运维与恢复

- 日常停启用 `docker compose -f python-typescript/docker-compose.prod.yml stop` 和上面的应用启动命令。应用项目单独 `down` 会保留数据库。主机重启后先按第 2 步恢复 MySQL 并等待健康。维护数据库时也要指定原来的两份文件和项目名，保留卷，禁止对持久库使用 `down -v`。
- 升级前保存已验证的镜像、TS dist、Nginx 配置和私有配置。重新构建变更部分，执行 `docker compose -f python-typescript/docker-compose.prod.yml up -d --force-recreate --wait backend frontend` 重新挂载，再复查登录。回退时恢复上一版匹配的文件与镜像，先确认数据库兼容。
- 迁移前按站点策略用 MySQL 备份工具导出一致性备份，记录库名和版本，备份加密保存在仓库和数据卷之外。恢复时先在独立项目、空卷、不同端口演练，核对表、账号、记录和应用读写，获批后再切换。切勿用空卷替换原卷。
- 连接失败先核对第 2 步的项目、端口、绑定地址、账号和第 3 步的查询。502 或页面异常时执行 `docker compose -f python-typescript/docker-compose.prod.yml logs --tail 50 backend frontend`，检查挂载、`dist/index.html` 和 `backend:8000`。

升级、回退及采集模块检查见[运维与故障排查](../../docs/python-typescript-operations.zh-CN.md)。

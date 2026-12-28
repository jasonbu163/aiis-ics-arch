# Python + TS 独立打包与现场交付

[English](README.md) · [源码部署](../../python-typescript/README.zh-CN.md) · [现场通用要求](../../python-javascript/README.zh-CN.md#独立现场交付) · [运维排障](../../../docs/python-typescript-operations.zh-CN.md)

在构建机准备镜像、TS 静态文件和模板。现场用 Docker Compose 在独立目录中运行已导入的镜像，无需仓库源码、Node 或 uv。MySQL 独立提供。默认只发布 Web 到 `127.0.0.1:18080`。

## 构建交付包

在 `platform-world/deployment/` 新开 Bash 终端。确认授权、目标系统与 CPU 架构、Docker context 和源码版本。在仓库外选择全新目录，替换示例路径和唯一版本标签。先按[生产前端设置](../../python-typescript/README.zh-CN.md#生产部署)核对公开变量和终端覆盖值，按目标平台构建。

```sh
set -eu
SITE="$HOME/pw-ts-site-a"
VERSION=site-a-001
mkdir "$SITE"
mkdir -p "$SITE/wwwroot" "$SITE/nginx" "$SITE/backend" "$SITE/logs/backend"
pnpm --dir ../frontend-typescript install --frozen-lockfile
pnpm --dir ../frontend-typescript check:access --mode production
pnpm --dir ../frontend-typescript build
test -s ../frontend-typescript/dist/index.html
cp -R ../frontend-typescript/dist/. "$SITE/wwwroot/"
cp ../frontend-typescript/nginx.conf "$SITE/nginx/nginx.conf"
cp standalone/python-typescript/compose.yml standalone/python-typescript/compose.backend-port.yml "$SITE/"
cp standalone/python-typescript/.env.example "$SITE/site.env"
cp python-typescript/app.env.example "$SITE/backend/.env.example"
```

在获准的构建机沿用同一终端。下方 Web 镜像引用与[生产 Compose](../../python-typescript/docker-compose.prod.yml)一致，换版时重新核对。在交付清单中记录源码版本、前端构建参数、镜像 ID、标签及平台。

```sh
WEB=nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10
docker build -t "pw-backend:$VERSION" ../backend-python
docker pull "$WEB"
docker image tag "$(docker image inspect --format '{{.Id}}' "$WEB")" "pw-nginx:$VERSION"
docker image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' "pw-backend:$VERSION" "pw-nginx:$VERSION"
docker image save -o "$SITE/images.tar" "pw-backend:$VERSION" "pw-nginx:$VERSION"
cd "$SITE"
shasum -a 256 images.tar compose.yml compose.backend-port.yml site.env nginx/nginx.conf backend/.env.example > SHA256SUMS
find wwwroot -type f -exec shasum -a 256 {} + >> SHA256SUMS
```

交付整个目录，包括隐藏的示例文件。通过可信渠道提供校验清单。只随包提供私有配置模板，真实凭据、日志、备份和数据库卷不得打包。系统仅提供 `sha256sum` 时，可用它替代 `shasum -a 256`。

交付前核对目录。`site.env` 只存放镜像标签和监听参数，现场验包后填写。私有 `backend/.env` 只在目标主机生成。

```text
pw-ts-site-a/
├── compose.yml
├── compose.backend-port.yml
├── site.env
├── images.tar
├── SHA256SUMS
├── backend/.env.example
├── logs/backend/
├── nginx/nginx.conf
└── wwwroot/
    ├── index.html
    └── assets/
```

## 准备现场

另开终端进入交付目录。升级时先在全新暂存目录验包，保护在用站点的原配置。按批准的清单核对校验值后导入。对照镜像 ID 和平台，任一不符即停止。

```sh
shasum -a 256 -c SHA256SUMS
docker image load -i images.tar
docker image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' pw-backend:site-a-001 pw-nginx:site-a-001
mkdir -p logs/backend
test -s wwwroot/index.html
test -f backend/.env || (umask 077 && cp backend/.env.example backend/.env)
```

1. 在 `site.env` 中按实际导入标签设置 `PW_BACKEND_IMAGE=pw-backend:site-a-001` 和 `PW_WEB_IMAGE=pw-nginx:site-a-001`。同机入口代理可保留 `PW_WEB_IP=127.0.0.1`、`PW_WEB_PORT=18080`。这些变量供 Compose 插值，检查终端是否覆盖。
2. 在 `backend/.env` 设置 `BACKEND_HOST=0.0.0.0`、`BACKEND_PORT=8000`、`LOG_DIR=logs`、获准的 MySQL 主机、端口、库名、应用凭据、私有 JWT 密钥及权限。替换占位值，关闭调试、Mock 和账号初始化。启动前落实 [Python 隔离与换版要求](../../docs/configuration.zh-CN.md#python-换版前检查)。确保服务能读取私有文件并写入 `logs/backend/`。参见[私有配置挂载限制](../../python-javascript/README.zh-CN.md#组装现场目录)。
3. MySQL 地址须从**容器内部**可达。若已单独准备 [database-only 生产库](../../python-typescript/README.zh-CN.md#生产部署)，使用实际发布端口。Docker Desktop 下核验 `host.docker.internal`。独立模板未添加 Linux 宿主机网关别名，Linux 应提供受限且可达的地址或 DNS，并复核 MySQL 绑定及防火墙。容器回环地址只指向自身，不能假定存在 `mysql:3306`。
4. 初始化前先核对目标。以下查询在本地终端显示库名、服务器名和实例 UUID，须与批准的实例核对，留档时脱敏。已有库按对应迁移方案处理。

```sh
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml config --quiet
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml run --rm --no-deps --pull never backend python -c "from database import sync_engine; c=sync_engine.connect(); print(c.exec_driver_sql('SELECT DATABASE(), @@hostname, @@server_uuid').one()); c.close()"
```

仅对获准的**全新空库**，沿用上条命令到 `run --rm --no-deps --pull never backend` 为止的前缀，后接 `python main.py --maintenance schema`。首次建应用账号时，按[初始化设置](../../python-typescript/README.zh-CN.md#4-初始化启动和验收)修改现场 `backend/.env`，同一前缀后接 `python main.py --maintenance bootstrap-users`。随后立即关闭开关并清空初始化密码。

## 离线启动

容器 Web 方式从交付目录执行，后续沿用同一项目名和文件。

```sh
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml up -d --no-build --pull never --wait
docker compose --env-file site.env -p pw-ts-site-a -f compose.yml ps
curl -fsS http://127.0.0.1:18080/api/v1/health
curl -sSI http://127.0.0.1:18080/assets/missing-check.js
```

等待 backend 健康、frontend 运行后复查。健康应返回 HTTP 200，缺失资源应返回 HTTP 404 和 `Cache-Control: no-store`。打开 `http://127.0.0.1:18080/login`，登录、刷新深层路由、读取一条已知记录。需要时查看 `docker compose --env-file site.env -p pw-ts-site-a -f compose.yml logs --tail 50 backend frontend`。暂停用同一项目的 `stop`，恢复用上面的离线启动命令。

采用**原生 Web** 时，保留 TS 的 `wwwroot/`，按[后端端口覆盖](compose.backend-port.yml)和[原生代理步骤](../../python-javascript/README.zh-CN.md#获批后的离线操作)仅启动后端。替换运行版本时按[更新与回退流程](../../../docs/python-typescript-operations.zh-CN.md)操作。

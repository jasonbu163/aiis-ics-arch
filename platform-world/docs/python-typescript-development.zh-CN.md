# Python + TS 本地开发与日常操作

[English](python-typescript-development.md) · [Docker 开发](../deployment/python-typescript/README.zh-CN.md#docker-开发) · [运维排障](python-typescript-operations.zh-CN.md)

每个命令块均从仓库根目录开始。使用 uv 和后端锁文件、Node 22.19.0、pnpm 11.11.0。TS 通过 Python 访问数据，只有后端需要数据库凭据。

## 已有开发库的日常启动

1. 确认 3307 对应的实例。使用仓库自带的 MySQL 服务时，先看下方状态。已健康就直接复用。预期容器已停止时，获准后可用 `docker compose -f platform-world/deployment/docker-compose.database-only.yml start mysql` 启动并复查。找不到容器时先核对项目名和卷。

```sh
docker compose -f platform-world/deployment/docker-compose.database-only.yml ps -a mysql
```

2. 终端 A 启动后端。已有目标服务监听 8000 时跳过。访问 `http://127.0.0.1:8000/health`，预期 HTTP 200。

```sh
cd platform-world/backend-python
uv run run.py
```

3. 终端 B 启动 Vite。端口冲突时命令直接报错，避免自动换端口后登录状态变化。

```sh
cd platform-world/frontend-typescript
pnpm dev --host 127.0.0.1 --strictPort
```

4. 打开[登录页](http://127.0.0.1:5191/login)，用应用账号登录，在有权限的列表中核对一条已知记录。浏览器网络面板应显示 `/api/v1` 请求经过 5191 并返回预期业务结果。健康接口只检查进程。页面上的保存操作会写入共享开发库。

仅停止自己启动的进程，在 B、A 终端依次按 Ctrl+C。保留共享 MySQL。与 [Docker 开发](../deployment/python-typescript/README.zh-CN.md#docker-开发)并行时分配不同的前后端端口。

## 首次准备源码

保留已有文件。复用已有库时向管理员取得匹配的私有配置，已就绪的库跳过建库和迁移。

```sh
test -f platform-world/backend-python/.env || cp platform-world/backend-python/.env.example platform-world/backend-python/.env
test -f platform-world/frontend-typescript/.env || cp platform-world/frontend-typescript/.env.example platform-world/frontend-typescript/.env
(cd platform-world/backend-python && uv sync --frozen)
pnpm --dir platform-world/frontend-typescript install --frozen-lockfile
```

- [Python 示例](../backend-python/.env.example)对应 `backend-python/.env`。设置 `MYSQL_HOST=127.0.0.1`、`MYSQL_PORT=3307`、库名、非 root 账号、密码和私有 `JWT_SECRET_KEY`。替换占位值，初始化开关保持关闭。
- [TS 示例](../frontend-typescript/.env.example)对应 `frontend-typescript/.env`。确认 `VITE_APP_PORT=5191`、`VITE_API_BASE_URL=/api/v1`、`VITE_PROXY_TARGET=http://127.0.0.1:8000`。设置 `VITE_FRONTEND_MOCK_ENABLED=false` 和 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。按角色配置[页面权限](../frontend-typescript/README.zh-CN.md)。Vite 中不要放密钥。
- 进程环境变量可以覆盖文件。改动后重启对应开发进程。已有环境回到日常启动步骤。

## 仅首次创建空库

确认授权、可用端口、项目 `aiis-ics-arch-database-only` 及专属卷。[开发模板](../deployment/docker-compose.database-only.yml)默认发布 3307，未限制绑定地址，请限制到开发客户端。自定义端口时，在 Compose 终端设置 `MYSQL_HOST_PORT`，后端文件的 `MYSQL_PORT` 填相同值。数据库健康后再执行结构初始化。

```sh
cd platform-world/deployment
docker compose -f docker-compose.database-only.yml config --quiet
docker compose -f docker-compose.database-only.yml up -d --wait mysql
docker compose -f docker-compose.database-only.yml ps mysql
```

核实目标为空库后，执行获准的结构初始化。遇错停止，保留卷排查。

```sh
cd platform-world/backend-python
uv run python main.py --maintenance schema
```

### 首个网页登录账号

仅在需要创建时，在后端文件中临时设置 `ADMIN_BOOTSTRAP_ENABLED=True`、`ADMIN_BOOTSTRAP_USERNAME` 和强密码 `ADMIN_BOOTSTRAP_PASSWORD`，保持 `ADMIN_BOOTSTRAP_RESET_PASSWORD=False`。

```sh
cd platform-world/backend-python
uv run python main.py --maintenance bootstrap-users
```

确认 `created` 或预期的 `exists`。无论成功与否，完成后立即关闭初始化并清空初始化密码。MySQL 账号与 Web 登录账号分开管理。回到日常启动步骤。

## 已有库升级

核对版本及必要变更，确认实例与库名，准备可恢复备份。按获批迁移方案及模块维护窗口执行。不要为了消除 503 新建替代卷或修改 `alembic_version`。参见[升级与恢复](python-typescript-operations.zh-CN.md)。

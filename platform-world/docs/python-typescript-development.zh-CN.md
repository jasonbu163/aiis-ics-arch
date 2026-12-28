# Python + TS 本地开发与日常操作

源码只配 18 项，使用一个应用连接，无需 root。启动前核对[免凭据路径隔离](../deployment/README.zh-CN.md)。已有已迁移的 bind 无需初始化。

[新机器无代理安装指南 · Mac、Win11、Linux](../deployment/docs/install.zh-CN.md)

[English](python-typescript-development.md) · [Docker 开发](../deployment/python-typescript/README.zh-CN.md#docker-开发) · [运维排障](python-typescript-operations.zh-CN.md)

每个命令块均从仓库根目录开始。使用 uv 和后端锁文件、Node 22.19.0、pnpm 11.11.0。TS 通过 Python 访问数据，只有后端需要数据库凭据。

## 已有开发库的日常启动

1. 新绑定目录用 `node platform-world/deployment/database-only.mjs status` 核对，获准后用 up。旧命名卷按[原项目重启步骤](../deployment/README.zh-CN.md)核对。已有健康库直接复用。

2. 终端 A 启动后端。已有目标服务监听 8000 时跳过。访问 `http://127.0.0.1:8000/health`，预期 HTTP 200。

```sh
cd platform-world/backend-python
uv run --no-sync run.py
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
node platform-world/deployment/sources.mjs install python-ts
```

- [Python 示例](../backend-python/.env.example)对应 `backend-python/.env`。设置 `MYSQL_HOST=127.0.0.1`、`MYSQL_PORT=3307`、库名、非 root 账号、密码和私有 `JWT_SECRET_KEY`。替换占位值，初始化开关保持关闭。
- [TS 示例](../frontend-typescript/.env.example)对应 `frontend-typescript/.env`。确认 `VITE_APP_PORT=5191`、`VITE_API_BASE_URL=/api/v1`、`VITE_PROXY_TARGET=http://127.0.0.1:8000`。设置 `VITE_FRONTEND_MOCK_ENABLED=false` 和 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。按角色配置[页面权限](../frontend-typescript/README.zh-CN.md)。Vite 中不要放密钥。
- 进程环境变量可以覆盖文件。改动后重启对应开发进程。已有环境回到日常启动步骤。

## 仅首次创建空库

按[存储与恢复](../deployment/docs/storage.zh-CN.md)核对授权、路径及端口。从部署目录执行 `node database-only.mjs create 3307`。该命令不建业务表。由 DBA 另行批准和配置应用及迁移账号，核对 UUID、schema、来源、停写窗口和触发器权限后执行获批的 Python 完整链。

### 首个网页登录账号

仅在需要创建时，在后端文件中临时设置 `ADMIN_BOOTSTRAP_ENABLED=True`、`ADMIN_BOOTSTRAP_USERNAME` 和强密码 `ADMIN_BOOTSTRAP_PASSWORD`，保持 `ADMIN_BOOTSTRAP_RESET_PASSWORD=False`。

```sh
cd platform-world/backend-python
uv run --no-sync python main.py --maintenance bootstrap-users
```

确认 `created` 或预期的 `exists`。无论成功与否，完成后立即关闭初始化并清空初始化密码。MySQL 账号与 Web 登录账号分开管理。回到日常启动步骤。

## 已有库升级

核对版本及必要变更，确认实例与库名，准备可恢复备份。按获批迁移方案及模块维护窗口执行。不要为了消除 503 新建替代卷或修改 `alembic_version`。参见[升级与恢复](python-typescript-operations.zh-CN.md)。

# Windows 用 Docker 部署 Python + TS 或 JS

单站新建仅 prepare 可追加 `--task ARCH-PW-026 --round 01`（[任务号和可选轮次](configuration.zh-CN.md#compose-项目名)）。默认 compose.env 的 COMPOSE_PROJECT_NAME 为 `aiis-ics-arch-prod`，示例为 `aiis-ics-arch-prod-pw026-01`。db.env 的项目名在应用名后加 `-db`，PW_DB_NETWORK 为数据库项目名加 `_default`。先完成[手工冲突检查](storage.zh-CN.md#手工-compose-首次构建与启动)，再按下文构建和启动。后续只用原文件。

[新机器无代理安装指南 · Mac、Win11、Linux](install.zh-CN.md)

[Mac、Win11、Linux 两套 Docker Dev 共用内置 MySQL](dev.zh-CN.md)

[Mac、Win11、Linux 国内源与官方源切换](sources.zh-CN.md)

[English](windows.md) · [部署总览](../README.zh-CN.md) · [可选模块与权限](../../docs/python-typescript-operations.zh-CN.md#私有配置与准入)

新项目选 **TS**。要沿用 JS，第一步只把 `$variant = 'ts'` 改成 `$variant = 'js'`。两者复用 Python 生产镜像、数据库初始化和运维命令。每个环境只选一次，切换前端不再建库。

浏览器 → `127.0.0.1:18081` → Nginx → `backend:8000` → `mysql:3306`。只有 Web 发布本机端口。此流程从 GitHub 源码部署，新建独占的 MySQL 8.4.6 容器和空卷。**无需停用或改动 Windows 已安装的 MySQL**，不要填旧 IP、旧库或开发端口。共享实例上新建 schema 也不满足本次迁移要求。

## 1. 准备一次

使用已审核提交的全新工作目录，核对 `git rev-parse HEAD` 和 `git status --short`。准备本机 Docker Desktop（Linux 容器，Compose 支持 `!reset`、`--wait`）、Node 22.19、pnpm 11.11.0 和 PowerShell 7.4+。无需在宿主机安装 Python。确认允许创建新实例、迁移、临时授权和写入管理员后再操作。

在新 PowerShell 中进入仓库的 **`platform-world/deployment`**。清除同名 Compose、PW、MYSQL、FRONTEND、VITE 环境覆盖。以下分段执行，有错误立即停止。私有目录必须是仓库外的新路径，确认 18081 空闲。不要在已有配置上重复执行。

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$variant = 'ts'
$ui = @{ts='../frontend-typescript'; js='../frontend-javascript'}[$variant]
$root = Join-Path $HOME 'PW-Production'
$site = Join-Path $root 'site'
New-Item -ItemType Directory $root | Out-Null
icacls $root /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(OI)(CI)F"
docker context show
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
node init-db.mjs prepare $variant $site
Copy-Item "$ui/.env.example" "$ui/.env"
Copy-Item "$ui/.env.production.example" "$ui/.env.production"
```

[准备命令](../init-db.mjs)只生成本机文件。妥善保管 `$site`，不提交、不分享配置输出。

| 文件 | 首次检查 |
| --- | --- |
| `db.env` | 随机库名和 root 口令，数据库项目名由应用项目名派生。默认 `PW_TRUST_CREATORS=OFF`。MySQL 默认启用 binlog，**须 DBA 单独批准后，在首次启动前将这一行改成 `PW_TRUST_CREATORS=ON`**，否则停在这里。该选项放宽触发器创建限制，重启后仍生效。不得对已有实例设置。 |
| `compose.env` | 应用项目、镜像、日志、私有卷和 Web 端口。端口冲突只改 `FRONTEND_HOST_PORT`，下文地址同步替换。保留回环绑定。 |
| `app.env` | 按[容器模板](../python-typescript/app.env.example)自动生成并只读挂载给 Python，含随机 JWT 密钥及应用口令。此流程在此文件配置 API 授权。保留生成的数据库设置和关闭的 bootstrap。 |
| 前端 `.env` 与 `.env.production` | 仅公开值，生产 API 为 `/api/v1`，模拟与演示账号关闭。主管、操作员默认无页面授权。排班菜单由 `VITE_SCHEDULING_ADOPTED` 控制，单独核对 [Python 开放范围](configuration.zh-CN.md#python-换版前检查)。 |

## 2. 构建并核对空库

```powershell
pnpm --dir $ui install --frozen-lockfile
pnpm --dir $ui check:access --mode production
pnpm --dir $ui build
docker compose --env-file "$site/compose.env" config --quiet
docker compose --env-file "$site/db.env" config --quiet
docker compose --env-file "$site/compose.env" build backend
docker compose --env-file "$site/db.env" up -d --wait mysql
docker compose --env-file "$site/db.env" exec mysql mysql -uroot -p
```

在密码提示处输入 `db.env` 的 `MYSQL_ROOT_PASSWORD`。在 MySQL 提示符执行下列查询，记下第一列 UUID。

```sql
SELECT @@server_uuid, @@version, TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW()),
       @@log_bin, @@log_bin_trust_function_creators;
SHOW DATABASES;
exit
```

核对版本 8.4.6、偏移 28800、binlog 关闭或信任值为 1。只应有四个系统库及 `db.env` 中的新库。检查该项目网络仅 MySQL 一个成员，迁移期间不得有其他客户端或写入。

## 3. 初始化一次

现在按[首装规则](configuration.zh-CN.md#首装管理员)在本站 `$site/compose.env` 填写 `ADMIN_BOOTSTRAP_USERNAME`（留空默认 `admin`）和 `ADMIN_BOOTSTRAP_PASSWORD`（必填）。旧版已 prepare 的未初始化空站可手动补两项，禁止重复 prepare。已初始化站点保持原状。成功后启动应用前清空密码，保留其他配置。不会生成密码文件。

```powershell
$uuid = Read-Host 'Verified MySQL server UUID'
node init-db.mjs init $variant $site $uuid
```

输入刚核实的 UUID。助手通过私有网络运行镜像内的 `--maintenance schema`，核对 40 条 Alembic 迁移至 `e4122104c101`。历史迁移临时需要目标库 SELECT、SHOW VIEW、TRIGGER、EVENT 和目标库 DDL/DML。完成后锁定 migrator、收回临时权限，只给锁定的触发器定义者保留四张表的必要权限。pwapp 只获目标库增删改查。`--maintenance bootstrap-users` 只创建指定的管理员。

必须看到 `Temporary grants revoked` 和 `Admin created`。保存 `identity.txt`、`migration.jsonl` 和 `<库名>-evidence` 卷。若失败或断电，保持隔离，禁止直接重跑、stamp 或启动应用。DBA 用第二步的本地连接，按 `identity.txt` 核对 UUID 和来源网段，停止残留迁移进程，锁定 `'migrator'@'<网段/掩码>'`，断开其连接，执行 `REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'migrator'@'<网段/掩码>'`，复核锁、授权和会话。勿删除触发器定义者。部分 DDL 可能已提交，保留证据，另用新项目和空卷恢复。

## 4. 启动并登录

```powershell
docker compose --env-file "$site/compose.env" up -d --no-build --wait
docker compose --env-file "$site/compose.env" ps
Invoke-RestMethod http://127.0.0.1:18081/api/v1/health
```

确认两项服务 healthy。打开[登录页](http://127.0.0.1:18081/login)，使用首装账号和密码登录，立即改密。在用户管理中查到该账号才算读库通过。健康接口本身不查库。

默认没有现场数据。采集、观测、任务集成等需要另行准备[私有配置、来源和权限](../../docs/python-typescript-operations.zh-CN.md#私有配置与准入)，空卷不会自动接入设备。对外开放前配置可信反向代理、TLS 和接口来源限制，禁止直接暴露后端或数据库。

## 日常启停

每次新开 PowerShell 均回到 `platform-world/deployment`。先设置下列变量，可用最后一行查看日志。

```powershell
$site = Join-Path $HOME 'PW-Production/site'
$db = @('--env-file', "$site/db.env")
$c = @('--env-file', "$site/compose.env")
docker compose @c logs --tail 50 backend frontend
```

停机前暂停业务写入。先停应用，再停专属库。

```powershell
docker compose @c stop frontend backend
docker compose @db stop mysql
```

开机先启动 Docker Desktop，再按下面顺序恢复。保持原项目名、目录、卷和网络。数据库授权绑定原子网，勿用 `down` 重建网络或删除卷。

```powershell
docker compose @db up -d --wait
docker compose @c up -d --no-build --wait
```

升级前备份新库、私有配置、镜像和 dist，验证可恢复。更换前端时在新目录构建对应 dist，用同一 `compose.env` 的副本调整 `COMPOSE_FILE` 中的前端目录，保留后端、库、项目名和网络。停写后重建应用并重新登录。涉及表结构变化时另行审核迁移。[更新和回退](../../docs/python-typescript-operations.zh-CN.md#应用换版与恢复)中的手工部署参数与这里不同，简版候选参数用 `$next = @('--env-file', "$site/candidate.env")`，不要混用两套初始化流程。

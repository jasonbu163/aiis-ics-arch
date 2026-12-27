# Mac、Win11、Linux 的 Docker Dev

[存储、兼容性与恢复](storage.zh-CN.md)。仅全新环境使用 create。旧 .local/pw-dev 与命名卷保留，继续用 up。新站点默认独占 bind，固定 lower_case_table_names=1。首次创建可追加 `--storage volume` 选用命名卷。两套组合均先准备镜像，再建库。

[新机器无代理安装指南 · Mac、Win11、Linux](install.zh-CN.md)

[English](linux-dev.md) · [部署总览](README.zh-CN.md) · [国内源和官方源](sources.zh-CN.md) · [权限键](permissions.zh-CN.md)

Python-TS 与 C#-JS 分时使用同一套 Compose 内置 MySQL 8.4.6。每份工作目录拥有独立的项目名、网络、凭据和数据目录。首次任选一套，均自动使用 Python Alembic 建表并创建 admin。MySQL 只在内部网络提供服务，不占宿主机 3306 或 3307。

## 首次启动

准备 Git、Node.js 22.19 和支持 `up --wait` 的 Docker Compose v2.24.4+ 或 v5。无需在宿主机安装 MySQL、Python、.NET 或 pnpm。无代理时先按[下载源说明](sources.zh-CN.md)配置 Docker Hub 镜像。命令从仓库根目录开始，端口有冲突时先按下节修改。

| 系统 | 准备 | 启动 Python-TS |
| --- | --- | --- |
| Mac | Docker Desktop，desktop-linux，终端进入 `platform-world/deployment` | `./dev.sh create python-ts` |
| Win11 | Docker Desktop 切至 Linux 容器，PowerShell 7 进入 `platform-world/deployment` | `.\dev.ps1 create python-ts` |
| Linux | 本机 Docker Engine，default，当前用户可运行 docker，进入 `platform-world/deployment` | `./dev.sh create python-ts` |

三个系统均可直接执行下面的 Node 命令。首次想用 C#-JS 就将第一条里的 python-ts 换成 csharp-js。

```sh
node dev.mjs create python-ts
node dev.mjs status
```

等 mysql、backend、frontend 都显示 healthy。使用 admin 和仓库根目录 `runtime/platform-world/dev/initial-admin.txt` 中的初始密码登录，首次登录后改密。该文件不会跟随改密更新。切换版本后重新登录。

| 组合 | 登录页 | 独立 API 检查 |
| --- | --- | --- |
| Python-TS | http://127.0.0.1:5191/login | http://127.0.0.1:8000/health |
| C#-JS | http://127.0.0.1:5190/login | http://127.0.0.1:18108/ready |

## 配置与更新

- 端口和地址可选。将部署目录的 [.env.dev.example](.env.dev.example) 复制为 `.env.dev`，只修改需要的项。默认仅回环。可信内网可将 DEV_BIND_IP 设为本机网卡 IPv4，并用防火墙限制 Web 和 API 端口。Vite 会提供源码，禁止公网访问。
- 前端使用 `frontend-typescript` 或 `frontend-javascript` 下的 `.env.docker.dev`，缺少时从示例复制。配置品牌和页面权限。代理统一走 /api/v1，Compose 为当前后端指定内部地址。
- 后端读取 `backend-python/.env.docker.dev` 或 `backend-csharp/.env.docker.dev`，缺少时使用示例。读取 SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON 和 SCHEDULING_ADOPTED，C# 另读 ACQUISITION_ADOPTED。使用 actions 权限。Dev 自动生成连接、账号和密钥，忽略这些文件中的数据库设置。只有 admin 自动创建。
- 配置变化后重新执行 up。两个前端和 Python 支持源码热更新。改了 C#、依赖或 Dockerfile 后执行 rebuild。构建默认使用国内源，切换官方源时在当前终端设置 PW_SOURCE=official 后重建，见[分系统命令](sources.zh-CN.md)。

## 日常操作

以下命令按需执行。switch 和 up 都能切换，先构建缺少的镜像，再替换前后端。stop 停止本项目三项服务并保留数据。rebuild 只重建所选应用，不重置 MySQL。

```sh
node dev.mjs switch csharp-js
node dev.mjs switch python-ts
node dev.mjs rebuild csharp-js
node dev.mjs logs
node dev.mjs stop
node dev.mjs up csharp-js
```

不要单独运行组合目录的 Dev YAML。保留 `runtime/platform-world/dev/` 和 Docker 卷，勿提交、分享、跨机器复制或执行 down -v。构建下载失败可修正源后重试。若初始化中断并提示不完整，保留现场，检查迁移输出及该目录下的 migration.jsonl（如有），不要重复初始化。已初始化的库不自动升级，遇到结构变化先备份并单独安排迁移。

## 已有环境

保留 identity.txt 所列的 Python 维护镜像。启动器在无网络、只读容器中用真实 Settings 检查 app.env 和 Python 组合的生效覆盖项，API_V1_PREFIX 固定为 /api/v1。缺失容器、镜像或私有状态时 up、switch 和 rebuild 都会停止。先按[存储与恢复](storage.zh-CN.md)核对原登记和备份，禁止用 create、直接 Compose up 或重生成密钥补救。

旧版使用宿主机 MySQL、外部网络或独立 Linux 站点的 Dev，请先用原入口停止占用相同端口的应用，或修改新端口。新 Dev 建立空库，不导入或删除旧数据。旧 Python-JS 是单独的兼容入口。

[源码开发](../docs/python-typescript-development.zh-CN.md)与生产部署（[Win11](windows/external.zh-CN.md)、[Linux](linux-prod.zh-CN.md)）继续使用独立的 database-only 或外部 MySQL，分别管理初始化、升级和备份。不要将生产凭据或数据放入 Dev。

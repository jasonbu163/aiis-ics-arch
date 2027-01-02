# 初始化与本地验证

**Platform World 部署手册**

English version: [English](README.md)

| 要做什么 | 第一次 | 已有环境 |
| --- | --- | --- |
| 准备机器 | [安装工具](docs/install.zh-CN.md) | [检查下载源和代理](docs/sources.zh-CN.md) |
| Mac、Win11 或 Linux 的 Docker Dev | [新建隔离站点](docs/dev.zh-CN.md#首次启动) | [启动、切换或停止](docs/dev.zh-CN.md#日常操作) · [Linux Desktop 登录恢复](linux-dev.zh-CN.md#linux-desktop-登录恢复) |
| 宿主机源码 | [选择外置或本地 MySQL](docs/database-only.zh-CN.md) | [核对存储](docs/storage.zh-CN.md)，复用配置指定的库 |
| 源码维护 MySQL | [环境准备与 Mac 空库实测](../docs/python-typescript-operations.zh-CN.md#源码维护-mysql) | [查询状态与维护命令](#mysql-maintenance) |
| 生产部署 | [选择平台、数据库和交付包](docs/prod.zh-CN.md) | [回到原安装入口](docs/prod.zh-CN.md) |
| Win11 + 外置 MySQL | [首装或接入已有库](windows/external.zh-CN.md) | [日常命令](windows/external.zh-CN.md#win11-ops) · [两台 Win11 的排障记录](docs/troubleshooting.zh-CN.md#win11-external) |
| 核对变更 | [新旧配置对照](docs/configuration.zh-CN.md#env-paths) · [权限](docs/permissions.zh-CN.md) | [排障](docs/troubleshooting.zh-CN.md) |

归属、挂载、UUID、版本或端口不符即停。保留原站，禁止重新初始化修复。Dev 两组合分时共用未发布端口的内置 MySQL。源码和生产各按配置选库，切换后重新登录。实际项目名、发布范围和就绪状态须按主机核实。

> **Docker Dev 仅限可信内网。** 默认向全部 IPv4 网卡（`0.0.0.0`）发布 Vite 源码和 API。请限制防火墙来源，禁止公网访问。仅本机使用时，启动或升级前在当前组合的 `platform-world/backend-python/.env.dev` 或 `platform-world/backend-csharp/.env.dev` 设置 `DEV_BIND_IP=127.0.0.1`。

Docker Dev 可使用 Mac、Windows 11 和 Linux 的 Docker Desktop 或 Linux 原生引擎。可以先[单独准备镜像](docs/sources.zh-CN.md)。Linux Desktop 仅扩展 Dev。

<a id="mysql-maintenance"></a>
## 源码维护 MySQL

先按[运维手册](../docs/python-typescript-operations.zh-CN.md#源码维护-mysql)准备后端的 uv 环境和 `MYSQL_*` 连接配置。进入 `platform-world/deployment/`，任选一条命令。三者都调用同一 Python 工具，`status` 会连接目标库并只读核查。

| Mac / Linux | Windows PowerShell | 已安装 Node.js 的主机 |
|---|---|---|
| [`./db.sh status`](db.sh) | [`.\db.ps1 status`](db.ps1) | [`node db.mjs status`](db.mjs) |

Mac 已完成一次隔离空库初始化。仅按批准范围将 `status` 换为 `init`（空库）、`upgrade`（受支持的升级）或 `bootstrap-users`（首个管理员）。Windows 原生完整初始化暂缓。Docker Dev 和托管 Prod 的首装继续使用各自部署入口。

## 部署组合

统一运维入口另有验证范围。Python + TS 和 Python + JS 已在 Mac 分组演练，C# 两组均待补 PowerShell、应用与 Python 维护镜像及同批清单后实测。统一运维入口的 Windows 实机验证另计。Win11 外置 MySQL 手册记录了通过独立入口完成的两次 Python + TS 部署。独立部署使用外置 MySQL，结构变更只走获批的 Python Alembic。

| 组合 | 支持状态 | Compose 入口 |
| --- | --- | --- |
| `python-typescript` | [已做本机 Docker 验证](#python-与-typescript) | [开发](python-typescript/docker-compose.dev.yml)、[生产](python-typescript/docker-compose.prod.yml)、[独立现场](standalone/python-typescript/compose.yml) |
| `csharp-javascript` | Linux ARM64 隔离演练已验收，Windows x64 原生 ZIP 只验交叉构建与验包 | [开发](csharp-javascript/docker-compose.dev.yml)、[生产](csharp-javascript/docker-compose.prod.yml)、[原生 ZIP](docs/windows-csharp.zh-CN.md) |
| `python-javascript` | [宿主机联调与兼容生产部署](python-javascript/README.zh-CN.md) | [生产](python-javascript/docker-compose.prod.yml)、[独立现场](standalone/python-javascript/compose.yml) |
| `csharp-typescript` | 已验前端构建及静态编排，整组运行待验 | [统一运维入口](windows/README.zh-CN.md) |

| 入口 | Compose 文件加载顺序 |
| --- | --- |
| [Docker Dev](docs/dev.zh-CN.md) | Mac、Win11 和 Linux 上，`dev.sh` 和 `dev.ps1` 均调用 `dev.mjs`，也可用 Node 直接运行。[docker-compose.dev.yml](docker-compose.dev.yml) → 存储层（legacy 站点跳过）→ 运行应用时追加上表 Python + TS 或 C# + JS 的 Dev 文件。 |
| [受控独立库](docs/database-only.zh-CN.md) | `database-only.mjs` 加载 [docker-compose.database-only.yml](docker-compose.database-only.yml) → [docker-compose.database-only.bind.yml](docker-compose.database-only.bind.yml)（两种存储模式都用它设置专用环境和回环端口）→ 存储层。 |
| [两入口共用的存储层](docs/storage.zh-CN.md) | [docker-compose.bind.yml](docker-compose.bind.yml)（已核验目录，禁止自动创建）与 [docker-compose.volume.yml](docker-compose.volume.yml)（已登记外部卷）二选一。仅按新 bind 策略登记的站点再追加 [docker-compose.bind-case.yml](docker-compose.bind-case.yml)，设置 MySQL 命令和标签。 |
| [旧库](docs/database-only.zh-CN.md#已有-mysql-的停启) | 已核验的旧容器仅用独立库基础文件查状态、启动和停止。 |
| [生产数据库](docs/prod.zh-CN.md) | 独立库基础文件 → [docker-compose.database-only.private.yml](docker-compose.database-only.private.yml)（私有内网，不发布端口）或 [docker-compose.database-only.prod.yml](docker-compose.database-only.prod.yml)（配置宿主机端口）。手工 Python + TS PowerShell 示例在 `database-only.prod` 后追加 `db-only.yml`，清空 MySQL 端口映射并使用内部网络。 |
| [手工 Python Prod](docs/prod.zh-CN.md) | 组合目录的 Prod 文件 → [docker-compose.app-private.yml](docker-compose.app-private.yml)，接入数据库私有网络。Python + TS 的 PowerShell 示例用现场生成的 `app-network.yml` 替代 app-private。 |
| [Windows 托管](windows/README.zh-CN.md) | 独立库基础文件 → `database-only.prod` → `windows/database.yml`（内部网络，不发布 MySQL 端口）→ 设置了 `s.tls` 时追加 `windows/database-tls.yml`。Python 应用依次加载组合 Prod 文件 → app-private → `windows/application.yml` → 可选端口覆盖。沿用原构建清单。 |
| [Linux 外置库](docs/prod.zh-CN.md) | `linux-prod.sh` 调用 `windows/external.mjs`，不叠加本地数据库文件。 |

## Python 与 TypeScript

Mac Docker Desktop 手工 Python + TS Prod 复用本机已登记的 database-only bind 时，先按[接入步骤](python-typescript/README.zh-CN.md#mac-接入已迁移的-database-only-bind)核对原挂载与回环发布。源码用 `127.0.0.1:3307`，手工 Prod 仅在私有 `app.env` 改用 `host.docker.internal:3307`，原内网部署保留 `mysql:3306`。叠加 app-private 后先做双网只读探测，核验通过再启动并独立登录。目标不符或拒绝即停。

日常开发推荐宿主机源码。先选运行方式，再按对应手册执行。两个前端代理同一 Python 时共享业务数据，浏览器登录状态按来源分开。

### 宿主机和共享开发库

[首次准备、日常启动和已有库升级](../docs/python-typescript-development.zh-CN.md)。浏览器 `5191` → Python `8000` → 开发 MySQL `3307`。已就绪的库直接复用。

### Docker 开发

[Docker Dev 手册](docs/dev.zh-CN.md)

### 生产和独立现场

[生产和独立现场](docs/prod.zh-CN.md#生产和独立现场)

## Python + JavaScript 兼容入口

联调使用[宿主机源码](docs/database-only.zh-CN.md#宿主机源码开发与-database-only)，生产参照[兼容部署手册](python-javascript/README.zh-CN.md)。Python + JS 的独立 Docker Dev 已退役。旧站保留原版本、配置和数据，不要将旧卷交给统一 Dev 接管。

## 原章节入口

<a id="compose-项目名"></a>

[Compose 项目名](docs/configuration.zh-CN.md#compose-项目名)

<a id="手工-compose-首次构建与启动"></a>

[手工 Compose 首次构建与启动](docs/storage.zh-CN.md#手工-compose-首次构建与启动)

<a id="python-换版前检查"></a>

[Python 换版前检查](docs/configuration.zh-CN.md#python-换版前检查)

<a id="命令起点"></a>

[命令起点](docs/database-only.zh-CN.md#命令起点)

<a id="可选事实业务集成入口"></a>

[可选事实/业务集成入口](docs/database-only.zh-CN.md#可选事实业务集成入口)

<a id="手动测试顺序"></a>

[手动测试顺序](docs/database-only.zh-CN.md#手动测试顺序)

<a id="前置条件"></a>

[前置条件](docs/database-only.zh-CN.md#前置条件)

<a id="顺序"></a>

[顺序](docs/database-only.zh-CN.md#顺序)

<a id="宿主机源码开发与-database-only"></a>

[宿主机源码开发与 database-only](docs/database-only.zh-CN.md#宿主机源码开发与-database-only)

<a id="已有-mysql-的停启"></a>

[已有 MySQL 的停启](docs/database-only.zh-CN.md#已有-mysql-的停启)

<a id="单机部署"></a>

[单机部署](docs/prod.zh-CN.md#单机部署)

<a id="独立现场交付"></a>

[独立现场交付](python-javascript/README.zh-CN.md#独立现场交付)

<a id="构建与复用"></a>

[构建与复用](python-javascript/README.zh-CN.md#构建与复用)

<a id="组装现场目录"></a>

[组装现场目录](python-javascript/README.zh-CN.md#组装现场目录)

<a id="获批后的离线操作"></a>

[获批后的离线操作](python-javascript/README.zh-CN.md#获批后的离线操作)

<a id="清单与更新"></a>

[清单与更新](python-javascript/README.zh-CN.md#清单与更新)

<a id="运维与证据"></a>

[运维与证据](python-javascript/README.zh-CN.md#运维与证据)

12 对操作手册已移至 `docs/`。更新旧书签时，在文件名前加 `docs/`，保留原章节片段。命令仍在手册指定的目录执行。

维护者从部署根目录使用以下测试路径

- `tests/bootstrap.test.mjs`
- `tests/dev.test.mjs`
- `tests/sources.test.mjs`

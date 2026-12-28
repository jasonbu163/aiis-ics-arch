# 配置文件与生效顺序

[English](configuration.md) · [部署总览](../README.zh-CN.md) · [权限](permissions.zh-CN.md) · [排障](troubleshooting.zh-CN.md)

## Python 换版前检查

后端、启动脚本、模板与镜像配套升级。旧后端可能将省略模式解释为 legacy。换版前逐角色比较[有效动作](permissions.zh-CN.md)，备份原配置、私有文件和绑定。

**先按[完整方法与路径清单](../../backend-python/README.zh-CN.md#免凭据路径)限制来源。** 排班、采集、观测（含能耗）默认由 manifest 装配。旧开关为 false、缺省或目标绑定缺失、过期时，排班免凭据读写、采集浏览、能力及上报、公开观测和能耗读取都可能变得可达。用网络或网关限制可信调用方并封堵直连，或禁用对应 manifest。无法隔离不得换版。

自动上报和人工写入共用应用主连接。先停写，独立核实实例、库名、最小授权、上海时区、依赖结构和来源登记。先验证读取，获准后再写。回退前停写对账，恢复配套源码、脚本、镜像、权限、配置和绑定，复核后再开放。结果未知时禁止补写或直接切库。

## Compose 项目名

新建 Dev 使用 `aiis-ics-arch-dev`，独立库按存储使用 `aiis-ics-arch-database-only-bind` 或 `aiis-ics-arch-database-only-volume`。详见 [Dev 任务与轮次](dev.zh-CN.md) 和 [存储互斥](storage.zh-CN.md)。单站 Prod 用 `aiis-ics-arch-prod`，另建的私有库在应用名后加 `-db`。已有随机名、固定名、自定义 `-p`、托管式 Prod 和独立交付包沿用原入口与名称。禁止改名接管。

仅 Dev 的 `create` 和单站 Prod 的 `prepare` 接受 `--task ARCH-PW-NNN`（001–999），带任务号时可加 `--round NN`（01–99）。如 Prod 加 `--task ARCH-PW-026 --round 01` 得 `aiis-ics-arch-prod-pw026-01`。轮次不自动递增。保留 ARCH-PW-018 的登记、UUID、网络和挂载。手工操作前先[核对归属](storage.zh-CN.md#手工-compose-首次构建与启动)。

## 按入口找文件

| 入口 | 运行环境文件 | 运行内容 |
| --- | --- | --- |
| 两套组合的 [Docker Dev](dev.zh-CN.md) | 默认免填。按需在 [`.env.dev`](../.env.dev.example) 设置监听地址、端口及 Python API 权限。 | 启动器首次创建时生成 `db.env`、`app.env` 并初始化配套开发库。 |
| [单站 Prod 首装（ts 或 js）](windows.zh-CN.md) | `init-db.mjs prepare ts SITE` 生成的 `SITE/compose.env` | 仅新空库。执行 `init` 前填写管理员密码，无随机回退。 |
| [手工部署 Python + TS Prod](../python-typescript/README.zh-CN.md) | [`python-typescript/.env.prod`](../python-typescript/.env.prod.example) → `PW_ENV_FILE` → 私有 [`app.env`](../python-typescript/app.env.example) | 复用现有 database-only 时设置 `PW_DB_NETWORK`，叠加[应用内网配置](../docker-compose.app-private.yml)，保留原库。 |
| [Win11](../windows/external.zh-CN.md) 或 [Linux](linux-prod.zh-CN.md) 托管外置 MySQL | 可选 `python-typescript/.env.prod` 或 `csharp-javascript/.env.prod`。另见[权限设置](permissions.zh-CN.md)。 | 安装器交互读取凭据并生成运行配置。新主机接入已初始化库用 `attach`。 |
| `database-only.mjs` | `runtime/platform-world/database-only/db.env` | 由管理器维护，默认本机 3307。已有 bind 库沿用原登记。 |
| `docker-compose.database-only.yml` | `PW_DB_ENV_FILE` → `db.env`（旧站裸 Compose 缺省仍读 `../backend-python/.env`，整理前先核对引用） | 仅运行 MySQL，使用独立卷 `aiis-ics-arch-database-only_mysql_data`。 |
| `docker-compose.database-only.yml` + [private](../docker-compose.database-only.private.yml) | `db.env` | 新项目专用内网，无数据库发布端口。[旧端口映射](../docker-compose.database-only.prod.yml)不适用于首次初始化。 |
| `python-javascript/docker-compose.prod.yml` | [`PW_ENV_FILE`](../python-javascript/.env.prod.example) | Python 与 Nginx 挂载预构建的 JS dist。首次初始化同 TS。 |

## 覆盖顺序和生效时间

私有文件不进版本库。缺凭据或目标不符即停。未特别标注的相对路径从 `platform-world/deployment/` 起算。

| 入口 | 谁填写、如何取值及生效 |
| --- | --- |
| Python 源码 | 缺少 `../backend-python/.env` 才复制[示例](../../backend-python/.env.example)。填写 MySQL 主机、端口、库名、应用凭据和 JWT 密钥。已导出的进程变量优先，空值也可能覆盖。必填项显式提供，修改后重启。 |
| [C# 业务源码](../../backend-csharp/README.zh-CN.md) | 受保护的 `SharedDev` 仅填专属 User Secrets，冲突覆盖会被拒绝。核对库名、账号和 UUID，外置地址用可信 CA 和 VerifyFull。API 仍监听 `127.0.0.1:18108`。普通项依次优先命令行、环境、Secrets、开发 JSON、基础 JSON。改后重启。 |
| TS / JS 常规 Vite | 在前端目录填写公开值。进程环境优先，其次模式专用文件，最后通用 `.env`，同层 .local 优先。空值可能遮蔽默认值。核对代理和 API 路径后重启开发进程或重建 dist。隔离输入另按 C# 专用启动器说明。 |
| [Docker Dev](dev.zh-CN.md) | 操作人改 `.env.dev`。文件、地址或端口缺失或留空，默认 `0.0.0.0`、Python/TS `8000/5191`、C#/JS `18108/5190`，shell 不能覆盖。`up`、`switch` 或 `rebuild` 前核对暴露范围。仅更新同一 Python 组合权限时，未填绑定沿用已核实值。角色缺省沿用，首次为空，`[]` 撤权，空白 JSON 非法。保护生成的 `db.env` 与 `app.env`。 |
| [独立库](storage.zh-CN.md) | 管理器新建时生成库参数。不得通过改文件重置旧账号。旧基础 Compose 的 `PW_DB_ENV_FILE` 缺省或空时选后端文件，`MYSQL_HOST_PORT` 默认 3307。获批手工新建显式填私有路径。private 叠加清空继承的 env_file。 |
| 单站和手工 Python Prod | 操作人核对生成的 `compose.env`、`db.env`、`app.env`，手工 Compose 则自备组合私有 `.env.prod`。shell 同名值优先于 `--env-file` 插值，先排除冲突。`PW_ENV_FILE` 缺失或空时报错。后端实际读其指向并挂到 `/app/.env` 的文件。按原站更新流程应用，重建后核验。 |
| 托管外置库 | 当前入口固定 `pw_ics`，应用账号 `pw_ics_app`，维护账号 `pw_ics_mig`。操作人交互提供凭据，安装器生成 Python `app.env` 或 C# `runtime.json`。按原手册部署或更新。发布参数从组合可选 `.env.prod` 读取，不由 shell 覆盖。新站默认回环 Web/API 端口分别为 Python `18081/18108`、C# `18082/18109`。空值拒绝。缺文件保留已有端口。有文件时 Python 缺项沿用，C# 缺项取默认。另核[角色输入](permissions.zh-CN.md)。 |

Docker Dev 由启动器选前端 `.env.docker.dev` 或示例，Compose 指定的 `VITE_API_BASE_URL=/api/v1` 和内部后端代理优先。生产构建前核对 `.env.production` 的公开值。禁止在 `VITE_*` 中放凭据。

## 首装管理员

**应用管理员首装**。Dev 仅 `create` 从 `.env.dev` 读取，单站 Prod 仅 `init` 从本站 `compose.env` 读取。每站独立设置下列两项，与 MySQL 账号无关。用户名留空默认 `admin`，限定 3–20 位英文字母、数字、下划线、点或短横线。密码 12–20 位，含英文字母和数字，UTF-8 最多 72 字节，同时满足登录表单长度限制。

```dotenv
ADMIN_BOOTSTRAP_USERNAME=admin
ADMIN_BOOTSTRAP_PASSWORD=
```

每键一行，直接写 `KEY=value`。含 `$` 或 `#` 时用一对英文单引号包住整个值，按字面传入。不要重复键、加空白、行尾注释、转义、内嵌引号或反引号，也不要在其他设置引用这两键。仅本人可读写（Mac/Linux 用 `chmod 600`，Windows 限制文件 ACL），不提交、不转储 `docker compose config --environment`。明文留存期间本机仍有泄露风险。首装成功即清空密码，首次登录改密。脚本不改写输入文件。日常启停、切换组合和修改或删除这两项均不创建或重置账号。组合目录的 `.env.prod`、shell 和其他站点不提供回退值。托管式安装仍交互取密。

仅 Dev 新建时密码缺失或留空会随机生成，私下查看 `runtime/platform-world/dev/initial-admin.txt`。显式密码不另存。单站 Prod 缺密码或留空即拒绝。源码另走 [bootstrap-users](database-only.zh-CN.md#宿主机源码开发与-database-only)。

Docker 构建、启停与数据库写入须单独批准运行范围。

Python 的 Dev 镜像按 `Dockerfile.dev.dockerignore` 只接收 Dockerfile.dev、pyproject.toml 和 uv.lock。Compose 只读挂载源码，以 `run.py` 启动，沿用镜像内的虚拟环境。Python Prod 和两套组合的 Python 维护镜像共用 `backend-python/Dockerfile`、同目录 `.dockerignore` 和 `main.py`。PyInstaller 也使用 `main.py`。

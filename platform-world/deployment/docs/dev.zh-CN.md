# Mac、Win11、Linux 的 Docker Dev

> **Docker Dev 仅限可信内网。** 新站默认向全部 IPv4 网卡（`0.0.0.0`）发布 Vite 源码和 API。请限制防火墙来源，禁止公网访问。仅本机使用时，启动或升级前在当前组合的 `platform-world/backend-python/.env.dev` 或 `platform-world/backend-csharp/.env.dev` 设置 `DEV_BIND_IP=127.0.0.1`。

也可填写本机某张网卡的 IPv4，仅发布到该地址。文件优先于同名 shell 变量。已有站点省略发布项时，按[新旧配置优先级](configuration.zh-CN.md#env-paths)沿用已有设置。新文件中的显式空值会被拒绝。重新发布前核对实际地址和端口，缺少可沿用的值时会用新站默认值。修改后对当前组合执行 `up`。

下表回环地址适用于全部网卡或回环绑定。指定网卡时本机也使用该地址。其他机器使用可达的宿主机 IPv4 和发布端口，能否访问取决于路由和防火墙。浏览器不要使用 `0.0.0.0`。

新建默认 `aiis-ics-arch-dev`。例如 `node dev.mjs create python-ts --task ARCH-PW-022 --round 01 --storage volume` 生成 `aiis-ics-arch-dev-pw022-01`。两套组合、dev.sh 和 dev.ps1 参数一致。仅 create 接受完整任务号 ARCH-PW-001 至 ARCH-PW-999，指定任务后可选轮次 01 至 99，不自动递增。两套组合共用一个随机库名、同一个项目。后续命令只用原登记。轮次不解除每工作树一个站点、目录锁与端口互斥。串行操作，遇冲突保留原站。

[存储、兼容性与恢复](storage.zh-CN.md)。仅全新环境使用 create。旧 .local/pw-dev 与命名卷保留，继续用 up。新站点默认独占 bind，固定 lower_case_table_names=1。首次创建可追加 `--storage volume` 选用命名卷。两套组合均先准备镜像，再建库。

[新机器无代理安装指南 · Mac、Win11、Linux](install.zh-CN.md)

[English](dev.md) · [部署总览](../README.zh-CN.md) · [国内源和官方源](sources.zh-CN.md) · [权限键](permissions.zh-CN.md)

任选 `python-ts` 或 `csharp-js`。两套组合分时使用同一工作目录的内置 MySQL 8.4.6，无需预填 env 或 SQL 凭据。首次创建自动生成 `db.env` 中的库名和 root 密码，在 `app.env` 中写入同一库名、应用凭据和 JWT 密钥，随后初始化配套库、执行 Python Alembic 迁移、创建 MySQL 应用账号 `pwapp` 和系统管理员账号。MySQL 不发布宿主机端口。

如需自定账号或密码，在 `create` 前按[首装规则](configuration.zh-CN.md#首装管理员)填写当前组合的 `platform-world/backend-python/.env.dev` 或 `platform-world/backend-csharp/.env.dev` 的 `ADMIN_BOOTSTRAP_USERNAME` 和 `ADMIN_BOOTSTRAP_PASSWORD`。用户名默认 `admin`。未填密码时生成随机密码，保存在仓库根目录的 `runtime/platform-world/dev/initial-admin.txt`，仅自定用户名也适用。显式密码不另写文件。`create` 自动继续启动应用，收到初始化成功提示后，请手动清空 `.env.dev` 的输入密码，脚本不会改写该文件。失败时保留现场，不重复初始化。

## 首次启动

准备 Git、Node.js 22.19 和支持 `up --wait` 的 Docker Compose v2.24.4+ 或 v5。无需在宿主机安装 MySQL、Python、.NET 或 pnpm。无代理时先按[下载源说明](sources.zh-CN.md)核对可用镜像路径。端口有冲突时先按下节修改。

在仓库根目录执行 `cd platform-world/deployment`。首次创建只选一种方式，运行表中对应系统的脚本，或运行表下的 Node 创建命令。若先用 C# + JS，将所选命令中的 `python-ts` 换成 `csharp-js`。

| 系统 | 准备 | 启动 Python-TS |
| --- | --- | --- |
| Mac | Docker Desktop，desktop-linux，终端进入 `platform-world/deployment` | `./dev.sh create python-ts` |
| Win11 | Docker Desktop 切至 Linux 容器，PowerShell 7 进入 `platform-world/deployment` | `.\dev.ps1 create python-ts` |
| Linux | 本机 Docker Engine，default，当前用户可运行 docker，进入 `platform-world/deployment` | `./dev.sh create python-ts` |
| Linux Desktop | 当前用户的 desktop-linux，Linux 容器 | `node dev.mjs create python-ts` |

Linux 原生仅认 `unix:///var/run/docker.sock`，Linux Desktop 仅认当前账号的 `~/.docker/desktop/docker.sock`。Mac 和 Windows 分别沿用 `~/.docker/run/docker.sock` 和 `dockerDesktopLinuxEngine` 命名管道。仅允许 Linux amd64 或 arm64 容器。新站点把引擎 ID、端点和平台记入私有 `engine.json`。旧站点保留原引擎和存储。

三个系统都可使用以下 Node 命令。已运行表中脚本的用户只需执行第二行 `node dev.mjs status` 检查状态。

```sh
node dev.mjs create python-ts
node dev.mjs status
```

等 mysql、backend、frontend 都显示 healthy。使用首装账号和初始密码登录，立即改密。随机密码文件不会随改密更新。切换组合后重新登录。

| 组合 | 登录页 | 独立 API 检查 |
| --- | --- | --- |
| Python-TS | http://127.0.0.1:5191/login | http://127.0.0.1:8000/health |
| C#-JS | http://127.0.0.1:5190/login | http://127.0.0.1:18108/ready |

## 配置与更新

- 在所选前端、后端各自的源码目录按需添加 `.env.dev`。参见[配置归属与升级](configuration.zh-CN.md#env-paths)，不要覆盖已有文件。
- 前端文件管理 Web 端口、品牌和页面权限，Compose 固定同源 /api/v1 和内部代理。缺文件不写源码。登录恢复和 recover 不加载改动，仅启动原容器。
- 所选后端的 `SUPERVISOR_API_PERMISSIONS_JSON`、`OPERATOR_API_PERMISSIONS_JSON` 也放在 `.env.dev`。每个角色首次默认空，更新省略沿用，显式 `[]` 撤权。只有曾使用旧版 Python 授权覆盖的站点才需[核对历史授权](permissions.zh-CN.md)。
- 生成文件保存在 `runtime/platform-world/dev/`。启动器使用[应用模板](../python-typescript/app.env.example)，MySQL root 凭据保存在 `db.env`。不要手改生成文件。启动前核对 [Python 隔离要求](configuration.zh-CN.md#python-换版前检查)。C# 从 `../backend-csharp/.env.dev`（见[示例](../../backend-csharp/.env.dev.example)）读取角色动作、`SCHEDULING_ADOPTED` 和 `ACQUISITION_ADOPTED`。
- 配置变化后重新执行 up。两个前端和 Python 支持源码热更新。改了 C#、依赖或 Dockerfile 后执行 rebuild。构建默认使用国内源，切换官方源时在当前终端设置 PW_SOURCE=official 后重建，见[分系统命令](sources.zh-CN.md)。

## 日常操作

方德 Linux 已有 Python + TS 站点可直接查看[停机、拉取代码和启动命令](../linux-dev.zh-CN.md#配置与更新)及[重启后登录恢复的实机结果](troubleshooting.zh-CN.md#fangde)。

日常用 `node dev.mjs status` 看服务状态，用 `node dev.mjs logs` 看日志。两者检查本机站点、项目和挂载归属，不启动辅助容器、不查询数据库。`stop` 按核实的容器 ID 停机，仍核对已登记的数据身份。

已初始化并登记的站点在重启后，若只有 Docker Engine ID 改变，原 Context、端点、平台、私网和存储仍匹配，可直接用原启动命令。MySQL 已退出（包括 255）时，仅在确认未被 OOM 终止、无状态错误且原数据可核实时尝试启动一次。健康检查、在线 UUID 或版本不符即停。不要重跑 `create`。

已有站点用 `node dev.mjs up python-ts` 或 `node dev.mjs up csharp-js` 启动。同一组合的前后端容器都在时，`up` 由 Compose 复用未变化的容器，配置或镜像变化时按需重建。C# 私有运行配置变化时仍替换两端。需要重新构建镜像时用 `rebuild`。`stop` 保留数据，`rebuild` 只重建所选应用镜像，保留 MySQL 和凭据。切换后重新登录。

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

先按[存储与恢复](storage.zh-CN.md)核对原登记、数据库归属和备份。保留 `identity.txt` 指定的 Python 维护镜像。启动器在无网络的只读容器中用 Settings 检查 `app.env` 和实际生效的 Python 配置，`API_V1_PREFIX` 固定为 `/api/v1`。

| 缺失或异常项 | 如何处理 |
|---|---|
| 仅缺前端或后端容器 | 原库、存储、凭据和配置核验通过后，用当前组合的 `up` 重建应用容器。登录恢复和 `recover` 只能启动已有容器。 |
| 缺当前组合的应用镜像标签 | `up` 检测到缺失时会尝试构建，可能需要访问软件源。依赖或 Dockerfile 有改动时用 `rebuild`。 |
| 缺原 MySQL 容器、数据挂载、维护镜像或必要私有文件，或库身份不符 | 停止操作，核实并恢复原资源。禁止用 `create`、直接 Compose 启动或重生成密钥补救。 |

退役的 Python + JS 旧站保留原版本、数据和凭据。新 Dev 建立空库，禁止复用旧卷。端口冲突时为新站另选端口，或经批准后用原启动器停止发生冲突的应用。

[源码开发](../../docs/python-typescript-development.zh-CN.md)与生产部署（[Win11](../windows/external.zh-CN.md)、[Linux](linux-prod.zh-CN.md)）继续使用独立的 database-only 或外部 MySQL，分别管理初始化、升级和备份。不要将生产凭据或数据放入 Dev。

## 首建时复用三个应用镜像

仅全新的 Python + TS 站点可选。先确认允许建库、端口和访问范围。留在原工作树、原本机引擎、相同架构和原 `PW_SOURCE`（默认 cn）。在部署目录用 `git rev-parse HEAD` 查看当前提交，用 `docker image ls --no-trunc 'pw-prepare-*'` 核对同一前缀下的 maintenance、python、typescript，另确认本地 MySQL 8.4.6。先核实原可信构建回执，无法确认时停止。标签仅按工作目录、全局源和平台定位，不能证明提交、实际源、下载参数或签名。

在一次性终端按回执设置 `PW_PREPARED_COMMIT`（原构建的 40 位 Git 提交）及 `PW_PREPARED_MAINTENANCE`、`PW_PREPARED_PYTHON`、`PW_PREPARED_TYPESCRIPT`（三个不同的完整 `sha256:` 加 64 位小写十六进制 ID）。使用 shell 的 `export` 或 PowerShell 的 `$env:`，勿把当前标签值自动填作回执。只执行一次：

```sh
node dev.mjs create python-ts --use-prepared
```

dev.sh 和 dev.ps1 转发同一参数，可追加原有存储、任务与轮次选项。默认 bind。原提交须在本地且为 HEAD 或祖先。工具核对构建文件、依赖、锁、维护镜像复制的源码和迁移，并按完整 ID 在无网络、无现场挂载的只读容器内比对文件。Dev 运行时挂载的前端源码不进入镜像比较。仅下载参数升级、已知等价源替换和混合源不要求重建。无需基础层标签或 Buildx，仍需支持 create 的 --pull never、--no-build、--no-recreate 和 start 的 --wait。

结束后关闭一次性终端。复用失败不回退到构建。首次登记后失败请保留现场和迁移证据，勿重跑 create 或删卷。成功后正常 stop/up，显式 rebuild 仍从源码构建。[方德排障](troubleshooting.zh-CN.md#fangde)

## 登录后恢复原容器

[简版操作](../linux-dev.zh-CN.md#linux-desktop-登录恢复)。仅 Linux Docker Desktop 原用户可为健康的 Python + TS 命名卷站点启用登录恢复。Mac、Windows 和原生 Linux 继续用普通 up。

登录和 `node dev.mjs recover python-ts` 共用日常启动的原库、挂载、TLS、在线 UUID 和健康检查。按 MySQL、后端、前端顺序启动已有服务，不拉取、不构建、不初始化。缺应用或改过配置时用 `node dev.mjs up python-ts`。切换到 C# + JS 后登录不会自动切回。

`node dev.mjs recovery enable` 只保留手动恢复。登录模式下请通过 `node dev.mjs stop` 记录停用意图。工具外停止不改变意图。查看[登录恢复排障](troubleshooting.zh-CN.md#登录恢复排障)。

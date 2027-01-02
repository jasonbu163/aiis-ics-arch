# 按现象排障

[English](troubleshooting.md) · [部署总览](../README.zh-CN.md) · [配置](configuration.zh-CN.md) · [存储](storage.zh-CN.md)

只记录阶段、退出码和脱敏错误。勿公开完整配置、凭据、令牌或业务记录。

| 现象 | 首查项和返回入口 |
| --- | --- |
| Dev 引擎不可用 | 用 `docker context show` 核对并启动原引擎，清除冲突的 DOCKER_HOST、DOCKER_DEFAULT_PLATFORM、BUILDX_BUILDER 和 BUILDKIT_HOST。禁止链接 socket 或切到同名站点。 |
| 旧 Desktop | Desktop 4.8、Engine 20.10、Buildx 0.8.2 实机待验。Compose ls 成功不足以证明可启动。核对 `docker buildx inspect desktop-linux`（原生用 default）的 docker 驱动、端点和平台。缺 --builder、--load、--platform 或 Compose 等待能力时，先申请安装兼容版本，再复核。 |
| 准备失败 | 401 AUTH 只证明到达认证入口。修复 DNS、证书或代理，429 等待限流解除，403 核对访问权限，缺包核对同步。摘要、架构或标签冲突立即停止。只在尚未登记时重试首建。挂载探测失败可为新站点选独立卷。 |
| 下载失败 | 分开核对包源、代理和引擎镜像源。确认后再回[准备步骤](sources.zh-CN.md)，不得绕过校验。 |
| 端口占用或内网不可达 | 对照 [Dev](dev.zh-CN.md) 或 [Prod](prod.zh-CN.md) 核实实际发布地址和端口，再查路由与防火墙。浏览器填可达宿主 IP，勿填 `0.0.0.0`。端口归属未知即停。 |
| 项目冲突 | 对照[归属检查](storage.zh-CN.md#手工-compose-首次构建与启动)核实上下文、标签和停机资源，禁止改名接管。 |
| 挂载异常或缺失 | 按[登记](storage.zh-CN.md)核对原目录或卷、UUID 和版本。停止操作，不启动替代实例。 |
| 数据库未就绪 | 依次查[目标](database-only.zh-CN.md)、健康、网络、TLS、账号及结构。勿凭 HTTP 状态推断数据丢失。 |
| 初始化中断 | 保留阶段和迁移证据，回 [Dev](dev.zh-CN.md) 或[原安装入口](prod.zh-CN.md)。禁止重复初始化或删卷。 |
| 登录失败 | 查[管理员创建](configuration.zh-CN.md#首装管理员)、API 目标和会话。401 不能单独证明缺账号。 |
| 权限拒绝 | 分别对照当前角色的[页面可见性和 API 动作](permissions.zh-CN.md)，再查数据库授权。禁止放宽权限绕过。 |

更多见[运行期运维](../../docs/python-typescript-operations.zh-CN.md)。写入结果未知先停写对账。恢复、迁移或清退须核实目标、授权、备份和回退方案。禁止全局清理和反复重试。

<a id="win11-external"></a>
## Win11 · 外置 MySQL 的两次部署

两台 Win11 都用过 `6c8e078`，通过 `external.ps1` 部署 Python + TS Prod，连接 Windows 原生 MySQL 8.0.45。现场核对过 40 步迁移、版本 `e4122104c101`、77 张表和 3 个触发器。这些数字仅供识别当时的安装。新版本按对应入口核验，日常运行无需手工对表数。两次记录均早于分端配置调整。

| 现场遇到的情况 | 下一步 |
|---|---|
| 国内站 · 拉取 Python 基础镜像元数据超时 | 先看出错域名。Docker Hub 镜像加速只处理该仓库，GHCR 上的 uv、Python 包和宿主机 pnpm 各自核对。可直连官方源时在当前 PowerShell 按[软件源说明](sources.zh-CN.md)设置 `$env:PW_SOURCE = 'official'`，无需改全局 pnpm 配置。 |
| 国内站 · 库已就绪，前端 `test:modules` 失败 | 前面的依赖安装已经通过。检查 Windows 路径和失败的测试。保留数据库与站点，按[首装手册第 4 节](../windows/external.zh-CN.md)定位。确认组合还未创建才从 `deploy` 继续。 |
| 国内站 · 本机可用，热点或局域网客户端超时 | 对照 `status` 的 Web 绑定和实际访问地址，先测 Web 的 `/api/v1/health`。现场调整防火墙配置文件后反馈恢复。逐机用 `Get-NetConnectionProfile` 查活动网卡，核对入站规则适用的配置文件、端口、允许来源和热点隔离。保留防火墙，避免照搬其他主机的网络类别。 |
| 海外站 · 接替旧 Python + JS | 先盘点旧应用、占用端口、数据库依赖和回退材料。原有业务库、账号及数据保留。确认新目标为空再初始化，旧业务数据不会随新站安装搬入。 |
| 海外站 · 换窗口后命令或 `$mysqlBin` 失效 | 在 PowerShell 7.4+ 用 `$PSVersionTable.PSVersion` 核对当前窗口。装好工具后重开终端，用 `Get-Command mysql.exe` 检查 PATH，或在该窗口重新指定实际完整路径。换窗口后核对工作目录和临时变量。 |
| 海外站 · 应用连接已通过，迁移账号尚未就绪 | `check` 验证应用账号。按[第 3 节双窗口顺序](../windows/external.zh-CN.md)核实临时授权、锁定状态与收权时机。先查有无 DDL 或遗留证据。仅创建管理员失败才考虑 `bootstrap`。 |

**两站共用的判断方法**

- `host.docker.internal` 是容器访问宿主的目标。`client` 显示 `localhost` 时，结合实际 TCP 来源与 `CURRENT_USER()` 核实 MySQL 匹配的账号，按手册第 1 节限定来源。不要猜地址或放宽到 `%`。
- 已创建的组合在启动前可能显示 `false false`。按[日常命令](../windows/external.zh-CN.md#win11-ops)启动后依次查运行状态、HTTP 和登录。两站分别维护[配置](configuration.zh-CN.md#env-paths)。国内站发布过品牌和权限，海外站确认了管理员登录。主管、操作员的[页面与 API 授权](permissions.zh-CN.md)仍须按站分别验证。以上记录未覆盖采集或设备联调。

<a id="fangde"></a>
## 方德 V5 Linux Desktop 现场记录

现场使用 Linux Docker Desktop（`desktop-linux`）、Python + TS 和 MySQL 命名卷。下列结果来自该机的操作回执。日常更新和重启后检查见[方德操作步骤](../linux-dev.zh-CN.md#配置与更新)。

| 场景 | 实机结果 |
|---|---|
| 关机后原容器退出码为 255 | 更新到 `49b8d83` 后执行 `node dev.mjs recover python-ts`，三个容器的 ID 均未改变，全部恢复健康。 |
| 日常停机、拉取代码再启动 | `./dev.sh stop` 后执行 `git pull --ff-only origin main`，当次提示已经是最新版本。`./dev.sh up python-ts` 复用原容器和数据库，三项均健康。 |
| 2026-12-29 重启并登录原用户图形桌面 | Docker Desktop 自动启动。恢复登记为 `mode=auto`、`run=true`、`pair=python-ts`、`updating=false`、`autoBlocked=false`、`valid=true`。最近一次结果为 `last.action=login`、`last.stage=complete`、`last.ok=true`。另查实时状态，MySQL、后端和前端均为 `running healthy`。 |

登录恢复要求原用户进入图形桌面。新站默认使用 bind mount，当前登录恢复仅支持上述命名卷组合。三项健康只证明服务状态，业务登录和数据读取需另验。

### 首装和构建排障

只保留脱敏的阶段、域名、包名和错误类型。

| 现象 | 最小检查 | 现场已验证 | 限制与恢复顺序 |
| --- | --- | --- | --- |
| Compose 2.5 缺参数、旧 CLI 格式化 info 报错、没有 docker.service | `docker context show`、`docker version` 的 Server、`docker info`、`docker compose create --help` | 当前用户打开 Desktop 后 desktop-linux 可用，用户级 Compose 5.6 识别参数。 | 原生 Linux 看 default。勿改系统 socket。Desktop 4.8、Engine 20.10、Buildx 0.8.2 的实际构建能力单独核对。 |
| Hub 超时、配置 mirror 但引擎未显示、DaoCloud 401 | 在选定引擎查看 Registry Mirrors 和 `docker image ls --digests --no-trunc` | 原机直拉四个基础镜像成功。短名摘要空时可核对源仓库的 RepoDigests 和同一完整 ID。 | 401 仅证明认证挑战可达。区分基础镜像校验、BuildKit 缓存和三个应用成品。先核摘要、身份和架构，再处理缺项。 |
| uv 轮流卡在不同包，pnpm downloaded 0 或长期重试 | 分别检查宿主机、普通容器、构建网络上失败的实际压缩包域名，区分 EAI_AGAIN、连接超时和取消。 | 默认网络下淘宝 CDN、腾讯源曾解析失败。host 单包成功后整批仍失败。 | ping、npm view、版本提示或跨平台可选依赖不能证明安装完成。先查 DNS 和包地址，再按[下载选项](sources.zh-CN.md)逐项调整。 |
| 宿主机同包结果不同 | 比较同一包在不同源的响应与完整性。 | 淘宝域名曾失败，npm 官方返回 200。TS 最终用 host、官方 npm 和原并发成功。两份 Python 镜像用国内源、uv 并发 1 和 120 秒成功。 | 无法确定单一根因或保证长期可用性。保留 TLS 和锁，关闭一次性终端恢复默认。 |
| 三个标签齐全仍构建，旧版拒绝开关 | 核对 Git 提交、`node dev.mjs` 帮助、工作树、引擎和原始回执。 | 普通 prepare 仍调用构建，旧版不识别 --use-prepared。 | 仅新站可按 [Dev](dev.zh-CN.md) 显式复用。默认 Web/API 向全部 IPv4 开放，先限制访问。登记后失败保留数据和证据，勿重跑首建。成功后日常用 up。 |

## 登录恢复排障

1. 在 `platform-world/deployment` 执行 `node dev.mjs recovery status` 查看登记和最近结果。实时状态用 `node dev.mjs status`。
2. 方德上若出现 Desktop readiness timeout，运行 `systemctl --user is-active docker-desktop`。图形会话目标未激活时，服务即使 enabled 也可能未运行。登录项会尝试启动用户服务。仍未启动时手动打开 Docker Desktop，确认 `docker context show` 为 `desktop-linux`。旧面板提示缺 docker-compose-v1 时直接用终端。
3. 退出 255 后残留 IP 或 EndpointID 可由 Docker 重新分配。若旧登记显示 `updating: true` 或 `autoBlocked: true`，确认上次操作已结束，检查日志并排除故障，再执行 `node dev.mjs up python-ts`。成功会解除暂停，无需删除登记或重复启用。只恢复已有容器可用 `node dev.mjs recover python-ts`。
4. 若原库 UUID、卷、TLS 不匹配，或出现 OOM、状态错误、锁冲突，保留现场核查。勿删卷、强删锁或重跑 create。登录项路径变化时参见[简版](../linux-dev.zh-CN.md#linux-desktop-登录恢复)。

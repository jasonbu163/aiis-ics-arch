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

<a id="fangde"></a>
## 方德 V5 Linux Desktop 现场记录

按行排查。只保留脱敏的阶段、域名、包名和错误类型。以下为此前用户回执，尚未验证数据库首建和服务启动。

| 现象 | 最小检查 | 现场已验证 | 限制与恢复顺序 |
| --- | --- | --- | --- |
| Compose 2.5 缺参数、旧 CLI 格式化 info 报错、没有 docker.service | `docker context show`、`docker version` 的 Server、`docker info`、`docker compose create --help` | 当前用户打开 Desktop 后 desktop-linux 可用，用户级 Compose 5.6 识别参数。 | 原生 Linux 看 default。勿改系统 socket。Desktop 4.8、Engine 20.10、Buildx 0.8.2 的实际构建能力单独核对。 |
| Hub 超时、配置 mirror 但引擎未显示、DaoCloud 401 | 在选定引擎查看 Registry Mirrors 和 `docker image ls --digests --no-trunc` | 原机直拉四个基础镜像成功。短名摘要空时可核对源仓库的 RepoDigests 和同一完整 ID。 | 401 仅证明认证挑战可达。区分基础镜像校验、BuildKit 缓存和三个应用成品。先核摘要、身份和架构，再处理缺项。 |
| uv 轮流卡在不同包，pnpm downloaded 0 或长期重试 | 分别检查宿主机、普通容器、构建网络上失败的实际压缩包域名，区分 EAI_AGAIN、连接超时和取消。 | 默认网络下淘宝 CDN、腾讯源曾解析失败。host 单包成功后整批仍失败。 | ping、npm view、版本提示或跨平台可选依赖不能证明安装完成。先查 DNS 和包地址，再按[下载选项](sources.zh-CN.md)逐项调整。 |
| 宿主机同包结果不同 | 比较同一包在不同源的响应与完整性。 | 淘宝域名曾失败，npm 官方返回 200。TS 最终用 host、官方 npm 和原并发成功。两份 Python 镜像用国内源、uv 并发 1 和 120 秒成功。 | 无法确定单一根因或保证长期可用性。保留 TLS 和锁，关闭一次性终端恢复默认。 |
| 三个标签齐全仍构建，旧版拒绝开关 | 核对 Git 提交、`node dev.mjs` 帮助、工作树、引擎和原始回执。 | 普通 prepare 仍调用构建，旧版不识别 --use-prepared。 | 仅新站可按 [Dev](dev.zh-CN.md) 显式复用。默认 Web/API 向全部 IPv4 开放，先限制访问。登记后失败保留数据和证据，勿重跑首建。成功后日常用 up。 |

## 登录恢复排障

先运行 `node dev.mjs recovery status`，核对模式、意图、阶段、时间和已启动项。保留原数据和登记，不手改、不重跑 create、不删卷、不绕过校验。

- 图形界面缺 docker-compose-v1 时无需安装旧版。登录原用户桌面，确认 Desktop 已启动。已接入且希望运行时用 `node dev.mjs recover python-ts`。
- 退出 255 只允许无 OOM、无状态错误时尝试一次。异常或超时查看原服务日志和磁盘，不反复启动。已健康项保留。检查原地址和端口占用，勿扩大监听。
- ID 变化时核对 `docker context show`、原用户 Socket、私网、卷、容器和 UUID。未登记、身份异常、更新中断或锁冲突时停下核实操作人和原始备份。勿强删锁或认领同名对象。
- 检查原目录权限、登录项冲突、Node 和 Docker 绝对路径。路径失效时先恢复原入口和可信环境，再按[简版](../linux-dev.zh-CN.md#linux-desktop-登录恢复)重新登记。注销可离线进行，冲突项交原所有者核对。停止失败仍需核实实际服务。

若 `autoBlocked: true`，先看最近记录与容器日志，确认上次进程已结束。强制中断可能留下站点锁或旧结果，勿强删锁。核实原库、挂载和端口并排除故障后，用 `node dev.mjs recover python-ts` 显式恢复，再核对三项健康和 `autoBlocked: false`。登录启动失败后不会自动再次启动。

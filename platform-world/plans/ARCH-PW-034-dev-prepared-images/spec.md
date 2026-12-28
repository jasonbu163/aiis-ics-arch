Task ID: ARCH-PW-034
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-PW-034 r1，交 Development 按 STD 实施与离线自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python + TS Docker Dev 首建复用已有应用镜像及按需配置构建网络与依赖下载
Owner: Platform World
Related Task: ARCH-PW-033
Acceptance Chain Reference: PM → Human Owner 批准范围 → Development → fresh-context Verification → Human Owner 最终验收

# 让方德现有三个应用镜像直接用于 Dev 首建

## 现场目标与现状

用户希望原机保留此前数小时下载和构建的成果。先验明这批镜像，再走原有首建、初始化、启动流程。以后重新构建时，可按需选择网络、Python 包源、前端包源与下载参数。Mac、Windows、Linux 原生和 Linux Desktop 无新选项时保持原行为。

基线 `db364983dc9e489420823a6ed0533b99afbe5f9e`。[ARCH-PW-033](../ARCH-PW-033-linux-desktop-dev-images/spec.md) 已覆盖引擎识别、基础镜像校验和复用。[dev.mjs](../../deployment/dev.mjs) 的 create 仍调用 [prepare](../../deployment/lib/prepare.mjs) 构建应用镜像，[projectOptions](../../deployment/lib/project.mjs) 按键值对解析，当前执行 `--use-prepared` 在参数阶段即退出。现有 Compose 启动的 `--no-build` 无法跳过前置构建。

### 方德验收样本

以下来自用户回执，非本轮复测。方德 V5.0-G240、linux/amd64、Node 22.19.0、Docker Desktop 4.8.0、Engine 20.10.14、Compose 5.6.0、Buildx 0.8.2。当前用户的 `desktop-linux` 可用，default 无服务。原工作树的 `pw-prepare-76128d262c3ad187` 下三角色均已导出。基础镜像 MySQL 8.4.6、Python 3.11-slim、uv 0.7.8、Node 22-alpine 已通过本地校验。尚未证明数据库首建和应用启动。

**以下为待实现的方德专用验收命令。当前版本不可执行，待另批现场首建。** 在原机同一工作树 `platform-world/deployment`，确认新站点、端口、可信内网、初始账号和写库授权后，整块复制一次。值只供本次核对，不写入工具常量、通用手册或默认配置。

```bash
PW_PREPARED_COMMIT=db364983dc9e489420823a6ed0533b99afbe5f9e \
PW_PREPARED_MAINTENANCE=sha256:4fa6e3d2b7bd587786c0ed3f0bb12d0dbd2ca033bf8edaa09a386f47a6d1909a \
PW_PREPARED_PYTHON=sha256:cf8f7bc89ef2aabca4e758007b518f5b828ba627a7da31c7b35094fe97e073ac \
PW_PREPARED_TYPESCRIPT=sha256:65581c81367ffe806901fb8cb9484d881c78b10b2a8751f9885393b73418bd26 \
node dev.mjs create python-ts --use-prepared
```

## R1 / AC1 直接复用，优先验收

1. 仅 `create python-ts` 接受一次无值开关 `--use-prepared`，可与既有 storage、task、round 组合，Node、sh、PowerShell 一致。其他动作、组合、重复或错误参数在写入前拒绝。未显式选择时不读取这些预制镜像参数、不改变原构建行为。开关需要上方四项一次性输入，缺少时列明缺项和核对方法，无隐式构建兜底。不得要求为旧镜像补造构建时标签、证明文件或重跑 prepare。
2. 由操作者用**原可信构建回执**确认构建提交、角色与各自完整镜像 ID。拒绝短 ID、重复角色 ID、错误映射及不可信的单纯同名标签。标签散列只取工作目录、全局源和平台，不能证明提交、实际下载源或构建参数。沿用原工作树和平台的候选标签规则，匹配同一组三个角色并核实完整 ID，接受本例 cn 前缀下的混合源与 stdin 构建。启动前锁定同一受支持的本机引擎，校验 Linux OS、实际架构、角色、镜像配置、入口与依赖文件。用户提供的 ID 是对所信任本机产物的明确选择，不构成签名或下载来源证明。没有可信回执时停下，不自动将当前标签值当作批准值。
3. 对照本地可解析的原提交、当前工作树及镜像实际内容。原提交须是当前提交或其祖先。只更新部署工具、说明或本次下载参数后必须仍能复用。对依赖清单、锁文件、维护镜像内实际复制的应用代码、Alembic 及初始化脚本等逐项核对，遵循 [Dockerfile](../../backend-python/Dockerfile) 和 [.dockerignore](../../backend-python/.dockerignore) 的真实范围，覆盖增删改、相关未跟踪及暂存变动。区分 [Python Dev](../../backend-python/Dockerfile.dev) 与 [TS Dev](../../frontend-typescript/Dockerfile.dev) 的依赖层和运行时挂载源码。仅接受明确等价的源地址替换，锁定版本、完整性和基础镜像摘要不可放宽。接受本例两份 Python Dockerfile 通过 stdin 调整 uv 并发和超时。对不兼容的基础版本、运行入口或构建输入漂移拒绝复用。只读检查不得执行未确认的镜像代码或泄露凭据；必要的隔离探针禁止联网和挂载现场数据，用后回收。
4. 首次预检在创建站点、写配置及持久资源之前完成。受管 MySQL 必须已在本地并满足原版本、架构与身份校验。沿用四平台引擎检查、项目互斥、存储归属和端口检查，不依赖 Buildx、下载源可达性或预先存在的基础层标签来重新构建。校验后按完整 ID 绑定本项目新标签，拒绝覆盖冲突。证书、设置探测、[初始化](../../deployment/init-db.mjs)、Compose 和服务启动全程禁隐式 pull/build，复核关键使用点及容器实际镜像 ID。发生标签漂移、切换引擎或镜像丢失立即停，禁止换源、补建或继续向错误目标写入。
5. 保留站点登记、bind/volume、TLS、空库身份核验、Python Alembic、首次账号和授权回收、ready、健康检查。既有站点和半初始化站点拒绝 create。预检失败不留新站点和业务资源，初始化开始后失败保留诊断与数据，禁止自动重跑、删卷或改旧登记。成功后正常 stop/up 复用原站，显式 rebuild 仍按源码重建。复用只免去镜像准备，不跳过开库前检查。

## R2 / AC2 构建网络可选

只对 Python + TS Dev 实际构建步骤支持进程变量 `PW_BUILD_NETWORK=host`。省略或 default 保留原网络，显式 host 仅在 Buildx 构建时传 `--network=host`。在可信构建环境由操作者选择。禁止自动切换、修改全局代理、DNS、context、运行时端口或 Compose 网络。非法值在构建前拒绝，构建器不支持时报清阶段与恢复默认方式，不放宽引擎或授权检查。复用路径不执行网络探测或构建。

## R3 / AC3 分开选择依赖源和下载参数

- Python + TS Dev 中为进程提供 `PW_PYTHON_SOURCE` 和 `PW_NPM_SOURCE`，各取 cn 或 official，省略继承原 `PW_SOURCE`（默认 cn）。前者只选两份 Python 镜像的 uv 包下载源，后者同时控制 npm 安装固定版 pnpm 和 pnpm 依赖下载。保留原基础镜像、uv 工具与 Debian 的选源和摘要规则。支持 `PW_SOURCE=cn` 配阿里云 Python、npm 官方源、国内基础镜像，不强制所有平台切换。禁止任意 URL、改锁、跳过 TLS 或关闭完整性检查。
- `PW_UV_CONCURRENCY`、`PW_UV_TIMEOUT_SECONDS`、`PW_PNPM_CONCURRENCY`、`PW_PNPM_TIMEOUT_MS` 仅影响相应包下载步骤。显式值须为正安全整数，非法、负数、零及注入串在写入或构建前拒绝。默认 uv 原行为、pnpm 并发 6 与原重试策略不变。覆盖 uv 并发 1、超时 120 秒和 pnpm 并发 1、超时 120000 毫秒。安装 pnpm 本身与 pnpm install 的参数作用域分别说明。
- [sources.mjs](../../deployment/sources.mjs) 的 check dev 展示实际选择并区分源站与压缩包/CDN，prepare dev、常规首建、补缺及 rebuild 在实际构建时一致应用。可核对有效设置，构建参数变化不得误用旧成品。不得将选项或复用回执写入运行 env、前端公开变量或改变站点选库。未设置新参数时保留 cn/official、已有代理与镜像加速路径、Dockerfile 直接使用和非 Dev 消费行为。

## R4 / AC4 方德排障归档与回归

在[排障手册](../../deployment/docs/troubleshooting.zh-CN.md)集中维护中英文对照表，按现象、最小检查、已验证办法、限制与恢复顺序编写。Dev 和选源手册链接同一处。下列现场证据与推断分列：

| 现象 | 已知结果与边界 |
| --- | --- |
| Compose 2.5 缺参数、旧 CLI 格式化 info 异常、docker.service 不存在 | 方德用户级 Compose 5.6 已识别参数。先看 context 和 Server，打开 DD，勿改系统 socket。区分原生、Desktop 与旧版构建器能力。 |
| Hub 超时，配置有 mirror 但 Engine 未显示，DaoCloud 返回 401 | 401 仅表明挑战可达。原机直拉四个基础镜像成功，短名 digest 为空须核对源仓库摘要和同 ID。区分镜像校验、BuildKit 缓存和应用成品。 |
| uv 不同包先后失败，pnpm 停在 downloaded 0 或长时间重试 | 区分宿主机、普通容器和构建网络，检查实际压缩包。ping、view、版本提示及跨平台可选依赖不代表完整安装结果。保留 EAI_AGAIN、连接超时、取消和安全脱敏诊断。 |
| 默认网络下淘宝 CDN、腾讯源曾解析失败，host 单包成功后整批仍失败 | 宿主机同包淘宝域名一度失败、npm 官方返回 200。TS 最终以 host、官方 npm、原下载并发构建成功。Python 两镜像用国内源、uv 并发 1 和 120 秒成功。不能断言单一根因或承诺任一源一直可用。 |
| 标签齐全但 prepare 仍构建，旧版报告未知参数 | 先核对提交和入口版本、工作树、镜像回执。区分 prepare、显式复用首建及日常 up。告知默认 Web/API 暴露范围、首建失败保全和禁止盲重跑。 |

1. **必做离线验证。** Development 和 fresh Verification 独立记录命令、退出码、基线、差异、限制。以隔离 Docker CLI 替身验证方德样本从工具更新到首建结束的完整命令序列，断言零构建、零拉取、零依赖下载、三角色独立核对、一次初始化及正常 stop/up。逐项覆盖 R1 负例、MySQL 缺失、输入变化、中途替换和失败无越界副作用。覆盖 R2/R3 混合源、默认/显式、错误值、无参数回归及诊断。核对 Mac/Windows/Linux Desktop 和 Linux 原生、适用 amd64/arm64、两种存储、旧站、两套 Dev、database-only/Prod/独立部署。运行部署脚本语法、`node --test tests/*.test.mjs windows/checks.test.mjs`、相对链接、双语命令与 git diff --check，跳过项说明原因。
2. **另批现场。** 原机保留现有镜像，先核实 Git、工作树、选定 DD、四个本地目标和站点空闲。经明确授权后用本页预填命令，查实际 ID、三服务健康、登录读库和 stop/up 数据持久性。独立隔离环境验证新构建选项与跨平台回归。记录各平台真实结果，不用离线通过代替实机或最终验收。

## 写入范围与交接

- 限 `platform-world/deployment/` 下 dev.mjs、sources.mjs、lib/{prepare,images,engine,project,bind,storage}.mjs、init-db.mjs、windows/{common,csharp}.mjs 和按需新增 lib/prepared.mjs。共享入口仅限本任务 Dev 调用。测试限 tests/{dev,bootstrap,engine,images,sources,prepared}.test.mjs 和 windows/checks.test.mjs。双语文档限 README 与 docs/{dev,sources,troubleshooting,install}。其余仅 `platform-world/backend-python/{Dockerfile,Dockerfile.dev}`、`platform-world/frontend-typescript/Dockerfile.dev` 中的下载参数及必要的现有 CODE_INDEX.md 条目。三角色各维护所属任务文件，主会话机械同步 PW 双语 PLAN 和 plans/README。
- 排除应用业务、依赖版本、锁文件、Compose 布局、数据库与迁移策略、Prod、database-only、C# + JS 新能力和通用离线打包。回退只撤本次修改，保留全部既有镜像、站点、记录和数据。本修订不授权现场操作、网络下载、实际 Docker 构建或启停、写库迁移、Git 提交或推送。临时材料限 `.local/ARCH-PW-034/`，记录归属与清退。
- 按 aiis、project-governance、docker-project-ops、backend-script-tooling 和共享开发流程执行。批准后 Development 创建 tasks.md，交接后 fresh-context Verification 建立 checklist.md。范围、风险或验收实质变化回 PM 新修订。

## 修订与批准

Human Owner 原文「批准 ARCH-PW-034 r1，按 STD 开始开发，优先确保方德这边已经构建好的三个镜像能直接复用，不要影响现有 Mac、Windows 和 Linux 的默认部署流程。」

r1 范围已批准。优先验收 R1 / AC1，保留四平台默认行为。实机部署与最终验收仍按上述边界另行确认。

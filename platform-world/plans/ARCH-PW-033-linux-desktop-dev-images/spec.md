Task ID: ARCH-PW-033
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-PW-033 r1，交 Development 按 STD 实施并核对三类现有平台回归
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Docker Dev 本机引擎、国内镜像与本地复用
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# Linux Docker Desktop 与无代理 Docker Dev

## 目标和现场依据

保留现有命令，在方德 Linux Desktop 上能先独立准备镜像，再用 `node dev.mjs create python-ts` 首建。默认国内源无需手工 pull、tag、改系统代理或伪装 socket。已有 Mac、Windows、Linux 原生 Docker 的部署命令、源选择、资源归属和数据保持不变。

基线 `ab096e2`。以下为用户现场输出，尚未独立复测。

- 方德 V5.0-G240 x86_64，Node 22.19.0，Docker Desktop 4.8.0，Engine 20.10.14/API 1.41，Compose 5.6.0，Buildx 0.8.2。desktop-linux 运行中，default 无服务。create 在 [localEngine](../../deployment/lib/prepare.mjs) 报 `Select the supported local Docker context and socket`，未建库。Compose ls 成功不足以证明构建、挂载或启动可用。
- Hub 超时，daemon 未显示已加载镜像加速，DaoCloud 直拉成功。MySQL 8.4.6、Python 3.11-slim、Node 22-alpine 的本地短名与镜像站记录分别同 ID，短名 DIGEST 为 none。uv 0.7.8 经 GHCR 镜像按摘要拉取。现场尚无项目容器和卷。不能预设 BuildKit 会命中。

## 需求和验收

### R1 / AC1 本机引擎

- 在原有 macOS、Windows Desktop 和 Linux 原生 default + unix:///var/run/docker.sock 三条规则外，仅增加 Linux desktop-linux + 当前用户主目录下的 .docker/desktop/docker.sock 本地 Unix 端点，并核实 Linux 容器、Desktop 身份、实际架构与对应 builder。拒绝远端、其他用户、错误端点、身份错配、DOCKER_HOST、冲突的平台和指向其他引擎的覆盖。无服务时明确提示打开所选引擎。禁止切换全局 context、链接 socket、遍历或回退到另一个引擎。
- 验证后全程使用同一目标。覆盖 prepare、Dev 两组合 create/up/switch/rebuild/status/logs/stop、资源查重、镜像、Compose、挂载探测、证书、初始化及收尾。审计 [common.mjs](../../deployment/windows/common.mjs) 的 docker/vacant、直接子进程和 init-db，不能只改平台判断。切换目标或资源身份不符时停止，不另建或接管已有站点。验证 default 不可达、两引擎并存且有同名资源两种情形。
- 按所需操作核对 Compose、BuildKit、builder 选择与结果加载、架构和挂载能力。旧版本缺参数时，仅可使用能证明目标一致且语义等价的调用，否则在相应变更前报告缺失能力和下一步。不得默认升级或降低现有保护。

### R2 / AC2 无代理国内源

- 引擎识别与网络选源独立。Mac 同样使用 Docker Desktop，与 Linux DD 和 Windows DD 共用校验及镜像准备流程，仅端点与宿主必要差异分支。含 Linux 原生在内，四平台均覆盖无代理国内直连与本地复用，特别验证 Mac 无代理、已有代理和官方源。保留现有代理配置及可用路径，不按系统推断联网条件，不复制多套脚本。

- [sources.mjs](../../deployment/sources.mjs) 的 check dev、prepare dev 与 Dev 首建、重建共用一致选源。保留 PW_SOURCE=cn 默认、official 显式选择和既有可用的本地或镜像加速路径。cn 在 Hub 不可达、未加载 daemon mirror 时仍能直接经 docker.m.daocloud.io/library 获取 MySQL、Python 和 Node，uv 沿用 ghcr.m.daocloud.io。覆盖 Python 维护镜像、Python Dev、TS Dev。两组合共用的部分不能破坏 C#、JS、MCR 现有路径。不得暗改官方模式来源或把所有平台强制切到单一新站点。
- check 区分宿主 HTTPS、401 认证挑战、实际拉取与构建结果。可用国内路径不能因 Hub 超时单独判死。不得关闭 TLS、信任任意来源、改全局配置或输出令牌。DNS、超时、限流、拒绝、缺包、摘要错误需定位阶段、来源和可执行处置。完整性或平台异常停止，禁止换不受约束的标签重试。

### R3 / AC3 本地复用

- 先核实所选引擎已有镜像。Python、Node、uv 以对应 Dockerfile 既有固定摘要和目标 OS/架构为准，接受同一完整镜像 ID 下可核验的等价官方或指定国内仓库 RepoDigest。覆盖多架构索引与平台镜像区别，不能将镜像 ID 当清单摘要。仅短标签或 ID 相同不足以证明固定摘要。MySQL 沿用 mysql-policy.json 的受管版本、平台与资源身份核验，不把 8.4.6 描述成已固定摘要。不得覆盖冲突标签、删用户镜像或复用错误架构。
- 命中时避免重复拉取，缺失时按所选来源补齐并校验。实际 BuildKit 输入也要使用验证过的基础镜像，不能只给本地镜像重打标签再强制向 Hub 解析元数据。保留真实 Dockerfile、锁文件与源码变更引起的重建，不以旧成品标签代替构建。分别证明冷缓存、用户现场四镜像预热、部分缺失和二次构建行为。记录基础镜像拉取、元数据请求和依赖下载的区别。构建器无法复用时明确原因，cn 可向允许的国内来源核验同摘要，无需 Hub。依赖源仍可能需联网，不承诺完全离线。
- prepare 只允许其原有镜像准备能力，不得创建站点、数据库、业务容器或持久卷。create 保持先准备后初始化，失败保留诊断与既有资源，禁止自动重建库、清卷、重复迁移或改写已有登记。

### R4 / AC4 回归与证据

1. 必做离线矩阵。用隔离 Docker CLI 替身和 Node 测试逐项核对以上正反例与真实命令参数、错误退出、目标一致性及副作用。四平台覆盖 Python-TS 和 C#-JS 的共享路径，含 cn/official、amd64/arm64 适用组合、bind/volume、旧站点。确认 database-only、Prod、独立部署的入口、上下文限制、选源与存储契约未被共享修改放宽。检查变更脚本语法、部署 tests 与 windows/checks.test.mjs、双语命令一致性、链接、git diff --check。DEV 与独立 QA 分别记录命令、退出码、环境、差异和限制。
2. 现场验证单列，需独立授权。方德先保留四镜像执行 `node sources.mjs check dev python-ts` 与 `node sources.mjs prepare dev python-ts`，观察 Hub 不通时实际维护、后端、前端构建及重复准备。冷启动用获准隔离环境，禁止清空已有缓存。再经建库与启动授权于新站点验证 create、status、三服务健康、登录读库、stop/up 保留数据。Mac Desktop、Windows Desktop、Linux 原生分别记录可执行的同等回归。按平台独立标记实测、模拟、阻塞、待验。缺真实证据不得声称现场兼容或跨平台部署通过。
3. 更新中英文说明，列明支持矩阵、无代理路径、本地镜像判断、首次与日常命令、可恢复错误和旧 DD 限制。静态 QA、实机结果与最终验收分别登记。

## 写入范围和边界

相对 platform-world/deployment/，按需最小修改：

- dev.mjs、sources.mjs、lib/prepare.mjs、lib/{bind,storage,project}.mjs、init-db.mjs、windows/{common,csharp}.mjs。共享文件仅限 Dev 目标传递和镜像准备相关调用，保持其他消费者行为。可新增 lib/engine.mjs、lib/images.mjs，仅用于消除重复判断。
- tests/{dev,sources,bootstrap}.test.mjs、tests/{engine,images}.test.mjs、windows/checks.test.mjs。README 和 docs/{install,dev,sources,troubleshooting} 的 .md、.zh-CN.md 配对。若确需调整基础镜像输入，限 platform-world/ 下 backend-python/{Dockerfile,Dockerfile.dev}、frontend-typescript/Dockerfile.dev 与 frontend-javascript/Dockerfile.dev 的镜像引用，默认构建、非 Dev 消费和固定版本摘要不变。结构变化同步已有对应 CODE_INDEX.md。
- 角色各自维护本任务三文件，主会话机械同步 PW PLAN 与 plans/README 双语索引。无其他写入。排除改变数据库策略、业务代码、依赖锁、Compose 布局、Prod 与 database-only 新能力、系统安装、全局镜像站设置及发布推送。本修订不授权实际网络下载、Docker 构建或启停、写库迁移及现场操作。回退仅撤本次代码与文档，保留现场数据和资源。超出范围回 PM 新修订。

## 交接与批准

适用 project-governance、aiis、docker-project-ops、backend-script-tooling。获批后 Development 创建 tasks.md，交接后由 fresh-context Verification 创建 checklist.md。临时材料归仓库 .local/ARCH-PW-033/，按流程记录并回收。

Human Owner 已明确批准本修订，原文「批准 ARCH-PW-033 r1，按 STD 开始开发，注意不要影响现有 Mac、Windows 和 Linux 原生 Docker 的部署。」

批准范围为 r1 实施与离线验证。实际部署和现场验证仍按上述边界另行授权。

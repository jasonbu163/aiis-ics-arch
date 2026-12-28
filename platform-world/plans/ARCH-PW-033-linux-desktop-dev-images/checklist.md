Task ID: ARCH-PW-033
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已验收 r1 离线范围，待本人推送 GitHub、同步 Gitee 后逐步开展方德实测
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Docker Dev 本机引擎、国内镜像与本地复用
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

## QA1 独立离线验证

**qa_failed**。现有测试通过的用例之外，补充的两个负例暴露了完整性错误后仍切源、旧 Compose 因无关参数被拒绝的问题。仅交 Development 回修。Human Owner 尚未最终验收。

验证对象为 [已批准的 r1](spec.md) 与 [首次开发交接](tasks.md)。fresh-context Verification 独立核对正式工作树、未跟踪文件与基线 `ab096e22bac019e742fbfe2d9bacdc2f3a0cddef` 的差异。交接时 tasks.md 的 SHA-256 为 `ad89e8a04f8725282a74d2e89cd6e0d8a868b56f181bf120bc114391a83f9317`。27 个交接文件全部匹配，改动在 r1 范围内，尚未提交。

### 需返工

1. **F-R1-QA1-001 · AC2，完整性异常后仍发起第二次拉取。** [lib/prepare.mjs](../../deployment/lib/prepare.mjs) 第 23–34、41–46、64–75、99–107 行。使用 `node --input-type=module` 替换 `child_process.spawnSync` 并调用 `syncBuiltinESMExports()`。给 `prepare('python-ts','linux/arm64')` 提供本地 docker driver、所需 Buildx 参数、空镜像清单与 cn 默认直连，令 pull 返回状态 1，stderr 为 `transient timeout on first attempt\nfailed to copy: unexpected digest sha256:abc expected sha256:xyz`。实际先拉 `docker.m.daocloud.io/library/mysql:8.4.6`，再拉 `mysql:8.4.6`，两次都诊断为 timeout。首个原因掩盖后续异常，换源排除条件漏掉 unexpected digest。预期第一次即报告完整性错误并停止。请覆盖混合输出中的完整性和架构异常，确保其优先于可恢复网络错误，同时保留单独超时的合法回退。
2. **F-R1-QA1-002 · AC1，旧站点被不需要的 Compose 参数阻断。** [lib/engine.mjs](../../deployment/lib/engine.mjs) 第 53–59 行与 [dev.mjs](../../deployment/dev.mjs) 第 171、372–375、405–415 行。使用 `node --input-type=module` 调用 `localEngine(action, call, 'linux', {})`，替身给出 default、原生 socket、Linux x86_64 和有效 ID。提供 config --format、start --wait、up --wait --no-build --no-recreate --pull、create --no-build --no-recreate。分别只去掉 up --pull 或 create --no-recreate，up、switch、rebuild 每次均报 Install compatible Compose，六次全部拒绝。已建站使用 start --wait 启动原 MySQL，仅首建执行 up --pull。只有 C# 组合调用 compose create。请根据实际动作和组合核对参数，覆盖已建 Python 站点缺少无关参数时仍可继续、所需参数缺失时提前拒绝两类场景。该能力组合为模拟，未断言某个具体版本必然缺少这些参数。

### 验收项与证据

| 项目 | 结果和边界 |
| --- | --- |
| AC1 | F-R1-QA1-002 未通过。四种引擎、两种架构的端点与身份、无服务、builder 端点及平台、同名资源换引擎拒绝均有替身覆盖。检查了共享 docker/vacant、直接子进程继承 DOCKER_CONTEXT、init-dev 再校验、bind 路径和旧站点保护。 |
| AC2 | F-R1-QA1-001 未通过。正常 cn/official、Mac 代理与加速、Hub 单路超时、401 区分及已固定摘要的元数据回退通过现有离线用例。 |
| AC3 | 已有冷、暖、预热四镜像、部分缺失、二次准备和应用重建替身用例通过。检查了 Python、Node、uv 的 RepoDigest 与完整 ID、平台及 MySQL 的受管版本和标签冲突。四个 Dockerfile 默认来源和固定摘要保留。替身只能证明命令和输入，无法证明真实 BuildKit 缓存命中、元数据联网或依赖下载行为。 |
| AC4 | 部署和 Windows 套件、语法、双语链接与命令检查结果见下。两组合在各平台按层模拟，包含旧站点、bind、volume、database-only、Prod 和独立部署相关回归。未做真实完整生命周期，需在返工后重跑并补齐上述负例。 |

在 Darwin arm64、Node v22.19.0 的 `platform-world/deployment` 下复跑。以下均退出 0。

```sh
sed -n '/^[0-9a-f]\{64\}  /p' ../plans/ARCH-PW-033*/tasks.md | shasum -a 256 -c -
for f in dev.mjs sources.mjs init-db.mjs lib/{bind,engine,images,prepare}.mjs windows/common.mjs tests/*.test.mjs windows/checks.test.mjs; do node --check "$f" || exit 1; done
export PW006_TEST_DIR="$(pwd)/../../.local/ARCH-PW-033"
node --test tests/*.test.mjs windows/checks.test.mjs
git diff --check
```

109 项中通过 108，失败 0，跳过 1。缺少 pwsh，未运行 Public help and invalid arguments leave the site untouched。另用 `python3 -` 检查部署 README 和 docs 下 dev、install、sources、troubleshooting 共五对双语说明，Markdown 相对文件均存在，node dev.mjs 与 node sources.mjs 命令排序后各对一致，退出 0。两组补充 Node 探针捕获错误并输出观测值，探针自身退出 0，行为判定见两条失败证据。

### 未验与资源

方德 Linux Desktop、原生 Linux、Mac Desktop、Windows Desktop 均仅模拟运行路径。旧 Desktop 4.8、Engine 20.10、Buildx 0.8.2、实际仓库连通性及挂载兼容仍待实测。除本地 Compose 配置解析外仅使用替身，无真实网络下载、Docker 构建、服务启停、建库迁移或现场操作。后续须另获授权才可保留方德现有四镜像执行 check、两次 prepare，再在隔离环境验证冷缓存。新站点首建、健康、登录读库和 stop/up 持久性另验。目标环境可用性未确认。

测试自行移除合成站点，剩余空目录 `.local/ARCH-PW-033/` 供返工复测，任务完成并验收后由协调方核对回收。无其他 QA 临时资源。

## QA2 独立离线复验

**qa_failed**。F-R1-QA1-002 通过，F-R1-QA1-001 原例通过，但 AC2 仍有两种明确的异常会被误判为可切源。交 Development 返工，Human Owner 未终验。

全新上下文复核 [r1 规格](spec.md) 与[第二次交接](tasks.md)。正式工作树 HEAD 仍为 `ab096e22bac019e742fbfe2d9bacdc2f3a0cddef`，改动已整合，未提交。此次 tasks.md SHA-256 为 `72cb10ac9f14646695edd42a660ccd967a551d853bbc3b53ee5ad6141fcedc63`。27 项逐个匹配，含四个未跟踪的实现或测试文件。另核对任务三文件和四个双语索引文件，未见超出 r1 范围的变更。

### F-R1-QA2-001 · AC2 平台不匹配或层大小验证失败后仍改用另一仓库

[lib/prepare.mjs](../../deployment/lib/prepare.mjs) 第 25–28、43–50、73–79、103–112 行。独立运行 `node --input-type=module`，用 `child_process.spawnSync` 替身和 `syncBuiltinESMExports()` 调用真实 `prepare('python-ts','linux/arm64')`。令 cn 无 daemon mirror，原生 default，docker driver running，平台 linux/arm64，Buildx 帮助含 --builder、--load、--progress、--platform，镜像查询为空。每次 pull 返回状态 1，stderr 第一行统一为 `transient timeout on first attempt`，第二行分别为

```text
image with reference docker.m.daocloud.io/library/mysql:8.4.6 was found but does not match the specified platform: wanted linux/arm64, actual: linux/amd64
failed commit on ref "layer-sha256:abc": "layer-sha256:abc" failed size validation: 232 != 231: failed precondition
```

两例均先拉 `docker.m.daocloud.io/library/mysql:8.4.6`，再拉 `mysql:8.4.6`，均只报告 timeout。两种最终错误未匹配 fatal，前面的超时使 registryUnavailable 为真。预期分别报告平台或完整性异常，第一次即停止，无第二次拉取或构建。请仅在能确认失败来自可恢复的仓库访问问题时切源，补测两例及单独超时对照。以上为合成 CLI 输出，未在现场制造故障。

### 复验结果与限制

| 验收项 | 独立证据 |
| --- | --- |
| AC1 | 复核本机端点、身份、子进程 context、查重、登记和挂载路径。另用 Node 替身使 up 缺 --pull 且 create 缺 --no-recreate，Python 已建站 up、switch、rebuild 均通过，C# 三动作均提前拒绝，Python 首建因缺 up --pull 拒绝。F-R1-QA1-002 已修正。 |
| AC2 | 首轮 unexpected digest 原例及 no matching manifest 对照均只拉一次，单独 timeout 允许第二条路径。新增两例仍失败，见上。套件中代理、双源、Hub 超时、401 和固定摘要的元数据回退用例通过。 |
| AC3 | 复核四份 Dockerfile 默认值和摘要、真实 Buildx 参数、仅镜像准备与首次初始化的顺序。四平台两组合和两种来源按层模拟，冷暖缓存、四镜像预热、缺项、冲突标签、错误平台及再次构建用例通过。 |
| AC4 | 语法、离线回归、双语命令与链接和差异检查见下。覆盖旧站点、bind、volume、database-only、Prod 和独立部署的相关路径。AC2 返工后需重新验证。 |

在 Darwin arm64、Node v22.19.0 的 platform-world/deployment 运行以下命令，退出均为 0。

```sh
sed -n '/^[0-9a-f]\{64\}  /p' ../plans/ARCH-PW-033*/tasks.md | shasum -a 256 -c -
for f in dev.mjs sources.mjs init-db.mjs lib/{bind,engine,images,prepare}.mjs windows/common.mjs tests/*.test.mjs windows/checks.test.mjs; do node --check "$f" || exit 1; done
export PW006_TEST_DIR="$(pwd)/../../.local/ARCH-PW-033"
node --test tests/*.test.mjs windows/checks.test.mjs
git diff --check
```

116 项中 115 通过、0 失败、1 跳过。无 pwsh，跳过 Public help and invalid arguments leave the site untouched。另用 `python3 -` 检查部署 README 与 docs/{dev,install,sources,troubleshooting} 五对文档，Markdown 相对文件均存在，逐对比较排序后的 node dev.mjs 和 node sources.mjs 命令一致，退出 0。上述独立 Node 探针捕获异常后打印观测值，退出 0，行为按实际拉取次数及诊断判定。

方德 Linux Desktop、Linux 原生、Mac Desktop、Windows Desktop 均仅模拟，目标可用性未确认。除本地 Compose 配置解析外，Docker 与 HTTPS 使用替身。无网络下载、真实构建、服务启停、建库、迁移或现场操作。旧版本兼容、网络与缓存、建站和持久性仍须按 QA1 所列范围另批实测。

测试自行清理合成站点。仅保留空目录 `.local/ARCH-PW-033/` 供返工复测，任务完成并验收后由协调方核对回收。

## QA3 独立离线复验

**qa_passed**。前两轮三项阻塞均已关闭。结论限 [r1 批准范围](spec.md) 的离线实现与验证，交 Human Owner 最终验收。尚未验收，未确认目标机可部署。

全新上下文独立核对[第三次交接](tasks.md)、正式工作树和未跟踪文件。HEAD 为 `ab096e22bac019e742fbfe2d9bacdc2f3a0cddef`，本轮 tasks.md SHA-256 为 `b7c182771091b382fabe1528f38d4a23c7694d1b2be86dc1fd82203845023e5d`。27 个唯一文件逐项匹配，含新增的两个库和两个测试。另有本任务三文件与四个双语索引，未见超出允许范围的改动。实现已整合到正式工作树，未提交。

### 返工核验

- **F-R1-QA1-001、F-R1-QA2-001 通过。** 独立用 `node --input-type=module` 替换 `child_process.spawnSync`，经 `syncBuiltinESMExports()` 调用真实 `prepare('python-ts','linux/arm64')`。沿用 QA2 的空缓存、无加速和完整 CLI 输入。暂时超时后分别跟 QA1 的 unexpected digest、QA2 的平台不符及层大小校验失败，均只拉一次 DaoCloud MySQL，分别报告完整性、架构、完整性错误，均未构建。未知终态、无匹配清单、拒绝访问、429 和 404 均只拉一次。单独超时与 DNS 失败在 cn 下各允许一次改走 Hub，official 超时仅尝试 Hub。套件另覆盖双流顺序不明和构建元数据超时。
- **F-R1-QA1-002 通过。** 独立替身向 `localEngine({action,pair},call,'linux',{})` 提供缺少 up --pull 和 create --no-recreate 的帮助文本。已有 Python 站点的 up、switch、rebuild 均通过，C# 三项均因缺少 create --no-recreate 提前停止。两组合首建均因缺少 up --pull 提前停止。八个断言均通过。

### 验收结果

| 项目 | 结果与证据 |
| --- | --- |
| AC1 | 通过。核对四种本地端点、Desktop 身份、平台、覆盖变量、Buildx driver 与加载参数。检查 dev、prepare、docker/vacant、bind、证书、init-dev 和收尾的目标传递，直接子进程继承已选 DOCKER_CONTEXT。替身覆盖 default 不可用、同名资源切引擎、错误 builder、旧站点和按操作检查 Compose 参数。 |
| AC2 | 通过。四平台两组合均覆盖 cn、official，另测 Mac 代理与镜像加速、Hub 超时、仓库 401 和依赖 401。核对检查、首建与重建的选源及错误脱敏。可切源的网络终态识别较保守，无法确定时停止并需手工排查。 |
| AC3 | 通过。核对按摘要与完整 ID 验证的 Python、Node、uv，按版本与平台验证的 MySQL，以及冲突标签、缺少索引摘要、冷暖缓存、四镜像预热、部分缺失与重复准备。检查 Buildx 实际参数与镜像加载后核验，准备阶段无建站、建卷或初始化命令。已有站点重建只处理应用。 |
| AC4 | 通过。按层模拟两组合、amd64/arm64、bind/volume 和旧站点。database-only 仍走无 Dev 动作的引擎校验和单独 MySQL 准备。复核 Prod 共享构建与两份独立部署 Compose，保留默认源、预装镜像和原存储约束。四份 Dockerfile 展开空 PW_LIBRARY 后与基线一致。 |

### 命令与边界

Darwin arm64、Node v22.19.0，在 `platform-world/deployment` 复跑 QA2 命令块中的 SHA-256 核验、`node --check` 循环、设置同一 PW006_TEST_DIR 后的 `node --test tests/*.test.mjs windows/checks.test.mjs` 和 `git diff --check`，均退出 0。125 项中 124 通过、0 失败、1 跳过。缺少 pwsh，未运行 Public help and invalid arguments leave the site untouched。上述独立 Node 断言退出 0。`python3 -` 检查 README 和 docs/{dev,install,sources,troubleshooting} 五对双语文档的相对文件链接、逐对排序的 node dev.mjs 和 node sources.mjs 命令，另核对清单唯一性、Dockerfile 默认展开与新增源码空白，均退出 0。

仅本地解析合成 Compose 配置，Docker 运行与 HTTPS 通过替身验证。未联网、拉取、真实构建、启停服务、建库或迁移。方德 Linux Desktop、原生 Linux、Mac Desktop、Windows Desktop 均待实测。旧 Desktop 4.8、Engine 20.10 和 Buildx 0.8.2 的运行能力、挂载、镜像站、真实缓存与依赖下载仍须另批。方德先保留四镜像验证 check 与两次 prepare，冷缓存使用获准的隔离环境。新站首建、三服务健康、登录读库和 stop/up 持久性分别按授权验证。

合成测试资源已由用例自行清理。复核 `.local/ARCH-PW-033/` 为空，留给协调方在任务完成并验收后回收。无其他 QA 临时资源，证据不依赖该目录。

## Human Owner 最终验收

2026-12-28（上海时间），Human Owner 明确验收 ARCH-PW-033 r1，登记为 `owner_accepted`。原文如下。

> 验收通过。我这边手动 push 到 GitHub，再同步到 Gitee，然后我们继续在方德 Linux 上一步一步实测。

本次验收覆盖 r1 实现与离线验证。登记时 27 项交接文件仍与清单一致。GitHub 推送与 Gitee 同步由 Human Owner 手动完成，本记录未确认同步结果。方德 Linux Desktop、原生 Linux、Mac Desktop 和 Windows Desktop 仍待实测，现场步骤和授权边界沿用 QA3 记录。

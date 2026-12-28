Task ID: ARCH-PW-027
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，仅复核本次离线候选
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW Docker Compose 项目分组命名
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

## 实施与交付

按 [已批规格](spec.md#r2-review) r2 实施。正式工作树 HEAD `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，未提交。接手时 deployment 已有 49 条状态，先复制本次涉及的 19 个既有文件。只按工作树前态核对本次增量，不把其他改动计入交付。协调者另同步根 CODE_INDEX.md、PW PLAN 和 plans 索引。

`platform-world/deployment/` 共 20 个文件：

- 新增 `project.mjs`，集中解析 Dev 与单站 Prod 参数，生成本地站点文件，检查新建前资源占用。生成的随机 ID 仍决定库名、TLS、维护镜像与私有卷。组名由既有项目字段传递。
- `dev.mjs`、`init-db.mjs` 区分共组 Dev 与单站应用及其 -db 私有库。两套 Dev 都按同一项目调用，后续不重新命名。核对站点参数、最终 Dev 模型、容器和网络归属。旧随机项目及 .local/pw-dev 继续原入口。
- `database-only.mjs`、`storage.mjs` 在互斥站点内按 bind 或 volume 固定新建名。固定名需要显式模式，管理已有固定库需要完整登记。保留原有 UUID、网络、卷 token、挂载和使用者检查。旧手工卷不接管。
- `dev.test.mjs` 复用合成生命周期、挂载和故障模拟，增加新建参数与冲突检查。文档为 `README`、`storage`、`linux-dev`、`windows`、`python-typescript/README`、`python-javascript/README` 各自的 .md 与 .zh-CN.md，以及两个 Python 目录各自的 .env.prod.example。

## DEV self-check

在正式工作树 platform-world/deployment 运行，Node v22.19.0。最终命令均退出 0。

- `for f in {dev,init-db,database-only,project,storage,dev.test}.mjs; do node --check "$f"; done`，6 项通过。
- `node --test --test-name-pattern='ARCH-PW-027|Dev rejects invalid inputs|ARCH-PW-012|database-only checks the actual|new volumes reject|Mac manual Prod' dev.test.mjs`，最终 9/9。首轮 8/8，补新建模拟时一次 8/9，重复使用 VM 上下文引起 cwd 重声明，改为每次独立上下文后通过。未执行调用 Docker 的测试。
- AC01/02 用合成参数及离线文件验证日常、任务、轮次、拒绝非法输入及两套 Prod 准备文件。模拟两套 Dev 创建至准备文件的调用、原站切换及控制的项目前置校验，独立库 bind 与 volume 的创建、启停、状态、重建和 UUID 登记。静态检查 dev.sh、dev.ps1 原样透传，docker-compose.dev、database-only、database-only.bind/private、bind、bind-case、volume、两套 Dev、两套 Python Prod 和 app-private 引用项目名、数据库网络及挂载字段。未改 YAML、Linux 或 Win11 托管入口及自定义 DBA 栈。
- AC03 模拟旧随机项目、018 同名已登记 bind、固定 volume、模式交叉、重复创建、端口占用、pending、项目及标签占用、无主同名资源、镜像冲突、缺卷、错 token、额外使用者、UUID 或挂载不符。检查边界为模拟调用及静态分支，未执行实际初始化、构建或切换。
- AC04 执行 `git diff --check -- {dev,init-db,database-only,storage,dev.test}.mjs {README,storage,linux-dev,windows}{,.zh-CN}.md python-{typescript,javascript}/{README{,.zh-CN}.md,.env.prod.example}`。另用 `python3 -` 内联 pathlib、re、difflib 和 hashlib 检查 20 文件新增行尾空白、12 份文档 316 处相对链接的文件存在性（不核外链和锚点），生成工作树前后差异和摘要。执行 `shasum -a 256 -c ../../.local/ARCH-PW-027/dev.sha256` 核对 20 文件。

## developer_handoff

请独立复核正式工作树中上述 r2 候选。仓库根 `.local/ARCH-PW-027/dev.patch` 相对 deployment，SHA-256 `0fce17bbfcbaa918d42b8b4cb0ddaa033ba7c1079f66d00071359fc3f6df25fc`。同目录 `dev.sha256` 的 SHA-256 为 `061330dfc7c910b231727070555958fd772b6b38bb1e5d1bc6c96f031e91d31f`。仅离线。未读取真实配置、访问 Docker、网络、数据库或现有实例。未改名、迁移、清理现场、部署或推送。Desktop 显示、三平台实际运行与业务可用性未经验证。裸 Compose 仍须人工核对实际 context、有效名称和资源，多工作树或其他操作方需串行，检查与外部创建间没有 Docker 级原子锁。

临时资源：合成站点目录已由测试 finally 删除。保留 `.local/ARCH-PW-027/before/`、`dev.patch`、`dev.sha256`、`dev.tap` 供独立核对，Owner 验收后由协调者按归属定向回收。未创建容器、卷、网络、分支或工作树。

## r2 第二次 developer_handoff · F-R2-QA1-001

同一正式工作树，未提交。针对 [QA1](checklist.md) 漏检，仅在 project.mjs 的 Dev 新建前按名检查列表和 dev.test.mjs 的冲突断言各追加一次 `project+'_backend_logs'`。两套组合均先查无标签同名卷，冲突阻断后续准备和写入。

部署目录执行 `node --test --test-name-pattern='ARCH-PW-027 reject stopped' dev.test.mjs`，先加断言复现 Missing expected exception（退出 1），修正后 1/1（退出 0）。`node --check project.mjs`、`node --check dev.test.mjs`、`git diff --check -- dev.test.mjs` 和 `shasum -a 256 -c ../../.local/ARCH-PW-027/dev2.sha256` 均退出 0。用 python3 内联 difflib 和 hashlib 重算增量，`diff` 两轮补丁仅上述两行不同（退出 1）。其余复用首轮证据，限制不变。

请 fresh-context QA2 使用 `.local/ARCH-PW-027/dev2.patch`（SHA-256 `d18a89ffed5e6c08619704d5288bd7b71bceac06009f027a8e4005db54dad31f`）和 `dev2.sha256`（SHA-256 `bbcfd7dd2ea93ca05d861466c0f6f9caac5ef790d8a0c7915bb1e98f465865a6`）。首轮证据原样保留，新增上述两文件和 dev2-red.tap、dev2.tap 供复核，Owner 验收后随原证据定向回收。未产生其他临时资源。

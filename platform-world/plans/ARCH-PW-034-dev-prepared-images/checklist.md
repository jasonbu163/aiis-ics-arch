Task ID: ARCH-PW-034
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已验收 ARCH-PW-034 r1 离线交付，将手动推送 GitHub、同步 Gitee，随后逐步进行方德 Linux 实测。实机结果待验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python + TS Docker Dev 首建复用应用镜像与可选构建参数
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 批准范围 → Development → fresh-context Verification → Human Owner 最终验收

## QA1 结论

2026-12-28 上海时间，独立 Verification 在 fresh context 对 [已批准的 r1](spec.md) 和 [Development 交接](tasks.md) 离线复核。**qa_failed**。两项 AC1 负例可重复绕过检查，阻断本轮验收。未改实现、测试、规格、交接或索引。Human Owner 最终验收待定。

正式工作树 HEAD 为 `db364983dc9e489420823a6ed0533b99afbe5f9e`，实现已整合、未提交。spec SHA-256 为 `5c485c1d65e2b7dd42e8394091b010c76808f230ee92049246d47aa2ccfcf33f`，tasks SHA-256 为 `2a07daf019f4c9e3b52fa1442037c0c7e0a1236c23d0c9e24d9460ab04014494`。两次核对交接清单 23 个文件全部匹配。已审查 Git diff、未跟踪的 prepared 模块及测试、双语索引、Dockerfile、忽略规则、Compose、启动器与既有日志。未发现范围外实现改动。

## 阻断项

1. **F-001 / AC1.4–5，初始化后没有复核已登记的 MySQL 容器。** 在 [CLI 替身](../../deployment/tests/prepared.test.mjs) 中，子进程 `init-dev` 成功返回后、父进程写 ready 前，将同名 MySQL 的容器 ID 和 Image 换掉，保留标签和项目名。预期停止、保留初始化证据且不启动应用。实测无异常，ready 已写，后端处于 running、healthy。[dev.mjs](../../deployment/dev.mjs) 第 424–425 行在写 ready 前调用 guard，[guardPrepared](../../deployment/lib/prepared.mjs) 第 140–150 行只检查引擎和镜像标签。第 387–404、449 行应用启动前后只检查本次传入的 backend、frontend。要求在明确的阶段交界处复核原 MySQL 容器身份和实际镜像，确认漂移后停止，不清理原数据。
2. **F-002 / AC1.2–3，不兼容的基础版本通过镜像检查。** 分别给维护、Python Dev 镜像的 Config.Env 提供 `PYTHON_VERSION=3.10.9`，另一次给 TS Dev 提供 `NODE_VERSION=18.20.0`。每次仅改一个角色，候选与所选完整 ID 一致，入口、工作目录及文件清单均匹配。三次均返回复用成功，预期预检失败。版本分别与指定 Python 3.11、Node 22 基础镜像及项目要求冲突。[prepared.mjs](../../deployment/lib/prepared.mjs) 第 19–24、100–135 行约束了 Git 配方摘要、命令、部分配置和输入文件，工具探针只判断可执行文件存在。需拒绝与所选配方冲突的实际版本，并继续支持旧成品的原始回执及无基础层标签的场景。

在 `platform-world/deployment/tests` 以 stdin 扩展现有替身，未写测试文件。以下复现命令退出 1，原有 4 项通过，新增 4 项全部失败。版本用例报 `Missing expected exception.`，替换用例记录 `undefined true` 和后端 running、healthy。替身模拟不同的被选镜像或容器，不主张现场镜像已有上述问题。

```sh
(
  sed -e "s/if (child.exitCode) throw Error(failed)/if (child.exitCode) throw Error(failed); if(fault==='swapAfterInit') Object.assign(nodes.get(dbName),{Id:'different-container', Image:'sha256:'+'f'.repeat(64)})/" \
      -e '/^for (const modern of /,$d' prepared.test.mjs
  cat <<'NODE'
for (const role of roles) test('QA incompatible version '+role,t=>{
  mockGit(t)
  const f=inventory()
  f.images.get(prefix+':'+role).Config.Env=role==='typescript'?['NODE_VERSION=18.20.0']:['PYTHON_VERSION=3.10.9']
  assert.throws(()=>prepared.reuseImages(platform,record,f.query,fixture))
})
test('QA MySQL replacement after init must block ready and app startup',t=>{
  const f=lifecycle(t,'swapAfterInit')
  let error
  try{f.start()}catch(e){error=e}
  console.log(String(error),fs.existsSync(join(f.site,'ready')),f.nodes.get(project+'-backend-1')?.State)
  assert(error)
})
NODE
) | node --input-type=module
```

## 其余验证与证据

环境为 Darwin arm64、Node v22.19.0、zsh。以下从 `platform-world/deployment` 执行，均退出 0。

```sh
git status --short
git rev-parse HEAD
git diff --check
shasum -a 256 ../plans/ARCH-PW-034*/{spec,tasks}.md
grep -E '^[0-9a-f]{64}  ' ../plans/ARCH-PW-034*/tasks.md | shasum -a 256 -c
export PW006_TEST_DIR="$(cd ../../.local/ARCH-PW-034 && pwd)"
for f in *.mjs lib/*.mjs windows/*.mjs tests/*.test.mjs; do node --check "$f" || exit 1; done
node --test tests/*.test.mjs windows/checks.test.mjs
node --input-type=module -e "import {manifests} from './lib/prepared.mjs'; console.log(Object.values(manifests('db364983dc9e489420823a6ed0533b99afbe5f9e')).map(s=>Object.keys(s).length))"
```

- **AC1，部分通过。** 全量回归 141 项，140 通过，0 失败，1 跳过。缺少 pwsh，Windows 的 Public help and invalid arguments 未实跑。sh、PowerShell 转发入口已读。开关范围、重复及缺项、错误回执、标签冲突、架构、入口、锁、增删改、暂存、拒绝非祖先、MySQL 缺失、引擎及标签变化、迁移失败保全均有对应离线检查。真实 Git 对照的三份清单分别为 487、2、3 项。部署和下载配方升级可接受。维护按 COPY 和排除规则核对，Dev 镜像单独核对依赖层。
- **AC1 / AC4，方德正例。** 在 tests 下使用 `python3 -` 将 prepared.test.mjs 中生命周期替身经管道传给 `node --input-type=module`，读取 spec 的四项原始回执和候选前缀，使用正式工作树及真实只读 Git 命令。按 `git ls-tree -rz --name-only` 与 COPY、忽略规则独立选取文件并计算散列，模拟 inspect 和隔离探针响应。此前夹具调整中遇到残留 mockGit 用例和 NUL 分隔符转义错误，排除无关用例并使用字符码 0 切分后，bind、volume 两项均退出 0。三角色 ID 与维护登记、两应用容器对应，MySQL 使用模拟 ID。三次隔离探针，未观察到 Buildx、build、pull 或依赖下载命令。一次 schema、一次 bootstrap，重复 create 被拒，stop/up 复用。未检查现场镜像字节或执行容器内程序。
- **AC2 / AC3，离线通过。** 核对构建命令、混合源、默认选择、补建、重建、失败恢复和敏感信息处理。另用 `node --input-type=module` 检查 cn/official 默认三角色无新增参数、四个数值变量各 7 个非法输入，退出 0。host 限显式 Python + TS Dev Buildx。npm 与 pnpm 共享选源，并发与超时仅用于 pnpm install。未做实际网络和包下载试验。
- **AC4，回归和文档。** 另以 `node --input-type=module` 检查 Mac、Win11、Linux Desktop、原生 Linux 的 amd64/arm64 与两套默认 create、Python + TS 复用 create，共 24 个引擎与 Compose 参数组合，退出 0。旧站、database-only、Prod、独立部署沿用全量套件及静态核对。以 `python3 -` 检查部署 README 与四组双语手册，265 个相对链接路径、方德锚点和双语 dev/sources 命令一致，三份 Dockerfile 共 7 条 RUN 经 `sh -n -c` 通过，退出 0。AC4 所需负例的失败见上。

## 交接与限制

交回 Development 修复两项失败并补回归，保留本轮历史，再按同一批准范围交接新的独立验证。目标机尚未确认可用。未联网、未进行 Docker 实际构建或容器启停、写库、迁移、现场操作、Git 提交或推送。真实方德和其他平台的镜像、引擎、网络、TLS、数据与服务效果须另批实测。

临时资源由测试自动回收，复查无残留夹具。保留 Development 的 `.local/ARCH-PW-034/{pre.log,suite.log}` 供返工和复核，待验收且不再依赖后由主会话定向清理。无新增保留资源。

## QA2 结论

2026-12-28 上海时间，fresh-context Verification 独立复验 [ARCH-PW-034 r1](spec.md) 第二次 [developer_handoff](tasks.md)。**qa_failed**。F-001 关闭。F-002 已拒绝 QA1 的三项错误主版本样本，仍漏检项目明示的 Node 最低版本，阻断 AC1.3 和 AC4 负例验收。交回 Development，Human Owner 最终验收待定。

正式工作树已整合，未提交。基线和 spec 摘要同 QA1。第二轮 tasks SHA-256 为 `35cd54a40dac74eec223095f8aa5ac554e9ca037856cd283fc081564dcabced5`，QA1 原 checklist 为 `881f901a089d66e3cfcb0889b052f80f69dfeb5a651060b81568e729b58fbc02`。验证前后核对交接清单 23 项全部匹配。复核已跟踪差异、未跟踪模块及测试、双语索引、旧新配方、COPY 和忽略规则、Compose、启动器和 Development 六份日志。未见越界实现差异。Verification 仅更新本文件。

### 阻断项 F-002 续

[原提交与工作树的 package.json](../../frontend-typescript/package.json) 第 7 行均要求 `node >=22.19.0`。[prepared.mjs](../../deployment/lib/prepared.mjs) 第 127–129 行接受所有 22.x.y，且第 103 行实际解释器探针仅匹配 `v22.*`。用 Git 实际基线、工作树、方德原回执及镜像替身，将 TS 的版本元数据和模拟解释器同时设为 22.18.0。原探针版本分支由 sh 执行，退出 0，三角色全通过并返回 MySQL ID。预期预检拒绝。再分别只改元数据或只改解释器也均被接受。此为合成负例，未断言现场成品使用 22.18.0。

在 `platform-world/deployment/tests` 最小复现如下，退出 1，原有 4 项通过，新增 2 项均报 `Missing expected exception.`。需在预检中兼顾镜像配方和项目最低版本，覆盖元数据冲突及实际解释器冲突，保留符合要求的旧镜像。

```sh
(
  sed '/^for (const modern of /,$d' prepared.test.mjs
  cat <<'NODE'
for(const [metadata,actual] of [['22.18.0','22.19.0'],['22.19.0','22.18.0']]) {
  test('Node metadata '+metadata+' actual '+actual,t=>{
    mockGit(t)
    const f=inventory()
    f.images.get(prefix+':typescript').Config.Env=['NODE_VERSION='+metadata]
    assert.throws(()=>prepared.reuseImages(platform,record,a=>{
      if (a[0]==='run' && a.includes(record.ids[2])) {
        const script=a[a.indexOf('-ec')+1].split('; test -x')[0]
        cp.execFileSync('sh',['-ec','node() { echo v'+actual+'; }; '+script])
      }
      return f.query(a)
    },fixture))
  })
}
NODE
) | node --input-type=module
```

### QA2 其余验证

Darwin arm64、Node v22.19.0、zsh。重跑 QA1「其余验证与证据」所列完整命令组，均退出 0。脚本语法通过，部署全套 156 项中 155 通过、0 失败、1 跳过。缺少 pwsh，Windows Public help and invalid arguments 未运行。另从 tests 目录用 `awk` 提取 QA1 首段 sh 复现块交给 `sh`，退出 0，8 项通过。辅助验证均通过 stdin 在内存扩展替身，未改测试或配置。

- **AC1 / F-001 通过。** 核实首次创建后固定 MySQL 容器 ID，init-dev 子进程沿用该 ID，关键阶段复核实际 Image、运行和健康状态，授权回收保留。全套覆盖启动、迁移、账号初始化、子进程返回和应用创建、启动六阶段分别更换 ID 或 Image 的 12 个负例。ready 前出现替换时停止且不写 ready，之后出现替换时停止并保留既有证据。预检前失败不建站，初始化后失败不自动重试。
- **AC1 / AC4 方德离线正例通过。** 从 tests 目录用 `python3 - | node --input-type=module` 复用生命周期替身，改用 spec 原回执、原前缀及真实只读 Git。独立按 `git ls-tree -rz --name-only` 与 COPY、忽略规则枚举文件并计算哈希，维护、Python、TS 分别为 487、2、3 项。模拟 Linux Desktop amd64，默认 bind、显式 volume 各有 331 次首建 CLI 调用。确认三次隔离探针、原三角色完整 ID 对应、无 Buildx/build/pull 或安装下载指令、一次迁移和一次初始化、ready、重复 create 拒绝及 stop/up 复用。合并运行的两项正例通过，另加上述 22.18.0 双冲突负例失败，命令合计退出 1。其他开关、来源回执、输入漂移、角色冲突、替换、缺失和保全负例沿用全套回归。
- **AC2 / AC3 与默认部署离线回归通过。** `node --input-type=module` 另核对四类宿主引擎、amd64/arm64、两套默认 create 和 Python + TS 复用 create 共 24 组引擎与 Compose 参数，cn/official 默认和混合源、host 各角色参数，退出 0。非法值、无选项、准备、补建、重建、失败诊断、旧站、database-only、Prod、独立部署按全套替身和静态审查验证。未见默认部署路径回归。
- **AC4 文档通过。** 在部署目录用 `python3 -` 检查 README 和 dev、install、sources、troubleshooting 五对文档，265 个相对链接路径、方德锚点和双语命令匹配，三份 Dockerfile 共 7 条 RUN 经 `sh -n -c` 通过，退出 0。

### QA2 交接与限制

按同一 r1 交回 Development，修复 F-002 剩余边界后再次交接 fresh-context Verification。目标机可用性待另批验证。未联网、未真实构建、拉取或启停容器、写库、迁移、接入现场、提交或推送。离线结果不能证明现场镜像内容、真实解释器、引擎能力、TLS、服务健康或数据持久性。

测试夹具已自动回收。复核仅保留 Development 的 `.local/ARCH-PW-034/{pre.log,suite.log,qa1-red.log,qa1-green.log,qa1-repro.log,qa1-suite.log}` 供回修和复核，待验收且证据不再依赖后由主会话定向清理。QA2 无新增保留资源。

## QA3 结论

2026-12-28 上海时间，fresh-context Verification 对 [ARCH-PW-034 r1](spec.md) 第三次 [developer_handoff](tasks.md) 独立离线验证，**qa_passed**。F-001 保持关闭，F-002 关闭，未发现新的离线阻断项。交 Human Owner 最终验收，尚未记录最终接受或现场授权。

正式工作树已整合，未提交。HEAD 为 `db364983dc9e489420823a6ed0533b99afbe5f9e`，spec 摘要同 QA1，第三次 tasks SHA-256 为 `59a2117777442d57f6467bed2aacbf7e5b7b4f8ddbe05af86677fc808657f914`，QA2 原清单为 `a75ad8a4625ec9e80dad86288af6ced35af8ab0df80b0d5300edbd5564061e22`。核对工作树差异、未跟踪的模块和测试、双语索引、三份配方与忽略规则、Compose 组合、启动器和 Development 的 11 份日志。交接清单 23 项全部匹配，范围符合 r1。QA3 仅修改本文件。

### 离线验收证据

Darwin arm64、Node v22.19.0、zsh。在 `platform-world/deployment` 重跑 QA1「其余验证与证据」的完整命令组，另运行 `sh -n dev.sh`、`node dev.mjs`、`node sources.mjs`、`node init-db.mjs`，均退出 0。三个无参数入口只输出帮助。全套 `node --test tests/*.test.mjs windows/checks.test.mjs` 共 158 项，157 通过、0 失败、1 跳过。未安装 pwsh，Windows Public help and invalid arguments 未实跑，已核对 PowerShell 参数转发。Compose 仅本地解析测试模型，其余引擎、网络与数据库调用使用替身。

- **AC1.1–3 通过，F-002 关闭。** 从 tests 目录用 `awk` 提取本清单第 1、3 个 sh 代码块分别交给 `sh`，均退出 0，分别 8 项、6 项通过。另以原回执在宿主 sh 执行真实 Node 版本判定分支，模拟版本输出。元数据单独为 22.18.0、解释器单独为 22.18.0、两者均为 22.18.0，均被拒绝。两者均为 22.19.0 及无版本元数据且解释器为 22.20.0 均通过。全套另覆盖 uv 0.7.8、pnpm 11.11.0 安装信息与命令指向、错误主版本、缺项、重复或错配 ID、开关限制、架构与入口、原提交、配方、锁、维护 COPY 增删改和暂存变化、等价源替换。三份实际 Git 输入清单为 487、2、3 项。
- **AC1.4–5 与 AC4 方德模拟通过，F-001 保持关闭。** 从 tests 目录通过 `python3 - | node --input-type=module` 在内存中扩展 [生命周期替身](../../deployment/tests/prepared.test.mjs)，使用 spec 四项原值和原候选前缀，按原目录、cn、linux/amd64 校验标签。实际调用本地 Git，独立按原提交 COPY、忽略规则和 `git ls-tree -rz --name-only` 枚举输入，以工作树文件散列模拟镜像内容。两组正例连同上述五组版本用例共 7 项通过，退出 0。默认 bind 和显式 volume 各记录 331 次首建 CLI 调用。三次隔离探针的 ID 顺序、维护登记和两个应用容器的 Image 均与回执对应。未触发 Buildx、构建、拉取或依赖安装。各一次 schema、bootstrap，核对 ready、重复 create 拒绝、stop/up 复用及运行配置未写入回执或新增选项。全套另覆盖 MySQL 缺失、引擎与标签漂移、冲突、初始化中断保全，以及六阶段分别替换 MySQL 容器 ID 或 Image 的 12 项负例。未见错误目标继续初始化或失败后自动重试。
- **AC2、AC3 与默认回归通过。** 以 `node --input-type=module` 和引擎替身核对 Mac、Win11、Linux 原生和 Linux Desktop，amd64/arm64，两套默认 create 和 Python + TS 复用 create 共 24 组，另核对 cn、official 默认和显式 host、混合源与三角色下载参数，退出 0。全套及代码审查覆盖无选项、非法值、补建、重建、失败恢复与脱敏、旧站、两种存储、database-only、Prod 及独立部署。未见默认流程回归。
- **AC4 文档与静态检查通过。** 从部署目录运行 `python3 -` 检查部署 README、dev、install、sources、troubleshooting 五对文档，265 个相对链接路径可解析，方德锚点和双语 dev、sources 命令匹配。三份 Dockerfile 的 7 条 RUN 用 `sh -n -c` 校验，均退出 0。`git diff --check` 退出 0。

### QA3 交接与限制

本次只验证离线路径。方德原回执用于选择模拟镜像，无法据此证明现场镜像字节、旧 Desktop 与 Alpine 工具能力、网络可达性、服务健康、登录读库或重启后的数据持久性。未联网、未真实构建、拉取或启停容器、写库、迁移、接入现场、提交或推送。目标机可用性未确认。方德真实首建和其他平台实测须按 spec 另批，操作期间应保持工作树、标签、引擎和容器不被并发替换。

QA3 夹具已自动回收，无新增保留资源。复核 `.local/ARCH-PW-034/` 仅保留 Development 的 `pre.log`、`suite.log`、`qa1-{red,green,repro,suite}.log` 和 `qa2-{red,green,repro,dash,suite}.log`，供终验复核。验收且证据不再依赖后由主会话定向清理。无新增 Docker 或数据库资源。

## Human Owner 最终验收

2026-12-28 上海时间，Human Owner 在 QA3 通过后明确接受 ARCH-PW-034 r1 本次离线交付，登记为 `owner_accepted`。原文如下。

> 验收通过。我这边手动 push 到 GitHub，再同步到 Gitee，然后我们继续在方德 Linux 上一步一步实测，直接复用之前构建好的三个镜像。

验收时 QA3 清单 SHA-256 为 `26b496ec2f6d13d506afdac3cfc2b58ccccbb2b63cee22e1422454a4c289ba49`，第三次交接的 23 个文件摘要仍全部匹配。GitHub 推送和 Gitee 同步由 Human Owner 手动执行，本记录未确认已完成。方德 Linux 后续按原可信回执逐步验证三个既有镜像的复用。真实首建、服务健康、登录读库、stop/up 数据持久性及其他平台实测仍待验证。索引同步与日志清理由主会话负责。

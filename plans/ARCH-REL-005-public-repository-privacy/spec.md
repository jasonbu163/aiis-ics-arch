Task ID: ARCH-REL-005
Revision: r4
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-REL-005 r4 D。Development 整理一次同步候选，fresh-context Verification 轻量复核 AC10–12，由总控按批准范围一次提交、快进推送及只读核验。尚未终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 保留本地开发成果，同步剩余可公开源码和文档
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文 D 段及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-004, ARCH-REL-006

# D 段 · 同步剩余可公开成果

2026-12-24，来源会话 `01a2a6ac-c0a8-7253-a42a-cba09aaec5ad`。据总控核对，Human Owner 已明确授权本次本地整合、提交与 GitHub 推送，原话如下。

> 好的，你直接同步到总进度会话，保留本地全部开发成果，排除敏感文件，把剩余可公开的源码和文档统一提交推送到 GitHub，确保本地和远端一致。

**目标**　仅同步 `jasonbu163/aiis-ics-arch` 的 `main`。本地开发基点 H 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，远端基点 P 为 [REL-006 B2](../ARCH-REL-006-unified-packaging-and-release-draft/spec.md) 的 `c64ada5b934ca852019cbecf43d285ff47c8bdb0`。保留 P 的全部成果，包括统一手动入口。以本地 main、远端 main 同一提交和公开文件一致为目标。私有、待核与后续并行改动仍在本地，工作树不必为空。

## 一次整合与验收

1. **R10 / AC10 · 清点和保全。** Development 核对 H、P、祖先关系、仓库及唯一推送地址。冻结当次 Git 可见的已暂存、未暂存、删除及未跟踪路径与摘要，以实数为准，约 190 项仅为参考。记录索引与可恢复的本地差异，保护忽略项、真实环境和其他会话成果。按“P 已含、本次公开、仅本地保留”逐项对账，混合文件按差异段说明。将 P 对 H 的新增和改动反向核入，尤其保留 `Acquisition/Endpoint.cs` 的两处管理员限制，并逐段合入其余可公开变更。无法无损整合的冲突保留两侧，停止受影响路径。
2. **R11 / AC11 · 仅取可公开部分。** 复用 [C 段清单](tasks.md) 和 REL-006 的历史处置结论，重审此前暂缓的增量。保留既往个人路径的历史，通用库结构可公开。提交范围仅含已有、来源可核的公开源码、必需配套和文档。验证依赖、锁、链接、文件模式及新增内容和提交元数据。排除真实凭据、客户材料、现场地址、私有配置、个人信息增量、内部证据、原始日志、产物、来源或许可不明资料及会引入额外 Actions 的入口。不得以删本地原件、公开整份混合记录或覆盖 P 消解冲突。疑点只报类别和数量，不试用凭据。排除后依赖不闭合时同组保留本地。
3. **R12 / AC12 · 一次推送。** 按 project-governance、aiis 和 project-tooling，Development 在 `.local/ARCH-REL-005/` 准备可核对的候选及排除清单，总控以 P 为父生成本地候选，按明确路径暂存。fresh-context Verification 只对该候选做一次轻量独立复核，核对完整树、公开边界、重叠差异、依赖和恢复依据，不重复产品或打包 QA。通过后总控核实候选、原开发树与远端未漂移，再无损整合本地 main 并仅快进推送该提交到 `refs/heads/main` 一次。禁附带标签、强推、整树暂存、破坏性重置、清理或改写历史。推送失败、结果不明或基点变化时先只读核实，保留候选和本地成果，不自动重推。
4. **推后只读核验。** 比对本地 main、远端 main、已审候选完整 SHA 与公开文件，核对原有私有和待核项仍可恢复、维护线与标签未动，报告实际提交数、同步与排除数量、残留差异及原因。仅按真实结果交 Owner 终验。未推送时明确说明，不提前清退唯一副本。

本次不开发新功能，不改 GitHub 配置、不额外触发 Actions，不操作 tag、Release、部署、数据库或设备。[REL-006 B3](../ARCH-REL-006-unified-packaging-and-release-draft/spec.md) 单独管理，不更换其已授权的 P 或混用构建证据。各角色仅更新所属任务记录，主会话同步索引。内部任务记录不纳入公开增量。验收并核实整合和证据后只清退本任务无依赖的临时材料。

**r4 D 批准记录**　Human Owner 已明确确认内部任务证据及会额外启用 SMA 旧工作流的文件保留在本地，其他经核实可公开的源码和文档一次提交并快进推送，保留全部本地原件。批准原话如下。

> 批准 r4 D，按上述范围一次同步

**r4 D 本地分叉补充授权**　据总控核对，2026-12-24 14:36（上海时间）正式开发目录在 H 上新增本地提交 `aae3238feb502995999275dd554610d112da41d0`，整笔 190 项含内部证据和旧 SMA 工作流，远端仍为 P。总控向 Human Owner 确认如下。

> 是否批准 r4 D 补充处置，将原本地提交完整留在仅本地的 backup/rel005-aae3238，从远端基线另建本地 main 并同步公开部分，私有原件仍保留在工作目录？不会改写任何提交或强推。

Human Owner 明确回复如下。

> 批准，原提交完整保留在本地备份分支，继续同步

仅本次按上述决定处理该分叉。总控先确认仅本地的 `backup/rel005-aae3238` 完整指向上述原提交并保全其后工作目录变更，再从 P 另建本地 main。仅在 P 上提交已核实的公开差异，私有原件保留在工作目录，不得把原本地提交合入公开历史、推送原提交或备份分支。复核公开候选不含该祖先，仍只允许一次正常快进推送 main。不得改写任何提交或强推。其他授权边界不变。

## r3 C 原文归档

下方标记后至末尾含 r2、r1，SHA-256 为 `2525358ad132eb9501bec39a3ed12816f6ad890fe470ed9f6d9c9db7157c34a4`。
<!-- ARCH-REL-005-r3-original -->
Task ID: ARCH-REL-005
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-REL-005 r3 C，交 Development 按 R7–R9 离线整理八包试跑的首次推送范围与阻塞并自检，交接后由 fresh-context Verification 复核 AC07–09。未授权 Git 写入、GitHub 操作或实际试跑。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 公开仓库隐私整改与首次候选推送前的本地范围核对
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文 C3 及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-001, ARCH-REL-003, ARCH-REL-004, ARCH-REL-006

# C 段 · 首次推送前还缺什么

**建议以八包手动试跑为目标，按最少依赖集规划一次 main 推送。** 本地先拆清源码、打包材料和手动入口的提交顺序。三条防误提交规则可独立成提交，随同一批推送。只推规则是可选的最小边界，无法启动试包。B 的文档和无关改动留待后续。C 仅出清单，不实际提交。

## C1 · 基线及历史风险

“首次”指本轮候选。[REL-001](../ARCH-REL-001-source-release-1.0.0/tasks.md)已有版本发布记录。2026-12-24 总控本地快照中，`main` 和本地缓存的 `origin/main` 同在 `fb549857`，领先、落后均为 0。`v1.0.0..HEAD` 的 41 个提交是 [REL-004](../ARCH-REL-004-repository-release-readiness/tasks.md) 的审查区间，不能当作待推数量。暂存 0，已修改 105，未跟踪 85。远端当前指向、可见性与既往暴露情况未知。

Git 提交保留完整树和父提交。即使只加三条规则，新提交中仍能读到基线原文。若远端已有相同基线，原文可能已在上游。若远端缺少部分祖先，推送还可能使此前不可达的内容可见。沿用 A 的 411 份文件、97 个历史独有对象和 500 个跳过项边界，结合 [B 的候选限制](tasks.md)判断，不宣称已泄露或已清除。默认保留历史、维护线与 `v1.0.0`，不建第二仓。

## C2 · 批准后仅交付本地决策表

**R7 · 对齐当前清单。** Development 在本任务 `tasks.md` 记录本地基点、索引、差异及未跟踪路径快照。复用 REL-004 路径表，加减变化项，按“建议纳入本批、排除本批、待核”互斥归组，合计与当次状态一致。可用原组加明确例外，无需重抄 190 行。敏感路径只记类别与数量。混合文件区分具体段落、归属及依赖，拆不开则暂缓。

| 顺序 | 本地核对与建议 |
| --- | --- |
| 1 · 最小提交 | 对照 A 确认根 `.gitignore` 仅有三条 Windows 规则，两个公开样例仍可跟踪。若夹杂其他改动，只标明可分离差异。禁止顺带纳入角色记录、工作流或配置。 |
| 2 · 可选文档 | 按 B 的 10 份摘要核对是否漂移。仅双语摘录可单独提审，摘录目前在内部记录中，不能整份带入。全文待确认接收端依赖、地址、身份、夹具及许可。D/M/I/R 组的 CHANGELOG、ROADMAP、导航、索引与验收记录分开处理，核对未跟踪目标和本机专属链接。 |
| 3 · 试包源码 | 复核 F/B/N/Z/C/W/P 组中 C# 入口及公共接口、JS 选择器、Windows 脚本与锁、容器配置、运维脚本及测试的共同依赖。区分构建必需、运行验证缺口与无关改动。列明 BE-028 QA2 错误次序差异、PW-006 C 实测缺口各影响什么，不据此阻断独立规则提交。 |
| 4 · 工作流单列 | `.github` 8 项拟稿时均未跟踪。SMA 独立手动工作流及两脚本共 3 项，进入默认分支会引入独立入口，首批排除。统一打包模板和四份 Python 文件共 5 项，模板在 workflows 外，尚未启用。不得把两个入口混为一组。 |

例如，拟稿时 `platform-world/backend-csharp/` 下的 `Dockerfile`、`packages.win-x64.lock`、`scripts/package-windows.ps1` 和 `platform-world/deployment/` 下的 windows-csharp 双语说明、`windows-csharp/runtime.example.json` 均未跟踪。只推 `.github` 会缺少 C# 镜像和 Windows 包的必要材料。

**R8 · 给出可复核的提交顺序。** 每个建议提交列父基线、相对路径或明确差异段、预期结果摘要、前置依赖、排除项及停止条件。在内存按基线叠加候选差异，仅核对相关链接、入口、锁文件与直接依赖，避免依赖未选中的本机文件。对 [REL-006](../ARCH-REL-006-unified-packaging-and-release-draft/spec.md) 分列 JS/TS 静态包 2、C# 含 JS 的 Windows 包 1、Python/C# 镜像 2、SMA 三平台包 3，标注各自缺失源码、工具或验证证据。不得用本地模板验证代替托管结果。

**R9 · 给 Owner 一张决定表。** 分列“八包试跑最少依赖集”和“仅规则备选”。每条写明本地是否具备条件、最少补救项、责任方和解除证据。请 Owner 确认目标仓库及受众、候选边界、历史个人信息及未查材料的处置。若目标扩大可见范围、基线或祖先不符、存在未排除的真实凭据或客户材料、候选缺依赖，暂停受影响路径。疑似凭据禁止试用，交授权方核实、必要时撤销或轮换。历史风险无法接受时先暂停，不自动清史。无可推候选也须交付具体原因及下一项可执行措施。

## C3 · 验收与后续顺序

- **AC07** 路径合计可复算，无重复或遗漏，逐组列出八包候选和规则备选的精确文件或差异段，缺失或不可拆项写明对应包、缺口及解除依据。区分本地缓存、远端未知、增量、完整提交树及祖先。
- **AC08** 逐包复核源码、打包入口及直接依赖能否从拟选差异和基线取得，缺项须可定位。核对两种工作流的边界，抽查一处混合文件和一个未跟踪依赖。仅检查规则不满足验收。阻塞有最少补救项即可完成评审，不能据此放行推送。
- **AC09** 核对决定表、前后状态和归档摘要。只复验本阶段增量，不重跑全仓扫描、历史审查、产品 QA 或构建。发生漂移只重核受影响项，范围变化交 PM 新修订。

按 `project-governance`、`aiis` 和 STD 执行。批准后仅 Development 更新本任务 `tasks.md`，交接后 fresh-context Verification 仅更新 `checklist.md`，再交 Human Owner 终验。保留旧记录，回退仅撤销本轮记录增量。主会话同步索引。仅离线只读 Git 查询，关闭自动取回与可选锁。禁止读取私有内容、写 Git、联网、操作 GitHub、打包部署或接触运行环境。

**C 结束后另行授权的顺序**

1. 只读核实远端身份、可见性、默认分支、实际 refs 与保护规则。确认与本地预期相符且风险已处置。若 Owner 另选仅规则备选，可按批准范围手工提交并推 main，无需等待八包验证。
2. 试包路线按 REL-006 B 另批联网核对 Action、固定完整 SHA、确认兼容性、费用和保留期，再准备仅手动触发的入口。由 Owner 按获批范围手工暂存、核对、分批提交依赖与入口，一次推 main，指定提交手动试包并核验八包。
3. REL-006 B 通过后，C 另批正式触发与草稿。具体版本另审，Owner 手工快进维护线并推新 tag。D 逐版审批公开。以上均未获本规格授权。

**修订记录**　2026-12-24（上海时间），[r2 B 已终验并清退](checklist.md)。Human Owner 在总控会话批准 r3 C，范围未变。批准原话如下。

> 好的，批准 ARCH-REL-005 r3 C，按 STD 实施，以八包自动打包试跑为目标，整理首次推送范围和剩余阻塞，不改写 Git 历史，暂不操作 GitHub，不要过度 QA。

## r2 B 原文归档

下方标记行后至文件末尾为含 r1 的 r2 原文，SHA-256 为 `499d9e5c8fdc3b15f127ae10a29109800e08e3bc6a90191d0ccdbcdd0138e669`。
<!-- ARCH-REL-005-r2-original -->
Task ID: ARCH-REL-005
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-REL-005 r2 B，交 Development 按 R4–R6 实施并自检，交接后由 fresh-context Verification 复验 AC04–06。r1 A 已终验。C、GitHub 和 Tag 操作均未批准。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 公开仓库隐私整改，B 段限定 Field Flow 文档脱敏与公开候选核对
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文 B 段验收及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-001, ARCH-REL-004, ARCH-REL-006

# B 段 · 当前树文档脱敏与公开候选

**已批准 ARCH-REL-005 r2 B，仅改 10 份 Field Flow 文档中的 14 处本机路径，交付一段可独立使用的双语摘录和候选依赖清单。** 本轮能让读者从自己的仓库根目录照着指南操作。旧证据、代码、历史与整树公开风险仍保留。

## B1 · 为什么选这 10 份

2026-12-24（上海时间），[r1 A 已终验并清退](checklist.md)。按 [REL-004](../ARCH-REL-004-repository-release-readiness/checklist.md) 的完整本机目录前缀，在当前工作树 AW、PW、根 plans 和 docs 的已跟踪 Markdown 中定点核对，命中 200 份。

| 份数 | 材料 | B 段决定 |
| ---: | --- | --- |
| 10 | 下表 5 对 Field Flow 用户、案例、构建说明 | 原位脱敏，仅改指定位置 |
| 187 | 根 plans 92、AW 任务目录 81、PW 任务目录 14 | 全部留原位，不改任务事实、签收、附件或摘要 |
| 3 | DS 的 `docs/user-guide/images/README` 双语原件索引，以及根 `docs/AIIS_DS_Detailed_Design.md` 外部来源记录 | 保留溯源信息，不纳入公开候选，不读取原始档案 |

这是 Markdown 子集，不能据此宣称已复核当时 411 份跟踪文本的全部格式。另见 DS 的 `collect_evidence.py`、`run_validation.py` 和 PW 的 `test_mapping_business_api.py` 也有同类命中，脚本、测试及其他非文档材料均另审。未重扫历史，r1 所述 97 个历史独有对象和 500 个跳过项的限制仍在。

## B2 · 可写清单与替换规则

**R4** 以下路径相对 `automation-world/`。每项只含同名 `.md` 和 `.zh-CN.md` 两份，行号为拟稿定位，按原句及出现次数复核。

| 文件主名 | 每种语言的改动 |
| --- | --- |
| `field-flow-python/USER_GUIDE` | 第 21 行，1 条 cd |
| `field-flow-python/examples/README` | 第 38 行，1 条 cd |
| `field-flow-rust/USER_GUIDE` | 第 21、409 行，2 条 cd |
| `field-flow-rust/examples/README` | 第 38 行，1 条 cd |
| `field-flow-rust/BUILD` | 第 12 行，1 条 cd。第 41 行，1 处依赖来源路径 |

- 在每条涉及的 cd 前就地标明从本仓根目录开始，改成 `cd automation-world/field-flow-python` 或 `cd automation-world/field-flow-rust`。独立代码块分别注明起点，不假设读者目录名或个人工作区布局。
- Rust 构建说明用文字定位“Cargo 注册表源码缓存中的 `rust-snap7-1.142.2/build.rs`”，去掉个人目录及本机缓存标识。保留原有版本、来源、校验值、构建行为、平台限制及仅作核对依据的语义。其他命令、参数、链接、锚点、样例与运行行为不变。

**R5** Development 在本任务 `tasks.md` 的 r2 段交付以下两项，不另建副本库或新索引。

1. 单独标明可复制边界的中英双语 Markdown 摘录。仅列本仓根目录起点、Python 和 Rust 两个相互独立的进入目录示例、对应指南相对文件名及 Rust 依赖核对说明。注明仅为源码导航，未验证安装、构建或设备。摘录脱离任务目录仍可读，无需内部链接、个人路径、私有附件或会话标识。只将摘录列为可单独提审材料，整份任务记录仍留内部。
2. 按 10 份文档列出相对路径、前后 SHA-256、跟踪与并发改动状态、直接本地链接及锚点缺口。区分已跟踪、仅工作树存在、缺失或依赖本机环境。核对示例引用的源码、配置和许可说明，链接可达仍须判断接收端是否包含目标。未决内网地址、身份、凭据形态、夹具来源或授权只记类别，阻断相关全文入选，不代改样例。

**R6** 另抽核两处导航边界，只记结果。根 `README.zh-CN.md` 指向 FE-001 和 BE-028 任务记录，即使已跟踪也不能随内部证据自动公开。`docs/multiplatform-build-and-delivery.zh-CN.md` 指向的 REL-006 spec 与 `.github/templates/unified-packaging.yml.in` 拟稿时未跟踪，本机 `.codex` 工作流也不能假定接收端具备。未纳入的依赖不得自动补入。两份导航均不属于本次可写范围。

## B3 · 验收、阻断与交接

- **AC04 → R4** 核对 5 对文档、12 条 cd 和 2 处缓存路径。限定这 10 份核查个人前缀无残留，静态确认两种语言的起点、目标目录、依赖版本与限制一致。仅验证路径，不执行教程。
- **AC05 → R5、R6** 对照改后正文独立阅读摘录，核对双语内容、链接、锚点、样例引用及两处导航检查结果。逐项区分可提审摘录、需配套依赖的全文与暂缓项。候选留有明确阻断可以完成本次核对，新增断链、敏感实值或把未决项列为可公开则不通过。
- **AC06 → 边界** 核对限定差异、摘要、行尾及任务记录增量。保留 r1 原文与验收历史。原句、数量或跟踪状态漂移、并发冲突、疑似真实敏感信息时停止相关项，按 A 的风险规则处理。回退仅撤销本轮文档改动，保护并行工作。新增文件或扩大范围须新 Revision。

沿用 A 的离线保护边界，适用 `project-governance`、`aiis`，Rust 构建说明按 `rust-runtime` 核对术语。仅在精确批准后由 Development 改 R4 清单及本任务 `tasks.md`，交接后 fresh-context Verification 仅更新 `checklist.md` 复核 AC04–06，再交 Human Owner 终验。主会话仅同步治理索引。无需产品 QA、全仓或历史复扫。禁止读取私有配置、接触运行环境、联网、操作 GitHub、写 Git、打包及部署。

**公开仍暂缓。** 即便 10 份全部改完，原提交及其祖先仍可包含原文。保留 `v1.0.0`、维护线与现有历史，不建常驻第二仓。C 段历史处置、其他材料整改和远端操作分别另批。REL-006 B 仍须满足 r1 第 3 节的隐私、依赖与远端前提。

**修订记录**　2026-12-24（上海时间），Human Owner 在总控会话批准 r2 B，范围未变。以下 r1 的状态及交接仅适用于当时的 A 段。批准原话如下。

> 好的，批准 ARCH-REL-005 r2 B，按 STD 实施，仅修改指定的 10 份文档及候选清单，保留历史证据，不改写 Git 历史，暂不操作 GitHub，不要过度 QA。

## r1 A 原文归档

从下一行独立分隔标记后的首字节至文件末尾为 r1 原文，SHA-256 为 `42472f5df828554c4469e81942e503e6a00424309ca81b929f15cdd88066752a`。
<!-- ARCH-REL-005-r1-original -->
Task ID: ARCH-REL-005
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-REL-005 r1 A，交 Development 按第 2 节实施并自检，交接后由 fresh-context Verification 复核 AC01–03。B、C 和远端操作均未批准。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 防止 Windows 私有配置误提交，明确公开源码与内部证据的处置边界
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文第 4 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-001, ARCH-REL-004, ARCH-REL-006

# 公开仓库隐私整改

**仅批准 A，继续暂缓整树推送。** A 只补本地防误提交规则，交付一份可逐类决策的清单。成本低，保留现有验收依据。代价是当前已跟踪文本及历史风险仍在，A 通过也不能直接启动托管试包。

## 1. 判断依据

[REL-004 r1 审查](../ARCH-REL-004-repository-release-readiness/tasks.md)及[独立复核](../ARCH-REL-004-repository-release-readiness/checklist.md)覆盖当时工作树和本地 `v1.0.0..fb549857` 的 41 个提交。r2 只增量复核 ROADMAP 等相关变动。下列数字沿用 r1，未重新扫描，也无法据此判断远端暴露情况。

- 当时 411 份已跟踪文本含完整本机用户目录前缀，AW 246、根 plans 148、PW 16、docs 1。另有 97 个仅在历史文本集出现的对象命中同类前缀。文件和对象不能相加当作泄露数。
- 当时工作树跳过 500 项，含二进制 224、输出或日志形态 275、环境文件形态 1。未覆盖更早历史、仅基线存在且随后删除的版本、其他分支和远端。未打开不代表可公开。
- 模拟 Windows 运行 JSON 未命中忽略规则，未发现该实际文件。赋值、含身份信息的 URL、内网地址等命中需核实来源，尚未证实真实凭据或现场数据泄露。

## 2. A 段已授权范围

**R1 精确防误提交。** Development 仅可改根 `.gitignore`，在 `/platform-world/deployment/` 下逐条限定 `windows/runtime.json`、`windows/PW-images.json`、`windows-csharp/runtime.json`。遵守 [Windows 运维说明](../../platform-world/deployment/windows/README.zh-CN.md)和 [C# 配置说明](../../platform-world/deployment/windows-csharp.zh-CN.md)，实际配置仍放仓外。禁止泛化为所有 JSON、整个目录或所有测试夹具。忽略规则只降低未跟踪文件误加风险，无法阻止强制添加、改变跟踪状态或清除历史。

**R2 复核清单。** 仅对照 REL-004 已有汇总、上述公开说明及目标路径跟踪状态。在本任务 `tasks.md` 按下表记录依据、处置、待确认责任方和解除条件。标清历史数字与本次实查，无法确认的保留待核，不重建逐文件扫描库，不抄原行、个人路径、地址或凭据。

| 优先级与材料 | 处置与解除条件 |
| --- | --- |
| 紧急 · 疑似真实凭据、客户或现场数据 | 暂停涉及候选的流转，仅通知 Owner 风险类别。由授权维护人确认来源，真实或无法排除有效性的凭据另行安排撤销、轮换及暴露评估。不得试用。 |
| 高 · 个人路径、身份信息、原始日志与验收证据 | 内部原件留在原位。后续公开说明改用仓库相对路径、变量及脱敏结论，保留任务号、版本和验证限制。责任模块核对语义与链接。 |
| 待核 · 内网示例、演示账号、测试、补丁及夹具 | 模块维护人确认合成来源和用途后才可列入公开候选。需要替换的另批并回归相关用例。区分 PLC 数据块文本与真实数据库，环境文件形态默认排除。 |
| 待核 · 图片、图标、二进制和输出 | 默认排除。必要资产须逐项确认来源、许可、画面及元数据隐私。私有配置、真实输入、备份和原始输出不随公开材料交付。 |

**R3 保护现场。** 只允许离线只读 Git 查询，关闭自动取回和可选锁。不得读取私有内容、改动或迁移既有任务证据、改源码、写 Git、联网或操作 GitHub。禁止打包、部署、访问服务、数据库或设备。仅 Development 写本任务 `tasks.md`，交接后仅独立 Verification 创建 `checklist.md`。主会话按流程同步索引。

## 3. 后续决策，均未授权

1. **B · 公开候选与当前树脱敏。** 建议在同一仓内先按明确清单选公开源码、必要依赖、样例及脱敏说明，内部证据保持原名原位，不建常驻第二仓。另批具体文件和替换规则，检查断链、混合改动、未跟踪依赖及受影响测试。筛选能减少公开材料审阅量，但只能约束选出的内容，推送含原始证据的提交仍会携带可达历史。
2. **C · 历史与暴露处置。** 默认保留历史，代价是旧路径、未核对象及旧提交可达性仍未解决。公开前由 Owner 按实际候选及祖先范围决定哪些已核风险可接受，未解决则继续暂停。若需要无历史交付，另评估脱敏快照及其来源追溯成本，快照不能替代原提交的试包证明。清史会改变提交身份并影响协作者及既有副本，须独立评估。不得改写现有历史、移动或重建 `v1.0.0`、推进 `release/1.x.x`。
3. **远端另决。** 仅在历史处置有记录、候选及依赖闭合、无未决敏感项且 Owner 明确可推送内容、仓库可见性、费用及保留期后，才可申请 [REL-006 B](../ARCH-REL-006-unified-packaging-and-release-draft/spec.md)。联网核对 Action 来源、固定完整 SHA 和兼容性验证须先另批。推送、手动试包、标签触发及公开发布分别按原任务授权。

## 4. A 段验收与交接

- **AC01 → R1** 用合成路径逐项执行 `git check-ignore --no-index -v`，三条目标均由新增规则忽略。`windows/images.example.json`、`windows-csharp/runtime.example.json` 和同目录普通 JSON 均不忽略。核对两份公开样例存在、说明引用有效、内容未变。无需写入模拟文件或运行 Windows。
- **AC02 → R2** 四类材料均有处置及解除依据，411、97、500 的统计单位和遗漏范围可追溯。清单明确哪些仍阻断公开，不以零命中或 QA 通过替代来源确认。
- **AC03 → R3** 对照前后差异及新增文本，核对无越界变动或敏感实值。只复核本次规则、清单、引用与新增内容，不重跑全仓扫描和产品 QA。记录命令、退出码、限制与临时资源。

若目标已被跟踪、遇并发冲突、样例被遮蔽或需要扩围，停止相关写入并交 PM 复核。回退仅撤销本任务新增规则，保护其他改动及原始证据。实质变化须新 Revision。

按 `project-governance`、`aiis` 和仓库 STD 流程执行。Human Owner 精确批准 A 后由 Development 自检并交接，fresh-context Verification 独立复验 AC01–03，最后由 Human Owner 终验 A。

**修订记录**　2026-12-24（上海时间），Human Owner 在总控会话批准 r1 A，范围未变。批准原话如下。

> 好的，批准 ARCH-REL-005 r1 A，按 STD 实施，仅补齐本地防误提交规则和隐私风险分类清单，不改写 Git 历史，暂不操作 GitHub，不影响现有开发环境，不要过度 QA。

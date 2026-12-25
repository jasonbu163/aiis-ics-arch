Task ID: ARCH-REL-006
Revision: r4
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 确认 r4 B3。总控负责唯一推送和调度，Development 负责扫描修正、定向测试和记录。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root

# B3 · 修正 JS 扫描误报并在云端再试一次

[首次运行](https://github.com/jasonbu163/aiis-ics-arch/actions/runs/51527713026) 在 JS 封包时命中 packages.py 第 42 行 BARE，另七项取消，未产生附件。旧产物中的 ECharts 方法赋值可复现误报。云端日志未指明文件或具体值，不能据此排除其他风险。

1. **AC11 · 查证与修正。** 仅改 `.github/scripts/unified-packaging/` 的 `packages.py` 和 `test_offline.py`。从已有产物和源码核实函数赋值、字段后缀和文案。只放行已证实的非凭据语法，禁止跳过 JS、整包或依赖。用小样验证误报消失，裸值、引号值、含前后缀的真实凭据形态和原敏感规则仍拦截。仅记规则、类别和脱敏位置。疑似实值未排除时停止外发。不得本地重建。
2. **AC12 · 单次云端验证。** 总控确认 `jasonbu163/aiis-ics-arch` 的 main 与本地同为 `3b58ea146890e4234d8c8b8b7b1c348955606639`，仅提交并快进推送上述两文件，不重提已有 56 项和内部记录。核准工作流未变、远端等于新提交且无同批运行后，仅手动触发 Unified packaging 一次，选择 main 并填新提交完整 `expected_sha`。不重跑旧批。结果不明只读核对，不自动补发。
3. **AC13 · 同批复核。** 沿用 R10 的八包与两份核验文件、标准托管及留存要求。记录 SHA、运行链接、attempt、各包和汇总结果，成功后复核同批下载件与摘要。失败保留证据并报告缺口，不混批、不再构建。不建分支，不改历史、工作流或配置，不加载镜像、推 tag、建 Release、发布或部署。

按 project-governance、aiis、project-tooling、backend-packaging 执行。角色仅追加各自任务记录。Development 交接后 fresh-context Verification 仅复核差异及同批证据，交 Owner 终验。临时资料放 `.local/ARCH-REL-006/r4/`，验收并确认整合、留证后清退。

## r3 原文归档

SHA-256 为 `3aa705dc150e6939cec523198a5e67d9be49f7f3021caa1d23cc8fb725473e41`。
<!-- ARCH-REL-006-r3-original -->
Task ID: ARCH-REL-006
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已补充授权总控与 Development 仅在 r3 B2 独立候选完成检出、逐笔暂存及四笔本地提交。交接真实 P 后由 fresh-context Verification 轻量复核 AC09–10。原开发树 Git 只读，推送仍待 Owner 明确确认。B3 和正式发布另批。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 与 AW 同源打包、批次核验与单一 GitHub Release 草稿
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文 B2 及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-002, ARCH-REL-003, ARCH-REL-004, ARCH-REL-005, ARCH-PW-006, ARCH-BE-017, ARCH-BE-021

# B2 · 只把八包手动入口送到 main

**建议一次准备四笔提交，核准后只快进推送 main 一次。** 推送后预期 Actions 出现 Unified packaging，等待人工触发。不会自动试包、创建 tag 或生成 Release。当前已批准由总控与 Development 完成独立候选的四笔本地提交，未授权推送。以下两次人工决定可在同一轮完成，无须新建任务。

1. **本地提交前**，Owner 已明确授权本轮独立检出、候选准备、只读核对与四笔本地提交。仅本轮由总控与 Development 代为执行。
2. **推送前**，实际四笔提交通过独立复核后，Owner 核准最终完整 SHA、目标仓和唯一目标分支，再由本人手工推送。批准准备、确认历史处置或 QA 通过均不能替代这次决定。

## 本轮公开范围

据 [B1 终验决定](checklist.md)，历史个人路径保留，后续逐步整改。允许公开通用数据库结构，包含 `read-columns.txt` 的 51 张表、507 个表列组合。不得带入行数据、客户专属结构、真实配置或凭据。该决定不涉及第三方二进制再分发。

据总控 2026-12-24 对 [REL-004 第 3 节](../ARCH-REL-004-repository-release-readiness/tasks.md) 已知疑点的定向复核，本轮 33 项输入未发现带入真实凭据或客户材料的证据。以下为来源判断，未试用凭据。

| 对象 | 核实结果与限制 |
| --- | --- |
| 含身份字段的 URL | H 的 15 处含 5 处动态拼接、10 处回环或保留示例地址的测试、配置样例及补丁。`v1.0.0..H` 历史独有的 14 个对象共 22 处，10 处动态拼接、12 处测试夹具，含旧目录。 |
| 账号及工具 | Python 启动账号默认密码空。JS/TS 演示登录受编译与运行开关限制，试包关闭。SMA 的键仅用于构造校验对象。新增 Windows 样例使用 TEST-NET-1，打包工具命中为检测表达式及负例。 |
| 现场材料 | 按 DAA/TIA 说明及引用，5 个 .db 为手写或合成 PLC 源码。DAA-002 环境夹具仅按说明确认脱敏用途，未打开。DS 初始化 SQL 仅结构。核对的 7 个 DAA、Field Flow 配置样例只使用回环地址。 |

另核 DAA 非单播反例、DS 主机拒绝用例、MQTT 章节号和 Snap7 版本号，均非现场地址证据。OBS 早期凭据形态关联隔离测试记录。33 项未见直接赋值的客户名址。不能证明历史样例从未被复用。未覆盖更早历史、原始输出、二进制及私有配置。每一笔都要复核内容、来源、许可、作者与提交者身份及说明。发现来源不明的实物或疑似有效凭据、客户数据即停，交授权维护人核实，必要时撤销或轮换。只留脱敏结论，不靠下一笔覆盖。

## R11 · 独立准备候选

目标为公开仓库 `jasonbu163/aiis-ics-arch`（ID `1330396866`）。基线 H 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。批准后只读核对身份、可见性、默认分支、实际 refs、保护规则及 Actions 权限，参照 [REL-005 C 快照](../ARCH-REL-005-public-repository-privacy/checklist.md#终验后的只读核对)。以远端实查为准，任何相关漂移先停。

Development 在 `.local/ARCH-REL-006/B2/` 按 H 准备三组可逐笔核对的文件、清单与操作步骤。使用 Owner 明确授权的独立干净检出，LF、无本地覆盖，核对唯一拉取和推送地址。总控协调 Development 在该目录的独立子目录检出 main，先查 HEAD=H。仅允许在该候选执行本轮检出、按白名单暂存和四笔本地提交。原开发树 Git 只读，远端只读，禁止改配置。原工作树、索引及未跟踪的 SMA 工作流与两脚本原位保留，禁止复制整树、全量暂存、清理或切换原工作树。

沿用 [REL-005 C 的 DEV8](../ARCH-REL-005-public-repository-privacy/tasks.md) 精确路径和算法及 [B1 返工 1](tasks.md) 的最终摘要。Development 每次只暂存本笔，查暂存差异后本地提交。除列出内容外保持父树不变，四笔均为单父提交。

| 父级 → 结果 | 唯一允许的变化与预期 SHA-256 |
| --- | --- |
| H → 第 1 笔 | 根 .gitignore 第 10–12 行三条规则，文件 `29b335c345f27c6948817a0b66eff5b47bd7722904e533896aec31ecf9624a05`。 |
| 第 1 → 第 2 笔 | B9、N7、F2、Z6、C3 共 27 项，组 `376ae81a494e2dbb7ac677bc29b52b3475624fda6734a36df40fe5588baa0d93`。F2 取 Observation/Profile.cs 完整改动，Acquisition/Endpoint.cs 仅替换 H 第 23、29 行两处管理员限制，合成文件 `a0789f33106ee0ba221fbe5715fd150f1c32832eb35f2b05dd45bb6d66378137`。 |
| 第 2 → T | 非激活模板及四个 Python 工具，五项组 `1fbb44dd0eb997b8967cd13eb25c2bf0d08a7f507a5de73997fd154e12cd68b8`。T 中无工作流。其余 157 项全部排除，包括本地手册和内部记录。 |
| T → P | 仅新增 `.github/workflows/unified-packaging.yml`。B1 预览摘要 `ae223ac4701c7cb437b0cefd45140ebc78faf9f26ac95e5a01833ac9c82ba96d`，替换两处可信引用后重算实际文件摘要，禁止使用旧版预览或伪造 T。 |

## R12 · 核对真实提交后只推一次

Development 按[中文操作手册第 5 节](../../docs/multiplatform-build-and-delivery.zh-CN.md)或[英文版](../../docs/multiplatform-build-and-delivery.md)仅执行 B2 本地步骤。在 T 核完五份工具文件且 HEAD 为 T 后，用 T 的真实 40 位 SHA 执行 `render-manual`，核对结果再提交 P。在 P 执行 `check-manual`，复核从 H 到 P 的逐笔变更和完整提交号。不得自填 P、混入旧入口或接受浮动引用。

在第二次决定前，Development 交接真实 P，fresh-context Verification 仅复核下列 AC09–10。通过后再次只读确认远端 main=H、保护与权限未变、当前候选干净且 HEAD=P。Owner 明确指定 P 后按手册禁随带标签，仅把 P 快进推到 `refs/heads/main`。禁止强推、批推、绕过保护或自动重试。结果不明先查远端。推后发现偏差，停止后续操作，报告实际状态，补救另批。不得改写历史或自动回滚。

## 验收与收尾

- **AC09** 复算四笔的父链、路径、文件模式、摘要及混合段，确认仅 1 + 27 + 5 + 1 项。逐笔检查公开边界，无意外配置、内部证据、客户材料或额外工作流。不重扫历史、不重复 C# 编译或八包测试。
- **AC10** 从 T 和 P 的实际内容核对唯一手动入口。仅允许 `workflow_dispatch`、`expected_sha`、只读权限、固定七类 Action 和 T、八项矩阵及汇总。保留失败取消和上传前检查。无 push、tag、draft、写权限或显式脚本令牌。缺 T、P 或核准依据不得报告已可推送。
- **推后终验** 由总控只读核对远端 main=P、维护线和标签未动、预期手动入口可见、此次推送未触发构建或创建 Release，转交真实回执供 Owner 终验。仅本地通过时明确标为未推送。原开发树仍可能停在 H，不自动拉取或覆盖本地改动。

按 STD 使用 aiis、project-governance、project-tooling，涉及打包检查沿用 B1 对应技能。正式文档只由各角色追加所属记录，主会话同步索引，保留既有证据。不得改应用、工具、锁、部署、Git 或 GitHub 配置。必要变更回 PM 修订。终验前保留唯一可恢复的候选，确认交付及证据后定向清退专属资源。

B2 完成后另批 B3 指定 P 手动运行一次并验八包和两份核验文件。B3 通过后另批 C 的正式触发、受保护引用和草稿机制，版本另审，再由 Owner 手工快进维护线并推新附注标签。D 逐版决定是否公开。B2 不含以上动作，也不运行 Docker、接库或部署。

**修订记录**　2026-12-24（上海时间）。r2 B1 已终验。Human Owner 在总控会话批准 r3 B2，范围未变。批准原话如下。

> 好的，批准 ARCH-REL-006 r3 B2，按 STD 准备独立干净候选，允许只读核对 GitHub 和远端状态，由我手工完成四笔提交。完成独立复核后再确认推送，暂不推 tag、不发布、不修改 GitHub 配置、不改写 Git 历史，不要过度 QA。

**执行人补充授权**　2026-12-24（上海时间）。本次补充仅替代原批准及手册中由 Owner 本人操作独立检出、暂存和四笔本地提交的限制。顺序、文件范围、风险、验收和 STD 模式不变。推送前仍须由 Owner 另行确认，其他权限不变。Owner 原话如下。

> 好的，那就按你的建议，授权你完成 B2 独立候选准备和本地提交，做一次轻量独立复核，推送前再由我确认。暂不推 tag、不发布、不修改 GitHub 配置、不改写 Git 历史。

**推送确认**　2026-12-24（上海时间）。Human Owner 已确认下列唯一候选、仓库与分支，授权总控代本人执行本次快进推送。此确认替代前文待确认状态及须由 Owner 本人手工推送的限制。R12 其他门槛不变，推送后仅只读核验。此处仅记录授权，推送结果与终验另记。Owner 原话如下。

> 好的，确认并授权你将候选 c64ada5b934ca852019cbecf43d285ff47c8bdb0 快进推送至 jasonbu163/aiis-ics-arch 的 main 分支。推送后只读核验，暂不推 tag、不发布、不触发打包。

## B3 · 首次八包云端试跑补充授权

据总控转达，Human Owner 经会话 `01a2a6ac-c0a8-7253-a42a-cba09aaec5ad` 确认 B2 推送成功，另行批准前述 B3 单次试跑。仅本次由总控代 Owner 唯一执行，替代此前暂不触发及本人手动触发的限制。原话如下。

> 确认 B2 推送成功，授权启动 B3，使用 GitHub Actions 执行首次八包云端构建，不在本地重复构建，暂不推 Tag、不发布、不部署。

1. **触发前**，只读确认 `jasonbu163/aiis-ics-arch` 的默认分支 `main` 仍指向 P = `c64ada5b934ca852019cbecf43d285ff47c8bdb0`，`Unified packaging` 入口与获核 P 一致，满足既定公开范围、标准托管、零新增付费及留存条件。核对同一工作流、分支和 SHA 的已有运行，含排队、运行中及已结束记录。已有同批运行只跟踪，不再触发。漂移或无法确认即停。
2. **仅触发一次**，选择 `main`，以唯一输入 `expected_sha` 填 P 的完整值，执行 `workflow_dispatch`。锁定同一 P、run ID 和 attempt，记录运行链接、八项矩阵结果和汇总状态。响应不明只查运行记录，失败只定位并报告，不重试、不混批补件。
3. **核验**，沿用 R10 和[手册 B3 段](../../docs/multiplatform-build-and-delivery.zh-CN.md)，核对同批 JS、TS、C# 含 JS 的 Windows 包、Python 与 C# 两镜像、SMA 三平台包及 `manifest.json`、`SHA256SUMS.txt`，记录逐项摘要与缺口。只复核本批交付证据，不在本地重建或重复 QA。未获准改代码、改配置、加载镜像、接库、推 tag、创建 Release 或草稿、发布或部署。本记录不预判运行结果或终验。

**B3 补发授权**　据总控转达，首次触发请求返回 EOF，此后两次查询均为 0 次。Human Owner 补充授权原话如下。

> 允许，仅在仍为 0 次时补发一次

仅总控可在补发前再次核实同一仓库、工作流、main 和 P 均未漂移，且同批运行仍为 0 次后，按原参数补发一次。若已有记录，仅跟踪原运行。查询不明或条件不符即停。补发后即使结果不明也只读核查，不再补发、不重跑失败作业。其他范围不变。

## r2 B1 原文归档

下方标记后至末尾含 r1。SHA-256 为 `9f280e374d24725599c517d77495ae68ccdb765db7ddc07528b319637f21c10f`。
<!-- ARCH-REL-006-r2-original -->
Task ID: ARCH-REL-006
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r2 B1，交 Development 按 R6–R8 准备并整理 R9–R10 清单，交接后由 fresh-context Verification 复核 AC05–08。r1 A 已终验。B2 提交、推送与 B3 托管试跑均未批准。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 与 AW 同源打包、批次核验与单一 GitHub Release 草稿
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文 B 段验收及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-002, ARCH-REL-003, ARCH-REL-004, ARCH-REL-005, ARCH-PW-006, ARCH-BE-017, ARCH-BE-021

# B 段 · 首次推送准备与八包试跑

**本次仅批准 B1，在本地确认 C# 27 项、核清公开风险、备好手动工作流和逐笔提交清单。** 做完先看哪些内容可以公开、还缺什么。后续另批的 B2 由 Owner 手工一次推 main，B3 指定该提交手动触发一次，自动构建八包。

| 阶段 | 交付与授权边界 |
| --- | --- |
| B1 · 本次已批准 | 隔离验证候选、只读核验公开来源、修改本地工具和双语操作说明。交付可复核的差异、入口生成方案和放行条件。无 Git 写入、活动入口或托管运行。 |
| B2 · 后续另批 | 按实审查工具提交 T，再生成、复核唯一手动入口，确定最终提交 P。Owner 手工提交并在核对 P 后推送。 |
| B3 · 后续另批 | 仅指定 P 试跑，核验下载物及隔离加载结果。不会创建 tag、Release 或草稿。 |

据 [REL-005 C 终验后的核对](../ARCH-REL-005-public-repository-privacy/checklist.md#终验后的只读核对)，2026-12-24 公开仓库 `jasonbu163/aiis-ics-arch` 的默认分支 main 与本地同为 H = `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。维护线与附注标签 v1.0.0 均指向 `b6c36a8`。两个分支未保护，可见规则集、工作流及 Release 均为零，Actions 已启用、默认权限只读。41 个历史提交已在公开 main 上。首次指本轮候选推送。以上为快照，不保证推送时仍相同。

## B1 · 一次准备三项决定

**R6 · 确定最小源码。** 按 [REL-005 C 的 DEV7–9](../ARCH-REL-005-public-repository-privacy/tasks.md) 复算 H 和候选摘要。190 项中，根 `.gitignore` 三条规则单列，27 项 C# 与 5 项统一工具逐项核定，另 157 项全部留出。新增或漂移只评估受影响项，不默选整份工作树。

- 在 `.local/ARCH-REL-006/` 从 H 重建候选，叠加 B9、N7、F2、Z6、C3，组摘要须等于 `376ae81a494e2dbb7ac677bc29b52b3475624fda6734a36df40fe5588baa0d93`。F2 取 Observation/Profile.cs 完整改动及 Acquisition/Endpoint.cs 基线第 23、29 行两处管理员限制，核对 DEV8 合成摘要，排除其他查询校验、ApiInput 和错误处理改动。两处 JS、TS、Python、SMA 及 CU 均用 H。排除旧 SMA 独立工作流和两脚本。
- 逐组记录用途、来源和能否分发。核对 read-columns.txt、部署双语说明及公开样例、Windows 双锁、容器上下文和共用宿主。仅用现有 .NET SDK、已缓存依赖、锁定还原和隔离输出编译精确组合。以合成输入定向验证管理员允许、非管理员拒绝和配置错误时停止，禁止连接数据库或启动常驻服务。缺依赖或需改业务代码时记录最小缺口并暂停该组合。BE-028 错误次序、PW-006 运维、Windows 实机另验。

**R7 · 分开判断既有暴露和本次新增。** 复用 REL-005 A/B/C 的 411 份文本、97 个历史独有对象、500 个跳过项及十份文档限制，区分哪些属于 H、祖先、本地未入库或尚未确定。三组不可相加，不把命中数当泄露数。按已有证据、路径与对象标识定向核实，禁止重扫全部历史、读取私有配置、试用凭据或上传样本。

| 范围 | 放行前证据 |
| --- | --- |
| 已公开历史 | 仅记风险类别、数量、责任人、处置和未查范围。疑似有效凭据、客户或现场材料不能排除时停推并交授权人核实、必要时撤销或轮换。历史个人信息和剩余未知由 Owner 明确接受或要求另案整改。新增提交无法清除祖先。 |
| 每笔新增提交 | 检查每一层差异、元数据、许可和来源，包括混合段、列清单、示例、内包说明。排除真实地址、个人路径、内部证据、选择器实值和无授权材料。不得依靠后续提交覆盖。 |
| 日志与制品 | 按公开可读处理。限制命令回显、日志和缓存，禁传密钥与本机配置。每项 `part-*` 上传前检查完整内容及嵌套包、镜像各层，`delivery-*` 上传前再核白名单和摘要。异常立即停止后续上传，已暴露内容交 Owner 另批处置。 |

**R8 · 准备手动入口。** 仅读取目标仓库状态与官方公开仓库、文档和包元数据。逐项记录 checkout、setup-python、setup-node、setup-dotnet、pnpm/action-setup、upload-artifact、download-artifact 的上游、版本、可信完整提交 SHA、核对日期及运行环境兼容性。核对 r1 八包的 runner、工具链、依赖锁、基础镜像和容量。未确认即列阻塞，禁止填猜测值或运行外部下载代码。

- 从 [模板](../../.github/templates/unified-packaging.yml.in) 生成非激活预览，只保留 `workflow_dispatch → gate → build → collect`，唯一输入 `expected_sha`。限定目标仓库和默认分支 main。仅 `contents: read`，检出不保留凭据，移除 push、draft、发布变量和传给脚本的 GH_TOKEN。七类 Action 固定完整 SHA，可信工具 SHA 仅在 T 真实存在后填入。预览与合成测试值不得直接推入工作流目录。
- 分开校验正式模板和手动文件。修正 [旧入口假设](../../.github/scripts/unified-packaging/test_offline.py) 与 [固定引用检查](../../.github/scripts/unified-packaging/release.py)，保留 A 的正式双作业校验。基线无入口，手动候选只允许统一入口，本机另有 SMA 文件不得混入。提供生成、独立检查和失败停止步骤。
- 建议仅标准托管 runner、一次完整尝试、新增付费上限 0。分片和汇总均建议保留 1 天，日志按仓库现有策略单列。估算时计入中间与最终存储及下载，核实现有计费条件和验收时间窗。费用、可见范围或保留期无法确认时先停，不改仓库设置。

## B2 与 B3 · 后续执行条件，当前不授权

**R9 · 一次推送。** B1 交付逐笔父提交、路径或差异段、预期文件摘要、排除项及停止条件。Owner 另批后手工从 H 依次提交规则、27 项、修订后的统一工具形成 T。确认 T 完整 40 位 SHA 和可信工具内容，再生成 `.github/workflows/unified-packaging.yml`，仅此文件作为 T 的子提交 P。gate 固定检出 T 并核对 HEAD。P 的 SHA 由后续手动输入，不写入自身。Owner 复核 T、P、实际差异和公开风险，确认远端仍为 H、仓库身份及权限未漂移，才手工仅快进推 main 一次。任何不符都停，禁止强推、改写历史、移动维护线或标签。

**R10 · 一次试跑。** 另批后由 Owner 在 Actions 选择 main，填 P 的完整 SHA。事件、输入、远端 main 和 build/collect 检出均核 P。按同一 SHA、run ID 和 attempt 验证 JS/TS 静态 ZIP、C# 含 JS 的 Windows x64 自包含 ZIP、Python/C# 的 Linux amd64 镜像 tar、SMA 的 NSIS、DMG、DEB。下载交付包核对恰好八件加 `manifest.json` 和 `SHA256SUMS.txt`，逐项复算、核 Windows 内包四件套及 SMA 架构版本。仅在另批隔离 Docker 环境加载两镜像，核对不同的镜像 ID、架构和入口，区分 tar 摘要。不部署或接库。缺件、错源、中断或漂移禁止混批补件和自动重跑。B3 独立复核下载证据，不再构建一轮。

## B1 验收和交接

- **AC05 / R6** 提供精确组合、混合段摘要、编译与定向验证结果。独立复算分组并抽核混合段及一个未跟踪输入，禁止借用本机多余文件。
- **AC06 / R7** 分列历史、各提交、日志和两次上传的处置依据。合成敏感输入须在首次上传前拦截。未决风险明确交谁处理和解除条件，不自动视为已接受。
- **AC07 / R8** 七类引用和兼容性可追溯。用合成 T/P 验证手动正例及错分支、错 SHA、浮动引用、写权限、意外触发与额外入口反例。真实 T 尚未产生时应拒绝启用。仅复验受影响的 A 段约束。
- **AC08 / R9–10** 检查逐笔清单和双语操作说明，列明成本、保留、待决定事项和下一步。分别报告 B1 准备结果、是否具备提交条件、B2/B3 未执行。缺实测证据不得标为通过，外部阻塞可交清单，不放行受影响步骤。

B1 写入限 [统一工具目录](../../.github/scripts/unified-packaging/) 的 build.py、packages.py、release.py、test_offline.py，原模板和 [英文](../../docs/multiplatform-build-and-delivery.md) / [中文](../../docs/multiplatform-build-and-delivery.zh-CN.md) 手册。手册仅本地同步，排除本次推送。不得改应用、锁文件、旧试点、Git/GitHub 配置，不安装依赖、运行 Docker、触碰 3307、设备或发布。变更范围或需新增文件时回 PM 修订。回退只撤本轮新增差异，保护 A 及其他工作，验收后核实整合并清退专属临时目录。

按 STD 和 r1 第 4 节所列技能，C# 组合另用 `backend-arch`。精确批准后 Development 仅追加 [开发记录](tasks.md)，交接后 fresh-context Verification 仅更新 [独立验证](checklist.md)，保留 r1 全部原文，主会话同步索引。B1 交 Owner 终验，后续 B2、B3 按实际候选与权限另行提审。C 正式触发和 D 公开仍另批。

**修订记录**　2026-12-24（上海时间）。Owner 要求将 C# 27 项、历史隐私和首推准备合并提审。Human Owner 在总控会话批准 r2 B1，范围未变。批准原话如下。

> 好的，批准 ARCH-REL-006 r2 B1，按 STD 实施，允许 C# 27 项隔离验证、历史隐私风险核对、官方公开来源只读核验、本地工具调整及首次推送准备。暂不提交、不推送、不修改 GitHub 配置、不改写 Git 历史、不执行托管试跑，不要过度 QA。

## r1 A 原文归档

下方标记后至末尾 SHA-256 为 `ba1a6c3c5c97ea80bfbf407eb14eb5f1e0b153c119e4c90c556ccd4f7a308758`。
<!-- ARCH-REL-006-r1-original -->
Task ID: ARCH-REL-006
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-REL-006 r1 A 段，交 Development 按第 4 节实施，交接后由 fresh-context Verification 复核 AC01–AC04。B、C、D 均未批准。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 与 AW 同源打包、批次核验与单一 GitHub Release 草稿
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文第 1、5 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-002, ARCH-REL-003, ARCH-REL-004, ARCH-PW-006, ARCH-BE-017, ARCH-BE-021

# PW 与 AW 统一自动打包及 Release 草稿

## 1. 希望交付什么

目标是让 Human Owner 在版本获批后手动推送一个新 tag，自动得到同一提交的 8 个包、两份核验文件和一份未公开草稿。日常试包走手动入口，只留临时 Artifact。**本次仅批准 A 段，不启用远端流程。**

| 阶段 | 范围与完成依据 |
| --- | --- |
| A · 本地实现 | 编写非激活工作流模板、辅助脚本和双语操作说明，用离线合成样本验证。独立 QA 后交 Owner 终验。 |
| B · 远端手动试包，另批 | 先处理[全仓审查](../ARCH-REL-004-repository-release-readiness/spec.md)遗留的历史隐私与候选依赖问题，明确可推送内容、仓库可见性、运行费用和保留期。B 试跑前另批联网核对各 Action 的来源和版本，固定可信完整提交 SHA，先验证当前工具链、依赖及目标平台兼容性。通过后才可在 B 授权下生成仅含手动入口的工作流，指定 SHA 全量试跑，下载核对 8 包和清单，隔离验证镜像加载及身份。 |
| C · 正式触发与草稿，另批 | B 通过后单独审查可信工作流、受保护 refs、权限和批准记录。按获批版本由 Owner 手工快进维护线及推 tag，核对唯一草稿及下载摘要。启用机制不自动批准任何版本。 |
| D · 公开，逐版另批 | 复核签名、公证、许可、原生安装与升级、离线依赖和分发风险后，Owner 手工公开。现场部署、迁移、升级和回退另批。 |

[REL-002 设计](../../docs/multiplatform-build-and-delivery.zh-CN.md)原先将 PW 排在后续，本次提议提前与 SMA 同批。保留 [REL-003](../ARCH-REL-003-sma-manual-build-pilot/spec.md) 已终验的 A 段手动试点，不改其触发器、固定版本检查或产物，不借用其尚未执行的托管和实机结论。

## 2. R1 · 首批固定清单

| 必选项 | 来源与核验 |
| --- | --- |
| PW JS、TS 各 1 个静态 ZIP | 分别在 `platform-world/frontend-javascript`、`frontend-typescript` 用各自锁文件、冻结安装和生产 `pnpm build`。仅归档各自 dist 内容，根含 index.html，校验静态资源、同源 API、关闭 mock 和演示账号。记录模块与构建参数，不混用两版。 |
| PW C# + JS Windows x64 自包含 ZIP × 1 | 以 [BE-017 脚本](../../platform-world/backend-csharp/scripts/package-windows.ps1) 的 `-Build -RunId` 在独占检出中生成，将原始 ZIP、对应 .sha256、manifest.csv、runtime.example.json 核对后封成一个外层 ZIP，保留内包双语说明。记录内嵌 JS 来源及摘要，单独构建的静态 ZIP 不默认等价。BE-017 r2 A 已验收，Windows 实机另验。 |
| PW Python、C# 各 1 个 Linux amd64 离线镜像 tar | 分别以 [Python](../../platform-world/backend-python/Dockerfile)、[C#](../../platform-world/backend-csharp/Dockerfile) 的生产 Dockerfile 和各后端目录为上下文，按 `linux/amd64` 构建并用 docker save 导出，不推镜像仓。记录基础镜像实际摘要、镜像 ID、架构、入口和 tar 摘要。C# 沿用 BE-021，Python 同一镜像兼作维护镜像。 |
| AW SMA 安装包 × 3 | 依照[试点](../../.github/workflows/sma-manual-build.yml)使用同一提交的 SMA、CU 和共享依赖，按原生目标构建 Windows x64 NSIS EXE（离线 WebView2）、macOS ARM64 DMG、Linux x64 DEB，核对应用标识、架构、版本及包格式。 |

两份核验文件为 `manifest.json` 与 `SHA256SUMS.txt`。前者包含与 [PW-006 消费入口](../../platform-world/deployment/windows/csharp.mjs)对应的可抽取对象 `{commit, platform, csharp, maintenance}`，后两项分别是 C# 与 Python 的不同完整镜像 ID，不能填 tar 哈希。说明授权加载后如何用本机 inspect 核对 ID 和架构，在 site 上一级生成不超过 1024 字节的私有普通文件 `PW-images.json`。Python 应用及前端仍可能在现场从源码构建，不承诺现有运维入口直接消费所有预构建包。PW-006 r3 C 仍受阻，本批不证明其通过，也不覆盖 ARM64。

运维说明列明按[部署组合](../../platform-world/deployment/README.zh-CN.md)选一个前端和一个在线后端，另备外置 MySQL、适用的代理、Docker、配置、证书及凭据。仅在独立批准窗口用一次性 Python 容器执行 Alembic 维护，结束退出收权，C# 不建表。镜像归档不含全套离线环境。SMA 标明未签名状态及系统依赖，离线首装、配置发现和保留配置升级待实机验证。

下一批单审 DAA 和 FFS 的 Snap7 驱动加载、再分发许可、DAA 点表导入导出与 FFS 旧标识升级兼容。排除 DS、独立 Field Flow runtime、CU 单发、Python 原生包、其他架构与格式。

## 3. R2–R5 · 从触发到草稿

**R2 入口与信任。** 手动 dry-run 仅接受默认分支和预期完整 SHA，事件、检出和输入须一致，拒绝 tag 及任意命令、路径输入。批次以 SHA、run ID 和 attempt 标识，不冒用正式版本。正式入口只接受新建、非删除、非强推的 annotated `vX.Y.Z`，三段十进制无多余前导零。核对 tag 对象、解引用 commit、对应字面维护线 `release/X.x.x` 的远端顶点和批准 SHA，写草稿前复核。拒绝轻量、历史补发、漂移和错线。

建议 C 段由 Owner 在候选提交确定后、推 tag 前，在受控仓库变量登记仓库、版本、完整 SHA 和维护线，另设默认关闭的正式开关。开关关闭或缺失时，所有 tag 作业均跳过，包括构建和汇总。禁止以候选源码内自填的自身 SHA、tag 注释或事件输入证明批准。C 前须确认只有获授权者能改批准值和创建受保护 tag，工作流及写入逻辑已独立审查，普通构建无法取得写权限。缺少保障即停在 B，不能靠脚本自证可信。

**R3 版本与同源。** 启用前固定 Action 完整提交、工具链和依赖锁，每个作业复核同一检出 SHA。正式资产名含组件、版本、适用平台和格式。PW 记录发布版本与原组件版本映射、镜像版本及来源标签。SMA 在临时副本统一映射去 v 后的安装与显示版本，记录原声明及转换，核对包内元数据、显示来源与前版升级顺序。无法表示、倒退或不一致即失败，实机显示另验。禁止写回源码或仅改文件名。

**R4 汇总。** 构建只读，禁留存检出凭据，禁使用发布和签名秘密。只上传本批白名单文件，先排查真实环境文件、密钥、客户地址、点表、SQLite、日志、源码映射及镜像层敏感内容，发现即停并隔离。汇总按预定集合复算最终字节数和 SHA-256，逐件关联提交、批次、工具链、目标、格式、签名状态和必要许可声明。两份核验文件只列 8 包，排除自身。缺件、多件、重名、跨批、错源、摘要不符或任一必选失败均禁止写草稿。

**R5 草稿与恢复。** 仅正式入口的独立汇总写入作业可获最小 `contents: write`，不执行下载内容或候选脚本。按仓库和 tag 串行，复核已存在的草稿及公开记录，创建绑定现存 tag 的单一 Draft，上传 10 件并读回核验，正文列明版本、SHA、适用范围、未验证项和签名状态。不得创建或修改 refs、覆盖附件、自动公开或部署。未创建草稿时可对同一获批提交全量重跑，新 attempt 禁混用旧件。已有记录、上传中断或结果未知时先停，保留未完成草稿与诊断，人工核对另批处置。需改源码则走新版本。

## 4. A 段写入白名单

- 新增非激活模板 `.github/templates/unified-packaging.yml.in` 和 `.github/scripts/unified-packaging/**`，仅限此流程所需脚本、合成测试与固定清单。现有试点仅提供 Action 版本标签。缺少本地可信完整 SHA 时在模板中明确标记待固定项，禁止编造 SHA 或回退到可变标签。A 不生成可执行工作流，手动路径无写权限。
- 更新 `docs/multiplatform-build-and-delivery.md` 及 `.zh-CN.md`，对齐批次变化和实际状态。双语自助手册按顺序写明另批前提、填写值、核对命令和预期结果，覆盖试包、核对批准 SHA、维护线仅快进、创建 annotated tag、仅推指定 tag、查看运行、下载验哈希、检查草稿及异常停止。禁止批量推 tag。
- 角色仅写本任务所属文档，主会话机械同步根 PLAN 和 plans/README 双语索引。临时样本仅在 `.local/ARCH-REL-006/`。不改应用、锁文件、部署脚本、旧试点和其他任务。适用 `aiis`、`project-governance`、`project-tooling`、`backend-packaging`、`docker-project-ops`、`desktop-tauri`，涉及 Rust 依赖时并用 `rust-runtime`。

## 5. A 段验收与交接

1. **AC01** 离线静态检查模板的触发、矩阵、权限和依赖清单，列出待核验项并模拟验证未固定时拒绝启用。确认未新增活动工作流。模拟开关关闭或缺失时零 tag 作业运行，手动、批准缺失、错误 tag 类型或 SHA、错线均不能进入写入作业。
2. **AC02** 用合成事件与 8 个小样验证两入口。合法模拟 tag 只生成一份含 10 件的草稿请求计划，手动只生成试包清单。复算摘要并核对 Windows 内包四件套、PW 镜像字段及 SMA 版本映射。
3. **AC03** 表驱动覆盖缺件、重复、额外、篡改、跨批、版本倒退、敏感样本、已有发布和上传中断。核对停止位置、无覆盖、无自动重试写入。
4. **AC04** 核对双语步骤、链接与白名单差异。无网络、真实 Git 写入、GitHub 操作、依赖安装、实际构建、Docker 操作、数据库或设备访问。测试桩无法证明托管权限、安装或运行成功。

批准后 Development 记录命令、退出码、限制及资源去留并提交 developer_handoff，fresh-context Verification 独立复核后交 Human Owner 终验。A 回退仅撤回本任务新增模板、脚本和相关文档改动，保留旧试点。真实入口需超白名单调整或改变必选集合时回 PM 修订。

**r1 批准记录**　2026-12-24（上海时间），Human Owner 原话「好的，批准 ARCH-REL-004 r2 和 ARCH-REL-006 r1 A，按 STD 并行实施，仅做文档同步、本地自动打包实现和离线验证，不要过度 QA，暂不操作 GitHub、不推 tag、不发布，不影响现有开发环境。」

本任务仅 A 段获批。B、C、D 均未批准。B 前确定托管条件和费用，C 前确定可信授权配置、版本及签名策略。

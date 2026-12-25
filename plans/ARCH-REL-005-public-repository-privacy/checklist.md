Task ID: ARCH-REL-005
Revision: r4
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r4 D 的 Q 批次。总控已清退临时材料，按要求保留本地原链归档。r3 及此前记录附后。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix

# D 段独立验证 · 2026-12-24（上海时间）

依据[批准范围](spec.md)和[开发交接](tasks.md)（SHA-256 `a93274a6c6c8da335711052320bc25ce293f1a853529a0834f8de9015377d4ed`），fresh-context Verification 仅核对推前候选，无候选阻塞或返工。

- **AC10 通过。** 复算交接 8 个摘要、原索引与 H 一致性及冻结 190 份的状态、字节摘要和模式。105 改、85 未跟踪，32 项 P 已含、117 项本次公开、41 项仅本地，三组互斥。首笔本地提交与冻结内容仅本任务 spec 有差异，均留本地。P 相对 H 的另两项为统一手动入口与 Acquisition。前者原样保留，后者保留匿名访问限制和管理员检查，增补 ValidateQuery 与 ApiInput.Integer，完整文件与冻结原件一致。
- **AC11 通过。** Q 全树 4960 项，相对 P 仅 73 改、44 新，均 100644，增 4922 行、删 423 行。102 份原样纳入，15 份差异与混合文档清单相符。排除 32 份任务记录、8 份索引及 SMA 旧工作流。唯一工作流沿用 P。核对 noreply 元数据、新增文本及疑点，所见为示例、合成测试、字段或运行变量，未见新增真实凭据、个人路径或客户资料。检查新增 Markdown 行 174 处本地路径、JS 相对导入、JSON、C# 公共校验依赖及既有锁文件。未重扫历史或验证产品行为。
- **AC12 推前通过。** Q `be48c241d2360e5a8f8a6f0832c078ae427fca29`，tree `4b68f70db4cd5ae0907d998e13cef30cfc0c9228`，唯一父 P `c64ada5b934ca852019cbecf43d285ff47c8bdb0`。独立候选干净。正式 main 与 P 的共同基点为 H `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，本地三笔均未进入 Q 祖先。按总控转达的最新 Owner 决定，以本地 bundle 取代备份分支。已核验归档引用 `f00f1dd85da34dfda375ff36f985ac48ec534adf`，第三笔仅本任务 tasks.md。归档含 H 之后的 aae3238、92210e8、f00f1dd，恢复需已有 H，P 和 Q 均保留 H。归档 SHA-256 `ac1aca363453aa57caa186d9f3b8ba1e8b6b3cfc9bc14a0f648bbe928ec05833`。

macOS arm64、Apple Git 2.50.1、Python 3.9.6，设置 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。执行 `shasum -a 256`、`git rev-parse`、`git remote get-url --all --push origin`、`git merge-base`、`git log`、`git rev-list`、`git ls-tree`、`git status --porcelain -uall`、`git show`、`git diff --check`、原索引 `git diff --cached --quiet fb549857` 和 `git bundle verify`，均退出 0。内存 `python3 -IB` 初核两次退出 1，分别定位冻结后内部 spec 漂移和状态文件 NUL 分隔。区分内部记录并按 NUL 解析后退出 0，含 pack 校验及 r3 归档摘要。未联网、写 Git、构建或触发 Actions。

**推前交接时待核。** 正式树尚未整合。总控需保全本次清单等归档后变更，复核目标、远端 P 和本地无漂移，再按授权一次快进 main。推后核验两端与 Q 完整 SHA、公开文件、私有保留项、维护线及标签，交 Human Owner 终验。B3 仍单独使用 P。

Verification 无新增临时资源。保留 `.local/ARCH-REL-005/r4/` 的候选、清单和冻结件至终验及整合核实后定向清退。其下 `private-main.bundle` 为原链恢复依据，须保留至另有可靠副本并获准处置。

## r4 D 推后核验与 Human Owner 终验

据总控确认，本批推送后正式树 main、GitHub main 和本地跟踪引用 origin/main 均为 Q `be48c241d2360e5a8f8a6f0832c078ae427fca29`，左右差为 0/0。维护线和标签未变，190 份原件均保留，未新增 Actions 运行。此后另一次操作推送了含 56 项变更的 `3b58ea1`，不在本批核验和终验范围内。以上为总控反馈，Verification 未另行访问远端。

Human Owner 终验原话如下。

> 好的，验收通过 ARCH-REL-005 r4 D，清退临时资源，保留本地归档。

总控已清退 r4 的候选、清单、冻结件及其他临时材料，仅保留 `.local/ARCH-REL-005/r4/private-main.bundle` 供恢复原本地提交链。按 Owner 要求持续保留，恢复时需具备上文共同基点 H。

## r3 C 原文归档

下方标记后至末尾 SHA-256 为 `a22fbd3910548b83b9e2938c3bc791ff15452244fbac0a0f796a839f91cde45a`。
<!-- ARCH-REL-005-r3-original -->
Task ID: ARCH-REL-005
Revision: r3
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r3 C 本地决策清单，后续仅授权总控只读核对 GitHub 仓库及远端状态。两条路线均未放行推送，八包尚不能试跑。A、B 终验原文附后。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix

# C 段独立验证

**评审通过，候选仍暂停。** 2026-12-24（上海时间），fresh-context Verification 依据[批准范围](spec.md)复核正式工作树的[开发交接](tasks.md)，SHA-256 为 `61bd3e81117b14cf1ef084567897b748c99b772ce7cac7a358984e4cc34bf91a`。本次仅验证清单和阻塞依据，无评审阻塞或返工。

- **AC07 通过。** HEAD、main 与本地缓存 origin/main 均为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，左右差 0/0，暂存 0。逐项复算 REL-004 的 164 条路径及状态，加 26 条，无重漏。按修改 / 未跟踪计，纳入 1/0、待核 10/22、排除 94/63，共 105/85。根规则仅新增三行，两个公开样例均未被忽略。十份 B 文档摘要一致。增量不消除完整树和祖先风险，远端状态未知。
- **AC08 通过。** 复算 27 项配套和 5 项统一工具摘要，与 DEV8 一致。混合文件 `app/Acquisition/Endpoint.cs` 仅替换基线第 23、29 行，合成摘要与 F2 相符，不含新增查询校验。未跟踪的 `packages.win-x64.lock` 是 Windows 脚本第 42、95 行复制与锁定还原所需输入，已列 Z6。核对 JS、TS 两套基线入口与锁、TS 类型检查、Windows 内嵌基线 JS、Python 与 C# 两个 amd64 镜像的 COPY 和启动入口，以及 SMA 的 NSIS、DMG、DEB 三个目标、Cargo 锁和共享 CU 别名。八包均缺精确组合的托管证据。
- **两入口边界清楚。** SMA 手动入口及两脚本排除。统一模板在 workflows 外，仍含 push、draft、写权限和未固定引用。仅手动入口缺失，`test_offline.py:167` 限定旧入口，`release.py:42–54,187–188` 的固定引用检查只针对含 draft 的模板。须按 REL-006 B 另批补齐实际入口与校验、核实工具和 Action 完整 SHA。
- **AC09 通过。** 决定表分别给出八包与仅规则的责任人、补救和解除证据，BE-028、PW-006 的运行缺口单列。两路线均待 Owner 明确目标及受众、边界、历史和未核材料处置，另批核实远端。仅规则无法启用试包。任务增量链接可达，三份记录的旧版摘要吻合，前后路径状态摘要与 DEV7 一致。

macOS arm64，Apple Git 2.50.1，Python 3.9.6。设置 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。执行 `git branch --show-current`、`git rev-parse HEAD main origin/main`、`git rev-list --left-right --count main...origin/main`、`git diff --cached --quiet`、`git status --porcelain=v1 -uall`、限定路径的 `git diff -U0`、`git diff --check`、`git ls-tree`、`git show HEAD:<路径>`、`shasum -a 256` 和 `python3 -B` 内存静态核对，均退出 0。两份样例的 `git check-ignore --no-index -v` 各退出 1，符合预期。未读取私有内容、复扫全仓或历史正文、写 Git、联网、操作 GitHub、运行产品测试、构建或部署。

Verification 无临时资源，证据不依赖计时文件。

## r3 C Human Owner 终验

2026-12-24（上海时间），总控会话 Human Owner 在离线独立验证 `qa_passed` 后终验 r3 C，原话如下。

> 好的，验收通过 ARCH-REL-005 r3 C，清退临时资源。授权只读核对 GitHub 仓库及远端状态，不推送、不修改配置、不改写 Git 历史。

终验仅覆盖本地决策清单。历史隐私风险仍待决定，推送及托管试包均未放行。总控已核实并定向清退原 C 段计时记录及其锁，收尾窗口计时由总控另行清退。

### 终验后的只读核对

据总控转述，2026-12-24 GitHub API 显示 `jasonbu163/aiis-ics-arch` 为公开仓库。默认分支 `main` 指向 `fb549857`，`release/1.x.x` 和附注标签 `v1.0.0` 解引用后的提交均为 `b6c36a8`，标签对象为 `cf93268d`，与本地一致。两个分支均返回 `protected=false`，可见规则集、工作流和公开 Release 均为 0。本段记录后续只读查询结果，Verification 未重跑 QA 或访问 GitHub。

总控补充，已登录身份执行 `gh api` GET，Actions 返回 `enabled=true`、`allowed_actions=all`、`sha_pinning_required=false`，默认工作流权限为 `read`。当前身份可见 Release 共 0 项，其中草稿 0 项。

## r2 B 原文归档

以下标记行后至末尾为含 r1 的 r2 原文，SHA-256 为 `4d4c45d5e42e233df0108da141581774a4cb5084759d7c6187a2dc9db46b5aea`。
<!-- ARCH-REL-005-r2-original -->
Task ID: ARCH-REL-005
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r2 B。C 仅交 PM 拟定规格，待审后另批实施。r1 A 终验原文附后。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix

# B 段独立验证

2026-12-24（上海时间），fresh-context Verification 对照[批准范围](spec.md)和[开发交接](tasks.md)复核正式工作树。HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，tasks.md SHA-256 `0c4558aa3e391a519932fd62bb33241a5f6e79f4fa2d5f8ec135ca0736eb26c4`，均匹配交接。

macOS arm64，Python 3.9.6，Apple Git 2.50.1。一次 `python3 -B` 内存静态检查退出 0。设置 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`，调用 `git rev-parse HEAD`、限定路径的 `git show HEAD:<文件>`、`git status --short`、`git diff --shortstat HEAD`、`git diff --check HEAD`、`git ls-files` 和工作流的 `git check-ignore -v`，均退出 0。

- **AC04 通过。** 逐行对照 5 对文档，12 条 cd 各有仓库根目录起点，均指向现有目录。两份 BUILD 用 Cargo 注册表源码缓存定位 `rust-snap7-1.142.2/build.rs`，仅供核对。来源、校验值与 Cargo.lock 一致，原生编译、链接和平台限制保留。十份均无指定个人前缀残留。
- **AC05 通过。** 独立阅读摘录，两种语言都可从仓库根目录分别定位 Python、Rust 指南，明确未验安装、构建或设备。按文档去重共 72 条本地链接，对应 40 个目标，均存在且已跟踪，无片段引用。样例源码、配置、测试、夹具入口、锁文件与许可说明符合清单，teaching01 需读者在副本中新建。两处导航中 FE-001、BE-028 已跟踪，REL-006 规格和模板仅在工作树，本机工作流被忽略，均未自动入选。
- **AC06 通过。** 10 份均已跟踪、未暂存，20 个前后 SHA-256 与表中一致。仅指定 14 处变化，增 26 行、删 14 行，行尾检查通过。规格与开发记录的新增链接可达，r1 归档摘要均吻合。未发现新增敏感实值、断链或交接漂移。

**结论为 `qa_passed`，B 无阻塞或返工，待 Human Owner 终验。** 仅边界内摘录可单独提审。全文仍待核实接收清单、地址及身份信息、夹具来源和分发许可。既有提交及祖先可能保留原文，整树推送与托管试包继续暂缓，历史处置及远端操作另批。未复扫全仓或历史，未读取私有配置、运行教程或产品、改动环境、写 Git 或联网。

Verification 无临时资源，证据不依赖计时文件。

## r2 B Human Owner 终验

2026-12-24（上海时间），总控会话 Human Owner 终验 ARCH-REL-005 r2 B，原话如下。

> 好的，验收通过 ARCH-REL-005 r2 B，清退临时资源，启动 C 阶段，重点解决 GitHub 首次推送前的剩余问题，先给我看看 spec，暂不操作 GitHub，不改写 Git 历史。

本次终验仅覆盖 r2 B。C 段仅拟定首次推送前剩余问题的规格，实施待批。整树推送和托管试包仍暂缓。

主协调者已核对 10 份交付文档及 tasks.md、checklist.md 的摘要，确认计时资源归属且无占用后，定向清退 `.local/ARCH-REL-005/timer-r2` 下两个文件。任务临时目录已不存在，无保留资源。

## r1 A 原文归档

以下标记行之后到文件末尾的原文 SHA-256 为 `dcc4e72f0176a8e3fae644096851c4aa17bcb35558e9d8f97b7c136fd6e79ca7`。
<!-- ARCH-REL-005-r1-original -->
Task ID: ARCH-REL-005
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r1 A。B 仅交 PM 拟定 spec，待审后另批实施。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix

# A 段独立验证

2026-12-24，fresh-context Verification 依据[批准范围](spec.md)及[开发交接](tasks.md)复验正式工作树。Apple Git 2.50.1，设置 `GIT_NO_LAZY_FETCH=1 GIT_OPTIONAL_LOCKS=0`。`git rev-parse HEAD`、`shasum -a 256` 均退出 0，HEAD `fb549857`、根规则和开发记录的完整摘要均与交接一致。

- **AC01 通过。** 在 `platform-world/deployment/` 下逐项执行 `git check-ignore --no-index -v -- <路径>`。`windows/runtime.json`、`windows/PW-images.json`、`windows-csharp/runtime.json` 均退出 0，依次命中根规则第 10–12 行。两目录的 `ordinary.json` 及两份公开样例均退出 1，无匹配。限定三目标和两样例的 `git ls-files --` 退出 0、无输出。两份公开说明的样例引用有效，实测 `images.example.json` 和 `runtime.example.json` 的 SHA-256 与主会话开发前记录逐字一致。
- **AC02 通过。** 对照 REL-004 r1 [开发汇总](../ARCH-REL-004-repository-release-readiness/tasks.md)及[独立复核](../ARCH-REL-004-repository-release-readiness/checklist.md)，411 份跟踪文本、97 个历史独有命中对象和 500 个跳过项（224 + 275 + 1）单位、范围和遗漏说明一致。四类材料均列明依据、处置、责任方及解除条件。历史统计不能证明远端暴露情况。
- **AC03 通过。** 限定任务路径的 `git status --short`、`git diff HEAD -- .gitignore`、`git diff --check HEAD -- .gitignore` 和 `python3 -B` 相对链接及行尾检查均退出 0。根规则仅增三行，人工核对任务新增文本及对应索引行，未发现敏感实值或越界实现。未重扫全仓、读取私有配置、写 Git、联网、操作 GitHub、运行产品测试或改动环境。

**结论为 `qa_passed`，A 无阻塞或返工。** 规则在正式工作树生效，无法阻止强制添加或清除历史。隐私核实、历史处置与依赖审查仍阻断整树推送及托管试包。B、C 和远端操作均未获批。

无临时资源。

## Human Owner 终验

2026-12-24（上海时间），总控会话 Human Owner 终验 ARCH-REL-005 r1 A，原话如下。

> 好的，验收通过 ARCH-REL-005 r1 A，清退临时资源，然后启动 B 阶段，先给我看看 spec，暂不改写 Git 历史，不操作 GitHub。

本次终验仅覆盖 A。B 仅拟稿，实施待批。历史处置、整树推送与托管试包仍未放行。

主协调者核对根规则及三份任务记录摘要，确认资源归属和无占用后，已清退 `.local/ARCH-REL-005/timer-r1` 的两份计时文件。复核任务临时目录已不存在，无保留资源。

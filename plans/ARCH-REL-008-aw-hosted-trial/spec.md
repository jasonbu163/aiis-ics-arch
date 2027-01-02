Task ID: ARCH-REL-008
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r1 B1。交 Development 按第 2 节实施并完成一笔本地提交，交接后由全新上下文的独立 Verification 复核 AC01、AC02。B2 未放行。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 切换至 AW 手动打包入口并核验一次九项托管试包的实际交付结果
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文第 1、4 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Depends On: ARCH-REL-007

# B 阶段 · AW 手动试包

## 1. 批准范围与停止位置

**本轮仅批准 r1 B1 的本地实施、单笔提交和独立 QA。不得访问 GitHub、推送标签或发布。** [A 已终验](../ARCH-REL-007-aw-independent-packaging/checklist.md)，证明本地候选通过离线检查。B 要回答三个问题：哪些安装包在托管环境实际生成、哪些能单独下载并复核、失败时其余包是否保留。

| 决定 | 操作范围 | 停止位置 |
| --- | --- | --- |
| B1 · 已批准 | Development 在本地保留 A 候选、退下两个旧入口、更新说明，按白名单制作一笔本地提交。独立 QA 复核提交。 | 交出完整 SHA 和差异清单。全程离线，不推送。 |
| B2 · 暂缓 | Owner 另行确认该 SHA、目标仓库、公开风险和预算，手工快进默认分支、临时设置两个变量、触发一次全选试包并收回授权。Development 和独立 QA 只读取证。 | 逐项报告，交 Owner 终验。无自动重跑或发布。 |

B1 通过后仍须等待 B2 放行。

## 2. B1 本地切换

**R1　确定来源。** 起草时本地 main 为 `6c8e0784f38358c5785d1e064150c22323555c9d`，A 尚未提交，PW 并行修改涉及同一份 CODE_INDEX。此基线不能填作试包 SHA。先按 [A 返工后交接](../ARCH-REL-007-aw-independent-packaging/tasks.md)末表复核九项 SHA256，索引仅核对 AW 新增行及 LF。记录实际父提交、暂存区和工作树差异。候选不一致、父提交变化影响受审内容或无法隔离时暂停核对。

**R2　允许交付的差异仅限下表。** 在正式工作树按路径和行隔离，保护已有暂存与未暂存内容。禁止整仓加入、重置他人变更、改写历史或带入其他任务记录。

| 路径 | 允许操作 |
| --- | --- |
| `.github/workflows/aw-packaging.yml`、`.github/templates/aw-packaging.yml.in`、`.github/scripts/aw-packaging/{build,packages,release,test_offline}.py` | 原样纳入 A 的六个文件。只启用手动入口，正式模板仍在工作流目录外。 |
| `.github/workflows/{unified-packaging,sma-manual-build}.yml` | 从当前树移除 PW+SMA 八包和 SMA 三包工作流。保留旧脚本、模板、任务和 Git 历史，不重跑。 |
| `docs/multiplatform-build-and-delivery{,.zh-CN}.md`、`automation-world/semantic-mapping-agent/BUILD{,.zh-CN}.md`、`docs/README{,.zh-CN}.md` | 保留 A 说明，更新入口、授权、下载和回退指引。旧命令标明已退出，列出父提交与旧路径供追溯。区分本地、远端生效和试包结果。 |
| `CODE_INDEX.md` | 仅 AW 入口和原 SMA 工作流条目。保留仍存在的工具链接，排除 PW 行。 |

已知 [003 清单](../ARCH-REL-003-sma-manual-build-pilot/checklist.md)和 [006 规格](../ARCH-REL-006-unified-packaging-and-release-draft/spec.md)引用旧 SMA 路径。保留历史原文，在交付手册说明如何从切换前提交读取，检查报告单列这两处历史断链。当前手册和索引不留失效链接。新提交内的文档链接也须检查，避免依赖仅在工作树存在的 A 记录，可将该引用改为任务编号。

Development 仅另写本目录 `tasks.md`，独立 Verification 在交接后写 `checklist.md`，主会话按阶段同步根 PLAN 及 plans 目录双语索引。治理记录不随本次候选推送。不得改动应用、锁文件、版本、驱动、PW 构建或部署。只做离线检查，不在本地编译安装包。

## 3. B2 一次托管试包

**R3　放行条件。** B1 独立复核后，将获审提交记为 S，采用同一份源码、工具和工作流。Owner 可用已有信息自行核对远端。需要代理预查时须先明确放行只读访问，限目标仓库的默认分支、推送范围、保护和 Actions 配置、可见性、配额、日志策略及所需工具官方来源。只读放行不含写入。

- 目标仅 `jasonbu163/aiis-ics-arch` 的受保护默认分支 `main`。确认远端正是 S 的父提交，待推仅 S，入口切换会同时撤下两份旧工作流。禁止强推、绕过保护、夹带提交或改仓库策略。条件不符先停。
- 核实标准 runner、固定 Action 提交、依赖来源及锁、下载工具、配额与并发可用。按源码、日志、摘要和包均可能公开审查，确认 Snap7、离线 WebView2 及其他依赖允许该范围分发。发现真实配置、凭据、客户信息、点表、历史数据、许可或可见性不明时不推送、不运行。禁止注入发布凭据或增加权限。
- 拟定新增费用上限 **0**，仅一次 dispatch，最多九个构建作业。每件限 90 分钟，汇总限 30 分钟。gate 和 result 未显式设置超时。建议自触发起含排队最多 180 分钟，由 Owner 监看并在超限、授权撤回、重复运行或异常费用时取消，确认终态。包及汇总各申请保留 1 天，日志沿用仓库策略，放行前记录实际可见范围与期限。若无法满足预算、保留或监看条件则停。

**R4　执行窗口。** 一次明确的 B2 授权可涵盖上述条件下的 Owner 手工作业及本次只读取证。记录授权原话、完整 S、目标、费用、时限和可见范围。S 必须替换为同一串 40 位小写十六进制值，无分支名、短 SHA 或标签。

1. Owner 确认两个变量没有其他有效用途或冲突授权，手工仅将 main 快进至 S。重新核对远端默认分支、工作流内容和提交。分支移动即停。
2. Owner 在仓库 Actions 变量中设置 `AW_REVIEWED_WORKFLOW` 为 S，`AW_APPROVAL` 为 `{"workflow":"S","tools":"S","commit":"S","source":"S"}`，四处 S 全部替换。保持 `AW_DRAFT_ENABLED` 关闭，不启用正式模板。
3. Owner 在 Actions → AW trial packages → Run workflow 选择 main，填 `source=S`、`app=all`、`platform=all`，仅触发一次。记录 run ID、链接、attempt、事件、分支、实际 SHA 和时间。响应不明先查该次运行，不再点击。
4. Owner 在结束、取消或中断时撤销本次两个变量的授权并核对状态，记录残留。变量不保证单次使用。Development 与 QA 只读核对该次运行及下载物，禁止改设置、删除云端证据或另触发运行。工作流自身限 `contents: read`、`actions: read`，检出不保留凭据，允许上传本次 Artifacts。

**R5　九件逐项核验。** SMA、DAA、FFS 各执行以下三项，均为 TEST。只编译、检查和下载，不运行安装程序。

| 平台与 runner | 每个应用的证据 |
| --- | --- |
| windows-x64 · windows-2022 | NSIS EXE、x64 主程序、内置离线 WebView2 |
| macos-arm64 · macos-15 | DMG、应用标识、ARM64 主程序、签名状态 |
| linux-x64 · ubuntu-22.04 | DEB、amd64、ELF、glibc 和 WebKitGTK 依赖 |

核对检出、锁、工具版本、DAA/FFS 的 S7 及 FFS 原标识。每个成功项分别从 Actions 下载 `aw-<应用>-<平台>-<attempt>`，检查仅含一个安装包和 `receipt.json`，核对来源、版本、原生检查结果、run、attempt、下载标识、字节数及本地复算的安装包 SHA256。与 `summary-<attempt>` 中的 `manifest.json` 和 `SHA256SUMS.txt` 逐项对账。独立 QA 可复用可追溯的下载原件，独立复算并核实下载记录。缺证、过期、摘要不符或仅见绿色作业均不得记作已核验。

## 4. 验收、异常与回退

| 编号 | 通过条件 |
| --- | --- |
| AC01 · B1 | A 九项基线可追溯，单笔提交的父提交、完整 S、逐路径差异与隔离检查齐全。提交树只保留 AW 手动打包入口，旧入口可按父提交找回，文档及链接符合 R2。 |
| AC02 · B1 | 在实际候选上复跑 A 离线套件、脚本语法、YAML、权限、矩阵、双语链接和差异检查，含模拟一项失败其余八项可提取。报告命令、退出码、限制。独立 QA 确认后仅交 B2 决策。 |
| AC03 · B2 | 留存授权、远端前后 SHA、费用和保留策略、一次手动运行、九个唯一目标、变量收回和无越权证据。gate 跳过、来源不符或授权不明均阻塞。 |
| AC04 · B2 | 逐项记录构建、原生检查、上传、实际下载、复算及汇总结论。仅同一次九件全部满足 R5 且汇总及整体成功可报 9/9。全部通过时，真实失败隔离注明未观察，沿用离线证据，不故意制造失败。 |
| AC05 · B2 | 如自然发生单项失败，核实其余项无连带取消、成功件独立下载、汇总标缺且整体失败。示例 8/9 只证明八件和实际观察到的隔离行为。列出失败步骤、脱敏原因及未证项，保留部分成果，九件目标未通过。 |

全失败、汇总中断、取消或结果未知，分别记录真实状态。能下载的原件留证，汇总不可信时不宣称整批通过。共同来源、隐私或完整性异常立即停用本次授权，隔离相关产物并通知 Owner。已上传内容可能已被访问，过期不保证撤回。禁止自动重试。环境性失败另经 Owner 明确放行后才可考虑同 run、同 S、原件未过期的失败项重试，保留每次来源。本轮不包含重试、修复或跨运行拼包。

推送前可暂不采用 S。推送后先撤销试包授权，已退出的旧入口不会自动恢复。如需恢复，由 Owner 另批基于父提交的反向差异，复核后用新提交恢复入口及手册，不重写历史。排除 C/D、维护线、真实标签、Release 及草稿、正式签名公证、安装升级、实机、数据库、PLC 和现场部署。

Development 和 fresh-context Verification 分阶段按 `aiis`、`project-governance`、`project-tooling`、`desktop-tauri`、`rust-runtime` 和 `code-document-indexer` 适用范围交接。每段按 `developer_handoff` 独立复核，区分正式工作树、提交、远端及实测结果。Owner 保留最终验收权。临时证据仅存 `.local/ARCH-REL-008/`，终验并持久化脱敏记录后定向回收，报告保留项及清理条件。范围、风险或验收实质变化回 PM 新修订。

**修订记录**　r1 承接 [ARCH-REL-007 阶段 B](../ARCH-REL-007-aw-independent-packaging/spec.md)。本次仅记录 B1 范围批准，范围及验收标准不变。B2 未获批准，S、托管条件及运行结果均待确认。

**Human Owner 范围批准 · 2027-01-02**　协调会话转达原话如下。

> 可以，批准 ARCH-REL-008 r1 B1，按 STD 开展本地实施、单笔提交和独立 QA。先不操作 GitHub，不推 tag，不发布。

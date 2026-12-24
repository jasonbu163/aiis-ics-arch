Task ID: ARCH-REL-003
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已终验 ARCH-REL-002 r1 并批准本 r1 A 段，交 Development 按第 2 节实施，交接后由独立 Verification 复核 AC01–AC05。B、C 未授权。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 为 SMA 提供单次手动触发三平台试包的工作流、批次校验与离线验证交接说明
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文第 1、4、5 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Depends On: ARCH-REL-002

# SMA 三平台手动触发自动打包试点

## 1. 本次决定与交付边界

部署和打包可以并行。试点希望一次手动操作从同一 commit 得到三个可复核的测试安装包，不等待正式版本。[ARCH-REL-002 r1](../ARCH-REL-002-multiplatform-build-and-delivery/checklist.md) 的[双语设计](../../docs/multiplatform-build-and-delivery.zh-CN.md)已通过独立静态 QA 和 Human Owner 终验。

| 阶段 | 授权和完成条件 | 可报告的结果 |
| --- | --- | --- |
| A · 本地实现 | 设计终验及本 r1 获批后，交付工作流、最小辅助程序和双语说明，通过 AC01–AC05、独立 QA 与 Owner 终验 | 本地工作流及合成验证完成。实际三平台打包仍未验证 |
| B · 托管试包 | A 验收后另立获批任务，按指定 commit 手动触发一次，独立 QA 下载核验同批三份真实包、清单和摘要，交 Owner 验收 | 仅能确认该批构建和产物核验，逐平台列出结果 |
| C · 离线验证 | 另批目标机、隔离数据与操作窗口，用 B 的精确产物分平台安装、启动、重开及验证升级 | 仅对实测平台和实测项目下结论 |

**r1 的批准、QA 和最终验收只覆盖 A。** B、C 是后续交接条件，分别保留未执行状态和独立证据。所有阶段均排除创建或推送 Tag、推进发布分支、创建草稿或公开 Release、发布签名、公证、生产部署及现场接入。

## 2. A 段可写范围

- PM 只维护本规格。协调者只同步根 `PLAN.md`、`PLAN.zh-CN.md`、`plans/README.md`、`plans/README.zh-CN.md` 本任务行。
- Development 新增 `.github/workflows/sma-manual-build.yml`、`.github/scripts/sma-artifacts.mjs`、`.github/scripts/sma-artifacts.test.mjs` 和 `automation-world/semantic-mapping-agent/BUILD.md`、`BUILD.zh-CN.md`。只在该应用两份 README 添加入口、根 `CODE_INDEX.md` 登记新入口，并创建本任务 `tasks.md`。交接后仅 fresh-context Verification 创建 `checklist.md`。
- 合成文件仅在 `.local/ARCH-REL-003/`，使用现有本地工具及 Node 内置模块。不得安装依赖、改动项目环境、应用代码、配置或锁文件，禁止读取真实配置、联网、运行服务、实际构建、Git 写入及访问 GitHub。A 依据本地锁文件、随附工具说明和已有设计，B 前另批核对官方文档、托管能力及外部 Action 来源。

## 3. 工作流必须实现的行为

### R1 一次手动触发，锁定同一份源码

只允许 `workflow_dispatch`。固定 SMA 和全部三个目标，不提供任意命令、路径或构建参数输入。只接受默认分支，必填预期完整 commit SHA，运行事件 SHA 必须与之相同，按该 SHA 检出并逐作业复核 HEAD。分支漂移、Tag 或无效输入均拒绝。以运行 ID 和尝试号组成批次，每次重跑产生新批次，须全量重跑，禁止跨批补包。

仅授予 `contents: read`，检出后不保留凭据。禁止注入业务、签名及发布密钥。列明外部 Action 及候选版本，B 在进入默认分支前核验并固定完整提交，重新审查最终差异。使用独立原生 runner、限定超时，单平台失败仍收集其余诊断。只取同一 commit 的 [SMA](../../automation-world/semantic-mapping-agent/package.json) 与 [CU 共享源码](../../automation-world/semantic-mapping-agent/vite.config.ts)，保留相对目录。遵循项目 pnpm 版本与冻结锁、Cargo.lock 和已核对的 Node、Rust 工具链，锁漂移失败。由 [Tauri](../../automation-world/semantic-mapping-agent/src-tauri/tauri.conf.json) 调用前端构建，每个平台只生成指定格式，不改普通开发入口。

### R2 三项必须齐备

| 目标 | 试包 | B 段必须取证 |
| --- | --- | --- |
| Windows x64 | NSIS EXE | 用本次构建覆盖参数嵌入离线 WebView2 安装程序。核实 x64 应用载荷和离线资源，不能仅凭安装引导程序位数判断 |
| macOS ARM64 | DMG | 核实镜像内应用身份和主程序架构，记录实际签名状态，未公证 |
| Linux x64 | DEB | 核实 amd64 包元数据、程序架构、glibc 与 WebKitGTK 依赖，列明断网机所需预置项 |

三个目标各保留实际工具版本、runner 系统和架构、构建目标、命令、关键 feature、版本来源及检查结果。核验文件格式、应用身份和版本，区分源码声明、包元数据与运行时显示值。当前 SMA 声明 `0.1.0`，不改为正式版本。无法读回的运行时显示值标记待 C 验证，缺必需构建证据不得判定合格。

### R3 产物与失败处理

- 包名如 `sma-test-<完整SHA>-<runID>-<attempt>-windows-x64.exe`，另两份以 `macos-arm64.dmg`、`linux-x64.deb` 结尾。只允许预期普通文件，拒绝路径越界、链接、空文件和多余文件。禁止上传整个工作区、真实 .env、客户配置、点表、SQLite、队列、日志或密钥。
- 各作业对最终字节计数并计算 SHA-256，上传可追溯至本次尝试的独立测试 Artifact。汇总只消费同次尝试中的三个指定产物，逐包重算并核对。成功批次提供三个包和可下载的 `manifest.json`、`SHA256SUMS.txt`。清单标明测试用途、应用、完整 commit、批次、R2 元数据、文件名、字节数、摘要、签名和各验证状态。摘要表恰好三条，仅覆盖最终包。聚合不得执行下载的文件。
- 缺包、失败、重复、混批、错平台、版本或摘要不符均使整批失败，不出成功清单，不覆盖既有产物。可留已通过筛查的单项供诊断，标明不完整。疑似敏感数据禁止上传，已上传则停止后续处理并报 Owner 授权处置。建议测试产物保留 14 天，B 前确认访问范围、费用和保留期，过期前持久化必要证据，C 若需延长留存须提前安排。

## 4. A 段验收

| 编号 | 独立复核与通过条件 |
| --- | --- |
| AC01 | 检查差异、未跟踪文件、双语链接和文档一致性。仅第 2 节允许的变化，无产品或运行环境变化 |
| AC02 · R1 | 本地解析 YAML 并核对事件、输入、权限、作业依赖、检出和锁文件。推演非法 SHA、错误分支、Tag 和部分重跑均不能产生成功批次 |
| AC03 · R2 | 对照本地源码、工具说明及三平台作业，核实 CU 路径、各目标格式、离线资源策略、平台检查及失败传播。记录尚未实证的托管能力 |
| AC04 · R3 | 用本地合成字节运行辅助程序测试，复算三条摘要并解析清单。覆盖缺失、重复、多余、空文件、越界或链接、错 commit、混批、错平台、错版本、篡改和覆盖冲突。失败均无成功清单。合成样本不得冒充真实安装包 |
| AC05 | 双语说明分别列出 A/B/C 的授权、输入、执行步骤、预期结果、故障与清退。DEV 留下命令、退出码、候选摘要与限制，独立 QA 复核同一候选，明确 B/C 未执行 |

## 5. 后续授权、风险与回退

**B 执行前**由 Owner 明确指定仓库、已审工作流进入默认分支的方式及执行者、获批完整 commit、触发者、单次预算和超时、可见性与保留期。先确认托管能力、runner 可用性、Action 来源及权限、依赖下载和测试分发许可，冻结目标基线。未授权不得提交、推送、调用托管服务或重跑。保留运行链接、批次、三项独立日志摘要、产物标识和复算记录。三项缺一不可。

**C 执行前**明确最低 Windows 版本、macOS 版本、Linux 发行版与依赖基线、升级来源及隔离恢复方案。验证无源码、无开发工具机器上断网首装、启动和重开，检查 [SMA 配置发现](../../automation-world/semantic-mapping-agent/src-tauri/src/config/mod.rs) 对编译路径的依赖。使用隔离 profile、模拟回环及禁用真实收发的环境，避免复用既有应用身份下的真实数据。单列升级前后配置、历史、启动偏好及卸载影响。无兼容旧包时升级留待验证。禁止绕过系统安全策略，保留失败证据。

A 回退仅经授权撤回本任务增量。验收后核对证据再清退任务专属临时文件。托管产物和目标机恢复各按后续授权处理。执行与复核按 `aiis`、`project-governance`、`desktop-tauri`、`rust-runtime`、`code-document-indexer` 适用部分开展。无法核实关键工具语义或需扩展写面时停止该项并回报，实质变更回 PM 修订再批。

## 6. 批准记录

- 2026-12-23 · Human Owner 经[总控会话](codex://threads/01a1a441-38ff-7942-9d15-13537a819355)明确“验收通过 ARCH-REL-002 r1 和 ARCH-PW-003 r2 AC01，批准 ARCH-REL-003 r1 A”。本任务仅批准 A 段实施及独立验证，B、C 未获批准。
- 同次指示要求保护现有 3307，按 A 段验收范围适度验证，不操作 GitHub、不推 Tag、不发布。

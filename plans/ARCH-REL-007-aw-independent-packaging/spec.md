Task ID: ARCH-REL-007
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r1 A。交 Development 按第 4 节实施本地候选及离线验证，交接后由全新上下文的独立 Verification 复核 AC01–AC06。B、C、D 分别另批。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 全仓源码定版后独立交付三款 AW 桌面软件的九个安装包
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 本文第 1、4、5 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-REL-006

# AW 独立打包第一批

## 1. 交付目标与批准范围

**目标是推一次全仓版本标签，只构建下表九项。** 每格单独编译、验包、上传和报告。假设 DAA Windows 构建失败，其余八项均通过，则八件各自可下载，汇总显示 8 成功、1 失败，整体保留失败状态。正式流程可为这八件生成一份明确标缺的 Release 草稿。无需等失败项补齐，任何包都不自动公开到 Release。

| 应用 | Windows x64 | macOS ARM64 | Linux x64 |
| --- | --- | --- | --- |
| SMA 语义映射代理 | NSIS EXE | DMG | DEB |
| DAA 数据采集代理 | NSIS EXE | DMG | DEB |
| FFS 流程编辑器 | NSIS EXE | DMG | DEB |

**本次仅批准 r1 A 的本地候选、离线测试和独立 QA。** A 的八件可用案例用合成包验证，真实下载须在 B 取证。审批 A 不授权 Git 写入、GitHub 操作、原生构建、签名、公证、安装、接库、设备操作或部署。尚未指定要发布的版本。

| 阶段 | 交付及决定 |
| --- | --- |
| A · 本地候选 | 提供仅手动试包的工作流候选、含正式标签与草稿路径的未启用模板、检查程序和操作说明。完成第 4 节离线验收后单独终验。 |
| B · 托管试包 | 另批精确提交、替换旧入口、推送范围、托管预算、可见性、保留期和运行次数。先手动试九项，核对逐件下载与失败隔离，保留失败项和逐平台结论。 |
| C · 正式触发 | B 结果交 Owner 审阅后，另批工作流启用、受信任工具版本、权限和本版发布范围。Owner 手工快进对应维护线并推送新附注标签，触发 AW 九项及自动草稿。 |
| D · 公开与实机 | 逐平台确认风险、许可及实机证据，Owner 另行决定哪些合格件可公开并手工发布。现场部署另批。 |

## 2. 现状和替换范围

[SMA 试点](../ARCH-REL-003-sma-manual-build-pilot/spec.md)的三个平台已独立调度，但汇总要求三件齐备，校验脚本固定了应用和版本。[统一打包](../ARCH-REL-006-unified-packaging-and-release-draft/spec.md)的手动工作流将 PW 五件和 SMA 三件放在同一矩阵。[首次托管运行](https://github.com/jasonbu163/aiis-ics-arch/actions/runs/51527713026)在 PW JS 封包检查失败，另七项取消。两个现有入口均未启用标签触发。

新入口沿用[全仓版本规则](../../README.zh-CN.md#源码版本模型)与各平台原生验包经验，取消旧八件、三件齐套条件。B 切换后只保留一个 AW 打包入口，旧工作流退出可触发目录，旧程序不接入新链路。保留原任务、证据和 Git 历史，不续跑旧八包或借本任务修复 PW 扫描器。PW 沿用源码和现有部署方式，不构建前端、后端、镜像或 Windows 组合包。DS、所有 Field Flow 运行时、AIW 及其他平台均排除，Console UI 和共享库只作依赖。

## 3. 交付要求

**R1 · 来源与入口。** 手动试包仅从默认分支的审核版工作流发起，可选一个应用或全部、一个平台或全部，组合为 1、3 或 9 项。指定本仓审定的完整提交 SHA 或已发布附注标签，先解析为唯一提交并核对检出值。手动运行只产出标注测试身份的 Actions Artifacts，不写 Release。正式入口只接受本仓新建、不可变的 `vX.Y.Z` 附注标签，校验解引用提交、批准版本与 `release/X.x.x` 指向一致。普通 push、PR、轻量标签、移动、删除及旧版补发均不产生正式包。流水线无权创建或改写 Git 引用。

**R2 · 版本与依赖。** 每项从同一目标提交独立检出应用、CU 和所需共享源码，遵循各工程 pnpm、Cargo 锁和 Tauri 构建配置。正式版只在隔离副本把标签去掉 `v`，同步 Tauri、前端包、Cargo 自身包及其锁项，保留原声明；第三方依赖不得漂移。核对安装版本、架构、应用标识及升级顺序，记录签名状态，界面版本留给实机复核。保留 FFS 的 `com.aiis.ics.controlagent` 和 DAA、FFS 的 S7 驱动。正式文件示例为 `AIIS-DAA-1.2.0-windows-x64.exe`，示例版本不构成定版决定。

**R3 · 逐件验包。** 每项独占原生运行环境、输出目录、超时及 Artifact 名。Windows 查验 x64 主程序及内置离线 WebView2，macOS 检查 DMG 内的应用标识、ARM64 主程序与签名状态，Linux 核对 DEB 的 amd64、ELF、glibc 和 WebKitGTK 依赖。逐件检查内容、版本和来源，拒绝私有配置、凭据、点表、历史数据及多余文件。合格后立即上传单包和记录，记录应用、平台、版本、提交、run ID、attempt、工具版本、字节数及 SHA256。公开仓库的试包和日志也按可能公开处理，报错只给脱敏原因及步骤。

**R4 · 失败隔离。** 禁用矩阵快速取消，应用之间无成功依赖；编译、验包或上传失败只使该项失败，不伪装成功。普通失败后仍运行汇总，按预定目标逐一列出成功、失败、取消、缺件和原因，未选项单列。按成功记录复算并生成 `manifest.json`、`SHA256SUMS.txt` 及独立下载入口。汇总失败时已上传的合格件仍可从 Actions 获取。全失败、整次取消或汇总不可信时不写草稿。共同来源、授权或工具完整性失效时停止受影响的整批，不能借部分成功放行。

**R5 · 单项重试。** 环境性失败允许在原提交上只重试失败项，记录新尝试与原始记录的关系。按应用与平台选定唯一合格记录，保留其他成功项原始来源和摘要。仅允许同一正式标签、提交和运行内可核实的尝试合并，不按同名文件或最新时间拼包，不把手动试包转成正式包。既有草稿出现后，重试结果先单独保留，补入草稿需核对差异并另批。改动源码或工作流后重新定版，不移动旧标签。

**R6 · 正式草稿。** 构建只读，不保留检出凭据，不注入发布密钥。独立写入作业仅在 C 启用，使用经审核并固定完整提交的工具与 Actions，不执行候选源码或下载的程序。写前重新核实授权、标签和清单，拒绝错源、篡改、重名、重复平台或未知附件。每版至多一份草稿，至少一件合格才可创建，附合格包、清单和摘要，在正文明确覆盖范围和缺项。已有草稿或正式发布、上传中断或结果不明时停下复核，不覆盖、不自动重试、不转公开。

## 4. r1 A 的写入范围和验收

仅以下文件可在 A 获批后由 Development 写入。正式触发模板在工作流目录外，A 不切换远端入口。

| 文件 | 用途 |
| --- | --- |
| `.github/workflows/aw-packaging.yml`、`.github/templates/aw-packaging.yml.in` | 手动候选与未启用的正式模板，复用同一构建逻辑 |
| `.github/scripts/aw-packaging/{build,packages,release,test_offline}.py` | 独立构建、验包与汇总、来源和草稿控制、离线测试 |
| `docs/multiplatform-build-and-delivery.md`、`docs/multiplatform-build-and-delivery.zh-CN.md`、`CODE_INDEX.md` | 双语说明区分现行入口、候选和未来切换，登记新增入口 |
| 本目录 `tasks.md` | 批准后记录实施、命令、结果、限制、资源及交接 |

原两份工作流、SMA 手册链接及旧入口清退差异留给 B 单独提审。禁止修改 AW/PW 业务代码、依赖、正式版本、现有配置、旧任务或无关改动。协调者只同步任务索引，独立 Verification 在交接后创建本目录 `checklist.md`。

| 编号 | 离线验收方法与预期 |
| --- | --- |
| AC01 | 解析候选及模板，核对仅三应用三平台、九个唯一目标，无 PW 步骤。手动两维筛选分别得 1、3、9 项，非法来源与选择拒绝。正式模板覆盖 R1 正反例，手动候选无标签触发及 Release 写权。 |
| AC02 | 分平台检查构建命令、依赖、驱动、版本映射及命名。合成错架构、错标识、版本倒退、缺离线 WebView2、锁漂移、私有内容或摘要错误均拒绝对应包。 |
| AC03 | 核对独立上传位置、失败策略和汇总条件。模拟九项全过及 DAA Windows 在编译、验包、上传分别失败，后者每次保留八件可独立提取且摘要正确的包，清单列出一项失败，整体失败，模拟草稿仅八件及两份核验文件。 |
| AC04 | 演练全失败、单项取消、整次取消、汇总中断及共同来源错误。核对 R4 的保留和禁止写入边界，缺记录不得报成功。 |
| AC05 | 同源失败项独立重试成功，其余八项不重建、不覆盖，九件来源可追溯。拒绝跨提交、无关联运行、手动混入、重复、篡改和同名冲突。已有发布、写入中断及结果未知时模拟接口无覆盖或自动公开。 |
| AC06 | 核对权限隔离与外部 Action 固定值，检查双语说明、索引、链接和变更范围。提交本地解析、脚本语法及合成测试的实际命令和退出码，明确托管执行、原生验包和安装仍未验证。 |

## 5. 风险、停止条件与交接

- [SMA 配置查找](../../automation-world/semantic-mapping-agent/src-tauri/src/config/mod.rs)涉及编译目录，[DAA 点表导出](../../automation-world/data-acquisition-agent/src-tauri/src/services/catalog_export.rs)含非 Unix 不支持分支，[FFS](../../automation-world/field-flow-studio/src-tauri/tauri.conf.json)沿用旧标识。另验无源码机器的配置发现、点表能力、模拟通信和升级保留数据。Snap7 与 WebView2 再分发、签名公证及具体 Linux 发行版兼容性须在公开前核实。不得通过移除驱动或弱化检查换取成功。
- B 前明确托管环境、工具来源、费用上限、保留期和隐私审查。C 前明确受信任工具提交、仓库保护与发布权限。平台缺陷或超出 allowlist 的修复单列提审。暂停时保留现有部署和成功证据，未启用的候选可不采用；启用后停用或回退工作流须另批，不回写历史标签。
- Development 与独立 Verification 依 `aiis`、`project-governance`、`desktop-tauri`、`rust-runtime`、`project-tooling` 和 `code-document-indexer` 按职责执行。临时资料放 `.local/ARCH-REL-007/`，终验并确认整合、留证后定向清退。按 [项目契约](../../AGENTS.md) 处理新增范围与资源。

**修订记录**　r1 初稿按 Human Owner 要求先提交三软件、三平台独立打包规格供审阅。审阅后范围、写入清单与验收标准保持不变。

**Human Owner 范围批准 · 2027-01-02**　协调会话转达原话如下。

> 可以，批准 ARCH-REL-007 r1 A，按 STD 开展实施和独立 QA。先不操作 GitHub，不推 tag，不发布。

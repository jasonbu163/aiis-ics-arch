Task ID: ARCH-REL-002
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 编写双语设计文档并做本地静态验证，交接后由独立 Verification 复核。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: 定义跨应用、跨平台的构建与版本交付规范及分批准入条件
Owner: AIIS ICS Architecture
Acceptance Chain Reference: [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md) 与本规格第 7 节
Related Task: ARCH-REL-001, ARCH-PW-003

# ARCH-REL-002 多平台自动构建与版本交付体系

## 1. 本次批准范围

建议保留一个全仓源码版本，按应用和平台分别交付。开发期间可单独试打一个应用，正式版本只汇总事先选定的组合。现场按需下载，安装、升级和启用另行安排。

**r1 仅批准编写双语设计规范并做本地静态验证。** 下表是设计取舍，所有构建和发布行为均留待后续单独批准。

| 决策 | r1 建议 | 取舍 |
| --- | --- | --- |
| 版本 | 先沿用全仓 `vX.Y.Z`，包内保留可核对的应用版本 | 便于追溯同一套源码。独立应用发版频率明显分化后再评估分应用 tag |
| 发布 | 手动构建只留测试产物。正式 tag 触发构建，全部必选项通过后汇总为 Release 草稿，由 Owner 确认公开 | 保留人工核对机会，现场不会随 tag 自动升级 |
| 首批 | SMA 先试 Windows x64、macOS ARM64、Linux x64 | 先验证桌面安装和数据保留，再处理原生驱动和 Linux ARM64 适配 |

## 2. 写入范围与排除项

- 当前 PM 仅写本 `spec.md`。协调者只同步根 `PLAN.md`、`PLAN.zh-CN.md`、`plans/README.md`、`plans/README.zh-CN.md` 中本任务的索引行。
- 精确批准后，Development 仅可新增 `docs/multiplatform-build-and-delivery.md`、`docs/multiplatform-build-and-delivery.zh-CN.md`，更新 `docs/README.md`、`docs/README.zh-CN.md` 对应入口并创建本任务 `tasks.md`。独立 Verification 在收到 `developer_handoff` 后方可创建本任务 `checklist.md`。长期规范归 [docs](../../docs/README.zh-CN.md)，任务证据留在本目录。
- 全程只读本地依据。禁止联网、访问 GitHub、Git 写操作、变更任何代码或配置（含工作流、锁文件和版本字段）、安装依赖、构建、签名、启停服务、操作 Docker、迁移数据、访问设备或部署。示例只写在 Markdown 内，不生成脚本、配置、清单或二进制文件。

## 3. 规范必须回答的问题

### R1 由哪个版本构建

沿用[源码版本模型](../../README.zh-CN.md#源码版本模型)和 [ARCH-REL-001](../ARCH-REL-001-source-release-1.0.0/spec.md) 的源码定版边界。维护线如 `release/1.x.x` 仅由 Owner 在对应独立授权下快进，精确版本以 Owner 手工发布的不可变 annotated tag 为准。记录 tag 解引用后的 commit，禁止流水线创建、移动或重建 tag。既有版本不补发。

规范需区分源码版本、应用内版本和构建批次。多个 AW 应用仍声明 `0.1.0`，建议正式包按 tag 去掉 `v` 后在隔离构建中统一应用显示与安装版本，保留原声明和映射。若版本无法表达、安装升级顺序倒退或实际值与声明不符，停止该项交付。不得只改文件名。手动构建以 commit 和运行批次识别，不冒用正式版本。

### R2 谁能触发、什么情况下停止

借鉴前次调研的 `config-api` 版本矩阵、锁定依赖、并行构建和统一汇总。AIIS 有多个应用及共享源码，需先固定本次必选清单，逐项列出应用、平台、架构、格式和验证要求，另列暂缓项与原因。

| 未来入口 | 可做 | 必须停止或隔离的情况 |
| --- | --- | --- |
| 手动 `workflow_dispatch` | 从允许列表选择应用、目标和源码，构建权限只读，上传临时 Artifact | 即便选择 tag 也不得写 Release。无效选择、未支持目标明确拒绝 |
| 正式 tag push | 核验事件、精确版本格式、annotated 类型和获批源码 commit。独立构建，汇总前逐项核对 | 任一必选项失败、缺失、重复、来源混杂或校验失败，保留诊断，阻止整批发布。不得临时降为选做 |
| 汇总与公开 | 仅获授权的汇总作业有写 Release 所需权限，只消费核准产物。草稿经 Owner 复核后人工公开 | 按 tag 串行。重跑不得覆盖同名资产，已有草稿先核对，已公开版本禁止替换。失败修复涉及源码变化时另定新版本 |

### R3 哪些应用能进入哪一批

下表为规划顺序。规范需逐项列出目标、当前源码证据、缺口及所需原生验证。区分编译成功、可安装、可运行、可升级、可分发和现场采用。

| 分批 | 候选交付物 | 已知边界 |
| --- | --- | --- |
| 1 · [SMA](../../automation-world/semantic-mapping-agent/src-tauri/tauri.conf.json) | Windows x64 NSIS EXE、macOS ARM64 DMG、Linux x64 DEB | 已启用 bundle。[配置发现](../../automation-world/semantic-mapping-agent/src-tauri/src/config/mod.rs)仍引用编译目录，需验证脱离源码、离线首装、重开和保留配置升级 |
| 2 · DAA、FFS | 延用首批桌面目标，逐项准入 | 两者需 Snap7，DAA 还依赖共享 TIA 导入库，[点表导出](../../automation-world/data-acquisition-agent/src-tauri/src/services/catalog_export.rs)有非 Unix 限制。FFS 需保留原应用身份，辨明旧兼容入口 |
| 3 · DS、Field Flow Rust | DS 桌面包，独立 Rust 程序在 Unix 使用保留执行权限的 tar.gz，Windows 候选 ZIP | [DS 构建](../../automation-world/device-simulator/runtime/build.rs)限定 macOS ARM64，依赖动态库，且 [bundle 关闭](../../automation-world/device-simulator/src-tauri/tauri.conf.json)。[Field Flow Rust](../../automation-world/field-flow-rust/BUILD.zh-CN.md) 使用 Unix IPC、文件锁和信号，Windows 先移植，产品排除测试夹具 |
| 后续 · PW | Web 静态包、Python 镜像或独立包、C# 按目标发布包 | 沿用 [PW 交付约定](../../platform-world/deployment/README.zh-CN.md#独立现场交付)，把 dist 内容放入 wwwroot，限定公开构建输入及 API 兼容性。两个后端独立设计，均不捆入 AW |

四个桌面应用均引用 [CU 共享源码](../../automation-world/console-ui/README.zh-CN.md)，构建必须取同一 commit 的依赖闭包和各工程锁文件，CU 工作台按需单发。Linux ARM64、AppImage、RPM、MSI 与具体国产发行版按需求增补。不得将单个 Rust 服务的 musl 或静态 CRT 经验直接当作 Tauri 兼容证据。

### R4 现场如何辨认和安全更新

- 给出模拟文件名、`manifest.json` 和 `SHA256SUMS.txt` 对照样例。每个最终包能查到应用、版本映射、commit、构建批次、OS、架构、格式、工具链、关键 feature、字节数、最终 SHA-256、签名与验证状态。签名完成后计算摘要，避免清单自引用。
- 只带许可允许的依赖、声明、脱敏示例和说明。排除真实 `.env`、密钥、客户配置、点表、SQLite、队列和日志。记录 Windows 离线 WebView2、macOS 签名与公证、Linux glibc 与 WebKitGTK、Snap7 再分发审查条件。签名凭据与普通构建隔离。
- 说明应用安装目录与可写 profile 分离，升级前确认停写、备份、身份和数据兼容性。禁止用空库替换历史。数据格式不再兼容时停止直接降级，另批恢复方案。区分应用打开后自启、开机启动和无人登录服务。试验仅规划隔离 profile 与模拟回环，不触发真实采集或上报。

## 4. 文档验收标准

| 编号 | 静态核对方法与通过条件 |
| --- | --- |
| AC01 · 范围 | 逐文件核对第 2 节，双语正文和索引可达、关键规则一致，清楚标注规划状态。仅核对本任务差异，保护并行任务 |
| AC02 · R1–R2 | 纸面推演手动选择 tag、合规 tag 全胜、缺一个必选平台、同名重跑四例。依次得到仅临时产物、可建草稿、阻止发布、禁止覆盖，并能指出权限边界 |
| AC03 · R3 | 逐行核对本地配置、源码和现有手册，列明 SMA 三目标、其他应用缺口和共享依赖。DS Windows 与 Field Flow Rust Windows 均不得标为现可交付 |
| AC04 · R4 | 用同一虚构版本的三个 SMA 包逐项对照文件名、清单与摘要。列出错 commit、摘要不符、夹带现场数据、升级不兼容时的拒绝处置。不得把样例写成实测证据 |
| AC05 · 交接 | 双语写明后续试点与发布各需的批准和证据。DEV 记录本地静态检查、退出码及限制，独立 QA 逐项复核。未构建、未访问 GitHub、未安装、未部署均明确保留 |

## 5. 风险与回退

设计可能随应用或系统依赖变化。试点前须重新核验目标源码、工具版本、分发许可和平台要求。若依据冲突，保留差异并回 PM 修订。本轮回退限经授权撤回本任务文档与索引增量，保护既有改动和历史记录，不涉及运行环境恢复。

## 6. 后续决策与交接

文档通过终验后，建议另立 SMA 试点，先验证单应用手动构建与离线安装升级，再单独审议 tag 工作流、托管权限、证书、正式发布和现场采用。待定项包括 Windows 最低系统、Linux 基线与 ARM64 需求、签名主体及测试产物保留期。未定事项不扩大本版范围。

文档阶段遵循 `aiis`、`project-governance`，索引按 `code-document-indexer`；平台边界参考 `desktop-tauri`、`rust-runtime`，后端打包细节留给后续 `backend-packaging` 相关任务。

## 7. 修订与批准记录

- r1 · PM 首稿。历史任务的批准和验收不转移至本任务。
- Human Owner 明确批准：“批准 ARCH-REL-002 r1，按 STD 开展实施和独立 QA，先只做双语设计文档和本地静态验证，不要动现有代码和运行环境，也不要操作 GitHub。”
- 按 STD 进入第 2 节的文档工作。Development 交接后由 fresh-context Verification 独立静态验证，最后由 Human Owner 验收文档。任何新增实施面均需另行批准。

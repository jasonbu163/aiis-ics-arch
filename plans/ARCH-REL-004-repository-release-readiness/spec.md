Task ID: ARCH-REL-004
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-REL-004 r2，交 Development 同步双语 ROADMAP，交接后由 fresh-context Verification 复核 AC06–07。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 全仓第一阶段发布准备，双语文档与本地候选审查
Owner: AIIS ICS Architecture
Acceptance Chain Reference: r2 增量验收与 r1 第 5、6 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)

# ARCH-REL-004 r2 · 将双语 ROADMAP 纳入第一阶段文档同步

**r2 范围已批准。** r1 的[交接](tasks.md)与[独立 QA](checklist.md)保留，AC01–05 在原快照通过，Human Owner 尚未终验。r2 仅解除 r1 第 2 节对根 [ROADMAP.md](../../ROADMAP.md) 和 [ROADMAP.zh-CN.md](../../ROADMAP.zh-CN.md) 的只读限制。批准后 Development 只改这两份正文并在本任务 tasks.md 分版留证。其余 r1 正文不重开。协调者仅同步本任务双语索引行。

## r2 同步范围

按 r1 整理后的根 README、PLAN、CHANGELOG、PW 部署说明及多平台交付设计定位，逐项回查 PW、AW 所属任务的最新有效证据。更新开头「快照后的变化」的时点与下列现况，保持路线图简明。

| 位置 | 需要澄清的事实 |
| --- | --- |
| 开头、§2 与 §2.1 总图 | 修正「仅 JS 目标」「获批后共表」。TS + Python 先验证，JS + C# 独立复现。同环境共用 MySQL 表，结构只由获批 Python Alembic 迁移，EF Core 映射，每笔只经一端提交。两前端常规开发默认接 Python 8000。BE-020 r5 验收的是早期本机只读配置。BE-025 r8 已验收本机换版及 JS 5190 → C# 18108 → dev 3307 的 API 接通，日常模式按原权限读写，未在 dev 试写或核验持久化。保留 BE-028 r6 QA2 失败，未证明全量一致或生产切换。 |
| 开头、§2.1、§3 与 §§4–9 的现况提示 | 区分 FFS 编辑、FF 执行与旧 CA 兼容。FF-006 Rust 局部 QA 与 FF-007 导出往返草案分列。补明 DAA-010 Mac 受控上报、SMA-001 专用 dev GET→POST 和 SMA-012 隔离自启范围。「仅预览、执行关闭」限旧快照。不得推断同样本全链、长稳、Windows 或真实设备验证。 |
| 开头部署与交付段 | 更正 BE-017、021 仍为草案及 PW-003 仅 QA 的说法。区分 Windows x64 交叉验包、Linux ARM64 隔离演练、PW-003 仅 AC01 终验、PW-005/006 Mac 证据和 PW-006 C 缺项。旧镜像路径限制按入口说明，避免一律禁用配置。REL-002 设计已验收，REL-003 仅 A 本地手动触发工作流已验收。PW/AW 统一打包和推 tag 生成 Release 草稿仅属另案规划，托管执行、公开发布及目标部署均需独立证据。 |

## r2 增量验收与交接

- **AC06** 两种语言、图与正文对上表逐项一致，区分当前能力、已验范围、在途与计划。保留 §2.2 的 2026-11-05 快照、旧 CA 提案及历史图，不改写当时结论。保留既有锚点，检查本地链接、外部文档指入的锚点、Mermaid 结构和空白差异。
- **AC07** 按 r1 第 4 节保护边界及第 6 节适用技能，仅核对 r2 实际差异、相关依据、并发漂移和新增文本隐私风险。记录前后摘要、命令结果、限制及临时资源。沿用 r1 暂缓整树推送建议，不复跑全仓审查、不整改隐私、不操作 GitHub 或 Git 写入、不打包部署。发现冲突保留原文并报告。
- 批准后由 Development 保留 r1 记录并交接 r2，fresh-context Verification 在 checklist.md 分版独立复核 AC06–07 后交 Human Owner 终验。r1 的批准和 QA 均不覆盖 r2。

## r2 范围批准

2026-12-24（上海时间），Human Owner 原话如下。本任务仅承接其中 ARCH-REL-004 r2 的文档范围。

> 好的，批准 ARCH-REL-004 r2 和 ARCH-REL-006 r1 A，按 STD 并行实施，仅做文档同步、本地自动打包实现和离线验证，不要过度 QA，暂不操作 GitHub、不推 tag、不发布，不影响现有开发环境。

## r1 已批准原文

下列元数据去掉每行引用前缀 `> ` 后，与空行及后续正文可还原 r1，SHA-256 见原 QA 记录。

> Task ID: ARCH-REL-004
> Revision: r1
> Status: owner_approved
> Owner Role: PM
> Allowed Writers: PM, Human Owner
> Handoff: Human Owner 已批准 r1，交 Development 按本文实施，交接后由独立 Verification 复核 AC01–05。
> Workflow Mode: STD
> Execution Mode: agent_team_same_session
> Task Namespace: aiis-ics-arch
> Classification: root
> Capability: 全仓第一阶段发布准备，双语文档与本地候选审查
> Owner: AIIS ICS Architecture
> Acceptance Chain Reference: 本文第 5、6 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)

# 全仓发布准备 · 第一阶段

## 1. 要回答的问题

下一次源码提交应带哪些文件、应暂缓哪些内容、有哪些风险需要先处理？读者能否从根目录找到与实际验证范围一致的部署说明和未发布变更？本任务只交付本地文档和审查结论。是否提交、何时推送、版本号、交付包清单及发布动作分别再定。

**拟稿初查。** 以下是新增本文件之前的本地观察，批准后按实际工作树重新取数。未访问远端，未做全量内容扫描或发布判定。

- 本地 `main` 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，`v1.0.0` 是其祖先，区间内 41 个提交。另有 86 个未暂存修改、71 个未跟踪文件，暂存为零。仅按部分典型私有文件名和产物后缀初筛未命中，不能据此排除正文或历史泄露。
- [变更日志](../../CHANGELOG.zh-CN.md)只列 1.0.0。[PW 计划](../../platform-world/PLAN.zh-CN.md)开头与下方 PW-003 AC01 终验和 REL-002 记录存在时间差。须按不同交付入口核对加载器和挂载限制，避免把旧镜像观察套用到所有新组合。
- [REL-002](../ARCH-REL-002-multiplatform-build-and-delivery/checklist.md)已验收设计，[REL-003](../ARCH-REL-003-sma-manual-build-pilot/checklist.md)仅验收 A。SMA 手动工作流及两个配套脚本仍未跟踪。工作流只上传试包产物，未实现 Tag 自动创建 Release。
- [PW-006](../../platform-world/plans/ARCH-PW-006-windows-python-web-operations/checklist.md) r2 A+B 已验收，r3 C 仍受本地材料限制。[BE-028](../../platform-world/plans/ARCH-BE-028-csharp-full-api-parity/checklist.md) r6 QA2 失败且暂停。既有 C# 交付验证不能证明当前全量 API 一致，已入 HEAD 的风险也不能靠排除未提交文件消除。

## 2. 批准后允许做什么

只读核对本地公开源码、配置示例、工作流、任务证据、Git 对象与状态。全仓审查范围大于文档可写范围。下表每个基名仅含 `.md` 和 `.zh-CN.md` 两份，限既有文件、有证据的发布相关差异。无差异不改。

| 可写位置 | 允许改动 |
| --- | --- |
| 根 `README`、`PLAN`、`CHANGELOG`、`plans/README` | 部署与交付入口、版本事实、未发布变化、本任务索引 |
| `docs/README`、`docs/multiplatform-build-and-delivery` | 修正入口及设计与现况的标注，保留原设计和审批边界 |
| `platform-world/README`、`platform-world/PLAN`、`platform-world/docs/python-typescript-operations` | 已证实的部署状态、跨入口说明与引用 |
| `platform-world/deployment/` 下的 `README`、`windows`、`windows-csharp`、`windows/README`、`python-javascript/README`、`python-typescript/README`、`csharp-javascript/README`、`standalone/python-typescript/README` | 修正部署说明、适用环境、限制和跳转 |

根 ROADMAP、AGENTS、CODE_INDEX、各模块 README / PLAN / BUILD、AW 文档、合同、其他任务记录及其余路径只读。表外差异列为待办，不顺手修订。当前 PM 只写本 spec。批准后 Development 只写表内文档及同目录 `tasks.md`，交接后 fresh-context Verification 只写 `checklist.md`。协调者在事实产生后机械同步本任务根 PLAN 与 plans 目录双语行，仅链接已存在的角色文件。

## 3. 审查与交付

### 3.1 双语文档和未发布变化

1. 对照本地 `v1.0.0..HEAD` 全部提交、树差异、当前工作树候选与角色记录。按 PW、AW、跨仓文档与交付能力归类，记录每组来源、变更影响、升级或不兼容事项、验证范围和遗留问题。区分已提交、建议纳入、在途和已撤回，避免重复计算合并或已撤销的变化。
2. 在双语 CHANGELOG 增加 `Unreleased` / `未发布`，保留 1.0.0 原文。面向使用者概括有依据的净变化和已知限制。拟纳入但尚未提交的内容标明条件，未选候选不写成已交付。无预定版本、日期、下载链接或虚构资产。历史快照保留时间和适用范围。
3. 从根 README 经 PW、AW 导航核对部署和打包入口。区分源码默认值、本机独立启动、受控演练、目标机与现场使用。以源码、模板和相应任务验收记录交叉核对，不能只依据聚合索引。至少覆盖下列差异。

| 对象 | 必核事实 |
| --- | --- |
| PW JS、TS | `dist/` 内容到 `wwwroot/`、挂载与更新方式、构建变量与重建条件、代理和刷新。原生 Nginx、IIS 与容器各自注明已验证范围，PW-003 AC01 不扩至 AC02–05 |
| Python | Docker 应用与维护用途、外置 MySQL、显式 Alembic、私有配置和模块挂载。按 PW-005、006 分清 Mac 实测和 Windows 待验，不许承诺独立 EXE |
| C# | BE-017 Windows x64 自包含包、BE-020 原生入口、BE-021 Docker 目标架构与 PW-006 C 两组实测缺项分别列明。核对 BE-028 未通过项和当前影响，交付包与后续源码分开 |
| AW 和发布 | 核对 SMA、DAA、FFS、DS、CU 的 Tauri 配置、共享依赖与平台限制，Field Flow 运行时另列。将本地打包配置、手动工作流、托管试包、实机验证、Release 草稿和公开发布分开 |

### 3.2 文件清单与并行开发

- 在批准后开始、Development 交接及 QA 复核时，以本地 HEAD、基线 Tag 对象及指向、分支、上海时间和 Git 状态界定快照。使用禁止可选锁和懒加载的本地只读查询，覆盖索引、未暂存、未跟踪非忽略文件、删除、重命名两端、冲突及文件类型变化。逐路径分别保留索引和工作树状态，按唯一路径核对总数。另列本任务新增或修改项。
- 在 `tasks.md` 用可还原到逐文件的脱敏清单，标明模块、关联任务或归属未明、公开必要性、依赖、风险、建议纳入／暂缓／排除及理由。核对未跟踪工作流、脚本、说明与角色记录的成组依赖。混合变动细分至段落或变更块，不能明确拆分则暂缓。禁止把全部脏文件默认作为候选。
- 本任务增量与原有差异分开留证。对公开候选用内容摘要、状态或对象 ID 绑定交接，私有文件不取内容摘要。共享文档写前重读、局部修改、写后比对。遇同段并发修改暂停该处，保留他人原文并报告，继续无冲突部分。交接后漂移只复核受影响项，未经复核不得沿用旧结论。自身证据文件按最终状态单列，避免自引用摘要。

### 3.3 敏感信息与产物审查

1. 分开统计当前公开候选树（含未改动跟踪文本）、索引与未提交内容，以及本地基线之后各提交引入的版本和提交说明，覆盖中途加入又删除的内容。可按 Git 对象去重，须能追溯来源。明确不覆盖基线之前的全部历史、其他分支、远端或外部存储。缺失对象仅登记，不联网补取。
2. 先检查路径和类型。真实环境文件、凭据、私有配置、客户输入、备份、日志、数据库、构建物、缓存、忽略内容及 `.local/` 不打开、不展开、不执行，不跟随符号链接。仅用公开路径规则和合成路径核对忽略行为，另查误跟踪。二进制、大文件、链接与不可读项列出覆盖限制、用途和处理建议。不得把未扫描项计为通过。
3. 对公开文本在本机筛查密钥、令牌、口令、证书私钥、含凭据 URL、数据库及 PLC 实址、客户与个人标识、本机绝对路径、真实样本、调试输出和工作流泄露风险。覆盖示例、文档、测试夹具、任务证据和补丁。按上下文区分占位、回环、合成样例与疑似真实信息。记录方法、覆盖数量、跳过项、误报理由和残余风险。
4. 工具输出和报告仅含脱敏位置、类别、等级、影响范围及处置建议。不得回显原值、原行、敏感文件名或原始补丁，不测试秘密有效性。发现疑似泄露立即向 Owner 脱敏报告并阻止相应候选进入下一步。已提交历史风险单列，轮换、清史、删文件、改忽略规则和源码修复另批。

## 4. 保护边界

不访问 GitHub、GHCR、远端仓库、外部链接或托管服务。不创建、修改或推送 Git refs，不暂存、提交、切分实际提交、切换、stash、清理、回滚或创建 worktree。不触发 Actions、构建、打包、依赖安装、服务探测、Docker、数据库、迁移、设备、Windows 实机、现场或发布操作。保护 3307、5190、18108、私有配置和全部并行任务。禁止重启 BE-028 全量 QA、补跑 PW-006 C 或启动 REL-003 B/C。

优先在内存完成统计。必要的脱敏临时资料仅在 `.local/ARCH-REL-004/`，不可作为唯一证据。交接记录资源归属与保留条件，终验后按仓库规则仅处理本任务无依赖资源。范围、风险或可写路径实质变化须重新提交 PM 修订和 Owner 批准。

## 5. 独立验收

| 编号 | 可复核结果 |
| --- | --- |
| AC01 | 复算基线、提交区间与工作树分类，清单合计无遗漏。核对候选依赖、暂缓理由、本任务增量及并发漂移 |
| AC02 | 双语 Unreleased 与提交区间及建议候选可互查，保留 1.0.0，未把计划、失败或未验证内容写成已发布 |
| AC03 | 第 3.1 节各入口与验证范围有本地依据，双语语义一致。检查相关本地链接、锚点、文档差异与空白错误，区分既存问题和本次新增问题 |
| AC04 | 分层扫描统计与排除规则可复核。独立确认所有高风险及未决项，抽核占位误报、历史删除和未跟踪内容，确认输出无泄露 |
| AC05 | 复核实际写入差异、角色边界、并行保护与资源记录。分别给出第一阶段文档及审查 verdict、后续源码候选建议和须另批事项 |

审查完整且如实报告风险可以通过本阶段 QA。已知泄露、候选覆盖缺口、依赖不完整、未决失败影响或漂移未核实的范围不得建议直接推送。审查本身缺证据时注明阻塞和解除条件，不能给出无风险保证。不得以本阶段通过替代打包、实机、发布批准或其他任务终验。

## 6. 交接与批准

按 `project-governance` 管理文档与索引，按 `aiis` 核对跨端责任。涉及容器、后端交付和 Tauri 说明时分别参考 `docker-project-ops`、`docker-expert`、`backend-packaging` 和 `desktop-tauri`，仅静态核对。Development 记录实际命令、退出码、限制、脱敏结果和精确交接差异。交接后由全新上下文 Verification 核对 AC01–05，复用有效证据，不重复产品测试。最后由 Human Owner 终验。

Human Owner 对 r1 的精确批准原话如下。

> 好的，批准 ARCH-REL-004 r1，按 STD 开展第一阶段双语文档整理、Unreleased、待提交文件及敏感信息本地审查和独立静态 QA。不要影响当前开发任务和运行环境，暂不操作 GitHub、不做 Git 写入、不打包、不部署、不发布。

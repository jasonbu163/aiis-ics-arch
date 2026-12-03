Task ID: ARCH-MULTI-003
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-MULTI-003 r1，交 Development 按本规格实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 三界仓库导航、架构总图与 AIW 规划索引的文档同步
Owner: AIIS ICS Architecture Core
Acceptance Chain Reference: 本规格第 5、6 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-MULTI-001、ARCH-MULTI-002、ARCH-PW-001、ARCH-GIT-001
Created: 2026-12-02 Asia/Shanghai

# 三界导航、架构总图与 AIW 规划

## 1. 目标与已核对基线

本任务对应总体目录整理第三步。将根目录的仓库地图、当前计划和总体架构图对齐目前的源码归属，并完成 AIW 的规划与文档导航。PW、AW 与 AIW 按各自的项目入口推进，根目录汇总跨界工作及共有契约。

- `ARCH-MULTI-001 r2` 和 `ARCH-MULTI-002 r1` 分别交付双语 ROADMAP 蓝本及当时的总图，均已有独立文档 QA。两份原规格的正文范围均限当时的 ROADMAP。本次新增根导航、现行路径核对和 AIW 规划索引，因此独立编号。原规格、批准、候选和 QA 原样留存。
- 草案核对的正式树为 `ea58690`。两份 ROADMAP 的 §2.1 已有 FFS、现场 FF 及 PW/AIW 可选 FF 实例，§2.2 明示为 2026-11-05 的快照。沿用当前总图的分界、方向和前序用户整理内容。根双语 PLAN 已有 PW 导航，PW 两份 PLAN 和目录已归位 21 个在办条目。AIW 已有双语 README，其 PLAN、docs 和 plans 索引尚为空。
- PW 的 `backend-python/`、`backend-csharp/`、`frontend-javascript/`、`deployment/` 均有现行工程或配置，`frontend-typescript/` 是文档占位。AW 内有 DAA、SMA、DS、CU、共享库、Field Flow Studio、Rust/Python/C# FF 工程和规划中的 C++ FF 目录。AIW 当前交付面是文档。
- 根 README 的树仍列出已移除的 `tools/`，且缺少 AIW 入口。根 CODE_INDEX 的 PW 后端、前端和 Compose 主路径已经对齐，残余是根工具入口。根 AGENTS 仍引用旧后端命名、旧部署文档入口和已迁移的前端设计/组件路径。第 4 节按当前用途给出准确边界。

## 2. 需求

- **R1 根双语 README**。按实际树列出 `platform-world/`、`automation-world/`、`ai-world/`，附同语种的三界入口，并连到跨界 PLAN、ROADMAP、`contracts/`、`docs/` 和根 CHANGELOG。PW 的源码运行、验证和部署分别指向已归位的工程与部署指南。AW 各项目的操作指向其自身入口。文档占位、技术栈方向与现行工程分别表述。
- **R2 根双语 PLAN**。提供三界当前 PLAN 的入口，并说明各自任务的状态归属。根保留跨界、正式历史与本任务。PW 阶段二的任务目录及角色记录沿用现有路径，AW 的细项沿用 AW 和项目各自的 PLAN。涉及当前进度的短摘要以同一 Revision 的真实交接、有效独立验证和 Human Owner 的验收记录为依据；保留过去时点的记录和原任务行，避免用 2026-11-05 的快照代表今天。
- **R3 双语 ROADMAP 与总图**。以现有 §2.1 为基线校对源事实与路线，保持源工程归属、运行实例和交换契约易于辨认。FFS 负责编辑/版本、单节点测试和导出候选流程 JSON，FF 运行时按实际版本和节点支持执行。FF 工程源码在 AW。PW、AW、AIW 各自按需要选用运行时、保有自己的流程定义和部署绑定，包括纯 HTTP 流程；在 PW/AIW 是否采用何种实例仍是按需能力。保留 PW 的业务规则和授权、AW 的现场检查和执行、AIW 的分析与建议。已有源码、受控验证和规划的关系由图例及邻近文字分别标明。
- **R4 AIW 双语规划与导航**。保留 README 的确认方向，补齐 `PLAN`、`docs/README`、`plans/README` 的现有双语文件。规划中 Python 承载模型接入、检索、分析与结果处理，有 HTTP 服务需求时采用 FastAPI，流程与部署绑定归 AIW。首个只读分析试点以明确用例、脱敏或获授权数据、可复核结果和失败行为为起点。模型、存储、部署、具体用例与获准数据范围留到各自立项。AIW 的索引引向现有根路线、跨界背景和契约入口；在办任务以实际批准和角色记录为准。
- **R5 现用旧路径**。逐项核对第 4 节的相对链接、路径文字与操作上下文。只修当前入口；可用现有索引替代重复或过时的命令说明。根 AGENTS 仅修目录标识、入口链接和 README 归位引用，保留所有长期规则。根工具目录退场按实际状态更新导航或注明历史出处。DS 自身能力按其项目说明，DAA 测试链的 DS 接替独立验证。

现行能力摘要必须遵守下列来源和边界。实施前复核最新有效分节，有变化据事实同步。

| 主题 | 权威入口与允许的状态摘要 |
| --- | --- |
| PW | [ARCH-PW-001 r2](../../platform-world/plans/ARCH-PW-001-layout-entrypoints/checklist.md)已于 2026-12-02 验收目录、入口与文档调整。三份 Compose 的配置解析及合成路径验证是静态证据，环境运行、数据库、现场部署及历史测试限制仍见原记录。保持 [PW PLAN](../../platform-world/PLAN.zh-CN.md) 的 21 项在办归属。 |
| DAA | [DAA-010 r8](../../automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md)接受 Mac 受控上报范围，Windows 原生及完整阶段 C 另有门槛。[DAA-021 r1](../../automation-world/data-acquisition-agent/plans/DAA-021-macos-profile-device-drift/checklist.md)接受 macOS profile 冷态漂移的限定验证，不据此扩展为真实环境或自动上报/采集验证。 |
| SMA | [SMA-001 r3](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md)的 GET→POST 验收与 [SMA-012 r1](../../automation-world/semantic-mapping-agent/plans/SMA-012-runtime-autostart/checklist.md)的隔离 macOS 原生回环、浏览器夹具和按配置在应用启动时自启各有验收边界。真实现场及部署另有验证。归档的旧回环 [SMA-008](../../automation-world/semantic-mapping-agent/plans/SMA-008-acquisition-data-get/spec.md) 按历史说明引用。 |
| FFS / FF | [ARCH-AW-009](../ARCH-AW-009-ca-flow-editor-json/checklist.md)和 [AW PLAN](../../automation-world/PLAN.zh-CN.md)记录 Studio 已有源码及部分原生验证，剩余原生与整流联验待办。[FF-006 r1](../../automation-world/plans/FF-006-rust-flow-json/checklist.md)为 Rust 流程 JSON 局部独立 QA，Owner 最终验收及实际 Studio 导出往返仍待。C++ 当前仅有 [规划文档](../../automation-world/field-flow-cpp/README.zh-CN.md)。各语言能力、生产责任和平台支持按各自记录。 |
| 跨界与 AIW | 根 `contracts/` 仍是共享契约入口，按候选/已发布状态引用。[AIW README](../../ai-world/README.zh-CN.md)和 ROADMAP `#aiw-start` 是 AIW 已有规划依据，目前没有 AIW 工程实施或实际部署记录。 |

## 3. 写入允许面

同一行的 `README`、`PLAN`、`ROADMAP` 均只展开为 `.md` / `.zh-CN.md` 两份。以下为仓库相对路径。

| 文件 | 职责与允许范围 |
| --- | --- |
| 根 `README.md`、`README.zh-CN.md` | Development 更新当前仓库树、三界入口、原理与运行/验证导航，链接真实的项目入口。保留源码定版、许可及公共边界。 |
| 根 `PLAN.md`、`PLAN.zh-CN.md` | Development 更新顶部导航、当前与历史时点标识及三界的短摘要。对仅有过时措辞的现用入口按第 4 节修正链接或标明旧时点。主协调只机械写本任务行。已有任务的状态与历史条目归其记录。 |
| 根 `ROADMAP.md`、`ROADMAP.zh-CN.md` | Development 更新 §1、§2.1 及 §2.2 的历史标识/当前入口；§2 职责表与 §3–§9 只处理和当前总图直接冲突的名称、跳转、历史时点及 AIW 的 `#aiw-start` 链接。§4 原 CA 图可保留为有明确日期的历史图。长远设计、准入条件与 2026-11-05 快照事实保留。 |
| 根 `CODE_INDEX.md` | Development 仅更新 `Root`、`Documentation entrypoints`、`Tools entrypoints` 的现行入口，及第 4 节落实的同一入口路径。现行 PW 源码和 Compose 路径及各任务技术证据保留。 |
| 根 `AGENTS.md` | Development 只作第 4 节指定的机械路径与链接修正。安全、任务模式、时间、表格、数据、资源边界及第 6 节 `.local` 规则原样保留。 |
| `ai-world/`、`ai-world/docs/` 与 `ai-world/plans/` | Development 写 `ai-world/{README,PLAN}.{md,zh-CN.md}` 的现有双语源文件，以及 `ai-world/{docs,plans}/README.md` 与对应中文 pair。补齐规划和索引，保留已给出的职责及自身流程定义。 |
| 根 `plans/README.md`、`plans/README.zh-CN.md` | 主协调只更新本任务目录项，按 3MD 实际形成阶段链接。 |
| 本任务目录 | PM 写 `spec.md` 及真实批准记录。精确批准后 Development 写 `tasks.md`，实际交接后 fresh-context Verification 写 `checklist.md`。 |

工作限上述文档。各界工程、源码、测试、配置、依赖、其他目录、旧 3MD 与证据、AW/PW 自有计划、根契约和跨界设计正文保持原归属。DS 接替 DAA 测试工况、运行情况核验、Docker、真实环境、发布和 Git 暂存另有任务边界。现存 `/private/tmp`、其他任务资源及私有数据均由所属任务处理。

## 4. 精确路径核对与处理

| 已核对入口 | 处理边界 |
| --- | --- |
| 根 README 的树及根 CODE_INDEX 的根入口与 Tools 段，列出 `tools/`、`tools/lineage-audit/`、`tools/lineage-mapping-studio/`、`tools/plc/s7-virtual-plc/` 与 `tools/config/` | 根 `tools/` 当前不存在，从现行入口清退。历史证据里保留原路径。需要指引 DS 时链到其 README，按已知边界描述。 |
| 根 AGENTS §1 已批准公共模块路径、§2 的 `backend/` 与 `frontend-js/` 和旧 `tools/` 行、§3 日志段路径 | 对应 `platform-world/backend-python/`、`platform-world/backend-csharp/` 和 `platform-world/frontend-javascript/` 的实际工程。旧 tools 描述只标明原布局或保留其一般工具约定。 |
| 根 AGENTS §2、§8、§9、§10 的七处前端相对链接 | 核对现行 `platform-world/frontend-javascript/{DESIGN.md,DESIGN.zh-CN.md,src/components/common/TableActionColumn.vue}` 与目标锚点，仅更正链接和同处工程名。 |
| 根 AGENTS §5 中原根 `INITIALIZATION` 说明 | 将本仓稳定部署/初始化入口定位到 `platform-world/deployment/README.md` 与 `README.zh-CN.md`，保持双语、运行事实及当前任务发布命令的原归属。根 README 已有的新部署锚点与根 CHANGELOG pair 继续可用。 |
| 原根 `runtime/`、`field-flow/`、`control-agent/` 和旧 `automation-world/control-agent/` | 这些原路径当前不存在。出现于现用条目时按其具体用途指向实际项目，历史用法明确日期。DS 自身的 `automation-world/device-simulator/runtime/` 与 FFS 兼容代码是现存项目路径。 |

若发现新的断链在第 3 节外，记录出处、作用和目标，不借本任务扩大范围。例如根 `docs/README*` 的通用旧 `INITIALIZATION` 术语已有实际 PW 部署跳转，当前只校核该跳转。

## 5. 验收

| ID | 可核对结果 |
| --- | --- |
| AC01 | 根 README、PLAN、ROADMAP 分别提供三界的同语种可达入口。仓库地图和 CODE_INDEX 的现行结构与实际文件一致。核对 PW Python/C#、JavaScript/TypeScript、部署，AW Studio、Rust/Python/C#/C++ 与主要应用，及 AIW 的文档/规划状态。 |
| AC02 | 根与 AIW 的双语配对范围、任务状态、条件和图的关系等义。逐个对照 ROADMAP 双语 Mermaid 的节点、边方向、线型、图例和状态，保留 §2.1 中 FFS/FF 及各界可选实例。对两语言中改动或仍展示的 Mermaid 块做语法解析或渲染，记录实际工具、版本、结果与环境限制。 |
| AC03 | 以当前正式树核对规定范围的本地 Markdown 链接、锚点、现用路径说明和代码块工作目录。旧工具路径从现行入口退出，AGENTS 指定七处链接可用，历史路径的时点可识别。实际存在的 PW 部署、根 CHANGELOG、DS runtime 及 FFS 兼容入口可访问。 |
| AC04 | 双语根 PLAN 能定位三个世界计划，PW 已归位的 21 项、AW 的自有计划、跨界根任务和旧 3MD 的真实状态与原记录均可核对。核对第 2 节的证据口径，特别是 PW 配置静态验证、SMA 原生回环/应用自启、DAA 范围限定和 FFS 往返门槛。历史快照与当前来源有明确区分，归档和已验收记录保持原有内容与位址。 |
| AC05 | AIW README、PLAN、docs、plans 的现有双语入口互通，规划与尚待决定的事项和实际物理文件一致。没有空任务 bundle、AIW 工程源码、配置或依赖新增。 |
| AC06 | `git diff --check` 和本任务精确写入面核对通过。用段落级 diff 验证 AGENTS 仅发生批准的路径更新，旧任务、证据、契约和原先已正确的入口得到保全。持久记录正式文档状态、验证环境及未执行的运行态验证。 |

## 6. 实施顺序与交接

1. 核对当前源码树、既有文档和最新有效角色记录，确认应修改的路径及历史时点 → AC01、AC03、AC04。
2. 更新已获批的根导航、现行路径、总图和 AIW 索引，保持双语与已有分界 → AC01–AC05。
3. 对正式树做链接、Mermaid 及范围检查，将实际结果写入本任务记录 → AC02、AC03、AC06。

采用 `aiis`、`project-governance`，CODE_INDEX 按 `code-document-indexer` 核对。若验证需产生临时文件或渲染结果，使用忽略的 `.local/ARCH-MULTI-003/`。交接、证据保全及任务资源收尾遵循目前根 AGENTS 和 canonical workflow。

2026-12-02，Human Owner 表示「批准开始调整」，主会话据此启动第三步的 PM 草案。本规格的实施审批语为 **批准 ARCH-MULTI-003 r1**。精确批准后交 Development 实施与自检，然后由 fresh-context Verification 按 AC 独立验证，最终验收归 Human Owner。

2026-12-03（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-MULTI-003 r1」。获批草案 SHA-256 为 `c1f8ba0862a70da76c15f9ed06b054c6b302e8310c8c78c234e9c9510c00c968`。交 Development 按第 3 节的写入范围实施并记录第 5 节的自检结果，再依本节交接独立验证。

Task ID: ARCH-GIT-001
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-GIT-001 r1，交 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: 根及现有子项目的 Git 忽略规则归属和可见性验收
Owner: AIIS ICS Architecture 仓库治理
Acceptance Chain Reference: 本规格第 4、6 节及 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md)
Created: 2026-12-02 Asia/Shanghai

# Git 忽略规则下放 · r1 规格

## 1. 目标与当前基线

本任务对应总体整理清单第一步。根 `.gitignore` 保留跨项目通用保护和实际仓库级本机产物规则。依赖、构建、测试产物及各应用的私有状态归产生它们的现有子项目。沿用 `platform-world/` 与 `automation-world/` 当前路径，以及 `backend-dotnet/` 的现用名称。

起草时，旧规则 `backend/data/` 未覆盖迁移后的 `platform-world/backend-python/data/`。根 `public` 与 `*.sln` 会匹配前端源码目录和 .NET 解决方案候选，根 `lib/` 同样可能挡住源码。根规则对 AW 的数据库产物保护包含三组正式公开夹具的路径例外。后端和前端源码已在工作树迁移，验证对象包含这些新路径的现存文件。

## 2. 需求

- **R1** 优先在 Python 后端保护 `/data/`。后端自身管理虚拟环境、Python 缓存、日志和本机数据库文件。前端及 .NET 各自管理当前工具链的依赖、输出和测试产物。部署目录接管仍适用的本机 Compose override 和运行产物规则。迁移后的规则覆盖当前实际本机文件。
- **R2** AW 应用和共享 TIA crate 管理各自产物。已有嵌套规则优先复用，合并时去重。移去广域源码名拦截，保留已公开的 env 模板、SQLite 夹具、锁文件及源码。各界根目录和目前只有文档规划的 AIW 采用现有仓库级保护。
- **R3** 根级规则保留全仓密钥、实际 env、模板例外和适用的编辑器、操作系统、本机代理等通用保护。已退役路径和移交后的重复规则从根规则撤下。对规则迁移影响的现行移动候选和保留文件进行前后对比。

## 3. 配置改动 allowlist

下表只允许在存在的项目边界内修改或新增所列 `.gitignore`。已有足够规则的文件按需复用。

| 边界 | 精确路径 |
| --- | --- |
| 仓库 | `.gitignore` |
| PW | `platform-world/backend-python/.gitignore`、`platform-world/backend-dotnet/.gitignore`、`platform-world/frontend-javascript/.gitignore`、`platform-world/deployment/.gitignore` |
| AW 桌面应用 | `automation-world/console-ui/.gitignore`、`automation-world/data-acquisition-agent/.gitignore`、`automation-world/device-simulator/.gitignore`、`automation-world/field-flow-studio/.gitignore`、`automation-world/semantic-mapping-agent/.gitignore`、`automation-world/semantic-mapping-agent/src-tauri/.gitignore` |
| AW 运行时与共享库 | `automation-world/field-flow-rust/.gitignore`、`automation-world/field-flow-python/.gitignore`、`automation-world/field-flow-csharp/.gitignore`、`automation-world/shared/tia-import-core/.gitignore` |

范围外包括目录搬迁或改名、PLAN 归属重构、Compose 与 Docker 忽略规则、运行配置及应用源码调整、数据库和设备操作、清退本机文件、Git 暂存或发布。现有私有文件留在原处。新发现的范围外路径交回 PM 核对。

## 4. 验收

| ID | 检查及预期结果 |
| --- | --- |
| AC01 | 从仓库根以 `git check-ignore --no-index -v` 核对 PW 后端 `data/` 内的合成探针以及各项目的代表性依赖、缓存、日志、构建和本机数据库路径。匹配来自仓库根公共规则或对应子项目规则。对实际 `platform-world/backend-python/data/` 用 `git ls-files --others --exclude-standard --` 核对可暂存的私有文件数为零。证据只记录路径分类、规则来源和计数。 |
| AC02 | 用同一 Git 检查验证实际 env 和密钥仍被忽略，`.env.example`、`.env.*.example` 在有父子规则的项目可跟踪。前端 `public/` 下的源码及 .NET `.sln` 合成探针可跟踪。DAA 的 `source-import-minimal/minimal.db`、`source-import-multi-db/{multi,layout}.db` 和 TIA 的 `fixtures/names.db` 均可跟踪。检查以退出码及有效规则判定，正确处理否定规则输出。 |
| AC03 | 实施前后按现有工作树对比 Git 路径可见性。覆盖已跟踪源码与当前迁移候选，通过原受控源码路径对应关系或当前源码目录文件清单核对。已可跟踪的源码、锁文件、模板及夹具没有新增误忽略，原被忽略的实际私有文件和构建产物没有新增暴露。预期放开的公共路径列出类别。提供准确命令、退出码及汇总结果。 |
| AC04 | 检查配置差异仅落在第 3 节列出的路径，保留并行改动。根级公共规则与属地规则各有归属，三界根及 AIW 的规划目录没有空占位规则，新增和修改文件通过差异格式检查。验收以实际 Git 匹配为准，记录本机 Git 版本与有影响的本地排除来源。 |

## 5. 实施顺序与风险

1. 盘点真实目录、已有规则和可见性基线。用只读 Git 命令验证，汇总结果时避免输出私有文件内容。
2. 优先添加 PW 后端的数据保护，再完善其他叶级规则并收缩根规则。显式检查子规则的匹配顺序，避免上层 glob 或既有子规则遮住公开样例。
3. 复跑 AC01–AC04。有临时验证材料时放在 `/private/tmp`，结束时记录清退。改动面为 Git 规则，验收对象是 Git 匹配和差异。

注意两类风险。更深层规则可覆盖上层模板例外。搬迁中的源码即使曾在旧路径跟踪，新路径也可能受现行规则过滤。实施前发现文件已进暂存区或遇到并行修改时保全当前工作，反馈给协调者。规则回退需针对本任务差异，并确保现有 PW 数据保护仍有效。

## 6. Handoff 与批准

- 采用根项目契约和 `project-governance`。技术验证使用现有仓库的 Git，覆盖第 4 节。Development 在批准后维护 `tasks.md` 并交接，fresh-context Verification 按 AC 独立验证及记录。
- 2026-12-02 r1 由 PM 起草。用户要求开始第一步。
- 2026-12-02（Asia/Shanghai），Human Owner 原话「**批准 ARCH-GIT-001 r1**」。批准前规格 SHA-256 为 `67123a7cc09155c79b4c3293479de593a2364cefc60aaf992e1ee210774cb2ab`。批准范围为精确 r1，交 Development 按本规格实施。

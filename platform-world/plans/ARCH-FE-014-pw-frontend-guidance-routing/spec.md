Task ID: ARCH-FE-014
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r2 范围，交协调者安排 Development 按第 4 节及 AC01–AC05 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: 清退 PW JavaScript 双语 DESIGN 并保全规范入口与项目约定
Owner: Platform World JavaScript 前端
Acceptance Chain Reference: 共享规则承接复核 → Human Owner 精确批准 r2 → Development 交接 → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-FE-007 r1, ARCH-FE-008 r1, ARCH-FE-012 r4, ARCH-FE-013 r1, FUI-009 r2, FUI-010 r1, FUI-011 r1, FUI-013 r1, FUI-014 r1, AIIS-SKILL-011 r1

# 清退 PW JavaScript 双语 DESIGN 并保全规范入口

## 1. 修订理由和已批准 r1 的历史

Human Owner 提出「想把 pw的js前端的设计md直接清理的」，随后询问应升 r2 还是直接开始。已批准的 r1 保留并精简 PW 双语 DESIGN。r2 拟删除两个正式文件并改指现行引用，属于写入范围变化。本轮只起草审阅稿，等待 Human Owner 精确批准 r2。

已批准 r1 的完整原件（含 §8 人工批准和 §9 实施前置核对）保存在[本机 r1 原件](evidence/r1-spec.md)，SHA-256 为 `49b4eb3c32938572c18042b4d7101c25056b206b3e2cc927e94e4df126063079`。该原件记录 r1 批准前审阅稿 SHA-256 `96307a7923c53051b262a4de5a68dfbeb7f93106098692989a37fabefcd94f3d` 与当时尚待承接的三项证据。原件从当前任务路径按字节归档，复核其中的相对链接时以原任务目录为基准。r1 人工批准继续作为历史证据，r2 的文件删除经本轮独立审批。r1 尚无 Development 或 Verification 新交接。

当前事实以 [PW 中文 DESIGN](../../frontend-javascript/DESIGN.zh-CN.md)、[英文 DESIGN](../../frontend-javascript/DESIGN.md)、[ARCH-FE-013 日期与侧栏验收](../ARCH-FE-013-pw-date-ui-formal-integration/checklist.md)、现有双语业务文档与实际前端实现为准。共享入口沿用已安装的仓库相对路径 `.codex/skills/frontend-ui/`。

## 2. 目标入口与文档分工

根 [AGENTS.md](../../../AGENTS.md) 在 §2 保留以下一个按需入口。§8–10 的前端细则经 §3 和 §5 确认承接后移出根契约。兼容锚点保留[历史 §10 链接](../../../plans/ARCH-FE-008-workspace-card-and-pagination-guidance/tasks.md#r1-实施)的查阅位置。章节编号变化不得打断既有有效锚点。仓库工具链、跨端 Registry／manifest 与权限、i18n、时间存储与 API／IPC 原义保留。仅把根 §7 独属界面的时间格式、展示精度和界面提示细节承接到 PW 前端 README，继续引用根跨端时间合同。

```md
- <a name="10-业务列表卡片布局"></a>涉及 Web 或桌面前端设计、评审、实现或初始化时，按需读取 [frontend-ui](.codex/skills/frontend-ui/SKILL.md)。涉及 PW JavaScript 前端时，同时查阅[项目界面约定](platform-world/frontend-javascript/README.zh-CN.md#pw-界面约定)或[英文版](platform-world/frontend-javascript/README.md#pw-interface-conventions)。
```

| 规则类型 | 现行承接入口 |
| --- | --- |
| 通用主题、壳层、卡片、表格及弹窗 | [共享中文 DESIGN](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md)／[共享英文 DESIGN](../../../.codex/skills/frontend-ui/DESIGN.md)，由 [SKILL 文档路由](../../../.codex/skills/frontend-ui/SKILL.md#3-文档路由)指引。接线按 [FRAMEWORK](../../../.codex/skills/frontend-ui/FRAMEWORK.md) 和应用源码。 |
| PW 在用界面、技术栈、特有数值、项目变体和验证 | 现有 [PW 中文 README](../../frontend-javascript/README.zh-CN.md)／[PW 英文 README](../../frontend-javascript/README.md)，新增简明的「PW 界面约定」／“PW interface conventions”入口，原有品牌、稳定边界、验证和业务章节继续使用。无需另设通用 DESIGN 或置换成新模板。 |
| PW 业务口径 | 业务用户手册与已发布的 HTTP 合同原文为准，README 只补充仍缺的 PW 界面端选择及交互条件，链接到相应手册、合同和源码。 |
| 新项目和存量维护 | 用 [AIIS 初始化决策](../../../.codex/skills/aiis/INIT.md#1-初始化决策)及 [FRAMEWORK §2.1](../../../.codex/skills/frontend-ui/FRAMEWORK.md#21-可运行模板与初始化流程)。适用的 Vue 工业前端默认 [TS 手册](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-ts/README.zh-CN.md)，明确选择 JS 或获准保留 JS 时查 [JS 手册](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/README.zh-CN.md)。存量 Element Plus 通过 [FRAMEWORK §2.2](../../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移)查阅。既有 PW JS 沿用现有 Ant Design Vue 和组件。 |
| 历史验收与回查 | 历史任务文档的旧路径按记录形成时的目录与版本理解，从现有双语 README 的历史查阅小节统一定位 §4 的固定 Git 对象。 |

## 3. PW 特有事项逐项承接

从当前两份 PW DESIGN 剥离项目约定与已通用化的条款。项目 README 直接指向适用共享章节，并只补下表存在缺项的项目内容，让文档和实际源码均可到达。两种语言保留同一简明结构与同一数值及语义。

| 旧 PW DESIGN 主题 | 已有事实入口 | 拟迁走的实质缺项与目标 |
| --- | --- | --- |
| 主题、登录品牌、技术栈 | README 已说明 Vue 3／Vite／JavaScript、Ant Design Vue 4.2.6、逐语言名称和可选说明、Logo 及配置。共享 DESIGN 承接双色语义和通用登录布局。实装见[主题 CSS](../../frontend-javascript/src/styles/theme.css)、[登录页](../../frontend-javascript/src/pages/login/index.vue)、[公共 Logo](../../frontend-javascript/src/components/shell/BrandLogo.vue)。 | 在 README 的现有品牌章节及新增项目入口链接上述源码，保留 PW 主题两色实底与角色取值来源、实际登录品牌布局及 18 px 盾牌。以实际 token 集和简明的角色索引承接原颜色表，前景、悬停、按下、低强调选中和焦点均须可查。 |
| 顶栏、侧栏和键盘 | 共享壳层承接玻璃面、滚动避让及登录转场通则。实际入口为[主布局](../../frontend-javascript/src/layouts/MainLayout.vue)、[顶栏控件](../../frontend-javascript/src/components/shell/HeaderUtilityCapsule.vue)及[转场](../../frontend-javascript/src/components/shell/loginTopbarTransition.js)。 | 在项目约定入口保留 40 × 40 导航按钮及三线、44 × 44 共享工具、时钟／主题／全屏／语言顺序、语言按钮显示 EN／中、登录后仅一次约 420 ms 转场、减少动态效果、左右各扩 6 CSS px 及首屏留 14 CSS px、≤768 CSS px 等宽与 12 CSS px、固定顶栏后独立滚动、被遮住的键盘焦点回可操作区。保留实际固定／浮动侧栏、品牌区边界、菜单和返回顶部入口及玻璃降级适用条件。链接核对当前 PW 接线，避免用模板阈值替代。 |
| 窗口和可访问验收 | 现有 README 的「验证」有工程命令；共享 DESIGN 承接通用可访问性与适配。 | 补 PW 日常验收条件。按现场设备尺寸，默认桌面 1440 × 900、横屏平板 1024 × 768 CSS px，两种语言和主题；登录另有 390 px、长品牌和键盘键程。普通文字至少 4.5:1，操作图标和焦点至少 3:1；量测以实际表面为准。保留焦点、悬停／按下／选中、键盘与触屏、全屏、失败重试、会话恢复及具体弹窗页脚可达性。移动端或平板竖屏仅按相应使用场景列入。 |
| 工作区、列表、状态、操作和提示 | 共享 DESIGN 承接上下卡、分段、只读状态及普通表格行为。PW [BaseCard](../../frontend-javascript/src/components/common/BaseCard.vue)、[PwListCard](../../frontend-javascript/src/components/common/PwListCard.vue)、[PwPagination](../../frontend-javascript/src/components/common/PwPagination.vue)、[操作列测宽](../../frontend-javascript/src/components/common/useTableActionColumn.js)及[本机列宽工具](../../frontend-javascript/src/utils/tableColumnWidths.js)提供实际接线。 | README 保留在用基元入口及 PW 差异。包括上卡与主卡标题对齐、独立按钮及无标题和共用底板、第二栏 32 CSS px／R12、标签 13 CSS px／20 CSS px 行高、桌面横向 24 CSS px／≤600 CSS px 为 16 CSS px、筛选上下 16 CSS px 及到结果 12 CSS px、紧凑工具条与空态实际值、16 × 16／R3 选择框。补在用长值省略及详情、筛选重置语义、跳页与固定页长例外、维保默认 20 和 10／20／50／100 档，以及 PW 卡头与行操作尺寸／色角色和 Ant Tooltip 的 `bottomLeft`／`top` 宿主。局部工具、只读状态、高亮和操作列的等效通则直接引共享文档。 |
| 弹窗、维保与任务质量 | 通用布局、页脚和关闭语义进共享 DESIGN 及 FRAMEWORK。已在 README 说明维保管理及权限、质量业务；[维保字段实装](../../frontend-javascript/src/app/maintenance/views/FieldsPage.vue)、[维保记录](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue)、[任务质量实装](../../frontend-javascript/src/app/quality/views/results/QualityList.vue)继续可达。 | 在 README 项目约定和已有业务段保留 `standard-form-dialog` 的 PW 主题接线、标题 16 CSS px／约 590／1.35、紧凑确认 14／36 CSS px 与 416 或 540 CSS px、普通页脚 40、表格工具按钮 24，嵌套优先关闭最上层并保持父窗草稿及滚动锁，以及 PW 现有关闭限制和回焦。维保字段保留 `/maintenance/fields` 管理员范围、停机／故障／保养互斥上卡、工作区隔离列宽、浮层宿主、为空时保留分页和重置及独立滚动。任务质量保留 `/quality/list` 服务端分页及本地化单位、任务号和目标分余宽、日期／页长／帮助与布尔选项宿主、保存期间保持窗体和失败保留草稿，并保留退出页面后的宿主清理。核对在用曲线设置、局部清空和批量编辑的草稿保留与源文件一致。 |
| 日期查询与自然日 | 计划／实绩操作流程及可查起止已有[中文用户手册](../../docs/generic-plan-performance-guide.zh-CN.md#2-页面入口与权限)与[英文用户手册](../../docs/generic-plan-performance-guide.md#2-pages-and-permissions)。精确请求语义已有[通用任务合同](../../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)、[任务质量合同](../../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)和[采集历史合同](../../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md)。现行 [TaskPage](../../frontend-javascript/src/app/plan/components/TaskPage.vue)、[QualityList](../../frontend-javascript/src/app/quality/views/results/QualityList.vue)及[采集历史页面](../../frontend-javascript/src/app/acquisition-data/views/history/index.vue)为实装入口。 | 在双语 README 明确 PW 业务时间显示为上海时间到秒、自然日覆盖整个结束日、单值及范围标签的项目口径。计划、实绩、任务质量可只填一端，且只要提供终点就传 `endInclusive=true`，精确包含该时刻。采集历史已选范围须双端，允许相等，最长七天含七天，发出显式范围时传 `endInclusive=true`，清空回到最近 50 条。链接中英文合同和手册。区分其他调用方省略参数的半开区间与 PW 页面主动请求的闭区间，根跨端时区及数据格式合同继续有效。 |

## 4. 现行引用、历史定位与精确写入路径

PM 在当前工作树扫描跟踪 Markdown 的实际相对目标，得到 21 个来源文件、43 条指向两份 PW DESIGN 或旧 `frontend-js` 目录下 DESIGN 的链接。实施前须在实际工作树复扫跟踪文件与未忽略的新文件。现行 17 条来自根 AGENTS（13）及 PW JS 双语 PLAN（各 2）；两条互链随正式文件删除；其余 24 条为历史证据或历史任务规格。扫描范围还包含新稿、当时索引、已安装共享规范的现行调用入口。发现额外有效现行入链且不在下表时，交 PM 判定和复批，避免顺手改历史。

| 责任 | 获准后允许的精确路径与变更 |
| --- | --- |
| PM | 本任务 `spec.md` 与为保全已批准旧版所需的本机原件。本轮只写这两处。 |
| Development | `AGENTS.md` 按 §2 收口。更新 `platform-world/frontend-javascript/README.md` 与 `platform-world/frontend-javascript/README.zh-CN.md`，依 §3 补项目特有缺项及现行／历史路由。删除 `platform-world/frontend-javascript/DESIGN.md`、`platform-world/frontend-javascript/DESIGN.zh-CN.md`，并撰写本任务 `tasks.md`。两个业务手册和各发布合同为取证和引用目标。 |
| 协调者 | `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 中仅 ARCH-FE-014 行登记实际状态。另可机械同步 `platform-world/frontend-javascript/PLAN.md` 与 `PLAN.zh-CN.md` 中 ARCH-FE-006、ARCH-FE-008 两条现行规范入口，改指对应 README 项目入口或共享 DESIGN，并保留任务和验收链接原义。 |
| Verification | 独立写本任务 `checklist.md`。 |

历史任务的规格、开发与 QA 记录保留原字节，包括当前路径上的 ARCH-FE-008、009、011、012，以及更早使用 `frontend-js/` 的任务。不得用当前规范链接假装等同于当时被验收的内容。由现有 PW 双语 README 增设统一的历史查阅段，说明旧链接依据当时路径解释，登记以下可读的固定对象。需核对特定任务的精确早期版本时，以原任务的指纹与证据为准，这两个固定对象分别提供对应目录的最后期查阅入口。

| 路径时期 | 固定 Git 对象与读取方式 |
| --- | --- |
| 当前 `platform-world/frontend-javascript/` 双语 DESIGN | `a7c0fddc1ce0e6b0cb4740b94eeedb7944e6c0bb`。从仓库根运行 `git show a7c0fddc1ce0e6b0cb4740b94eeedb7944e6c0bb:platform-world/frontend-javascript/DESIGN.md` 或同路径 `DESIGN.zh-CN.md`。两文件 SHA-256 分别为 `c688c69af7e4ae1e0314ac540a3bbe7befba612d34c24d20a3730bfa10705c68`、`91e5f6f4743e44429510f6bbde38758dcc44c53d0d0a44a64e039e471a7968b9`；与本轮清退前工作树逐字相同。 |
| 迁移前 `frontend-js/` 双语 DESIGN | `2b4c529bb2980e8a57655834ea8216c3fcda5173`。运行 `git show 2b4c529bb2980e8a57655834ea8216c3fcda5173:frontend-js/DESIGN.md` 或同路径 `DESIGN.zh-CN.md`。SHA-256 分别为 `e8924f231dd9ece608e0a6f3da1551ee64a6a6d0d47ac4005608457a271569b2`、`5e9c7e33425cd3c81de1d348ba26ee0e7554965af38909b37c1a619d0ad3ce25`。形成于目录迁移前的旧链接从此仓内读取方式查阅。 |

## 5. 删除根条款前的全仓承接门槛

共享前置 [FUI-011 r1 终验](../../../.codex/skills/frontend-ui/plans/FUI-011-element-plus-legacy-guidance/checklist.md#human-owner-final-acceptance--当前有效决定) 已登记。PW PM 本轮只读复核了 [FUI-014 r1 有效终验](../../../.codex/skills/frontend-ui/plans/FUI-014-shared-business-table-column-rules/checklist.md#human-owner-最终验收记录)及[共享任务索引](../../../.codex/skills/frontend-ui/PLAN.zh-CN.md)。AIIS 当前本机工作树的共享英文／中文 DESIGN SHA-256 分别为 `d93236dfed010ec06e1009431de18ff3d1c0b421ffe0e11eff8e34826565db59`、`ca88df181f2b6a04651211de94bff6a06f61e2bedf6cc164bcb60dd13c6c5ea9`，与验收清单逐字匹配。从 PW 安装链接读取复核，后续实施和 Verification 在应用任何删除前重复检查共享身份与等效条文。

| r1 §5、§9 的缺口 | 验收后的共享有效条文 | PM 复核结论 |
| --- | --- | --- |
| 现有根 §8 每张适用业务表的重置范围 | [中文列宽规则](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#数据表与本机列宽偏好)／[英文列宽规则](../../../.codex/skills/frontend-ui/DESIGN.md#data-tables-and-local-column-preferences) 第 39、42 行适用于 PW、AW、AIW 每张新增及本次触达的业务数据表，统一提供重置，空表可用，只清当前表并恢复默认。 | 等效承接，覆盖范围包含不可拖拽但属业务数据表的情形。 |
| 列宽偏好仅本机且与业务数据、配置版本和跨设备同步隔离 | 上述双语第 43 行明确使用稳定字段标识、译文不作键、分表用于本机偏好、恢复和失效回退；保存与重置不写业务数据和业务配置版本，跨设备同步须另外批准。 | 等效承接，保留作用域和例外。 |
| 固定操作列与默认约 16 CSS px／侧、单按钮必要留白和右对齐 | [中文操作列规则](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#操作列与行操作)／[英文操作列规则](../../../.codex/skills/frontend-ui/DESIGN.md#action-columns-and-row-actions) 第 50、52 行明确固定最右、表头居中、当前页可见动作和表头取大、默认左右留白、单按钮及弹性余宽、横滚两端可用和默认靠右。已批准的项目变体按各自范围处理。 | 等效承接，业务表范围和旧变体边界保留。 |

FUI-014 关闭的是 r1 所列共享承接缺口。PW 两文件清退、现行入口改指及项目特有内容迁出属于本 r2。若后续安装入口无法解析对应有效共享规则，停止删除直至重新核对。既有任务验收与应用现状仍由本仓记录。

## 6. 验收条件与交付分工

| 验收 | 证据和通过条件 |
| --- | --- |
| AC01 根单入口与共享等效 | 根仅有一条 UI 按需入口；在已安装 AIIS 的工作区解析到共享 SKILL 和两份现项目 README。逐句对照旧根 §8 与 §5 已验收双语锚点及现行指纹，确认三个全仓规则均承接且未扩大新旧项目的适用范围。静态检查保留项目的跨层 manifest／权限、工具链、时间／API／IPC、i18n 和交付规定。解析旧 §10 的同名兼容锚点和 URL 到实际入口。 |
| AC02 两文件清退、规则完整与双语一致 | 交付工作树的两个正式 DESIGN 路径已清退，且无新建通用 DESIGN。对原两文件九个主题逐条登记共享对应、已有 PW 证据或迁移后的 README 含义，不遗漏项目特有的主题、登录、键盘／视口与对比度、组件变体、状态、列表和弹窗。中文、英文的实际值、可访问行为与适用范围一致。 |
| AC03 PW 日期与业务边界 | 按源码、双语 README 与现有业务手册／发布合同静态核对上海业务时间、自然日终点、四页明确范围的 `endInclusive=true`、计划／实绩／任务质量三页可单端、采集历史双端可相等且含七天、清空最近 50 条。四页 PW 调用不改写共用 API 的默认半开区间、真实权限或发布合同。维保／质量页面入口、工作区及服务端分页、页内浮层和关闭保存边界仍可定位。 |
| AC04 当前入链及历史可恢复 | 对跟踪及未忽略的项目文档检查两份删除目标的每条使用。现行根入口、JS 双语 PLAN、README 和适用共享片段可达，现行文档不再以已删除设计为依据。旧 24 条任务引用及验收记录原字节保留，确认两类固定 Git 提交、四个文件对象、哈希及可查阅锚点。用本机 Git 对象验证恢复命令和 README 历史入口，核对本机 r1 原件 SHA-256、原批准和 §9 前置历史可读。Git 对象查阅以本机实测为准。 |
| AC05 纯文档边界及交接 | 检查逐路径变更清单、`git diff --check`、本地出／入链及实际 anchors、双语对照和保护文件差异，记录命令、目标工作树和结果。范围不涉及任何代码、模板、共享 Skill、后端、API／权限、配置、数据、5190 服务、运行或发布动作。应用运行和浏览器验收沿用已验收证据，本次不重跑。不把共享验收转写为 PW 实施或终验。 |

Development 获批后按 §4 精确名单实施、自检、写 `tasks.md`，提交现行入口扫描、逐项承接表、历史回查及保护路径对照。Verification 以 fresh context 独立核对 AC01–AC05 并写 `checklist.md`，最终验收归 Human Owner。回退只恢复本任务的文档变更，两个删除文件可从 §4 固定 Git 对象恢复。保留既有 5190 与相关临时资源状态、其他任务修改和应用事实。共享规范、模板、历史证据、业务手册及发布合同均为只读取证。

## 7. 审阅与决定

2026-12-10（Asia/Shanghai），按 Human Owner 提出的整份清理方向交付 r2 审阅稿。现有共享 FUI-014 r1 已终验，三个表格规则在 §5 逐条核对等效。r2 新增的清退、项目缺项迁移和现行入链改指，等 Human Owner 批准精确 r2 后再执行。

## 8. Human Owner 精确范围批准

2026-12-10（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-FE-014 r2，按第 4 节和 AC01–AC05 实施。」批准前审阅稿 SHA-256 为 `1f7812fd0cdc9c5870cdf04c97ecd8da8450f8dfaea5446fa9f0c8a93d5d5340`。PM 据此登记 `owner_approved`，批准对象为该稿第 4 节精确写入范围及 AC01–AC05。已核对 §5 所列获验收 FUI-014 r1 双语共享规则指纹与本机实际文件一致。§3 的弹窗／页面变体、日期查询两条表格行各移除一个误留的行首加号，修正表格渲染，所有规则文字原样保留。

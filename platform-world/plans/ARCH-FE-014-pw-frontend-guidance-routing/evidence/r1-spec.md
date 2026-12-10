Task ID: ARCH-FE-014
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1 范围；§5 三项全仓承接仍待验证，暂不交 Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: 按任务读取 PW 前端设计规范并保全规则
Owner: Platform World JavaScript 前端
Acceptance Chain Reference: 共享前置任务验收与收尾 → PW PM 复核 → Human Owner 精确范围批准与全仓承接确认 → Development 交接 → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-FE-007 r1, ARCH-FE-008 r1, ARCH-FE-012 r4, ARCH-FE-013 r1, FUI-009 r2, FUI-010 r1, FUI-011 r1, FUI-013 r1, AIIS-SKILL-011 r1

# PW 前端规范按需读取与文档去重

## 1. 目标及依据

根 [AGENTS.md](../../../AGENTS.md) 只留一个按工作内容读取前端规范的入口。PW [中文 DESIGN](../../frontend-javascript/DESIGN.zh-CN.md) 和[英文 DESIGN](../../frontend-javascript/DESIGN.md) 继续承担 PW 当前项目特有的系统约定、已有变体、实装入口和验收范围。等效通用规则引用 AIIS 已安装的 `frontend-ui`，避免后端、采集和部署任务预先读入前端细则。

PM 对照的是当前工作树中的根 AGENTS、PW 双语 DESIGN 及下列有效共享文档。已验收的 [FUI-009 r2](../../../.codex/skills/frontend-ui/plans/FUI-009-pw-validated-ui-rules-and-ant-design-vue-templates/checklist.md#2026-12-10--human-owner-最终验收) 提供模板及通用工作区、列表、弹窗和登录规则的依据；其 PW 时间边界仍明确归项目。已验收的 [FUI-010 r1](../../../.codex/skills/frontend-ui/plans/FUI-010-shared-glass-topbar-and-login-handoff/checklist.md#human-owner-最终验收) 提供玻璃顶栏及登录交接规则；模板上的数值只是模板起点。PW 现用条件按 [ARCH-FE-013 r1](../ARCH-FE-013-pw-date-ui-formal-integration/checklist.md) 和当前两份 DESIGN 核对。旧任务中的不同分页次序、旧组件库示例、旧排版顺序属于历史或其他模板的证据。

[FUI-011 r1 的有效终验](../../../.codex/skills/frontend-ui/plans/FUI-011-element-plus-legacy-guidance/checklist.md#human-owner-final-acceptance--当前有效决定)和[共享任务索引](../../../.codex/skills/frontend-ui/PLAN.zh-CN.md)均记录 `owner_accepted`。本轮复核采用 AIIS 本机正式工作树中的共享落地版本。当前模板和初始化入口分别与已验收的 [FUI-013 r1](../../../.codex/skills/frontend-ui/plans/FUI-013-explicit-template-directory-names/checklist.md#human-owner-最终验收记录)及 [AIIS-SKILL-011 r1](../../../.codex/skills/aiis/plans/AIIS-SKILL-011-explicit-ts-template-path/checklist.md#human-owner-最终验收)一致。此处记录共享规则及入口的复核事实，PW 实施与验收由本任务自己的批准链记录。

## 2. 按需阅读与拟议根入口

拟在根 AGENTS 的 §2 用以下一个列表项承接 UI 文档路由。原 §10 已被 [ARCH-FE-008 的历史交接](../../../plans/ARCH-FE-008-workspace-card-and-pagination-guidance/tasks.md#r1-实施) 引用，在同一项内保留不可见的兼容锚点，链接位置转到阅读入口。

```md
- <a name="10-业务列表卡片布局"></a>涉及 Web 或桌面前端设计、评审、实现或初始化时，按需读取 [frontend-ui](.codex/skills/frontend-ui/SKILL.md)；涉及 PW JavaScript 前端时，同时查阅[项目约定](platform-world/frontend-javascript/DESIGN.zh-CN.md)及其[英文版](platform-world/frontend-javascript/DESIGN.md)。
```

| 实际任务 | 已有入口及用法 |
| --- | --- |
| 界面设计、评审、预览验收 | [SKILL 的使用时机及文档路由](../../../.codex/skills/frontend-ui/SKILL.md#3-文档路由)引到共享 [中文 DESIGN](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md)／[英文 DESIGN](../../../.codex/skills/frontend-ui/DESIGN.md)。涉及 PW 时对照项目约定、主题与在用变体。 |
| 修改已有页面、组件、样式、主题或工程接线 | 阅读共享 DESIGN 的适用章节、[FRAMEWORK](../../../.codex/skills/frontend-ui/FRAMEWORK.md) 与现有源码，按已锁定 Vue／Ant Design Vue 版本查找实际入口。PW 继续使用现有 JS 应用、组件和主题。 |
| 初始化完整项目 | 先按 [aiis 初始化决策和治理入口](../../../.codex/skills/aiis/INIT.md#1-初始化决策)确定交互端和治理结构，再进入获准的技术模板。API-only、Worker-only、Qt 和 CLI 走各自技术入口。 |
| 初始化适用的 Vue 工业 B/S 前端 | 参照 [FRAMEWORK §2.1](../../../.codex/skills/frontend-ui/FRAMEWORK.md#21-可运行模板与初始化流程) 和 [Vue 启动步骤](../../../.codex/skills/aiis/INIT.md#3-web-前端初始化)。工业 Ant Design Vue 默认用 [TypeScript 手册](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-ts/README.zh-CN.md)，明确选择 JS 或已批准保留既有 JS 时用 [JavaScript 手册](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/README.zh-CN.md)。获准后按手册复制模板及锁文件，再跑冻结安装、`test:contract`、构建及需要的本地启动验证。读取 Skill 只确定阅读和实施入口，复制和运行由具体初始化任务授权。更小的 Vue 底座或 React 依各自入口选型。 |
| 查阅或维护存量 Element Plus | 从 [FRAMEWORK §2.2 的存量入口](../../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移)查阅历史列表／页脚、弹窗、看板／控件和固定 Git 归档。现用应用按获准范围维护，独立新增的页面或模块走当前新开发入口，既有应用接入仍由其所属任务批准。 |

项目有效共享入口为已安装的相对链接 `.codex/skills/frontend-ui/`，解析到 AIIS canonical。在安装好的工作区验证它与文档、锚点的可达性。若只读到纯克隆而安装入口缺失，先按项目既有安装方式恢复依赖后再核验。拟议文档链接不使用固定主机路径或绝对软链。

## 3. 根 AGENTS 规则逐项去向

以下共享依据每组均核对了中文和英文 DESIGN。工程接线属于 [FRAMEWORK](../../../.codex/skills/frontend-ui/FRAMEWORK.md)，其既有正文为中文。

| 代号 | 中文／英文共享设计锚点及适用工程章 |
| --- | --- |
| D0 | [适用范围与主题归属](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#适用范围与主题归属)／[Scope and theme ownership](../../../.codex/skills/frontend-ui/DESIGN.md#scope-and-theme-ownership)，FRAMEWORK 的默认技术基线和主题控制链 |
| D1 | [页面布局与工作区](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#页面布局与工作区)／[Page layout and workspaces](../../../.codex/skills/frontend-ui/DESIGN.md#page-layout-and-workspaces)，FRAMEWORK §15、§15.0.1、§15.2 |
| D2 | [壳层与导航](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#壳层与导航)／[Application shell and navigation](../../../.codex/skills/frontend-ui/DESIGN.md#application-shell-and-navigation)，FRAMEWORK §15.6.1 |
| D3 | [卡头状态与帮助](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#卡头状态与帮助)／[Card Header Status and Help](../../../.codex/skills/frontend-ui/DESIGN.md#card-header-status-and-help)，FRAMEWORK §15.3 |
| D4 | [数据表与本机列宽偏好](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#数据表与本机列宽偏好)／[Data tables and local column preferences](../../../.codex/skills/frontend-ui/DESIGN.md#data-tables-and-local-column-preferences)，[FRAMEWORK §15.4](../../../.codex/skills/frontend-ui/FRAMEWORK.md#154-表格与冻结列规则) |
| D5 | [操作列与行操作](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#操作列与行操作)／[Action columns and row actions](../../../.codex/skills/frontend-ui/DESIGN.md#action-columns-and-row-actions)，FRAMEWORK §15.4 |
| D6 | [表格页脚与分页](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#表格页脚与分页)／[Table footer and pagination](../../../.codex/skills/frontend-ui/DESIGN.md#table-footer-and-pagination)，FRAMEWORK §15.4 |
| D7 | [业务弹窗与反馈状态](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#业务弹窗与反馈状态)／[Business dialogs and feedback](../../../.codex/skills/frontend-ui/DESIGN.md#business-dialogs-and-feedback)，[FRAMEWORK §15.7](../../../.codex/skills/frontend-ui/FRAMEWORK.md#157-弹窗结构) |
| D8 | [登录](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#登录)／[Sign-in](../../../.codex/skills/frontend-ui/DESIGN.md#sign-in)，FRAMEWORK §15.6.1 |
| D9 | [主题、适配与验收](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#主题适配与验收)／[Themes, responsive behavior and acceptance](../../../.codex/skills/frontend-ui/DESIGN.md#themes-responsive-behavior-and-acceptance) |
| D10 | [工业 Vue 模板默认值](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#工业-vue-模板默认值)／[Industrial Vue template defaults](../../../.codex/skills/frontend-ui/DESIGN.md#industrial-vue-template-defaults) |

| 来源 | 覆盖判断、目标及检查点 |
| --- | --- |
| 根 §2 PW JavaScript、Ant Design Vue、当前主题、两个页面宿主、模板参考 | D0 和 FRAMEWORK 覆盖技术选型与主题复用通则。PW 双语约定保留现有 Vue 3／Vite／JavaScript、Ant Design Vue 4.2.6、两条页面变体及与模板工程示例的关系；跨端 manifest、Registry、locale／菜单／默认入口／权限职责仍在根。 |
| 根 §3 pnpm、§5 用户可见文案、§6 通用交付检查 | 属仓库工具链、i18n 及交付的共通职责，原规则保持。按需入口仅替换 UI 特定展开条款。 |
| 根 §7 业务及存储时区、API／IPC、事实时间、输入转换和迁移 | 跨前后端、存储和导出边界完整保留在根，包括 `Asia/Shanghai`、`+08:00`、格式及精度兼容、事实语义、历史记录和 Unix／单调时钟等例外。D1 将端点、时区、精度和默认值交给消费项目。PW 双语约定承接仅关于界面的 24 小时制 `YYYY-MM-DD HH:mm:ss` 默认显示、诊断／批准例外、页面或字段旁时区提示与下列四页规则。若拆分 §7 的 UI 专用句，仍保留展示精度与底层精度隔离及跨端时区一致性。 |
| 根 §8 导语、普通列拖拽及最小宽、特殊列固定、弹性列填满、表内横滚 | D0 的项目采用边界、D4 的普通列及特殊列职责和 FRAMEWORK §15.4 工程接线等效。引用通则，检查增加、触达与批准范围的约束仍在，拖拽、重载、重置后填满表体的含义一致。 |
| 根 §8 操作列右固定、表头居中、按可见动作测宽、单按钮必要留边、余宽交弹性列 | D5 覆盖固定、标题、测宽、横滚与余宽。D5 与 FRAMEWORK §15.4 的 16 px 为示例，新设计靠右且允许既有居中按适用合同。PW 双语约定保留默认约 16 CSS px／侧、48 px 参考按钮对应约 80 px 列宽、单按钮不过度撑宽、在用右对齐及 `useTableActionColumn.js`／Ant Table 入口。跨仓库的对齐范围见 §5。 |
| 根 §8 列宽跨筛选、翻页、刷新、切换和重开恢复 | D4 按应用／页面或工作区／表／稳定字段标识恢复的行为等效，保留共享锚点；PW 保留封装和特殊业务分组入口。 |
| 根 §8 本机偏好、稳定键不用译文、不写业务数据或配置版本、跨设备另立范围 | D4 等效覆盖本机与稳定标识，未明确相同的业务持久化与跨设备排除边界。PW 项目约定明确承接原语义，尚缺全仓独立承接证明，见 §5。 |
| 根 §8 每张业务表有重置入口、提示文案、当前表清除、失效回退 | D4 明确可调列宽表的重置和空表保留、文案、复位和失效，适用对象比原文窄。PW 保留原触达范围和专属变体，通用行为引用 D4；全仓适用范围见 §5。 |
| 根 §8 公共组件或工具统一列宽机制、两个 Ant 变体沿用存取工具及表头上方的入口 | D4 与 FRAMEWORK §15.4 提供行为和接线，未指向 PW 实装。PW 双语约定保留 [`tableColumnWidths.js` 的 `useTableColumnWidths`](../../frontend-javascript/src/utils/tableColumnWidths.js) 和两条页面入口；核对当前使用的工具名称与导入。 |
| 根 §9 业务弹窗适用 PW 范围、Ant Modal、三段、参考页面、两个专属宿主 | D7 与 FRAMEWORK §15.7 等效承接三／四段及 Ant Modal；项目双语保留计划／实绩、本地字段管理的参考入口、`standard-form-dialog` 及实际页内宿主。 |
| 根 §9 标题同主卡，内容面单边框和阴影，三段同边距、正文分组及独滚 | D7 及 FRAMEWORK §15.7 等效承接层级、边距、分组和独滚。依在用 PW 约定继续由内容面装饰并保留实际标题参数。 |
| 根 §9 右对齐页脚、只读只关闭、增改取消和保存、共享按钮和尺寸 | D7 和 FRAMEWORK §15.7 承接语义。PW 仅保留按钮规格、在用 `ActionButton`、Ant Button 适用例外及各变体验证。 |
| 根 §9 普通表单、详情、表格、紧凑确认、列宽工具条、取消聚焦与省略标题关闭 | D7／FRAMEWORK §15.7 覆盖分段、导航和取消聚焦；D4／FRAMEWORK §15.4 承接重置工具。PW 保留紧凑窗口与页脚已可退出时省略标题栏关闭、工具说明／选择统计位置与按钮尺寸。 |
| 根 §9 遮罩和 Escape、可关闭时无提交且回焦、嵌套草稿与滚动锁 | D7 及 FRAMEWORK §15.7 覆盖可关闭时的取消、无写入和回焦。共享文档未明确保全嵌套父窗草稿和滚动锁。PW 双语保留含确认窗支持遮罩、允许取消时等效无提交、焦点回归、仅最上层关闭及父窗状态保全、保存时既有关闭限制。 |
| 根 §9 PC／横屏平板、明暗、实际窗口优先与可达／不裁切 | D9 承接按支持视口验收的原则。PW 保留实机尺寸优先、默认 1440 × 900／1024 × 768 CSS px、双语双主题、窄屏／平板竖屏适用条件及登录 390 px 特例；保留标题、页脚可达和内容可滚。 |
| 根 §10 等宽上卡、两个以上可访问工作区、单工作区直接展示 | D1 及 FRAMEWORK §15 等效。PW 保留 `BaseCard`、`card-action-segmented--independent`、无单独标题和底板、与下卡标题左缘对齐的在用约定。 |
| 根 §10 两／三栏、卡头到页脚、时间帮助入口 | D1、D3、D6 等效承接分段、边距对齐和帮助。PW 保留 `PwListCard` 的适用页、插槽边界、布局参数以及页面实际时间字段。 |
| 根 §10 小方框、表头和行复选框居中、选中整行含固定列、布尔编辑仅自身状态 | D4、FRAMEWORK §15.4 承接语义和居中；16 × 16 px、3 px 圆角在共享为示例，PW 保留为项目约定及主题源。 |
| 根 §10 筛选成组换行、按钮与末组同排靠右并底边对齐、局部工具与只读状态 | D1 等效。PW 仍记录同排上下缘对齐的尺寸与换行、示例只读来源、PW 查询／重置行为，纯只读信息与局部动作继续受原业务约束。 |
| 根 §10 分页位置、总数／翻页／页长、跳页、空表和固定页长 | D6／FRAMEWORK §15.4 承接紧接表格、左对齐、控件顺序和空表原则。PW 保留已启用的跳页属于翻页组末尾、页长固定省略选择器、实际档位，以及空表有相同控件但禁用不可用动作。 |

## 4. PW 双语 DESIGN 的拟保留结构

保留现有中文和英文文件路径及公开章节锚点。相同通则在相应章节以共享链接承接。以下行号为当前两个 PW DESIGN 的共同基线，审阅稿用它们定位旧内容，交付后以章节锚点为准。

| 现行主题及位置 | 处理、承接依据与应保留的 PW 特有内容 |
| --- | --- |
| 导语，5 | 复用 D0，交代 PW JS 的应用边界、技术栈及项目约定与共享通则的关系。 |
| 主题、登录与顶栏，7–24 | D0、D2、D8–D10 已覆盖共享布局、动态效果、主题及验证。保留 PW 主题色角色表和实现入口、Ant Design Vue 版本与两个页面前缀，登录品牌、18 px 盾牌、认证壳控件顺序和语言按钮、实际登录／工作区转场及 PW 偏移和断点、玻璃高光及降级行为差异。保留实际窗口、语言主题、390 px 登录、键盘及会话恢复测试矩阵，采用确切的 PW 验收参考值。模板镜像中的组件路径和断点不替换 PW 路径与 768 CSS px 等本地约定。 |
| 页面布局与工作区，26–41 | D1 等效承接两／三段、上卡触发及只读工具语义。保留 PW 两种布局的组件入口、上卡与下卡标题边缘、控件 32 CSS px／R12、标签 13 CSS px／20 CSS px 行高、现有只读内容示例和项目验收条件。 |
| 业务列表卡片，43–58 | D1、D4–D6、D10 承接布局、宽度、工具和空表通则。保留 `PwListCard` 插槽及应用页、24 CSS px 桌面边距和 600 CSS px 及以下 16 CSS px、筛选及结果间距、紧凑空态实用值、工具条所在页面及零选中反馈、当前表格表头／页脚配合、两类列表单行省略与完整值详情、操作列参数、列宽本机边界及小方框的 PW 强约束。 |
| 查询及时间，59–63 | D1 覆盖通用成组换行和「开始／结束」。PW 保留查询应用条件、重置恢复项目默认并更新、全日含止日期、秒级展示、两条时间端点及 `endInclusive=true` 传参契约。计划、实绩、任务质量各许单端；采集历史双端、可相等、最长七天含七天、清空回最近 50 条；保留停机筛选实际布局例。 |
| 分页与卡片余项，64–66 | D6 与 D4 引用通用布局。保留 `PwPagination`、跳页位置、固定页长例外、维保 10／20／50／100 默认 20，及其页面业务输出。缺采与真零、指标完整名称／符号／单位、固定品牌区与原返回顶部入口保留其 PW 使用语义。 |
| 卡头、状态与操作及 Tooltip，68–77 | D3、D5 和 FRAMEWORK §15.3 承接通则。保留 PW 单状态静态、多状态箭头、异常优先与标题／表级动作的现行接线，行操作角色外观和 PW 尺寸。保留 Ant Tooltip 的 `bottomLeft`／`top`、实际浮层宿主与题头时间字段帮助。共享模板的预览／固定浮层接线不能据此宣称 PW 已采用或覆盖 PW 实装。 |
| 弹窗布局，79–95 | D7 和 FRAMEWORK §15.7 承接三／四段、无写入取消、回焦及失败保留。PW 保留实际单层装饰、`standard-form-dialog`、标题 16 CSS px／约 590／1.35、紧凑确认 14／36 CSS px 和 416 或 540 CSS px、普通页脚 40 和表格工具按钮 24 CSS px、可退出时省略标题栏关闭、可关闭条件及嵌套父窗滚动锁。保留曲线设置字段、逐指标排布和局部清空／校验语义。 |
| 维保字段、任务质量变体，97–110 | 各自保留原锚点、实际路由与实现链接。维保字段保留访问范围、三类互斥选项、按记录类型和字段记列宽、页长和浮层定位。任务质量保留上海时间提示、日期／页长／帮助浮层、任务号与目标的弹性列、服务端分页和本地化单位、保存期间的弹窗边界及两页各自销毁／回焦验收。共享的纯计数示例和旧 Element Plus 页脚顺序只作对应模板说明。 |

## 5. 删除根条款前的全仓承接门槛

共享前置「Element Plus 存量指引整理与新开发入口收紧」为 FUI-011 r1，已验收落地并登记共享索引。PW PM 已按共享本机落地版本复核 §3–5 的规则承接、缺口及引用锚点。活动设计与工程入口可达，旧示例集中至 §2.2 的按需入口，PW 变体和验收条件仍由本稿原有边界承接。交 Human Owner 审阅精确范围与下列全仓承接条件，符合 §6 后才由 PW Development 修改根 AGENTS 和 PW 双语 DESIGN。

根 §8 适用于全仓新增或后续触达的业务数据表；§9–10 显式指 PW JavaScript。下面三处对照尚未证明删除根条款后仍有同等全仓约束，不能用 PW DESIGN 的承接代替其他消费方的规则。现有 [AW Console UI 中文手册](../../../automation-world/console-ui/README.zh-CN.md) 已记录该组件应用范围的稳定 `prop`、本机列宽和单表重置，不代表其他组件和消费方已覆盖。

| 根 §8 现行边界 | 共享现状 | 删除原条款前的判定 |
| --- | --- | --- |
| 每张适用业务表提供重置列宽入口 | D4 写明可调列宽表；空表仍可重置 | 核实全仓已有等效有效承接，或另循共享 FUI 明确覆盖；若希望改为只约束可调列宽表，须由 Human Owner 明确批准这项范围收窄。 |
| 列宽仅作为本机 UI 偏好，不写业务数据或业务配置版本，跨设备另立范围 | D4 有本机与稳定键，未明确相同持久化排除项 | 从生效共享或各受影响应用找到原义承接，或在另获批的共享 FUI 补齐；无法证明承接时保留根义务。 |
| 按当前页最宽动作、默认两侧约 16 px、单按钮最小必要留白及行操作靠右 | D5 有可见动作测宽和固定列；对新设计规定靠右，同时允许适用合同中的既有居中。16 px 属示例 | PW 继续明确当前规则；全仓只有明确已有承接或经批准采用共享适用范围后才去重。实际已获批的旧变体按各自合同核对。 |

三处全仓缺口仍须逐条核对承接证据，Element Plus 存量指引整理及新开发入口收紧的验收不能替代该核对。默认先查当前有效承接，证据齐全后才实施根单入口及双语去重。若缺口仍存在，保持现行根条款及作用范围，回 PM 报告。保持全仓原义时，可另起获批的共享 FUI 补齐后再实施；若选用共享的不同适用范围，需由 Human Owner 另明确对应项和影响。批准 r1 的文档范围本身不放行全仓语义缩减。本稿不授予共享仓库写入权限。

## 6. 批准后写入和验证分工

| 角色 | 写入范围 |
| --- | --- |
| PM | 本规格及真实批准历史。审阅阶段只创建本 `spec.md`。 |
| Development | 根 `AGENTS.md`、`platform-world/frontend-javascript/DESIGN.zh-CN.md`、`platform-world/frontend-javascript/DESIGN.md`，以及本任务 `tasks.md`。§5 共享前置已收尾、全仓承接门槛满足、Human Owner 已批准精确范围后才修改三个长期文件。 |
| 协调者 | 批准后只维护 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 的 ARCH-FE-014 对应行。 |
| Verification | Development 交接后，从不继承实施推理的新上下文独立检查获批范围，只写本任务 `checklist.md`。 |

既有角色记录、测试证据、共享 Skill／FRAMEWORK／DESIGN／模板、PW 代码、依赖、配置、接口、权限、服务、数据库、发布和 Git 提交或推送均在排除范围。依 `project-governance`、`aiis` 与 `frontend-ui` 的适用条款实施和核验。在现有工作树按本任务路径对照差异，保留其他任务的工作树改动。只有获批范围变动或现行承接条件变化时才返回 PM 修订。

| 验收 | 可检查结果与证据 |
| --- | --- |
| AC01 根单入口及职责 | 根正文只存在一条 UI 按需阅读入口。以逐段 diff 核对仓库边界、前后端 Registry／manifest 与权限、工具链、跨端时间／存储／API／IPC、i18n 和交付合同原义。检查非 UI 任务可以凭根入口约束继续原工作，无需读取 UI 细节。 |
| AC02 逐条承接先于删除 | 以完成验收与收尾的共享落地版本为基线。Development 记录 §3、§4 各行的旧段、实际中英文目标锚点及等效依据。Verification 独立核对 §5 三项及受影响消费方的适用范围，记录当前承接证据或获批的差异，避免以模板示例冒充业务项目规则。缺同等承接或批准证据时保留原约束，不能声称 AC01 或 AC02 完成。 |
| AC03 双语及业务语义 | 按 §4 同项对照 PW 中英文，删除等效通则正文、留下本地规则与双语共享链接。逐项检查根或 PW 对列宽稳定键与恢复、固定操作列、只读状态、嵌套弹窗／遮罩／Escape／回焦、分页和跳页、窗口与主题、品牌及两条项目变体的适用范围。核对 API 变量名、三页单端和采集历史双端／相等／七天／清空最近 50 条的原义逐项一致。 |
| AC04 安装后的链接与历史入口 | 从根按需条目、PW 双语章节和已知引用反向查验两种语言的目标文档、全套受影响片段和源码入口。用支持 Markdown HTML 兼容锚点的渲染结果或解析结果，验证旧 `#10-业务列表卡片布局` 及百分号编码 URL 实际落到同一阅读条目；锚点字串出现不算完整证据。核对 PW 双语章节现有入链以及 Skill 安装相对路径。历史记录和本地链接配置保持原件。 |
| AC05 三类阅读路径与范围检查 | 用静态路径核对设计／评审、修改存量组件、新建适用工业 Vue 前端三个场景。确认前两个场景能从路由到实际参考并继续使用现有应用；新建场景先进入项目治理，按实际栈选择 TS／请求的 JS 手册。记录 `git diff --check`、Markdown 文件及锚点检查、写入 allowlist、双语核对的退出码与结论。范围纯文档，沿用已验收运行证据；本任务不重建、启动或重跑浏览器行为测试。 |

## 7. 审阅与决定

2026-12-10（Asia/Shanghai），Human Owner 要求 PM 先列规则去向和验收，批准后才调整既有文档。本稿仅供 `ARCH-FE-014 r1` 精确范围审阅。建议先确认 §5 的默认保全路径；出现未覆盖的全仓差异时，先取得有效共享承接或 Human Owner 对具体范围差异的单独明确决定，再进入长期文档写入。回退时仅逆转本任务的文档增量，保全历史和他人并行改动。

Human Owner 进一步明确「收紧之后，这边的arch-fe-014 再进行调整本项目的内容。」该决定登记为 §5 的实施先后顺序。

共享验收后的 PM 复核只更新基线依据、活动入口与前置状态。ARCH-FE-014 r1 从未获批，拟议写入范围、§5 保全条件和 AC01–AC05 保持原义，本稿沿用 r1 的 `draft` 状态。PW Development 仍待 Human Owner 精确批准和全仓承接门槛满足。

## 8. Human Owner 精确范围批准

2026-12-10（Asia/Shanghai），Human Owner 明确回复「好的，批准 `ARCH-FE-014 r1`」。对应批准前审阅稿 SHA-256 为 `96307a7923c53051b262a4de5a68dfbeb7f93106098692989a37fabefcd94f3d`。PM 据此登记 `owner_approved`，批准对象为该稿既定 r1 范围、写入路径、§5 保全条件及 AC01–AC05。三处全仓约束的适用范围仍按 §5 处理，任何具体缩减和共享 AIIS 写入仍需各自授权。

## 9. 批准后的实施前置核对

2026-12-10（Asia/Shanghai），PM 只读复核 [FUI-011 r1 有效终验](../../../.codex/skills/frontend-ui/plans/FUI-011-element-plus-legacy-guidance/checklist.md#human-owner-final-acceptance--当前有效决定)、[共享索引](../../../.codex/skills/frontend-ui/PLAN.zh-CN.md) 和本机 AIIS 当前共享文档。Element Plus 维护及固定历史入口已集中到 [FRAMEWORK §2.2](../../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移)，该共享前置证据可用于本任务。全仓等效承接复核如下。

| §5 既有约束 | 当前证据及保全判定 |
| --- | --- |
| 每张适用业务表有重置列宽入口 | D4 仍将入口要求写给可调整列宽的表格。[DS 表格约定](../../../automation-world/device-simulator/USER_GUIDE.zh-CN.md#11-所有表格的列宽与查看操作) 明确覆盖 DS 各表，[AW Console UI 使用手册](../../../automation-world/console-ui/README.zh-CN.md) 记录库范例与接线，PW 中文 DESIGN 的业务列表卡片节记录相关在用页。现有证据只覆盖这些具体范围。 |
| 列宽仅作为本机偏好，保持业务数据和配置版本隔离，跨设备同步另立范围 | D4 明确本机偏好和稳定键。DS 表格约定明确使用本机 WebView 存储、与 SQLite 和配置版本隔离且不承诺跨设备共享；[SMA 模块说明](../../../automation-world/semantic-mapping-agent/src/app/README.zh-CN.md) 明确界面偏好排除在配置交换之外；[PW 列宽工具](../../frontend-javascript/src/utils/tableColumnWidths.js) 使用本机存储。这些记录证明各自的边界，现有共享和消费方材料尚未提供同等全仓承接。 |
| 固定操作列默认留边、单按钮必要留白和右对齐 | D5 保留通用测宽、固定和新设计靠右，16 px 仍是示例，既有居中依其适用合同。PW 项目 DESIGN 继续明确该应用的默认留白、测宽和对齐。DS 桌面右固定并有窄屏既有变体，CU 记录功能列固定宽度；所核资料尚未建立同等全仓默认值和适用规则。 |

**前置判定：** 精确范围已批准，共享前置已具备复核证据，三处全仓规则的等效承接仍缺可验证依据，暂不交 Development。解除条件按 §5 逐项核实并记录生效的全仓等效承接，例如另获批的共享 FUI 补齐并验收，或受影响消费端有足以覆盖原义的有效契约。若拟采纳不同适用范围，应先取得 Human Owner 对具体差异和影响的单独明确决定。当前保留根条款及作用范围。

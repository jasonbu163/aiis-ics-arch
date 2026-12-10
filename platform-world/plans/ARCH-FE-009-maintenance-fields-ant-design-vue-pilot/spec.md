Task ID: ARCH-FE-009
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-FE-009 r1 及 AC01–AC07，交 Development 按 STD 实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW JavaScript 维保字段管理单页采用 Ant Design Vue
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 6 节
Related Task: ARCH-MAINT-001、ARCH-FE-007、ARCH-FE-008、AIIS::FUI-006
Created: 2026-12-07 Asia/Shanghai
Updated: 2026-12-07 Asia/Shanghai

# PW JavaScript 维保字段管理 Ant Design Vue 单页试点

## 1. 目标与现用依据

在 PW 认证壳中完成现用「维保管理 → 字段管理」的 Ant Design Vue 单页试点。源码仍采用 Vue 3、Vite 和 JavaScript。上卡、列表及新增／编辑弹窗按 [FUI-006 r1 已验收的共享规则](../../../.codex/skills/frontend-ui/plans/FUI-006-shared-ui-design-baseline-and-component-selection/checklist.md)与本规格的 PW 页面变体实现。现用字段配置行为以源码为准。关联任务保留各自的验收事实，本试点独立审批。

| 面向 | 当前源码事实 |
| --- | --- |
| 入口与访问 | [维保 manifest](../../frontend-javascript/src/app/maintenance/manifest.js)懒加载 `FieldsPage.vue`，标题键 `maintenance.fields`，路径 `/maintenance/fields`、路由名 `MaintenanceFields`、pageId `maintenance.fields`、`requiresAdmin: true`。统一 Registry 供 [Router](../../frontend-javascript/src/router/index.js)守卫及 [MainLayout](../../frontend-javascript/src/layouts/MainLayout.vue)菜单消费，两者依 [canAccessRoute](../../frontend-javascript/src/app/moduleManifest.js)校验。访客走登录，非管理员按既有授权回退，角色授权配置也拒绝授予这个 admin-only pageId。 |
| 页面与三类记录 | [FieldsPage](../../frontend-javascript/src/app/maintenance/views/FieldsPage.vue)按 [recordKinds](../../frontend-javascript/src/app/maintenance/records.js)选择 `stop-records`（停机实绩，默认）、`fault-logs`（故障日志）、`maintenance-logs`（保养日志）。该页管理三类各自的自定义字段定义。固定业务字段及状态属于 [RecordsPage](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue)和后端记录输出模型。 |
| HTTP 链路 | [现用 API 入口](../../frontend-javascript/src/app/maintenance/api/records.js)经 [request](../../frontend-javascript/src/utils/request.js)使用项目 API base（前端默认 `/api/v1`），附登录 Bearer 并解成功信封。GET、PUT `/maintenance/field-configs?recordType=<kind>` 均由 [FastAPI 路由](../../backend-python/app/maintenance/api/records.py)和 [get_current_active_admin](../../backend-python/core/deps.py)检查有效活跃管理员。PUT 请求体为 `{ fields }`，两者成功信封的 `data` 为 `{ recordType, fields }`。集成端同名字段读取属于另一条机器授权路径。 |
| 持久化语义 | [FieldWrite／FieldSet](../../backend-python/app/maintenance/schemas/records.py)与 [RecordService](../../backend-python/app/maintenance/services/records.py)校验同一类型整组定义，管理员读取含启用与停用条目，按 `sortOrder` 和 `fieldKey` 排列。类型内禁止重复键及记录输出模型的保留名（camelCase 和原字段名），已保存的键必须保留，类型不能改。相同键可在不同记录类型独立使用。停用保留定义和历史记录值，记录列表依已启用定义显示业务字段。 |
| 复用与文案 | 认证壳、[BaseCard](../../frontend-javascript/src/components/common/BaseCard.vue)、[主题 token](../../frontend-javascript/src/styles/theme.css)、[主题 store](../../frontend-javascript/src/store/theme.js)和 [Vue I18n](../../frontend-javascript/src/locales/index.js)可沿用。当前 `ActionButton`、`TableActionColumn`、`ClientPaginatedTable` 绘制 Element Plus，分别提供操作语义、固定操作列及客户端分页参考。列宽由 [useTableColumnWidths](../../frontend-javascript/src/utils/tableColumnWidths.js)按 `maintenance.fields.<kind>` 持久化。双语键由 [zh-CN](../../frontend-javascript/src/app/maintenance/locales/zh-CN.json)和 [en-US](../../frontend-javascript/src/app/maintenance/locales/en-US.json)的维保字典及现有全局 `common` 提供。 |

设计参考还包括本机 `.local/pw-ant-design-vue-preview/paired/` 的 JavaScript v22 字段工作区、双语候选设计、`review/antd-vue-js-v22/checks.json` 及相应截图。候选只展示总数，并有示例详情、删除和本机样例值。正式页面已有实际分页及管理员读写。可借鉴候选的操作位置、布局与反馈，正式源码从 PW 入口运行，依赖、壳层、数据及证据独立交付。

## 2. 批准后的需求

**R01 单页依赖与隔离。** 在 PW 前端运行依赖中精确加入 `ant-design-vue@4.2.6`，通过当前 `pnpm@11.11.0` 生成本项目 `pnpm-lock.yaml`（当前格式 9.0），保留现有 Vue 3.5.29、Vite 5.4.21、Vue I18n 9.14.5 和 Element Plus 解析。候选锁的 Vue peer 门槛为 `>=3.2.0`，实际兼容性由项目冻结安装和构建验证。依赖只允许 Ant 与其必要的间接解析项，保留项目 pnpm 工作区策略和 Node 22 构建线。局部按需导入 Ant 原语、主题和 locale，通过现有路由懒加载。现有 Vite `manualChunks` 的 `id.includes('vue')` 会命中 Ant 包名，允许在该规则之前仅处理实际解析为 Ant 试点独占的包，例如 `ant-design-vue`、`@ant-design/icons-vue`、`vue-types`，使其留在懒加载图内。沿用其他分包规则。禁止根级 Ant 注册、全局 reset、全局样式选择器和候选额外字体、图标包、模板代码或 fixture 移植。

**R02 页面主题与浮层。** 继续使用认证壳、`BaseCard`、全局主题和语言设置。在本页 `ConfigProvider` 用默认／暗色算法及 Ant 中英文 locale，把现用主色、文字、实底背景、边框、圆角及控件密度映射为页面所需 token，随现有 store 和 `data-theme` 切换。涉及颜色派生时读取已生效的 PW token 值。页面样式限定在本路由容器和其专用浮层内，所有交互原语采用局部 Ant 组件，保留现有全局请求拦截反馈。用本路由拥有、挂在 `document.body` 下的独立宿主承接 Modal 以及页面 Tooltip 和每页条数选项，避开主内容和表格滚动区的裁切。弹窗内 Select 的选项落在同一弹窗的非裁切范围内，位于遮罩之上并能随表单滚动定位。通过 `getContainer`／`getPopupContainer` 显式选择挂载点，挂载完再使用，随页离开清理宿主、浮层和监听。禁止修改壳层 z-index、滚动或全局主题行为。

**R03 上卡和主卡。** 等宽上下卡。上卡从左开始排列三类独立互斥按钮，保留自然顺序、键盘选择、窄屏换行和明确焦点。主卡标题显示当前类型。「新增字段」「刷新」在主卡卡头靠右，刷新最右。把「重置列宽」移到紧接表头上方的专用工具行右端，提示「恢复默认列宽」，工具行与表格可视区同宽并在横滚区外，空表也保留。当前页仅有行内「编辑」，保留固定右列和低强调按钮，无需新增筛选、复选选择、详情、删除或批量功能。加载、空、失败及重试沿用实际工作区，停机、故障和保养的既有标题、字段和状态语义各归原类型。

**R04 表格与原有分页。** 保留稳定 `fieldKey` 行键、列名与顺序、布尔和类型的双语文本。表头、数据行与页脚同宽，页脚采用表头同系列实底，内部横滚时工具行及页脚留在原位。按试点布局从左依次排列总数、上一页／页码／下一页、每页条数选择，留足双语长文案及窄屏换行空间。初始 20 条/页，可选 10、20、50、100。成功空列表保留总数、选择及导航位置，不可用翻页禁用。工作区或每页条数变更回到第一页，普通切页不请求配置，刷新或保存后的总量变化按现用规则限制页码。分页只裁切显示，完整定义集合仍交给保存逻辑。右固定操作列用实底和清楚边界，宽度按表头和当页最宽动作组取大值加左右各约 16 px，空表使用表头及可用最小宽度。保留表头居中，将行内动作在该列内靠右。

**R05 本机列宽。** 字段列保留拖拽和可用最小值，弹性名称列铺满表格余量，窄屏只在表格内横滚。复用共享工具存储键 `aiis-ics-architecture:table-widths:maintenance.fields.<kind>`、稳定字段键、默认 135 px 与最小 100 px，以及失效值回退与重置语义。页面内适配 Ant 的 resize 事件，弹性列按用户实际拖拽变化量保存偏好，复用现成的存取逻辑。保留翻页、刷新、切换工作区、重开后的恢复能力。一次重置只移除当前类型的偏好并恢复默认，不影响其他类型、本机其他页面或业务配置。

**R06 新增、编辑与保存。** 沿用已有字段、正则 `^[a-z][A-Za-z0-9_]{0,63}$`、中英名称去除首尾空白且各 1–120 字符、`string`／`number`／`boolean`、整数列顺序 0–65535 及五项开关 `enabled`、`required`、`showInList`、`editableOnWeb`、`writableViaApi`。新增初始类型 `string`、顺序 0，启用、列表显示、网页可编辑默认为开，其余为关。编辑锁定键和类型。三段式弹窗的标题与卡头同级、正文可独立滚动、右对齐「取消」「保存」。遮罩与 Escape 取消，关闭后焦点回触发项或可用列表落点。校验失败或保存失败保留草稿并显示可读反馈，未载入及保存处理中守住提交条件和重复点击。提交时捕获 `recordType`，向该类的现用私有端点一次 PUT 完整集合（含未显示页和已停用定义），成功使用响应中的列表。保留切换种类、刷新和弹窗关闭或重开时的请求世代保护，迟到响应不能跨类型覆写、关闭或污染后开的弹窗。取消本身不发写请求，已发出的保存依现有 HTTP 语义完成。

**R07 项目规则记录。** 双语 PW DESIGN 增加同义的「维保字段管理 Ant Design Vue 试点」段。记录仅 `/maintenance/fields` 采用的组件库、入口、视觉与交互、顶部重置位置、分页顺序与档位、行操作靠右、弹窗和可复核条件。根 `AGENTS.md` 仅在第 2、8、9、10 节对应条款明确该页可用的页面级 Ant 变体，引用中文 DESIGN。现行项目规则和 Element Plus 实现参考继续适用于其他页面。详细设计及场景留在 DESIGN，任务进度留在 PW PLAN。

## 3. 文件范围及排除项

实施前需批准本 Revision。下表为本任务正式工作树的精确产品文件清单，均相对于仓库根。

| 文件 | 唯一允许的改动 |
| --- | --- |
| `platform-world/frontend-javascript/package.json`、`platform-world/frontend-javascript/pnpm-lock.yaml` | 精确 Ant 直接依赖与必要传递解析。 |
| `platform-world/frontend-javascript/vite.config.js` | R01 的 Ant 专用分包边界。 |
| `platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue` | 页面控件、表格、分页、弹窗、已有状态到新原语的衔接以及局部样式。 |
| `platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js` | 新增单页私有 Ant 主题、locale 桥接，只有该页面可导入。浮层挂载可在页面中处理。 |
| `platform-world/frontend-javascript/src/app/maintenance/locales/zh-CN.json`、`platform-world/frontend-javascript/src/app/maintenance/locales/en-US.json` | 仅当原键和标准 locale 不满足该页时，同步加入该页用户可见或无障碍文案。 |
| `platform-world/frontend-javascript/DESIGN.md`、`platform-world/frontend-javascript/DESIGN.zh-CN.md`、`AGENTS.md` | R07 的单页采用说明及相应引用。 |
| `CODE_INDEX.md` | 登记该页和新增私有桥接，保持其他索引内容。 |

本目录 `spec.md` 归 PM／Human Owner，`tasks.md` 归 Development，`checklist.md` 归 fresh-context Verification，后两份按阶段创建。协调者仅同步 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 的本任务行。临时夹具、浏览器和网络报告、截图、构建及回退证明统一放在仓库根 `archive-origin/ARCH-FE-009-r1/`，记录交付路径和回收条件。

业务定义、记录 CRUD、后端与数据库、权限、路由和菜单装配、认证壳、共享主题与组件、其余 PW 页面、TypeScript、AW/CU、AIW、共享 AIIS 规范和模板、候选预览、现有环境配置、测试套件和其他任务均排除。保留既有 `platform-world/frontend-javascript/FIELD_SETTINGS_GUIDE.zh-CN.md` 删除与 `platform-world/docs/FIELD_SETTINGS_GUIDE.zh-CN.md` 新路径的工作树状态。本范围包含隔离夹具写入，真实后端／数据库写入、服务切换、数据库迁移、Docker 生命周期、Git 提交／推送、发布、部署和其他应用采用均另行决定。

## 4. 独立验收

统一使用正式工作树的项目入口构建和浏览器验证。记录工作树／diff、命令、工具链、模式、退出码和证据路径。在隔离浏览器上下文使用合成用户、业务数据和 HTTP 请求夹具，采用实际 Router、Registry 和 request 链路。正式前端 mock 开关关闭，请求由测试拦截或专用 loopback fixture 响应。运行前绑定独立本机地址和端口，确认目标和夹具后才做带写测试，拦截或拒绝所有未声明 API 和外发写入。浏览器夹具证明前端请求、状态和权限界面行为。服务端权限与持久化由现有源码和隔离证据核对，真实联调需要另行批准的可丢弃后端和数据库。

| 验收项 | 可观测结果 |
| --- | --- |
| AC01 构建与隔离（R01） | 记录 Node 和 pnpm，按锁冻结安装，执行 `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production` 及 `pnpm build`。在独立环境采用合法最小授权数据。核对依赖 diff，确认现有直接依赖解析保留。用构建产物和冷浏览器网络验证登录、直接进入其他页和未授权访问均无试点 JS/CSS 请求，首次实际进本页才加载 Ant 试点代码。检查其他页面公共入口及全局样式的隔离。 |
| AC02 访问与类型（R03、R06） | 管理员从侧栏维保条目和直接打开或重载 `/maintenance/fields` 均可进入，路由、活动菜单和面包屑一致。访客直接进入回到登录。具备其他合法页权限的 supervisor、operator 各自无入口，直达按现有规则回退且不请求字段配置。管理员三种类型的标题、字段和值分别对应所选类型，默认停机。通过静态检查核对 GET 和 PUT 的实际 admin gate，单列前端和服务端证据。 |
| AC03 视觉与主题（R02–R04） | 在正式构建预览的 `1440 × 900` 和 `1024 × 768` 分别覆盖中英、明暗，并留截图。核对上卡、主卡、页脚、正常／空／失败状态、英文长文案、列内容及固定操作，横滚不撑宽壳。会话中主题／语言切换同步到 Tooltip、分页选择和弹窗下拉。提示背景实底、正文对比度至少 4.5:1，键盘聚焦和触屏等效入口可用，Escape 关闭最上层浮层，长弹窗正文滚动且标题、页脚可用，页面离开无残留遮罩或浮层。 |
| AC04 分页和列宽（R04、R05） | 用多于 20 条的数据、空列表和长字段键检查所有档位、边界启停、工作区切换回第一页，以及刷新、翻页、重开。页脚真实翻页，顺序为总数 → 翻页 → 每页条数。v22 纯计数截图只对照页脚样式。每个工作区单独保存和恢复列宽，验证旧宽度可读、失效偏好回退、最小宽度、宽屏填满、窄屏横滚两端均可编辑，以及空表「重置列宽」只清除当前工作区的本机设置。 |
| AC05 数据与失败路径（R03、R06） | 对三种 `recordType` 核对 GET 查询参数和解包。捕获新增和编辑 PUT，逐字段比对请求形状、所属类型及完整数组，覆盖其他页和停用定义。同键在不同类型隔离，固定字段没有配置入口，服务端保留名、重复键和已保存键／类型限制以现用实现为依据。用夹具覆盖成功返单、非法输入、加载失败再刷新、保存失败后重试。遮罩、取消、Escape 和无效输入没有 PUT，连续点击保存只发一次。构造延迟响应并切换类型或打开新弹窗，验证当前页和草稿得到保护。 |
| AC06 非试点回归（R01、R02、R07） | 在相同隔离数据和视口，对照改前基线及候选，在第一次进试点前和离开后浏览 `/maintenance/faults` 与 `/system/user`，另检查 `/auxiliary/stop`、`/maintenance/log` 的既有链接、类型、状态与字段隔离。比较 Element Plus 列表、原有属性和权限、分页、主题、双语、弹窗／浮层及可观察网络。核对试点切出无样式串扰、遮罩、滚动锁和意外请求。核对双语 DESIGN、根 AGENTS 的现场引用及相对链接，差异符合第 3 节，PM 记录与索引不超过实际状态。 |
| AC07 可回退及人工预览 | 在隔离副本仅逆转本 Revision 的产品改动后，按基线锁文件构建，用同一夹具打开原管理员路由，确认 Element Plus、三类工作区、实际分页、本机已有偏好、原 GET／整组 PUT 形状均可用。Development 和独立 Verification 各记录复现条件，交接提供实测可开的本机正式候选 URL、访问身份和夹具方式及适用边界，供 Human Owner 最终验收。 |

## 5. 风险与回退

| 风险 | 范围内处理 |
| --- | --- |
| 锁文件升级旁支依赖、Ant 进入公共 vendor，或样式影响非试点 | 单一直接依赖和窄分包改动，冻结安装、构建大小与冷启动请求对照。方案需要升级现有依赖、覆盖全局注册或调整非试点组件时提请 PM 修订。 |
| 选项浮层被卡片或表格截断、暗色失效、遮罩遮挡、离页留下滚动锁 | 使用路由拥有的容器并验证定位、层级、主题、触控、键盘和卸载。按项目壳回归现用 Element Plus 浮层。 |
| 将样例只计数代替实际分页，或只保存当前页或错误类型 | 用多页、多类型及停用定义的 fixture 比对请求和显示结果。旧列宽键、后端定义和权限持续兼容。 |
| 候选或构建证据清理后难以复现 | 在角色记录中保存 Revision、工作树、命令、环境、截图／请求证据路径及限制。进入实施后，正式源码整合且验收完成时按项目规则回收本任务资源。已存在 v22 资料由原任务管理。 |

回退用基线与获批 diff 的精确文件差异。在隔离副本试演，获授权后才把反向补丁应用于正式工作树，仅撤销本任务对页面、桥接、依赖、分包、相应文案和规则的改动。保留在办变更、角色记录、历史数据与所有本机偏好。真实配置及数据库保持原有状态，回退使用文件级补丁。未来多页或全站迁移、共享 Ant 基础、真实联调与部署另立范围。

## 6. 范围批准与交接

- 2026-12-07 · PM 提交 ARCH-FE-009 r1 草案供 Human Owner 审批。待批准的选择包括将两种视觉顺序和重置位置只应用到本页、以 PW 现有分页及接口行为为验收基线、采用 Ant Design Vue 4.2.6 及本规格文件清单。
- 2026-12-07 · Human Owner 在会话中批准精确范围。批准原话如下。

  > 我批准 ARCH-FE-009 r1 的精确范围和 AC01 至 AC07，按 STD 推进。

- 审批时的草案 SHA-256 为 `f9b3bb1d68c92698a55dd4fa1fd0cfe24c386a60f55775cb2673d976b4aa2f26`。本次登记沿用 r1，第 1–5 节保留审批时的原文。
- 交 Development 按 `frontend-ui`、`i18n-workflow`、`project-governance`、`code-document-indexer` 实施与自检。HTTP 契约对照遵循 `backend-arch` 的命名与响应边界，仅作兼容核对。[共享 DESIGN](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md)和 [PW DESIGN](../../frontend-javascript/DESIGN.zh-CN.md)随任务输入提供。
- Development 交精确 Revision、正式工作树和 diff、依赖和浏览器证据及不足给 fresh-context Verification。Verification 独立核对 AC01–AC07 后由 Human Owner 最终验收。若范围、风险、文件清单或验收实质改变，回到 PM 新 Revision 及再次范围批准。

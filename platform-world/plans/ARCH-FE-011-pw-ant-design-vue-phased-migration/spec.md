Task ID: ARCH-FE-011
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-FE-011 r2 及 AC01–AC08，交 Development 按 STD 继续实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW JavaScript 前端分阶段采用 Ant Design Vue，首批迁移任务质量结果列表
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 7 节
Related Task: ARCH-FE-009、ARCH-FE-010、ARCH-QUALITY-001、ARCH-QUALITY-002、AIIS::FUI-007、AIIS::FUI-008
Created: 2026-12-07 Asia/Shanghai
Updated: 2026-12-07 Asia/Shanghai

# PW JavaScript 前端分阶段采用 Ant Design Vue · r2 规格

归属 [PW PLAN](../../PLAN.zh-CN.md) · [PW 任务目录](../README.zh-CN.md)。

## 1. 目标和定版依据

r2 延续 r1 在 PW 现有 Vue 3、Vite、JavaScript 工程内迁移「质量管理 → 任务质量」`/quality/list`。仅这一条既有业务路由更换页面控件库。从已验收的「维保管理 → 字段管理」提取两页实际共用的主题／语言桥和浮层宿主生命周期。任务质量用同一实际应用入口验证筛选、服务端分页、动态表格及详情／新增／编辑弹窗。r2 增加一份现有测试文件的最小适配，以在 Ant 候选上继续运行原有质量业务断言。

- [ARCH-FE-009 r1 最终验收](../ARCH-FE-009-maintenance-fields-ant-design-vue-pilot/checklist.md#最终验收记录)覆盖 Ant Design Vue 4.2.6 试点、表头重置工具行、表下分页顺序、列宽和局部浮层。既有 Ant 页面行为按该任务验收结果回归。
- [ARCH-FE-010 r1 最终验收](../ARCH-FE-010-pw-blue-teal-theme-auth-shell/checklist.md#human-owner-最终验收)提供青蓝明暗 token、登录、导航与顶栏一次过渡基线。用正式源码核对壳层和主题接入。
- FUI-007 工业 JS 模板提供工单列表的 Table、Pagination、Modal 及共享按钮、表格工具行和操作列参考。使用其已验收的交互与设计规则，由 PW 当前业务入口、依赖和状态承载。 [模板手册](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/README.zh-CN.md) · [工单列表源码](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/src/app/work-orders/views/list/index.vue) · [FUI-007 r1 验收](../../../.codex/skills/frontend-ui/plans/FUI-007-industrial-ant-design-vue-templates/checklist.md)
- [FUI-008 r1 验收](../../../.codex/skills/frontend-ui/plans/FUI-008-ant-design-standard-and-legacy-migration-guidance/checklist.md)及[混用和分阶段迁移规则](../../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移)规定新开发选型和 Element Plus 存量维护边界。每个 PW 存量迁移阶段拥有自己的范围批准、验证和回退。

## 2. 在用页面与共享依赖盘点

以下为 2026-12-07 的只读源码盘点。工作树 HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`，同时包含已验收但未提交的 ARCH-FE-009、ARCH-FE-010 及并行任务改动。由 [Router](../../frontend-javascript/src/router/index.js)进入 [Registry 和 locale 装配](../../frontend-javascript/src/app/moduleRegistry.js)，顺着启用的 manifest、动态导入、页面实际模板及子组件核对。当前启用模块有 34 条路由，其中 32 条到达采用 Element Plus 的业务视图，另有 1 条 Ant 字段配置页、1 条旧质量重定向。角色可见性由 `canAccessRoute` 决定。独立登录路由继续使用 Element Plus。禁用的 `dashboard` 和 `aiis_demo` 只记为存量源码。

| 路由或路由组 | 到达的控件与依赖 |
| --- | --- |
| `/login`、认证壳 | `AuthLayout` 下登录页的 Element Plus 表单、输入和按钮。认证后 `MainLayout` 的容器、侧栏菜单、面包屑、用户资料和改密弹窗同属 Element Plus。两个壳共享 `HeaderUtilityCapsule` 及现有品牌。 [登录](../../frontend-javascript/src/pages/login/index.vue) · [认证壳](../../frontend-javascript/src/layouts/MainLayout.vue) |
| `/quality/list`、`/quality/local-fields`、`/quality/spc`、`/quality/control/:id` | `results/index.vue → QualityList.vue` 使用 Form、Input、DatePicker、Table、Pagination、Dialog。字段设置页另用本地 `QualityFieldForm`，SPC 页仍用 Element Plus 的筛选和表格。隐藏旧入口按已有守卫重定向到任务质量。 [质量 manifest](../../frontend-javascript/src/app/quality/manifest.js) · [结果页入口](../../frontend-javascript/src/app/quality/views/results/index.vue) · [旧入口](../../frontend-javascript/src/app/quality/views/control/index.vue) |
| `/maintenance/fields`、`/auxiliary/stop`、`/maintenance/faults`、`/maintenance/log` | `FieldsPage.vue` 局部导入 Ant，已用自有主题桥和浮层宿主。后三条共用 `RecordsPage.vue`，按记录类型切换 Element Plus 筛选、表格、分页、详情和录入。 [维保 manifest](../../frontend-javascript/src/app/maintenance/manifest.js) · [试点](../../frontend-javascript/src/app/maintenance/views/FieldsPage.vue) · [记录页](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue) |
| `/plan/list`、`/performance/list`，以及两模块各自的 `/shared-fields`、`/local-fields` 子路径 | 两个业务列表入口都实例化 `plan/components/TaskPage.vue`，共用 Element Plus 筛选、表格、分页及分支表单。共享字段与本地字段两组路由各共享 Plan 视图和字段表单。 [Plan manifest](../../frontend-javascript/src/app/plan/manifest.js) · [Performance manifest](../../frontend-javascript/src/app/performance/manifest.js) · [TaskPage](../../frontend-javascript/src/app/plan/components/TaskPage.vue) |
| `/auxiliary/shift`、`/auxiliary/price`、`/monitor/consumption`、`/energy/observations/{admin,data}` | 班次视图用 Element Plus 的日期、表格、分页和排班编辑弹窗。能源单价用现价卡、日期历史表、`ClientPaginatedTable` 和新增／详情弹窗。能耗曲线用当前筛选原语和 `CurveChart`，能源配置／数据经包装页到 `EnergyAdmin` 等存量面板。 [班次](../../frontend-javascript/src/app/auxiliary/views/shift/index.vue) · [Energy manifest](../../frontend-javascript/src/app/energy/manifest.js) · [单价](../../frontend-javascript/src/app/energy/views/price.vue) · [能源面板入口](../../frontend-javascript/src/app/energy/views/admin.vue) |
| `/acquisition-data/{realtime,history,sources}` | 实时与历史页用 Element Plus 筛选和表格。历史页另有服务端分页与 `HistoryDetailDialog`，来源页另有分页及维护弹窗。 [采集 manifest](../../frontend-javascript/src/app/acquisition-data/manifest.js) · [历史页](../../frontend-javascript/src/app/acquisition-data/views/history/index.vue) · [来源页](../../frontend-javascript/src/app/acquisition-data/views/sources/index.vue) |
| `/equipment/{production-parameters,drive,temperature,cleaning}`、`/monitor/{temperature,drive,cleaning}`，以及两模块各自的 `/observations/{admin,data}` 子路径 | 各组共享设备卡片或过程曲线入口，继续使用现有 Element Plus 筛选、标签、浮层及图表桥。两个数据管理入口到 `equipment/components/observations/RecordList.vue`，配置页携带各自的表格和业务弹窗。 [设备 manifest](../../frontend-javascript/src/app/equipment/manifest.js) · [过程 manifest](../../frontend-javascript/src/app/monitor/manifest.js) · [共享记录列表](../../frontend-javascript/src/app/equipment/components/observations/RecordList.vue) |
| `/system/user` | 管理员用户列表用 Element Plus 的查询、表格、分页、角色和账号维护弹窗，业务风险包含账号操作。 [系统 manifest](../../frontend-javascript/src/app/system/manifest.js) · [用户管理](../../frontend-javascript/src/app/system/views/user/index.vue) |

`main.js` 安装 Element Plus 及其样式，`App.vue` 提供该库全局 locale。 `ActionButton.vue` 渲染 `el-button`，`TableActionColumn.vue` 渲染并量测固定右侧的 `el-table-column`，`ClientPaginatedTable.vue` 渲染 `el-pagination` 并切客户端数据。请求拦截层仍有 Element Plus 全局反馈。可直接复用的库无关基础包括 `BaseCard.vue`、`useTableColumnWidths`、PW theme store／CSS token 与 Vue I18n。主题控制链由 store 维护根 `data-theme`，Ant 试点从根读取真实生效的语义 token。 [应用入口](../../frontend-javascript/src/main.js) · [根视图](../../frontend-javascript/src/App.vue) · [按钮](../../frontend-javascript/src/components/common/ActionButton.vue) · [操作列](../../frontend-javascript/src/components/common/TableActionColumn.vue) · [客户端分页](../../frontend-javascript/src/components/common/ClientPaginatedTable.vue) · [列宽工具](../../frontend-javascript/src/utils/tableColumnWidths.js) · [请求入口](../../frontend-javascript/src/utils/request.js)

### 首批选择

任务质量有四项实际筛选，按任务号、目标及创建起止时间生成服务端列表查询。该页已有分页、固定右操作列、动态字段与本机列宽，以及读详情、人工新增和编辑。`QualityList.vue` 只有 `results/index.vue` 一个渲染入口，适合用单页覆盖最常见的列表和表单交互，并验证两库在同一应用壳中共存。维护边界以这一路由的组件和既有 facade 为准。 [QualityList](../../frontend-javascript/src/app/quality/views/results/QualityList.vue) · [质量 API facade](../../frontend-javascript/src/app/quality/api/index.js)

| 候选 | 取舍依据 |
| --- | --- |
| `/auxiliary/price` | 独立单页，有日期查询、可调表格、详情和新增。历史分页在前端裁切已读取结果，录入有按小时合并的独立条件。适合后续验证日期与客户端分页。 |
| `/acquisition-data/history` | 独立历史页，有筛选、服务端分页和只读详情。可独立验证大表及历史查询。 |
| `/plan/list`、维保记录 | 具备典型筛选、表格、分页和编辑，直接改用的组件会波及实绩或三类维保记录。共享表单、授权条件和业务流程需要按同一组消费者批准。 |
| `/system/user` | 可覆盖筛选、分页和表单。账号与角色动作适合在独立系统管理范围内验证。 |

## 3. r2 拟批准的需求

**R01 路由与依赖。** 在 `QualityList.vue` 内按需导入 Ant Design Vue 4.2.6 的实际原语。沿用现有 `package.json`、`pnpm-lock.yaml`、Vite Ant 专用分包例外和动态导入图。路由名 `QualityList`、pageId `quality.list`、侧栏、面包屑、默认入口、守卫、locale 装配及现有登录与权限合同继续有效。现有 `BaseCard` 维持卡片；本页的按钮、表格操作列与分页转用 Ant 原语并沿用其 PW 交互语义。共享 Element Plus 组件和请求通知层继续服务原调用方。候选预计无需依赖、锁文件或分包改动。如证据表明必须调整，记录阻塞并回到 PM 修订精确范围。 [依赖](../../frontend-javascript/package.json) · [锁文件](../../frontend-javascript/pnpm-lock.yaml) · [分包](../../frontend-javascript/vite.config.js)

**R02 两页复用和隔离。** 从试点 `fieldsAntTheme.js` 提取现用的明暗算法、主题 token 映射及中英 locale，从 `FieldsPage.vue` 提取挂载和移除页面专属浮层宿主的生命周期，共用一个 PW 前端模块，由两个懒加载页面直接或经现有试点桥消费。各页独立传入前缀与挂载样式名，保留 Fields 现有前缀及组件 token，并将该页交互、监听和业务状态留在原页。将 Ant `ConfigProvider` 保留在页面内，暗色实底前景、聚焦色及对比度以 PW 当前 CSS token 为准。页面 CSS 和 Teleport 内容限定在各自路由和宿主命名空间。Modal 用页面拥有的 `body` 宿主；Tooltip、日期选择、页大小和 Select 显式选取同页容器，弹窗内下拉位于遮罩上方，并在正文滚动时保持定位。离页后撤销本页监听、浮层、滚动锁及临时宿主。应用壳、全局样式、组件注册和全局 reset 保持现有入口。 [试点主题桥](../../frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js) · [主题](../../frontend-javascript/src/styles/theme.css)

**R03 筛选、表格、工具行和分页。** 保留单主卡与现有四项筛选。查询、重置成组靠右，窄屏与末组筛选一起换行。主卡有权限时显示「新增」，「刷新」在最右。把「重置列宽」移到紧贴表头上方、横滚区外的等宽工具行右端，保留在空表，提示「恢复默认列宽」。保持固定字段、按配置可见的动态列、缺失值文本、行键、加载、空、失败和重试。普通列可拖拽，沿用列的默认和最小值；弹性标识列吸收剩余宽度，操作列保持最右固定及明暗实底，表头居中，操作组靠右，按表头与当页可见的最宽操作组定宽并保留约 16 px 双侧留白。沿用 `aiis-ics-architecture:table-widths:quality.results`，固定字段原键和 `item.<name>`，包括改前有效值、原有字段下限和失效值回退。重置仅清本表本机偏好。按试点的总数 → 翻页 → 每页条数顺序，主卡内页脚与表同宽、左对齐并置于横滚区外。保留默认 20 与 10、20、50、100 档，以及当前有效页和越界回退语义。搜索和重置从第一页重新加载。每次翻页或条数变化走服务端请求，空列表保留分页位置及档位，无可用页禁用翻页。仅在页组件内处理现有壳最小宽度下的平板内容收敛。 [现用表格与请求](../../frontend-javascript/src/app/quality/views/results/QualityList.vue)

**R04 业务与交互相容。** 沿用 `GET /quality/results`、`GET /quality/results/by-task/{taskNo}`、`POST /quality/results` 和 `POST /quality/results/upsert`。新增继续走现有带凭据的 facade 函数，保留对 HTTP 201 成功与 `outcome: created` 及失败信息的处理。列表保留空过滤字段省略、去除任务号／目标首尾空白、创建时间开始含／结束不含、请求字面 `+08:00` 及已有时间字段语义。按现有 `getQualityResult` 和动态字段配置展示详情，继续区分 `visible`、`enabled`、`editable`、`isNullable`，保留已有链接判定、新窗口和安全属性。保留仅支持的角色写入、编辑入口出现条件及校验。新增继续提交 `{ taskNo, items }` 加非空可选 `targetKey`，只携带用户在新增时填写的字段；编辑只提交原形状的有变更字段，无改动保存关闭且无请求。按现有语义分别保留缺省、空串、显式 `null`、数字 0 和布尔 `false`，以及可空数值／链接的既有转换、数字与 URL 校验。保留列表、详情世代保护和错误反馈，阻止同一次保存重复提交。查看弹窗仅「关闭」，新增／编辑为「取消」「保存」，标题与卡头同级，正文可滚，页脚右对齐。可关闭时遮罩、Escape 或取消清本次弹窗草稿并恢复焦点；保存处理中沿用关闭限制。校验、接口失败保留草稿，成功关闭并刷新，编辑保存失败继续提示核对最新记录。 [前端请求](../../frontend-javascript/src/app/quality/api/index.js) · [后端路由与角色](../../backend-python/app/quality/api/results.py) · [原业务验收](../../../plans/ARCH-QUALITY-002-manual-results-and-legacy-retirement/checklist.md)

**R05 项目规则。** 在双语 PW DESIGN 记录两库并存、两页采用边界、库无关共享语义及任务质量实际做法。更新现有「主题、登录与顶栏」内桥接描述、业务列表卡片／卡头／Tooltip／弹窗对在用 Element Plus 与具名 Ant 页的适用处、试点段的范围取值，并追加可引用的任务质量 Ant 变体。根 `AGENTS.md` 只修改 §2 组件库及路由指引、§8 列宽及固定操作、§9 弹窗、§10 卡片及分页中和本次采用直接相关的条款。Ant 变体限 `/maintenance/fields` 已批准范围及本 Revision 的 `/quality/list`。现有 Element Plus 参考继续适用于其他存量页面。 [PW DESIGN](../../frontend-javascript/DESIGN.zh-CN.md) · [根 AGENTS](../../../AGENTS.md)

## 4. 文件范围及排除项

本轮由 PM 提交本 `spec.md` 的 r2 草案。Human Owner 明确批准精确 r2 后，Development 的正式写入限下列相对仓库根路径。

| 文件 | 改动边界 |
| --- | --- |
| `platform-world/frontend-javascript/src/app/quality/views/results/QualityList.vue` | 页面内 Ant 原语、模板、作用域样式与控件事件适配。保留现有业务状态、条件与 API facade。 |
| `platform-world/frontend-javascript/src/components/common/usePwAntPage.js` | 新增两页真实共用的 PW 主题／locale、页面专属浮层宿主创建和卸载。由维保字段管理和任务质量的懒加载入口消费。 |
| `platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js` | 接入上述共享主题，保留 Fields 的专用前缀及原 token 行为。 |
| `platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue` | 仅替换为共用宿主生命周期的接线。试点 UI、样式、数据、列宽、分页及弹窗现有行为作为原样回归基线。 |
| `platform-world/frontend-javascript/src/app/quality/locales/zh-CN.json`、`platform-world/frontend-javascript/src/app/quality/locales/en-US.json` | 可选。现有 `quality.results`、`common` 和 Ant locale 无法覆盖的新分页标签或无障碍名称才成对补齐，避免全局文案变更。 |
| `platform-world/frontend-javascript/DESIGN.md`、`platform-world/frontend-javascript/DESIGN.zh-CN.md`、`AGENTS.md` | R05 范围内的双语设计说明和精确根条款。 |
| `CODE_INDEX.md` | 登记新增的共用模块、两处调用以及原试点主题桥现有条目的职责调整。 |
| `platform-world/frontend-javascript/tests/module-registry/quality-results.test.mjs` | 必须适配的现有测试文件。仅调整现有 Vue setup 测试的 Ant 组件导入处理和 PW 共享桥替身，以及三项 `QualityList.vue` 用例中依赖旧库的模板绑定与关闭入口。用 Ant Modal 的实际 `maskClosable` 绑定和关闭处理函数验证可取消及保存中关闭保护。表格格式化调用核对 Ant 行插槽传入同一字段键和值。保留原用例、业务断言及其筛选、链接、时间、增量提交、重复提交和错误草稿覆盖。该文件另外两项用例保持原有断言和运行路径。 |

Development 获批后在现有 `tasks.md` 中登记精确 r2 并保留 r1 记录，收到 r2 的 `developer_handoff` 后 fresh-context Verification 创建 `checklist.md`。协调者只同步本任务在 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 中的行。临时基线、脚本、合成 HTTP 数据、截图、日志、浏览器状态与构建产物沿用根目录 `archive-origin/ARCH-FE-011-r1/`，保留协调者已存的 r1 证据，按 Revision 标注后续证据。

排除项包括其他业务页面、共用 Element Plus 组件、全局入口与样式、认证和侧栏实现、Registry／manifest／路由／权限、API 或业务逻辑变更、前后端配置与依赖锁、后端与数据库、上表之外的正式测试文件、共享 AIIS 模板与 skill、AW／CU、AIW、TypeScript 前端与消费项目。隔离浏览器夹具允许合成写入。真实服务／数据库写入、设备操作、环境切换、Docker 生命周期、发布、部署和 Git 提交／推送属于另行授权。保留现有所有任务的工作树差异和记录。

## 5. 分阶段验证与验收

先对改前工作树的真实路由留业务和壳层基线，再对整合到正式工作树的候选独立构建；最后在隔离副本逆向演练。Development 自检和独立 Verification 都记录 Revision、正式工作树、产品 diff、命令、环境、退出码和证据。浏览器用实际构建产物与真实 Router／Registry／API facade，正式 mock 和演示账号开关关闭，访问独立回环端口与合成角色。写用例在任务专属 HTTP 夹具内执行，拒绝未声明请求及外发写入，合法链接用隔离地址提供可点击样本。服务端角色与数据契约用源码核对，浏览器证据覆盖前端行为。

| 项目 | 可观察的通过条件 |
| --- | --- |
| AC01 源码盘点与基线 | 从启用的 Registry、Sidebar 与实际页面导入复核第 2 节的路由、共享调用和分类。记录能力矩阵及改前 Task Quality 的过滤、分页、弹窗和本机存储样本，核对 FE-009/010 已验收范围和工作树改动。新共享模块两个直接或间接消费者均可追溯。 |
| AC02 冻结构建与懒加载 | 记录 Node、pnpm，执行 `pnpm install --frozen-lockfile`、`pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build`。原有 134 项模块测试全部通过，包含同一测试文件中因迁移而适配的三项。保留用例和业务断言，零跳过。核对依赖和锁差异、构建 manifest 的静态／动态传递依赖以及冷浏览器请求：登录、授权的非 Ant 页和无权限直达均不加载 Ant 专属资源；进入任一 Ant 路由才加载其所需，允许两页共享 Ant chunk，先入 Fields 不加载 QualityList 页面专属资源。报告额外资源大小与构建告警。 |
| AC03 路由、权限和查询 | 访客直达先去登录，授权身份从侧栏或直达／重载可用，活动菜单、页名和面包屑相符。以非管理员有／无 `quality.list` grant 对照菜单和回退，未授权无质量请求；按现有条件验证新增／编辑，含有无可编辑字段的数据。核对旧路径重定向。通过真实交互捕获 GET，覆盖空条件、文本 trim、两端时间边界、清空、刷新、较快查询乱序。至少在一个非上海浏览器时区核验筛选的上海墙上时间和 `+08:00`，核对详情时间展示和安全链接。 |
| AC04 布局、主题和浮层 | 在 `1440 × 900`、`1024 × 768` CSS px 分别覆盖双语、明暗，留截图和必要量测。对照基线验证固定和浮动侧栏状态的新页实际内容宽度，核对卡头、筛选、工具行和分页对齐，动作可达且页内容的横向滚动留在表格内。平板收敛按实际可用区核验，壳的既有最小宽度仍由原壳管理。检查中英文长标签、长弹窗、表头溢出提示、日期和布尔下拉实底、层级、正文滚动定位、键盘 Tab/Enter、焦点回落、Escape 关最上一层及触屏等效路径。运行中切换主题和语言，按实际底色量测普通文字 4.5:1、操作图标和焦点至少 3:1。 |
| AC05 表格与分页 | 用超过 20 条、空列表及长动态字段覆盖所有档位、真实服务端翻页、筛选回页一、空结果和尾页越界回退。除必要的越界纠正，单次控件动作发一次有效查询，列表展示服务端返回页。用改前本机偏好、非法偏好与变更后的动态列验证恢复和回退，核对拖动下限、弹性铺满、固定动作和水平滚动两端均可操作。翻页、刷新、路由往返和重载保留宽度。重置仅删本表键，不影响试点三个类型的偏好或业务配置。 |
| AC06 弹窗和写入 | 以详情、创建、编辑各跑真实路由及 facade，检查遮罩、取消、Escape、无改动、无效输入均无写入。夹具记录新增和编辑的准确路径、方法、body 和认证，覆盖空／缺省／清空、0、false、字段配置、无效数字或链接、成功只保存一次及列表刷新。覆盖加载与详情失败、请求迟到、校验错误、创建冲突／422／401／403、编辑保存失败与草稿重试，重复提交保护、关闭重开和焦点回落。 |
| AC07 已验收页面和壳回归 | 在进任务质量前及离开后，对照 `/maintenance/fields` 三个类型的取数、整组保存、分页、列宽、重置工具行、弹窗、主题和语言，比较已验收几何及交互。另验模块邻页 `/quality/local-fields` 及非同模块 `/system/user` 的 Element Plus 列表和浮层。核对真实登录、授权默认入口、恢复会话、侧栏、面包屑和顶栏工具，并验证成功登录仍仅一次展开，刷新和导航不重播。主题和 UI 样式没有跨页面串扰，切出后旧浮层、导航焦点及滚动锁均按原合同清理。 |
| AC08 文档、交付和可回退 | 精确核对允许文件、双语设计与增量 locale、根 AGENTS 的四处范围及索引链接。基于本任务实施前的工作树内容，在隔离副本逆向本任务的产品差异和唯一获批的测试文件差异，核对测试文件恢复改前字节，按基线锁重建。用相同夹具验证原 Element Plus 任务质量筛选、服务端分页、读写及原本机偏好；同时验证维保 Ant 试点和青蓝登录顶栏仍可用。提供实际打开过的候选 HTTP URL、合成登录与数据前提及复验记录，供 Human Owner 最终验收。 |

## 6. 风险、回退与后续候选

- **组件事件兼容。** Ant 的日期值、条数变更和空值选项可能与现有组件事件不同。以改前请求和 UI 行为作为对照，验证同一次查询或保存的次数、上海时间、显式清空值和服务端翻页。
- **样式和资源跨页。** 根壳含 Element Plus 样式及 1280 px 最小宽度，两种库的浮层可脱离业务 DOM。以应用实际主题为源，逐页定义命名空间和浮层宿主。用平板实测和冷加载依赖图验证，若需要壳或构建范围变化，交 PM 重审。
- **正式树中的既有差异。** Development 在任何产品编辑前记录候选文件改前内容／指纹、原缺失路径、工作树差异和原接受任务的证据。回退以本任务相对改前工作树的精确产品及测试补丁为准，在隔离副本验证反向应用及构建可复现性。正式回退须 Human Owner 授权，仅撤本任务获批差异并保留角色记录、其他工作、用户业务数据及本机偏好。涉及并行同文件改动时先按差异归属核对可逆性。

后续波次仅为待审候选。完成 AC01–AC08 并取得本 Revision 最终验收后，再为下一波次提交精确范围、共用调用者清单、适用规范、回归和回退证据。

| 可评估的下一波次 | 前置证据 |
| --- | --- |
| 独立列表与只读查询 | 优先复核 `/auxiliary/shift`、`/auxiliary/price` 或 `/acquisition-data/history`。按各自日期、分页读写语义和权限划定单页，验证可用的页面内迁移与局部回退。 |
| 共用业务页面与配置 | 维保三类记录、计划／实绩列表和共享字段、质量配置与采集来源按实际共享组件及业务权限分析调用者。验证已验收页面隔离，确定按成组消费者统迁或明确拆分的获批边界。 |
| 观测、统计、系统管理与应用壳 | 设备／过程／能源观测、SPC 先验证共享视图、图表、浮层和配置权限；用户管理需有独立账号操作夹具。全局组件、样式或依赖清退另作 PW 应用决策，先证明剩余 Element Plus 调用者及过渡方案。AW／CU、AIW、共享模板与消费项目采用各归对应所有者和任务。 |

## 7. Revision 记录与交接

2026-12-07（Asia/Shanghai）· Human Owner 批准 ARCH-FE-011 r1 的精确单页范围和 AC01–AC08。获批完整规格及原话见第 8 节。已登记批准的 r1 规格 SHA-256 为 `6426d0deb0320f24a9715b9cac3215db88795e49713e396c54f2ced09425cd8f`。

2026-12-07（Asia/Shanghai）· r1 Development 自检发现批准文件边界与 AC02 的全量模块测试相冲突。改前基线 `pnpm test:modules` 为 134 项通过。候选 131 项通过，三项 `QualityList.vue` 用例在 `new Function` 装载阶段因 Ant 的默认与命名混合导入语句转换报语法错误。现有替身缺少 Ant／PW 主题与宿主桥，现有模板断言也依赖 Element Plus 的 `close-on-click-modal`、关闭回调和旧表格插槽。候选日志与改前全量测试日志分别保存在 `archive-origin/ARCH-FE-011-r1/dev-r1-dev-build-suite.log` 和 `archive-origin/ARCH-FE-011-r1/coordinator-baseline-tests.log`。Development 暂停正式写入，唯一待增列的测试文件字节与改前基线一致。r1 自检尚未交接，既有实施记录和协调者保存的任务证据保留。 [r1 Development 记录](tasks.md) · [现有测试源码](../../frontend-javascript/tests/module-registry/quality-results.test.mjs)

2026-12-07（Asia/Shanghai）· PM 提交同一 Task ID 的 r2 草案。实质增量为一个现有测试文件的定向适配，AC02 明确现有全量用例继续通过，AC08 将该测试文件纳入精确逆向差异。r1 的产品范围、其他验收条目和业务边界沿用原文。r2 待 Human Owner 明确批准，正式写入保持暂停。

2026-12-07（Asia/Shanghai）· Human Owner 在会话中明确批准 r2，原话如下。

> 我批准 ARCH-FE-011 r2 的精确范围和 AC01 至 AC08，按 STD 推进。

批准时的 r2 草案 SHA-256 为 `d2c5ececdba27cbf1fa5ae16f7c9d2d65e308c926d2ef1f025fce2a9e5ab33cb`。第 1–6 节和第 8 节沿用批准时的原文。

范围获批后交命名 Development 核对正式工作树的 r1 既有差异及改前基线，按 r2 继续并在现有记录中追加新 Revision 的实施和自检。按 `frontend-ui`、`project-governance`、`code-document-indexer` 执行，用户可见或无障碍文案适用 `i18n-workflow`，业务字段和 HTTP 对照适用 `backend-arch` 的兼容边界。交接注明正式候选指纹、DEV self-check、证据、目标可用状态及临时资源。随后交 fresh-context Verification 逐项独立核验并由 Human Owner 最终验收。范围、风险、文件清单或验收标准发生实质变化时，回到 PM 新 Revision 及范围批准。正式源码整合、必要证据保留并完成最终验收后，协调者按归属收尾本任务的临时资源。

## 8. 冻结的 r1 规格

以下为登记范围批准后的 ARCH-FE-011 r1 完整原文，供核对历史批准及原始范围。当前待审条款见第 1–7 节。

<details>
<summary>ARCH-FE-011 r1 原文</summary>

> ````markdown
> Task ID: ARCH-FE-011
> Revision: r1
> Status: owner_approved
> Owner Role: PM
> Allowed Writers: PM, Human Owner
> Handoff: Human Owner 已批准精确 ARCH-FE-011 r1 及 AC01–AC08，交 Development 按 STD 实施与自检
> Workflow Mode: STD
> Execution Mode: agent_team_same_session
> Task Namespace: aiis-ics-arch
> Classification: root
> Capability: PW JavaScript 前端分阶段采用 Ant Design Vue，首批迁移任务质量结果列表
> Owner: AIIS ICS Architecture Platform World
> Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 7 节
> Related Task: ARCH-FE-009、ARCH-FE-010、ARCH-QUALITY-001、ARCH-QUALITY-002、AIIS::FUI-007、AIIS::FUI-008
> Created: 2026-12-07 Asia/Shanghai
> Updated: 2026-12-07 Asia/Shanghai
>
> # PW JavaScript 前端分阶段采用 Ant Design Vue
>
> 归属 [PW PLAN](../../PLAN.zh-CN.md) · [PW 任务目录](../README.zh-CN.md)。
>
> ## 1. 目标和定版依据
>
> r1 拟在 PW 现有 Vue 3、Vite、JavaScript 工程内迁移「质量管理 → 任务质量」`/quality/list`。仅这一条既有业务路由更换页面控件库。从已验收的「维保管理 → 字段管理」提取两页实际共用的主题／语言桥和浮层宿主生命周期。任务质量用同一实际应用入口验证筛选、服务端分页、动态表格及详情／新增／编辑弹窗。
>
> - [ARCH-FE-009 r1 最终验收](../ARCH-FE-009-maintenance-fields-ant-design-vue-pilot/checklist.md#最终验收记录)覆盖 Ant Design Vue 4.2.6 试点、表头重置工具行、表下分页顺序、列宽和局部浮层。既有 Ant 页面行为按该任务验收结果回归。
> - [ARCH-FE-010 r1 最终验收](../ARCH-FE-010-pw-blue-teal-theme-auth-shell/checklist.md#human-owner-最终验收)提供青蓝明暗 token、登录、导航与顶栏一次过渡基线。用正式源码核对壳层和主题接入。
> - FUI-007 工业 JS 模板提供工单列表的 Table、Pagination、Modal 及共享按钮、表格工具行和操作列参考。使用其已验收的交互与设计规则，由 PW 当前业务入口、依赖和状态承载。 [模板手册](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/README.zh-CN.md) · [工单列表源码](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/src/app/work-orders/views/list/index.vue) · [FUI-007 r1 验收](../../../.codex/skills/frontend-ui/plans/FUI-007-industrial-ant-design-vue-templates/checklist.md)
> - [FUI-008 r1 验收](../../../.codex/skills/frontend-ui/plans/FUI-008-ant-design-standard-and-legacy-migration-guidance/checklist.md)及[混用和分阶段迁移规则](../../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移)规定新开发选型和 Element Plus 存量维护边界。每个 PW 存量迁移阶段拥有自己的范围批准、验证和回退。
>
> ## 2. 在用页面与共享依赖盘点
>
> 以下为 2026-12-07 的只读源码盘点。工作树 HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`，同时包含已验收但未提交的 ARCH-FE-009、ARCH-FE-010 及并行任务改动。由 [Router](../../frontend-javascript/src/router/index.js)进入 [Registry 和 locale 装配](../../frontend-javascript/src/app/moduleRegistry.js)，顺着启用的 manifest、动态导入、页面实际模板及子组件核对。当前启用模块有 34 条路由，其中 32 条到达采用 Element Plus 的业务视图，另有 1 条 Ant 字段配置页、1 条旧质量重定向。角色可见性由 `canAccessRoute` 决定。独立登录路由继续使用 Element Plus。禁用的 `dashboard` 和 `aiis_demo` 只记为存量源码。
>
> | 路由或路由组 | 到达的控件与依赖 |
> | --- | --- |
> | `/login`、认证壳 | `AuthLayout` 下登录页的 Element Plus 表单、输入和按钮。认证后 `MainLayout` 的容器、侧栏菜单、面包屑、用户资料和改密弹窗同属 Element Plus。两个壳共享 `HeaderUtilityCapsule` 及现有品牌。 [登录](../../frontend-javascript/src/pages/login/index.vue) · [认证壳](../../frontend-javascript/src/layouts/MainLayout.vue) |
> | `/quality/list`、`/quality/local-fields`、`/quality/spc`、`/quality/control/:id` | `results/index.vue → QualityList.vue` 使用 Form、Input、DatePicker、Table、Pagination、Dialog。字段设置页另用本地 `QualityFieldForm`，SPC 页仍用 Element Plus 的筛选和表格。隐藏旧入口按已有守卫重定向到任务质量。 [质量 manifest](../../frontend-javascript/src/app/quality/manifest.js) · [结果页入口](../../frontend-javascript/src/app/quality/views/results/index.vue) · [旧入口](../../frontend-javascript/src/app/quality/views/control/index.vue) |
> | `/maintenance/fields`、`/auxiliary/stop`、`/maintenance/faults`、`/maintenance/log` | `FieldsPage.vue` 局部导入 Ant，已用自有主题桥和浮层宿主。后三条共用 `RecordsPage.vue`，按记录类型切换 Element Plus 筛选、表格、分页、详情和录入。 [维保 manifest](../../frontend-javascript/src/app/maintenance/manifest.js) · [试点](../../frontend-javascript/src/app/maintenance/views/FieldsPage.vue) · [记录页](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue) |
> | `/plan/list`、`/performance/list`，以及两模块各自的 `/shared-fields`、`/local-fields` 子路径 | 两个业务列表入口都实例化 `plan/components/TaskPage.vue`，共用 Element Plus 筛选、表格、分页及分支表单。共享字段与本地字段两组路由各共享 Plan 视图和字段表单。 [Plan manifest](../../frontend-javascript/src/app/plan/manifest.js) · [Performance manifest](../../frontend-javascript/src/app/performance/manifest.js) · [TaskPage](../../frontend-javascript/src/app/plan/components/TaskPage.vue) |
> | `/auxiliary/shift`、`/auxiliary/price`、`/monitor/consumption`、`/energy/observations/{admin,data}` | 班次视图用 Element Plus 的日期、表格、分页和排班编辑弹窗。能源单价用现价卡、日期历史表、`ClientPaginatedTable` 和新增／详情弹窗。能耗曲线用当前筛选原语和 `CurveChart`，能源配置／数据经包装页到 `EnergyAdmin` 等存量面板。 [班次](../../frontend-javascript/src/app/auxiliary/views/shift/index.vue) · [Energy manifest](../../frontend-javascript/src/app/energy/manifest.js) · [单价](../../frontend-javascript/src/app/energy/views/price.vue) · [能源面板入口](../../frontend-javascript/src/app/energy/views/admin.vue) |
> | `/acquisition-data/{realtime,history,sources}` | 实时与历史页用 Element Plus 筛选和表格。历史页另有服务端分页与 `HistoryDetailDialog`，来源页另有分页及维护弹窗。 [采集 manifest](../../frontend-javascript/src/app/acquisition-data/manifest.js) · [历史页](../../frontend-javascript/src/app/acquisition-data/views/history/index.vue) · [来源页](../../frontend-javascript/src/app/acquisition-data/views/sources/index.vue) |
> | `/equipment/{production-parameters,drive,temperature,cleaning}`、`/monitor/{temperature,drive,cleaning}`，以及两模块各自的 `/observations/{admin,data}` 子路径 | 各组共享设备卡片或过程曲线入口，继续使用现有 Element Plus 筛选、标签、浮层及图表桥。两个数据管理入口到 `equipment/components/observations/RecordList.vue`，配置页携带各自的表格和业务弹窗。 [设备 manifest](../../frontend-javascript/src/app/equipment/manifest.js) · [过程 manifest](../../frontend-javascript/src/app/monitor/manifest.js) · [共享记录列表](../../frontend-javascript/src/app/equipment/components/observations/RecordList.vue) |
> | `/system/user` | 管理员用户列表用 Element Plus 的查询、表格、分页、角色和账号维护弹窗，业务风险包含账号操作。 [系统 manifest](../../frontend-javascript/src/app/system/manifest.js) · [用户管理](../../frontend-javascript/src/app/system/views/user/index.vue) |
>
> `main.js` 安装 Element Plus 及其样式，`App.vue` 提供该库全局 locale。 `ActionButton.vue` 渲染 `el-button`，`TableActionColumn.vue` 渲染并量测固定右侧的 `el-table-column`，`ClientPaginatedTable.vue` 渲染 `el-pagination` 并切客户端数据。请求拦截层仍有 Element Plus 全局反馈。可直接复用的库无关基础包括 `BaseCard.vue`、`useTableColumnWidths`、PW theme store／CSS token 与 Vue I18n。主题控制链由 store 维护根 `data-theme`，Ant 试点从根读取真实生效的语义 token。 [应用入口](../../frontend-javascript/src/main.js) · [根视图](../../frontend-javascript/src/App.vue) · [按钮](../../frontend-javascript/src/components/common/ActionButton.vue) · [操作列](../../frontend-javascript/src/components/common/TableActionColumn.vue) · [客户端分页](../../frontend-javascript/src/components/common/ClientPaginatedTable.vue) · [列宽工具](../../frontend-javascript/src/utils/tableColumnWidths.js) · [请求入口](../../frontend-javascript/src/utils/request.js)
>
> ### 首批选择
>
> 任务质量有四项实际筛选，按任务号、目标及创建起止时间生成服务端列表查询。该页已有分页、固定右操作列、动态字段与本机列宽，以及读详情、人工新增和编辑。`QualityList.vue` 只有 `results/index.vue` 一个渲染入口，适合用单页覆盖最常见的列表和表单交互，并验证两库在同一应用壳中共存。维护边界以这一路由的组件和既有 facade 为准。 [QualityList](../../frontend-javascript/src/app/quality/views/results/QualityList.vue) · [质量 API facade](../../frontend-javascript/src/app/quality/api/index.js)
>
> | 候选 | 取舍依据 |
> | --- | --- |
> | `/auxiliary/price` | 独立单页，有日期查询、可调表格、详情和新增。历史分页在前端裁切已读取结果，录入有按小时合并的独立条件。适合后续验证日期与客户端分页。 |
> | `/acquisition-data/history` | 独立历史页，有筛选、服务端分页和只读详情。可独立验证大表及历史查询。 |
> | `/plan/list`、维保记录 | 具备典型筛选、表格、分页和编辑，直接改用的组件会波及实绩或三类维保记录。共享表单、授权条件和业务流程需要按同一组消费者批准。 |
> | `/system/user` | 可覆盖筛选、分页和表单。账号与角色动作适合在独立系统管理范围内验证。 |
>
> ## 3. r1 拟批准的需求
>
> **R01 路由与依赖。** 在 `QualityList.vue` 内按需导入 Ant Design Vue 4.2.6 的实际原语。沿用现有 `package.json`、`pnpm-lock.yaml`、Vite Ant 专用分包例外和动态导入图。路由名 `QualityList`、pageId `quality.list`、侧栏、面包屑、默认入口、守卫、locale 装配及现有登录与权限合同继续有效。现有 `BaseCard` 维持卡片；本页的按钮、表格操作列与分页转用 Ant 原语并沿用其 PW 交互语义。共享 Element Plus 组件和请求通知层继续服务原调用方。候选预计无需依赖、锁文件或分包改动。如证据表明必须调整，记录阻塞并回到 PM 修订精确范围。 [依赖](../../frontend-javascript/package.json) · [锁文件](../../frontend-javascript/pnpm-lock.yaml) · [分包](../../frontend-javascript/vite.config.js)
>
> **R02 两页复用和隔离。** 从试点 `fieldsAntTheme.js` 提取现用的明暗算法、主题 token 映射及中英 locale，从 `FieldsPage.vue` 提取挂载和移除页面专属浮层宿主的生命周期，共用一个 PW 前端模块，由两个懒加载页面直接或经现有试点桥消费。各页独立传入前缀与挂载样式名，保留 Fields 现有前缀及组件 token，并将该页交互、监听和业务状态留在原页。将 Ant `ConfigProvider` 保留在页面内，暗色实底前景、聚焦色及对比度以 PW 当前 CSS token 为准。页面 CSS 和 Teleport 内容限定在各自路由和宿主命名空间。Modal 用页面拥有的 `body` 宿主；Tooltip、日期选择、页大小和 Select 显式选取同页容器，弹窗内下拉位于遮罩上方，并在正文滚动时保持定位。离页后撤销本页监听、浮层、滚动锁及临时宿主。应用壳、全局样式、组件注册和全局 reset 保持现有入口。 [试点主题桥](../../frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js) · [主题](../../frontend-javascript/src/styles/theme.css)
>
> **R03 筛选、表格、工具行和分页。** 保留单主卡与现有四项筛选。查询、重置成组靠右，窄屏与末组筛选一起换行。主卡有权限时显示「新增」，「刷新」在最右。把「重置列宽」移到紧贴表头上方、横滚区外的等宽工具行右端，保留在空表，提示「恢复默认列宽」。保持固定字段、按配置可见的动态列、缺失值文本、行键、加载、空、失败和重试。普通列可拖拽，沿用列的默认和最小值；弹性标识列吸收剩余宽度，操作列保持最右固定及明暗实底，表头居中，操作组靠右，按表头与当页可见的最宽操作组定宽并保留约 16 px 双侧留白。沿用 `aiis-ics-architecture:table-widths:quality.results`，固定字段原键和 `item.<name>`，包括改前有效值、原有字段下限和失效值回退。重置仅清本表本机偏好。按试点的总数 → 翻页 → 每页条数顺序，主卡内页脚与表同宽、左对齐并置于横滚区外。保留默认 20 与 10、20、50、100 档，以及当前有效页和越界回退语义。搜索和重置从第一页重新加载。每次翻页或条数变化走服务端请求，空列表保留分页位置及档位，无可用页禁用翻页。仅在页组件内处理现有壳最小宽度下的平板内容收敛。 [现用表格与请求](../../frontend-javascript/src/app/quality/views/results/QualityList.vue)
>
> **R04 业务与交互相容。** 沿用 `GET /quality/results`、`GET /quality/results/by-task/{taskNo}`、`POST /quality/results` 和 `POST /quality/results/upsert`。新增继续走现有带凭据的 facade 函数，保留对 HTTP 201 成功与 `outcome: created` 及失败信息的处理。列表保留空过滤字段省略、去除任务号／目标首尾空白、创建时间开始含／结束不含、请求字面 `+08:00` 及已有时间字段语义。按现有 `getQualityResult` 和动态字段配置展示详情，继续区分 `visible`、`enabled`、`editable`、`isNullable`，保留已有链接判定、新窗口和安全属性。保留仅支持的角色写入、编辑入口出现条件及校验。新增继续提交 `{ taskNo, items }` 加非空可选 `targetKey`，只携带用户在新增时填写的字段；编辑只提交原形状的有变更字段，无改动保存关闭且无请求。按现有语义分别保留缺省、空串、显式 `null`、数字 0 和布尔 `false`，以及可空数值／链接的既有转换、数字与 URL 校验。保留列表、详情世代保护和错误反馈，阻止同一次保存重复提交。查看弹窗仅「关闭」，新增／编辑为「取消」「保存」，标题与卡头同级，正文可滚，页脚右对齐。可关闭时遮罩、Escape 或取消清本次弹窗草稿并恢复焦点；保存处理中沿用关闭限制。校验、接口失败保留草稿，成功关闭并刷新，编辑保存失败继续提示核对最新记录。 [前端请求](../../frontend-javascript/src/app/quality/api/index.js) · [后端路由与角色](../../backend-python/app/quality/api/results.py) · [原业务验收](../../../plans/ARCH-QUALITY-002-manual-results-and-legacy-retirement/checklist.md)
>
> **R05 项目规则。** 在双语 PW DESIGN 记录两库并存、两页采用边界、库无关共享语义及任务质量实际做法。更新现有「主题、登录与顶栏」内桥接描述、业务列表卡片／卡头／Tooltip／弹窗对在用 Element Plus 与具名 Ant 页的适用处、试点段的范围取值，并追加可引用的任务质量 Ant 变体。根 `AGENTS.md` 只修改 §2 组件库及路由指引、§8 列宽及固定操作、§9 弹窗、§10 卡片及分页中和本次采用直接相关的条款。Ant 变体限 `/maintenance/fields` 已批准范围及本 r1 的 `/quality/list`。现有 Element Plus 参考继续适用于其他存量页面。 [PW DESIGN](../../frontend-javascript/DESIGN.zh-CN.md) · [根 AGENTS](../../../AGENTS.md)
>
> ## 4. 文件范围及排除项
>
> 本轮只由 PM 创建本 `spec.md`。Human Owner 明确批准精确 r1 后，Development 的正式产品写入限下列相对仓库根路径。
>
> | 文件 | 改动边界 |
> | --- | --- |
> | `platform-world/frontend-javascript/src/app/quality/views/results/QualityList.vue` | 页面内 Ant 原语、模板、作用域样式与控件事件适配。保留现有业务状态、条件与 API facade。 |
> | `platform-world/frontend-javascript/src/components/common/usePwAntPage.js` | 新增两页真实共用的 PW 主题／locale、页面专属浮层宿主创建和卸载。由维保字段管理和任务质量的懒加载入口消费。 |
> | `platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js` | 接入上述共享主题，保留 Fields 的专用前缀及原 token 行为。 |
> | `platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue` | 仅替换为共用宿主生命周期的接线。试点 UI、样式、数据、列宽、分页及弹窗现有行为作为原样回归基线。 |
> | `platform-world/frontend-javascript/src/app/quality/locales/zh-CN.json`、`platform-world/frontend-javascript/src/app/quality/locales/en-US.json` | 可选。现有 `quality.results`、`common` 和 Ant locale 无法覆盖的新分页标签或无障碍名称才成对补齐，避免全局文案变更。 |
> | `platform-world/frontend-javascript/DESIGN.md`、`platform-world/frontend-javascript/DESIGN.zh-CN.md`、`AGENTS.md` | R05 范围内的双语设计说明和精确根条款。 |
> | `CODE_INDEX.md` | 登记新增的共用模块、两处调用以及原试点主题桥现有条目的职责调整。 |
>
> Development 获批后在本任务目录创建 `tasks.md`，收到 `developer_handoff` 后 fresh-context Verification 创建 `checklist.md`。协调者只同步本任务在 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 中的行。临时基线、脚本、合成 HTTP 数据、截图、日志、浏览器状态与构建产物归根目录 `archive-origin/ARCH-FE-011-r1/`。
>
> 排除项包括其他业务页面、共用 Element Plus 组件、全局入口与样式、认证和侧栏实现、Registry／manifest／路由／权限、API 或业务逻辑变更、前后端配置与依赖锁、后端与数据库、正式测试文件、共享 AIIS 模板与 skill、AW／CU、AIW、TypeScript 前端与消费项目。隔离浏览器夹具允许合成写入。真实服务／数据库写入、设备操作、环境切换、Docker 生命周期、发布、部署和 Git 提交／推送属于另行授权。保留现有所有任务的工作树差异和记录。
>
> ## 5. 分阶段验证与验收
>
> 先对改前工作树的真实路由留业务和壳层基线，再对整合到正式工作树的候选独立构建；最后在隔离副本逆向演练。Development 自检和独立 Verification 都记录 Revision、正式工作树、产品 diff、命令、环境、退出码和证据。浏览器用实际构建产物与真实 Router／Registry／API facade，正式 mock 和演示账号开关关闭，访问独立回环端口与合成角色。写用例在任务专属 HTTP 夹具内执行，拒绝未声明请求及外发写入，合法链接用隔离地址提供可点击样本。服务端角色与数据契约用源码核对，浏览器证据覆盖前端行为。
>
> | 项目 | 可观察的通过条件 |
> | --- | --- |
> | AC01 源码盘点与基线 | 从启用的 Registry、Sidebar 与实际页面导入复核第 2 节的路由、共享调用和分类。记录能力矩阵及改前 Task Quality 的过滤、分页、弹窗和本机存储样本，核对 FE-009/010 已验收范围和工作树改动。新共享模块两个直接或间接消费者均可追溯。 |
> | AC02 冻结构建与懒加载 | 记录 Node、pnpm，执行 `pnpm install --frozen-lockfile`、`pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build`。核对依赖和锁差异、构建 manifest 的静态／动态传递依赖以及冷浏览器请求：登录、授权的非 Ant 页和无权限直达均不加载 Ant 专属资源；进入任一 Ant 路由才加载其所需，允许两页共享 Ant chunk，先入 Fields 不加载 QualityList 页面专属资源。报告额外资源大小与构建告警。 |
> | AC03 路由、权限和查询 | 访客直达先去登录，授权身份从侧栏或直达／重载可用，活动菜单、页名和面包屑相符。以非管理员有／无 `quality.list` grant 对照菜单和回退，未授权无质量请求；按现有条件验证新增／编辑，含有无可编辑字段的数据。核对旧路径重定向。通过真实交互捕获 GET，覆盖空条件、文本 trim、两端时间边界、清空、刷新、较快查询乱序。至少在一个非上海浏览器时区核验筛选的上海墙上时间和 `+08:00`，核对详情时间展示和安全链接。 |
> | AC04 布局、主题和浮层 | 在 `1440 × 900`、`1024 × 768` CSS px 分别覆盖双语、明暗，留截图和必要量测。对照基线验证固定和浮动侧栏状态的新页实际内容宽度，核对卡头、筛选、工具行和分页对齐，动作可达且页内容的横向滚动留在表格内。平板收敛按实际可用区核验，壳的既有最小宽度仍由原壳管理。检查中英文长标签、长弹窗、表头溢出提示、日期和布尔下拉实底、层级、正文滚动定位、键盘 Tab/Enter、焦点回落、Escape 关最上一层及触屏等效路径。运行中切换主题和语言，按实际底色量测普通文字 4.5:1、操作图标和焦点至少 3:1。 |
> | AC05 表格与分页 | 用超过 20 条、空列表及长动态字段覆盖所有档位、真实服务端翻页、筛选回页一、空结果和尾页越界回退。除必要的越界纠正，单次控件动作发一次有效查询，列表展示服务端返回页。用改前本机偏好、非法偏好与变更后的动态列验证恢复和回退，核对拖动下限、弹性铺满、固定动作和水平滚动两端均可操作。翻页、刷新、路由往返和重载保留宽度。重置仅删本表键，不影响试点三个类型的偏好或业务配置。 |
> | AC06 弹窗和写入 | 以详情、创建、编辑各跑真实路由及 facade，检查遮罩、取消、Escape、无改动、无效输入均无写入。夹具记录新增和编辑的准确路径、方法、body 和认证，覆盖空／缺省／清空、0、false、字段配置、无效数字或链接、成功只保存一次及列表刷新。覆盖加载与详情失败、请求迟到、校验错误、创建冲突／422／401／403、编辑保存失败与草稿重试，重复提交保护、关闭重开和焦点回落。 |
> | AC07 已验收页面和壳回归 | 在进任务质量前及离开后，对照 `/maintenance/fields` 三个类型的取数、整组保存、分页、列宽、重置工具行、弹窗、主题和语言，比较已验收几何及交互。另验模块邻页 `/quality/local-fields` 及非同模块 `/system/user` 的 Element Plus 列表和浮层。核对真实登录、授权默认入口、恢复会话、侧栏、面包屑和顶栏工具，并验证成功登录仍仅一次展开，刷新和导航不重播。主题和 UI 样式没有跨页面串扰，切出后旧浮层、导航焦点及滚动锁均按原合同清理。 |
> | AC08 文档、交付和可回退 | 精确核对允许文件、双语设计与增量 locale、根 AGENTS 的四处范围及索引链接。基于改前工作树内容在隔离副本只逆向 r1 产品差异，按基线锁重建。用相同夹具验证原 Element Plus 任务质量筛选、服务端分页、读写及原本机偏好；同时验证维保 Ant 试点和青蓝登录顶栏仍可用。提供实际打开过的候选 HTTP URL、合成登录与数据前提及复验记录，供 Human Owner 最终验收。 |
>
> ## 6. 风险、回退与后续候选
>
> - **组件事件兼容。** Ant 的日期值、条数变更和空值选项可能与现有组件事件不同。以改前请求和 UI 行为作为对照，验证同一次查询或保存的次数、上海时间、显式清空值和服务端翻页。
> - **样式和资源跨页。** 根壳含 Element Plus 样式及 1280 px 最小宽度，两种库的浮层可脱离业务 DOM。以应用实际主题为源，逐页定义命名空间和浮层宿主。用平板实测和冷加载依赖图验证，若需要壳或构建范围变化，交 PM 重审。
> - **正式树中的既有差异。** Development 在任何产品编辑前记录候选文件改前内容／指纹、原缺失路径、工作树差异和原接受任务的证据。回退以本任务相对改前工作树的精确产品补丁为准，在隔离副本验证反向应用及构建可复现性。正式回退须 Human Owner 授权，仅撤本 r1 产品差异并保留角色记录、其他工作、用户业务数据及本机偏好。涉及并行同文件改动时先按差异归属核对可逆性。
>
> 后续波次仅为待审候选。完成 AC01–AC08 并取得本 r1 最终验收后，再为下一波次提交精确范围、共用调用者清单、适用规范、回归和回退证据。
>
> | 可评估的下一波次 | 前置证据 |
> | --- | --- |
> | 独立列表与只读查询 | 优先复核 `/auxiliary/shift`、`/auxiliary/price` 或 `/acquisition-data/history`。按各自日期、分页读写语义和权限划定单页，验证可用的页面内迁移与局部回退。 |
> | 共用业务页面与配置 | 维保三类记录、计划／实绩列表和共享字段、质量配置与采集来源按实际共享组件及业务权限分析调用者。验证已验收页面隔离，确定按成组消费者统迁或明确拆分的获批边界。 |
> | 观测、统计、系统管理与应用壳 | 设备／过程／能源观测、SPC 先验证共享视图、图表、浮层和配置权限；用户管理需有独立账号操作夹具。全局组件、样式或依赖清退另作 PW 应用决策，先证明剩余 Element Plus 调用者及过渡方案。AW／CU、AIW、共享模板与消费项目采用各归对应所有者和任务。 |
>
> ## 7. 范围批准与交接
>
> 2026-12-07 · PM 提交 ARCH-FE-011 r1 草案，待 Human Owner 批准首个业务页面、两处既有试点接线、精确文件范围、风险及 AC01–AC08。当前角色交付面为本规格。
>
> 2026-12-07（Asia/Shanghai）· Human Owner 在会话中明确批准，原话如下。
>
> > 我批准 ARCH-FE-011 r1 的精确范围和 AC01 至 AC08，按 STD 推进。
>
> 批准时的草案 SHA-256 为 `c059c40fd8c173fa9fb6a366465c26a05ee82a3d0c7399aee1f77f5b8be3657b`。第 1–6 节沿用批准时的原文。
>
> 范围获批后交命名 Development 读取完整任务及项目文档，按 `frontend-ui`、`project-governance`、`code-document-indexer` 执行，用户可见或无障碍文案适用 `i18n-workflow`，业务字段和 HTTP 对照适用 `backend-arch` 的兼容边界。交接注明正式候选指纹、DEV self-check、证据、目标可用状态及临时资源。随后交 fresh-context Verification 逐项独立核验并由 Human Owner 最终验收。范围、风险、文件清单或验收标准发生实质变化时，回到 PM 新 Revision 及范围批准。正式源码整合、必要证据保留并完成最终验收后，协调者按归属收尾本任务的临时资源。
> ````

</details>

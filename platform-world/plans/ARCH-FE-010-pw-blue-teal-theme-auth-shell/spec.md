Task ID: ARCH-FE-010
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-FE-010 r1 及 AC01–AC07，交 Development 按 STD 实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW JavaScript 的青蓝明暗主题、登录界面、共享顶栏图标及认证后的胶囊过渡
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 6 节
Related Task: ARCH-FE-004、ARCH-FE-007、ARCH-FE-009、AIIS::FUI-006
Created: 2026-12-07 Asia/Shanghai
Updated: 2026-12-07 Asia/Shanghai

# PW 青蓝明暗主题、登录界面与顶栏过渡

## 1. 目标与现用依据

在 PW 的 Vue 3 + Vite + JavaScript 正式前端上合并四项界面改动。统一青蓝明暗主题。登录保留现有品牌和表单，去除左下装饰。顶栏沿用真实控件和侧栏交互，采用三横线菜单及居中的工具图标。账号登录成功后，从登录胶囊向左展开为认证顶栏。终验仍按本任务独立完成。已验收的 [ARCH-FE-009 r1 字段管理](../ARCH-FE-009-maintenance-fields-ant-design-vue-pilot/checklist.md)为 Ant Design Vue 回归对象，其页面行为继续适用。

| 面向 | 正式源码与设计输入 |
| --- | --- |
| 主题 | [theme.css](../../frontend-javascript/src/styles/theme.css)与 [Pinia theme store](../../frontend-javascript/src/store/theme.js)重复声明紫系基础 token，store 切换时把值以内联变量注入根节点，Element Plus 的主色梯度、公共按钮及部分光晕另有紫色常量。Ant 试点的 [主题桥](../../frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js)已读 PW 实际 token，选中的工作区按钮在 [FieldsPage.vue](../../frontend-javascript/src/app/maintenance/views/FieldsPage.vue)仍使用固定白字。 |
| 登录和品牌 | [AuthLayout.vue](../../frontend-javascript/src/layouts/AuthLayout.vue)渲染共享胶囊、登录视图和背景装饰。[登录页](../../frontend-javascript/src/pages/login/index.vue)渲染 Logo、系统名、可选描述、左下图案、Element Plus 表单及演示填入项。[BrandLogo.vue](../../frontend-javascript/src/components/shell/BrandLogo.vue)和 [brand.js](../../frontend-javascript/src/config/brand.js)同源供登录与固定侧栏使用，[systemName.js](../../frontend-javascript/src/config/systemName.js)通过 i18n 消费双语公开构建值。现有全局 1280 px 最小宽度需为登录路由单独释放，以使窄屏堆叠生效。 |
| 顶栏和动画 | [HeaderUtilityCapsule.vue](../../frontend-javascript/src/components/shell/HeaderUtilityCapsule.vue)在两个布局分别挂载，复用时钟、主题、全屏、语言及认证态的账号插槽。[MainLayout.vue](../../frontend-javascript/src/layouts/MainLayout.vue)的导航触发项使用 Fold／Expand，顶栏挂载便执行 420 ms 的整块 `scaleX` 并对两侧内容淡入。恢复会话或硬刷新也会触发，工具会随父节点缩放。 |
| 认证和演示开关 | 登录页通过 [用户 store](../../frontend-javascript/src/store/user.js)及 [auth API](../../frontend-javascript/src/api/auth.js)提交真实登录合同，成功后进入 `/` 的授权默认页，[Router](../../frontend-javascript/src/router/index.js)继续按 Registry 控制会话和路由。现用 PW 前端只有这条账号登录入口，登出、会话恢复与账号服务保持现有路径。[permissions.js](../../frontend-javascript/src/config/permissions.js)用环境值精确为 `true` 判断样例卡，现有样例仅填表单。宿主机交付命令显式传 `false`，独立前端 [Dockerfile](../../frontend-javascript/Dockerfile)默认 `false` 但允许传入，prod Compose 只由 Nginx 读取宿主机构建的 dist。 |
| 已验收设计 | [FUI-006 r1 验收记录](../../../.codex/skills/frontend-ui/plans/FUI-006-shared-ui-design-baseline-and-component-selection/checklist.md)及[共享 DESIGN](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md)提供品牌、主题、导航、可访问性和过渡的应用示例。既有本机 `.local/pw-ant-design-vue-preview/paired/` 中 JS／TS v22 各有 64 项登录与 281 项工作区检查。其 `antd-vue-js/DESIGN.zh-CN.md`、`review/antd-vue-js-v22-login/` 和对应 TS 记录供视觉及动画对照。候选使用模拟登录和可单独打包的样例卡，PW 正式实现沿用当前认证、组件、构建及下面的开发专用开关规则。 |

## 2. 批准后的需求

### R01 青蓝明暗主题

保留 Light／Dark 两种模式、系统主题跟随、`theme` 本机偏好以及根 `data-theme` 的现有控制链。用 `src/styles/theme.css` 作为本次涉及的公共颜色 token 唯一来源，移除 theme store 对这些同名值的旧内联覆盖，保留其他现行变量、持久化及事件接口。按下表映射当前公共 token。Element Plus 的主色和浅色阶、公共按钮、焦点、选中态、与品牌主色绑定的光晕及公共图表面积色引用同一主题源。业务告警、状态和图表分类色保留其现有语义。

| 语义 | 浅色 | 深色 |
| --- | --- | --- |
| 主色 | `#00738A` | `#65D3E4` |
| 主色实底上的文字与图标 | `#FFFFFF` | `#08090A` |
| 实底主动作 Hover | `#00637A` | `#88DFEC` |
| 实底主动作按下 | `#005268` | `#52C4D7` |
| 低强调选中底 | `#E4F2F6` | `#1E3B43` |
| 焦点色 | `#00738A` | `#88DFEC` |

维保字段管理 Ant 试点在现有页面私有桥内映射实际主色、Hover／按下、主色实底前景及必要焦点色。把实底白字改为公共语义值，范围仅及颜色消费。保持已验收的组件和间距、分页、操作、列宽、本机偏好以及浮层隔离。Element Plus 和 Ant 实际画出的主动作、选中态、焦点及 Tooltip 逐项量测。浏览器量测按实际叠合底色计算，普通非禁用文字至少 4.5:1，可操作图标和焦点线相对于相邻底色至少 3:1。

### R02 无装饰登录与现有品牌

删除左下图案、相关间距和独立背景装饰圆块。登录壳沿用 PW 主题背景及 32 px 外壳圆角。宽屏左品牌右表单，Logo 与系统名在品牌区中成组垂直居中，窄屏品牌在表单上方并可纵向滚动。仅登录视图解除公共最小宽度限制。系统名及原有可选描述支持长中英文和连续无空格字符串换行，空描述省略其间距。保留浏览器标题、Logo alt、`VITE_SYSTEM_NAME_*`、`VITE_SYSTEM_SUBTITLE_*` 及独立语言回退。Logo 继续通过现有 `BrandLogo`、`VITE_BRAND_LOGO_FILE`、对齐与三段光晕规则，登录和固定侧栏同源、等比例，缺失或无效资源用现有通用回退。

Element Plus 表单保留用户名／密码规则、密码显隐、键盘提交、等待、失败反馈和记住用户名。当前本机只保存用户名，相关中英文文案与实际存储语义一致。仍通过既有账号表单登录和任一已授权默认页导航，不引入额外认证或 SSO。保留账号会话、已登录直达、未授权回退、退出确认、账户资料、改密与菜单合同。

### R03 三横线导航与共享工具

导航切换使用正中三条等长横线，延用 40 × 40 CSS px 的按钮。收起和展开以现有状态、主题底色和双语可访问名称体现。保留固定／浮动切换、现行悬停与键盘焦点路径、选页和账号菜单行为。共用胶囊按时钟、月亮主题、进入／退出全屏、语言排列，认证态随后放原账号区域。主题、全屏与语言按钮采用已在 PW 使用的 44 × 44 CSS px 圆形尺寸，利用控件自身布局真正居中，既有图标库或少量本页形状足以表达，禁止新增图标依赖。中文界面显示 `EN`，英文界面显示 `中`。工具按钮键盘可操作并有明确的名称、焦点及主题状态。全屏遵循浏览器 API 和真实 `fullscreenchange`，在壳切换时初始同步，受限环境妥善显示不可用状态，保留全屏退出路径。

### R04 登录成功后一次展开

复用两个布局已有的 `HeaderUtilityCapsule`，以登录提交成功的胶囊实际可视宽度和右缘起步，进入现行授权默认页时，顶栏表面沿同一右缘向左完成约 420 ms 的展开。只动画表面和新增区的淡入，时钟与工具按钮不受缩放，正文、侧栏及鼠标命中区域使用正常布局。导航按钮、面包屑和账号区随展开稳定出现。在桌面和横屏平板让两处顶栏右缘按同一视口口径对齐，保留既有内容区宽度和侧栏模式。采用 PW 局部过渡样式及短生命周期界面状态，从已有登录成功路径交给首个实际认证布局并消费一次，无新增持久会话字段或 URL 参数。方向、时长和缩小动态效果口径在 PW DESIGN 记录。

仅验证通过、实际认证成功且进入认证布局时触发。失败、等待、重复提交、无可访问页面的回退、恢复已有会话、硬刷新、直达受保护路由、认证页面切换和退出均不重播。离开、取消、过期或无法取得可用几何时清理状态并呈现稳定布局。`prefers-reduced-motion: reduce` 直接呈现最终顶栏，无残留变换、遮罩、焦点损失或额外等待。

### R05 演示账号仅在开发服务启用

保留 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED` 和开发者点击只填表的用途。Vite 以配置的 `command === 'serve' && !isPreview` 与该 flag 精确为 `true` 共同控制显示，缺失、`false` 和其他值关闭。真正的本机开发服务、Docker dev 若明确开启可用于隔离合成账号测试。保留当前可用的开发专用示例填入，不在正式源码新增真实账户、密码、凭据配置或注入入口。验证使用套件中隔离的合成账号，填写动作不创建账号、不完成登录、不切换 mock、不授予角色。

所有 `vite build` 产物都关闭样例卡及样例输入数据，即使环境或 Docker build arg 请求 `true`。构建输出没有可恢复的演示入口或对应预填密码数据。用 `pnpm preview` 和 Nginx 预览静态产物时继承构建结果。由宿主机 `pnpm build` 生成的 `dist` 供 prod Compose 挂载，独立 Dockerfile 按原 `pnpm build` 获取同一门控。保留现有 macOS/Linux、PowerShell 构建命令的显式 `false`，文档解释实际保护与构建时机。不增加预览 build mode、环境键或账号逻辑，人工验收的构建产物使用隔离合成账号手动登录。

### R06 项目文档与边界

双语 PW DESIGN 记录青蓝配色和前景、无装饰登录、顶栏图标及成功登录过渡与验收，保留维保字段试点的现有约定。双语前端 README 和 PW 部署 README 只更新生产关样例、开发可选及静态产物生效方式。根 AGENTS 的现行 PW DESIGN 路由适用。保持 PW JS、Element Plus 应用壳和单页 Ant 按需加载，沿用锁文件、环境、品牌资源、业务权限和前后端合同。

## 3. 精确文件范围

以下相对仓库根路径仅在 Human Owner 批准精确 r1 后允许 Development 写入。已存在的 FE-009 差异作为本任务改前基线。

| 文件 | 改动边界 |
| --- | --- |
| `platform-world/frontend-javascript/src/styles/theme.css`、`platform-world/frontend-javascript/src/store/theme.js` | R01 的颜色 token、受影响的公共配色和内联覆盖，以及仅登录视图适用的宽度规则。 |
| `platform-world/frontend-javascript/src/layouts/AuthLayout.vue`、`platform-world/frontend-javascript/src/pages/login/index.vue` | 登录布局、品牌组合、现用原语、开发演示卡、本页状态反馈与成功过渡信号。 |
| `platform-world/frontend-javascript/src/layouts/MainLayout.vue`、`platform-world/frontend-javascript/src/components/shell/HeaderUtilityCapsule.vue` | 三横线按钮、实际视口右缘、共用控件位置、账号区淡入及一次性过渡接入。 |
| `platform-world/frontend-javascript/src/components/shell/loginTopbarTransition.js` | 若需要跨现有两个布局传递一次性几何值，仅允许这一新增壳内模块。 |
| `platform-world/frontend-javascript/src/components/ThemeToggle.vue`、`platform-world/frontend-javascript/src/components/FullscreenToggle.vue`、`platform-world/frontend-javascript/src/components/LangSwitch.vue` | 图标或文字居中、主题及全屏状态、键盘与名称。保留原切换动作与偏好。 |
| `platform-world/frontend-javascript/src/locales/zh-CN/common.json`、`platform-world/frontend-javascript/src/locales/en-US/common.json`、`platform-world/frontend-javascript/src/locales/zh-CN/login.json`、`platform-world/frontend-javascript/src/locales/en-US/login.json` | 对称维护受影响控件的标签、提示及记住用户名语义。 |
| `platform-world/frontend-javascript/vite.config.js`、`platform-world/frontend-javascript/src/config/permissions.js` | R05 的开发服务编译门控和读取。保持原分包、角色解析、权限及 env 合同。 |
| `platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue`、`platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js` | 仅接入 R01 中试点的主色与对比度，保留几何、行为、接口及作用域。 |
| `platform-world/frontend-javascript/DESIGN.md`、`platform-world/frontend-javascript/DESIGN.zh-CN.md`、`platform-world/frontend-javascript/README.md`、`platform-world/frontend-javascript/README.zh-CN.md`、`platform-world/deployment/README.md`、`platform-world/deployment/README.zh-CN.md` | R06 对应的设计和构建说明。 |
| `CODE_INDEX.md` | 仅当新增过渡模块时登记其路径和职责。 |

本任务 `spec.md` 由 PM／Human Owner 维护，Development 和 fresh-context Verification 分别在对应阶段创建 `tasks.md`、`checklist.md`。协调者只同步 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 中本任务行。浏览器夹具、构建、对照、截图、日志和回退证明留在仓库根 `archive-origin/ARCH-FE-010-r1/`。

组件库迁移、锁文件、角色／Registry、auth API／store／路由、后端、业务表和时区语义、品牌配置和资产、真实 env、示例 env、Dockerfile、Compose、根 AGENTS、共享 AIIS skill、AW/CU、AIW、TypeScript、测试套件及原本机 v22 资料均排除。既有 FIELD_SETTINGS_GUIDE 移位和 FE-009 角色记录保留。Docker build／up／down、正式环境联调和数据库写入、Git 提交／推送、发布及部署另立授权。

## 4. 验收标准

从正式工作树相同输入构建和比对。用隔离本机浏览器与合成 HTTP 夹具走应用实际路由、会话和 API facade，正式 mock 开关关闭，未声明请求拒绝，禁止访问真实后端和数据库。以实际构建的页面证明前端行为，角色记录明确环境、证据和认证边界。

| 项目 | 独立 Verification 检查 |
| --- | --- |
| AC01 主题与对比度（R01） | 在 `1440 × 900` 和 `1024 × 768` 分别覆盖明暗和中英，测根实际 token、共享控件和 Ant/Element Plus 的默认、Hover、聚焦、按下、选中及 Tooltip。核对上表色值与 4.5:1／3:1 门槛，特别复查深色模式下青蓝实底的文字和复选标记。登录前后、跨页、重载和系统偏好保持原主题语义。 |
| AC02 无装饰登录与品牌（R02） | 核对桌面、横屏平板、中英明暗和 390 px 登录窄屏（含深色），大标题、说明及无空格长文案可换行，表单有正常滚动和键盘可达，无装饰占位和横向溢出。用隔离构建值验证有效／缺失／无效 Logo 及两语言独立名称、可选描述和空值，固定侧栏与登录同源，等比例且标题一直可读。 |
| AC03 工具、菜单和全屏（R03） | 两种壳、两种主题和两种语言均测工具 44 × 44、导航 40 × 40 CSS px，图形或文字的可见框中心距按钮中心各轴不超 1 CSS px。验证三横线、角色菜单、侧栏固定／浮动、键盘和触控、语言目标标签、主题状态、全屏进入／退出及重装壳后同步。已有用户资料、改密及退出触发可到达。 |
| AC04 成功过渡与边界（R02、R04） | 用隔离登录成功实际录制起始、途中和完成位置，桌面和横屏平板验证表面从实测胶囊宽度、右缘不漂移向左展开约 420 ms，两个视口的尺寸过程各取样，工具尺寸与正文、侧栏布局稳定。验证键盘提交、等待、校验、失败重试、重复点击，以及有会话刷新、直达、离页、退出和减少动态效果。只在成功进入认证壳出现一次过渡，异常和其他入口无重播及残留状态。 |
| AC05 构建与演示排除（R05、R06） | 在合法隔离配置执行 `pnpm install --frozen-lockfile`、`pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production` 及 `pnpm build`。实际跑正式默认和显式 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=true` 的生产构建，两份 dist 用本机 `pnpm preview` 打开。另以 flag 为 `true` 启动静态预览，确认环境请求也无法打开演示入口。检查两份产物的预填密码数据、浏览器里的卡片及预填入口均缺席，用户可手动登录。本机 dev 服务验证缺省及精确 `true`，可见时只填入表单并能按真实 API 入口向合成 HTTP 提交。审计 Dockerfile 固定构建入口与 prod Compose 的 dist 来源，按源输入对照记录，Docker 命令不在本任务内执行。 |
| AC06 Ant 和 Element Plus 业务回归（R01、R06） | 用同一套夹具对照已验收的 `/maintenance/fields`、同模块 `/maintenance/faults` 及 `/system/user`，验证管理员菜单和直达、其他角色回退、已有表格、分页、列宽、弹窗与退出后的浮层清理。以实际请求证明保留三类字段读取和隔离整组保存，不改动业务权限／API。冷启动及非试点路由仍按 FE-009 的要求隔离 Ant 资源，使用主题切换前后截图核对两套组件。 |
| AC07 正式候选、文档与可回退 | 核对准确文件差异、文档中英、现有环境、既有 FE-009 与指南工作树状态、构建输入和候选指纹。在隔离副本仅撤本任务差异，用原锁和合成接口重建，核验回到改前登录、主题、顶栏及保留 FE-009 试点。提供已开通且复核过的本机候选 URL、合成身份用法和截图／轨迹证据。 |

## 5. 风险与回退

- 内联覆盖、独立颜色梯度或 Ant 固定白字容易使一部分界面留在原色或丢失对比。用计算后的颜色走查两库，共享主题切换沿用原本机偏好及回退行为。
- 两个布局的真实几何不同，全局最小宽度也会掩盖窄屏裁切。只释放登录页的全局宽度限制，并按实际视口校准顶栏右缘。动画只消费一次登录交接，避免连带改变侧栏和内容区。
- 生产 dist 与开发设置混用会暴露演示入口。验收通过显式 `true` 的负向构建及静态预览确认关闭。开发验证使用隔离合成账号，保留现有 API 和认证职责。
- 需要回退时，在隔离副本演练本任务文件级补丁逆转，保留本任务开始前已验收的页面及已有用户差异。正式应用回退须 Human Owner 授权，部署如另获授权仍显式关闭 demo 并验证构建产物。保留角色记录、用户设置、业务数据及现有 v22 证据。

## 6. 范围批准与交接

- 2026-12-07 · Human Owner 最终验收 ARCH-FE-009 r1，随后要求先提交本规格供审阅。
- 2026-12-07（Asia/Shanghai）· Human Owner 在会话中批准本任务。批准原话如下。

  > 我批准 ARCH-FE-010 r1 的精确范围和 AC01 至 AC07，按 STD 推进。

- 审批时的草案 SHA-256 为 `831a52b660f1e04b547ee21421bd674330ab1fca76eda80841f8b0b8804f2bf6`。本次登记沿用 r1，第 1–5 节保留审批时的原文。
- 获批后，Development 依 `frontend-ui`、`i18n-workflow`、`project-governance`、`code-document-indexer` 中与本范围相符的条款实施、自检，记录正式工作树、diff、项目工具链、进度及临时资源。交接同时说明本机候选条件和未覆盖的目标环境。
- fresh-context Verification 使用精确交接重新核验 AC01–AC07 后，由 Human Owner 最终验收。范围、文件清单、风险或验收实质变化时返回 PM 新 Revision。候选、夹具和日志在交接时注明位置及验收后的清理条件。

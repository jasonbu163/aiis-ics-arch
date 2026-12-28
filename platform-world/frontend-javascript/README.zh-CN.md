# AIIS ICS Architecture 前端（JavaScript）

[新机器无代理安装指南 · Mac、Win11、Linux](../deployment/docs/install.zh-CN.md)

[Mac、Win11、Linux 国内源与官方源切换](../deployment/docs/sources.zh-CN.md)

[Windows 单机运维入口 · Python + TS / JS](../deployment/windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

应用使用 Ant Design Vue 4.2.6，沿用 PW 主题和共享控件。

English version: [README.md](README.md)

「能耗管理」下的能耗统计沿用地址 `/monitor/consumption` 和页面授权键 `monitor.energy`。能耗单价沿用地址 `/auxiliary/price` 和页面授权键 `auxiliary.price`。旧直链 `/monitor/energy` 已退出。已有 `monitor.consumption` 的部署须由负责人审查并显式处理，页面权限不会增加 `energy-consumption-read`、表计范围或管理权限。 [清退规格](../../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

能耗单价按启用项目显示现价、录价字段和每日历史。管理员可在「能耗管理 → 配置管理 → 单价项目配置」维护项目。缺失价格显示为「—」。[单价 API](../../contracts/published/http-api/energy-pricing-v1/README.zh-CN.md)

这是 JavaScript 形态的 Vue 3 + Vite Core 前端模板，包含登录、认证壳层、系统页面、通用计划/实绩页面和共享基础设施。使用方项目在 src/app/<module>/ 下增加业务模块。

## 本机独立启动 JS 与 C#

获准切换后，先停止占用相同端口的旧联合入口。在已安装锁定依赖的 `platform-world/frontend-javascript` 内，将[样例](.local-business.json.example)复制为 `.local-business.json`，只需创建一次。`supervisor` 和 `operator` 填 Registry 公开页面 ID 数组，操作员页面须为主管页面的子集。空数组不给对应角色授予页面。`schedulingAdopted` 填布尔值。沿用 JS 现有设置时仅手动填写这三项公开值，禁止填写凭据或后端配置。

清除进程中的 VITE_ 覆盖后执行 `pnpm dev`，手动打开 http://127.0.0.1:5190 。仅 `/api/v1` 代理到 http://127.0.0.1:18108 。[C#](../backend-csharp/README.zh-CN.md) 独立启停，离线时返回代理错误。本机源码模式忽略 dotenv 文件，关闭 mock 和演示账号。选择文件无效、启动参数冲突或端口占用时启动失败。Git、构建、预览及现有容器目录布局忽略该选择文件。

修改后重启。停用时先停止 Vite，将选择文件移出工程，再启动即可恢复常规 Vite 配置。切换后重新登录。退出和保存可能真实提交，切回原入口无法撤销。

## 稳定边界

- src/app/moduleRegistry.js 是唯一 manifest/locale 发现与校验装配入口。
- src/router/index.js 与 src/locales/index.js 消费其活动路由和双语文案。
- src/layouts/ 只承载壳层结构；业务页面逻辑归属各自模块。
- src/api/ 只承载 auth/request/mock-mode 基础设施；业务 API facade 归属模块。
- 侧栏根据 manifest navigation 生成，与路由/默认入口使用相同 access provider。必需 system 保持启用，可选模块可退出全部四个 consumer。

## PW 界面约定

从 [frontend-ui 文档路由](../../.codex/skills/frontend-ui/SKILL.md#3-文档路由)查阅[共享设计基线](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#适用范围与主题归属)和[工程接线指引](../../.codex/skills/frontend-ui/FRAMEWORK.md#3-主题控制链)。PW 沿用 Vue 3 + Vite + JavaScript、Ant Design Vue 4.2.6 组件及主题和语言接线。新项目按 [AIIS 初始化决策](../../.codex/skills/aiis/INIT.md#1-初始化决策)和[模板选型](../../.codex/skills/frontend-ui/FRAMEWORK.md#21-可运行模板与初始化流程)选择。Vue 工业前端默认使用 [TypeScript 模板](../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-ts/README.zh-CN.md)，明确选用或获准保留 JavaScript 时查阅 [JavaScript 模板](../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/README.zh-CN.md)，维护 Element Plus 在用界面查阅[存量指引](../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移)。

### 主题、壳层与验证

- [PW 主题 token](src/styles/theme.css) 的浅色主色实底为 `#00738A`，深色为 `#65D3E4`。实底文字和图标取 `--primary-on-solid`，悬停取 `--primary-light`，按下取 `--primary-dark`，低强调选中取 `--primary-subtle`，键盘焦点取 `--focus-ring`。
- [登录页](src/pages/login/index.vue)使用共享主题背景和 32 CSS px 圆角外壳，左侧竖排 Logo、本地化系统名称和可选描述，右侧放表单。标题前放 18 CSS px 盾牌校验图标，与字段左缘对齐。窄屏品牌移到表单上方，长文可换行，页面可滚动。参见[品牌配置](#品牌-logo-配置)及[共享登录规则](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#登录)。
- [主布局](src/layouts/MainLayout.vue)的 40 × 40 CSS px 导航按钮内居中显示三条等长横线。两处顶栏共用时钟、主题、全屏、语言，按此顺序排列，工具按钮使用 44 × 44 CSS px 圆形。中文显示 `EN`，英文显示 `中`。登录成功进入授权页面时，顶栏及控件从测得的登录位置展开并移动一次，约 420 ms，导航、面包屑和账号区淡入。减少动态效果时直接显示最终布局。参见[共享控件](src/components/shell/HeaderUtilityCapsule.vue)及[转场](src/components/shell/loginTopbarTransition.js)。
- 固定顶栏对齐时扣除内容滚动条，宽版左右各比内容宽 6 CSS px，首屏间距 14 CSS px。768 CSS px 及以下与内容等宽，间距 12 CSS px。内容独立滚动，键盘焦点被顶栏遮挡时带回可见区。不支持连续曲率时玻璃面回退到普通圆角。减少透明度或强制色彩时改用实底，内容在顶栏下方滚动。参见[共享壳层规则](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#壳层与导航)。
- 固定侧栏宽 236 CSS px，外层右边线贯穿独立滚动的权限菜单与品牌区，品牌区顶部省略分隔线。收起后可从导航触发项打开浮动菜单，位于顶栏下方 10 CSS px。指针移出后约 180 ms 收起。按 Escape 关闭并返回触发项。返回顶部操作面向内容滚动区。具体行为查阅 [PW 主布局](src/layouts/MainLayout.vue)。
- 使用现场浏览器可视区，默认桌面 1440 × 900、横屏平板 1024 × 768 CSS px，覆盖中英文与明暗主题。登录另查 390 CSS px、长品牌和键盘路径。检查焦点、悬停、按下和选中、键盘及触屏、全屏、登录失败和重试、会话恢复，以及长正文弹窗的标题和页脚可达性。按实际背景量测，普通启用文字至少 4.5:1，操作图标和焦点至少 3:1。按实际使用场景纳入手机或平板竖屏。参见[共享验收规则](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#主题适配与验收)。

### 工作区、列表与操作

- 使用 [BaseCard](src/components/common/BaseCard.vue)落实[共享工作区布局](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#页面布局与工作区)。至少有两个当前用户可访问的工作区且切换会成组更新主卡时，使用同宽上卡及独立按钮，上卡省略标题和按钮组底板。按钮对齐主卡标题与内容左缘，复用 `card-action-segmented--independent` 和共享大号按钮。仅有一个可访问工作区时直接展示主卡。
- 常规列表用 [PwListCard](src/components/common/PwListCard.vue)，无独立筛选用两栏，有筛选用三栏。第二栏输入、只读框及筛选按钮高 32 CSS px、圆角 12 CSS px。标签字高 13 CSS px、行高 20 CSS px。卡片横向内边距 24 CSS px，600 CSS px 及以下为 16 CSS px。独立筛选区上下各 16 CSS px，分隔线至结果 12 CSS px。查询应用条件，重置恢复页面默认条件并更新结果。换行时末组条件优先与靠右的查询、重置同排。停机实绩筛选分两行时首行放产线编码、状态、来源、班次，次行放停机类型、业务时间范围和按钮。
- 表级工具条位于横滚区外，距表头 10 CSS px，与表格下方横滚轨道呼应。工具条和分页栏同色，底色略深于表头，最小高度均为 40 CSS px，仅外侧保留圆角。已选数量及可用批量操作固定在左侧，零选中也保留该组位置。列宽重置在右侧。适用紧凑空态的列表用 32 CSS px Ant Empty 简图、6 CSS px 图文间距及上下各 14 CSS px 留白。成功零行保留表头、重置和分页，区分加载、空态、权限和失败。计划与实绩保留在用的单行省略和溢出标题，详情显示完整值。列表、图表和指标卡共用卡片边距。指标名、数值、符号及单位保持可读，区分缺测和实测零。
- 按[表格与本机列宽规则](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#数据表与本机列宽偏好)及[共享列宽工具](src/utils/tableColumnWidths.js)接线。PW 复选框使用 16 × 16 CSS px、3 CSS px 圆角。选择列复选框居中，选中时高亮整行及固定列，编辑布尔字段时仅在控件体现状态。操作列查阅[共享规则](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#操作列与行操作)和 [PW 测宽](src/components/common/useTableActionColumn.js)。48 CSS px 单按钮的列宽通常为约 80 CSS px。
- 遵循[共享状态与帮助规则](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#卡头状态与帮助)。[ActionButton](src/components/common/ActionButton.vue) 卡头、筛选和行内分别用 40、32、24 CSS px。自动刷新与手动刷新并存时，自动刷新在前，手动刷新放最右。行内组用 `row-actions` 靠右，页面级组用 `table-actions`。详情用中性描边，编辑用浅青蓝底、青蓝字和约 1 CSS px 青蓝描边，删除用危险色文字。Ant Tooltip 使用相应浮层宿主，标题帮助用 `bottomLeft`，工具短提示优先用 `top`。触发项可聚焦且具备可访问名称，支持悬停、聚焦和触屏，按 Escape 关闭。参见[计划与实绩](src/app/plan/components/TaskPage.vue)。
- [PwPagination](src/components/common/PwPagination.vue)沿用[共享页脚顺序](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#表格页脚与分页)，启用跳页时置于翻页组内，固定页长省略档位选择。空表保留分页，禁用不可用的翻页操作。[维保记录](src/app/maintenance/views/RecordsPage.vue)提供 10、20、50、100 条/页，默认 20。

### 业务弹窗

- 使用 Ant Modal、PW 的 `standard-form-dialog` 主题接线及[共享弹窗规则](../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#业务弹窗与反馈状态)。标题与主卡一致，16 CSS px、约 590 字重、行高 1.35。紧凑确认窗标题 14 CSS px，页脚按钮 36 CSS px，按内容采用 416 或 540 CSS px 宽。普通表单页脚按钮 40 CSS px，可调整列宽的弹窗表格工具按钮 24 CSS px。
- 正文滚动时标题和右对齐页脚保持可达。纯查看提供「关闭」，表单页脚用「取消」和原「保存」或「确认」。危险确认默认聚焦取消。可关闭时遮罩、Escape 和取消均可无提交关闭，焦点回到触发项或所属区域。嵌套时先关最上层，保留父窗草稿与滚动锁。按各页约定处理保存期间的关闭限制，失败保留草稿。
- [曲线设置](src/app/monitor/views/observations/admin.vue)基础字段每项一行，指标编辑区占满正文，每条指标的选项与操作放在一起。已有专用「清空」动作时与字段分组靠右，可访问名称包含字段。[任务表单](src/app/plan/components/TaskPage.vue)展示清空如何更新字段草稿并沿用原校验和保存约定。批量编辑弹窗提供筛选、翻页或刷新时保留未保存内容。[批量字段编辑](src/app/plan/views/shared-fields/index.vue)使用独立草稿，取消放弃草稿。参见[过程记录及指标列](src/app/equipment/components/observations/RecordList.vue)的表格弹窗接线。

### 业务时间与日期筛选

- 遵循[跨运行时的时间合同](../../AGENTS.md#7-时间与时区)。PW 业务时间用 `Asia/Shanghai`，默认以 24 小时制 `YYYY-MM-DD HH:mm:ss` 显示。诊断或明确业务需要可显示更高精度，存储、API、IPC 和日志精度按原义保留。页面或字段帮助说明时区及实际时间字段。日期范围的标题标明业务字段和日期或时间，占位为「开始」「结束」。单值按用途显示「选择月份」「选择日期」或「选择日期和时间」，并说明留空行为。按自然日筛选时包含整个结束日。
- [计划与实绩](src/app/plan/components/TaskPage.vue)、[任务质量](src/app/quality/views/results/QualityList.vue)和[采集历史](src/app/acquisition-data/views/history/index.vue)使用 Ant Design Vue `RangePicker`。计划、实绩和任务质量可只填一端，有结束时间即传 `endInclusive=true`，包含该精确时刻。采集历史的显式范围须双端，允许相等，最长七天（含七天），并传 `endInclusive=true`。清空范围回到最近 50 条样本。对默认半开区间的已发布接口，其他调用方可以继续省略该参数。参见[计划与实绩手册](../docs/generic-plan-performance-guide.zh-CN.md#2-页面入口与权限)以及[通用任务](../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)、[任务质量](../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)和 [PLC 采集事实](../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md)合同。

### 历史设计查阅

历史任务里的链接按记录当时的目录和版本解释。从仓库根使用 `git show <提交>:<目录>/<文件>`，以表中的固定提交读取 `DESIGN.md` 或 `DESIGN.zh-CN.md`。如需核对某个任务更早的精确版本，按原任务所记指纹和证据定位。

| 目录 | 固定提交 |
| --- | --- |
| `platform-world/frontend-javascript` | `a7c0fddc1ce0e6b0cb4740b94eeedb7944e6c0bb` |
| `frontend-js` | `2b4c529bb2980e8a57655834ea8216c3fcda5173` |

## 命令

~~~bash
pnpm install
pnpm dev
pnpm check:modules
pnpm test:modules
pnpm build
~~~

只能使用 pnpm。Vite 只在进程启动时读取 .env，修改环境后需要重启进程。VITE_* 是公开浏览器配置，不得写入 secret。

## 项目页面配置

页面访问和操作权限分别判断。登录返回 `user.capabilities`，恢复会话时在进入受保护页面前请求 `GET /auth/me`。本地缓存中的能力不作为操作授权，退出时清空会话。缺少能力数组时隐藏受控写操作。后端逐次校验请求。

从实绩详情补建计划同时要求 `plan.list` 和 `plan.write`。排班记录变更同时要求 `scheduling.write` 和记录接口返回的 `canWrite`，配置管理使用 `scheduling.config`。保留原有行、角色和字段限制。字典请求使用 `/system/dictionaries` 和 `/system/dictionary-items`，质量详情使用 `/quality/results/by-taskno/{taskNo}`，均相对于配置的 API 根路径。

宿主机 `pnpm dev` 与 `pnpm build` 共用 Git 忽略的 `.env`，[Windows 生产部署](../deployment/docs/windows.zh-CN.md)另复制 [.env.production.example](.env.production.example) 为 `.env.production`，覆盖 API 前缀、模拟和演示开关。
[C# + JS Docker Dev](../deployment/linux-dev.zh-CN.md) 继续使用本目录的 `.env.docker.dev`，缺失时启动器从[示例](.env.docker.dev.example)复制。Python + JS 联调使用[宿主机源码](../deployment/README.zh-CN.md#宿主机源码开发与-database-only)。

Vite 在启动时读取 `.env`、
`.env.local`、`.env.[mode]`、`.env.[mode].local`（后者覆盖前者），现有进程变量优先。
`dev` 默认 development、`build` 默认 production；已有 mode/local 文件仍按此规则生效。

```dotenv
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","performance.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["performance.list"]'
```

数组填写 manifest 的 `meta.pageId`；operator 必须是 supervisor 子集。`[]` 不授权页面，
admin 内置且不在 env 配置。仅允许已启用的有效 leaf 页面，重复、未知、未启用、admin 专属页面、
非法 JSON 或缺失数组均明确失败；未知角色拒绝访问。配置只控制菜单、路由与默认入口，API 仍须后端授权。
模块 `enabled` 控制装配，`navigation` 和 leaf `visible` 控制菜单；模块 `order` 控制组顺序，
leaf `navigation.order` 控制组内顺序。当前 plan 20、performance 30、system 80，dashboard 和 aiis_demo 保持关闭。有计划页面权限时优先进入计划，否则按现有可访问页回退。退役 dashboard 与旧卷材实绩 pageId 须在另获批准的切换中从活动授权移除。

旧 `VITE_ROLE_PAGE_ACCESS_JSON` 对象要将 supervisor/operator 数组原样迁到两个新变量，保留成员、
顺序和其他设置。旧 JSON 在 README 历史节留档，实际 env 只保留活动配置与用途说明。不能同时保留活动旧 key；checker 会明确报迁移错误。
旧对象缺少角色时迁为 `[]`；非法对象、额外角色或新旧冲突须先人工处理，不能静默清空。
旧授权引用未迁入模块时应保留原值，启动/构建会报未知 pageId，待模块迁入或明确调整授权后恢复。

```bash
pnpm check:access --mode development
pnpm check:access --mode production
```

这两个命令与 dev/build 共用有效 env 校验。`pnpm check:modules` 只校验模块合同，不读取 env；
两个 checker 裸调用仅显示帮助。修改 env 后重启 dev；交付时重新 build dist，单独重启 Nginx
不会改变已编译权限。生产构建应核对 API 地址并关闭 mock。生产构建会移除演示账号，夹具构建仅用于隔离测试。

## 环境变量用途

两份已跟踪 example 提供公开默认值；实际 `.env` / `.env.docker.dev` 继续被 Git 忽略，不要把整份
真实 env 复制到文档或提交。下表说明当前读取方，不涉及后端凭据或 API 授权。Vite 在启动时读取
配置，被前端消费的值会写入浏览器构建产物。修改后重启 dev；消费的构建值变更后重新构建正式
`dist`。修改 env 或单独重启 Nginx 都不会改写已有 bundle。

| 配置项 | 用途与适用范围 |
| --- | --- |
| `VITE_API_BASE_URL` | 浏览器 HTTP API 基础地址，由 `src/config/api.js` 读取。默认 `/api/v1` 为同源请求：开发时由 Vite 代理，部署时由现有 Nginx 配置代理。绝对 URL 必须是浏览器能访问的地址，不能只在容器网络内可达。 |
| `VITE_PROXY_TARGET` | `vite.config.js` 中开发 `/api` 代理的目标。宿主机与 Docker dev 的网络环境不同，应填写 Vite 进程可访问的目标；此值不设置正式 Nginx upstream。 |
| `VITE_APP_PORT` | Vite 开发服务端口；缺失或无法解析时回落到 `5190`。它不设置 Nginx 监听端口。 |
| `VITE_REQUEST_TIMEOUT` | HTTP 请求超时，单位毫秒；默认 `10000`，由 API 配置读取。 |
| `VITE_FRONTEND_MOCK_ENABLED` | 精确为 `true` 时使用前端本地诊断 mock；其他值走真实 API facade。mock 结果不验证后端行为，交付时保持 false。 |
| `VITE_SUPERVISOR_PAGE_ACCESS_JSON` | supervisor 的 JSON 授权数组，元素为已启用、非 admin 专属 leaf 的 `meta.pageId`。`[]` 不授权页面；数组不改变模块 `enabled` 或后端权限。 |
| `VITE_OPERATOR_PAGE_ACCESS_JSON` | operator 的 JSON pageId 授权数组，必须是 supervisor 子集。未知、关闭、admin 专属页面或非法数组会阻止 dev/build。admin 内置，没有 env 授权数组。 |
| `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED` | Vite 开发服务（含 Docker dev）仅在精确为 `true` 时显示仅填表的演示项。每次 `pnpm build` 都剔除入口和预填数据。`pnpm preview` 和 Nginx 使用该构建结果。 |
| `VITE_SYSTEM_NAME_ZH_CN` / `VITE_SYSTEM_NAME_EN_US` | 可选逐语言系统名，通过全局 `common.systemTitle` 用于登录 hero 大标题、Logo alt 与浏览器标题。独立 trim，缺失/空白时保留各语言原有默认。 |
| `VITE_SYSTEM_SUBTITLE_ZH_CN` / `VITE_SYSTEM_SUBTITLE_EN_US` | 可选逐语言登录 hero 描述，通过 `login.subtitle` 显示。独立 trim，缺失/空白时整行和间距隐藏，不回退到另一语言或名称。example 为活动 demo 署名，源码及独立 Dockerfile 默认空。 |
| `VITE_OPEN_BROWSER`（可选，四文件当前未配置） | 精确为 `true` 时在 Vite dev 启动时打开浏览器；缺失或其他值不自动打开。仅用于开发，由 `vite.config.js` 读取。 |

开发时新增公开配置字段，应同时维护两份对应 example 和现有本地 `.env` / `.env.docker.dev`
的活动 key，并保留用户已有值。可选字段可留空，但须说明空值语义；必填或有校验约束的字段仍须
填写合法项目值或经批准的安全默认。这是开发变更时的维护规则，不是运行时 env 同步器；
应用不会自动改写 env 文件。本次不追溯补齐既有可选 `VITE_OPEN_BROWSER`。
复制片段时替换已有同名赋值，不追加重复 key。

### 系统名称与可选登录描述

公司/组织标识使用 Logo；系统名称使用当前语言的 `common.systemTitle`。两份已跟踪 example
提供以下可直接启用的公开 demo，两描述值有意使用相同署名：

```dotenv
VITE_SYSTEM_NAME_ZH_CN="AIIS ICS Architecture"
VITE_SYSTEM_NAME_EN_US="AIIS ICS Architecture"
VITE_SYSTEM_SUBTITLE_ZH_CN="Powered by AIIS ICS Architecture"
VITE_SYSTEM_SUBTITLE_EN_US="Powered by AIIS ICS Architecture"
```

现有实际 `.env` / `.env.docker.dev` 保留原项目名称，并已补入以下可选空配置块，继续隐藏描述：

```dotenv
VITE_SYSTEM_SUBTITLE_ZH_CN=
VITE_SYSTEM_SUBTITLE_EN_US=
```

验证 demo 时替换已有对应赋值，不追加重复 key，也不要整份覆盖真实 env。清空某语言描述即可
隐藏该行。源码/i18n 和独立 Dockerfile 的描述默认仍为空；example 的 demo 是显式示例选择。

两项系统名称分别去除首尾空白。缺失、空字符串或纯空白时，保留该语言原有默认值
（`AIIS ICS Architecture`），不会借用另一语言的配置。名称按普通文本显示，保留内部空格和标点。
全局 i18n 统一接入配置；登录 hero 大标题、共用 Logo alt 与浏览器标签页标题均消费
`common.systemTitle`。标题跟随语言切换、持久化语言刷新、登录和退出，不拼接页面名称。
JavaScript 初始化前 HTML 标题仍为静态默认；认证壳不增加额外名称控件。

可选 `VITE_SYSTEM_SUBTITLE_ZH_CN` / `VITE_SYSTEM_SUBTITLE_EN_US` 描述通过 `login.subtitle`
仅显示在登录 hero 大标题下。两项独立 trim，源码默认均为空；缺失、空字符串或纯空白时移除当前
语言的整行描述及其间距，不回退到另一语言、系统名称或默认宣传语。内部空格与标点
（包括 `@ { } | < >`）按普通文本保留。
独立 Dockerfile 通过 ARG/ENV 传入两描述，默认均为空。

这些值公开且在构建期确定。宿主机 dev 修改后重启 Vite；Docker dev 修改 `env_file` 后，
须按既有流程重新创建相应容器以重新读取环境，单纯 restart 不会重载 env_file 值。
生产须重新构建 `dist` 并按既有流程交付；修改 env 或单独重启 Nginx 不会改变已有 bundle。
独立 `Dockerfile` 通过构建 ARG/ENV 传入名称/描述，名称保持中性默认、描述保持空默认。
正式部署继续提供宿主机预构建 dist。字段维护由开发变更完成，应用启动不会自动修改本地 env。

### 品牌 Logo 配置

品牌布局和资产接线详见[登录页](src/pages/login/index.vue)和[共享 BrandLogo](src/components/shell/BrandLogo.vue)。

登录页和认证壳共用 `BrandLogo.vue`，通过 `src/config/brand.js` 消费以下五项配置。组件按照图片
自然比例 contain 显示，支持左/中/右对齐，并用 ResizeObserver 更新布局。光晕使用已有主题 token：
日间模式隐藏、夜间模式显示，不修改全局主题。

| 配置项 | 支持值与回退 |
| --- | --- |
| `VITE_BRAND_LOGO_FILE` | 已打包 `src/assets/brand/*` 中的文件名，默认 `demo-organization-logo.svg`，去除首尾空白。缺失、不存在的文件及非法路径/URL 回退中性 demo SVG；仅解析本地已打包资产。 |
| `VITE_BRAND_LOGO_ALIGN` | `left`、`center`、`right`，默认 `center`。空白与大小写规范化，非法值使用默认值。 |
| `VITE_BRAND_GLOW_LEFT` | 左段：`light`、`high-light`、`accent`、`none`，默认 `light`。 |
| `VITE_BRAND_GLOW_CENTER` | 中段：相同四种模式，默认 `accent`。 |
| `VITE_BRAND_GLOW_RIGHT` | 右段：相同四种模式，默认 `accent`。 |

光晕值规范化空白与大小写，兼容历史拼写 `hight-light`，等价于 `high-light`。`light` 为白色光晕，
`high-light` 为更强白色光晕，`accent` 使用主题强调色，`none` 为透明；三个区域独立配置。
图片 alt 使用当前语言的 `common.systemTitle`。公共回退图只有通用 demo 标识，不含客户 Logo。

使用项目 Logo 时，将经审核资产放入 `src/assets/brand/`，填写文件名后重启 dev 或重新构建 dist。
带路径分隔符、穿越或 URL 的值会被拒绝；只把图片复制到 `dist` 不会注册到源码 glob。实际品牌
配置值原样保留，如果当前 Core 中没有对应文件，则按设计显示 demo。公开 example 和独立 Dockerfile
ARG/ENV 使用中性图片、center 对齐和 light/accent/accent 光晕默认值。Docker dev 未配置这五项时
使用相同源码默认值；正式 Nginx 继续读取宿主机预构建 dist。

### 旧角色配置历史记录

以下是 Owner 提供的仅含 pageId 的旧 JSON 对象，从实际 env 注释移入文档。它们仅为历史参考，
**当前应用不读取这些记录**；活动配置仍只使用两个新数组。早期模块测试曾按当时启用的页面取交集。下方历史 20/14 对象保持不变；ARCH-TASK-001 退出旧 dashboard 和卷材实绩 pageId，切换时应按当前 registry 复核活动授权。不要把旧对象恢复为活动旧变量，也不要未经模块
可用性核对就把不支持的授权复制到可运行项目配置。

宿主机开发 / 正式构建（`.env`）历史：

```json
{
  "supervisor": [
    "dashboard.home",
    "plan.list",
    "performance.list",
    "performance.split",
    "performance.print",
    "performance.quality",
    "performance.efficiency",
    "monitor.temperature",
    "monitor.energy",
    "equipment.production-parameters",
    "equipment.drive",
    "equipment.temperature",
    "auxiliary.stop",
    "auxiliary.shift",
    "auxiliary.price",
    "maintenance.log",
    "quality.list",
    "quality.control",
    "quality.spc",
    "system.user"
  ],
  "operator": [
    "dashboard.home",
    "plan.list",
    "performance.list",
    "performance.split",
    "performance.print",
    "performance.quality",
    "performance.efficiency",
    "quality.list",
    "quality.control",
    "quality.spc",
    "equipment.production-parameters",
    "equipment.drive",
    "equipment.temperature",
    "maintenance.log"
  ]
}
```

Docker 开发（`.env.docker.dev`）历史：

```json
{}
```

## 模块手册

创建模块前先阅读 [src/app/README.zh-CN.md](src/app/README.zh-CN.md)。其中说明最小 manifest、API facade、mock、locale、路由和权限/菜单边界。

## 验证

源码检查使用 Node contract matrix 与 pnpm build（含 prebuild manifest 校验）。新增/删除模块需要 dev 重启或生产重建。这些检查不启动 Docker、不连接 backend 真实数据库、不访问 PLC，也不发布版本。

已批准的 `ARCH-DOCKER-001` frontend 镜像使用固定 Node/pnpm lockfile 构建阶段，并把 dist 复制进 Nginx
runtime。runtime 不挂载源码或 `node_modules`，`/api/v1` 反向代理到 Compose 的 `backend` 服务；它只是
可丢弃的 MySQL smoke 表面，不是生产发布产物。

## 预构建 dist 部署

Python + JS 兼容部署的 [`docker-compose.prod.yml`](../deployment/python-javascript/docker-compose.prod.yml) 使用固定版本 Nginx 和本目录现有 `nginx.conf`，把 `dist` 只读挂载到 `/usr/share/nginx/html/current`。启动前使用已提交的 pnpm 锁文件构建；缺少 `dist/index.html` 会明确启动失败。交付命令使用 `/api/v1`，显式关闭 mock 和演示账号。独立前端 Dockerfile 即使收到值为 `true` 的构建参数，也沿用生产构建的演示账号剔除规则。prod 使用宿主机构建的 dist。详见[部署准备](../deployment/python-javascript/README.zh-CN.md)。


## 业务观测来源选择

设备状态四页按设备范围读取最新快照并显示配置的卡片；温度、传动和清洗监控从单独留存的过程样本
显示配置的曲线；能耗样本独立于任务。管理员配置稳定指标键、名称、卡片和曲线。缺测保持缺测和曲线
断点，真实的 0 正常显示。当前页面不使用 URL 的 `dataSource=legacy|http` 切换或默认读取 legacy 数据；
既有历史合同和原能耗统计继续遵循各自已说明的边界。

来源无关的 [v2 机器合同](../../contracts/published/http-api/equipment-observation-v2/README.zh-CN.md)
规定 SMA、第三方及其他程序经授权的 HTTP 上报；它不代表某个 SMA 或 PLC 已完成接入。配置、显示、
历史留存及访问权限参见 [r10 使用说明](../../docs/equipment-status-process-monitoring.zh-CN.md#r10-guide)。

[计划与实绩候选](../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)按当前字段配置读取，沿用列表路径、上海业务时间和本机列宽。管理员从计划管理和实绩管理各自侧栏的「本地字段管理」进入独立页面（`/plan/local-fields` 和 `/performance/local-fields`）；计划管理与实绩管理侧栏的共享字段管理入口进入同一个独立页面，使用同一份共享配置。没有同号计划时，实绩详情可进入普通计划创建。

操作步骤与接口模拟见[计划与实绩交互手册](../docs/generic-plan-performance-guide.zh-CN.md)；管理员也可参阅[字段设置简要说明](../docs/FIELD_SETTINGS_GUIDE.zh-CN.md)。

## 采集数据

在实时数据中按 PLC 和 DB 筛选各点最新值，跨页结果可能来自不同轮次。核对同一轮时，进入采集历史，选择上海时间范围（含结束时刻），打开样本详情，核对样本 ID、写入合同和总点数。每页最多显示 100 点。

详情请求携带 `fullSample=true`。页面没有预先标识仅支持 v2 服务的配置。合同缺失或为 null 时显示「未记录」，最多接收 512 点。只有明确标注 `plc-facts/v3` 才允许最多 1024 点。版本或点数校验失败时，请核对读取服务并刷新历史记录。

## 质量管理

质量列表展示结构化任务结果。有权限的用户可按任务号新增一条结果，并编辑允许人工录入的字段。用户访问遵循现有页面权限。旧检验链接经质量列表权限校验后进入质量列表，隐藏的 `quality.control` 页面标识兼容已有授权列表。管理员通过本地字段管理配置质量字段，两个列表使用公共的本机列宽偏好。[质量 HTTP 合同](../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)

[任务质量变体](src/app/quality/views/results/QualityList.vue)（`/quality/list`）使用服务端筛选和分页，默认 20 条，10、20、50、100 档均显示本地化单位，空表保留每页条数选择。任务号和目标分列吸收余宽，实底操作列固定在最右，表头上方的列宽重置在空表仍可用。日期、页大小和帮助使用本页浮层宿主，布尔选项随弹窗正文滚动定位。保存期间保持弹窗。可关闭时，遮罩、Escape 或取消放弃草稿。保存失败保留草稿和反馈。关闭恢复焦点，离开页面清理本页浮层宿主。

管理员在「能耗管理 → 配置管理 → 写入登记」通过现有登录会话维护来源标识、名称和启用状态。表计指标保留独立选项。[能耗写入合同](../../contracts/published/http-api/energy-registered-ingest-v1/README.zh-CN.md)

「能耗管理 → 配置管理」默认展示采样组配置，随后按表计管理、表计指标配置、曲线设置、写入登记、单价项目配置排列。新建表计指标及曲线引用时，可选择适用的启用采样组。

管理员在「能耗管理 → 配置管理 → 曲线设置」按采样组配置图表，并为每条曲线选择表计和指标。「能耗统计」有可见启用组时默认进入曲线概览，每组一张图。也可切换单图或手动查询。所有图共用上海时间筛选。多表配置图的统计详情按图例顺序显示各启用曲线的读数、采集时间、时段用量和统计状态。单表配置图的汇总取第一条启用曲线。[能耗曲线组](../../contracts/published/http-api/energy-curve-groups-v2/README.zh-CN.md)

手动查询的筛选留空时，「能耗统计」按可读范围内最近的采集时刻定位表计和采样组，并显示该组最近最多 20 条采样。曲线卡底部图例显示实际表计。悬停状态标签可预览详情，点击可固定详情。自动刷新默认关闭，开启后每五秒刷新最近采样，查询固定历史区间时暂停。

「维保管理」归属停机实绩、故障日志、保养日志和管理员专用字段管理。停机仍使用 `/auxiliary/stop` 直链和 `auxiliary.stop` 页面授权。故障日志页面授权为 `maintenance.fault`。班组管理仍归辅助管理。故障日志用于处理完成后人工留档，操作人、故障原因、处理措施、处理结果均可通过字段管理配置，见[配置及写入示例](../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md)。

保养日志使用 `/maintenance/log` 和 `maintenance.log` 页面权限。每次保养独立新增，必填设备编码和保养项目。保养日期默认上海当天，操作人默认登录用户名，均可修改。产线、任务号、内容、周期和备注选填。重复设备按日志 ID 区分。按设备编码筛选，不再使用旧维保项名称或 ID。历史缺失编码显示“未登记”。填入周期（含 0 天）才显示下次日期和状态，保存后及上海午夜重新查询后端结果。

[维保字段管理变体](src/app/maintenance/views/FieldsPage.vue)（`/maintenance/fields`）是认证壳中的管理员工作区。上卡切换停机、故障和保养，列宽按工作区和字段在本机保存。名称列补足余宽，横滚留在表格内。空表保留重置列宽和分页，默认 20 条/页，提供 10、20、50、100 档位。浮层放入本页宿主，弹窗内类型选项置于遮罩上方并随独立滚动的表单定位。可关闭时遮罩和 Escape 取消并回焦，校验或保存失败保留草稿。依标准视口检查列宽、分页、浮层对比度和退出清理。

管理员在[配置管理](src/app/maintenance/views/TypesPage.vue)（`/maintenance/types`）维护停机类型及保养项目。例如在保养项目中新增编码 lubrication、中文“设备润滑”、英文“Equipment lubrication”，启用后操作员可在保养日志中选择。台账使用配置中的双语名称，停用项仍可展示和筛选历史，新增和换值只提供启用项。历史未知类型显示原码。停机弹窗按时间预览状态，列表及详情采用接口状态。使用类型设置前先完成[维保迁移](../backend-python/app/maintenance/README.zh-CN.md)。

## 排班管理

排班管理的独立月历、数据和配置页由模块 Registry 装配。后端完成采用及权限配置后，构建时配置 `VITE_SCHEDULING_ADOPTED=true`。

Task ID: ARCH-FE-012
Revision: r4
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r4 精确范围、准写路径和 AC21–AC29。交 Development 实施单一 dev 候选，经独立 Verification 和 Human Owner 最终验收后，再一次合入 PW JavaScript 主开发目录。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW JavaScript 全量 Ant Design Vue 迁移候选的界面收口及 dev 验收
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本稿第 7 节
Depends On: ARCH-FE-009 r1, ARCH-FE-010 r1, ARCH-FE-011 r2
Related Task: AIIS::FUI-007, AIIS::FUI-008
Created: 2026-12-08 Asia/Shanghai
Updated: 2026-12-08 Asia/Shanghai

# PW 界面样式收口与 Ant Design Vue 迁移 · ARCH-FE-012 r4 规格

## 1. 批准范围和基线

范围限已登记页面的组件、交互和 PW 项目规范，归属 [PW PLAN](../../PLAN.zh-CN.md)。Human Owner 已批准精确 r4 范围，原文见第 8 节。r3 QA5 已通过 AC13–AC20，原记录中的 Human Owner 最终验收仍待定。[r3 完整原文](#9-冻结的-r3-规格原文)和历次证据均保留。

r4 用 55405 对应的 r3 QA5 冻结源码作底本，在 `.local/ARCH-FE-012/rev4/` 的同一套 dev 候选中吸收 55407 已列差异，再按 R15–R17 完成剩余样式调整和项目规范同步。现有 55405 服务与构建保持冻结身份，55407 服务和资料留作审阅对照。最终交一套通过独立 Verification 的 r4 dev 预览。Human Owner 验收通过后，才将累计差异一次合入现有 `platform-world/frontend-javascript/` 主开发目录并复验。

| 依据 | 身份和用途 |
| --- | --- |
| r3 QA5 冻结 | [55405 完整预览](http://127.0.0.1:55405/login?preview=full) · [Development 交接](tasks.md)末节 · [独立验证](checklist.md)末节。实施基线为[冻结源码](../../../.local/ARCH-FE-012/rev3/qa4-rework/source/)。正式 r3 规格 SHA-256 为 `b6d6ef3ef8577a1d90e54a119aaff49aa43c6896461f6fd01e1288ca0b2d3a9a`。 |
| 冻结与正式改前 | [指纹表](../../../.local/ARCH-FE-012/rev3/qa4-rework/candidate-fingerprints.json) SHA-256 `3b086cd282bbb6f0bbadf7cb55acab93f9ba74ec7ee66adfa151e7066ba6cc3b`。[累计补丁](../../../.local/ARCH-FE-012/rev3/qa4-rework/candidate-cumulative.patch) SHA-256 `35c546e125607418f5617451dd73f0b6af20730a400fa78d63fc8e3bcb517f8a`。[冻结构建 manifest](../../../.local/ARCH-FE-012/rev3/qa4-rework/revised-dist/.vite/manifest.json) SHA-256 `c2ac4fcc190ff558f460783132033108bcec92e1df51f233b7764e74d1642ad6`。本轮只读核对指纹表的正式改前 96 项、冻结源码 96 项和构建 95 个资产均相符。正式改前包含已验收而尚未提交的内容。 |
| 后续 UI 审阅 | [55407 审阅预览](http://127.0.0.1:55407/login?preview=full) · [试改源码](../../../.local/ARCH-FE-012/rev3/batch-dialog-review/app/) · [试改构建 manifest](../../../.local/ARCH-FE-012/rev3/batch-dialog-review/dist/.vite/manifest.json)。manifest SHA-256 `c585791b32e24df42bfa166888cae3ac1fc9b8f2842a9ec7f1ad96ed8b1e4c00`。两份应用树对照得 9 个不同文件，内容见 R14。审阅版用于差异和视觉对照，r4 的 verdict 以新候选独立验证为准。 |
| 入口和环境 | [会话交接](../../../.local/ARCH-FE-012/ui-followup-handoff.md) · [106 模式视觉走查](../../../.local/ARCH-FE-012/rev3/batch-dialog-review/dialog-style-audit.md) · [范式和设计审阅](../../../.local/ARCH-FE-012/rev3/batch-dialog-review/ui-patterns-and-design-review.md) · [预览资源清单](../../../.local/ARCH-FE-012/ui-preview-runtime.csv)。55407 的 212 次观测为 106 模式乘两组视口／主题／语言。QA5 的 234 条另计每视口 11 个无活动弹窗或兼容入口，另有写入、浮层及竞态证据。 |

## 2. 本轮产品需求

### R14 · 采用 55407 已试改的四组源码差异

| 内容 | 已核对的差异及拟采用规则 |
| --- | --- |
| 字段清空同行 | `TaskPage.vue` 的计划编辑、实绩编辑与详情内补建计划，`RecordsPage.vue` 的停机实绩、故障日志、保养日志各新增和编辑，共 9 个现有条件模式。使用 `theme.css` 中同行组合，清空置控件右侧，按钮的可访问名称含字段名。可空、可编辑、草稿字段键是否存在、适用模式和保存中禁用继续由对应页面按原条件判断。清空沿用既有空值表达，`null`、`false` 和 `0` 各按原意义处理，明确保存才会发出原请求。 |
| 四个批量编辑 | `TaskFieldEditor.vue` 与 `plan/views/shared-fields/index.vue` 共用紧凑表工具条。在计划／实绩共享字段和计划／实绩本地字段的批量编辑中，左侧为已选数量和横滚说明，右侧为小号重置列宽。四个模式均采用无重复标题栏关闭按钮的外观。表格选择范围、跨页草稿和作用域沿用原规则。 |
| 曲线设置单列 | `/monitor/observations/admin` 新增／编辑曲线的基础字段单列，指标组全宽，组内选择器、线型和操作按可用宽度换行。沿用原有指标身份、选择、排序和启用语义。 |
| 固定侧栏底部 | `MainLayout.vue` 采用 Logo 区上边分隔线删除的差异。菜单独立滚动，品牌固定在底部，悬停菜单和顶栏间距可辨。核对固定／浮动侧栏、Logo、键盘菜单、顶栏和返回顶部既有入口。 |

55407 的另外两处差异为 PW 双语 DESIGN。清空、工具条和曲线单列条款按 R17 一并定稿。

### R15 · 以在用入口固定四种弹窗范式

| 范式 | 结构、尺寸及参考入口 |
| --- | --- |
| 普通表单 | 标题、分组字段、右对齐「取消／保存」。标题 16 CSS px。短窗使用现成紧凑外壳并居中，长窗正文独立滚动。连续设置或重复组按单列，相关短字段可成对。可见清空用 24 CSS px 小号次要动作，校验显示在字段组合下方。以维保字段新增／编辑、过程曲线配置及系统用户编辑为参考。调整的普通保存窗使用现有 40 CSS px 页脚档位，质量本地字段等其它专用密度继续按实际宿主作为变体。 |
| 只读详情 | 对象标题、按业务分组的标签和值、右对齐「关闭」。长值折行，正文独立滚动。计划／实绩详情为参考，现有参数复制置于正文起始工具位置。设备、过程、能耗详情中可编辑的备注和复核沿用原保存行为，按带表格弹窗处理。 |
| 带表格的弹窗 | 标题、按需独立筛选、表级工具和表体、按需分页、可达页脚。四个批量字段编辑为参考。可调列宽的表有独立工具条及实际表内横滚，表级短说明／计数在左，24 CSS px 重置列宽在右。长正文独立滚动，静态 Descriptions 或业务摘要表沿用原呈现。 |
| 紧凑确认 | 用系统用户删除、来源接管的现有确认作参考。标题交代动作，正文呈现对象、范围和后果。标题 14 CSS px，页脚按钮 36 CSS px，常用外壳基准宽 416 CSS px。已有保护提示需要更多行宽时用紧凑 540 CSS px 档，两档均受视口限制。危险动作使用清晰的危险主按钮，默认焦点到取消。嵌套沿用接管等现有确认级别。 |

沿用已有 Ant Modal、主题、局部浮层宿主、按钮与键盘栈。标题、正文、页脚同轴，只有一层可见边线与阴影。页脚已有等效关闭或取消时省略重复的标题栏 ×。空闲可关闭时，遮罩与 Escape 均按取消处理，显式主操作才提交。维持各页面既有保存中关闭约束、失效实例隔离及关闭回焦路径。

### R16 · 剩余在用入口和拟定选择

下表沿用 55407 走查截图从 001 开始的编号。[逐入口测量](../../../.local/ARCH-FE-012/rev3/batch-dialog-review/dialog-style-evidence/audit.json)中的 `index` 从 0 开始，截图编号为 `index + 1`。模式定义沿用 r3 §4。

| 改动 | 入口及拟定选择 |
| --- | --- |
| 六个子表工具条 | `062` `/acquisition-data/history` 样本详情，`084/085` `/equipment/observations/data` 指标列设置／实时快照详情，`088/089` `/monitor/observations/data` 指标列设置／记录详情，`104` `/energy/observations/data` 样本详情。在紧邻表头的独立工具条右置小号列宽重置，有指标标题、计数、短说明时在左保留。指标列设置的「查询／重置筛选」留在筛选区。设置窗采用居中且正文可滚动的宽表布局，沿用既有筛选、页大小及保存。四个批量编辑 `019/024/029/034` 作为同一规则的回归对照。 |
| 十个重复关闭 | `021/026` 计划／实绩共享字段批量删除，`068–072` `/auxiliary/shift` 班组新增／编辑、排班新增／调整及规则编辑，`102/103` `/energy/observations/admin` 单价项目新增／编辑，`105` `/auxiliary/price` 新增单价。省略标题栏 ×，沿用同一取消入口的遮罩、Escape、提交保护、焦点和请求时序。 |
| 仍用表单壳的危险确认 | `/plan/shared-fields`、`/performance/shared-fields`、`/plan/local-fields`、`/performance/local-fields` 的单条及批量删除 `020/021/025/026/030/031/035/036`，停机实绩／故障日志／保养日志删除 `046/050/054`，能耗写入登记停用／删除 `100/101`。用 R15 紧凑确认外观及焦点规则。保留原目标、批量计数、引用保护、版本冲突、停用后果和反馈。系统用户、设备写入登记、采集来源删除及接管按既有紧凑确认回归。 |
| 短窗、复制与清空 | 班组和排班四个短窗使用 680 CSS px 紧凑档、居中和视口限宽。规则窗居中，保留两组时间字段所需的现有 920 CSS px 上限和正文滚动。其普通落盘页脚用「保存」。`065` `/acquisition-data/sources` 的「复制参数」固定为参数正文首行右侧的 24 CSS px 次要动作，标题保持对象名，保留剪贴板拒绝后的选中文本回退。`037/039` `/quality/list` 已有同行清空改为小号并补字段可访问名称，采用普通保存窗的页脚档位，沿用局部 Ant 前缀及宿主。 |
| 重复配置行 | `078/079` `/equipment/observations/admin` 卡片设置与 `096/097` `/energy/observations/admin` 曲线组参照 `086/087` 过程曲线。标题写明对象和动作，连续项单列，复合组占满正文宽度。选择、开关、上移／下移、移除保持可辨可操作，保留原校验及业务顺序。 |
| 在用图表、信息卡和混合页 | `/auxiliary/price` 日历史表的列宽重置移到临表头工具条右侧，缩为 24 CSS px。日期仍只筛选历史表，现价区仍独立。设备生产参数／传动／温控／清洗四页与过程温度／传动／清洗／能耗统计四页作为既有结构样例，回归 `BaseCard`、分组指标卡、`CurveChart` 的标题、单位、值、键盘和两主题。`/auxiliary/shift` 的月份区和日历仍用现有专用工作区，月份区重排延后。 |

### R17 · PW 双语 DESIGN 和根 AGENTS 同步

将实际验证过的布局写入 PW [DESIGN](../../../platform-world/frontend-javascript/DESIGN.md) 和 [DESIGN 中文](../../../platform-world/frontend-javascript/DESIGN.zh-CN.md)。补齐四类弹窗选择、示例、大小档位、独立滚动、键盘、等效关闭、编辑清空、紧凑子表工具条。记录同一主卡的两段／三段和可复用的列表、图表、指标卡结构，指标卡长标题与完整数值、符号及单位可读，保留缺测与真实 0 的差异。同步 55407 侧栏依据以及现有顶栏、固定／浮动菜单和返回顶部的可观察约定。记录实际列表单行及溢出提示、表级工具顺序、当前页显示与「总条数 → 翻页 → 每页条数」的范式。两处 Ant 试点的来源和可复验宿主作为既有变体保留。

根 [AGENTS](../../../AGENTS.md) 的变动限 §2 的 PW JavaScript 当前组件库和模板入口、§8 的公共列宽和操作列、§9 的弹窗与验收、§10 的工作区和列表规则。长期约定链接到双语 DESIGN。把当前采用规则与历史试点记载对齐，项目实际源码路径须可跳转。验收后文档随核验通过的累计差异一并合入。沿用 `frontend-ui` 和 `project-governance`，界面文案依 `i18n-workflow` 使用成对 locale。

## 3. Mock 预览与接口形状

### R18 · 单入口、可重复的前端合成状态

dev 候选预览用 `VITE_FRONTEND_MOCK_ENABLED=true`，先走现有 [Mock 开关](../../../platform-world/frontend-javascript/src/api/mockMode.js) 和 API facade。已接入入口包括鉴权、系统用户、质量和辅助管理的既有模拟。计划／实绩共享任务、采集、设备状态、过程监控、维保记录与能耗观测／单价的直接 `request` 调用，按实际触达的 URL 和方法从 [r3 同源内存夹具](../../../.local/ARCH-FE-012/rev3/qa4-rework/fixture.mjs) 复用最小响应。已有 facade 模拟若缺渲染 106 模式所需的数据，只在候选的预览覆写内补同名返回。补充数据保存于任务目录，和产品差异分开核对。独立检查可用浏览器请求拦截补失败、时序与边界，Owner 预览以同一个可打开的回环入口和可重复的场景链接／操作提供必要状态。

现有 `src/api/mock/auth.js` 返回固定诊断 token，r3 同源夹具按其登录生成的 token 查找会话。dev 预览的鉴权 Mock 与 HTTP 补位使用同一个任务内会话。由同源合成登录分配角色和身份，鉴权 Mock 返回既有解包形状，端点按该会话继续校验访问，退出与重新登录按角色隔离，未知身份沿用拒绝。该兼容层属于预览覆写，产品鉴权入口按冻结源码。

| 最少场景 | 入口和验证用途 |
| --- | --- |
| 正常与长数据 | 内置合成 admin 角色。计划、实绩、四组字段、系统用户、质量、三类维保记录、采集样本及接入参数、班组排班、设备和过程配置／详情、能耗各既有工作区和单价。现有前置条件由有限记录满足，比如可补计划的实绩、允许清空的手工字段、已绑定指标、可写复核、保护字段、可停用／删除对象。宽表有足够列与行，图表有短／长标签、单位、缺测和 0。 |
| 空、加载与读失败 | 用户或计划／实绩列表分别触发成功零行、短延迟、HTTP 读取失败与恢复。采集历史详情保留原等待及不可读／错误状态。能耗样本分别模拟无表计和有表计零样本，回归无表计时只查 options。 |
| 授权与拒绝 | 使用 admin、supervisor、operator 合成会话及 r3 已验证的 supervisor `plan.list`、`quality.list` 和 operator `plan.list` 授权集合。授权页、无权限页、admin 专属页、兼容重定向各有直达／重载验证，未知或未登录角色沿用原导航。 |
| 编辑、失败和竞态 | 代表普通表单、批量子表、接管父子窗、指标列设置、样本复核与明确危险确认。覆盖显式保存成功及重读、校验失败、服务 503 留稿后重试、按键或点击重复提交、待决请求后取消重开、旧响应及关闭回调、清空字段和确认取消的零意外写入。状态以合成会话隔离，重开新会话可重复执行。 |

模块内 Mock 返回仍按 facade 解包后的 `data` 形态，HTTP 补位保留原 status、响应 envelope、分页和错误。合成场景使用可识别数据。保持现有 API 的 method、path、query、body、必填／空值／日期及原权限判断，复用原 module 和 request 分层。逐目标请求适配，未匹配请求作为可观察失败。Vite 的 `VITE_API_BASE_URL`、`VITE_PROXY_TARGET` 与监听地址以进程级公开测试值显式指向独立回环，浏览器网络核对 UI 候选只使用本机合成资源。在同一 dev 候选对照源码并使用浏览器拦截或同源夹具逐笔核对请求合同。既有 `pnpm build --manifest` 编译检查使用同一产品源码，显式设 `VITE_FRONTEND_MOCK_ENABLED=false` 和 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。核对原请求路径、快捷填充守卫和场景数据剔除，产物仅供编译检查。

## 4. 已批准的准写路径

本节为 r4 已批准的产品增量准写路径。产品路径默认相对 `platform-world/frontend-javascript/`。以现行冻结指纹表的 96 路径为可逆累计迁移基线。表内每次改动须能对应 R14–R18，准写表外的产品、配置或文档变化交 PM 核定，实质变化另取精确批准。

| 用途 | 产品增量允许路径和限制 |
| --- | --- |
| 共用样式和外壳 | `src/styles/theme.css` 限同行清空、表工具条、Modal 和现有主题样式。`src/components/common/pwFeedback.js` 限共用确认呈现和取消焦点接线，保留 QA5 Tooltip 与 Escape 栈行为。`src/layouts/MainLayout.vue` 限固定侧栏 Logo 区视觉。复用现有 `ActionButton`、`BaseCard`、`PwListCard`、`PwPagination` 和列宽 API。 |
| 计划、实绩、质量与维保 | `src/app/plan/components/TaskPage.vue`、`src/app/plan/components/TaskFieldEditor.vue`、`src/app/plan/views/shared-fields/index.vue`、`src/app/quality/views/results/QualityList.vue`、`src/app/maintenance/views/RecordsPage.vue`。限 R14 与 R16 对应动作、外观、局部宿主和交互适配。 |
| 采集、班次与观测 | `src/app/acquisition-data/views/history/HistoryDetailDialog.vue`、`src/app/acquisition-data/views/sources/index.vue`、`src/app/auxiliary/views/shift/index.vue`、`src/app/equipment/components/observations/RecordList.vue`、`src/app/equipment/views/observations/admin.vue`、`src/app/monitor/views/observations/admin.vue`。限 R14、R16 对应工具条、确认、参数复制位置、短窗和配置组。 |
| 能耗 | `src/app/energy/components/EnergyAdmin.vue`、`src/app/energy/components/EnergyCurveGroups.vue`、`src/app/energy/components/EnergyWriteSources.vue`、`src/app/energy/components/EnergyPriceItems.vue`、`src/app/energy/views/price.vue`。限 R16 的样本详情工具条、曲线组、两种确认、单价窗及历史表工具条。 |
| 双语界面文案 | `src/locales/zh-CN/common.json`、`src/locales/en-US/common.json`。以下模块的 `locales/zh-CN.json`、`locales/en-US.json` 两个精确文件按模块限定为 `src/app/plan`、`src/app/quality`、`src/app/maintenance`、`src/app/acquisition-data`、`src/app/auxiliary`、`src/app/equipment`、`src/app/monitor`、`src/app/energy`。只处理本轮标题、动作、列宽提示与字段可访问名称，优先使用现有键。 |
| 文档与现有测试 | `DESIGN.md`、`DESIGN.zh-CN.md`、仓库根 `AGENTS.md` 的 R17 各节。需适配模板或补已复现回归时，限 `tests/module-registry/` 下的 `generic-task.test.mjs`、`quality-results.test.mjs`、`acquisition-data.test.mjs`、`shift-rule-empty-state.test.mjs`、`equipment-observation-columns.test.mjs`、`energy-curve-groups.test.mjs`、`energy-write-sources.test.mjs`、`price-page.test.mjs`。保持既有业务断言强度。 |

- 候选实施、Mock 覆写、编译检查、测试脚本、严格补丁往返和独立复验共用 `.local/ARCH-FE-012/rev4/`。用任务目录隔离一套 dev 候选，沿用现有仓库、Git 分支和工作树。合入范围以产品补丁为准。角色交接记录经过批准的源码、编译检查和场景数据的对应关系。
- 最终验收精确候选后，现有 PW JavaScript 主开发目录只接收通过 Verification 的累计补丁。r3 指纹表内的累计变动包含原包清单、锁文件、已有测试和根 `CODE_INDEX.md` 的已验证迁移差异。r4 产品增量沿用冻结版本的依赖、Vite 入口、页面注册、真实 API 与权限。
- 本文件记录 r4 精确规格和范围批准，第 9 节保存可按 SHA-256 核验的 r3 原文。Development 和 fresh Verification 各自在其阶段追加 `tasks.md`、`checklist.md`，完整保留既有记录。依据角色事实由协调者机械同步 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 中该任务的索引行。

## 5. 既有合同及独立事项

- 路由保持 r3 的 10 个启用模块、34 个登记路由和 10 个导航组，菜单权限、默认入口、旧质量重定向及端点合同继续按原规则。保留 r1／r2 的 AC01–AC12 和 r3 的 AC13–AC20。任务提交锁、规则计算、请求与写入参数、已授予范围、上海时区、现有本机列宽键及历史数据语义沿用冻结产品。
- 能耗管理、辅助管理、维保管理各自的业务开发归其任务，r4 仅采用现有页面和交互。`/quality/spc` 仅做既有路由和共同外壳的兼容冒烟，业务功能由原业务范围继续。停用模块、无活动弹窗及旧 Popconfirm 继续作负例。
- 共享 `frontend-ui` 双语 DESIGN、FRAMEWORK、SKILL 和工业 Ant Design JS／TS 模板推广归独立 FUI 任务。已核对[中文计划](../../../../AI/AIIS/skills/frontend-ui/PLAN.zh-CN.md)、[英文计划](../../../../AI/AIIS/skills/frontend-ui/PLAN.md)、[中文任务目录](../../../../AI/AIIS/skills/frontend-ui/plans/README.zh-CN.md)、[英文任务目录](../../../../AI/AIIS/skills/frontend-ui/plans/README.md)及实际目录，正式编号到 FUI-008。`FUI-009` 是下一个待立项的候选号，届时再核对。FUI-007 已验收模板为当前共享参考。
- 现有开发服务 `5190`、`8000`、`3307` 及原构建、私有配置和数据继续由现有环境管理。旧预览和资料继续供对照。后端、数据库、Docker、AW／AIW、PW TypeScript、真实账号和设备、生产发布部署、Git refs 和外部发送都各归独立授权。

## 6. Dev 候选验收

Development 在同一套 dev 候选完成 R14–R16 的样式收口及 R17 的文档同步。fresh Verification 独立检查交接的同一源码版本和预览，实做浏览器验收。全面入口矩阵在 1440 × 900 中文浅色和 1024 × 768 英文深色分别运行，桌面和横屏平板的尺寸单位为 CSS px。R14–R16 的全部直接改动入口、局部 Ant 宿主与共享浮层代表项，在两个尺寸分别覆盖明／暗和中／英。对继承的 AC01–AC20，仅在同一触达入口、源码和相关依赖与触发条件可证明相符时沿用原证据。受改动影响的项目以 r4 实测。

| 验收项 | 可复验通过条件 |
| --- | --- |
| AC21 · 身份与范围 | 校验冻结 96 个前后文件身份、95 个构建资产和正式改前状态，核对 55407 九路径差异在 r4 的采用关系。以源码和 diff 比对 r4 增量准写表。`check:modules` 和浏览器记录 10 模块／34 路由／10 导航组、原顺序、授权出入口、旧质量重定向和 SPC 冒烟。 |
| AC22 · 四种弹窗与全量开关 | 按 r3 §4 实走每个可达模式和 11 个非开窗入口，两组完整矩阵基准 234 条。逐项记录触发、角色、标题、页脚、关闭和请求结果。R14–R16 涉及的普通／只读／带表／紧凑确认以操作和几何说明外壳只一层、标题正文页脚对齐、长正文独立滚动、长标题和按钮可完整阅读，页脚始终可达。计划／实绩详情、维保字段、四个批量子表和系统用户删除分别作为范式示例。 |
| AC23 · 子表及历史表 | 操作 6 个改动子表、4 个批量对照和单价历史表。表级工具紧邻表头，说明在左、24 CSS px 重置在右，横拉时工具不动。实测拖拽、切换／重开与重载恢复、只重置本表、横滚及列宽保持，校验分页／固定操作列／筛选仍可用。设置窗查询重置与列宽重置独立，批量草稿、选择、指标配置及现价区在相应动作后保持原语义。 |
| AC24 · 关闭和危险动作 | 逐个核对 `021/026/068–072/102/103/105` 的实际标题栏与页脚。R16 的危险确认逐项试取消和明确动作，检查风险文本、默认取消焦点、页脚 36 CSS px、明确操作一次且取消零写。复验既有紧凑确认。空闲时实测遮罩／Escape／取消，子浮层先退出、接管子层取消保留父层草稿和滚动锁，最后一层恢复焦点并释放锁。按 r3 QA5 覆盖悬停且输入持焦、提示持焦、Escape 时指针进入收起中的提示、真实移出重进、日期及 Select、局部浮层前缀及原触发项移除后的回焦。 |
| AC25 · 清空、紧凑窗与现有页面 | 9 个同行清空模式及质量新增／编辑实测尾端小号动作、字段名、键盘清空、必填／可编辑条件和原校验位置，覆盖已有字段键取 `null`、`false`、`0` 时的原行为。班组／排班短窗、规则两组时间、参数复制及剪贴板拒绝回退、三组重复配置、Logo 底部与菜单滚动逐项有浏览器证据。图表与指标卡按 R16 示例检查明暗主题、完整数值和单位、折行、长文本、键盘图例或提示及缺测／零值。辅助排班校验日历、日期选择和原行为。 |
| AC26 · Mock 状态和隔离 | 单一 dev 候选 URL 及合成角色／状态操作能到达 R18 列出的正常、空、错误、加载、授权差异、草稿与合成保存。浏览器记录状态与 URL，核对原接口形状、标记、角色和会话隔离，复验无表计只查 options、拒绝路径无业务写。网络记录及监听登记证明 UI 流量来自任务回环地址。 |
| AC27 · 请求、数据和竞态回归 | 对本轮受影响的可写表单、确认和样本复核逐模式记录原 method/path/query/body、请求数、目标及结果，沿用 r3 的只读、取消零业务写、校验零请求、503 留草稿和重试、连续保存一次、迟到响应隔离、时间口径及成功后回焦。维保字段和任务质量的前缀、权限、分页档位及嵌套层回归。复核同批改动引入的共享消费者，QA5 原写入 95 模式与 40 项竞态矩阵作为回归依据，触达分支以当前候选实测。 |
| AC28 · 编译及文档 | 沿用已锁定的 Vue 3、Ant Design Vue 4.2.6、JavaScript、Vite，使用 QA5 同版本 Node 22.19.0 与 pnpm 11.11.0 按锁文件冻结安装。运行 `pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm test:modules`、`pnpm build --manifest`、任务范围 `git diff --check` 与本轮文档链接检查。134 个模块测试为基准，记录实际数量和差异。编译检查用与 dev 预览相同的产品源码，显式关闭两个调试开关，原地或在同一任务目录输出。复核产品源码和编译 manifest、资产指纹、Mock 覆写记录、关闭开关的构建默认值及预填守卫、旧组件库和夹具片段、双语对称和 AGENTS 链接。记录原有体积分块提示与任何新问题。 |
| AC29 · 补丁和交接 | 保持 r2、r3、55407 各自身份。用任务目录内的临时校验副本严格检查补丁和正反向应用。r4 增量能逐路径回到冻结 r3，累计能还原主开发目录改前字节及原先缺失路径。交接含精确规格、dev 候选源码、增量／累计补丁、编译检查、夹具与验证证据指纹。Owner 收到同一套通过独立验证的 r4 dev 预览和场景操作。 |

## 7. 范围批准、验收后一次合入及收尾

1. **范围已批准。** Human Owner 于 2026-12-08 批准当前精确 r4 审阅稿。批准原文和身份见第 8 节，Development 按本规格执行。
2. **完成同一 dev 候选并验收。** 复用现有 Git 分支和工作树，在 `.local/ARCH-FE-012/rev4/` 内实施，只为 r4 使用一个空闲回环展示端口，登记进程、端口和实际启动配置。Development 出具 `developer_handoff`，以源码及场景指纹锁定交接对象。命名 Verification 在 `fork_turns="none"` 的独立上下文核验该交接版本和预览。独立 `qa_passed` 后，将同一套预览、合成账号和可重复场景交 Human Owner 一次最终验收。
3. **一次合入主开发目录。** Human Owner 明确验收精确 dev 候选后，核对补丁指纹、改前字节、并行改动及 Git 暂存状态。一次将通过核验的累计差异应用到现有 `platform-world/frontend-javascript/` 开发源码及准写范围内的项目规范。复验该目录的正常 `pnpm dev` 入口，使用任务回环端口和公开合成配置做代表页冒烟。按锁文件核查依赖及既有模块、权限、测试和编译检查，按需在同一任务目录输出检查产物。沿用现有私有配置、服务和数据。路径或依赖冲突导致结果无法证明一致时保留候选和可逆补丁，暂停受影响的合入。若需实际恢复，依据适用授权仅逆转本任务差异。
4. **保存证据并收尾。** 现有开发服务 `5190`、`8000`、`3307` 继续保留。55405 冻结预览和 55407 审阅预览当前保留作对照。待 r4 最终验收、一次合入及 dev 入口复验完成且关键证据已归档，再按归属和授权收尾 r4 专属资源，并停用届时已无依赖的旧预览。现有资源见[盘点](../../../.local/ARCH-FE-012/ui-preview-runtime.csv)，批准的审阅稿和 r3 原文按第 8、9 节保存，以供追溯。

## 8. 范围批准与修订记录

| 版本 | 状态与依据 |
| --- | --- |
| r1／r2 | 原批准、范围和证据入口包含在第 9 节的 r3 原文。 |
| r3 | 保留原 `owner_approved` 规格和 QA5 `qa_passed` 记录。冻结的 55405 候选继续作对照。 |
| r4 | 2026-12-08（Asia/Shanghai），Human Owner 在本聊天批准[精确审阅稿](../../../.local/ARCH-FE-012/rev4/spec.md)，SHA-256 为 `01ba3fdb0f3f6498c6103d22cc8bcb58276bb4af2eb73a7a8f638cfeac68da0e`。本[正式规格](spec.md)据此记录 `owner_approved`。 |

Human Owner 原文

> 批准

批准对象为该精确审阅稿的 R14–R18、准写路径、AC21–AC29 和一套 dev 候选经独立 Verification、Human Owner 最终验收后再一次合入现有 JS dev 的顺序。

## 9. 冻结的 r3 规格原文

本节存档现行 r3 被 r4 接续前的完整 UTF-8 原文件，包含其保留的 r2／r1 历史。SHA-256 为 `b6d6ef3ef8577a1d90e54a119aaff49aa43c6896461f6fd01e1288ca0b2d3a9a`。取下方围栏的正文原始字节，保留正文末尾换行，可恢复该文件。

<details>
<summary>ARCH-FE-012 r3 · 完整原文</summary>

<!-- BEGIN ARCH-FE-012 r3 exact UTF-8 -->
``````text
Task ID: ARCH-FE-012
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r3 精确范围及 AC13–AC20。交 Development 实施隔离候选，经独立 Verification 后先交完整预览供 Human Owner 最终验收。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW JavaScript 全量 Ant Design Vue 迁移候选的列表主卡、业务弹窗和调试修正收口
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 5 至 7 节
Depends On: ARCH-FE-009 r1, ARCH-FE-010 r1, ARCH-FE-011 r2
Related Task: AIIS::FUI-007, AIIS::FUI-008, aiis::AIIS-SKILL-009
Created: 2026-12-07 Asia/Shanghai
Updated: 2026-12-08 Asia/Shanghai

# PW 列表主卡与弹窗收口 · ARCH-FE-012 r3 规格

归属 [PW PLAN](../../PLAN.zh-CN.md)及 [PW 任务目录](../README.zh-CN.md)。

## 1. 目标与冻结依据

将两栏／三栏列表主卡、已审阅调试修正和全量弹窗走查放入同一套 PW JavaScript 验收候选。以计划列表的紧凑布局对齐用户管理，保留维保字段管理的独立工作区与已验收交互。以系统用户编辑窗为首验，随后逐个打开第 4 节登记的可达模式。r3 继承 r1／r2 的迁移合同和 AC01–AC12，受本次改动影响的条目在最终 r3 产物复验。r2 的 `qa_passed` 对应历史冻结产物，正式整合仍在候选最终验收之后。 [r2 交接](tasks.md#2026-12-08--arch-fe-012-r2-development-交接) · [r2 独立验证](checklist.md#arch-fe-012-r2-独立-verification--2026-12-08)

本轮 PM 授权范围为只读盘点与本规格。2026-12-08 在正式根只读核对，原 HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`。按冻结指纹确认正式目录 93 个产品路径匹配 before，隔离 worktree 93 个产品路径匹配 after，冻结应用副本内 91 个相关应用路径及 92 个构建文件匹配 r2。改前正式基线包含已经验收但未提交的源码。隔离 worktree 为 `/Users/jason/.codex/worktrees/arch-fe-012-r1/aiis-ics-arch`，对应的应用副本为 `.local/ARCH-FE-012/rev2/frozen/`。55364 为 r2 建置及合成数据对照，55368／55369 为 `.local/ARCH-FE-012/rev2/quick-fill-dev/app/` 的调试参考。PM 对现象的源码判断仅作复现线索。

| r2 对象 | 位置或 SHA-256 |
| --- | --- |
| 获批规格原文 | 第 8 节，`8b19deba4f53b03a216380c76541f9f922f087fa767d0f93ea4efbbad14fa3f8` |
| 累计补丁 | `rev2/candidate-cumulative.patch`，`7590e343e29e662981a1e830bfe90c2c3215f0ad1832d837670bec6be35428a8` |
| 候选逐文件指纹及资产 | `rev2/candidate-fingerprints.json`，`da0bed0546fa2f9c72e36fddec9ee2832f0cc99b414cd102c750121df9c4b222` |
| 55364 对应冻结 manifest | `rev2/candidate-dist/.vite/manifest.json`，`448a2cc3856670c15fe4e762f182f370e2f7468eabaff2a845a5ae23d98e0d98` |
| 原始及合成全样本夹具 | `rev2/fixture-r2.mjs`，`b214753844ae6c1227b8b1f3c9985853b02dbebf9e96017aaa9722df6f3270ca`。活跃回环全样本为 `rev2/review-data/fixture-full.mjs`，`edd7f6cb9cca3ad90396a6f421e463987a989d70ad9544009a6ba631e8da110a`，及 `rev2/review-data/full-data.mjs`，`432abb0e3c70ff76c156e81d8daaa1394e06426a45d8d9bc4e0186d3740f1978` |

表中 `rev2/` 以正式仓库的 `.local/ARCH-FE-012/` 为根。原始夹具、全样本、快捷登录和 Mock 空表的历史证据各按其交接范围引用。 [r2 全样本与快捷填充复核](checklist.md#2026-12-08--r2-合成审阅夹具补充-verification)

## 2. r3 需求与实施顺序

### R10 · 共用列表主卡

- 在 PW JS 增加一个基于现有 `BaseCard` 的列表卡片骨架。两栏为卡头与结果区。三栏在两者之间加入独立筛选区。筛选插槽缺省时按两栏呈现。卡头继续提供标题、帮助、状态和动作，筛选插槽由页面提供表单、查询和重置，结果区提供表级工具条、表体及页脚插槽。保留 Ant Table、页级弹窗和 `PwPagination` 或各参考页已验收的分页。卡片只组织视觉和插槽，自定义字段、校验、请求、选中、分页状态和空失败判断由原页面持有。
- 计划列表作为紧凑基准。筛选区域桌面上下各 16 CSS px，主区横向 24 CSS px，各段左右边界对齐。独立分隔线到工具条起始留约 12 CSS px，工具条最小高度 36 CSS px，工具条和表头间距 8 CSS px，段间只有一道分隔线。页脚紧接表体，维持既有上／下圆角和实底。窄屏按可用空间收窄横向边距与有序换行。结合既有计划页的 600 px 下 16 CSS px 横向留白复测。工具条和分页处于唯一表体横滚之外。窄屏、无行或长字段时，表头、工具条和页脚保留可用空间，分页的视觉、DOM 和 Tab 顺序沿用 AC09。
- B1 首批把 `TaskPage` 和系统用户管理接入三栏，维保字段管理接入两栏作为参照。同一 `TaskPage` 的实绩页必须回归。维保三种字段工作区保持已验收的上卡、表宽、前缀、浮层宿主、分页和字段操作。其余列表按第 4 节走查关联交互或样式，以精确文件表所列为实施边界。图表、多区班次、SPC、采集历史和能耗统计继续使用各自已有工作区结构。

### R11 · 纳入经审阅的调试修正

PM 逐字节对照两份应用树，共 20 个路径不同，过滤依赖、缓存、产物和环境文件。下表给出每类差异的采用边界，Development 按需求选择可追溯的代码差异。16 个产品或既有测试参考路径和 4 个调试设施路径均有明确归属。

| 项目 | 冻结与调试差异 | 采用口径 |
| --- | --- | --- |
| 编辑描边 | 调试 `src/styles/theme.css`、维保 `FieldsPage.vue`、质量 `QualityList.vue` 给编辑加青蓝边线 | 普通行、选中行及两处局部 Ant 前缀内保留浅青底和约 1 px 青蓝边线，按钮轮廓清楚。详情沿用中性描边，删除沿用危险色，焦点态独立可辨。以计划／实绩字段、质量和维保实际启用按钮验收。 |
| 列宽与按钮 | 调试版新增 `useFittedTableColumns.js`，设备配置、能耗六个工作区和用户列表接入；表头及按钮组改为实际定宽。 | 固定操作列按当前页表头与最宽可见动作组加两侧内边距定宽，单按钮两侧约 16 CSS px。在调试合成样本中 48 CSS px 可见按钮对应 80 CSS px 列宽，英文或长文案按实测增长。多按钮组靠右；剩余宽度给显式可伸缩的数据列。保留动态回缩、表内横滚、本机稳定列键、既有列宽偏好及无操作列的表。相关脚本测试替身与断言随真实消费点接线。 |
| 设备与能耗上卡 | 调试版设备配置和能耗配置的 `admin.vue` 与独立单选样式调整。 | 上卡继续放在主卡外，同宽左对齐，验证设备五个和能耗六个工作区的原顺序、默认项、切换、查询及权限。默认独立按钮靠左，选中状态、方向键、焦点及窄屏依次换行可用。 |
| 用户表格与空态 | 调试的系统用户页新增行键、列宽拖拽／恢复、紧凑空状态及通用中英文重置提示。 | 保留 ID 行键和每页数据来源。重置位于表头上方右端，提示「恢复默认列宽」，拖拽、刷新记忆、重置只作用本表。成功零行使用 Ant Empty 的简图和可读短文案。以调试副本的 32 CSS px 图高、6 CSS px 图文间距和上下各 14 CSS px 的内部留白为紧凑基线，保持表头／工具条／页脚及 0 条。加载、无权限、失败使用本来状态，失败反馈与原有重试语义沿用。能耗两种业务空结果的专用文案及 AC11 请求短路仍生效。 |
| 调试设施 | `empty-table.vite.config.js`、`vite.config.js`、`src/pages/login/index.vue`、`src/app/system/api/mock/user.js` 为本机空表、代理配置和样例快捷预填的改动。 | 四路径的调试字节留在任务副本，生产候选取冻结产品版本。纯视觉使用现有 facade 级 Mock 及 `VITE_FRONTEND_MOCK_ENABLED=true`，用户空表示例开关 `VITE_REVIEW_EMPTY_USERS` 只在任务副本。真实请求形态、权限、失败及取消判定以关闭 Mock 的回环 HTTP 夹具取证。仅 dev `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=true` 提供快捷预填，点击卡片零请求，显式提交才进入现有登录。交付构建显式 `VITE_FRONTEND_MOCK_ENABLED=false`、演示开关关闭，另以演示开关 true 构建证明 dev-only 入口及预填数据按原守卫剔除。任务场景开关、夹具预填内容和回环代理覆盖不进入产品补丁、正式 env 或交付 dist。 |

正式文案补充限 `i18n-workflow` 对应中英文键。共用列宽代码保留既有偏好、宽度最小值及稳定列标识，操作列标题居中。调试副本的浏览器与模块记录用于选择候选方案，r3 实际产物按新验收项独立验证。

### R12 · 弹窗逐入口复核与有界整改

- 先复现截图中的系统用户编辑。对照同一启用角色、记录及 1317 × 960，缩小到横屏平板并打开可见页脚。源码表明外层 `.standard-form-dialog.ant-modal` 有背景、边框和阴影，Ant 的 `.ant-modal-content` 也承担外观。旧关闭控件选择器 `.ant-dialog-headerbtn` 与实际 Ant Modal DOM 需核对。以运行时 computed style、尺寸及截图确认双层边缘、内外缩进、标题层级及长正文表现，再修正消除重复层。把外壳调整收敛到现有主题和 Ant 原语，专用前缀和宿主继续留在维保字段和质量的在用组件。
- 普通弹窗采用标题、正文、页脚三段。已有独立工具区或复杂表格的弹窗采用四段或保留当前有效结构，保持标题靠左、标题／正文／页脚横向边距同轴。标题参照 PW 主卡的 16 px、字重约 590、行高 1.35。每个弹窗一层可见外壳、边线及阴影，窄屏可见，长正文在正文区滚动，标题及页脚不随之消失。只读页脚保留「关闭」，编辑页脚保留原有「取消」与「保存／确认」语义。删除、停用、接管等确认保留目标和影响范围，主危险动作清楚可辨。右上 X 如保留，与相应关闭行为一致，并有可访问名称和清晰位置。
- 空闲可关闭态下，实际遮罩、Escape、页脚取消和已有关闭按钮等效且无写入。关闭后焦点回触发项，触发项不可用时回到同区域列表或上层菜单按钮。覆盖表单校验失败和服务失败，编辑窗保持草稿、反馈及可重试性，显式确认或提交才执行现有业务动作。提交期间沿用已有业务守卫，必要的局部 UI 防重入及关闭保护仅用于保持当前提交时序和状态隔离。对于基线允许提交期间取消的并发模式，旧响应不得误关或清空新窗。简单确认没有草稿时保持已有失败反馈与可重新操作条件。重置密码和改密的报表、日志只记字段存在性和请求数。
- 对父窗和确认重叠的采集来源接管，分别验证取消子层保留父窗和草稿、取消父窗无写、明确确认按原接管合同只发一次。对需要触屏／键盘的下拉、日期、Tooltip、Popover 等子浮层，验证最上层优先响应 Escape、焦点顺序和宿主，内容随正文滚动无裁切，离开清理 Portal 与滚动锁。批量字段编辑子表留在父窗，同样检查其筛选、列宽、选择和关闭。当前无活动入口的行内确认按第 4 节单列负向验证，无需为测试开放旧路径。

B1 先验证 R10 三张参考页、R11 调试差异和系统用户编辑的首验样式。B2 补齐系统用户其它弹窗、采集历史只读详情、系统危险确认及采集接管／批量字段两个复杂对照。B3 按第 4 节走查其余入口，只在第 3 节允许的路径内修复实际问题。每批记录实际复现、必要改动、影响场景及自检，B3 结束交一套完整候选。

### R13 · 项目规则与候选交付

同步 PW 双语 DESIGN 的两栏／三栏用法、共享列表组件、紧凑留白、空结果、操作列、常规／复杂 Modal 结构和关闭行为，保留已验收变体的设计入口。根 AGENTS 相应长期条款及源码索引只更新当前应用组件与规则。可推广的共享 frontend-ui 模板与文档待 PW 验证后另立范围。

沿用 Ant Design Vue 4.2.6、Vue 3、JavaScript、Vite、Node 22 和 pnpm 11.11.0 的锁定项目。候选从冻结 r2 重建，使用同一项目的真实 Vite 入口和锁定配置编译并提供可打开的回环预览。第 5 节要求独立验证与第 6 节才允许正式工作树整合。保留页面、权限、API 和时间合同，所有写测试限制在可重置的单任务合成夹具。 [前端标准](../../../.codex/skills/frontend-ui/FRAMEWORK.md#15-中后台列表管理页标准模板) · [共享设计](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md)

## 3. 获批后精确文件及排除项

以下白名单是相对 r2 冻结产品的增量，路径均相对 `platform-world/frontend-javascript/`，两份仓库根文档另标。列出的是可实施上限，逐路径提交实际差异与理由。未列路径的产品、测试或配置有需要时回 PM，实质范围变化重新取得批准。前序 r2 累计差异作为该候选的已核验基线和最终累计补丁组成部分，历史范围按第 8 节固定。

| 批次和限制 | 精确路径 |
| --- | --- |
| B1 · 主卡布局新增一处，沿用既有组件 | **新增** `src/components/common/PwListCard.vue`。头部、条件筛选、结果和工具栏／分页插槽。 |
| B1 · 主卡接入、紧凑空态和本机列宽，B2／B3 允许所属窗视觉与行为修复 | `src/app/plan/components/TaskPage.vue`、`src/app/system/views/user/index.vue`、`src/app/maintenance/views/FieldsPage.vue`。维保字段仅调整主卡组合、编辑描边及必要原宿主弹窗布局，不改业务。 |
| B1 · 共用几何与样式 | **新增** `src/utils/useFittedTableColumns.js`，以及 `src/components/common/useTableActionColumn.js`、`src/styles/theme.css`。只改弹性余宽、动作测量、紧凑列表、已确认的独立上卡、按钮描边及 Ant 弹窗相关 token 或选择器。既有分页、BaseCard 与列宽存取模块作为复用依赖。 |
| B1 · 设备、能耗上卡／列宽及质量编辑描边，B3 允许各自已登记窗调整 | `src/app/equipment/views/observations/admin.vue`、`src/app/energy/views/admin.vue`、`src/app/energy/components/EnergySamplingGroups.vue`、`src/app/energy/components/EnergyMeters.vue`、`src/app/energy/components/EnergyAdmin.vue`、`src/app/energy/components/EnergyCurveGroups.vue`、`src/app/energy/components/EnergyWriteSources.vue`、`src/app/energy/components/EnergyPriceItems.vue`、`src/app/quality/views/results/QualityList.vue`。能耗 `EnergyAdmin` 保留样本 AC11，独立上卡不增加分组或路由。 |
| B2 · 共享确认与采集代表路径 | `src/components/common/pwFeedback.js`、`src/app/acquisition-data/views/history/HistoryDetailDialog.vue`、`src/app/acquisition-data/views/history/index.vue`、`src/app/acquisition-data/views/sources/index.vue`。确认的可访问性、危险视觉、栈与取消，历史父页仅限触发和焦点接线。角色和源写入参数沿用。 |
| B2／B3 · 按第 4 节修复已登记的其它弹窗 | `src/layouts/MainLayout.vue`、`src/app/plan/views/shared-fields/index.vue`、`src/app/quality/views/local-fields/index.vue`、`src/app/maintenance/views/RecordsPage.vue`、`src/app/auxiliary/views/shift/index.vue`、`src/app/equipment/components/observations/RecordList.vue`、`src/app/monitor/views/observations/admin.vue`、`src/app/energy/views/price.vue`。主壳仅访问资料、改密、退出确认相关接线，包含对应触发和焦点。保留批量表单、表格设置、复核、接管和台账条件。 |
| 通用双语提示和项目文档 | `src/locales/zh-CN/common.json`、`src/locales/en-US/common.json` 限重置、空态及必要的共用可访问提示，优先用原键。`DESIGN.md`、`DESIGN.zh-CN.md`，以及仓库根 `AGENTS.md` 的 §8–§10、仓库根 `CODE_INDEX.md` 中新共用文件和变更职责。 |
| 必要的原测试接线与本轮回归断言 | `tests/module-registry/generic-task.test.mjs`、`tests/module-registry/quality-results.test.mjs`、`tests/module-registry/acquisition-data.test.mjs`、`tests/module-registry/shift-rule-empty-state.test.mjs`、`tests/module-registry/equipment-observation-columns.test.mjs`、`tests/module-registry/energy-sampling-groups.test.mjs`、`tests/module-registry/energy-curve-groups.test.mjs`、`tests/module-registry/energy-write-sources.test.mjs`、`tests/module-registry/price-page.test.mjs`。保留原业务执行与断言强度，更新直接受共享导入、模板、Ant 事件或既有 UI 守卫影响的接线。 |

调试复现和合成夹具在 `.local/ARCH-FE-012/rev3/` 任务目录中保存。可生成本轮独立应用及 QA 副本、测试脚本、样例、输出、截图、日志、两份补丁和指纹，任务产物不属于产品路径表。复用既有夹具时复制必要内容并记录原哈希，历史 r2 工作树基线、构建产物、夹具、日志和当前服务身份作为对照保全。

依赖清单／锁、Vite 产品配置、产品登录和产品 Mock 文件、各 manifest、路由、页面权限、API facade 与业务合同按 r2。已停用路由、历史弹窗、旧 inline 确认、从未接入的设备或业务功能按第 4 节负向核对。范围限 PW JS 和对应消费项目设计规则。后端、真实账号与业务数据、共享模板／skill、AW／AIW、PW TypeScript、Docker、外部发送、Git 提交与远端、现场和发布部署各自另走授权。获批后由 Development、Verification 分别在本任务的 `tasks.md`、`checklist.md` 追加角色事实，保留 r1／r2。后续有权威状态后，由协调者仅同步 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md` 和 `platform-world/plans/README.zh-CN.md` 的本任务索引行。当前 draft 仅交 `spec.md`。

## 4. 弹窗清单与逐入口执行矩阵

清单来自冻结 r2 的 Ant Modal／确认源码、活动 manifest 和导入闭包，非运行结果。总源码 35 处模板 Modal、7 处 `confirmAction` 调用、1 处内联 Popconfirm。30 处活动 Modal 模板和 6 处活动共享确认调用由 23 条有独立弹窗的业务路由及认证壳的全局用户菜单加载。一个模板可能有多种模式，且在多个路由装配。逐行按下面列出的每个路由、工作区和模式展开，不能用打开同一个共享组件替代它的其它入口。触发标签按现有中英文文案，本表同时给出源码操作以便区分模式。

每条可达模式使用授权角色、真实路由和有效合成状态实际触发，报告入口、模式、加载及打开观察、当前问题或符合项、修正路径、验收截图或 DOM 和关闭／请求记录。表中「现象／拟修」是源码与截图所支持的检查重点，实际未复现时记录依据。AC15 为逐入口共同最低检查，AC16、AC17 按只读、写、确认及嵌套类型执行对应操作。

### 4.1 卡片代表页、账号和用户菜单

| ID | 路由／工作区与触发 | 模式及现象／拟修 | 验收 |
| --- | --- | --- | --- |
| D01 | `/system/user` 用户卡头新增、可管理行编辑，`user/index.vue` | 账号新增和编辑分别打开。截图编辑窗留白及下边缘疑似外内两层，量测同一外壳、标题、基本信息、表单及页脚。编辑时用户名锁定，管理员与获准主管按原权限和角色字段显示。 | AC13、AC15、AC16 |
| D02 | `/system/user` 可管理行重置密码 | 独立表单。核对确认密码和目标账号、重新打开清理及失败保留。套紧凑外壳和原有提交守卫。 | AC15、AC16 |
| D03 | `/system/user` 行启用、停用、删除 | 三个共享确认变体。准备启用与停用目标，不触碰本人或禁止管理的行。检查危险语义与目标上下文、取消和明确确认的原有请求。 | AC15、AC17 |
| D04 | 各认证页公用用户菜单「个人资料」 | `MainLayout.vue` 的资料表单。检查每次打开重读、失败反馈、重新打开的字段及菜单折叠后的焦点返回。 | AC15、AC16 |
| D05 | 各认证页公用用户菜单「修改密码」 | 同壳独立改密。重开清空，失败保留、旧提交迟到、成功后现有重新登录，复验 QA8／QA9 的关闭回归。 | AC15、AC16 |
| D06 | 各认证页公用用户菜单「退出登录」 | 共享确认。取消保留会话、焦点回菜单触发按钮。明确确认才执行既有退出并回登录。 | AC15、AC17 |

### 4.2 计划、实绩、质量和维保

| ID | 路由／工作区与触发 | 模式及现象／拟修 | 验收 |
| --- | --- | --- | --- |
| T01 | `/plan/list`，卡头新建，行详情和编辑 | `TaskPage` 新建、只读、编辑分别打开。有长动态字段、精度提示、保存错误时核对正文滚动、焦点和工具。 | AC13、AC15、AC16 |
| T02 | `/performance/list`，行详情、可写行编辑、无同号计划的详情内补计划 | 同组件的只读、编辑、补建。已关联与未关联计划两类详情均可覆盖。补建是同窗模式切换，校验补建按钮权限、取消回原详情、现有回填选择及输入精度。 | AC13、AC15、AC16、AC17 |
| T03 | `/plan/shared-fields`，共享字段卡头新增、行编辑、已选批量编辑、行删除、批量删除 | 五模式。宽窗 `TaskFieldEditor` 子表、窄窗确认、跨页选择、受引用或版本冲突提示，保留作用范围。 | AC15、AC16、AC17 |
| T04 | `/performance/shared-fields`，共享字段同五个触发入口 | 从实绩侧入口分别打开，核对标题、本地化、同一共享配置与批量上下文。 | AC15、AC16、AC17 |
| T05 | `/plan/local-fields`，本地字段同五个触发入口 | 计划本地作用域，覆盖批量草稿及原有待核对、重读分支。取消不误提交，删除确认保留字段身份。 | AC15、AC16、AC17 |
| T06 | `/performance/local-fields`，本地字段同五个触发入口 | 实绩本地作用域，覆盖人工录入归属、跨页草稿和待核对分支，与计划／共享操作隔离。 | AC15、AC16、AC17 |
| Q01 | `/quality/list`，卡头新增、行详情、权限可编辑行 | 品质任务的三模式。保留已验收 Ant 前缀、浮层宿主、字段权限、URL、日期和 false／0 显示。 | AC15、AC16、AC18 |
| Q02 | `/quality/local-fields`，卡头新增、行查看、行编辑 | 质量字段三模式。保留 100 字段上限、冲突重读及原有只读或保存页脚。 | AC15、AC16 |
| W01 | `/auxiliary/stop`，卡头新增、行详情、编辑、删除 | `RecordsPage` 停机记录四模式。校核时间、字段动态分区、停机中状态和删除确认。 | AC15、AC16、AC17 |
| W02 | `/maintenance/faults`，卡头新增、行详情、编辑、删除 | 故障记录四模式。长字段、业务时间、失败回显和原危险提示。 | AC15、AC16、AC17 |
| W03 | `/maintenance/log`，卡头新增、行详情、编辑、完成、删除 | 保养五模式。完成操作维持原选择和加载条件，保留保养周期展示、已超期告警和业务日期。 | AC15、AC16、AC17 |
| W04 | `/maintenance/fields`，停机实绩／故障日志／保养日志，各点新增及行编辑 | 三工作区各两模式。维保前缀和宿主、布尔选项、保存完整字段集合、切组及长宽回归。 | AC13、AC15、AC16、AC18 |

### 4.3 采集和班次

| ID | 路由／工作区与触发 | 模式及现象／拟修 | 验收 |
| --- | --- | --- | --- |
| A01 | `/acquisition-data/history` 有数据的历史表，行详情 | 只读长表首验。标题及重置仍可达，页脚仅关闭。保留等待、已清理／不可读／错误、原重试与采样值。 | AC15、AC16 |
| A02 | `/acquisition-data/sources`，卡头新增，直接或紧凑菜单的编辑、接入参数、删除 | 分别触发新增、普通编辑、只读参数和共享删除确认。参数复制及拒绝剪贴板选中文本回退，删除影响提示、冲突回读和现有隔离列宽。 | AC15、AC16、AC17 |
| A03 | `/acquisition-data/sources`，编辑已有来源并按原校验改变 instanceId 或 sourceGeneration，点击保存 | 父编辑窗内打开接管共享确认。核对共有的两层挂载、遮罩、Escape、焦点、保留编辑、确认参数和仅一次写入。 | AC15、AC16、AC17 |
| S01 | `/auxiliary/shift` 班组区，新增班组、行编辑 | 两种班组模式。保持是否可管理、重开清理校验、延迟请求与多字段可见。 | AC15、AC16 |
| S02 | `/auxiliary/shift` 排班区，新增排班、行调整 | 两种日期／班组模式。核对月视图与下拉层级、原分页与提交参数、取消回落点。 | AC15、AC16 |
| S03 | `/auxiliary/shift` 规则区，已存在规则时点编辑 | 规则配置长窗。存在规则的条件、空规则没有编辑入口，保持实际日历及保存反馈。 | AC15、AC16 |

### 4.4 设备、过程和能耗

| ID | 路由／工作区与触发 | 模式及现象／拟修 | 验收 |
| --- | --- | --- | --- |
| E01 | `/equipment/observations/admin` 采样组，新增与行编辑 | 组表单两模式。上卡切换、紧凑单操作列、主次操作及关闭焦点。 | AC14、AC15、AC16 |
| E02 | 同路由指标设置，新增与行编辑 | 指标表单两模式，保留组依赖、数据类型和只读键。验证配置保存失败。 | AC14、AC15、AC16 |
| E03 | 同路由槽位设置，新增 | 单窗口绑定目标、采样组、指标。按键和双语名称检索、换组清空、直接启用开关保持现有行为。 | AC14、AC15、AC16、AC18 |
| E04 | 同路由卡片设置，新增与行编辑 | 卡片两模式。长子项可滚动，保留页面与指标关系、排序、状态及失败草稿。 | AC14、AC15、AC16 |
| E05 | 同路由写入登记，新增、行编辑、启用行停用确认、行删除确认 | 两表单和两共享确认模式。关闭不写，保留禁用与直接启用的分支、目标标识和确认后重新读取。 | AC14、AC15、AC16、AC17 |
| E06 | `/equipment/observations/data` 实时快照，卡头指标列设置、行详情 | 两模式。设置窗保留筛选／重置和固定页大小，详情保留指标表、来源展开及可写备注。复验成功和失败、两表列宽隔离。 | AC15、AC16、AC18 |
| P01 | `/monitor/observations/admin` 曲线配置，新增与行编辑 | 两模式。指标及系列长表单、配置保存后原曲线读取、开启与停用值。 | AC15、AC16 |
| P02 | `/monitor/observations/data` 过程历史，指标列设置、行详情 | 共用 `RecordList` 的历史两模式，另有复核标记。保持原快照／历史的不同请求、备注、列和关闭。 | AC15、AC16、AC18 |
| N01 | `/energy/observations/admin` 采样组配置，新增与编辑 | 两模式，紧凑表、原默认项、名称校验与保存后的分组。 | AC14、AC15、AC16 |
| N02 | 同路由表计管理，新增与编辑 | 两模式，角色有权范围、长双语选项及表计标识锁定。 | AC14、AC15、AC16 |
| N03 | 同路由表计指标配置，具备表计和启用组时新增、行编辑 | `EnergyAdmin` 的配置两模式。表计与指标条件及业务列保持。 | AC14、AC15、AC16 |
| N04 | 同路由曲线设置，新增与编辑 | 两模式，宽窗多系列，窄屏滚动、固定页脚、保留原限制与选择。 | AC14、AC15、AC16 |
| N05 | 同路由写入登记，新增、行编辑、启用行停用确认、行删除确认 | 两表单及模板确认的两个变体。保留原启用直接分支、禁用／删除审批和原写请求。 | AC14、AC15、AC16、AC17 |
| N06 | 同路由单价项目配置，新增与编辑 | 两模式，输出单位、状态和顺序，保留表格及保存变更语义。 | AC14、AC15、AC16 |
| N07 | `/energy/observations/data` 选可用表计和可读样本，行详情 | 含指标表的样本详情及复核保存。初次无表计、零样本、有效样本和读取失败按 r2 AC11，编辑失败保留草稿。 | AC15、AC16、AC18 |
| N08 | `/auxiliary/price` 能耗单价，卡头录价、日历史行详情 | 录价表单及只读详情，使用已启用价项和合成记录。验证明确的小时口径、只读关闭无写以及保存失败。 | AC15、AC16 |

### 4.5 无独立弹窗的活动页面与保留的旧代码

- 其余 11 个注册入口逐一核对，按现有工作区及可用浮层走查 `/acquisition-data/realtime`、`/equipment/production-parameters`、`/equipment/drive`、`/equipment/temperature`、`/equipment/cleaning`、`/monitor/temperature`、`/monitor/drive`、`/monitor/cleaning`、`/monitor/consumption`、`/quality/spc`、`/quality/control/:id`。质量兼容入口按原独立授权重定向，最终质量页弹窗按 Q01。图表交互、日期下拉、Tooltip、Popover、浏览器全屏等维持原入口，不用它们代替业务 Modal 的开闭证据。登录及认证壳另外按 AC18 核对。
- 历史五处模板为 `src/app/plan/components/PlanFormDialog.vue`、`src/app/plan/components/TaskConfigDialog.vue`、`src/app/performance/components/PerformancePlanLinkDialog.vue`、`src/app/performance/components/PrintPreviewDialog.vue`、`src/app/performance/components/SplitMergeActionDialog.vue`。冻结 r2 的活动 manifest 未接入这些组件，最后一处的草稿丢失确认属于旧拆分工作台。检查退役来源和未装配路径、保持不可达，不认作已实际开窗。
- `TaskFieldEditor.vue` 的行内 Popconfirm 只在 `!draftRows` 的旧单独编辑器里出现。T03–T06 的活动批量窗口实际传 `draftRows`，应核对子表没有旧保存态删除操作及该 Popconfirm，真实删除仍走已列的父页单条／批量确认。须从源码与活动窗口共同核对这项负例。新发现任何活动内联确认，先定位到路由和触发，按允许路径核审并执行 ESC／外部点击／取消零写入及回焦。发现表外产品缺陷时登记并交 PM 判断修订，测试不为通关绕过任一现有守卫。对应 AC15、AC17、AC18。

## 5. Development 交接与独立验收

获批后取 r2 身份建立隔离候选。Development 按 B1–B3 顺序记录相对 r2 的变化、截图、场景、命令、退出码、用例结果、未通过项及资源。在 `tasks.md` 交接本 Revision 规格 SHA-256、源码路径和文件指纹、相对 r2 增量、相对正式基线累计补丁、构建 manifest 与资产指纹、测试夹具及环境。之后由命名 Verification 以 `fork_turns="none"` 独立冻结安装、重建、检查产物并验收。合成账号和样本随任务局部交接，证据适用范围分别记录。对第 8 节 AC01–AC12 的原证据，只有源码、共享依赖、构建与触发条件相符时才可沿用，受改动影响的条目在当前构建实测。136 或 204 次页面访问等历史计数本身不等于逐窗通过。

下列尺寸为 CSS 像素。每个已登记的可达入口及模式至少在实际构建正常数据下打开并关闭，1440 × 900 与 1024 × 768 都须走查，矩阵至少含浅／深和中／英，如桌面中文浅色与横屏英文深色。对 B1／B2 代表项、受影响的共用组件消费者和有缺陷的条目，桌面与平板各覆盖明暗 × 中英，截图中反馈的 1317 × 960 另取实际对照。有长文本先取最长标题与列标签，必要时复核其换行和可点击几何。逐项记录每种模式的授权身份、请求边界、测试条件、通过／失败／阻塞及依据。只读视觉可先用本机 Mock 排查，独立验收及写入核对对最终 build 的回环产物执行。

| 验收 | 独立通过条件 |
| --- | --- |
| AC13 · 两栏、三栏与参考对齐 | 计划列表及系统用户三栏、维保三个工作区两栏，共用新骨架。实绩作为同组件消费者回归。测量桌面的横向 24、筛选上下 16、结果前 12、工具条至少 36 及距表头 8 CSS px，对齐误差至多 1 CSS px。检查已有紧凑换行、一次分隔线及单一表内横滚，工具和分页不随滚动。零数据、等待、失败及恢复均按真实状态，空表可重置、展示零数量及页脚。筛选字段／原 Enter 和重置行为，分页、改档与现有请求次数、宽度偏好无回归。 |
| AC14 · 调试差异逐项 | 复测编辑每态轮廓、角色配色与 24 px 级行按钮布局。设备单按钮各适用工作区、能耗单按钮各适用工作区及用户多按钮列实际量测留白和剩余空间。验证汉英和明暗、横滚和回缩、默认／长文案、空表、已有本机宽度、拖拽记忆及单表重置。两个上卡逐项点击，验证默认项、窄屏换行、方向键、可见焦点和切换请求，记录全部工作区实际结果。 |
| AC15 · 全部入口开窗与外观 | 按 §4 对 34 个路由登记项和认证壳实际走查，逐笔展开所有可达弹窗模式，包含各工作区、共用确认和非活动负例。每条记录触发、可用标题与页脚、单外壳、正文长滚动及实测关闭后无意外写入，说明缺少目标记录或角色时的解除条件。空表、未授权、源码命中或同组件其它模式不能替代开窗。用几何核对截图的编辑用户问题，代表项实测标题／正文／页脚边距、文本对比、关闭状态和一层边缘，项目既有两处 Ant 宿主保留可用。 |
| AC16 · 表单、只读与失败 | 所有实际可写表单模式实测至少一条有效合成提交和取消零写，保存失败与重试按对应视图的写入口核对。确认校验错误无请求，失败留草稿与反馈，成功沿原条件关闭和刷新，重复提交不额外写入，旧窗口响应不能影响新实例。只读详情确认加载、内容、关闭和无写，检查真实浮层、键盘路径和焦点恢复。可达失败、迟到约束及保持窗口的分支须单列证据。 |
| AC17 · 危险、内联和嵌套 | 对每个可达共享确认、模板危险模式及本轮发现的实际内联确认分别试取消及明确确认，只在合成夹具记录原 method/path/query/body 及触发次数。可关闭时验证遮罩、Escape 及取消互斥，无误提交。采集接管确认实点内外层，关闭上层不关父层，返回原输入并保留内容，明确确认只执行一次。批量编辑子表和 Select／DatePicker 等测最上层 Escape 与焦点返回，子层关闭后保留仍打开的父窗遮罩和滚动锁，最后一层关闭后清理浮层及滚动锁。旧 Popconfirm 和退役路由保持负例，禁止为了验收新增其入口。 |
| AC18 · 历史回归、权限与脱敏环境 | 延续 AC01–AC12。34 路由／10 模块／10 导航组、允许及拒绝角色、默认入口、旧质量重定向、既有登录壳及状态无回归。拒绝直达和禁止动作零目标业务写入并核对读取边界。原分页顺序、质量档位单位、两种能耗空态、能耗 options 短路、上海时区边界、剪贴板和已验收表单用真实场景复测。指纹及片段扫描确认 dev 样例账号、专用 mock 空表开关和代理注入仅在任务调试副本。验收只用 127.0.0.1 合成角色数据，记录真实 HTTP 行为，区分 fixture 功能与线上接入。 |
| AC19 · 交付文档及可重建产物 | 在适用冻结环境完成锁定安装、`pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm test:modules`、`pnpm build --manifest`、任务范围 `git diff --check` 和文档链接检查。以 r2 的 134 项为测试基准，报告实际计数、结果与变化原因。静态与 dist 核对无旧库复入、无新增依赖和意外入口。复核双语规则配对和索引职责。交一套最终构建的候选 URL、登录与数据条件、逐入口结果、支持的视口／主题及可重建指纹，保持 55364 冻结对照可用。 |
| AC20 · 增量和累计回退 | 独立在隔离 Git 副本分别严格检查两份补丁正向应用及反向恢复。核对 r3 增量能回 r2，累计能回正式改前。逐路径比较文件字节和缺失／存在状态，正式源码及暂存状态保护证据齐全，冻结构建和分组入口按第 6 节复核。一个批准后的精确候选由 Human Owner 最终验收才能进入阶段 B。 |

## 6. 正式整合、风险及回退

**阶段 A。** 范围批准后，从 r2 经过指纹核对的候选建立本轮隔离源码。正式工作树在最终验收前只作为改前比对来源，现有 55364 对照不替换为 r3。记录新的实际独立预览端口及归属，不能使用无身份的旧 dist 作为 r3。发布外的待审路径问题中，真实权限或数据条件缺失时写明阻塞，合成夹具可补齐可达分支，旧路由不靠放开权限补齐覆盖。

**阶段 B。** 仅在 Human Owner 明确验收通过独立 Verification 的精确 r3 候选并指明待整合版本后，按 [r2 原正式整合顺序](#8-冻结的-r2-规格)与其中继承的 r1 §5，把累计补丁一次应用至正式 JS 工作树。比较实际接收路径、文件 SHA-256、并行内容、原私有配置、环境覆盖和 Git 暂存状态。相对冻结改前的偏离或路径冲突无法证实一致性时，保留独立候选与补丁并停在受影响路径。只回正式源码不等于部署或清理环境。

在正式目录以当前锁文件冻结安装，运行模块检查、两模式权限检查、现有模块测试、正式 Vite dev 启动和生产 build，实际打开本机回环 Vite 与构建产物。再核对计划／实绩、维保、任务质量、用户编辑、采集接管、设备／能耗代表工作区的表格、弹窗、焦点及请求。进程使用可归属的空闲回环端口、`strictPort` 和进程级合成变量，保留用户 5190、私有 env、既有 dist、业务历史数据和无关工作。通常不需用户对同源整合重复做全量人工验收。输出正式整合及实际入口是否运行，保留非同源阻塞及其恢复条件。

| 风险或回退目标 | 控制和证据 |
| --- | --- |
| 主题共用样式造成其它前缀、浮层、分页及图表回归 | 对照前缀宿主和实际 DOM，按 B1–B3 测共用消费者。错误信息、焦点和实际请求由第 4、5 节逐入口证明。 |
| 可见临时样本压过真实渲染或误写 | 测试监听网络并固定临时数据、只访问回环。区分纯前端 Mock 和关闭 Mock 的回环 HTTP，正式产物扫描开关、资产和代理覆盖。 |
| 多层关闭、重复确认或旧响应覆盖新会话 | 子层和父层分别关闭取证，保存中按原保护，验证失败、重试、快速重开、离页及原有权限。 |
| 回到冻结 r2 候选 | 在独立副本试演 r3 增量反向补丁，复核文件存在状态、r2 指纹和入口。继续可使用已冻结的 r2 构建作为对照证据。 |
| 回到正式改前 | 在独立副本试演累计反向补丁，复核全部改前路径包括已有未提交内容和原缺失文件，再用原锁及入口做重建／冒烟。实际正式回退须有适用的授权，只逆转此次正式差异，保留其它工作，不使用整树重置或覆盖。 |

在最终验收、正式整合、入口复验和必要证据持久化都完成后，协调者按任务归属定向清理本轮独占资源，以及已确认无依赖的历史任务资源。回收前核对端口、进程、改动和保留原因，保留用户开发服务与其他任务资源。

## 7. 修订记录与下一关

| Revision | 状态与依据 |
| --- | --- |
| r1 | 批准及历轮验收记录留在第 8 节所附 r2 原文及既有角色记录，QA12 独立通过其隔离候选。 |
| r2 | 2026-12-08 按旧批准实施，独立通过冻结候选验证。Human Owner 最终验收及正式整合仍待完成。 |
| r3 | 2026-12-08 Human Owner 批准了精确范围、AC13–AC20 和最终验收后再整合的顺序。状态为 `owner_approved`。获批审阅稿 SHA-256 为 `4085987afeecab15aa05e498935a28664506d730619c69e52d67bf28ab1faf09`。 |

Human Owner 批准原文

> 我批准 ARCH-FE-012 r3 的精确范围和 AC13–AC20，按 STD 推进。独立验收通过后先给我完整预览，等我最终验收再整合到正式 JS 工作树。

协调者现可交命名 Development，按 `frontend-ui`、项目 `project-governance`、文案 `i18n-workflow` 和源码索引适用规则实施隔离候选。Development 完成自检并更新 `tasks.md` 后交 fresh-context Verification，Verification 保留既有记录并追加本轮可复现结果至 `checklist.md`。独立通过交 Human Owner 最终验收，再进入第 6 节。范围、风险或验收标准发生实质变化时回 PM。

## 8. 冻结的 r2 规格

以下归档原 `ARCH-FE-012 r2` 精确规格，内含其归档的 r1。将围栏内的行移除一层块引用前缀，按原换行恢复，原 SHA-256 为 `8b19deba4f53b03a216380c76541f9f922f087fa767d0f93ea4efbbad14fa3f8`。

<details>
<summary>ARCH-FE-012 r2 原文与其中的 r1 记录</summary>

> `````markdown
> Task ID: ARCH-FE-012
> Revision: r2
> Status: owner_approved
> Owner Role: PM
> Allowed Writers: PM, Human Owner
> Handoff: Human Owner 已批准 ARCH-FE-012 r2 的精确增量和 AC09–AC12，交 Development 按 STD 实施与自检
> Workflow Mode: STD
> Execution Mode: agent_team_same_session
> Task Namespace: aiis-ics-arch
> Classification: root
> Capability: PW JavaScript 全量迁移至 Ant Design Vue，并统一既有列表分页及能耗样本空态
> Owner: AIIS ICS Architecture Platform World
> Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 5、7 节
> Depends On: ARCH-FE-009 r1, ARCH-FE-010 r1, ARCH-FE-011 r2
> Related Task: AIIS::FUI-007, AIIS::FUI-008, aiis::AIIS-SKILL-009
> Created: 2026-12-07 Asia/Shanghai
> Updated: 2026-12-08 Asia/Shanghai
>
> # PW JavaScript 全量迁移至 Ant Design Vue · r2 规格
>
> 归属 [PW PLAN](../../PLAN.zh-CN.md)及 [PW 任务目录](../README.zh-CN.md)。
>
> ## 1. 修订依据
>
> 2026-12-08（Asia/Shanghai），Human Owner 在 r1 候选人工验收前提出三项反馈。能耗管理的数据管理页无可访问表计时，提示和分页之间缺少表格。计划及共享字段等页的分页需要统一采用任务质量的顺序。任务质量当前档位需要显示「20 条/页」。r1 的 R03 明确保留各页原有分页顺序，本次修订将统一顺序及两项页面修正纳入精确批准范围。
>
> 只读核对 QA12 候选源码。共享 `PwPagination.vue` 先渲染档位，再渲染翻页。任务质量 `QualityList.vue` 的档位选项只渲染数字，维保字段和共享分页已有完整单位。能耗 `EnergyAdmin.vue` 的样本分支在加载及无表计时以段落替代表格，但分页仍渲染。无表计的正常响应会在表计选项请求后结束样本加载。
>
> r2 的改前对象为 [QA12 独立验证](checklist.md#qa12--2026-12-08-人工反馈与全部页面复核)所核的 r1 精确候选，源码在 `/Users/jason/.codex/worktrees/arch-fe-012-r1/aiis-ics-arch`，改前合成预览为 `127.0.0.1:55364`。93 个路径的累计差异及构建身份见 [Development 的精确交接](tasks.md#2026-12-08-侧栏与全路由表单表格回查)。
>
> | QA12 冻结对象 | SHA-256 |
> | --- | --- |
> | r1 获批规格 | `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b` |
> | 累计产品补丁 | `a894207d67e2e2ee7fa3b0dd7c2f6bd930033be6de541345ef41c7d114cca51f` |
> | Vite 构建 manifest | `ca92930932402f9258b1d73c3c07d949b961a08c061e2df2b85367c2edd1542b` |
> | 候选前后文件指纹表 | `f24c9d816224af8ff3f5cac6c63c12a96e2627143c985dc57bf2200f897b9277` |
> | 回环合成夹具 | `060b632390b6bd97a0fbcb6bb31a61ad965379fc15a27ae8fff14ee44e9a724a` |
>
> 第 8 节保留 r1 获批原文。r2 继承其全量迁移范围、R01–R06 和 AC01–AC08，分页顺序、任务质量档位标签、能耗样本结果区按本修订补充，R06 的项目文档口径随之更新。QA12 通过对应 r1 候选。已确认的登录、侧栏、表头与页脚、输入描边、行操作和告警呈现继续作为回归基线。正式整合等待 Human Owner 对 r2 独立验证通过的完整候选作一次最终验收。
>
> ## 2. r2 增量需求
>
> ### R07 · PW 列表统一分页顺序
>
> - 常规分页的视觉、DOM 与键盘顺序统一为「总条数 → 上一页／页码／下一页 → 每页条数」。原已启用的跳页输入归翻页组，位于档位之前。页脚留在现有主卡的表格下方，与表格左缘对齐，保持在表体横滚之外。空间不足时沿用紧凑换行及其阅读顺序，空表保留已有控件。
> - 在共享 `PwPagination.vue` 一处统一顺序，现有直接和间接消费者随之采用。计划／实绩列表、两者的共享字段和本地字段在内。各消费者的页码、档位、默认值、边界启停、原有跳页和无档位选择行为继续沿用。维保字段 `/maintenance/fields` 和任务质量 `/quality/list` 已采用该顺序，继续使用各自控件。现有专项、分块或无分页布局沿用其布局和能力，使用共享分页的部分更新其控件顺序。
> - 保持既有 props、事件与调用接线。服务端按原参数和时机查询，客户端仍对本地数据分页。保留各页的筛选重置、尾页修正、选择、草稿和列宽。更新 PW 双语 DESIGN 的业务列表分页条款及根 AGENTS §10 的对应条款。
>
> ### R08 · 任务质量档位标签
>
> - `/quality/list` 的收起选择框和下拉项均带本地化单位。中文如「20 条/页」「100 条/页」，英文如「20 / page」「100 / page」。保留 10、20、50、100 四档和默认 20。显示密度与已验收的维保字段及共享分页相近，控件和下拉完整显示最长档位，沿用既有可访问名称。
> - 由 Ant 的现有页面语言配置提供单位，切换语言时即时更新。保留质量页的 Ant 前缀和专用浮层宿主、打开与关闭状态、键盘选择、Escape、关闭后的焦点及离页清理。翻页、筛选、改档及尾页处理沿用现有服务端合同。
>
> ### R09 · 能耗样本结果区
>
> - 「能耗管理 → 数据管理」`/energy/observations/data` 的样本区用同一张现有结果表呈现加载、无表计、零样本和有记录。保留真实列头、表头与页脚样式及其左右对齐，按既有结果卡在表内横滚，分页直接接在表下。加载时使用表内加载反馈。成功返回无可访问表计时，在空表内显示现有双语提示「暂无可访问表计，请联系管理员配置」，总条数为 0。可访问表计下查询返回零条时，在同一位置显示现有「没有符合条件的样本」。仅使用实际列定义和空结果，零条时无可操作的样本行。
> - 有记录时沿用真实表计、采样时间、动态指标及其列序、格式、表内滚动、固定操作列、列宽偏好和详情／复核。保留筛选、启用条件、请求参数、错误及重试、迟到响应隔离和失败前同一选择已加载的结果处理。初次进入且表计选项为空时，唯一目标读取是表计选项。显式操作仍按原有触发条件，目录为空时继续在指标配置及样本读取前短路。未经页面授权的角色沿原守卫返回，目标业务请求数为零。失败保留独立的提示与既有重试入口，成功空态只用于成功结果。
>
> ## 3. 文件范围及排除项
>
> 候选相对正式改前基线，沿用 r1 QA12 的 93 路径及原批准边界。相对 QA12 仅允许下表六个已在原补丁中的路径按所列内容变化。子路径以 `platform-world/frontend-javascript/` 为根，仓库根路径单独标出。
>
> | 允许的精确路径 | r2 内容 |
> | --- | --- |
> | `src/components/common/PwPagination.vue` | 共享控件的分页呈现顺序和必要的局部排布。 |
> | `src/app/quality/views/results/QualityList.vue` | 质量列表的本地化档位标签和必要的局部选择器宽度。 |
> | `src/app/energy/components/EnergyAdmin.vue` | 仅样本模式的结果区、加载与空态接线和必要的局部样式。配置模式除继承共享分页顺序外继续按 QA12 实现。 |
> | `DESIGN.md`、`DESIGN.zh-CN.md` | 两份对应的列表分页条款，必要时明确任务质量变体的档位单位。 |
> | 仓库根 `AGENTS.md` | §10 中的分页条款，统一顺序和现有无档位选择例外。 |
>
> 复用 Ant 现有分页 locale 及能耗现有语言键，文案接线按 `i18n-workflow`。本范围的产品增量限上述六路径。各调用页、维保字段的独立实现、质量公用浮层桥、全局主题、依赖锁、测试文件、API facade、Registry、权限配置与源码索引取 QA12 字节。共享 skill／模板、其他应用及消费项目、后端、真实账号／业务数据／设备、Git 远端、发布部署和 Docker 操作沿用 r1 排除项。
>
> 合成夹具及取证程序归本任务 `.local/ARCH-FE-012/`。沿用现有回环 HTTP 夹具、合成账号、角色配置和 API 入口，在任务目录内提供样本状态，有需要时为测试覆盖提供局部合成响应。产品通过原有 facade 运行，前端 mock 保持关闭。历史预览、补丁、指纹及夹具按 QA12 身份保全。Development 和 Verification 在各自获准阶段续写本 bundle 各自的记录，保留 r1 证据。协调者只同步 PW 双语 PLAN 与双语任务目录的四条既有索引行。
>
> ## 4. 候选和独立验收
>
> 阶段 A 在既有隔离工作树完成。范围批准后，Development 先固定第 1 节的候选身份和原正式基线，提交相对 QA12 的增量补丁及相对正式基线的累计补丁。候选预览以实际构建产物通过既有本机回环机制提供，交接记录实际端口、角色、合成登录及可复现的数据条件。
>
> Development 和 fresh-context Verification 在同一输出身份分别核对下表。使用已锁定的 Node 22、pnpm 11.11.0 及 Ant Design Vue 4.2.6。用真实浏览器在 `1440 × 900`、用户反馈视口 `1317 × 960`、横屏平板 `1024 × 768` CSS 像素检查核心反馈页的中英文及浅深主题。保存截图、可见控件与 DOM 顺序、Tab 焦点轨迹、尺寸量测和按操作分组的 HTTP 记录。以正常可见和可操作状态判定，覆盖窄视口、空表及实际填充样本。
>
> | 验收项 | 可观察的通过条件 |
> | --- | --- |
> | AC09 · 分页顺序和互动（R07，补充 AC04/05/06/07） | 通过真实入口核对 `/plan/list`、`/performance/list`、两者各自 `/shared-fields` 与 `/local-fields`、`/quality/list`、`/maintenance/fields` 和能耗数据管理。总数、翻页组、档位依次可见，Tab 先进入可用翻页控件再到档位。计划／实绩的原跳页仍可操作。对照空／有行数据、上一页／下一页边界、20 改 10、尾页修正及筛选重置。普通翻页或改档各产生一个预期的服务端列表读取，客户端分页产生零业务请求，原有越界回正按 QA12 轨迹核对。至少抽查维保台账或采集来源、班次的非标准档位、客户端配置表及 `RecordList.vue` 列配置弹窗的无档位场景，确认共享消费者实际生效且功能保持原状。 |
> | AC10 · 任务质量标签与浮层（R08，补充 AC04/05/07） | 默认值及每个档位收起和展开均显示当前语言的单位，100 档可见文字完整，渲染边界在选择框和下拉视口内。语言切换立即更新显示，无额外列表请求。以鼠标、键盘和触屏操作下拉，实测 Escape 收起、焦点返回、切页离开清理及原有前缀宿主。覆盖有结果、零结果、选档和翻页，核对实际请求页码、页长及原尾页处理。 |
> | AC11 · 能耗样本的结果区及请求（R09，补充 AC04/06/07） | 以现有管理员进入同一路由，分别覆盖等待响应、成功且无表计、可访问表计的零结果、非空结果和 503 后恢复。等待和两种空态能看到真实列头及对应表内提示。两种成功空态的分页与表格紧接、对齐且总条数为零。非空时按已配置指标显示动态列，验证表内横滚、固定操作列、列宽及详情入口。无表计时记录 `GET /api/v1/energy/consumption/options`，指标配置和样本请求均为零。正常筛选、翻页和改档与 QA12 的同条件读取一致。选项或样本加载失败时显示错误及原重试，实点一次只触发一次原有重试流程，恢复后按数据渲染。已加载同一选择后，合成复核保存返回 503 时沿用已有结果和对话框草稿。无权角色直达时目标 API 零请求。 |
> | AC12 · 完整候选身份、回归和回退（补充 AC01–AC08） | 核对 QA12 指纹、累计补丁及六路径增量，正式改前字节保持冻结基线。独立冻结安装，重跑 `pnpm check:modules`、开发及生产 `pnpm check:access`、全量 `pnpm test:modules`、`pnpm build --manifest` 及任务范围 `git diff --check`，确认原 134 项用例保留、10 个模块／34 条路由／10 个导航组及 R05 退役不变。浏览器扫共享分页的活跃消费者，抽查已确认的登录单圈、侧栏、台账告警和行操作。核对双语设计和根条款。对增量及累计补丁分别做严格正向检查和隔离逆向演练，逐路径恢复 QA12 或正式改前的字节和存在状态。沿用 r1 先前的同源证据时，确认对应源码、公共依赖和场景相容，受本轮变化影响的条目在 r2 上实际复验。交付独立验证过的完整候选指纹与可打开的合成预览。 |
>
> ## 5. 正式整合与交付检查
>
> 阶段 B 以 Human Owner 明确最终验收精确 r2 候选及其补丁、指纹和验证环境为起点。人工验收只有一次，涵盖全量迁移候选和本次三项修正。通过后按第 8 节 r1 §5 的正式整合规则，在 `/Users/jason/Desktop/DreamCode/aiis-ics-arch` 应用经同源核验的完整累计补丁。应用前核对正式路径、暂存状态、并行改动与私有环境文件，仅整合已验收差异。内容冲突时保留候选和补丁，受影响路径按原 §5 处理。
>
> 从实际正式 `platform-world/frontend-javascript/` 按 r1 §5 进行冻结锁安装、模块及双模式权限检查、完整现有模块测试和 `pnpm build --manifest`。用正式 `vite.config.js`、可归属的回环空闲端口和 `strictPort` 运行实际 Vite dev，并通过浏览器打开正式构建的 HTTP 预览。执行原 §5 代表入口检查及本轮三个反馈场景，核对 dev 和构建的表格、分页、中文档位和请求。合成调用沿用受控进程级变量与 .local 产物位置。保留用户 5190、私有配置、历史数据、既有 dist 与其他任务的改动。正式复验完成后分别报告候选最终验收、正式整合、实际入口和可用性。资源保留及可恢复性按 canonical workflow 与 r1 §5 执行。
>
> ## 6. 风险与回退
>
> | 风险 | 控制 |
> | --- | --- |
> | 共享分页重排影响调用时序和可达性 | 原接口与事件留在现有组件，比较不同分页来源的实际 DOM、焦点和请求。窄容器继续换行，特殊档位及无档位选择按原配置验证。 |
> | 本地化长标签影响紧凑布局和浮层 | 在质量组件局部核对真实 100 档和视口边界，按项目语言桥、前缀和宿主验证。 |
> | 表计为空与读取失败混淆，或无效访问发出额外请求 | 以成功目录结果区分两种空态，保留失败分支和原授权。分别捕获初次加载、两种空结果、非空结果、失败重试和无权直达的请求与可见状态。 |
> | QA12 与新候选或正式工作树混用 | 保留冻结身份及两套可逆差异。在隔离副本核对回到 QA12 与回到正式改前的字节，正式回退依既有授权和原 §5 执行。 |
>
> ## 7. Revision 记录与交接
>
> | Revision | 状态与依据 |
> | --- | --- |
> | r1 · 2026-12-07 至 2026-12-08 | 范围获批，批准原话和规格完整保存在第 8 节。隔离候选经 QA12 独立通过，正式整合与 Human Owner 最终验收待定。历史 Development 与 QA 结论见本 bundle 对应记录。 |
> | r2 · 2026-12-08 | Human Owner 已批准第 2–3 节的精确增量及 AC09–AC12，按 STD 交 Development。 |
>
> 2026-12-08（Asia/Shanghai），Human Owner 在会话中明确批准 r2，原话如下。
>
> > 我批准 ARCH-FE-012 r2 的精确增量范围和 AC09 至 AC12，按 STD 推进
>
> 批准时的 r2 草案 SHA-256 为 `2587f3a33f007c4c9d4e2efa50a61702718e14d8e1601c8f99bfcd1a9770f35f`。
>
> - **Human Owner → Development**。交命名 Development 按本规格及原 QA12 精确候选实施与自检。
> - **Development → fresh-context Verification**。采用 `frontend-ui` 及 `i18n-workflow`，按现有 API 消费边界核对 `backend-arch`，项目文档条款遵循 `project-governance`。在 `tasks.md` 记录 r2 精确候选身份、增量及累计补丁、前后核对、DEV self-check、入口、限制及资源。收到 `developer_handoff` 后，协调者以 `fork_turns="none"` 启动命名 Verification 独立核对，在 `checklist.md` 记录 r2 证据和判定。
> - **Verification → Human Owner → 正式整合**。独立 `qa_passed` 后交 Human Owner 一次人工验收同一候选，随后按第 5 节完成整合与复验。范围、风险、文件边界或验收实质变化时，回 PM 新 Revision 和范围批准。
>
> ## 8. 冻结的 r1 规格
>
> 以下为 ARCH-FE-012 r1 范围批准后的完整原文。核对时从围栏内各行去掉块引用前缀，保留原始换行，可恢复 SHA-256 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b` 的批准版本。
>
> <details>
> <summary>ARCH-FE-012 r1 原文</summary>
>
> > ````markdown
> > Task ID: ARCH-FE-012
> > Revision: r1
> > Status: owner_approved
> > Owner Role: PM
> > Allowed Writers: PM, Human Owner
> > Handoff: Human Owner 已批准精确 ARCH-FE-012 r1，交 Development 按 STD 实施与自检
> > Workflow Mode: STD
> > Execution Mode: agent_team_same_session
> > Task Namespace: aiis-ics-arch
> > Classification: root
> > Capability: PW JavaScript 全量替换 Element Plus，并在同一候选验收后整合至正式工作树
> > Owner: AIIS ICS Architecture Platform World
> > Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 6 节
> > Depends On: ARCH-FE-009 r1, ARCH-FE-010 r1, ARCH-FE-011 r2
> > Related Task: AIIS::FUI-007, AIIS::FUI-008, aiis::AIIS-SKILL-009
> > Created: 2026-12-07 Asia/Shanghai
> >
> > # PW JavaScript 全量迁移至 Ant Design Vue · r1 规格
> >
> > 归属 [PW PLAN](../../PLAN.zh-CN.md)及 [PW 任务目录](../README.zh-CN.md)。
> >
> > ## 1. 目标与当前依据
> >
> > 在 `platform-world/frontend-javascript/` 内沿用 Vue 3、Vite、JavaScript、pnpm 和现有模块 Registry，将登录、认证壳、共用组件及其余业务页面中的 Element Plus 控件、图标和样式替换为 Ant Design Vue 4.2.6 或现有 PW 原生壳控件。用同一个隔离 worktree 完成各批次。整体候选经 fresh-context Verification 通过后，由 Human Owner 一次最终验收，再整合精确补丁到正式工作树并从正式目录复验。各批次提供开发证据，状态随同一 Revision 推进。
> >
> > - [ARCH-FE-009 r1](../ARCH-FE-009-maintenance-fields-ant-design-vue-pilot/checklist.md#最终验收记录)和 [ARCH-FE-011 r2](../ARCH-FE-011-pw-ant-design-vue-phased-migration/checklist.md#human-owner-最终验收)已验收 `/maintenance/fields` 和 `/quality/list` 安装在现有应用里的行为。两处保留原分页、列宽偏好、保存语义及浮层可访问性。任务质量截断长表头的触屏、键盘和 Escape 路径以 QA2 实测为基线。
> > - [ARCH-FE-010 r1](../ARCH-FE-010-pw-blue-teal-theme-auth-shell/checklist.md#human-owner-最终验收)已验收青蓝明暗主题、登录品牌、侧栏和顶栏工具、登录成功后一次胶囊展宽。以当前工作树源码和验收记录作为改前比较对象。
> > - [FUI-007 r1 工业 Ant Design Vue 模板](../../../.codex/skills/frontend-ui/plans/FUI-007-industrial-ant-design-vue-templates/checklist.md)、[FUI-008 r1 迁移规则](../../../.codex/skills/frontend-ui/plans/FUI-008-ant-design-standard-and-legacy-migration-guidance/checklist.md)以及 [AIIS-SKILL-009 r1 初始化规则](../../../.codex/skills/aiis/plans/AIIS-SKILL-009-ant-design-frontend-initialization/checklist.md)提供已验收的选型与互动参考。复用相应规则和工业 JavaScript 示例中的原语与交互，现有 PW 应用是品牌、状态、权限和业务行为的依据。 [框架与迁移规则](../../../.codex/skills/frontend-ui/FRAMEWORK.md#22-element-plus-存量参考与分阶段迁移) · [工业 JavaScript 模板](../../../.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/README.zh-CN.md)
> >
> > ### 1.1 源码基线和批次
> >
> > 2026-12-07 在正式工作树只读核对，HEAD `3a2e4189f5956668872a82ec0741253c91cbe650`。当前源码含上述三个已验收任务的未提交文件和其他并行改动。`node scripts/check-module-manifests.mjs --check` 退出 0，确认 10 个启用模块、34 个 Registry 路由、10 个导航组。按 Router、manifest 的 import、页面及共享组件核对，34 条由 31 条 Element Plus 业务路由、2 条已验收 Ant 路由、1 条隐藏重定向组成。登录、认证壳和默认／拒绝访问回退另测。 [Router](../../frontend-javascript/src/router/index.js) · [Registry](../../frontend-javascript/src/app/moduleRegistry.js) · [权限说明](../../frontend-javascript/README.zh-CN.md#项目页面配置)
> >
> > | 批次 | 当前入口和依赖 | 本批验证要点 |
> > | --- | --- | --- |
> > | A · 应用壳与共享原语 | `/login`、认证壳、侧栏、面包屑、用户菜单、个人资料、改密、退出、回顶部。`main.js` 全局装载 Element Plus、CSS 和图标，`App.vue` 给出 Element Plus locale 和提示位置。`ActionButton`、`TableActionColumn`、`ClientPaginatedTable`、`BusinessDataSourceSelect`、`request.js` 及 `theme.css` 影响多组路由。`usePwAntPage.js` 仍读取 `--el-border-radius-base`，`QualityList.vue` 尚直接导入旧库的帮助图标。 | 登录和壳的交互、布局及错误反馈。共用旧控件的消费者逐批切换，最后撤去旧库。 |
> > | B · 计划、实绩、质量、维保（14 条） | `/plan/list`、`/plan/shared-fields`、`/plan/local-fields`、`/performance/list`、`/performance/shared-fields`、`/performance/local-fields`；`/quality/list`、`/quality/local-fields`、`/quality/spc`、`/quality/control/:id`；`/auxiliary/stop`、`/maintenance/faults`、`/maintenance/log`、`/maintenance/fields`。Plan 与 Performance 共用 `TaskPage`、字段编辑器及本地／共享字段管理，三条维保记录共用 `RecordsPage`。 | 计划和实绩的分支及权限、批编辑草稿、跨页选中、精度与删除保护。维保三类记录与完整配置保存。两处 Ant 页面行为及质量重定向回归。 |
> > | C · 采集、班次、系统（5 条） | `/acquisition-data/realtime`、`/acquisition-data/history`、`/acquisition-data/sources`、`/auxiliary/shift`、`/system/user`。含来源维护、只读采集详情、班次规则和用户、角色维护。 | 筛选、按时区查询、服务端分页，来源复制、接管或删除，空规则与编辑，按角色显示的账号操作和失败保全。 |
> > | D · 设备、过程、能耗（15 条） | `/equipment/production-parameters`、`/equipment/drive`、`/equipment/temperature`、`/equipment/cleaning`、`/equipment/observations/admin`、`/equipment/observations/data`；`/monitor/temperature`、`/monitor/drive`、`/monitor/cleaning`、`/monitor/observations/admin`、`/monitor/observations/data`、`/monitor/consumption`；`/auxiliary/price`、`/energy/observations/data`、`/energy/observations/admin`。设备实时／过程历史的 `RecordList`、过程与能耗的 `CurveChart` 及各类能源配置工作区按消费者联合处理。 | 授权表计／数据源、时窗及精度、图表、图例、实底浮层和空失败，记录复核及配置操作。单价沿用客户端历史分页及按小时录价。 |
> > | E · 源码余项、依赖和项目规则 | `aiis_demo` 仍为 `enabled: false` 且 manifest 保有动态导入。`dashboard` 为 `enabled: false`、`routes: []`。旧实绩拆分、打印和效率文件及几项旧 Plan 组件未装配，实绩的部分旧 facade 导出已退役。`import.meta.glob` 提前导入各 manifest，以实际 Vite 依赖图确认哪些入口进入产物。 | 源码内余项换库，编译和产物核对覆盖仍进入构建的停用入口。未装配源码只做语法、控件导入和余项扫描，维持禁用、无公开路由、无新增权限的原状态，保留存量业务入口及历史。 [Demo manifest](../../frontend-javascript/src/app/aiis_demo/manifest.js) · [Dashboard manifest](../../frontend-javascript/src/app/dashboard/manifest.js) · [实绩 manifest](../../frontend-javascript/src/app/performance/manifest.js) |
> >
> > ## 2. 需求
> >
> > **R01 应用主题、消息和浮层。** 用 Ant `ConfigProvider` 或锁定版明确支持的上下文机制接入现有 `useThemeStore`、根 `data-theme`、PW 主题变量和 Vue I18n。合并实际共用的 Ant 配置，保留已验收页面需要的前缀、局部 token 和宿主。沿用青蓝色、字体、空间、实底和前景色。原生壳、日期、工具提示、选择、消息、确认、弹窗等统一随中英文和明暗切换。普通启用文字对比度至少 4.5:1，图标和焦点至少 3:1。浮层明确挂载点，避开表格和正文裁切，弹窗内下拉随正文定位，遮罩层级和最上层 Escape 行为一致。离页、关闭、退出或重开后没有遗留浮层、滚动锁、监听或异步响应越界。全局提示沿用现有底部位置、24 px 偏移及成功／告警／错误语义。`request.js` 仅替换通知原语，沿用 Axios 实例、鉴权头、登录错误相关分流、401 跳转、403 和其他 HTTP／业务错误、`suppressErrorMessage`、信封和二进制响应。核对单次错误的实际反馈次数与原路径一致，抑制时无全局通知。
> >
> > **R02 登录和认证壳。** 保留 ARCH-FE-010 的无装饰登录、同一套品牌文件、有效／缺失／异常 Logo 回退、中英独立系统名和说明、记住用户名及原登录校验、等待、错误和单次请求。开发演示保持精确开关和仅预填，production 构建与静态 preview 按原规则剔除。保留三横线导航、固定／浮动／折叠侧栏、悬停展开和离开延迟、点击／触屏／键盘的等效入口、活动路由、权限过滤、组与叶顺序、现有图标语义及未知图标回退。保留面包屑、用户菜单开合与焦点、资料读写、改密及重新登录、退出确认、主区滚动和回顶部、语言目标标签、主题、时钟和全屏。工具 44 × 44、导航 40 × 40 CSS px，图形或文字的可见中心各轴偏差不超 1 CSS px。真实登录成功后仅在认证壳按实测胶囊宽度约 420 ms 向左展开，右缘、工具和内容布局稳定。登录失败、会话硬刷新、直达、无授权回退及减少动态效果沿用原策略。
> >
> > **R03 共用控件、表格与弹窗。** 优先复用既有 PW `ActionButton`、卡片、客户端分页和列宽存取，再适配 Ant 的事件、列定义和插槽。以项目 DESIGN 及两处既有 Ant 变体为准。当前视图组别、列名、行键、固定列、最小宽度、对齐、选择、表内横滚与宽屏弹性列保留。按当页可见动作和表头定宽，操作列居最右且横滚可用，保留两处 Ant 变体已验收的行按钮对齐及各页原有分页位置、档位、顺序、空表、尾页及查询重置规则。已有 `tableId`、列键、localStorage 命名空间和有效偏好可直接读取，失效宽度回退，重置只影响当前表。表头长标签与必要提示可悬停、聚焦和触屏打开，拖拽和 Escape 继续工作。弹窗标题、独立滚动正文和固定页脚可达，动作按业务保留。可关闭时，遮罩、取消或 Escape 按流程关闭并恢复焦点，全程无提交。保存中关闭条件、失败保留草稿、重复提交防护、成功刷新、未保存变化提示和异步世代保护按本页现有行为保留。
> >
> > **R04 业务合同与时间。** 保留路由 URL、name、pageId、别名与重定向、菜单与默认落点、前后端角色边界、请求 method/path/params/body、返回解包、分页来源、读写条件、查询清空与数据映射。Vite 实际按既有有效配置执行页面授权。保留服务端与客户端分页差别、筛选 trim、缺省与空串、分支相关的 `null`、0、`false`、精度、动态字段启用／可见／可写／可空条件、按页与全量提交语义。控件模型转换仅在 UI 接线完成，业务由原 facade 和公共时间工具接管，遵循上海时区 `+08:00`、开始含／结束不含或各页当前边界、既有日期和时间字段语义。对日期／范围控件核对中文、英文、键盘输入、清空、会话刷新、非上海浏览器时区和日界线；保留图表、预览、复制、链接、下载和其他现有可达业务动作。对于本批触达的用户可见新增键，优先复用现有双语文案，确需的新可访问名称或库替换文案成对添加。
> >
> > **R05 依赖退役和构建证据。** 从 JavaScript 应用的 `package.json`、`pnpm-lock.yaml` 及冻结安装后的依赖树清退 `element-plus` 和 `@element-plus/icons-vue`，从 `main.js`、`App.vue`、`vite.config.js`、`theme.css`、各页面和共享组件移除插件、CSS／locale、全局图标、旧 `manualChunks`、Element 指令、组件、专用变量与选择器。具名列出生成的旧 CSS/JS 比较结果、有界源码扫描和构建 manifest／产物的模块归属。`vendor-element-plus`、`vendor-element-icons`、Element 运行资产和冷加载请求均应缺席。仅在应用直接导入必要原语时，声明锁中已有的 `@ant-design/icons-vue@7.0.1` 或 `dayjs@1.11.19`；Ant 本体锁定 4.2.6。现存 Vue、Router、Pinia、i18n、Axios、ECharts、Vite、pnpm 和其他无关解析维持当前版本。保留业务路由懒加载和 ECharts 等分包语义。记录基线与候选的首屏、各路由边界及 gzip 体积，解释公共 Ant 原语进入共享壳的变化，核对静态首页或单一路由冷开无无关业务块和缺失资源。`pnpm` 工作区策略保持现有配置。
> >
> > **R06 文档和可追溯验证。** 同步 PW 双语 DESIGN 的库、共享接口、浮层、操作列、分页、Tooltip 和弹窗现行规则，保留两个已验收变体及可引用锚点。根 `AGENTS.md` 只调整 §2、§8、§9、§10 中 PW JavaScript 组件库相关文字和链接。PW 前端应用的双语 README 同步栈说明，`src/app/README` 双语手册更新示例与图标键说明。`CODE_INDEX.md` 限新增／替换共享控件与相关链接、职责变更。已验收 bundle 和设计历史照常引用。适配原来依赖 Element 模板或脚本导入的测试夹具，保留场景及断言强度，及早让与该批相关的测试可运行。
> >
> > ## 3. 获批后的精确实现文件范围
> >
> > 下表的 `src/`、`tests/`、`package.json`、`pnpm-lock.yaml`、`vite.config.js`、`DESIGN` 和应用 `README` 路径均相对 `platform-world/frontend-javascript/`。明确标注仓库根的两份文件例外。只允许完成各行注明的改动。目录名、路由清单、测试目录或模式在其他章节用于盘点和检查。对表外正式文件的实质写入或扩大边界，回 PM 修订并由 Human Owner 批准。
> >
> > | 批次／范围 | 精确文件及改动 |
> > | --- | --- |
> > | A · 入口／主题／请求 | `src/main.js`、`src/App.vue`、`src/styles/theme.css`、`src/components/common/usePwAntPage.js`、`src/utils/request.js`。根级 provider、主题与通知迁移，保留应用启动、权限和请求契约。 |
> > | A · 登录与导航 | `src/layouts/MainLayout.vue`、`src/layouts/AuthLayout.vue`、`src/pages/login/index.vue`、`src/components/navigation/ModuleNavigation.vue`、`src/components/ThemeToggle.vue`。替换旧控件、图标、菜单与浮层接线。`AuthLayout.vue` 限确需的 provider、浮层或几何接线。 |
> > | A · 共用控件 | `src/components/BusinessDataSourceSelect.vue`、`src/components/common/ActionButton.vue`、`src/components/common/ClientPaginatedTable.vue`、`src/components/common/TableActionColumn.vue`。保留既有公共调用合同和测宽逻辑，最后一个在全部消费者切换后可删除。 |
> > | A · 必要时新增的共用文件 | `src/components/common/pwFeedback.js`（上下文消息与确认）、`src/components/common/useTableActionColumn.js`（迁移旧定宽逻辑）、`src/components/common/PwPagination.vue`（服务端与客户端通用的控件布局）、`src/components/navigation/navigationIcons.js`（稳定 manifest 图标键映射）。有真实共用需求才建立对应文件，避免为组件库旧 API 建全量兼容层。 |
> > | B · 计划／实绩 | `src/app/plan/components/TaskPage.vue`、`src/app/plan/components/TaskFieldEditor.vue`、`src/app/plan/views/shared-fields/index.vue`、`src/app/plan/views/shared-fields/SharedFieldForm.vue`。覆盖两模块的列表、详情、共享与本地字段。 |
> > | B · 维保与质量 | `src/app/maintenance/views/RecordsPage.vue`、`src/app/maintenance/views/FieldsPage.vue`、`src/app/maintenance/views/fieldsAntTheme.js`、`src/app/quality/views/results/QualityList.vue`、`src/app/quality/views/local-fields/index.vue`、`src/app/quality/components/QualityFieldForm.vue`、`src/app/quality/views/spc/index.vue`。既有 Ant 页仅限必要的共用主题、浮层及样式接线或 Element 字样清理。 |
> > | C · 采集／班次／系统 | `src/app/acquisition-data/views/realtime/index.vue`、`src/app/acquisition-data/views/history/index.vue`、`src/app/acquisition-data/views/history/HistoryDetailDialog.vue`、`src/app/acquisition-data/views/sources/index.vue`、`src/app/auxiliary/views/shift/index.vue`、`src/app/system/views/user/index.vue`。 |
> > | D · 设备与过程共享 | `src/app/equipment/components/observations/RecordList.vue`、`src/app/equipment/views/observations/cards.vue`、`src/app/equipment/views/observations/admin.vue`、`src/app/monitor/components/observations/CurveChart.vue`、`src/app/monitor/views/observations/curves.vue`、`src/app/monitor/views/observations/admin.vue`。保留包装页传参和图表原义。 |
> > | D · 能耗页面和工作区 | `src/app/energy/views/admin.vue`、`src/app/energy/views/consumption.vue`、`src/app/energy/views/price.vue`、`src/app/energy/components/EnergyAdmin.vue`、`src/app/energy/components/EnergyCurveGroups.vue`、`src/app/energy/components/EnergyCurveStatus.vue`、`src/app/energy/components/EnergyMeters.vue`、`src/app/energy/components/EnergyPriceItems.vue`、`src/app/energy/components/EnergySamplingGroups.vue`、`src/app/energy/components/EnergyWriteSources.vue`。 |
> > | E · 停用 Demo／Dashboard 残余 UI | `src/app/aiis_demo/views/example/index.vue`、`src/app/dashboard/views/home/index.vue`、`src/app/dashboard/components/ProductionStatus.vue`、`src/app/dashboard/components/ProductionTrendChart.vue`、`src/app/dashboard/components/QuickLinks.vue`、`src/app/dashboard/components/RecentPlans.vue`、`src/app/dashboard/components/StatCards.vue`、`src/app/dashboard/components/TemperatureTrendChart.vue`。仅旧 UI、图标及样式，保留离线 Demo 示例边界。 |
> > | E · 退役实绩／旧计划残余 UI | `src/app/performance/views/efficiency/index.vue`、`src/app/performance/views/print/index.vue`、`src/app/performance/views/split/index.vue`、`src/app/performance/components/AllocationEditor.vue`、`src/app/performance/components/LineageAuditSummary.vue`、`src/app/performance/components/PerformancePlanLinkDialog.vue`、`src/app/performance/components/PerformanceSourcePicker.vue`、`src/app/performance/components/PrintPreviewDialog.vue`、`src/app/performance/components/PrintSettingsPanel.vue`、`src/app/performance/components/SplitMergeActionDialog.vue`、`src/app/performance/components/TransformModeTabs.vue`、`src/app/plan/components/PlanFormDialog.vue`、`src/app/plan/components/PlanPriorityTag.vue`、`src/app/plan/components/PlanStatusTag.vue`、`src/app/plan/components/TaskConfigDialog.vue`。仅旧 UI、图标及样式。 |
> > | E · 包和运行拆分 | `package.json`、`pnpm-lock.yaml`、`vite.config.js`。只作 R05 所列收口，保留现行代理、环境与演示开关规则。 |
> > | E · 双语设计、手册及索引 | `DESIGN.md`、`DESIGN.zh-CN.md`、`README.md`、`README.zh-CN.md`、`src/app/README.md`、`src/app/README.zh-CN.md`、仓库根 `AGENTS.md`、仓库根 `CODE_INDEX.md`。只作 R06 同步。 |
> >
> > 以下可选双语文件限已触达控件必要的提示、校验反馈和可访问名称。保留业务字典、现有翻译和 Registry 标题键。使用现有通用文案即可满足时沿用原键。
> >
> > | 归属 | 精确 locale 路径 |
> > | --- | --- |
> > | 根、登录和认证壳 | `src/locales/en-US/common.json`、`src/locales/zh-CN/common.json`、`src/locales/en-US/login.json`、`src/locales/zh-CN/login.json`、`src/app/system/locales/user.en-US.json`、`src/app/system/locales/user.zh-CN.json`。 |
> > | 计划、实绩、维保、质量 | `src/app/plan/locales/en-US.json`、`src/app/plan/locales/zh-CN.json`、`src/app/performance/locales/en-US.json`、`src/app/performance/locales/zh-CN.json`、`src/app/maintenance/locales/en-US.json`、`src/app/maintenance/locales/zh-CN.json`、`src/app/quality/locales/en-US.json`、`src/app/quality/locales/zh-CN.json`。 |
> > | 采集、班次、系统 | `src/app/acquisition-data/locales/en-US.json`、`src/app/acquisition-data/locales/zh-CN.json`、`src/app/auxiliary/locales/en-US.json`、`src/app/auxiliary/locales/zh-CN.json`、`src/app/system/locales/en-US.json`、`src/app/system/locales/zh-CN.json`。 |
> > | 设备、过程、能耗 | `src/app/equipment/locales/en-US.json`、`src/app/equipment/locales/zh-CN.json`、`src/app/monitor/locales/en-US.json`、`src/app/monitor/locales/zh-CN.json`、`src/app/energy/locales/en-US.json`、`src/app/energy/locales/zh-CN.json`。 |
> >
> > 既有测试的精确范围如下。ARCH-FE-011 r1 曾因源码夹具不处理 Ant 默认／具名混合导入和旧遮罩、固定列属性而出现 3 失败，r2 已修复。对应批次在改原语时运行聚焦用例。依据锁定版实际 API 适配夹具的导入映射、组件替身、模板绑定和事件，保留业务测试、失败路径和断言强度。 [既有阻塞与修订](../ARCH-FE-011-pw-ant-design-vue-phased-migration/tasks.md#r1-暂停记录)
> >
> > | 现有测试文件 | 可调整的库相关耦合 |
> > | --- | --- |
> > | `tests/module-registry/generic-task.test.mjs` | `TaskPage`、共享字段／编辑器脚本解析与 UI 替身，旧 `el-dialog`、`before-close`、关闭事件断言改为实际的 Ant 契约。保留草稿、并发、保留字段、选择与删除保护。 |
> > | `tests/module-registry/quality-results.test.mjs` | 已迁移质量结果及本地字段夹具的库、共享桥和视图绑定，只有出现实际变化才适配。保留业务请求、动态列、链接、数值、弹窗取消和错误草稿等现有场景。 |
> > | `tests/module-registry/acquisition-data.test.mjs` | 历史与来源脚本替身、旧列和操作列断言、确认机制和反馈。保留数据边界、查询、接管和删除条件。 |
> > | `tests/module-registry/shift-rule-empty-state.test.mjs` | 改 Ant／通知依赖替身和 UI 绑定，保留无规则与已存在规则的 GET、空态和动作保护。 |
> > | `tests/module-registry/equipment-observation-columns.test.mjs` | 记录、设备、过程和能耗组件的脚本解析与现有导入替身，适配表格、浮层、表单和选项绑定，保留字段、时间、图表、精度及数据安全断言。 |
> > | `tests/module-registry/energy-sampling-groups.test.mjs` | 旧 radio、固定列、遮罩语法及按钮宽度接线，保留工作区顺序、默认项、原权限、稳定键、编辑限制与校验。 |
> > | `tests/module-registry/energy-curve-groups.test.mjs` | 改旧遮罩参数及工具区、弹窗绑定，保留启用过滤、当前项回显、列宽和配置语义。 |
> > | `tests/module-registry/energy-write-sources.test.mjs` | 改工作区原语及条件渲染断言。保留导航、权限、facade method/path/query 和反馈约束。 |
> > | `tests/module-registry/price-page.test.mjs` | 旧消息、列与遮罩替身／断言，保留分组、现价、按日历史、小时录入及请求结果。 |
> >
> > 只读复核的关键路径包括 Router、Registry 和其 manifest／locale 装配逻辑、各 `manifest.js`、`src/config/permissions.js`、`src/config/pageAccess.js`、`src/locales/index.js`、各模块 API facade 和 mock、`src/store/user.js`、`src/store/theme.js`、`src/utils/tableColumnWidths.js`、公开业务时间工具、`src/config/brand.js`、`src/config/brandOptions.js`、`src/components/FullscreenToggle.vue`、`src/components/LangSwitch.vue`、`src/components/shell/HeaderUtilityCapsule.vue`、`src/components/shell/loginTopbarTransition.js`、`src/components/shell/BrandLogo.vue`、Registry／权限 checker 和其余模块测试。无旧控件的路由包装页、`pnpm-workspace.yaml`、Docker/Nginx 入口及环境文件只读。Development、Verification 各自后续写入本 bundle 的角色文档。协调者只同步 `platform-world/PLAN.md`、`platform-world/PLAN.zh-CN.md`、`platform-world/plans/README.md`、`platform-world/plans/README.zh-CN.md` 的本任务索引行。
> >
> > 排除项包括后端、数据库迁移与历史数据、真实数据写入、现场设备、AW／CU、AIW、PW TypeScript、消费项目、共享 skill 和模板、Registry 合同与授权策略重写、新页面功能、发布、部署、Git 提交／推送以及启动或切换 Docker。现场、生产和真实设备验证各归对应授权范围。
> >
> > ## 4. 候选交付及独立验收
> >
> > `r1` 如获明确批准，Development 建立专用 Git worktree。建议逻辑名称 `arch-fe-012-r1`，在 Codex worktree 管理目录下由工具记录实际路径，预期形态 `/Users/jason/.codex/worktrees/<name>/aiis-ics-arch`。若平台支持 worktree 附加，用实际隔离 worktree 关联执行会话。创建时先核对正常工具权限。保存正式工作树当前 HEAD、暂存快照和必要文件的缺失／存在状态及 SHA-256，基线取完整当前 PW JavaScript 源码、依赖、测试和此任务触达的根文档，纳入已验收而未提交文件，保留基线副本。另记录其他任务已存在的改动（含 AW）并保护其字节与暂存状态。隔离 worktree 以该当前源码为改前底本，忽略私有环境配置、已有依赖、缓存和 dist。区分原工作树快照与 ARCH-FE-012 自身差异，候选各批的技术改动均在隔离 worktree 内。有共用旧组件消费者时，在全部切换前维持候选批次可构建。每批先运行对应已有测试、构建和受影响页面的回环检查，记录各路由和共享消费者的结果，再进入下一批。最后一个批次完成全量构建和回归后一次性交接集成候选。
> >
> > 基线、合成环境、补丁、报告、浏览器临时程序、数据及产物放在正式仓库根下 `.local/ARCH-FE-012/`，按 Revision／角色标记所属。按项目锁定 Node 22 和 `pnpm@11.11.0`。在隔离环境以可重置的回环 HTTP 合成夹具接现行真实请求入口，设置 `VITE_FRONTEND_MOCK_ENABLED=false`、有效的隔离角色数组和本地 `/api/v1`，阻止碰触真实 API。使用同一套夹具、浏览器条件、可识别的角色和测试数据对比现行基线。独立 Verification 以 fresh context 重建并核验精确指纹，覆盖下表；Development 自检保留每批命令、结果和相应场景。候选预览由实际构建产物和已核验的回环服务提供。
> >
> > | 验收项 | 独立 Verification 对验收前的集成候选执行 |
> > | --- | --- |
> > | AC01 · 基线、范围和可重建性 | 核对当前正式来源及三个前置验收版本，比较候选前后 SHA-256 和完整文件清单，验证候选验收前正式产品文件没有本任务差异。冻结安装，运行 `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build --manifest` 和任务范围 `git diff --check`，记录结果。复跑全部测试，保留原用例和覆盖。此前 134 项是参照，实际基线重新实测并解释计数差异。独立构建、角色配置、运行版本及访问路径可复现。 |
> > | AC02 · 依赖和编译闭包 | 检查冻结的 importer、锁解析图和实际安装依赖，确认两项 Element Plus 依赖均已清退。扫描 `src`、构建入口、样式、测试替身和 dist 的 Element Plus 包、运行符号、指令、CSS class／token 和旧 chunk，逐项归因。检查 Vite manifest 中可达路由及 Demo 实际构建的懒加载模块，确认禁用和已退役入口没有误装配或放宽权限。未装配的旧 UI 用 SFC 语法编译和控件导入检查，既有取消的 facade 导出单列为历史约束。记录对比 JS/CSS 资源、gzip 以及浏览器冷开网络与控制台。核对请求和图表可用且无意外业务加载。 |
> > | AC03 · 路由、权限和壳 | 对每条 34 Registry 路由记录 route/name/pageId、初次入口或独立直达、重载和预期页面／重定向。核对 10 组菜单、面包屑、别名与默认落点、登录及未知 URL 的当前回退。访客、管理员、准入主管、权限更少的操作员和无授权角色分别核对可见范围。逐组验证明确允许和拒绝的直达链接，拒绝时无该页业务请求；系统、采集来源、观测／能源配置等管理员工作区覆盖负例。核对真实浏览器登录、退出、token、错误分流和资料／改密的合成 HTTP 契约。对照 ARCH-FE-010 实测壳、窗口尺寸、导航悬停、键盘、触屏、用户菜单和胶囊位移。默认及 `true` 的生产构建与 preview 验证演示缺席，开发 `true` 验证仅预填。 |
> > | AC04 · 浏览器布局和浮层 | 所有可达业务路由用实际构建页面检查可加载、有业务内容以及无控制台或模板解析错误；每个页面共享家族在桌面 `1440 × 900` 和横屏 `1024 × 768` 各覆盖中文／英文及浅／深主题。对不同字段／状态导致的专用页面单独验证其差异。额外保留 390 px 登录窄屏检查。每组保存可定位截图或 DOM 量测，检查现有壳和布局、查询／重置、弹性表、右固定列、空表和分页、工具焦点与图标对比，真实按键及触屏验证 Tooltip／Popover、Select、DatePicker、Modal、全屏权限反馈。抽查登录前后主题、长字段和弹窗长正文，覆盖遮罩、取消、最上层 Escape、焦点返回、正文滚动、切页及浮层销毁。 |
> > | AC05 · Plan／Performance／质量／维保 | 以改前和候选的 HTTP 记录比较计划、实绩、共享／本地字段、质量、三类维保的读取、过滤、详情、校验和可达写入。覆盖计划／实绩动态字段、部分编辑和数字精度、跨页选中与未保存草稿、删除保护。覆盖质量结果的上海筛选、链接、显式空值和有变更字段，维保各 `recordType` 原样提交包含未展示、停用定义的完整集合。失败、重复提交、迟到响应、切页以及权限拒绝一并核验。重跑两处已验收页面的长表头、浮层、分页及旧列宽偏好。 |
> > | AC06 · 采集／班次／系统／设备／过程／能耗 | 比较采集实时、历史、来源的授权、筛选、分页、复制、详情及确认维护，班次空规则与更新，用户查询、角色和授权 CRUD。比较设备卡片、共享观测记录、过程和能耗图表、数据源／表计选项、读数与时间轴、检查和管理工作区全部现有写入动作。单价覆盖启用项目、按时读取、合成录价、历史和详情。加载、空、4xx／5xx、恢复、竞态、失效和有效本机偏好、列宽重置作用范围及页面的关键事件需有对应测试或浏览器记录；可关闭的确认弹窗遮罩只取消，关闭或无授权无写请求。 |
> > | AC07 · 时间、分页、编辑和追踪 | 外区浏览器（例如 `America/Los_Angeles`）与上海时区对照日期跨天、起止边界、清空和精度，记录真实请求中的原单位与 `+08:00` 语义。每种实际服务端、客户端分页验证档位、空列表、尾页修正和每次切换请求次数。逐个写操作记录夹具 endpoint、method、成功和失败 body、禁止路径无请求及候选与基线的相容证明。若测试仅执行合成 API，明确结果的环境。 |
> > | AC08 · 文档、回退、验收入口 | 核对设计双语相符、链接可达、未扩写历史与其他任务。用隔离基线副本试演任务补丁逆向，只回到当前验收的旧库混用基线，比较范围内改前字节和原先缺失路径，复跑冻结安装、全套模块测试和基线构建，再抽查登录、两处 Ant 页面及代表性旧业务页面。交接出示同一独立 QA 通过的候选 URL、合成角色／密码、首页和分组入口、数据条件、操作说明、提交依据 SHA-256、已知限制及资源归属，供一次人工验收。 |
> >
> > ## 5. 正式整合与交付检查
> >
> > 仅在 Human Owner 明确最终验收精确 `ARCH-FE-012 r1` 候选及其验证指纹后，Development 将隔离工作树中相对冻结基线的本任务补丁应用到正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`。应用前核对候选补丁和基线 SHA-256、任务路径白名单、正式路径当前字节及并行改动；允许仍有无关改动，逐项保护已有未提交、未跟踪和已暂存内容。仅应用已验收差异，采用针对任务补丁的检查与应用。路径冲突或内容偏离导致无法证明原样采用时，保留候选、补丁和证据，暂停受影响的整合。影响验收对象的差异须重新交接和核验，改变范围或风险时提交新 Revision。保留正式源码合入前本任务基线用于精确回退。
> >
> > 正式复验从**正式** `platform-world/frontend-javascript/` 执行，按下表记录实际命令、结果和限制。使用既有 `.env` 文件的正常解析入口做配置检查，保持原文件字节。合成 API 验证以受控进程级变量覆盖目标和角色配置。记录读取来源、覆盖键名和结果，省去实际私有设置及凭据。
> >
> > | 复验 | 合入后检查 |
> > | --- | --- |
> > | 源码与安装 | 比对每个任务路径的候选指纹、无关改动、暂存状态及环境文件。正式目录执行 `pnpm install --frozen-lockfile`、模块与两模式权限检验、完整现有模块测试，核对安装锁和两项旧库退役结果。 |
> > | 实际 Vite dev | 使用正式目录的 `vite.config.js`，本地回环空闲端口及 `strictPort`，记录进程与工作目录。检查实际 Vite transform、依赖解析、懒加载、API 代理和控制台，必要时为复验进程使用本任务独立 Vite 缓存。用同一夹具在浏览器核对登录、角色导航和每个迁移组的代表入口。分别打开 `/maintenance/fields`、`/quality/list`，核对已验收的渲染、工具行和分页、浮层与业务请求。 |
> > | 生产构建和预览 | 从正式目录运行 `pnpm build --manifest`，输出到任务专属位置，保留已有 dist。核对正式候选依赖及资源图，用同一回环夹具实际打开构建产物，验证登录、两处既有 Ant 页面和代表业务入口。需要比较产物字节时沿用独立候选的相同构建变量。 |
> >
> > 正式操作前检查端口、进程归属及是否共享依赖和缓存。`5190` 若为使用者进程，保持该进程，报告另行挑选的专用回环端口。仅在已有明确授权且确认进程归属时切换。若在用进程确有依赖冲突，先采用可保持该进程的受支持方法，仍无法运行正式目录冻结检查时记录阻塞和需要处理的具体资源。正式 dev 验证中的写入均留在合成夹具。
> >
> > 以上是既有候选验收后的同源整合和复验，无需为原样整合重复进行人工全量验收。发生安装、构建或运行失败时先诊断并重跑允许的修复步骤。无法证明一致或恢复运行时，报告已验收的候选和正式整合／可用性实际状态，保留补丁与基线。需要回退时，在隔离副本先检查反向补丁，获适用授权后只逆转此次正式应用的差异，核对并行改动保护和恢复后的正式入口。禁止全树重置、从 HEAD 覆盖当前目录、引入一套旧库长期兼容层，也禁止用新依赖安装结果推断其他工作树运行状态。
> >
> > 最终交接分别记录候选最终验收、正式工作树整合、正式工作树开发与生产构建复验、目标本机链接是否可用及限制。保留候选工作树、预览和可靠复现方法，直至正式整合及复验完成、证据持久保存且相关审阅完成。依据归属定向停止本任务进程，记录仍保留的路径、理由和清理条件。worktree 的移除遵循当前归属、未合并改动和工作树管理授权。
> >
> > ## 6. 风险、交接和批准记录
> >
> > | 风险 | 控制与判定 |
> > | --- | --- |
> > | 当前工作树包含已验收但未提交的前序源码 | 隔离基线取当前工作树。给出基线指纹、候选差异和正式整合核对；已有 AW、其他文档及任务资源归原任务。 |
> > | Element 全局样式／图标退役造成隐式残留 | 结合源引用、冻结依赖、Vite manifest、浏览器控制台和实际请求，候选收口前逐模块关闭残余。保持非组件库的 PW 共享主题、图表与壳层行为。 |
> > | 组件事件、表格列、数字与日期模型改变已有业务 | 旧源码对照现有夹具与合成请求，聚焦测试按批提前运行。无关 API、业务、权限测试按原约定运行。 |
> > | 邻页浮层、触屏及窄容器出现裁切或焦点遗漏 | 用主题、视口、语言矩阵与真实键盘／触屏模拟核验共享消费者。回归 ARCH-FE-011 r1 的夹具失败和 r2 QA1 的长表头失败路径。 |
> > | 旧 registry 入口与退役 SFC 的历史 API 分离 | 对照改前路由闭包、正常构建与源编译两种证据，迁移剩余 UI 依赖，保持未注册入口和样例现状。 |
> > | 正式目录、Vite 缓存或用户 dev 进程状态不同 | 保存验收候选及本任务基线。使用正式目录冻结安装、实际配置、独立端口和真实 Vite transform 复验，记录进程归属与端口。 |
> >
> > - **Human Owner → Development**。2026-12-07（Asia/Shanghai），Human Owner 明确批准 `ARCH-FE-012 r1` 范围，可按第 3 至 5 节推进。批准原话如下。
> >
> >   > 我批准 ARCH-FE-012 r1 的精确范围、AC01 至 AC08，以及一次验收后再合入正式 JS 工作树的顺序，按 STD 推进。
> > - **Development → fresh-context Verification**。使用 `frontend-ui`，按实际触达使用 `i18n-workflow`、`backend-arch` 的现有接口消费边界及 `code-document-indexer`。提交精确 spec、候选路径、基线来源、相对补丁与指纹、批次证据、冻结安装、夹具、回退、预览链接、未关闭问题及临时资源到 `tasks.md`。验收前的正式索引继续反映实际阶段。
> > - **Verification → Human Owner**。通过 `fork_turns="none"` 的命名角色独立复核，记录 `checklist.md` 的候选身份、AC01–AC08、复现条件与 verdict。`qa_passed` 后交 Human Owner 一次验收整个候选。失败返 Development 再交 fresh-context Verification，涉及 Revision 变更返回 PM。
> > - **Human Owner → 正式整合**。用户明确验收独立通过的该候选后才执行第 5 节。核对完正式结果，由协调者维护任务行和交付状态。长时间自主执行窗口及任务资源收尾按 canonical workflow 执行。
> >
> > | Revision | 范围与状态 |
> > | --- | --- |
> > | r1（2026-12-07） | 固定单一组件库范围、候选隔离、一次最终验收与其后的整合复验。Human Owner 已批准精确范围，交 Development。 |
> > ````
>
> </details>
> `````

</details>
``````
<!-- END ARCH-FE-012 r3 exact UTF-8 -->

</details>

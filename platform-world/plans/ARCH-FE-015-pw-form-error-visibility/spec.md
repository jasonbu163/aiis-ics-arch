Task ID: ARCH-FE-015
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r2，交协调者安排 Development 按第 3 节及 AC01–AC07 恢复实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW 已有可滚动保存表单的失败可见性与定位
Owner: Platform World JavaScript 前端
Acceptance Chain Reference: Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-FE-012 r4, ARCH-FE-014 r2, ARCH-SCHEDULING-001（隔离候选现象参考）, FUI 后续独立立项

# PW 表单保存失败提示与定位

## 1. 目标和基线

用户从长表单或可滚动弹窗的页脚提交后，能就地看到保存失败，知道需要修正哪个字段、动态行或分组，并可直接定位。无明确字段归属的 API 失败保留在当前表单页脚，显示已有业务语义允许的后续操作。现有 PW JavaScript、Ant Design Vue 4.2.6、弹窗结构、用词、权限、校验规则、请求和保存语义作为实施基线。

静态盘点取正式 `main` 工作树，HEAD `545f008615558b08d7e686dad4d96f2da3da7507`，包括读取时已有的未提交源码。任务编号在根与 PW 现有任务目录和索引中核对。依据 [PW 界面约定](../../frontend-javascript/README.zh-CN.md#pw-界面约定)、[共享业务弹窗与反馈状态](../../../.codex/skills/frontend-ui/DESIGN.zh-CN.md#业务弹窗与反馈状态)和 [Ant Modal 接线](../../../.codex/skills/frontend-ui/FRAMEWORK.md#157-弹窗结构)。共享设计已有保留输入、在字段或动作旁反馈和正文独立滚动的要求。本任务把首错行为和页脚导航落到以下具体用户入口。

触发报告来自隔离排班候选。夜班生产目标为空，用户在底部点保存，顶部错误离开视野且没有班次名。正式 `/auxiliary/shift` 当前规则表单只编辑规则、班次时间等既有字段，保存接口的失败路径为全局通知。隔离案例仅用于说明问题，正式源码和候选分别取证。见[正式排班规则编辑](../../frontend-javascript/src/app/auxiliary/views/shift/index.vue#L197)。

## 2. 正式源码盘点

基于 `platform-world/frontend-javascript/src` 的 manifests、router、活动壳层、业务 Vue 与共享组件，按已注册路由、实际 import、保存入口、校验和请求失败处理追踪。扫描覆盖 12 个 manifest，其中 10 个启用、34 条模块路由，另查认证与主壳 `login`、个人资料及改密。枚举 31 个在用的保存表单或编辑工作区模式。共用同一实现和反馈路径的路由、新建／编辑、晚加载的动态行不重复计数。模板和字段形态各异的模式分开记，即使共用宿主和保存函数。查询、查看、认证提交、删除确认、直接行开关、打印、非在用旧组件和禁用模块不计入保存表单分母。源码锚点对应盘点时工作树，后续验证应记录实际候选位置。

### 源码证实有反馈缺口，8 / 31

以下结论为源码所确认的反馈位置或缺失。协调会话的浏览器实测见本节末尾，按表单实现去重，维保的三个路由仍计为一个共用表单模式。

| 文件／活动页面／表单 | 源码证据与隔离复验入口 |
| --- | --- |
| [QualityList.vue](../../frontend-javascript/src/app/quality/views/results/QualityList.vue#L131) · `/quality/list` · 新建／编辑结果 | 独立正文顶部 `detailError` 同时接本地任务号、目标、具体数字／链接和保存失败（[提交](../../frontend-javascript/src/app/quality/views/results/QualityList.vue#L561)），动态值错误仅有通用提示。用长动态字段夹具，分别留空／写错任务号、填坏数字及链接，滚到底部保存。合法草稿下再注入 API 失败。 |
| [quality/local-fields/index.vue](../../frontend-javascript/src/app/quality/views/local-fields/index.vue#L54) · `/quality/local-fields` · 新建／编辑字段 | 键不合法、中／英文名为空、重名和 API 失败共用正文顶部 `saveError`（[提交](../../frontend-javascript/src/app/quality/views/local-fields/index.vue#L192)）。窄视口下留空其中一种语言名称、录入重复字段键，另复验版本冲突及未知提交结果的原重载／审查入口。 |
| [RecordsPage.vue](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue#L88) · `/auxiliary/stop`、`/maintenance/faults`、`/maintenance/log` · 记录新建／编辑／完成 | 共用正文顶部 `dialogError`，固定／新增必填扩展字段、时间格式／先后顺序和 API 错误走同一消息区（[校验与提交](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue#L338)）。夹具分别制造必填扩展项缺失、停机结束早于开始、故障恢复早于发生，并检查保养完成模式。 |
| [EnergyCurveGroups.vue](../../frontend-javascript/src/app/energy/components/EnergyCurveGroups.vue#L74) · `/energy/observations/admin` 曲线配置 · 新建／编辑 | 正文顶部 `formIssue` 接收基础字段、标题、动态指标组校验和 API 错误（[提交](../../frontend-javascript/src/app/energy/components/EnergyCurveGroups.vue#L313)）。填充多行指标，复验标题均空、重复指标、无启用指标、指标不兼容及已定义 API 错误。 |
| [EnergySamplingGroups.vue](../../frontend-javascript/src/app/energy/components/EnergySamplingGroups.vue#L48) · 同页采样组 · 新建／编辑 | 保存已有合法性 gate，超长或提交失败仅在正文开头显示（[合法性](../../frontend-javascript/src/app/energy/components/EnergySamplingGroups.vue#L119)、[提交](../../frontend-javascript/src/app/energy/components/EnergySamplingGroups.vue#L160)）。用超过既有限制的字段键／中英文名称，然后改为合法值并注入配置冲突。 |
| [EnergyAdmin.vue 指标](../../frontend-javascript/src/app/energy/components/EnergyAdmin.vue#L108) · 同页指标配置 · 新建／编辑 | 页面保存失败分支设置背板 `failed`，沿用列表加载失败提示（[背板](../../frontend-javascript/src/app/energy/components/EnergyAdmin.vue#L49)、[保存](../../frontend-javascript/src/app/energy/components/EnergyAdmin.vue#L429)）。[共享请求](../../frontend-javascript/src/utils/request.js#L98)还可能弹短时通知。复验新增已有必选条件以及合法草稿遇到 API 拒绝，提示留在弹窗。 |
| [EnergyAdmin.vue 样本](../../frontend-javascript/src/app/energy/components/EnergyAdmin.vue#L201) · `/energy/observations/data` · 备注／复核 | 共用背板 `failed` 与短时通知路径。样本弹窗含只读详情和末尾编辑区，从底部修改备注或复核后注入拒绝，独立于指标配置验证。 |
| [RecordList.vue 列设置](../../frontend-javascript/src/app/equipment/components/observations/RecordList.vue#L70) · `/equipment/observations/data`、`/monitor/observations/data` · 批量列设置 | 表格上方 `columnSaveFailures` 只给出失败键，无法从页脚直达筛选外或其他页的失败行（[保存循环](../../frontend-javascript/src/app/equipment/components/observations/RecordList.vue#L321)）。跨页编辑至少两行，拦截一项成功一项失败，保持成功结果和失败草稿，定位后只重试失败。 |

### 已有合规局部行为，4 / 31

| 文件／入口 | 已有行为与结论 |
| --- | --- |
| [FieldsPage.vue](../../frontend-javascript/src/app/maintenance/views/FieldsPage.vue#L323) · `/maintenance/fields` · 三工作区共用字段新建／编辑 | 已在本地校验后聚焦第一个可定位控件。正文顶部仍仅显示通用 `invalidField` 或 `saveFailed`。浏览器是否无多余跳动待核对，r1 补字段文字、可见性和页脚并保留首错定位。 |
| [TaskPage.vue](../../frontend-javascript/src/app/plan/components/TaskPage.vue#L429) · `/plan/list`、`/performance/list` · 任务备注 | 已有局部失败提示及 `scrollIntoView({ block: 'nearest' })`。作为在用回归样本。 |
| [共享／本地字段单项编辑](../../frontend-javascript/src/app/plan/views/shared-fields/index.vue#L254) · `/plan/shared-fields`、`/plan/local-fields` 及实绩对应路由 | 单项错误会 nearest 滚到弹窗提示，结构化错误可附字段身份，已有冲突对账入口。保留该处理。批量分支另计。 |
| [采集来源编辑](../../frontend-javascript/src/app/acquisition-data/views/sources/index.vue#L75) · `/acquisition-data/sources` | 保留现有正文末尾错误区及 API 冲突、未知结果的分流。极矮视口和嵌套确认后实际可见性留浏览器复查。 |

### 需要浏览器复现或单独定范围，19 / 31

以下在用表单有通知、禁用 gate、不同的正文布局或局部提示。此处只报告源码路径，尚未独立复现「保存失败无法看见或定位」，r1 不写入。若确认新缺口，记录路径、视口、触发和实际反馈，交 PM 和 Human Owner 决定扩围或另立任务。

| 数量 | 页面、代码与待查表现 |
| --- | --- |
| 1 | [计划／实绩字段批量编辑](../../frontend-javascript/src/app/plan/views/shared-fields/index.vue#L89)已有同窗错误和对账。`nearest` 适用于单项编辑，批量分支需检查增加／筛选行后反馈是否仍可见。 |
| 4 | 能耗 [电表](../../frontend-javascript/src/app/energy/components/EnergyMeters.vue#L163)、[写入来源](../../frontend-javascript/src/app/energy/components/EnergyWriteSources.vue#L184)、[价目项](../../frontend-javascript/src/app/energy/components/EnergyPriceItems.vue#L168)及 [电价维护](../../frontend-javascript/src/app/energy/views/price.vue#L303)。检查全局通知、禁用原因和嵌套确认在最短支持视口的实际覆盖。 |
| 6 | 设备 [记录备注／复核](../../frontend-javascript/src/app/equipment/components/observations/RecordList.vue#L414)依赖共享请求提示，以及 `/equipment/observations/admin` [指标组、指标、槽位、观察卡、写入来源](../../frontend-javascript/src/app/equipment/views/observations/admin.vue#L133) 5 个独立模式。检查被弹窗遮挡、通知消失和动态卡片行的定位。 |
| 1 | `/monitor/observations/admin` [监控曲线配置](../../frontend-javascript/src/app/monitor/views/observations/admin.vue#L178)依赖共享请求反馈，需核对长指标区下保存失败。 |
| 3 | `/auxiliary/shift` [班组、日排班、规则](../../frontend-javascript/src/app/auxiliary/views/shift/index.vue#L140)采用不同的 Form 校验和全局通知路径，需以正式已有字段和 Mock 失败复验。 |
| 2 | `/system/user` [用户编辑、重置密码](../../frontend-javascript/src/app/system/views/user/index.vue#L104)，已有 Ant 局部规则与服务失败通知，检查较矮视口。 |
| 2 | 主壳 [个人资料、改密](../../frontend-javascript/src/layouts/MainLayout.vue#L140)，已有 Ant 局部规则与服务失败通知。登录另查 [认证入口](../../frontend-javascript/src/pages/login/index.vue#L29)，本次分母只计编辑保存。 |

### 协调会话浏览器实测

正式 dev 5190，Chrome，中文、亮色。测试拦截全部 API。三个维保记录路由的夹具各临时提供 24 个 `editableOnWeb` 动态文本字段。打开新增空表单，滚到底部再点击保存。下表为错误底边高出弹窗正文可视区顶部的距离，单位为 CSS px。数值为正时，错误完全位于正文可视区上方。

| 路由及触发条件 | 1024×768 | 1440×900 | 反馈和提交后焦点 |
| --- | ---: | ---: | --- |
| `/maintenance/faults`，新增空故障记录 | 602 | 470 | 「请填写必填字段」，焦点为 `BUTTON` |
| `/auxiliary/stop`，新增空停机记录 | 673 | 541 | 「请填写必填字段」，焦点为 `BUTTON` |
| `/maintenance/log`，新增空保养记录 | 673 | 541 | 「请填写必填字段」，焦点为 `BUTTON` |
| `/energy/observations/admin`，新增曲线组并添加 5 条空曲线 | 538 | 406 | 顶部错误离开视野，焦点为 `BUTTON` |
| `/energy/observations/admin`，新增曲线组且未添加曲线 | 138 | 未测 | 顶部错误离开视野，焦点为 `BUTTON` |

对照场景中，维保记录未加动态字段时，新增空表单的错误可见但未定位到字段。质量本地字段新增空表单亦能看到错误，未定位到字段。维保字段管理的本地校验失败后焦点为 `INPUT`，对应现有首错聚焦。以上是现行基线复现，r1 修复候选仍需独立 Verification 按 AC01–AC07 验证。

## 3. r2 精确写入范围

本修订的产品范围为 §2 的 8 项已证源码缺口及 `FieldsPage` 补齐，共 9 项。以下路径相对 `platform-world/frontend-javascript/`，同一路径内仅允许所列修改。与已批准 r1 相比，唯一新增写入是表末四个既有测试文件。

| 允许路径 | 写入边界 |
| --- | --- |
| `src/app/quality/views/results/QualityList.vue`、`src/app/quality/views/local-fields/index.vue`、`src/app/quality/components/QualityFieldForm.vue` | 结果与本地字段编辑的反馈、语义标记和定位。保留结果详情、字段定义、动态 Select、page popup host 和冲突审查。 |
| `src/app/maintenance/views/RecordsPage.vue`、`src/app/maintenance/views/FieldsPage.vue` | 记录编辑、保养完成、字段编辑的反馈和定位。记录删除、查看及字段配置的业务保存策略属于既有流程。 |
| `src/app/energy/components/EnergyCurveGroups.vue`、`src/app/energy/components/energyCurveGroups.js`、`src/app/energy/components/EnergySamplingGroups.vue`、`src/app/energy/components/EnergyAdmin.vue` | 既有校验问题定位所需线索、采样组 gate 的可见反馈、指标配置和样本两种保存失败反馈。保持 `curveIssue` 对其他调用者的判定和返回合同。 |
| `src/app/equipment/components/observations/RecordList.vue` | 仅列设置。已有列宽、本机偏好及记录详情备注／复核走既有流程。 |
| `src/components/common/PwFormErrorSummary.vue`、`src/components/common/usePwFormErrorFocus.js` | 允许新增按需采用的页脚摘要和聚焦工具。复用现有 Ant 表单、PW 按钮、主题及 popup。共享组件在上述入口显式接入，样式留在组件内。 |
| `src/app/{quality,maintenance,energy,equipment}/locales/{zh-CN,en-US}.json`、`src/locales/{zh-CN,en-US}/common.json` | 仅反馈文案及相关标签，优先复用已有键。共享文案使用实际全局 locale 文件，两语言按键和插值对称。 |
| `tests/module-registry/pw-form-save-feedback.test.mjs` | 可新增一个有明确回归目的的测试文件，覆盖容易出错的稳定标识、首错／可见时无滚动及失败状态。浏览器脚本、夹具和局部请求拦截保留在 `.local/ARCH-FE-015/`。 |
| `tests/module-registry/energy-curve-groups.test.mjs` | 将固定遮罩关闭表达式的断言改为等价或更强的交互约束。可取消时遮罩可关闭，保存等待期沿用原保存保护和 AC06。保留工作区接线、指标、列宽、端点和双语现有断言。 |
| `tests/module-registry/energy-sampling-groups.test.mjs` | 补实际 SFC 导入的测试依赖注入，按实际行为核对遮罩关闭、字段键及中英文名称的 Unicode 码点长度边界、输入保留和阻止非法保存。保留采样组、配置引用、请求、列表和双语现有断言。 |
| `tests/module-registry/equipment-observation-columns.test.mjs` | 补列设置和能耗管理实际 SFC 导入的测试依赖注入。适配保存与加载各自的反馈面，保留请求、列宽、列设置、分组和分页、并发淘汰、过期失败隔离及重试断言。 |
| `tests/module-registry/quality-results.test.mjs` | 补结果及本地字段实际 SFC 导入的测试依赖注入。把原来通过 `detailError` 检查的保存失败原因转向实际保存反馈，并保留详情加载失败与保存失败各自语义、草稿、冲突、请求字段、权限与结果处理的现有断言。 |

四个测试文件只补生产组件实际依赖的 harness 接线，以及把因原实现表达式或内部状态拆分而失效的断言改为等价或更强的语义断言。保留原有测试场景和业务覆盖。不得跳过、删减或放宽原有业务断言，且注入不得遮蔽被测的错误、请求或流程保护。Development 交接说明原断言与新断言的对应以及复跑结果，Verification 按原有 AC04、AC06、AC07 对照复核。

任务 bundle 的 `tasks.md` 和 `checklist.md` 由对应角色按 gate 创建。协调会话负责 PW 任务索引。共享 `pwFeedback`、请求客户端、资源配置、manifest、生产与 Mock 开关、全局主题、登录／主壳、其余表单、后端、合同、API facade／请求字段、校验和权限业务规则、排班隔离候选、其他在做任务及工作树差异均在写入范围之外。若实现确需超出精确路径，交 PM 修订并获取新批准。

## 4. 需求与验收

| ID | 独立 Verification 验收 |
| --- | --- |
| AC01 字段／分组就近反馈 | 每个已知前端校验阻塞项应在当前字段、动态行、关联字段组或相应动作旁显示具体原因。提示使用字段和适用的行、组、语言标签，区分两个同类型字段的错误。互相关联的规则（开始／结束时间、至少一个启用指标）按组指向能纠正的位置。修正后只移除已不适用的错误。若既有校验禁用保存，用户滚到页脚也能理解原因。校验规则、支持的输入和 payload 沿用正式实现。 |
| AC02 首错聚焦和最小滚动 | 当现有条件允许提交且提交后产生可定位阻塞，按当前显示顺序选择第一项，待 DOM 就绪后聚焦实际可编辑控件。分组聚焦可编辑控件或分组标题。首错、关联说明已在不被页眉／页脚遮挡的可见正文内时，正文与外层页面 scroll offset 不变。超出可见区时仅滚动当前弹窗正文所需距离。有条件渲染、分页或筛选时先恢复可操作落点，再聚焦。无有效目标时保留可读摘要和当前有效焦点。 |
| AC03 固定页脚汇总 | 表单保存动作附近显示失败小结，正文滚动时仍可见。可定位项为可点击、可键盘触发的语义控件，能把焦点移至对应字段或行。多个错误能逐一访问，长文、多条提示及窄视口下仍能操作保存／取消。列设置支持定位跨页及被筛选隐藏的失败行。必要时调整到能看到该行的筛选／页，仅为定位，保留所有未保存输入、其他选项和已成功更新的结果。表单级错误留文字说明及已有恢复动作。 |
| AC04 API 保存失败 | 用确切已支持的字段／行指示映射已知错误。无法可靠归属的冲突、未知响应、网络失败和其他拒绝留持久、可读的页脚反馈。保留当前弹窗和草稿，解除等待态，沿用页面原有的重试、版本冲突刷新或未知写入核对流程。区分保存失败与列表／详情加载失败。部分成功照既有规则确认已成功项，仅重试剩余修改。重复点击、关闭重开、切页或迟到响应不得污染后一份表单或重复提交。 |
| AC05 动态字段、双语与可访问性 | 覆盖动态行增加／删除／重排、条件字段显隐、文本／数字／链接／Select／日期／开关、字段语言及跨页定位。稳定字段／行标识与当前控件关联。错误以文本及可辨状态表达，并通过适用的 Ant 表单语义或 `aria-invalid`／`aria-describedby` 关联。页面可从键盘完成提交、读到反馈、激活汇总、更正和取消／回焦。提交反馈可由辅助技术获知，保持单一主要提示来源。中英文和明暗主题按实际界面检查，保留可见焦点，遵循减少动效设置。 |
| AC06 局部及旁路回归 | 按 §2 的 9 个纳入模式逐项记录首错已可见与不可见、API 失败、正常保存或成功重试。覆盖同实现的三种维保记录路由与两种设备记录列表。验证只读／查看、加载错误、保养完成、质量布尔下拉、维保字段类型下拉、能耗帮助、独立滚动、Escape／遮罩、保存期间关闭限制、原来冲突处理及成功后页面更新。复验 TaskPage 和共享／本地字段单项的既有 nearest 以及采集来源末尾提示。 |
| AC07 验证环境和交付 | 在独占的 `.local/ARCH-FE-015/` 以正式 JS 候选、仓库锁文件和隔离预览端口验证。使用已存在的前端 Mock 或最小浏览器请求拦截，保留真实 API 请求和响应形状及错误码，在证据中区分 frontend Mock 与拦截。使用项目推荐的 1440×900 与 1024×768 CSS px 视口，覆盖 `zh-CN`／`en-US`、明暗主题，并至少一个实际出现正文滚动的较矮视口。记录候选路径与指纹、启动命令、端口、登录／夹具前提、内外滚动和当前焦点、请求次数及浏览器结果。执行 `pnpm check:modules`、`pnpm test:modules`、`pnpm build` 和范围 diff 检查。正式构建验证显式设置 `VITE_FRONTEND_MOCK_ENABLED=false` 和 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`，确认无诊断 Mock 数据、测试夹具及快捷填充入口。 |

## 5. 并行工作和交付顺序

1. 待批准后，由 Development 按 `frontend-ui`、`i18n-workflow` 和 PW 现行 README 实施。先记录正式工作树 HEAD、已有差异和受并行任务修改的宿主文件。隔离候选取当时的正式 dev 基线，记录既有未提交修改中哪些被纳入，保留他人编辑。保留现有 5190、8000、3307 和其他运行服务、数据与手测，预览及失败注入只进独占候选。
2. Development 的 `developer_handoff` 按 AC01–AC07 交候选、文件差异、浏览器入口和证据。fresh-context Verification 从该精确候选独立测量，并确认 diff 边界。给 Human Owner 一套可访问隔离预览、每个入口实际数据前提和最短复验步骤。现行 dev 正在手测时避免改动导致 HMR 的正式源码。
3. Human Owner 确认独立 QA 通过的候选后，按正式工作树可用窗口一次定向整合。整合前复核基线和重叠差异。候选与正式树若有影响行为的差异，按同一验收矩阵补 fresh Verification。记录正式入口复验、目标环境可用性与最终验收，按项目规则保留证据和收尾。

风险集中在动态行的目标失效、弹窗嵌套滚动、响应晚到、设备列设置部分成功及并行工作树重叠。交接记录本任务独立 diff、实际候选指纹和合入前基线。如需回退，申请仅逆转本任务的反馈差异，按实际重叠文件逐条核对，将已保留的候选和快照用于比对。已有其他编辑及 API 保存结果按原归属管理。

## 6. 共享规范后续任务

本任务验证通过并形成可重复案例后，另起 FUI STD 并取得独立精确范围批准。候选授权面为 AIIS 源仓 `skills/frontend-ui/SKILL.md` 的适用条件、`FRAMEWORK.md` 的弹窗工程接线与验收，以及 `DESIGN.md`／`DESIGN.zh-CN.md` 的双语交互条款。仅在实际有项目特例时，由 PW 后续授权补双语前端 README 的项目约定或引用。共享任务以 PW 独立 QA 证据和适用条件为输入，排班案例可作对照，其隔离候选不作为共享实现。此草案未占用 FUI 编号，后续按 live catalog 核对。模板、应用推广和已验收旧版本的修改均需要独立批准。

## 7. 修订历史与 Human Owner 范围决定

### r1 批准及冻结

2026-12-14（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-FE-015 r1，按第 3 节和 AC01–AC07 实施。」批准前审阅稿 SHA-256 为 `4eba6273427b1bbd793849a272b2ab880127686deb2a3212b977a1c6399a121b`。[已批准 r1 原件](evidence/r1/spec.md)逐字节归档，SHA-256 为 `b39d2cee59abf5127b2fbc13564b01396f7524e4746bf233ec882e1f3fb5cd12`。查阅原件的相对链接时以本任务目录为基准。协调会话确认 r1 实施候选冻结于 `.local/ARCH-FE-015/source/`，尚未合入正式工作树。r1 的批准不包含下述测试写入。

### r2 修订依据与审阅

- r1 隔离候选 `pnpm test:modules` 的日志为 `.local/ARCH-FE-015/module-tests.log`，SHA-256 `597ea040f802c33fc9544c1823817832e30bdfd2a9e65da56803bf0fe4897888`。139 项中 124 通过、15 失败。12 项为 `compileScript` 执行测试时缺少新增依赖注入。3 项固定源码表达式命中遮罩绑定或采样组名称长度实现。现有测试还含对 `failed`／`detailError` 的检查。补齐注入后，依据原有业务语义验证保存与加载各自的反馈行为。
- `.local/ARCH-FE-015/baseline-tests.log` 的 SHA-256 为 `28e3f7d46aac05e17cac74ecbd77c17e6dd970e867178978b803cd83994b8382`。首次运行因 baseline 副本无法加载 Vue、Vite 等依赖，27 个测试运行条目中 17 通过、10 个测试文件装载失败。协调会话随后将 `.local/ARCH-FE-015/baseline/app/` 原样复制至 `.local/ARCH-FE-015/review/base-check/`，接入隔离的 `source/node_modules` 锁定依赖。排除 `node_modules` 后两个目录无差异。执行 `node --test tests/module-registry/*.test.mjs`，139 项全部通过。有效基线为 `.local/ARCH-FE-015/review/baseline-recheck.log`，SHA-256 `38df95dce4ed27404ef1a463563573671be9dfb9937a884ec9e3a38ad1a6e735`。r2 候选的测试结果待实施后记录。

### r2 精确范围批准

2026-12-14（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-FE-015 r2，仅新增第 3 节列出的四个现有测试文件，按原产品范围和 AC01–AC07 实施。」批准前审阅稿 SHA-256 为 `e0364a3de166ce39d616748f9dc61d89d2e7032b0c064e15af2afa423aeaca84`。PM 登记 `owner_approved`。

交协调者安排 Development 按 r2 恢复实施，沿用 r1 已有证据，并按第 5 节交 fresh-context Verification。PM 本轮仅登记本规格的批准与交接，无新临时资源。

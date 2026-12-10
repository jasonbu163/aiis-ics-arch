Task ID: ARCH-FE-013
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-FE-013 r1 精确范围，待 Development 按第 3 节与 AC01–AC06 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 将已确认的 PW 日期查询和侧栏修订整合至正式 JavaScript dev
Owner: Platform World JavaScript 前端
Acceptance Chain Reference: ARCH-FE-013 r1 范围批准 → Development 交接 → fresh-context Verification → Human Owner 最终验收
Depends On: ARCH-BE-014 r1
Related Task: ARCH-FE-012 r4

# PW 日期控件与侧栏正式整合

## 1. 目标与基线

将 Human Owner 已确认的 55408 界面修订一次整合到现有本地 `main` 工作树中的 [PW JavaScript 前端](../../frontend-javascript/README.zh-CN.md)，使用户从正式 Vite 入口 5190 使用闭区间日期筛选和已确认样式。交付限本地正式 dev。沿用 [ARCH-FE-012 r4 正式整合记录](../ARCH-FE-012-pw-ant-design-vue-complete-migration/tasks.md#2026-12-09--55408-正式合入与复验) 的在用基线，本任务单独审批和验收。

- 冻结 [55408](http://127.0.0.1:55408/login?preview=full) 的视觉和交互参考。候选源码位于 `.local/ARCH-FE-012/rev4/direct-inclusive-preview/source`，构建 manifest SHA-256 为 `c4c215bb4b2bad23fb4c13baad2f2a9724992ab731c0bcfe6443a12690f40043`。第 3 节 22 个候选映射文件的聚合 SHA-256 为 `388900f8b2c837835decd8ea3fcc792670ecc59dfe2a232ddac43669b61e08e7`。按前端根目录相对路径排序，连接每行「文件 SHA-256、两个空格、相对路径、LF」后计算聚合指纹。[资源记录](../../../.local/ARCH-FE-012/rev4/direct-inclusive-preview/resources.json) · [日期控件证据](../../../.local/ARCH-FE-012/rev4/direct-inclusive-preview/browser-date-copy-live.json) · [侧栏证据](../../../.local/ARCH-FE-012/rev4/direct-inclusive-preview/sidebar-live.json)。
- [ARCH-BE-014 r1](../ARCH-BE-014-pw-inclusive-time-ranges/checklist.md#human-owner-最终验收记录) 已由 Human Owner 最终验收。协调者预审在本机 8000 的实际 OpenAPI 看到四路 GET 声明布尔参数 `endInclusive`，默认 `false`。实际 5190 代理的采集历史只读请求返回 HTTP 200。该预审证明基线可达。本任务在正式整合后独立核验请求与页面。

## 2. 要求

**R01 · 正式查询语义。** 计划、实绩、任务质量和采集历史通过既有 facade 发相同的 GET，存在有效终点时显式序列化 `endInclusive=true`，省略终点时省略该开关。前端沿用上海时间和现有编码约定，组件显示到秒，终点代表所选的精确时刻。比较交给已验收后端，禁止通过终点加一秒、取整或客户端二次过滤模拟闭区间。计划、实绩、任务质量继续支持单端及无时间条件。采集历史的范围模式要求双端，允许同一时刻，跨度含恰好七天。倒序、仅填一端及超七天显示相应校验，清空后回到最近样本模式。保留 PLC／DB 条件、分页与既有 API 的最大 50 条最近样本限制。

| 页面 | 既有私有或 PW 读取路径 | 时间参数 |
| --- | --- | --- |
| `/plan/list` | `GET /api/v1/plans` | `createdFrom`、`createdTo` |
| `/performance/list` | `GET /api/v1/performances` | `createdFrom`、`createdTo` |
| `/quality/list` | `GET /api/v1/quality/results` | `createdFrom`、`createdTo` |
| `/acquisition-data/history` | `GET /api/v1/acquisition-data/history` | `from`、`to` |

**R02 · 日期和时间控件。** 将候选的 12 个范围控件及排班 3 组时段统一为「开始 — 结束」和 “Start — End”，保留实际含义明确的字段标题。保养日志使用「保养日期范围」和 “Maintenance date range”，按自然日包含结束日。排班、能耗单价、维保台账的 9 个单值控件按用途显示选择月份、日期或日期时间。单价的留空查最近一条及新增时留空使用服务端时间说明继续可见。能耗统计继续要求结束时间晚于开始时间。文案在对应 locale 中英配对。

**R03 · 侧栏右边线。** 从固定侧栏菜单到 Logo 下方贯穿一条由外层侧栏提供的 1 CSS px 边线。消除 Ant 根内联菜单的叠加内边线。覆盖固定和浮动状态，菜单继续独立滚动，固定侧栏 Logo 不随菜单滚动。

**R04 · 项目文档。** 同步 PW 双语 DESIGN 的时间控件及实际边界规则、计划／实绩双语用户手册中的创建时间筛选，供最终用户使用。核对文档、locale 和实际控件在术语、精度、单端、默认条件与边界上的一致性。已有 API 对省略开关的调用继续采用发布合同的默认语义。

## 3. 写入范围与正式整合

前端根目录为 `platform-world/frontend-javascript/`。下表花括号内逐项展开，合计 22 个已确认候选映射文件。

| 类别 | 前端根目录相对路径 |
| --- | --- |
| 项目设计 | `DESIGN.md`、`DESIGN.zh-CN.md` |
| 计划／实绩与任务质量 | `src/app/plan/components/TaskPage.vue`、`src/app/quality/views/results/QualityList.vue` |
| 采集历史 | `src/app/acquisition-data/views/history/index.vue`、`src/app/acquisition-data/locales/{en-US,zh-CN}.json` |
| 排班 | `src/app/auxiliary/views/shift/index.vue`、`src/app/auxiliary/locales/{en-US,zh-CN}.json` |
| 能耗 | `src/app/energy/views/{consumption,price}.vue`、`src/app/energy/locales/{en-US,zh-CN}.json` |
| 维保与观测 | `src/app/maintenance/views/RecordsPage.vue`、`src/app/maintenance/locales/{en-US,zh-CN}.json`、`src/app/equipment/components/observations/RecordList.vue`、`src/app/monitor/views/observations/curves.vue` |
| 侧栏与公共文案 | `src/layouts/MainLayout.vue`、`src/locales/{en-US,zh-CN}/common.json` |

另允许在该前端目录下的 `tests/module-registry/price-page.test.mjs` 同步能耗单价的中英提示断言，并修改仓库根相对路径 `platform-world/docs/generic-plan-performance-guide.md` 与 `platform-world/docs/generic-plan-performance-guide.zh-CN.md` 对应的时间筛选段落。产品白名单共 25 个路径。任务角色文件和 PW 双语状态索引各自按 STD 写入，测试脚本、临时构建和文件指纹存放在 `.local/ARCH-FE-013/`。

Development 在范围批准后记录正式工作树、暂存状态与上述路径的写入前指纹，核对候选证据后对当前正式文件进行有界差异整合。保留每个文件内不属于本任务的既有编辑，核对最终差异受白名单约束。交付以同一份经记录的正式工作树为准。原有 55408 继续提供视觉参照，正式 5190 沿用实际 Vite 配置。SPC、其他业务页、后端代码、API 发布合同、生产环境和共享 DESIGN／Skill／JS/TS 模板由各自工作范围管理。本任务在现有 checkout 完成，Git 提交、推送及发布单独授权。

## 4. 验收

Development 自检交正式工作树、实际命令与证据。协调者以 fresh context 交 Verification 从 5190 独立核验，并记录被验证的源文件与构建指纹。下表为本修订的完整验收条件。

| 编号 | 可验证结果 |
| --- | --- |
| AC01 · 运行链路 | 核对当前 5190 实际加载的前端工程与其请求目标。在实际后端实时 OpenAPI 核对四路 GET 的可选布尔 `endInclusive` 和默认值 `false`。经 5190 路径取得至少一个真实采集历史只读响应并记状态及证据来源。只读探针无真实数据写入。 |
| AC02 · 四页请求与边界 | 在正式 5190 的浏览器中操作四页，捕获查询字符串并断言存在终点时 `endInclusive=true`、省略终点时开关缺席。按上海时间核对精确上界和下界。用隔离合成记录核对含下界、含精确终点及排除终点后一微秒，分别记明浏览器真实请求和隔离响应证据。实际后端比较规则由 ARCH-BE-014 独立验收记录提供。仅在已有授权身份和合适只读数据存在时补录真实结果，缺少该条件如实注明。 |
| AC03 · 单端和采集模式 | 计划、实绩、任务质量实测仅起点、仅终点、完整范围、清除一端和重置。采集历史实测同一时刻可查、恰好七天可查、倒序／仅一端／超七天有反馈且不发非法范围请求，清空回最近模式，保留 PLC／DB 和分页行为。 |
| AC04 · 日期控件与侧栏 | 在 5190 验证 12 个范围、3 组排班时段及 9 个单值控件和相关说明，使用 PC 1440 × 900、横屏平板 1024 × 768 覆盖中英文和明暗主题。核对侧栏固定与浮动状态的右边线，固定侧栏从菜单到 Logo 只有外层一条 1 CSS px 边线，菜单滚动后 Logo 位置稳定。 |
| AC05 · 工程回归和文档 | 从正式前端目录运行 `pnpm check:modules`、`pnpm check:access`、`pnpm test:modules` 和 `pnpm build`，构建输出到任务目录，生产验证关闭前端 Mock 和快捷填充。比较消息键、检查双语文档链接及正文，确认请求与说明一致。 |
| AC06 · 交付一致性 | 核对本地 `main` 的正式工作树差异、最终指纹和 5190 页面。记录候选中必要的适配点及保护已有改动的证据。临时预览覆写、样例数据和夹具留在任务目录。交回 5190 可用链接、实际测试结果和资源状态。 |

## 5. 风险、回退与交接

- 后端缺少 `endInclusive` 时可能静默继续半开查询。正式接入前核对实际服务，能力缺席则暂停该修订的正式整合，报告观察到的接口或运行条件，保留候选和已验收服务。
- 正式工作树已有其他未提交变更。仅用本任务差异及写入前指纹构建可逆补丁。发现相关文件的交叠变化时，保护其他改动并按影响回到确认流程。按获准的回退使用定向逆补丁，配套还原 UI 文案、请求和文档，复核旧行为。原服务及验证资源按项目契约维护。
- Development 使用 `frontend-ui`、`i18n-workflow` 与 `project-governance`，代码与索引检查按项目规定。Verification 只核验交接版本和证据并写入独立结论。验收后协调者记录资源回收和保留项，包含旧候选仍需保留的触发条件。

## 6. 审批记录

- 2026-12-09 · Human Owner 确认 55408 界面作为输入，并提出正式整合走 STD。PM 提交本修订待精确范围批准。
- 2026-12-09 · Human Owner 批准原话「批准 ARCH-FE-013 r1，按 STD 将第 3 节差异整合到本地 main 的正式 PW JS dev，按 AC01–AC06 验证。」

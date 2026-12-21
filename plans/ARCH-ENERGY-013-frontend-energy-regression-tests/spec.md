Task ID: ARCH-ENERGY-013
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-ENERGY-013 r1，交 Development 按 STD 分两批更新测试并隔离验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 能耗配置、统计及单价旧模块测试收尾
Owner: Platform World JavaScript 前端
Acceptance Chain Reference: .codex/workflows/development-lifecycle-workflow.md
Related Task: ARCH-ENERGY-012 r2

# ARCH-ENERGY-013 r1 能耗前端模块测试收尾

## 1. 目标与基线

分两批更新当前能耗前端的 14 项旧用例，保留原业务断言并让隔离候选的前端模块测试全量通过。2026-12-11（Asia/Shanghai）根据 Human Owner 的要求起草本规格。测试基线固定为 ARCH-ENERGY-012 r2 rework2，源码基线为 `4c143632653e67f9d3d866752229c700bc287a81`，完整补丁 SHA-256 为 `4cca832b89ec970adbe8757002c94bae6a0154da091c1a3064f76e3f106763ca`，逐文件前后像清单 SHA-256 为 `92b0d369decfb514cfef3e4b04e32a7e22efb77adbb40973cc05f4538e262c4d`。其前端模块测试为 137 项，123 通过、14 失败，退出码为 1。原基线同套测试为 132 通过、3 失败，三项均在价格页。# 编号用于识别基线结果，以文件和案例名定位，不依赖测试执行顺序。[012 开发交接](../ARCH-ENERGY-012-multi-meter-energy-charts/tasks.md) · [012 独立 QA3](../ARCH-ENERGY-012-multi-meter-energy-charts/checklist.md) · rework2 全量日志（历史路径 `.local/ARCH-ENERGY-012/rework2/frontend-modules.log`，已清退） · 原基线全量日志（历史路径 `.local/ARCH-ENERGY-012/frontend-baseline.log`，已清退）

## 2. 两批范围与断言

仅允许编辑 `platform-world/frontend-javascript/tests/module-registry/` 下列三份现有测试文件。可调整这 14 项的测试数据、模组替身、交互入口与断言，并对为这些用例服务的测试工具做最小适配。其他用例保持原测试输入、业务断言及覆盖。保留 137 个用例，允许给既有目标用例补充下表列出的断言。Development 在 `tasks.md` 记录旧测试名、更新后测试名及断言对应关系。测试复用现有 pnpm、Node Test Runner 和 Vue SFC harness，驱动实际组件并核对界面状态或服务调用。受控请求用于重现异步顺序和失败。新的断言不得依赖为测试新增的生产入口。

### 第一批 · 采样组与能耗统计（11 项）

| 文件与基线测试 | 必须保留的业务验证 |
| --- | --- |
| `energy-sampling-groups.test.mjs` #24 `new configuration uses enabled catalog groups and existing references keep their keys` | 启用目录组可建立引用。停用组保留已有绑定和原键供编辑，拒绝新增组引用或为停用组新增表计绑定。原表计指标编辑及按原组键请求的断言保留。以图级采样组和曲线行表计绑定验证配置，更新对已退出字段布局的匹配。 |
| `equipment-observation-columns.test.mjs` #41 `energy statistics reject incomplete or non-increasing Shanghai history ranges in both languages` | 中英文对半选、无效、相等及倒序时间给出校验反馈，且不请求样本或汇总。有效时间传入 `+08:00` 的起止，零汇总正常返回。 |
| 同文件 #42 `energy statistics open on the latest readable meter with all filters blank and restore recent samples` | 有可读启用配置时默认按授权配置展示概览。无配置时走原最近可读目标，最近查询仅取第一页最多 20 条，重置清空时间、恢复最近和当前默认模式。单点可画、可显示最新读数，汇总体现样本不足。保留手动清除表计选择后的最近读取。 |
| 同文件 #43 `energy auto refresh follows recent captures, skips overlap, and pauses for fixed history` | 自动刷新初始关闭，启用后以 5 秒间隔更新最近读数。同一轮请求未完成时避免重叠，期间保留已有结果。历史范围暂停自动刷新，清空后恢复，离页释放定时器。 |
| 同文件 #44 `a delayed automatic target cannot replace a manually selected energy meter` | 延迟的最近目标不得替换手动表计或为已过期目标继续读取样本。 |
| 同文件 #45 `initialization and retry share the readable catalog request and recover from failure` | 表计选项和指标定义仍在途时，重试复用各一轮请求，曲线配置单独重取。收到已知表计权限变化的 403 时启动新目录请求。旧请求成功或结束均不得提交旧授权表计或清除仍在途的新目录，新目录通过后仅显示当前授权结果。 |
| 同文件 #46 `manual statistics can retry while the curve catalog is unresolved` | 独立表计目录已失败并结束后，手动重试须重新请求表计选项和指标定义。曲线列表保持挂起时可完成手动统计并显示结果，列表后续落定或报错不覆盖手动结果。 |
| 同文件 #47 `energy statistics hide empty charts while retaining a successful summary and drawable zero` | 手动无样本时有空态并保留后端可用的汇总和不完整原因。保留零值可绘制、缺值不变成零。保存配置在概览中按 r2 保留卡片和无数据状态。 |
| 同文件 #48 `leaving energy statistics prevents a delayed query from restoring the summary` | 离页后，晚到的样本或汇总不得恢复结果。 |
| 同文件 #49 `changing between groups with the same metric invalidates in-flight values and summaries` | 同名指标按表计、组和指标身份区分。切组后旧样本不得串入现图或触发已过期汇总，新组零值保留。 |
| 同文件 #50 `late summaries, page results and errors cannot replace the current group and locale` | 控制旧汇总和历史后续分页的响应顺序，确认旧成功或失败均不覆盖当前图、当前语言、当前汇总、错误状态或加载状态。 |

### 第二批 · 单价页原基线失败（3 项）

| `price-page.test.mjs` 基线测试 | 必须保留的业务验证 |
| --- | --- |
| #92 `price history queries the selected day on search and restores latest on reset` | 将日期为空的旧「最新一条」预期改为无 `date` 参数的全部历史分页，默认 `page: 1, pageSize: 20`。填日期草稿不自动提交，查询仍按所选日期过滤，重置回全部历史并回到第一页。筛选也沿用默认 20 条。保留动态列表字段及零与空值显示的区别。 |
| #94 `only entered prices are submitted and unset remarks and server clock remain distinguishable` | 提交仅含已输入的项目，保留显式空备注、未填项目省略、零价及 `observedAt: null` 的服务端时间语义。保存后依据返回时刻定位上海日期并读回现价及该日期历史，历史使用默认 20 条。 |
| #99 `localized names support blank units and filled units display as saved` | 更新中英文「留空查全部」提示，保留名称回退、空单位、已保存单位完整显示及中英 i18n 键对称。 |

价格覆盖、部分 POST、时间和备注区分、价格校验及其他同期用例继续按原业务合同运行。旧页大小 `1`／`24` 的默认断言按 `20` 更新，允许用户显式选择的分页大小按现状处理。测试发现产品缺陷时保留可复现证据，返回 PM 另行确认范围。

## 3. 隔离、验证与交接

| ID | 独立验收结果 |
| --- | --- |
| AC01 对象与差异 | 从固定的 012 rework2 基线在 `.local/ARCH-ENERGY-013/` 准备单独测试候选，先复核原补丁与前后像。以文件和测试名复核 14 项名单。两批测试补丁相对该候选基线仅命中各自允许路径及目标用例。分别核对 012 生产文件后像、正式源码生产文件及配置前后摘要，确保隔离候选的生产代码与 012 rework2 一致。 |
| AC02 第一批 | 聚焦运行第一批两份文件，11 项目标及同文件其他用例通过。随后全量 137 项，134 通过，仅剩 #92、#94、#99 三项已知价格用例失败，跳过项为零。记录退出 1 及逐项差异。 |
| AC03 第二批及全量 | 聚焦运行 `price-page.test.mjs`，三项目标及同文件其他用例通过。两批合并后，在同一隔离候选运行 `pnpm --config.verify-deps-before-run=ignore test:modules`，退出 0，137 通过，失败、跳过、取消以及待实现标记均为 0。对照断言表复核，无删除、跳过或弱化业务断言。 |
| AC04 独立复跑 | Development 自检记录实际命令、退出码、按批结果、基础和最终摘要、测试补丁与限制。fresh-context Verification 在独立隔离候选复核两批测试改动并复跑聚焦和最终全量，按精确补丁记录 137/0/0 的结果。检查 `git diff --check` 和文档链接。验收证据保留原失败名称及修订对应关系。 |

本次交付为隔离的测试补丁和角色证据。保持 012 候选、原预览、正式源码与用户运行中的 `5190`、`8000`、`3307`、数据库和配置原状。测试过程使用现有依赖和模拟端点，无需 Docker、联调或真实读写。生产源码问题、真实 dev 采用、服务切换及部署不在本次范围。涉及历史字段或请求语义的判断以 012 rework2 和既有价格页逻辑为依据。

获批后 Development 按两批实施并记录 `tasks.md`。实际 `developer_handoff` 后，由 fresh-context Verification 独立执行 AC 并记录 `checklist.md`，之后交 Human Owner 最终验收。规格提交时为 `draft`。

Human Owner 于 2026-12-11（Asia/Shanghai）批准 ARCH-ENERGY-013 r1。获批草案 SHA-256 为 `6f300f2900ec29879fd24ce37eefeb63384eb1e7b58387760f92a75c0714b447`。批准原话如下。

> 批准 ARCH-ENERGY-013 r1，按 STD 启动 Development。按两批只改测试，保留原有业务断言。隔离环境全量 137 项通过后告诉我，真实 dev 先别动。

本次 PM 草案及批准登记无临时资源。

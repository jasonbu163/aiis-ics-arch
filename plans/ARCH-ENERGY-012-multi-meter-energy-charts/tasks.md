Task ID: ARCH-ENERGY-012
Revision: r2
Status: developer_handoff
Owner Role: Development
Handoff: ARCH-ENERGY-012 r2 rework2 候选、自检及逐文件证据交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Acceptance Chain Reference: ../../.codex/workflows/development-lifecycle-workflow.md

# ARCH-ENERGY-012 r2 Development

> 本文中的 `.local/ARCH-ENERGY-*` 临时路径已退役，仅供追溯。正式验收证据见 [checklist.md](checklist.md)。数据库备份及校验材料单独存放于仓库外。

## 批准与实施范围

Human Owner 于 2026-12-11（Asia/Shanghai）批准 r2。[批准规格](spec.md) 当前文件 SHA-256 为 `3d0a94c08c4fe266d0da15f7b42688d51a4de1036c84154f733355a1be47e475`，被批准的草案 SHA-256 为 `874a6cf24b050d52446193ff96eec4f147819980bceafb6c89d258c74cef7d7b`。r1 在实现写入前暂停，旧临时 MySQL 已由协调者清退。

- 后端把所有配置归一为同一种有序 `series` 存储，逐条保存表计和指标。配置 v2 校验整组表计范围、数值指标、物理量、单位和跨表测量模式。v1 保持原合同，以唯一表计投影回包，并将 v1 写入展开为逐条绑定。
- Alembic 后继 `e8c6b2a4d019` 基于 `63ee9a7124d0`。迁移按目标身份、维护窗口、源结构和证据文件预检，保存配置前像，事务回填并逐条回读核对，随后在一条 DDL 中移除旧列和索引。降级先验证全表可投影为 v1，再恢复列、旧 JSON、非空约束和索引。两方向用独立证据文件，遇到中断复用原方向证据核对当前阶段。
- 配置页按采样组维护每条曲线的表计和指标。统计支持默认曲线概览、单组及手动查询，共享上海时间筛选。样本和汇总复用既有接口，请求排队并在单轮内复用同表同组分页。图例和开关按表计、采样组和指标识别。多表卡展示汇总取用的表计及指标。

## QA1 候选与整合状态

| 项目 | 证据 |
| --- | --- |
| 正式工作树 | `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，`HEAD=545f008615558b08d7e686dad4d96f2da3da7507` |
| Development 候选 | `/Users/jason/Desktop/DreamCode/aiis-ics-arch/.local/ARCH-ENERGY-012/dev/`，基线 `4c143632653e67f9d3d866752229c700bc287a81`，27 个改动路径在该候选 index |
| 候选补丁 | candidate-r2.patch（`../../.local/ARCH-ENERGY-012/candidate-r2.patch`），SHA-256 `26f4c8f95c9afb0a93c014b47c6453ad60a115367d8751f569267136708c88a2` |
| 逐文件清单 | candidate-r2-manifest.json（`../../.local/ARCH-ENERGY-012/candidate-r2-manifest.json`），SHA-256 `15fa68dc19bb21c751e39dd0620c0788cf37f61eaabec068f8cc0a62f296c796`，列出每个路径及 SHA-256 前像和后像 |
| 正式源码整合 | 候选已单独保留。正式 8000 与 5190 从正式工作树运行，直接应用补丁可能使运行进程提前加载新合同，须在获批采用窗口协调迁移和服务切换。正式 3307 当前继续供原版使用。 |

候选基线含用户已有的图例及中英文价格历史工作树改动。正式树的这些前像已逐个比对。修改面为后端曲线的 Model、CRUD、Service、API 和双语 README，单条 Alembic 后继，前端能耗 API、曲线设置与统计界面、双语文案、共享 `CurveChart` 的可选表计模式，合同及代码索引和三处获准聚焦测试。清单中的新增文件前像为 `null`。发布的 v1 OpenAPI 及合同工件由运行时测试逐操作核对。

## DEV self-check

命令在隔离源码运行。Python 通过 `uv run --no-sync python` 使用项目现有解释器。加载 一次性合成环境（`../../.local/ARCH-ENERGY-012/test-env.sh`），其中数据库端口恒为本任务专用的 55372。前端通过锁定依赖的本机安装读取构建依赖，运行脚本使用 `pnpm --config.verify-deps-before-run=ignore`，避免 pnpm 对隔离依赖链接尝试重新安装。

| 检查 | 命令及结果 |
| --- | --- |
| 前驱及头 | 写入前 `uv run --no-sync python -m alembic heads` 返回 `63ee9a7124d0 (head)`，退出 0。写入后同命令返回唯一 `e8c6b2a4d019 (head)`，退出 0。 |
| 后端聚焦 | `uv run --no-sync python -m pytest -q -m no_db tests/test_energy_curve_groups.py tests/test_energy_sampling_groups.py tests/test_energy_public_reads.py tests/test_schema_maintenance.py`，15 passed，退出 0。日志（`../../.local/ARCH-ENERGY-012/backend-focused.log`） |
| 专用 MySQL | `uv run --no-sync python -m pytest -q -x --tb=short tests_mysql/test_energy_curve_groups_mysql.py`，1 passed，退出 0。覆盖错库、异常结构、回填输入异常、证据缺失／冲突、升级与降级的 DDL 中断续跑、元数据锁等待、真实 revision 推进、空表、多表降级拒绝、并发 PATCH、无关后继后的 API 与样本／回执保留。日志（`../../.local/ARCH-ENERGY-012/mysql-final.log`） · 测试证据目录（`../../.local/ARCH-ENERGY-012/pytest-mysql-final/`） |
| 原版 v1 回归 | `uv run --no-sync python "$TASK_ROOT/predecessor-http-check.py"` 的隔离脚本通过真正的前驱应用 v1 HTTP 创建两组，包含有序多指标及停用组，同时建立一条样本。升级后用候选 v1 HTTP 读回相同响应，降级后再次用前驱应用 v1 HTTP 读回并核对样本。脚本及各子进程均退出 0。命令及回读（`../../.local/ARCH-ENERGY-012/predecessor-http.log`） |
| 前端聚焦及共享过程图 | `pnpm --config.verify-deps-before-run=ignore exec node --test tests/module-registry/energy-curve-groups.test.mjs`，4 passed，退出 0。通过 `--test-name-pattern='actual ECharts time axis'` 单独运行 `equipment-observation-columns.test.mjs` 的共享 ECharts 时间轴用例，1 passed，退出 0。聚焦（`../../.local/ARCH-ENERGY-012/frontend-focused.log`） · 过程图绘图回归（`../../.local/ARCH-ENERGY-012/frontend-process-regression.log`） |
| 正式入口构建 | `VITE_SUPERVISOR_PAGE_ACCESS_JSON='[]' VITE_OPERATOR_PAGE_ACCESS_JSON='[]' VITE_VIEWER_PAGE_ACCESS_JSON='[]' VITE_PROXY_TARGET=http://127.0.0.1:55374 pnpm --config.verify-deps-before-run=ignore build`，模块合同 34 路由通过，生产构建退出 0。Vite 保留现有大 chunk 告警。日志（`../../.local/ARCH-ENERGY-012/build.log`） |
| 双语 | Node 断言两个能耗 locale 的完整键树一致，统计页新增静态文案键可解析，退出 0。Chrome 切换中文和平板暗色后核对卡片标题、状态及图例。 |
| 交付一致性 | `git diff --cached --check`、`python3 verify-candidate.py` 均退出 0；脚本逐个核对 27 个路径、候选后像、正式前像、新增 Markdown 相对链接、正式树正向 `git apply --check` 及候选反向检查。脚本仅检查，正式源码保持原部署。 |

第一次 MySQL 自检观察到直接提交 SQLAlchemy 连接后 DDL 成功而 Alembic 版本仍滞留。候选已改用 Alembic 管理的 `autocommit_block`，并增加实际版本的显式断言。修正前日志保留在 mysql-test.log（`../../.local/ARCH-ENERGY-012/mysql-test.log`）。

### 前端全量回归限制

`pnpm --config.verify-deps-before-run=ignore test:modules` 在候选退出 1，123 passed、14 failed，基线同命令退出 1，132 passed、3 failed。候选日志（`../../.local/ARCH-ENERGY-012/frontend-tests.log`） · 基线日志（`../../.local/ARCH-ENERGY-012/frontend-baseline.log`）

- 3 项能耗价格测试在隔离基线与候选均失败。用例检查历史查询与复位、部分录价与备注／时钟、空单位及已填单位的名称显示。对应价格源码属于基线已有改动。
- 1 项 `energy-sampling-groups.test.mjs` 断言曲线组原顶层表计比较表达式，r2 改为在当前采样组按逐条绑定判断旧表计。该用例属于已退出的源码断言。
- `equipment-observation-columns.test.mjs` 的 10 项旧统计用例访问 `loadCatalog`、`retry`、`curveKey`、`result` 或过早读取旧装载入口的异步结果。它们涉及输入校验、初始最近表、轮询、乱序、目录失败恢复、列表挂起期间手动查询、无数据与零值、离页及单组切换。新版有配置时默认概览，数据按卡片记录；无配置时手动最近表仍是入口。发现目录与曲线列表一度互相等待，Development 已改为独立发布目录，以保留列表挂起期间的手动查询。旧用例文件未列入 r2 的修改面，保留其原文和失败日志。

### 浏览器

使用实际生产构建、Chrome、127.0.0.1:55373 和独立合成 API。浏览器测试从真实配置页面建五组、增加第二水表和第六组，再停用第六组。隔离样本覆盖异步采样、同刻多记录、零值、缺测、单点及无数据。Chrome 实测英文亮色 1440 × 900 和中文暗色 1024 × 768，复核底部图例、键盘开关、汇总表计、未知授权组后备入口、样本 403 触发授权列表重取、单卡失败及重试、老请求晚于当前请求完成的情形、目录独立于慢列表提供手动查询与手动选择保留。七表历史查询记录 12 次样本分页、5 次汇总，样本与汇总请求并行峰值为 4；加第二水表和额外图后的历史查询记录 14 次样本分页、6 次汇总，并行峰值为 4。浏览器脚本（`../../.local/ARCH-ENERGY-012/browser-check.mjs`） · 浏览器日志（`../../.local/ARCH-ENERGY-012/browser-test.log`） · 英文五图（`../../.local/ARCH-ENERGY-012/desktop-en-five.png`） · 英文双水表（`../../.local/ARCH-ENERGY-012/desktop-en-double-water.png`） · 中文暗色平板（`../../.local/ARCH-ENERGY-012/tablet-zh-dark.png`）

运行 `node browser-refresh-check.mjs` 补验非法日期和相等时间不发请求、自动刷新执行五秒轮询、前一批挂起时跳过下一轮、历史时段暂停轮询、重置回最近模式后恢复轮询。退出 0。补验脚本（`../../.local/ARCH-ENERGY-012/browser-refresh-check.mjs`） · 日志（`../../.local/ARCH-ENERGY-012/browser-refresh.log`）

运行 `node browser-points-check.mjs` 读取浏览器中运行的 ECharts 选项，按独立表计及指标匹配最近样本，逐条核对 115 个读数的时间与数值、12 处缺测或同刻断点、12 个同刻记录及 tooltip 表计身份，核对体积与电量各自单位。退出 0。绘图对照脚本（`../../.local/ARCH-ENERGY-012/browser-points-check.mjs`） · 结果（`../../.local/ARCH-ENERGY-012/browser-points.log`）

## QA1 Developer handoff

交接范围为获批的 ARCH-ENERGY-012 r2 与上列 27 个路径，候选补丁、前后像和所有验证日志均已归档至本任务目录。正式源码待采用窗口整合，目标 dev 在此前继续使用其当前版本。复核重点为 MySQL 实际 revision、配置前像与恢复证据、全绑定权限、七表分页限制、底部图例及手动查询的兼容。完整前端模块用例的 14 项失败及基线对照已保留。目标库备份、正式迁移、后端采用和前端切换仍由各自批准窗口处理。协调者接收本交接并安排 fresh-context Verification。

## QA1 返工 rework1

依据独立 [QA1 记录](checklist.md) 修复 F-QA1-001，获批规格仍为 r2，规格 SHA-256 与初次交接一致。返工在相同隔离源码基线上进行。相对 QA1 候选只改动 `src/app/energy/views/consumption.vue`。手动模式点击错误提示中的重试，视为一次明确的手动查询。在表计和指标目录恢复后即可触发查询。晚到配置恢复可选项，在完成已有或更新的手动查询时保留当前模式、筛选和图表。

| 项目 | 结果 |
| --- | --- |
| rework1 完整补丁 | candidate-r2-rework1.patch（`../../.local/ARCH-ENERGY-012/candidate-r2-rework1.patch`），SHA-256 `2a950e7c7ae36e6332835e14fb91520320d5ee56278b46916e8b48a7b7b0d0b9` |
| rework1 文件清单 | candidate-r2-rework1-manifest.json（`../../.local/ARCH-ENERGY-012/candidate-r2-rework1-manifest.json`），SHA-256 `d76f2d68719d536f7cc067cecdb91f1c677dbf82ee6d00788e8d0ee631e824f9` |
| 与 QA1 的差异 | 27 个路径一致，只有统计页后像变化。统计页 QA1 后像为 `d5dca7e8ad0f9f5824a86d6d0c6e6f7993e1ab8277d3c57d1417bef0101602b0`，rework1 后像为 `cdfcfa2059f81838c88376c16a9f227cb40dba82d8b1c7f4369b47a9485b8adf`。正式前像一致。QA1 的 补丁（`../../.local/ARCH-ENERGY-012/qa1-handoff/candidate-r2.patch`）、当时的清单（`../../.local/ARCH-ENERGY-012/qa1-handoff/candidate-r2-manifest.json`） 和 交接记录快照（`../../.local/ARCH-ENERGY-012/qa1-handoff/tasks.snapshot.md`） 保持可重现。 |
| 原 QA1 Chrome 探针 | `node qa/retry-probe.mjs` 退出 0。重试时配置列表持续挂起，目录请求 2 次、最近表计请求 1 次、统计卡片 1 张，搜索可用。实际输出（`../../.local/ARCH-ENERGY-012/rework1/qa-retry-probe.log`） |
| 增补 Chrome 验证 | `node rework1/retry-regression.mjs` 退出 0。两次配置请求仍挂起时单击重试即绘图。随后切换到另一表计，并释放旧样本和新旧两版配置响应，仍保留当前表计、明确选择的手动模式及最新授权配置。脚本（`../../.local/ARCH-ENERGY-012/rework1/retry-regression.mjs`） · 实际输出（`../../.local/ARCH-ENERGY-012/rework1/retry-regression.log`） |
| 构建与静态检查 | 使用与 QA1 相同的 Vite 合成页面权限及 `pnpm --config.verify-deps-before-run=ignore build`，退出 0。模块合同、27 个正式前像和候选后像、补丁正向与反向检查均通过。构建日志（`../../.local/ARCH-ENERGY-012/rework1/build.log`） · 补丁核对脚本（`../../.local/ARCH-ENERGY-012/verify-candidate-rework1.py`） |
| 模块测试 | 能耗曲线聚焦 4 passed，共享 ECharts 时间轴 1 passed，两项命令退出 0。全量模块测试 123 passed、14 failed（退出 1），失败集合与 QA1 候选一致。真实页面的重试路径已由上面两套浏览器探针核对，旧装载状态模拟用例仍保留其原断言。聚焦日志（`../../.local/ARCH-ENERGY-012/rework1/frontend-focused.log`） · 共享图表（`../../.local/ARCH-ENERGY-012/rework1/frontend-process.log`） · 全量日志（`../../.local/ARCH-ENERGY-012/rework1/frontend-modules.log`） |
| Chrome 主回归 | `node rework1/browser-check.mjs`、`node rework1/browser-points-check.mjs`、`node rework1/browser-refresh-check.mjs` 均退出 0。五图、双水表、第六图停用、权限变化、乱序、七表分页、双语界面、115 个绘图数据点、五秒刷新均复验成功。主回归（`../../.local/ARCH-ENERGY-012/rework1/browser.log`） · 绘图（`../../.local/ARCH-ENERGY-012/rework1/points.log`） · 刷新（`../../.local/ARCH-ENERGY-012/rework1/refresh.log`） |

### rework1 Developer handoff

将相同批准 r2 下的 rework1 补丁及文件清单交协调者，供 fresh-context Verification 复验 F-QA1-001。候选完整工作树仍位于原隔离目录。MySQL 与后端的 QA1 证据对应相同文件后像，本轮未再次运行 MySQL。正式源码采用和真实库、服务切换继续等待各自的批准与维护窗口。

## #45 返工 rework2

Human Owner 指令为「先按 STD 修复 #45，让重试复用正在进行的表计目录请求。修完做隔离复验，再告诉我其余旧测试怎么收尾。真实 dev 先别动。」沿用获批 r2 规格，规格哈希保持 `3d0a94c08c4fe266d0da15f7b42688d51a4de1036c84154f733355a1be47e475`。QA2 完整记录保留，修复前 Chrome 复现（`../../.local/ARCH-ENERGY-012/failure-audit/catalog-retry.log`） 已记录目录在途时重试重复发送请求并丢弃原成功响应。

rework2 仅改动统计页 `consumption.vue`。在页面内共享尚未完成的表计选项与指标目录请求，新一次加载只提交当前代次结果，请求结束后释放共享入口。配置列表继续独立请求。已知表计权限变化时先解除共享，再读取新权限下的目录，旧请求完成时不会清除新请求。

| 项目 | rework2 证据 |
| --- | --- |
| 完整候选 | 隔离工作树 `.local/ARCH-ENERGY-012/dev/`，基线 `4c143632653e67f9d3d866752229c700bc287a81`；完整补丁（`../../.local/ARCH-ENERGY-012/candidate-r2-rework2.patch`） SHA-256 `4cca832b89ec970adbe8757002c94bae6a0154da091c1a3064f76e3f106763ca`；前后像清单（`../../.local/ARCH-ENERGY-012/candidate-r2-rework2-manifest.json`） SHA-256 `92b0d369decfb514cfef3e4b04e32a7e22efb77adbb40973cc05f4538e262c4d`。 |
| QA2 → rework2 差异 | 27 个路径和正式前像一致，只有统计页后像从 `cdfcfa2059f81838c88376c16a9f227cb40dba82d8b1c7f4369b47a9485b8adf` 更新为 `e7717138e22dbe2f9ab79fd3e7982cf12896c716873b8b718576b0d06a7ca8c3`。QA2 的 补丁（`../../.local/ARCH-ENERGY-012/qa2-handoff/candidate-r2-rework1.patch`）、清单（`../../.local/ARCH-ENERGY-012/qa2-handoff/candidate-r2-rework1-manifest.json`）、交接快照（`../../.local/ARCH-ENERGY-012/qa2-handoff/tasks.snapshot.md`） 单独保留。 |
| Chrome #45 | `node rework2/catalog-retry.mjs` 退出 0。目录首次挂起时配置列表报错，单击重试后配置列表请求 2 次，表计选项及指标定义各请求 1 次。释放原目录请求后出现 1 次最近表计查询、1 次样本请求、1 张卡，搜索可用且无目录错误。脚本（`../../.local/ARCH-ENERGY-012/rework2/catalog-retry.mjs`） · 日志（`../../.local/ARCH-ENERGY-012/rework2/catalog-retry.log`） |
| Chrome #46 与乱序 | `node qa/retry-probe.mjs`、`node rework1/retry-regression.mjs` 对此次构建均退出 0。首个目录请求已失败时，重试仍发起第 2 次请求。配置列表保持挂起时有 1 张图，之后过期样本和配置响应不覆盖当前手动模式、表计或授权列表。原探针日志（`../../.local/ARCH-ENERGY-012/rework2/qa-retry-probe.log`） · 乱序日志（`../../.local/ARCH-ENERGY-012/rework2/retry-regression.log`） |
| 目录授权竞态 | `node rework2/catalog-authorization.cjs` 退出 0。以候选 Vue 组件模拟权限变化，确认旧目录被新的请求替代，旧结果未提交且不会清除新在途请求，后续重试复用新请求，最终只显示新授权表计。脚本（`../../.local/ARCH-ENERGY-012/rework2/catalog-authorization.cjs`） · 日志（`../../.local/ARCH-ENERGY-012/rework2/catalog-authorization.log`） |
| 主浏览器回归 | `node rework2/browser-check.mjs`、`node rework2/browser-points-check.mjs`、`node rework2/browser-refresh-check.mjs` 均退出 0。覆盖五图与双水表、中文暗色平板、权限失败后的刷新、单卡重试、七表 12 次分页与 5 次汇总且并行峰值为 4、115 个绘图读数、非法时间、五秒刷新与批次无重叠。主回归（`../../.local/ARCH-ENERGY-012/rework2/browser.log`） · 绘图（`../../.local/ARCH-ENERGY-012/rework2/points.log`） · 刷新（`../../.local/ARCH-ENERGY-012/rework2/refresh.log`） |
| 构建与交付核对 | 沿用 QA2 的合成页面权限和 `pnpm --config.verify-deps-before-run=ignore build`，34 条模块路由合同通过且退出 0。`git diff --cached --check` 和 `python3 verify-candidate-rework2.py` 退出 0，含 27 条前后像、文档链接、正式树正向与候选反向补丁检查。构建日志（`../../.local/ARCH-ENERGY-012/rework2/build.log`） · 核对脚本（`../../.local/ARCH-ENERGY-012/verify-candidate-rework2.py`） |
| 测试结果 | `node --test` 聚焦能耗 4 passed、过程图 1 passed，均退出 0。全量模块测试退出 1，123 passed、14 failed，失败名称与 QA2 一致。旧测试文件按本次范围保留。聚焦（`../../.local/ARCH-ENERGY-012/rework2/frontend-focused.log`） · 过程图（`../../.local/ARCH-ENERGY-012/rework2/frontend-process.log`） · 全量（`../../.local/ARCH-ENERGY-012/rework2/frontend-modules.log`） |

### 旧测试收尾建议

- 将 #24、#41–50 的现有业务断言迁至 r2 的配置控件和统计入口。保留采样组停用规则、上海时间校验、最近可读表、零值、轮询、离页及乱序保护等断言。#45 要保留「复用在途目录」与「新配置列表重取」两个断言，#46 要保留「已失败目录必须重新请求」及「无需等待配置列表」两个断言。对照此次 Chrome 探针和现有 行为审计（`../../.local/ARCH-ENERGY-012/rework2/remaining-tests-audit.log`） 收敛测试入口。现有正式 #45 测试仍报旧内部方法 `state.retry` 不存在。
- 3 项价格页失败（#92、#94、#99）在初始基线已出现，单列价格页测试任务。迁移曲线相关用例后再跑前端全量，价格用例按各自的界面合同核对。

### rework2 Developer handoff

将上述同一 r2 的完整补丁和前后像清单交协调者，供 fresh-context Verification 独立复验。隔离源码已更新。本次未复跑后端与 MySQL，相关路径后像仍与 QA2 一致。正式源码和真实 dev 的数据库、服务采用继续留在各自的批准窗口。

## 临时资源

- 候选、补丁、校验清单、原版 HTTP 夹具、编译物、运行日志、MySQL 对账和界面截图均在 `.local/ARCH-ENERGY-012/`。保留供独立核验和后续正式整合，最终验收且证据留存后清退本任务专属材料。候选中的 `node_modules` 为已安装前端依赖的读用链接，清退只删除链接。
- 专用 MySQL 使用 `desktop-linux` 的 `arch-energy-012-r2-dev-mysql`，容器 ID `2a701ac71b2ae85fa192c55320bd4ded5c3031b623ec106082d35d9ebc4f1f3f`，镜像 `mysql:8.4.6`，UUID `e90f7990-f512-11f1-8767-d2e05e1db9a5`；使用默认 `bridge`，回环端口 `55372`，任务独占 1 GiB tmpfs 数据目录。测试 schema 由夹具收尾移除，容器暂留供独立重跑。
- 合成预览仅在 `127.0.0.1:55373` 监听，PID 58861，由 browser-fixture.mjs（`../../.local/ARCH-ENERGY-012/browser-fixture.mjs`） 提供。首次启动的该任务专属进程 PID 57344 已回收以加载夹具更新。更新后的实例暂留给独立核验。可从 [隔离能耗统计](http://127.0.0.1:55373/monitor/consumption) 打开预览。登录仅用合成账号 `energy012-fixture` 和口令 `Energy-012-preview`。

- rework1 新增浏览器探针、构建与复跑日志及截图位于 `.local/ARCH-ENERGY-012/rework1/`，QA1 归档位于 `.local/ARCH-ENERGY-012/qa1-handoff/`。复验结束并持久化采用证据后，和初次候选材料一并按任务收尾。

- rework2 的构建、浏览器、授权竞态和全量现况审计保存在 `.local/ARCH-ENERGY-012/rework2/`，QA2 归档在 `.local/ARCH-ENERGY-012/qa2-handoff/`。本轮 Chrome 进程随脚本退出，隔离预览及任务数据库由原任务保留供独立复验。

## 本机 dev 正式整合与采用记录（2026-12-11，Asia/Shanghai）

Human Owner 明确批准下列本机采用操作。协调者执行，Development 依据留存证据追加本记录。

> 批准本机 dev 采用 012 r2 rework2 和 013 r1 rework1。先核对 3307 目标库及前驱并备份，验证回填后再删列，随后整合补丁并切换 8000、5190。关键检查不符时停止。

- 在 `127.0.0.1:3307` 核对 MySQL 8.4.6、目标库身份和精确前驱 `63ee9a7124d0`。首次备份使用的 9.3 客户端依赖目标库未提供的 `INFORMATION_SCHEMA.LIBRARIES`，备份失败。切换到容器内匹配版本的客户端后，生成并校验了完整压缩备份，备份留存在任务私有目录。备份校验完成前未执行迁移。原 8000 和 5190 进程已正常停止，迁移前确认目标库经 TCP 的会话数为 0。备份完整性记录（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/backup-integrity.json`）
- 执行已批准的 Alembic 后继 `e8c6b2a4d019`。核对备份记录与表结构前像后，迁移先逐条核验回填的 `series.meterId`，再删除旧 `meter_id` 列和其索引。迁移后复核一条存量曲线组的全部绑定，8 张受保护的能耗表数据摘要一致。迁移日志（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/migration.log`） · 采用校验摘要（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/adoption-verification.json`）
- 将 012 r2 rework2 补丁 `4cca832b89ec970adbe8757002c94bae6a0154da091c1a3064f76e3f106763ca` 与 013 r1 rework1 补丁 `59ff6dfe5ef90802dea4c1529165432afd25fc8a487de6fc5cd469e8685b754e` 合入正式工作树。两份补丁共 30 个文件的后像全部匹配，`git diff --check` 通过，保留原有并行改动。整合以工作树变更记录。
- 后端在原 Terminal 标签页 `ttys000` 恢复 8000，前端在 `ttys001` 恢复 5190。8000 的运行时 OpenAPI 有 8 个相关 v1/v2 操作，两版曲线读取在未登录时均返回 401，5190 实际代理也返回 401。5190 上的已整合前端源码与统计概览入口返回 HTTP 200。正式工作树前端模块测试 137 项通过，失败、取消、跳过和待实现各 0。采用校验摘要（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/adoption-verification.json`） · 正式前端测试（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/formal-frontend-tests.log`）

本机 dev 已采用上述精确补丁和迁移版本。本轮运行核验覆盖接口装配、未登录鉴权、代理及页面加载。未执行真实业务写入、创建五图配置或登录后验收。此前隔离验收及当时的待采用记录继续留作历史证据。

### 任务资源收尾（同日）

正式切换核验完成后，协调者核对隔离预览脚本、工作目录及无活动连接，停止专用 55373 进程（PID 58861）。任务专用 55372 容器 `arch-energy-012-r2-dev-mysql`（ID `2a701ac71b2ae85fa192c55320bd4ded5c3031b623ec106082d35d9ebc4f1f3f`）已停止并移除，其数据目录使用临时内存存储。收尾后确认原 3307 容器仍在，正式 8000 和 5190 仍监听。采用备份、补丁、候选及核验材料保留在任务私有目录。

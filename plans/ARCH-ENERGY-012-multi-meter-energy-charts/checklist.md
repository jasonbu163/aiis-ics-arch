# ARCH-ENERGY-012 r2 独立 Verification

> 终验后按授权清退 `.local/ARCH-ENERGY-012/` 临时材料。文中路径仅供追溯，验收以本目录的正式记录为准。

**qa_failed · F-QA1-001 · 交回 Development。** 2026-12-11，macOS，fresh context。正式树尚未整合；本轮隔离验证不构成 Human Owner 验收。

| 身份 | 已复核值 |
| --- | --- |
| spec SHA-256 | `3d0a94c08c4fe266d0da15f7b42688d51a4de1036c84154f733355a1be47e475` |
| 候选目录及基线 | `.local/ARCH-ENERGY-012/dev/`，`4c143632653e67f9d3d866752229c700bc287a81` |
| patch SHA-256 | `26f4c8f95c9afb0a93c014b47c6453ad60a115367d8751f569267136708c88a2` |
| manifest SHA-256 | `15fa68dc19bb21c751e39dd0620c0788cf37f61eaabec068f8cc0a62f296c796` |

## F-QA1-001　手动统计目录恢复后，重试仍等待无关配置列表

1. Chrome 打开隔离构建的统计页。让配置列表请求保持挂起，仅首次指标目录请求返回 503。
2. 点击错误提示中的 Retry。第二次目录请求成功，Search 恢复可用。此时手动统计应继续查询最近可读表计。
3. 实测目录请求 2 次、latest-target 请求 0 次、卡片 0 张。旧页面 retry 在手动模式下只等待目录，即继续 load。候选 consumption.vue 第 316 行仅在 manualChosen 且无草稿时提前执行，第 332 行等待两个请求；首次目录失败后直接重试不满足提前条件。列表一直挂起时结果一直不出现。单独点击 Search 可以查询。

可重复 Chrome 探针 `.local/ARCH-ENERGY-012/qa/retry-probe.mjs` · 实际结果 `.local/ARCH-ENERGY-012/qa/retry.log`。运行 `node retry-probe.mjs`，退出 0 表示探针成功采集观测值。修复后需独立复验 Retry 单击恢复、保留手动选择、晚到列表与晚到旧查询均不覆盖当前结果。

## 验收核对

| 项 | 本轮证据与结果 |
| --- | --- |
| AC01 | Chrome 真实设置页建五组，三电线、四体积卡；增加第二水表仍五图，增加第六组及停用后数量符合预期。 |
| AC02 | 运行候选后端聚焦测试和真实隔离 MySQL 用例，v1/v2 投影、写入、并发 PATCH、降级阻塞与恢复通过。真实前驱 HTTP 建档、升级后候选 v1 读取及降级后旧应用回读另有 Development 日志，本轮追加独立复跑的权限自动审批超时。 |
| AC03 | 后端聚焦用例通过；服务端检查整组表计、显式筛选和锁定后的 PATCH，含停用绑定。浏览器对采样拒绝后重载授权列表及清除卡片通过。 |
| AC04 | Chrome 核对 115 个读数、12 处断点、12 组同刻观测、表计图例、单位及汇总来源；七表历史读取 12 次分页、5 次汇总，最高并行 4；单卡失败、重试及乱序通过。 |
| AC05 | **失败**，见 F-QA1-001。其他已实测项包括慢列表期间点击 Search、手动选择保留、概览与单组、非法或相等日期、五秒轮询、批次防重叠、历史暂停及重置恢复；中英、桌面亮色和平板暗色由浏览器核对。 |
| AC06 | 独立运行真实 MySQL 升降级用例，1 passed。源码核对回填、原像逐组核对、提交、删列及索引，再核对和推进 revision。空表、失败重试、拒绝多表降级与无关后继检查均由该用例执行。27 文件前后像、补丁双向检查及新增链接通过。构建及全量前端结果引用 Development 日志。 |

## 命令与限制

- 专用 MySQL 为 127.0.0.1:55372，浏览器使用 127.0.0.1:55373 合成 API。后端使用正式项目既有 .venv 解释器，在候选后端加载任务合成环境并禁止字节码及 pytest 缓存。沙箱首次拦截回环连接与 Chrome，授权重试成功。
- `python -m pytest -p no:cacheprovider -q --basetemp=<qa>/mysql-retry tests_mysql/test_energy_curve_groups_mysql.py` 退出 0，1 passed；`python -m pytest -p no:cacheprovider -q -m no_db tests/test_energy_curve_groups.py tests/test_energy_sampling_groups.py tests/test_energy_public_reads.py tests/test_schema_maintenance.py` 退出 0，15 passed。
- `node --test tests/module-registry/energy-curve-groups.test.mjs` 通过 4 项。`node browser-check.mjs`、`node browser-points-check.mjs`、`node browser-refresh-check.mjs` 在 QA 目录顺序退出 0。`python3 verify-candidate.py` 核对 27 个文件成功。
- Development 的前端全量候选为 123 passed、14 failed；基线为 132 passed、3 failed。三项价格失败已存在，一项采样组源码断言引用旧结构，十项统计页用例包含已退出的内部状态或装载时序。第 46 项关联的重试行为已通过正常界面重现；不能将全部新增失败归于旧测试。本轮未逐项重新运行全部旧测试，也未据此推断所有其余断言均有等价覆盖。Development 生产构建退出 0。
- QA 运行日志与截图 `.local/ARCH-ENERGY-012/qa/`；Development 原版 v1 HTTP 日志 `.local/ARCH-ENERGY-012/predecessor-http.log`。

Development 修复后以新候选摘要交接 fresh Verification。正式源码、真实服务、数据库采用及 Owner 验收均待后续。QA 的浏览器进程已退出；保留上述 QA 目录及任务原有候选、合成预览与数据库资源供修复、复验及 Owner 检查，验收并持久化证据后按任务范围回收。

## QA2 · r2 rework1 · 2026-12-11

**qa_passed。F-QA1-001 已在原 Chrome 探针复验关闭。** 交 Human Owner 验收本次隔离候选。前端模块全量仍有 14 项失败，详见下文。QA1 以上文字及当时的失败结论原样保留。

本轮 fresh context 独立读取 r2 交接。规格 SHA-256 为 `3d0a94c08c4fe266d0da15f7b42688d51a4de1036c84154f733355a1be47e475`。完整补丁为 `2a950e7c7ae36e6332835e14fb91520320d5ee56278b46916e8b48a7b7b0d0b9`，逐文件清单为 `d76f2d68719d536f7cc067cecdb91f1c677dbf82ee6d00788e8d0ee631e824f9`。隔离候选和正式 HEAD 与 QA1 相同。逐一比对两次清单的路径、正式树前像、本次候选磁盘和 Git index 后像，共 27 项。只有 consumption.vue 后像变化，从 `d5dca7e8ad0f9f5824a86d6d0c6e6f7993e1ab8277d3c57d1417bef0101602b0` 变为 `cdfcfa2059f81838c88376c16a9f227cb40dba82d8b1c7f4369b47a9485b8adf`。正式树正向和候选反向 git apply --check、候选 git diff --cached --check 全部退出 0。

| 验收项 | 证据及结论 |
| --- | --- |
| AC01 | macOS Chrome，55373 合成 API。真实配置页新建五组，核对电量三条线，第二水表加入后仍为五图。第六组启用和停用使卡数依次为六和五。 |
| AC02、AC03、AC06 | 后端、迁移、合同和测试的文件后像与 QA1 相同。沿用 QA1 在 55372 专用 MySQL 8.4.6 的 1 passed 及后端聚焦 15 passed，含 v1/v2、权限、并发编辑、回填后删列、DDL 中断、降级和样本保护。本轮未再运行数据库。真实前驱 HTTP 写入和旧应用回读的独立复跑仍受 QA1 所述限制，证据为 Development 日志。本轮 Chrome 重验授权丢失和单卡失败恢复。 |
| AC04 | 浏览器按表计核对 115 个值与时间，12 处断点和 12 个同刻记录。七表历史查询 12 次样本分页、5 次汇总，最高并行 4。双水表加第六组时分别为 14、6、4。 |
| AC05、F-QA1-001 | 原封运行 QA1 的 qa/retry-probe.mjs，首次指标目录返回 503，配置请求持续挂起。单击 Retry 后 2 次目录请求、1 次 latest-target、1 张卡、Search 可用。再运行 rework1/retry-regression.mjs，两次配置请求同时挂起也能绘图。切换至 meter-02 后依次释放旧样本、新配置及旧配置，最终仍为手动、图例只含 meter-02，仅最新配置可选。两条错误提示的重试按钮共用同一处理函数。Chrome 主回归及刷新脚本另核对单组、慢列表、手动筛选、上海跨日、非法及相等时间、五秒轮询、在途防重叠、历史暂停与重置恢复、英文桌面和中文暗色平板。 |

在候选前端执行 `pnpm --config.verify-deps-before-run=ignore build --outDir <qa2>/dist`（交接中的合成 Vite 变量），34 条路由合同通过，退出 0；`diff -qr` 独立构建与 55373 预览所服务的 dist 相同。能耗聚焦 `node --test tests/module-registry/energy-curve-groups.test.mjs` 4 passed，共享过程图时间轴用例 1 passed。原探针沙箱内启动 Chrome 失败，授权重试后，两套重试探针及 QA2 的 browser-check、browser-points-check、browser-refresh-check 依次退出 0。浏览器、构建、测试日志及截图 `.local/ARCH-ENERGY-012/qa2/`

全量 `pnpm --config.verify-deps-before-run=ignore test:modules` 独立复跑退出 1，123 passed、14 failed。与 QA1 候选逐行比较失败测试编号及名称完全一致。三项价格用例在基线也失败，另有一项采样组源码断言和十项基于旧统计状态或装载时序的用例。QA2 已在正常界面复核其中导致 QA1 失败的重试情形，未逐条重写或证明所有旧断言等价。全量测试结果仍为失败。

正式树尚未整合，真实环境继续运行原版。真实配置、数据库迁移和服务切换待另行授权。已关闭本轮 Chrome；保留 QA2 的日志、脚本、截图及独立构建于上述 qa2/，供 Owner 核验。原候选、预览、专用 MySQL 资源仍按 tasks.md 登记保留，待验收、正式整合及必要证据持久化后定向清退。

## QA3 · ARCH-ENERGY-012 r2 rework2 · 2026-12-11

**qa_passed，交 Human Owner 验收隔离候选。** #45 的原故障条件已在 macOS、Node 22.19、无头 Chrome、55373 合成预览复验。真实 dev 未触达，正式源码尚待整合。

- 用 shasum 核对 spec、完整补丁、清单，SHA-256 分别为 `3d0a94c08c4fe266d0da15f7b42688d51a4de1036c84154f733355a1be47e475`、`4cca832b89ec970adbe8757002c94bae6a0154da091c1a3064f76e3f106763ca`、`92b0d369decfb514cfef3e4b04e32a7e22efb77adbb40973cc05f4538e262c4d`。运行 python3 verify-candidate-rework2.py 核对全部 27 条前后像与补丁。与 QA2 归档清单相比，仅 consumption.vue 后像从 cdfcfa20… 变为 e7717138…；旧测试文件无变化。其它 AC 及后端 15 passed、专用 MySQL 1 passed 沿用上节证据及原有证明限制，本轮未操作数据库。
- 按 tasks.md 合成 VITE 变量执行 pnpm build（verify-deps-before-run=ignore，outDir 为 qa3/dist），退出 0。diff -qr 与预览 dist 字节相同。Chrome 在沙箱内启动受阻，授权后执行 node qa3/catalog-retry.mjs、qa/retry-probe.mjs、rework1/retry-regression.mjs 均成功。#45 配置请求两次，definitions/options 各一次，latest/samples 各一次，显示一张图且 Search 可用。#46 首次目录失败后第二次请求恢复；配置仍挂起时显示一张图，晚到配置和旧样本未覆盖手动选择。node rework2/catalog-authorization.cjs 通过，权限变更替换旧请求并丢弃旧响应。
- 在候选前端执行 node --test tests/module-registry/*.test.mjs，全量退出 1，123 passed、14 failed，与 QA2 失败名称相同。下列旧测试仍需收尾。#24、#41–50 建议迁移配置控件及统计入口并保留业务断言；#92、#94、#99 单列价格页基线回归。逐项结果见本轮日志。
- 24 - new configuration uses enabled catalog groups and existing references keep their keys
- 41 - energy statistics reject incomplete or non-increasing Shanghai history ranges in both languages
- 42 - energy statistics open on the latest readable meter with all filters blank and restore recent samples
- 43 - energy auto refresh follows recent captures, skips overlap, and pauses for fixed history
- 44 - a delayed automatic target cannot replace a manually selected energy meter
- 45 - initialization and retry share the readable catalog request and recover from failure
- 46 - manual statistics can retry while the curve catalog is unresolved
- 47 - energy statistics hide empty charts while retaining a successful summary and drawable zero
- 48 - leaving energy statistics prevents a delayed query from restoring the summary
- 49 - changing between groups with the same metric invalidates in-flight values and summaries
- 50 - late summaries, page results and errors cannot replace the current group and locale
- 92 - price history queries the selected day on search and restores latest on reset
- 94 - only entered prices are submitted and unset remarks and server clock remain distinguishable
- 99 - localized names support blank units and filled units display as saved

QA3 构建、浏览器与全量日志 `.local/ARCH-ENERGY-012/qa3/`。本轮 Chrome 已退出，qa3/ 独立构建及日志留供 Owner 核验；任务原预览、数据库与候选沿用前述登记，正式整合、验收及证据持久化后清退。

## Human Owner 隔离候选验收 · 2026-12-11（Asia/Shanghai）

**owner_accepted（仅隔离候选）**。协调者向 Human Owner 确认当前步骤为两份隔离候选的验收，Human Owner 回复「好的批准」。本条记录其中 ARCH-ENERGY-012 r2 rework2 经 QA3 验证的候选，完整补丁 SHA-256 为 `4cca832b89ec970adbe8757002c94bae6a0154da091c1a3064f76e3f106763ca`。验证依据见 QA3。

正式源码整合仍待办理。真实 dev 的 3307 数据库迁移（含破坏性删列）、8000 后端与 5190 前端服务切换均待单独批准和执行。

## Human Owner 最终验收 · 2026-12-14（Asia/Shanghai）

**owner_accepted**。Human Owner 确认通过已整合至本机 dev 的 ARCH-ENERGY-012 r2 rework2。见[正式整合与采用记录](tasks.md)。主会话转述的原话如下。

> 验收通过 ARCH-ENERGY-012 r2、ARCH-ENERGY-013 r1，登记 dev 五图七表手测结果，同步台账并清理临时资源。

Human Owner 确认 dev 5190 五图七表正常。以下依据主会话转述的用户手测及截图登记，查询日期为 2026-11-30，时间均为上海时间。本次登记未重跑 QA。

| 能源 | 查询时段 | 表计用量 | 完整性 |
| --- | --- | --- | --- |
| 电 | 11:37–12:07 | 20、12、8 kWh | 三表均完整 |
| 电 | 11:37–11:38 | 三表均显示「—」 | 边界读数缺失 |
| 水 | 12:10–12:40 | 6.50 m³ | 完整 |
| 氢气 | 13:00–13:30 | 12.50 Nm³ | 完整 |
| 氩气 | 13:00–13:30 | 8.60 Nm³ | 完整 |
| 天然气 | 14:00–14:30 | 18.75 Nm³ | 完整 |

额外四包未获确认，不计入手测证据。

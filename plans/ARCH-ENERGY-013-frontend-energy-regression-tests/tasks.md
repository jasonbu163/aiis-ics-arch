Task ID: ARCH-ENERGY-013
Revision: r1
Status: developer_handoff
Owner Role: Development
Handoff: r1 rework1 两批隔离测试补丁、F-013-01 补充覆盖及全量 137 项交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Acceptance Chain Reference: ../../.codex/workflows/development-lifecycle-workflow.md

# ARCH-ENERGY-013 r1 Development

> 本文中的 `.local/ARCH-ENERGY-*` 临时路径已退役，仅供追溯。正式验收证据见 [checklist.md](checklist.md)。数据库备份及校验材料单独存放于仓库外。

## 批准、基线与候选

Human Owner 于 2026-12-11（Asia/Shanghai）批准只改测试，按两批实施，并要求保持真实 dev 原状。[获批规格](spec.md) SHA-256 为 `6278c417963cfd03ea2cc036433299fc6b480a2371d99c0fbe49cacc2f1702da`，批准前草案 SHA-256 为 `6f300f2900ec29879fd24ce37eefeb63384eb1e7b58387760f92a75c0714b447`。

从 012 原候选基线 `4c143632653e67f9d3d866752229c700bc287a81` 的 Git archive 建立隔离副本，应用 012 r2 rework2 补丁。补丁 SHA-256 为 `4cca832b89ec970adbe8757002c94bae6a0154da091c1a3064f76e3f106763ca`，原逐文件清单 SHA-256 为 `92b0d369decfb514cfef3e4b04e32a7e22efb77adbb40973cc05f4538e262c4d`。逐个复核原 27 条正式前像、012 后像及 013 起始文件，结果一致。013 隔离基线全量为 137 项、123 通过、14 失败。

| 项目 | 身份及范围 |
| --- | --- |
| 正式 HEAD | `545f008615558b08d7e686dad4d96f2da3da7507` |
| 013 隔离候选 | `/Users/jason/Desktop/DreamCode/aiis-ics-arch/.local/ARCH-ENERGY-013/dev/` |
| 精确测试基线 | `72c4a2070d23224b0ca5aeabc2171b44e5d3a1bf` |
| 第一批候选 | `a370a1b52646fad06759de4e8fcec2c6d709497e`，采样组及统计两份测试 |
| 第二批与最终候选 | `5c05b7ca5463fd4b241a2be5e8a0af7f9b2b5d84`，再加入价格页测试 |
| 第一批补丁 | batch1.patch（`../../.local/ARCH-ENERGY-013/batch1.patch`），SHA-256 `f508d7d0e88f0b7b9c42007be2815f37310daa87508e1fea5e1c2c8347702d2b` |
| 第二批补丁 | batch2.patch（`../../.local/ARCH-ENERGY-013/batch2.patch`），SHA-256 `7144e98976d049410c51f667916d38e1287834b2a5f6513b21f9f2b9492ca023` |
| 完整测试补丁 | candidate-r1.patch（`../../.local/ARCH-ENERGY-013/candidate-r1.patch`），SHA-256 `1b61936464118156503fe88939029e37c85846c605d6f73388906d437becfa20` |
| 三文件前后像 | candidate-r1-manifest.json（`../../.local/ARCH-ENERGY-013/candidate-r1-manifest.json`），SHA-256 `123be2238c083bea17774e03a54b8d360961bc6154f52505c8026acdf2b0bf65` |

最终候选只修改 `energy-sampling-groups.test.mjs`、`equipment-observation-columns.test.mjs`、`price-page.test.mjs`。测试编译实际 Vue SFC，通过既有页面查询、重试、筛选、配置及翻页入口触发行为。仅替换请求、定时器及组件测试依赖，复用已安装的 pnpm 依赖。

## 原用例与断言映射

案例编号对应隔离基线的测试输出。表中的「同名」表示更新后的测试名与原名完全一致。用现有 Vue 编译器解析了这三份测试文件，再逐字节核对 24 项未触达用例的完整测试体。其余文件中的 99 项沿用基线版本，共保留 123 项未触达用例。测试名及 AST 核对（`../../.local/ARCH-ENERGY-013/testcase-audit.json`）

| 批次与编号 | 原测试名 | 更新后测试名 | 核对的业务断言 |
| --- | --- | --- | --- |
| 1 · #24 | new configuration uses enabled catalog groups and existing references keep their keys | 同名 | 旧表计指标编辑与原组键请求断言保留。通过实际曲线设置组件验证启用组可创建曲线、停用组排除新组及新增表计选择、原组和原表计仍可只改标题。 |
| 1 · #41 | energy statistics reject incomplete or non-increasing Shanghai history ranges in both languages | 同名 | 中英半选、非法、相等、倒序时间均提示且无样本和汇总请求。有效时间按 `+08:00` 传入，零汇总保留。 |
| 1 · #42 | energy statistics open on the latest readable meter with all filters blank and restore recent samples | 同名 | 可读配置按返回顺序成为默认概览，无配置时最近目标只读第 1 页 20 条。原时间窗口、按真实时间排序的图点、单点、样本不足最新值、清空表计及恢复默认保留断言。 |
| 1 · #43 | energy auto refresh follows recent captures, skips overlap, and pauses for fixed history | 同名 | 默认关闭，5 秒轮询切换最近目标且保留在途旧结果；同轮未完成时跳过轮询，历史暂停，清空重启，离页停止请求并清理定时器。 |
| 1 · #44 | a delayed automatic target cannot replace a manually selected energy meter | 同名 | 延迟最近目标不读取过期表计样本、不覆盖后续手动表计或错误状态。 |
| 1 · #45 | initialization and retry share the readable catalog request and recover from failure | 同名 | 在途时表计选项与指标分别只发一次，曲线列表重新读取；真实样本请求替身返回 403 后重新请求目录。显式竞争用例验证旧授权响应既不提交旧目录，也不清除新共享请求，最终只显示新授权表计。 |
| 1 · #46 | manual statistics can retry while the curve catalog is unresolved | 同名 | 已失败目录重新发起选项与定义请求；曲线列表仍挂起时得到零汇总和零值图点。曲线列表随后成功或失败都保留手动模式和图表。 |
| 1 · #47 | energy statistics hide empty charts while retaining a successful summary and drawable zero | 同名 | 手动空态、可用汇总及不完整原因、缺值和可画零值分别验证；无样本的保存组继续留在概览，实际曲线组件返回无数据状态及图例。 |
| 1 · #48 | leaving energy statistics prevents a delayed query from restoring the summary | 同名 | 分别延迟样本和汇总，卸载后均无结果恢复，晚到样本不启动额外汇总。 |
| 1 · #49 | changing between groups with the same metric invalidates in-flight values and summaries | 同名 | 跨表计／采样组的同名指标不串旧数据，不启动旧组汇总。新组的零值可绘制，同组换表后图例与读数归新表。 |
| 1 · #50 | late summaries, page results and errors cannot replace the current group and locale | 同名 | 旧汇总、后续分页的成功和失败都不影响当前图点、标题语言、当前汇总、加载或错误状态。 |
| 2 · #92 | price history queries the selected day on search and restores latest on reset | price history queries the selected day on search and restores all records on reset | 日期为空查询全部历史，默认每页 20 条。填草稿不查询，按日筛选、翻页和重置到第 1 页。显式选择 24 条有效，动态字段及零值／空值断言保留。 |
| 2 · #94 | only entered prices are submitted and unset remarks and server clock remain distinguishable | 同名 | 仅提交已填价格，零价、显式空备注和 `observedAt: null` 保留。服务端 UTC 回执按上海日期选择，重读现价及所选日期第 1 页 20 条并核对实际值。 |
| 2 · #99 | localized names support blank units and filled units display as saved | 同名 | 中英文提示反映留空查全部，保留名称回退、空单位、已保存单位显示与中英键对称。 |

## DEV self-check

命令及执行目录为隔离候选的 `platform-world/frontend-javascript/`，使用现有依赖。两批分别封存测试结果后继续，第一批还单独复验了 #46 的晚到列表成功和失败分支。

| 阶段 | 命令、退出码和结果 |
| --- | --- |
| 013 基线 | `pnpm --config.verify-deps-before-run=ignore test:modules` 退出 1，137 项、123 通过、14 失败。基线日志（`../../.local/ARCH-ENERGY-013/baseline-modules.log`） |
| 第一批聚焦 | `pnpm --config.verify-deps-before-run=ignore exec node --test tests/module-registry/energy-sampling-groups.test.mjs tests/module-registry/equipment-observation-columns.test.mjs` 退出 0，32 通过、0 失败。第一批聚焦（`../../.local/ARCH-ENERGY-013/batch1-focused.log`） |
| 第一批全量 | `pnpm --config.verify-deps-before-run=ignore test:modules` 退出 1，137 项、134 通过、3 失败；仅 #92、#94、#99，取消、跳过及待实现均 0。第一批全量（`../../.local/ARCH-ENERGY-013/batch1-modules.log`） |
| 第二批聚焦 | `pnpm --config.verify-deps-before-run=ignore exec node --test tests/module-registry/price-page.test.mjs` 退出 0，9 通过、0 失败。第二批聚焦（`../../.local/ARCH-ENERGY-013/batch2-focused.log`） |
| 合并后全量 | `pnpm --config.verify-deps-before-run=ignore test:modules` 退出 0，137 通过，失败、取消、跳过及待实现均 0。最终全量（`../../.local/ARCH-ENERGY-013/final-modules.log`） |
| 差异与文档 | `git diff --check`、两批补丁在临时 Git index 连续正向应用、完整补丁正向与反向核对、`node verify-cases.mjs`、`python3 verify-surfaces.py` 和本记录相对链接核对均退出 0。两种应用方式产出同一孤立 Git 树。用例核对脚本（`../../.local/ARCH-ENERGY-013/verify-cases.mjs`） · 文件核对脚本（`../../.local/ARCH-ENERGY-013/verify-surfaces.py`） |

正式前端 244 条生产和工具相关路径的聚合摘要，与本次记录的 正式源码快照（`../../.local/ARCH-ENERGY-013/formal-frontend-snapshot.json`） 相同。正式前端受版本控制配置摘要同样一致。校验也确认隔离候选 1037 条非目标跟踪路径逐字节等于 012 候选。两个阶段提交和最终补丁均只包含各批允许的测试文件。此次检查的运行环境为 Node 及模拟 API，真实服务、实际环境文件及数据库不参与测试。

## Developer handoff

按获批的 ARCH-ENERGY-013 r1 将测试基线、两批补丁、完整补丁、三文件哈希清单、原用例断言映射与验证日志交协调者。独立 Verification 可从 012 r2 rework2 已固定的基线，在其隔离副本依次应用两批并复跑聚焦和全量。013 测试尚未整合至正式工作树，真实 dev 仍使用当前运行版本。

## QA1 返工 rework1

同一获批 r1 下补充 [F-013-01](checklist.md) 的验证。对照已封存 QA1 候选，仅改变 `equipment-observation-columns.test.mjs` 中 #45 的测试体。测试 AST 差异（`../../.local/ARCH-ENERGY-013/rework1/qa1-relative-cases.json`） 验证同文件其他测试体一致。该用例为首次表计选项与指标定义各设置一个可独立释放的 Promise。曲线列表报错后，测试在两个请求都在途时触发重试，核对曲线列表发出第 2 次请求，表计选项和指标定义仍各只有 1 次。先释放选项时统计继续等待，释放原指标定义后才显示以原表计和指标为依据的手动统计结果。原 403 与晚到响应的场景及断言继续保留。

| 项目 | 身份及证据 |
| --- | --- |
| 共同基线与两批候选 | 基线仍为 `72c4a2070d23224b0ca5aeabc2171b44e5d3a1bf`，rework1 第一批 `3c612912a50a3203b66f325c34bac7325d4ad78e`，最终 `f1a0b41af1efc9ba5e76bcd2ee0a793704b82a6a`，候选工作树干净。 |
| 第一批补丁 | batch1-rework1.patch（`../../.local/ARCH-ENERGY-013/batch1-rework1.patch`），SHA-256 `380de2bcd9ecfb57d52bd90a156428afb3910b15c922856b878a6061fae87d31`。 |
| 第二批补丁 | batch2-rework1.patch（`../../.local/ARCH-ENERGY-013/batch2-rework1.patch`），SHA-256 `7144e98976d049410c51f667916d38e1287834b2a5f6513b21f9f2b9492ca023`，逐字节等于 QA1 第二批。 |
| 完整补丁与清单 | candidate-r1-rework1.patch（`../../.local/ARCH-ENERGY-013/candidate-r1-rework1.patch`） SHA-256 `59ff6dfe5ef90802dea4c1529165432afd25fc8a487de6fc5cd469e8685b754e`；candidate-r1-rework1-manifest.json（`../../.local/ARCH-ENERGY-013/candidate-r1-rework1-manifest.json`） SHA-256 `fcbf17650296b7be84e4bbc23fba41ea56e2d2214f6a02b2fda7428823bf61ed`。只有上述测试文件的后像相对 QA1 变化，新 SHA-256 为 `5257ca28e6195eab89b99e436cb36aac0fa055dff6a39fc71a0b058d4605192a`。 |
| QA1 证据保留 | 补丁、文件清单、日志及原交接快照（`../../.local/ARCH-ENERGY-013/qa1-handoff/`）。原规格和已封存的 QA1 checklist 保持原记录。 |

| rework1 DEV self-check | 结果 |
| --- | --- |
| 第一批聚焦 | `pnpm --config.verify-deps-before-run=ignore exec node --test tests/module-registry/energy-sampling-groups.test.mjs tests/module-registry/equipment-observation-columns.test.mjs` 退出 0，32 通过。日志（`../../.local/ARCH-ENERGY-013/rework1/batch1-focused.log`） |
| 第一批全量 | `pnpm --config.verify-deps-before-run=ignore test:modules` 退出 1，134 通过、3 失败，仍仅 #92、#94、#99。日志（`../../.local/ARCH-ENERGY-013/rework1/batch1-modules.log`） |
| 第二批聚焦 | `pnpm --config.verify-deps-before-run=ignore exec node --test tests/module-registry/price-page.test.mjs` 退出 0，9 通过。日志（`../../.local/ARCH-ENERGY-013/rework1/batch2-focused.log`） |
| 合并后全量 | `pnpm --config.verify-deps-before-run=ignore test:modules` 退出 0，137 通过，失败、取消、跳过、待实现均 0。日志（`../../.local/ARCH-ENERGY-013/rework1/final-modules.log`） |
| 反向对照 #45 | 在任务临时测试副本中，仅在编译 Vue 组件后的字符串中绕过目录共享。用 `node --test --test-name-pattern='initialization and retry share'` 运行该副本，按预期退出 1。测试观察到表计选项和指标定义各请求 2 次，分别违反只应发 1 次的断言。正式与候选生产文件均未改写。日志（`../../.local/ARCH-ENERGY-013/rework1/non-coalescing-control.log`） |
| 候选检查 | `git diff --check`、逐批应用与完整补丁复演、`node verify-cases.mjs`、`python3 verify-surfaces-rework1.py` 和相对链接核对均退出 0。1037 条非目标隔离路径仍与 012 逐字节一致，244 条正式前端生产及工具路径的摘要与原快照相同。文件核对脚本（`../../.local/ARCH-ENERGY-013/verify-surfaces-rework1.py`） |

协调者接收上述 rework1 候选，供 fresh-context Verification 复验 F-013-01。隔离全量结果随候选交接，真实 dev 继续运行当前版本。

## 临时资源

已清理本任务草稿补丁、转换草稿和用于补丁复演的临时 Git index。保留 `.local/ARCH-ENERGY-013/dev/`、补丁、核对脚本与日志供独立复跑及 Owner 验收。隔离副本中的 `node_modules` 是现有依赖的只读使用链接。验收及证据持久化后回收本任务副本和无依赖材料。没有为本任务启动服务或数据库。

- rework1 的日志、AST 证据及临时反向对照测试位于 `.local/ARCH-ENERGY-013/rework1/`。QA1 原补丁、清单与日志归档于 `.local/ARCH-ENERGY-013/qa1-handoff/`。本轮已清理验证补丁的临时 Git index，剩余资料随任务验收及证据保留流程收尾。

## 本机 dev 正式整合与采用记录（2026-12-11，Asia/Shanghai）

Human Owner 在同一维护窗口明确批准 012 r2 rework2 和 013 r1 rework1 的本机 dev 采用。协调者在核对 3307 目标库、备份与迁移结果后执行正式整合和服务切换。[012 本机采用记录](../ARCH-ENERGY-012-multi-meter-energy-charts/tasks.md) · 采用校验摘要（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/adoption-verification.json`）

- 013 r1 rework1 完整测试补丁 SHA-256 为 `59ff6dfe5ef90802dea4c1529165432afd25fc8a487de6fc5cd469e8685b754e`。批准的 3 份测试文件已合入正式工作树，后像全部匹配。与同期 012 补丁合计核对 30 个文件，`git diff --check` 通过，保留原有并行改动。013 补丁只含测试变更。
- 正式前端目录执行 `pnpm --config.verify-deps-before-run=ignore test:modules`，退出 0。137 项全部通过，失败、取消、跳过和待实现各 0。8000 和 5190 已在原 Terminal 标签页恢复，本轮运行核验覆盖接口装配、代理及未登录访问。正式前端测试日志（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/formal-frontend-tests.log`） · 采用校验摘要（`../../.local/ARCH-ENERGY-012/adoption-dev-r2/adoption-verification.json`）

013 的获批测试已进入正式开发工作树。此记录补充随后发生的本机采用事实。隔离验收及先前记录的待采用状态留作历史。本轮未执行登录后验收或真实业务写入。

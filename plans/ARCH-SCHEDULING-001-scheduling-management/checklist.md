Task ID: ARCH-SCHEDULING-001
Revision: r2
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification, Human Owner
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: Human Owner 已验收 r2 隔离候选，交 ARCH-SCHEDULING-002 PM 编写规格，正式整合待 Owner 确认

# 隔离候选 QA1 · qa_failed · 2026-12-14 上海

独立读取 [规格](spec.md)、[交接](tasks.md)、候选差异、源码及运行证据。基线 545f008615558b08d7e686dad4d96f2da3da7507，补丁 SHA-256 46da2488cf4b3ea40d9883864561a768901a66ff303f7064c0c6d13b4419178c。shasum -a 256 核对规格与补丁，Python 解析补丁 index 后逐个 git hash-object 对候选、git rev-parse 对基线，53 项一致，退出 0。副本内 git apply --reverse --check 会跳过文件，未作依据。

## F01 · AC05 / R05 / 规格第 5 节失败

在任务后端以 reader 机器授权 GET /api/v1/integration/scheduling/records?startDate=2026-12-15&endDate=2026-12-14，实测 HTTP 422，返回 code=422、message=Invalid record date range、errorCode=scheduling.invalid、data=null。GET records/999999 返回 404 和 scheduling.not_found。对照 GET current-shift?at=2026-12-14T01:00:00，缺时区的 422 返回 detail 数组。

候选 contracts/published/http-api/scheduling-v1/openapi.json 的 GET records 422 仅声明 HTTPValidationError，404/409 只写描述，全文没有 errorCode 字段。app/scheduling/api/routes.py 的 IntegrationRoute 实际生成另一类领域错误。OpenAPI 也未说明 startTime/endTime 为上海本地时刻、startsAt/endsAt 返回 +08:00，或六个操作分别需要 read/create。README 有文字说明，生成客户端仍缺合同。请同步运行时 Swagger 与发布合同，覆盖两类校验响应、稳定错误码、时区和操作授权，补充响应与合同一致性测试。

## 其余验收证据及限制

- AC01 核对 tasks 的启动命令、logs/resources.log 与进程工作目录。沙箱内 curl 首次连接失败，经审批重试 curl 两个回环入口均 200，lsof 确认 Vite 15391 PID 45874、Python 18321 PID 48025，docker --context desktop-linux port arch-scheduling-001-r1 确认 127.0.0.1:13317，退出 0。未操作正式服务、库或两个手测。既往无写入依赖开发隔离记录，未审计正式库。
- AC02/04 在候选 frontend-javascript 执行 pnpm --config.verify-deps-before-run=false test:modules，136 通过。后端 .venv/bin/python -B 以内联 httpx 使用专属账号请求 2026-12 月历、pageSize=5 列表与 versions，三角色月历均 16 条，列表均 5/16，admin、supervisor 可写且见 5 版次，operator 不可写且版次 403。机器 teams 无电话。脚本退出 0。审阅开发构建、浏览器脚本与输出，含旧书签、双班新增、主题、语言及横屏。本轮未独立重跑浏览器、构建和编辑流程。
- AC03/05 候选 backend-python 执行 .venv/bin/python -B -m pytest -p no:cacheprovider --noconftest -q tests/test_scheduling_contract.py，4 通过。运行 OpenAPI 32 项。核阅服务、配置页面、tests_mysql/test_scheduling_mysql.py 和日志（1 通过），涵盖同日并发、取消、空档、停用后重放、快照、跨日及幂等。未重置现存样本重跑有状态测试。AC05 见 F01，其余未作全量通过判定。
- AC06 同一内联脚本用 SQLAlchemy 只读确认 scheduling_001、UUID 7e8645fd-f770-11f1-8872-c62bf70b1b65、head ca43e5c82ad1。按 legacy_shift_id 关联两代记录核对日期、备注、分班负责人、成员原文及未知班组和开始时间，共匹配 4 条明细。复核 backfill-applied/repeat 报告，重跑已导入 4 组、2 规则、2 单，4 明细。核阅无关 revision 回退及四阶段切换日志，未重做迁移。
- AC07 只绑定隔离候选。正式 dev 未整合、未迁移、未启用。等待独立复验和 Owner 单独授权。Human Owner 最终验收待定。

本轮无新增临时资源，未清退。保留 .local/ARCH-SCHEDULING-001/ 下候选、补丁、凭据、依赖与日志，保留上述服务及同名 arch-scheduling-001-r1 容器、卷和网络，供返工复测。正式整合核对、证据持久化、终验和明确清退授权后再定向处理。

# 隔离候选 QA2 · 2026-12-14 上海

**ARCH-SCHEDULING-001 r1 · qa_passed（仅隔离候选）**。fresh-context Verification 复验关闭 F01，本阶段无遗留阻塞。基线 545f008615558b08d7e686dad4d96f2da3da7507，规格 SHA-256 ffe43bf742c38f953ecdce17c9f3dbccd121e6ba0c619992d026f6ec3dde49e5，补丁 ARCH-SCHEDULING-001-r1-qa2.patch SHA-256 910c1a219523b6c2181a112fea1931a199a779f004a20f49fa5c9a97824a47ba。根目录 shasum -a 256、Python 解析补丁 index 与 candidate-files-qa2.tsv，git rev-parse 对旧对象及 git hash-object 对候选新对象，55 项一致。下列复测在 macOS 任务目录 .local/ARCH-SCHEDULING-001/ 及 candidate/platform-world/ 对应前后端执行，成功检查退出 0。

- AC01 通过。沙箱内 curl 18321 首次退出 7，经审批重试成功。lsof -a -p 52692,45874 -d cwd 核实 Python 与 Vite 均来自候选目录。后端 .venv/bin/python -u main.py 监听 127.0.0.1:18321，前端 pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 15391 --strictPort。docker --context desktop-linux port arch-scheduling-001-r1 确认 127.0.0.1:13317。浏览器 admin API 仅经 15391。未连接正式库或操作两项手测，历史隔离依据资源记录，未对正式服务做追溯审计。
- AC02、AC04 通过。pnpm --config.verify-deps-before-run=false test:modules 共 136 通过，核对 logs/frontend-build.log 构建成功及分块警告。任务目录以 sed 删除 qa-browser.cjs 第 57–71 行和 await shot 调用，管道送 TMPDIR="$PWD" node。真实 Chrome 以纽约时区登录 admin，按上海日期进入月历并下钻、核对详情和现有白夜班工作内容、版次与班次工作区、1440×900 和 1024×768 卡头对齐、深浅色、两种字段范围、旧书签、英文菜单，operator 无新增且配置回跳。另取脚本登录及下钻部分以内联 Playwright 检查查询、重置、第二页和编辑字段打开后取消。沿用 QA1 月历 16 条对首页 5 条和 Development 双班保存证据，未重复写入。前端双语 README 的维保段仍有旧导航表述，适用于采用前，采用后以 Scheduling 段及实测为准，建议整合时澄清。
- AC03、AC05 通过。核阅服务、路由、合同、合成 push.json、tests_mysql/test_scheduling_mysql.py 及 logs/backend-test.log（1 passed）。六班次、版次复制与冻结、跨日边界、取消与停用空档、并发发布、班组与字段变更后快照、字段原键与差量更新、六路幂等、独立来源、失败无新增和停用后重放结合源码及既有隔离测试判定。未重置当日夹具重跑有状态套件。
- F01 已关闭。候选后端 .venv/bin/python -B -m pytest -p no:cacheprovider --noconftest -q tests/test_scheduling_contract.py tests/test_scheduling_openapi.py 共 6 通过，核对 26 私有及 6 机器操作权限、两组标签、响应引用、配置时刻和 +08:00 快照。执行 .venv/bin/python -B ../../../qa2-live-contract.py 核实发布 paths、schema 及安全定义与实时 OpenAPI 一致。实测缺偏移返回 422 detail，逆序区间返回 422 scheduling.invalid，缺记录 404 scheduling.not_found，既有编号异载荷 409 scheduling.replay_conflict，机器 401/403、私有 HTTP 200 业务错误、上海与 UTC 同一时点匹配一致。503 由 ASGI 测试覆盖，未更改运行服务采用状态。
- AC06 通过。.venv/bin/python -B -m alembic heads 唯一 ca43e5c82ad1。候选 Python 内联 SQLAlchemy 只读核对端口、scheduling_001、UUID 7e8645fd-f770-11f1-8872-c62bf70b1b65 和库内同一 head。四个原班组 ID 匹配；按 legacy_shift_id 关联旧表、主单和明细，比对日期、备注、各班负责人和成员、空版次及未知班组和起止，匹配 4 明细、2 单、1 日。复核 backfill-applied/repeat 的 4 组、2 规则、2 单、4 明细及非法时间、多有效规则报告。revision-independence.log 显示无关 08b19e1d001a 下读写记录 20 后回退，cutover-rehearsal.log 的旧写/新读依次为 200/503、409/503、409/200、409/503。未重放迁移或切换。
- AC07 隔离部分通过。交 Human Owner 审阅，正式 dev 尚未整合、迁移或启用。后续须另获授权核对工作树漂移、迁移图、实际构建入口及隔离复验，真实切换还需确认消费者和历史时区。未授予终验。

QA2 Chrome 已退出，无新增持久临时资源。保留 .local/ARCH-SCHEDULING-001/ 全部候选、补丁、依赖、凭据和日志，以及 15391、18321 服务和同名 arch-scheduling-001-r1 容器、网络、卷供审阅。未清退，待正式整合核对、证据持久化、终验及明确清退授权后定向处理。

## QA3 · ARCH-SCHEDULING-001 r1 · 2026-12-14

**qa_passed**。独立 fresh-context Verification，仅复验 QA2 后 AC02/04 前端差异。无新增 blocker，交 Human Owner 手测及最终验收。既有 QA1、QA2 记录与其他边界保留。

- macOS 正式树下 `.local/ARCH-SCHEDULING-001/` 执行 `shasum -a 256 *qa3.patch` 和内联 Python 按 diff --git 分段对比 QA2、QA3 并逐文件还原核对候选，退出 0。SHA-256 为 `5160a097de1f4b4628712d4e16197abc08bf5702dce44d777bba51adf04c92f5`。仅 CalendarPage.vue、ConfigPage.vue、scheduling.css、versionColumnWidth.js、scheduling.test.mjs 有变化，五份内容均一致。
- candidate/platform-world/frontend-javascript 执行 `pnpm --config.verify-deps-before-run=false test:modules`，137/137 通过。复核 logs/frontend-qa3-build.log 构建成功，保留分块提示，QA 未重建。
- 任务目录将 qa3-ui.cjs 经 sed 在内存中替换 1440 为 1270、截图前缀 qa3- 为 verify1270- 并打印列宽，管道送入 `TMPDIR="$PWD/cache" node`。首次沙箱 Chrome SIGABRT 退出 1，获准重试退出 0。Chrome 访问 127.0.0.1:15391，1270×900 中文版次列 129 px，5 条编码单行且无溢出，拖宽持久化及重置通过。仅浏览器响应模拟超长编码，232 px 截断与聚焦完整提示通过。记录与配置表上下同色等高 40 px、间隔 10 px、圆角检查通过。月历上下同色等高 40 px，空日视觉留白且有辅助名称，日期下钻通过。1024×768 深色中英文星期及边带通过。无页面异常或排班写请求。
- 正式源码未整合，未验证正式环境、迁移或切换。Chrome 测试进程已关闭。保留任务目录 logs/verify1270-*.png 五张复验证据及 Development 已登记的隔离环境、服务、数据和补丁，供手测与整合核对，验收并确认整合后按授权清退。

## QA4 · ARCH-SCHEDULING-001 r1 · 2026-12-14 上海

**qa_passed**。独立 fresh-context Verification 仅复验 [QA4 交接](tasks.md) 相对 QA3 的隔离看板差异，未发现阻塞。交 Human Owner 审阅，尚未终验。

- AC01、AC07 候选绑定。macOS 在 `.local/ARCH-SCHEDULING-001/` 执行 `shasum -a 256 *qa[34].patch`、`cmp candidate/AGENTS.md ../../AGENTS.md` 和 python3 内联逐文件比较，退出 0。QA3 摘要与历史一致，QA4 SHA-256 为 `aeacfe618bdc79701e469811276dd352d50d6d38d7b2b2ebb91e71ff32adffba`。按 diff --git 分段仅 CalendarPage.vue 和 en-US、zh-CN 两份翻译变化，三个文件均与候选源码逐字一致。
- AC02、AC04 通过。任务目录用 sed 将 qa4-ui.cjs 的 shot 换为空函数、在上月刷新后追加 await layout()，管道交 node 执行。沙箱 Chrome 启动 SIGABRT 退出 1，获准重跑退出 0。127.0.0.1:15391、Chrome 1270×900、管理员浏览器纽约时区下，标题右侧上海时间及跨日提示支持悬停、聚焦和 Escape。管理员卡头新增打开共用弹窗，默认上海当天，取消退出。操作员无新增，有刷新。刷新保持所选月，年月标题、选择月份、前后月、今天和日期下钻通过。中文星期一至星期日，独立表头与年月栏间隔 10 px，上下同色各 40 px，底栏空白且完整可见，含上月及深色英文复核。无页面异常和排班写请求。
- 本轮未重跑构建、业务写入、后端及迁移，沿用 QA3 未变范围证据。正式 dev 未整合、未切换。临时 Chrome 已退出，无新增留存。原任务目录、隔离服务及专属 Docker 资源继续保留供手测与整合，待授权整合、终验及证据持久化后按规格定向清退。

## QA5 · ARCH-SCHEDULING-001 r1 · 2026-12-14 上海

**qa_passed**。fresh-context Verification 独立复核 [QA5 交接](tasks.md) 相对 QA4 的日格变化，无阻塞。其余沿用既有验证范围，交 Human Owner 审阅，终验待定。

- AC01、AC07。在 macOS 的 `.local/ARCH-SCHEDULING-001/` 执行 `shasum -a 256 *qa[45].patch` 及 python3 按 diff --git 分段比较，退出 0。QA4 与此前一致，QA5 SHA-256 为 `a92f07bafa62399f906812d8dc90d50951698768691e9f504db61c086b26267d`。仅 CalendarPage.vue 和排班 en-US、zh-CN JSON 变化，三文件与候选逐字一致。
- AC04。沙箱首次启动 Chrome 遇 SIGABRT，授权后通过 `sed … qa5-ui.cjs | node` 内存调整截图前缀和 14 日点击位置，退出 0。Chrome 1270×900、America/New_York、127.0.0.1:15391。12 月 14 日最大 ID 21，显示两班及另有 13 条，点击格内 (5,10)；15 日最大 ID 10，显示两班及另有 1 条，点击余量。两次均进入当天排班，起止日期同日，列表总数各为 14、2，首条 ID 与日格一致，返回行日期正确。完整性按总数和筛选验证，未逐页遍历。日格按钮整体绑定日期。班组摘要、可访问名称、余量边界、英文单复数通过，无页面异常或排班写请求。
- 正式源码尚未整合，目标 dev 未切换。Chrome 已退出，复核截图保留于任务目录 logs/verification-qa5-*.png，供人工审阅。隔离服务、库与候选继续按交接登记保留，正式整合核对并终验后依授权清退。

## QA6 · ARCH-SCHEDULING-001 r1 · 2026-12-14 上海

**qa_passed**。fresh-context Verification 独立复验 [QA6 交接](tasks.md) 相对 QA5 的日格及浮层变化，无阻塞。交 Human Owner 审阅隔离候选，终验待定。

- AC01、AC07。在 macOS 的 `.local/ARCH-SCHEDULING-001/` 执行 `shasum -a 256 *qa[56].patch` 和 python3 按 diff --git 比较并还原变动文件，均退出 0。QA5 摘要与前次一致，QA6 SHA-256 为 `0c54a77ae5448fe0cc9a9e07b5d2a72a07243527c4d56c7d070404fcc7c0507e`。差异仅 CalendarPage.vue、CalendarDateCell.vue 及排班 zh-CN、en-US JSON，四项内容与运行候选逐字一致。
- AC04。首次沙箱 Chrome 启动 SIGABRT，授权后执行 `sed 's/qa6-popover/verification6-popover/g' qa6-ui.cjs | node`，仅改截图前缀，退出 0。15391 隔离月历空日无浮层，非空日延迟打开，12 月 14 日实际记录总数、分组 ID 顺序及最新标识通过。浏览器内扩展响应后，格高统一 88 px，最新两班、余班与余条分列，长名省略，浮层七班完整换行、五种常用编码异色且首标签与日格同色。焦点打开、End 滚动、鼠标滚动、Escape 回焦、深色英文及点击进入对应日期 records URL 通过。无页面异常或排班写请求。
- 本轮仅验证上述增量，未重跑完整列表分页、构建、数据库及切换演练。正式源码尚未整合，目标环境未切换。浏览器退出，截图保留在 `.local/ARCH-SCHEDULING-001/logs/verification6-popover-*.png` 供审阅，既有隔离服务、专属库与任务目录按交接保留，待正式整合、终验及获准清退后回收。

# ARCH-SCHEDULING-001 r2 · qa_passed · 2026-12-14 上海

独立 fresh Verification 依据 [规格第 11 节](spec.md) 和 [r2 交接](tasks.md)。macOS 本机隔离候选，以下检查退出 0。shasum -a 256 核对规格 036a93f3967c3ceffaaf9b8211ec1c5e8bf55276b4d401733c669142c7aa8bb7 和补丁 0209a943edaf3c98f7d0f5a8356aa043193087810f7e5f6bd09bfefe195ed541。patch-baseline 下执行 git --git-dir=../patch-repository --work-tree=. apply --check --whitespace=error ../ARCH-SCHEDULING-001-r2.patch。Python 解析补丁 index 并逐项 git hash-object，57 文件匹配，相对 r1-qa6-direct-validation 的 15 项差异与清单一致，仅排班后端、样例、测试和发布合同。前端与迁移无增量，未重跑 DIRECT 界面验收。

- AC08 通过。候选 backend-python 执行 `.venv/bin/python -m pytest --noconftest -q tests/test_scheduling_contract.py tests/test_scheduling_openapi.py`，6 passed。实时与发布版路径、操作及所引用发布模型一致，六项均 Integration - Scheduling 且 security 为空数组。五个匿名 GET 200，匿名 POST 在专库验证。私有 401/403、电话与审计字段投影、未采用 503 通过。
- AC09 通过。候选 backend-python 下 `zsh ../../../run-r2-qa.sh`，1 passed。限定 UUID 7e8645fd-f770-11f1-8872-c62bf70b1b65、库及用户 scheduling_r2_qa。2031-03-15 六并发同号仅新增一主两明细，来源 integration。旧来源独立且保留、旧共享编号复用、异载荷 409、配置变化后重放、伪造头无效、伪造来源及非法请求 422 无残留。仅验证专库现有结构下接口行为。
- AC10 通过。专库测试前后分别执行 `PYTHONPATH="$PWD" .venv/bin/python ../../../r2-live-read.py`。Swagger 与前端 HTTP 200，手测库 scheduling_001 只读两次均 19 条、最大 ID 24，2026-12-19 integration 为 0。lsof -nP 核对 13317、15391、18321 均仅监听 127.0.0.1。

无阻塞。交 Human Owner 在 http://127.0.0.1:18321/docs 的 Integration - Scheduling 使用 POST /records，无需 Authorize，保留 12 月 19 日首次推送。所有可达调用者共享编号并可读写，切换前须核对历史回执。正式源码尚未整合，正式迁移、网络采用和终验均待授权。

未回收资源。保留 .local/ARCH-SCHEDULING-001/、上述监听及 arch-scheduling-001-r1 容器、卷、网络和两库供手测与恢复，待正式整合、验收及清退授权后定向回收。

## ARCH-SCHEDULING-001 r2 · Human Owner 验收登记 · 2026-12-15 上海

Human Owner 本轮原话如下。

> 验收 ARCH-SCHEDULING-001 r2。按你的建议发起 ARCH-SCHEDULING-002 的 STD 任务，先让 PM 出 spec.md，正式数据库先只读盘点，等我确认后再整合。

`owner_accepted` 仅覆盖 r2 隔离候选。日期双提示明确保留，已生效排班的停用场景仍待用户补测。本次仅转录决定，`shasum -a 256` 核对规格与补丁均符合上节摘要，退出 0。未重跑测试，原 QA 结论不变。

正式源码尚未整合，目标环境未切换。ARCH-SCHEDULING-002 先由 PM 编写规格，正式数据库仅限只读盘点，整合待 Owner 确认。未新增或回收临时资源。保留上节所列 `.local/ARCH-SCHEDULING-001/`、隔离服务及数据库资源供 002 使用，待整合核对完成、无后续依赖且获清退授权后定向回收。

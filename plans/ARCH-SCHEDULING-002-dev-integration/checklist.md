Task ID: ARCH-SCHEDULING-002
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 已验收 ARCH-SCHEDULING-002 r1，协调者执行获授权的资源清退

# 独立验证

2026-12-15 上海时间，Verification 使用 fresh context 在 [Development 交接](tasks.md) 后复核 [r1 规格](spec.md)。技术验证通过，无实现 blocker。AC06 的 Owner 本人创建结果仍待记录。未授权正式采用。

## 验收证据

- AC01 通过。正式树 HEAD 545f008615558b08d7e686dad4d96f2da3da7507，未提交。sha256sum 核对 001 r2 与 002 r1 补丁符合交接，002 为 02660c8cff0721205e3638afe942abaf1953ffc992a94c7e5edab114d34e2d9e。diff 仅第 1939 行替换父 revision。sha256sum -c evidence/candidate-files.sha256 全部 57 项一致，git apply -R --check 检查 002 补丁及 git diff --check 均退出 0。未覆盖公共主题、Day.js 或实际环境文件。整合授权见规格第 5 节。001 保留，额外 schema 见下。
- AC02 通过。正式 backend-python 使用 .venv/bin/python -B 调用 ScriptDirectory('alembic').get_heads() 返回唯一 ca43e5c82ad1，父 e8c6b2a4d019。复核 MySQL 8.4.6 的 migration-* 日志及 heads-and-tables.txt，空库和能耗前置两条链到达相同 head，六张表。cmp unrelated-before.sql unrelated-after.sql 退出 0。运行时沿用 r2，采用依赖检查开关，未新增全库版本约束。
- AC03 通过。复核 backfill-{dry,apply,reapply}.json，旧规则 1/2 对应 legacy-rule-1/2，规则 2 非法时间、两条同时有效有告警。重跑已导入班组 4、规则 2、记录 2，明细核验 4，cmp legacy-source.sql legacy-after.sql 退出 0。历史时区未证实，保留原值。正式库沿用 PM 只读快照 e8c6b2a4d019，三表各 0，无新表。切换前重查，非空先审映射及异常，空则免回填。异常先停新写，保留两侧数据对账，再决定恢复旧写。
- AC04 通过。正式后端 .venv/bin/python -B -m pytest --noconftest -q -p no:cacheprovider tests/test_scheduling_contract.py tests/test_scheduling_openapi.py 通过 6 项，正式前端 node --test tests/module-registry/scheduling.test.mjs 通过 2 项。核对 routes.py 私有权限、Integration - Scheduling 和前后端默认关闭。复核 mysql-contract、live-setup、frontend-build、frontend-test 和 browser-regression 日志与浏览器脚本，隔离 MySQL 1 项、模块 141 项通过，构建成功有体积提示。覆盖六项免凭据、重放冲突、旧写暂停、看板双提示、筛选分页、上下栏版次列、漏填定位及中英亮暗。
- AC05 通过。独立 curl GET 18322 的 /api/v1/integration/scheduling/effective-config 在 2026-12-15 和 16 均为空版次、0 班次，records/4 仍为版次 3、2 班次。RecordDialog.vue 无版次禁保存。复核浏览器断言及成功日志，停用后公有 HTTP 409、私有 HTTP 200 业务码 409，均 scheduling.no_version，次日凌晨仍匹配夜班。待生效取消沿用 001 r2 结果，Owner 已生效停用手测为 001 #8，002 #3 为自动验证。
- AC06 技术路径通过。curl 检查 15392/scheduling/calendar、18322/openapi.json、8000/openapi.json 和 5190 均 HTTP 200。沙箱直连失败后经授权重试成功，查询脚本首次变量 path 干扰 zsh PATH，改用 endpoint 后成功。隔离生产构建已验证创建及读回 #4。Owner 待使用 schedule_admin 在 http://127.0.0.1:15392/scheduling/config 建立并启用覆盖 2026-12-16 的 OWNER-R1，配置白班及跨日夜班，在 /scheduling/calendar 选该日、班组并保存，再到 /scheduling/records 按同日核对编号、版次、班组及时间。QA 未占用该日。
- AC07 通过。正式源码已整合，正式业务尚不可用。正式迁移、备份恢复核实、停旧写、调用方和 5190 代理可达范围确认、角色配置、开启前后端及服务切换仍待单独授权。未重跑迁移、浏览器写入或构建，相关结论来自同摘要候选的交接证据，未访问正式数据库或更改服务。

## 资源

QA 无新增或回收资源。保留 .local/ARCH-SCHEDULING-002/ 下补丁、候选、evidence、凭据，15392/18322 及 arch-scheduling-002-r1 容器、卷、网络和 13327 两库。001 入口、原库和其中额外的 scheduling_002_full、scheduling_002_rehearsal 及对应账号保持原状。用于 Owner 复验与追溯，验收后确认凭证留存、无依赖且另获授权再定向清退。

## 2026-12-15 正式 dev 采用补充复核

ARCH-SCHEDULING-002 r1，fresh-context Verification。依据 Owner 单独授权及 tasks.md 末段，正式采用复核维持 `qa_passed`，无新增 blocker。以下更新先前待采用状态。

- AC01、AC04。git diff --check 退出 0。复核正式后端 security.py 与前端 auxiliary/manifest.js 的采用条件。沙箱 curl 初次退出 7，获准在宿主机执行 lsof -nP -iTCP:5190 -iTCP:8000 -sTCP:LISTEN 和 curl --noproxy '*' GET 成功。两端仅监听 127.0.0.1，5190/scheduling/config 为 200，两端 /api/v1/integration/scheduling/teams 均为 200，8000/api/v1/scheduling/records 匿名为 401。后续启动须保持回环，3307 原有发布范围沿用 Development 披露。
- AC02、AC03。核对 adoption 下 formal-preflight、post-pause-pre-migration、formal-post-adoption 和 formal-empty-adoption JSON。同一 MySQL 8.4.6 指纹 ac2319a3fdc8，唯一 revision 从 e8c6b2a4d019 到 ca43e5c82ad1，74→80 表，旧三表全空可跳过回填，新表仅字段 1 条，会话偏移 28800 秒。正式完整备份 shasum -a 256 与 backup-verification.json 及 tasks.md 一致，gzip -t 退出 0。未试恢复，排除 incomplete 文件。
- AC04–06。paused-http.log、adopted-http.log 与 formal-browser.log 记录公共接口 503→200、旧读 200、旧写 auxiliary.conflict 和五页渲染通过。登录态及写保护依据交接证据，未读取密钥、连接数据库、复跑写入或切换。AC05 沿用隔离结论。正式入口可用，交 Human Owner 建班组、配置并发布版次后创建排班，核对同日列表和详情，最终验收仍待 Owner。
- AC07。QA 无新增或回收临时资源。保留上述 001、002 全部资源及 .local/ARCH-SCHEDULING-002/adoption/ 备份、配置副本和证据，供复验与回退，待验收后另行授权清退。

## Human Owner 最终验收

> 验收 ARCH-SCHEDULING-002 r1 和 ARCH-SCHEDULING-003 r1。授权清退三个任务的临时资源，保留正式数据库备份及必要验收证据。

本条仅记录 Owner 对 ARCH-SCHEDULING-002 r1 的决定。AC06 已完成。据协调者转交的 Owner 正式页面截图及本会话数据库只读和 HTTP 复核结果，正式 dev 排班 #1 使用 V1，12 月 15 日甲班 120、乙班 100，12 月 16 日 02:00 跨日读回乙班。独立 QA 结论保留。

本次仅补录验收，无新增或回收临时资源。协调者负责清退 001、002、003 临时资源，保留正式数据库备份及必要验收证据，实际清退结果以协调者核对为准。

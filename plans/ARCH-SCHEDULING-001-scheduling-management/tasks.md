Task ID: ARCH-SCHEDULING-001
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: 排班公有 API 免凭据、Swagger 与来源幂等增量完成，交 fresh-context Verification

# 排班管理 Development r2

使用 [Human Owner 批准的 r2](spec.md#114-r2-批准)，批准版规格 SHA-256 为 `036a93f3967c3ceffaaf9b8211ec1c5e8bf55276b4d401733c669142c7aa8bb7`。基线 Git `545f008615558b08d7e686dad4d96f2da3da7507`，以 r1 QA6 加两次 DIRECT 后的候选继续，原完整补丁 SHA-256 为 `a7b43773c8f3d58cf9293b8b2deab62c1d7d4705dab9573f1c16281c2f2f2bca`。下方保留 r1 交接历史。

- 隔离工作树为 [candidate](../../.local/ARCH-SCHEDULING-001/candidate/)。
- 完整可恢复补丁为 [ARCH-SCHEDULING-001-r2.patch](../../.local/ARCH-SCHEDULING-001/ARCH-SCHEDULING-001-r2.patch)，SHA-256 为 `0209a943edaf3c98f7d0f5a8356aa043193087810f7e5f6bd09bfefe195ed541`。从固定 Git 基线复核 `git apply --check --whitespace=error` 通过。完整补丁共 57 个文件。
- 相对 r1 QA6 加两次 DIRECT 的 [增量清单](../../.local/ARCH-SCHEDULING-001/candidate-increment-r2.txt) 为 15 个文件。排班后端涉及 `api/routes.py`、`api/contract.py`、`api/security.py`、`config.py`、模块双语 README、三套环境配置样例、`tests/test_scheduling_openapi.py` 及 `tests_mysql/test_scheduling_mysql.py`。发布合同涉及 Scheduling 双语 README、`openapi.json` 和 `examples/push.json`。
- 六公有操作取消调用凭据，运行与发布 Swagger 均使用精确分组 `Integration - Scheduling`、`security: []` 及既有 503。公有推送由服务器登记 `integration`，共用原来的来源和外部编号唯一约束及请求指纹。历史来源保留原值。私有标签、平台会话和 `scheduling.read/write/config` 权限沿用 r1。
- 排班列表沿用原有来源展示，能够显示新的 `integration` 来源；r2 保留 QA6 和 DIRECT 的前端、数据库结构及迁移文件。隔离后端运行配置移除了已退役的 Scheduling 授权项。

## r2 Development 自检与交接

| 范围 | 命令与实测结果 |
| --- | --- |
| 生成与静态验证 | 候选 backend-python 执行 `PYTHONPATH="$PWD" .venv/bin/python ../../../publish-openapi.py`，成功从项目应用生成发布 OpenAPI。 `.venv/bin/python -m compileall -q app/scheduling tests_mysql/test_scheduling_mysql.py`、任务补丁差异和应用检查均退出 0 |
| AC08 单测与合同 | 候选 backend-python 执行 `.venv/bin/python -m pytest --noconftest -q tests/test_scheduling_contract.py tests/test_scheduling_openapi.py`，6 passed。覆盖公开错误信封、采纳开关、时间、六公开操作、私有令牌和权限元数据、实际路由与发布合同一致性 |
| AC08、AC09 真实 MySQL 回归 | 执行 `zsh .local/ARCH-SCHEDULING-001/run-r2-qa.sh`，1 passed。应用以真实 FastAPI ASGI 入口及 MySQL 访问 `scheduling_r2_qa`。合成日期为 2031-03-15。六个免凭据操作、私有 401/403、公有响应投影、跨日边界、同号并发六请求恰好新增一条、等价重放与同号异载荷 409、旧机器来源独立、旧 `integration` 同号复用、忽略伪造认证和来源头、配置变化后重放、失败主表和明细条数不变及未采用 503 均通过 |
| AC08、AC10 运行入口及手测保护 | 候选 backend-python 执行 `PYTHONPATH="$PWD" .venv/bin/python ../../../r2-live-read.py`，退出 0。Swagger 和 Web HTTP 200。实时 Swagger 六项与发布合同一致。五条公有 GET 无凭据返回 200，私有 GET 无会话返回 401。只读核对 `scheduling_001` 前后均 19 条排班、最大 ID 24，2026-12-19 的 `integration` 记录为 0。Development 所有推送测试均在专属 QA schema。15391 前端进程 PID 45874 保持，同时刷新 18321 后端至 PID 98308 |
| QA schema 结构准备 | 历史全链条演练到 Observation 回执迁移时触发实例级元数据可见性要求。保留 QA 账号的库内权限，实际验证使用在相同 QA schema 中已建立的平台认证表，再通过 `r2-qa-init.py` 直接执行候选排班迁移 `ca43e5c82ad1` 的 DDL 和默认字段种子。仅用于 r2 接口回归，未对 QA 全库迁移定版，未改变 r1 已验证的迁移链 |

[候选 Swagger](http://127.0.0.1:18321/docs) 和 [候选页面](http://127.0.0.1:15391) 保持回环可用。Verification 从上面的补丁 SHA 与候选检查，执行合同测试和 QA 专用脚本。脚本以服务端 UUID `7e8645fd-f770-11f1-8872-c62bf70b1b65`、`scheduling_r2_qa`、受限用户核对数据库身份，QA 凭据在忽略的 `.local/ARCH-SCHEDULING-001/r2-qa-mysql.env` 内。运行前端继续使用隔离手测账号文件 `qa-accounts.json`。在 18321 和现有手测 schema 仅做只读核对，保留 **2026-12-19** 的首次公有成功推送给 Human Owner。

正式 dev 业务源码和运行配置未整合。正式环境采用和网络可达范围仍需另行批准。切换前应对账旧机器来源的成功回执，避免不同来源下同一外部编号被重新登记。由于公有调用者共享编号空间，接入方需使用稳定且跨调用者唯一的编号。

## r2 临时资源

- 本轮未清退已有任务资源。旧的后端监听由 r2 替换，保留任务专属 Docker 容器、卷及网络 `arch-scheduling-001-r1`，数据库监听 `127.0.0.1:13317`，容器中已有手测库 `scheduling_001` 和本轮新增专用 QA schema `scheduling_r2_qa`。保留本地候选、补丁、校验脚本、日志和前后端回环进程，供独立验证及 Owner 检查候选。
- 本轮自动审批有一次超时，精简为已核对目标的 QA 脚本后重试成功。旧的临时后台启动随会话退出，最终以独立持续执行会话恢复，并再次验证实际客户端请求。
- 清退待用户允许正式整合并确认候选已采用，完成验收及证据保留后再按任务授权执行。常驻库及其他手测服务无需回收。

---

# 排班管理 Development r1

## 获批规格和交付候选

使用 [Human Owner 批准的 r1](spec.md#10-风险待核对与审批)，规格 SHA-256 为 `ffe43bf742c38f953ecdce17c9f3dbccd121e6ba0c619992d026f6ec3dde49e5`。固定基线为 Git `545f008615558b08d7e686dad4d96f2da3da7507`。从已提交基线用 `git archive` 创建候选，没有混入正式树其他任务的未提交改动。当前开发交付全部候选源码在 [candidate](../../.local/ARCH-SCHEDULING-001/candidate/)。

| 交接物 | 值 |
| --- | --- |
| [候选补丁](../../.local/ARCH-SCHEDULING-001/ARCH-SCHEDULING-001-r1-qa6.patch) | SHA-256 `0c54a77ae5448fe0cc9a9e07b5d2a72a07243527c4d56c7d070404fcc7c0507e` |
| [精确变更清单](../../.local/ARCH-SCHEDULING-001/candidate-files-qa6.tsv) | 57 个文件 |
| Alembic | 基线先行 revision `63ee9a7124d0`，候选唯一 head `ca43e5c82ad1` |
| 前端 | [隔离排班](http://127.0.0.1:15391/scheduling) |
| 后端及 Swagger | [隔离 Swagger](http://127.0.0.1:18321/docs) |
| 候选登录 | 使用任务私有 `qa-accounts.json` 内的 `admin`、`supervisor`、`operator` 三个合成账号。机器授权在私有 `qa-machine-grants.json`，含读写、独立来源、只读、只推送。凭据未进入补丁或公有文档 |

候选基线通过 `git apply --check`，补丁内容通过 `git diff --check`。该结论绑定原基线，正式整合前由后续授权触发，届时须重新核对正式树及并行 Alembic 变更。正式 dev 当前保持本轮实施前的状态，本轮仅写入批准的任务角色文档及 `.local/ARCH-SCHEDULING-001/`。

## 实施范围

| 候选区域 | 实际交付 |
| --- | --- |
| `platform-world/backend-python/app/scheduling/` | 正式 Registry、26 私有及 6 公有操作、Swagger 两类标签、独立机器 Bearer 及平台角色。实现生效版次解析、待生效取消、同日起用冲突、字段差量合并、跨午夜、排班快照、幂等推送 |
| `alembic/versions/20261214_1200_ca43e5c82ad1_scheduling_management.py` | 六张 `scheduling_` 表，工作内容字段、同日发布约束、快照和历史数据索引 |
| `scripts/scheduling_migration/main.py`、辅助旧 API | 目标库身份校验、只读演练及幂等回填。保留旧模型和旧读，旧写暂停后返回平台冲突。迁移不认定未证明的班组和时间，冲突进入报告 |
| `platform-world/frontend-javascript/src/app/scheduling/`、旧辅助 manifest | 复用正式 UI 和账号体系的月历、数据和上下卡配置工作区。实际调用隔离后端。旧书签分别经过旧授权和新授权。侧栏仅在显式采用后隐藏辅助分组 |
| 公有合同、索引、README、回归测试 | 独立 OpenAPI、双语合同、合成示例、运行及切换说明、独立接口及浏览器测试证据 |

实现使用同日唯一的生成列 `publication_day`，已取消的未来版本不占用。同日生效后停用会形成空档，前版不会回退生效。网页记录列表附实际用户 `canWrite` 和来源选项。新创建的排班时间取配置计算结果，历史输入时间无法核实时以空值和旧表追溯记录保留。前端延用原型交互和共享组件，公共壳按当前正式代码渲染。启用起点采用现有角色和显式后端、前端设置。

## DEV self-check

以下命令从候选项目根执行，环境和证据在 [任务日志](../../.local/ARCH-SCHEDULING-001/logs/)。运行性测试使用 MySQL 8.4.6、Python 3.13.3、pnpm 11.11.0 和隔离 Google Chrome。

| 验证 | 命令及结果 |
| --- | --- |
| 后端静态与合同 | `.venv/bin/python -m app.module_preflight --project-root "$PWD" --check-only`、`.venv/bin/python -m compileall -q app/scheduling scripts/scheduling_migration` 均通过。 `.venv/bin/python -m pytest --noconftest -q tests/test_scheduling_contract.py` 通过 4 项。实际 OpenAPI 生成 32 项排班操作和独立机器 Bearer |
| 空库和旧数据迁移 | 任务内 `rehearse-upgrade.py` 在空 MySQL 补齐旧维护保护后升级至 `63ee9a7124d0`，注入合成旧表后升级至候选 head。 `python -m scripts.scheduling_migration.main` 以实际 UUID 和 schema 演练只读、回填和重跑。迁移 4 班组、2 规则、2 同日排班、4 明细。异常报告含单条非法班次时间及多条有效旧规则。重复运行列为已迁移且无新增。证据为 `logs/alembic-*.log` 和 `logs/backfill-*.json` |
| 公私有 HTTP / MySQL | `TESTING=false SCHEDULING_QA_FIXTURES="$PWD/../../.." SCHEDULING_QA_DB_UUID=7e8645fd-f770-11f1-8872-c62bf70b1b65 .venv/bin/python -m pytest -qx tests_mysql/test_scheduling_mysql.py` 通过。场景包括真实账号登录、机器和用户相互拒绝、6 路并发幂等、跨来源、事务失败无新增、停用后重放、跨日边界、两个版次同日并发、历史快照不变、字段停用和分页。运行需要当日从任务合成基线重新准备，现存候选已留下测试记录和版次 |
| 无关数据库迁移 | 任务内 `qa-revision-independence.py` 在同一独占库安装临时无关 revision `08b19e1d001a` 后通过真实 API 创建和读取排班，随后仅撤回这条演练 revision，恢复 `ca43e5c82ad1`。脚本及临时 revision 不计入候选补丁 |
| 切换和回退冻结演练 | 任务内 `qa-cutover.py` 使用单独 ASGI 实例及任务库执行四阶段路由检查。旧写启用时旧写 200、新读 503。暂停旧写后旧写 409、新读仍 503。采用后旧写 409、新读 200。冻结回退阶段旧写 409、新读 503。四阶段旧读均可用，结果见 `logs/cutover-rehearsal.log` |
| 前端组件与构建 | `pnpm --config.verify-deps-before-run=false test:modules` 通过 136 项。 `pnpm --config.verify-deps-before-run=false build` 退出 0。Vite 提示部分前端分块超过 500 kB，无构建错误 |
| 隔离浏览器 | `node ../../../qa-browser.cjs` 退出 0。实际登录，按上海业务日显示月历并下钻、打开详情、白夜班分别保存、切换配置工作区、班次卡头桌面与平板横屏同排、深色主题、EN、只读用户及旧书签检查均通过。浏览器请求只经候选 Vite origin。截图为 `candidate-{calendar,records,detail,config,shifts,tablet,english}.png` |
| 连接和隔离 | [资源核对](../../.local/ARCH-SCHEDULING-001/logs/resources.log) 验证前后端进程工作目录、候选专属端口、独占网络卷及常驻 MySQL 3307 映射。MySQL 探针在写入前比对 schema 和 server UUID，前端 Vite 显式代理到候选 18321 |

第一次前端安装因基线未批准 `core-js` 可选脚本提示而退出。后续用 lockfile 离线安装并以命令行关闭对未批准脚本的失败处理，保持跳过脚本，恢复 pnpm 自动改动的 workspace 文件。常规构建和浏览器已在恢复后的源码上通过。旧迁移需满足既有独占窗口、上海时区及全局元数据可见性，演练用本任务容器独立迁移账号处理。较早的单元测试夹具曾在本任务容器额外准备 `aiis_ics_architecture_test`，最终纯单测绕开通用建库夹具。该数据库与任务容器同属清退范围。

## QA1 F01 修复与再次交接

QA1 检查的补丁 SHA-256 为 `46da2488cf4b3ea40d9883864561a768901a66ff303f7064c0c6d13b4419178c`。F01 修复在获批 r1 范围内。QA2 补丁 `ARCH-SCHEDULING-001-r1-qa2.patch` 保留，SHA-256 为 `910c1a219523b6c2181a112fea1931a199a779f004a20f49fa5c9a97824a47ba`。

- 公有 OpenAPI 为领域状态 404、409、422、503 声明带稳定 `errorCode` 的响应模型。机器鉴权的 401、403 声明 `detail` 响应。可能同时发生领域验证和请求验证的 422 操作使用两类 schema 的联合。私有 OpenAPI 保留现有 HTTP 200 平台业务错误信封，并声明与成功响应的联合。
- 六项机器操作分别标注 `read` 或 `create`，私有操作标注各自的 `scheduling.*` 权限。班次配置时刻明确为上海本地时刻，排班快照起止时间包含 `+08:00`。时点入参校验带偏移的 RFC 3339，接入时统一到上海时区。超出存储范围的时点使用框架 422 响应。
- 从实际组合根重新生成发布版 OpenAPI，并更新双语合同。新增测试覆盖两种 422、404、409、503、权限拒绝、发布与运行文档一致性、可达 schema 与权限标记。 `.venv/bin/python -m pytest --noconftest -q tests/test_scheduling_contract.py tests/test_scheduling_openapi.py` 通过 6 项，见 `logs/backend-qa2-contract-tests.log`。
- 已在候选后端实测运行时与发布文件一致，复核 401、403、两类 422、404、409、私有 HTTP 200 业务错误和同一时点的上海与 UTC 查询。机器冲突探针复用既有测试请求编号，临时库无新增排班。见 `logs/backend-qa2-live.log`。503 通过请求级 ASGI 测试验证。
- 新补丁通过 `git diff --check` 和原基线上的 `git apply --check --whitespace=error`，模块 preflight 和 Python 编译通过。此次只重启任务后端，监听 18321，PID 52692。任务 Vite 保持 PID 45874，MySQL 容器及数据保持现有独占范围。未改前端、迁移结构或正式服务。

## Owner 手测界面调整与 QA3 交接

本轮只修改排班前端。与 QA2 补丁逐文件比较，差异仅为 `CalendarPage.vue`、`ConfigPage.vue`、`scheduling.css`、新增 `versionColumnWidth.js` 及 `scheduling.test.mjs`。其中表格对照正式 dev 当前 40 px 上下边带、10 px 缝隙、同色和上下圆角，在排班局部对齐。共享主题文件和其他业务模块未纳入补丁。

- 配置版次列按当前表格字体测量标题及版次值，默认 112–232 px，保留共享列宽持久化和重置。版本编码保持单行，超长显示省略，悬停和键盘聚焦可显示完整值。
- 月历星期栏与底部说明栏同色等高 40 px，整体上下圆角。上海时区和跨日归属说明在底部。中文使用本地星期名称，英文使用对应简称。空日期只在辅助技术名称中说明待排班，视觉保留日期并可点击进入实际列表。
- `pnpm --config.verify-deps-before-run=false test:modules` 通过 137 项，候选实际 `build` 退出 0，仍有原有分块体积提示。日志为 `logs/frontend-qa3-tests.log`、`logs/frontend-qa3-build.log`。新补丁已在原基线通过 `git apply --check --whitespace=error`。
- 在 15391 的真实候选运行 `node ../../../qa3-ui.cjs`，验证中文、英文、桌面及深色平板月历，日期下钻、记录与配置表上下边带、版次列自动测宽、真实鼠标拖动、重置及聚焦完整值提示。超长版次校验只改测试浏览器中的单次响应。测试未发出排班写请求。见 `logs/frontend-qa3-browser.log`。
- 浏览器证据为 [中文版月历](../../.local/ARCH-SCHEDULING-001/logs/qa3-calendar-zh.png)、[版次列表](../../.local/ARCH-SCHEDULING-001/logs/qa3-versions-zh.png)、[记录列表](../../.local/ARCH-SCHEDULING-001/logs/qa3-records-zh.png)、[深色平板](../../.local/ARCH-SCHEDULING-001/logs/qa3-calendar-dark-tablet.png)、[英文月历](../../.local/ARCH-SCHEDULING-001/logs/qa3-calendar-en.png)。候选服务与专属 MySQL 继续运行，业务数据未变动。

## Owner 手绘看板布局与 QA4 交接

QA3 补丁 `ARCH-SCHEDULING-001-r1-qa3.patch` 保留，SHA-256 为 `5160a097de1f4b4628712d4e16197abc08bf5702dce44d777bba51adf04c92f5`。与 QA3 逐文件比较，本轮仅修改 `CalendarPage.vue` 和两份排班翻译，版次列与其他页面保持 QA3 的效果。QA3 月历脚本的旧结构断言由 QA4 看板验证替代。

- 卡头固定显示「排班看板」，右邻信息按钮承载上海时区及跨午夜规则，支持悬停、键盘聚焦和 Escape 关闭。卡头右侧可刷新当前查看月份。新增沿用数据管理页面授权和接口返回的写权限，打开原共用弹窗。当前月默认上海业务当天，浏览其他月时默认当月首日，保存后刷新正在查看的月份。
- 40 px 上边带左侧显示年月，右侧为紧凑年月选择及上月、今天、下月。间隔 10 px 后接独立表头，中文星期从星期一到星期日。保留日期下钻。底部为同色、等高、对称的空白边带。1270×900 下六周月历的上下边带都完整可见。
- `pnpm --config.verify-deps-before-run=false test:modules` 通过 137 项，前端 `build` 退出 0。新补丁通过 `git diff --check` 与基线 `git apply --check --whitespace=error`。原有 Vite 分块体积提示仍在。
- `node ../../../qa4-ui.cjs` 在 15391 上通过。覆盖 1270×900 亮色与深色英文、时区提示、40 px 边带和 10 px 间距、年月选择、月份前后切换及今天、刷新当前月、日期下钻、管理员打开原新增弹窗、操作员无新增。浏览器没有发出排班写请求。证据为 `logs/frontend-qa4-browser.log`。
- 截图为 [1270 中文看板](../../.local/ARCH-SCHEDULING-001/logs/qa4-calendar-1270.png)、[时区提示](../../.local/ARCH-SCHEDULING-001/logs/qa4-calendar-tooltip-1270.png)、[共用新增弹窗](../../.local/ARCH-SCHEDULING-001/logs/qa4-calendar-create-1270.png)、[深色英文](../../.local/ARCH-SCHEDULING-001/logs/qa4-calendar-dark-en-1270.png)。候选仍留在 .local，未调整 API、正式业务源码或 MySQL 数据。

## Owner 日格摘要调整与 QA5 交接

保留 QA4 补丁 `ARCH-SCHEDULING-001-r1-qa4.patch`，SHA-256 为 `aeacfe618bdc79701e469811276dd352d50d6d38d7b2b2ebb91e71ff32adffba`。本轮只调整 `CalendarPage.vue` 及两份排班翻译。保留 QA4 的布局、年月选择和操作权限。

- 月历使用与数据管理当日列表相同的 ID 倒序首条。日期格最多直接展示最新记录的前两个「班次 · 班组」标签。更多班次另标数量，辅助技术可读出该条记录的全部班次。其他记录独立显示「另有 N 条记录」，N 为当天总数减一。余量可以换行，长班组只在自己的标签内省略。整格保留进入对应日期完整列表的入口。
- `node ../../../qa5-ui.cjs` 在 15391 只读核对实际服务。2026-12-14 的首条 ID 为 21，另有 13 条。2026-12-15 的首条 ID 为 10，另有 1 条，两天均显示该首条的两个班次。点击余量进入对应日期，列表首条 ID 与日格一致，日期筛选完整计算全部条数。还检查了可访问名称、余量未截断及英文单复数。
- `pnpm --config.verify-deps-before-run=false test:modules` 通过 137 项，实际前端构建退出 0。 `git diff --check` 和基线 `git apply --check --whitespace=error` 均通过。浏览器未发排班写请求，日志见 `logs/frontend-qa5-browser.log`。另外用 `qa5-layout.cjs` 回归 QA4 布局、年月操作、当前月刷新、授权和深色英文，全部通过，见 `logs/frontend-qa5-layout.log`。
- 截图为 [中文看板](../../.local/ARCH-SCHEDULING-001/logs/qa5-calendar-1270.png)、[12 月 14 日完整列表](../../.local/ARCH-SCHEDULING-001/logs/qa5-records-14-1270.png)、[12 月 15 日完整列表](../../.local/ARCH-SCHEDULING-001/logs/qa5-records-15-1270.png)及[英文看板](../../.local/ARCH-SCHEDULING-001/logs/qa5-calendar-en-1270.png)。候选仍在 .local，正式源码、API 和候选手测数据未调整。

## Owner 确认日格与全日排班浮层及 QA6 交接

保留 QA5 补丁 `ARCH-SCHEDULING-001-r1-qa5.patch`，SHA-256 为 `a92f07bafa62399f906812d8dc90d50951698768691e9f504db61c086b26267d`。与 QA5 逐文件比较，本轮只更新 `CalendarPage.vue`、新增 `CalendarDateCell.vue` 并同步中英文排班文案。未变更 API、数据、权限或正式源码。

- 日期格固定等高。只显示最新记录最多两个「班次 · 班组」标签，长值省略，剩余班次及其余排班用两项紧凑计数。白班、夜班、晨班、中班及检修班编码分别使用稳定的蓝、紫、绿、橙及青，其余编码稳定散列。日格和详情标签共享配色，保持深色可读。
- 非空日期使用整格 Ant Popover。约 300 毫秒悬停或键盘聚焦打开，Escape 关闭。浮层正常宽 344 px，窄屏留边，总高不超过 360 px，鼠标可移入滚动。锚点聚焦时按方向键、PageUp、PageDown、Home 或 End 可滚动。关闭后保留焦点。
- 浮层使用同一月历响应，显示日期、当天总量、最新在前的全部记录、记录 ID、可用版次 ID 和最新标识。各班次按配置顺序完整显示，长值允许换行。读到的版次 ID 与快照保持一致。空格不展示浮层，授权用户点击整格仍进入对应日期完整列表。
- 在 15391 运行 `node ../../../qa6-ui.cjs` 通过。核对真实 12 月 14 日的记录顺序及总量、悬停延迟和空日期、等高日格、晚于首次显示的滚动内容、焦点与 Escape、点击下钻、深色英文。浏览器专用响应扩展到 26 条记录和 7 班长名称，实测计数分别显示、日格省略、浮层文字换行、可滚动，五个常用编码色值各异。见 `logs/frontend-qa6-browser.log`。`qa6-layout.cjs` 也通过卡头、年月导航、刷新、新增授权、上下边带及中英文深浅布局回归。两组浏览器测试均无排班写请求。
- `pnpm --config.verify-deps-before-run=false test:modules` 通过 137 项，候选 `build` 退出 0。新补丁通过 `git diff --check` 和基线 `git apply --check --whitespace=error`。截图为 [真实记录浮层](../../.local/ARCH-SCHEDULING-001/logs/qa6-popover-real-1270.png)、[长名称及七班测试](../../.local/ARCH-SCHEDULING-001/logs/qa6-popover-overflow-1270.png) 和 [深色英文](../../.local/ARCH-SCHEDULING-001/logs/qa6-popover-dark-en-1270.png)。

## 保留资源与复核边界

- Docker context 为 `desktop-linux`。容器、卷和网络各自名为 `arch-scheduling-001-r1`，均属于本任务。镜像为本机已有 `mysql:8.4.6`，宿主映射为 `127.0.0.1:13317`。主库 `scheduling_001`，server UUID `7e8645fd-f770-11f1-8872-c62bf70b1b65`。候选账号、迁移账号、合成角色、测试 schema 与凭据均在隔离范围。常驻 MySQL 和镜像缓存不属于清退。
- 在各候选项目目录分别用 `.venv/bin/python -u main.py` 和 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 15391 --strictPort` 启动。后端监听 `127.0.0.1:18321`，关闭进程 reload；Vite 的工作根和依赖在任务副本内。Docker 专属库保持启动。
- 保留候选源码、独立依赖缓存和环境、补丁、隔离角色凭据、进程、临时迁移脚本、基线对照和 QA 截图。Chrome 验证进程已由脚本退出。正式合并、正式库迁移、真实消费者切换及后续资源清退等待有效授权。外部消费者和真实历史时区尚未核实，正式写入切换前仍须核对。
- 已验证的是当前工作树上的隔离运行路径。两个在途手测模块涉及的正式树重叠修改、正式分支的迁移链和配置仍需整合时重核对。开发未提供独立 QA 判定或最终验收。

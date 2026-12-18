Task ID: ARCH-MAINT-006
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 于 2026-12-18 最终验收 ARCH-MAINT-006 r1 本机 dev 范围，确认取代旧维保项兼容要求。QA5 保持 qa_passed。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# r1 Human Owner 最终验收（2026-12-18 上海时间）

主会话转达 Human Owner 对 ARCH-MAINT-006 r1 的明确终验决定。旧维保项兼容要求由本版取代，[005 r4](../ARCH-MAINT-005-maintenance-items/checklist.md) 另记终验。下方为各轮独立 QA 的原始记录。本次未重跑 QA，网页和联测结果来自 Human Owner 与主会话。

## 退役与数据保全

- [正式整合与切换记录](tasks.md) 显示本机 dev 两项旧数据计数均为零，依赖检查通过。完成一致备份、异库恢复比对及试升后，正式执行 `f68a51bd2390 → c716ab3d90ef`。空表、引用列及索引已移除，76 张保留数据表共 5,848 行摘要一致。本次用 Python 标准库逐项核对正式树和 `.local/ARCH-MAINT-006/sha.json`，33 项均匹配。
- 8000 和 5190 切换后只读回查通过。旧入口 4 次 GET 返回 404，旧筛选 20 组返回 422。完整十项旧 CRUD、旧写入拒绝、无副作用、日志主键与自定义 `items` 保留及 v1 破坏性变更合同以 QA5 隔离证据为准。

## 切换后本机 dev 联测

Human Owner 先在网页配置项目并新增、修改保养 #1，主会话优先回查该记录。随后 Human Owner 分别授权两次真实写入，主会话各 POST 一条，均返回 HTTP 200。

| 上海时间（+08:00） | 公共接口 | 结果 |
| --- | --- | --- |
| 23:36:27 | `/api/v1/integration/maintenance/fault-logs` | 故障 #3，标记 `QA006-F-20261218-2334`，回显 5 个自定义字段。 |
| 23:39:40 | `/api/v1/integration/maintenance/logs` | 保养 #2，标记 `QA006-M-20261218-2338`。与 #1 同为 `TEST-MOTOR-001` 和 `motorLubrication`，周期 30 天，`nextDate=2027-01-17`、`status=normal`，#1 未变。 |

两类日志按 ID、设备编码、产线和任务号 GET 回查、分页、组合查询及原记录保护通过。Human Owner 核对网页详情和筛选，确认保留联测数据。

## 接受的遗留事项与资源

Human Owner 接受三项既有失败为非阻塞项。QA5 扩展组仍为 112 通过、3 失败，涉及班次和缺陷 Swagger 标签、`/energy/current` 预期 401 实际 404、停机实绩的 auxiliary 权限与 maintenance 断言冲突。ARCH-BE-015 仍为草稿。SMA、第三方接入和上线另行处理。本次未提交、推送或发布。

**资源收尾**。主会话已执行并核实，006 专属 Docker 资源、隔离副本、临时构建和缓存已回收。必要的差异文件、隔离日志及 `base` 下 1,088 个基线文件已归档至 `.local/ARCH-MAINT-006/closeout-evidence.tar.gz` 并校验通过。保留 `.local/ARCH-MAINT-006/backups/20261218-225024/`、恢复材料及 QA 证据，后续处置另批。正式源码、dev 数据和配置及常驻服务保留。Verification 仅登记主会话结果，未重跑 QA，无新增临时资源。

# QA5 独立验证（当前）

**qa_passed**。fresh context 对照 [r1 规格](spec.md) 和 [第五次开发交接](tasks.md) 复验 AC1–5。追加的专属 MySQL 授权已覆盖 QA4 缺口。扩展组有三项基线失败，未发现本次新增失败。下方 QA1–3 的 qa_failed 和 QA4 的 qa_blocked 保留为历史。Human Owner 尚未终验。

## 交付与环境

- macOS arm64。R 为仓根，D 为 R/.local/ARCH-MAINT-006，Q 为 D/qa5。HEAD 为 91e0fd692dfa23f5585270d619714415dad4f328，实际回退基线还含未提交的 005 r4。仓根前后执行 `python3 "$D/package006.py" --verify` 均退出 0，Q/package.log、verify.log。核对正式路径、历史迁移、双语键、增量链接及 git apply --check --whitespace=error。补丁 33 项，SHA-256 `4b4dc0a30409be634ae28b2a191272fbbd03cf367b7d3901f4e546eaca93e147`。未应用。用 `cp -Rc "$D/src" "$D/base" "$Q"` 隔离两副本，python3 hashlib 比对 D/sha.json 的 33 项前后摘要通过。相对 D/qa4-handoff 仅后继迁移、维保专项与 MySQL 测试变化。
- B 为相应副本的 platform-world/backend-python。在 B 执行 `source "$D/env"; source "$Q/context"`，采用 .env.example、TESTING=True、MYSQL_PORT=1、正式 .venv、PYTHONPATH=B、Q 下缓存和临时目录及 D/c2-historical。U 表示 `uv run --offline --no-sync --locked python`。uv 0.7.8、Python 3.13.3、SQLite 3.47.1。两副本 `U -m alembic heads` 退出 0，基线唯一头 f68a51bd2390、候选唯一头 c716ab3d90ef。候选 `U -m compileall -q app/maintenance alembic/versions/*c716* tests/test_{business_module_permissions,maintenance_records,openapi_router_tags}.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。

## AC1 专属隔离验证通过

1. 在 B 执行 `U "$Q/guard.py" preflight`、同脚本 test、readback，退出 0。复核 D/mysql/resources.log 和受限导出包装器，umask 077，凭据只进进程。127.0.0.1:50572，主机 cde90b458c17，UUID c6ee4bd2-faef-11f1-915d-32a0ae373917，MySQL 8.4.6、+08:00 实差 28800 秒。仅使用 arch_maint006_qa_empty、arch_maint006_qa_upgrade、arch_maint006_qa_restore，三库起始表、视图、触发器、例程、事件及其他连接均为零。Q/preflight.log、mysql.log、readback.log。
2. guard 以 arch_maint006_qa 为前缀及独占窗口，无后缀，执行同一解释器 `-m pytest -q -s -p no:cacheprovider --tb=short tests_mysql/test_maintenance_records_mysql.py::test_retirement_mysql`，1 passed in 21.93s。empty 完整升级至 c716ab3d90ef，upgrade 全链至 f68a51bd2390 后写入合成日志 11、字段 88，类型 10，故障与停机各 0。D/mysql/bin 优先于 /opt/homebrew/opt/mysql-client/bin，固定容器同版 mysqldump 单事务含例程、事件、触发器，宿主 mysql 恢复。Q/backup/arch_maint006_qa.sql 经恢复前校验和 `shasum -a 256` 复核均为 `8f237c92e53be54225318ea8e40280605bc4a6f6bf86f5429be9942e2b176a48`。异库 restore 数据快照及另 75 张表的逐行摘要一致，Alembic 试升成功。
3. upgrade 上两项定义列改名、错误默认值、缺失 DEFAULT NULL、函数索引、临时遮蔽、两种视图、旧表单独有行、有效及孤立引用、外键和额外索引共 13 例均零 DDL，结构、版本与数据快照未变。Operations 实际升级、降回 f68a51bd2390、再升，降级重建旧空表及索引、引用全 NULL、无物理外键。带数据两库保留原主键、字段、日期时间、JSON、配置和其他表摘要，各重复写 EQ 后读回 11、12，原记录 daily、2026-12-01、L、T、web、note=keep 未变。
4. 独立只读回查三库均 c716ab3d90ef、77 张表及 3 个触发器。旧表、旧列及旧索引消失，设备索引非唯一，cycle_days DEFAULT NULL。日志原始 DDL 除自增计数外一致。追加 `U "$Q/compare.py"` 比全库 SHOW CREATE TABLE 退出 1，空链与升级一致，恢复库五张非维保表有文本差异。仅只读执行 diagnose.py、metadata.py（同 U）均退出 0。performance_main、plan_action_events、plan_dispatch_attempts、plan_main、task_field_definitions 共八列恢复后显式声明 CHARACTER SET utf8mb4。三库 749 列的顺序、类型、可空、默认值、字符集、排序规则、EXTRA 逐项一致，统一上述等价声明、库名和自增计数后 77 表 DDL 完全一致。见 Q/compare.log、diagnose.log、metadata.log。未重跑迁移或 stamp。
5. SQLite 独立夹具在 B 依次 `U "$Q/<脚本>.py"`，probe、extra、drift、positional、round、datecheck 全部退出 0，见同名日志。F1–7 原例均阻断，含定义列、引号星号视图、大写外键、表达式及部分或唯一索引、列类型和默认值、临时版本与表遮蔽、17 值位置写入触发器。均无 DDL 且版本不变，含故意设置的 drift。专项断言阻断后 ingress 仍可写，日志 11、12、13 引用均空。CONTROL 正常执行三条 DDL，round 两轮降升保留保养、字段、类型及停机业务值与索引。

## AC2–4 API 与合同通过

- B 下 `U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，68 passed，Q/records.log。FastAPI 与内存 SQLite，以下不同组独立重置。AC2 四字段 POST 两次 200、12/13、integration。带产线、任务、自定义 items.maintenanceId 的公共和网页回查 12/13/14，来源 integration、integration、web。按 ID、设备、产线、任务号及组合查询，精确匹配、筛后计数、单条跨页、空页、无匹配和不存在 ID 404 通过。乱序日期四种列表均为 14、13、12、15。
- AC3 两组旧 CRUD 十项 404，无数据库访问。公私及别名顶层旧字段含 null 和蛇形、列表及专用旧筛选 422，无副作用，响应无旧键。设备缺失、空白、null、64/65、历史空码与省略更新、项目未知和停用、上海跨日、日期周期边界、字段权限与模块禁用通过。两私有入口四方法匿名 401、仅 auxiliary 403。manifest 仅挂 records，模型及关联删除，未访问旧表。Swagger 与仓内 v1 子集路径、组件、标签及示例一致，16 路径、19 操作、8 个业务键 GET。双语破坏性说明、CODE_INDEX 及旧合同 SHA-256 f006e0a08abbed3d6555504296d57eafc86405ad190d07322972bb24a4827d1b 核对一致。
- AC4 配置 fault-fields.json 后按 fault-archive.json 连续 POST 200、1/2。互读组 1/2/3，items 下 operator、faultCause、correctiveAction、handlingResult 原值不变。详情、三个专用 GET、组合分页、非法字段日期编码和停机回归通过，乱序四种查询均为 3、2、1、4。
- 扩展 `U -m pytest -q tests/test_{maintenance_records,auxiliary_business,module_registry,openapi_router_tags,business_module_permissions,role_api_permission_startup}.py -m no_db -p no:cacheprovider --basetemp=$Q/pt --tb=short` 退出 1，112 passed、3 failed。基线同选项仅跑 openapi_router_tags、business_module_permissions，目录 Q/ptbase，退出 1，5 passed、同三项失败。Q/all.log、base.log 对照为班次和缺陷 Swagger 标签集合、/energy/current 预期 401 实际 404、stop-records 的 auxiliary 权限与 maintenance 断言冲突。保留既有失败，C2 通过。

## AC5 前端与交付检查通过

- Q/src/platform-world/frontend-javascript 加载 .env.example，代理 127.0.0.1:49561、应用端口配置 49562，操作员及主管 maintenance.log、maintenance.fault。Node 22.19.0、pnpm 11.11.0，P 表示 `pnpm --config.verify-deps-before-run=false`。执行 `P exec node --test tests/module-registry/{page-access,registry}.test.mjs tests/maintenance-log.test.mjs` 退出 0，27 passed。执行 `P build --outDir "$Q/dist"` 退出 0，有块大小提示。Q/ui.log、build.log。RecordsPage 经 api/records.js 使用私有 /maintenance/logs，双语废键已移除。
- B 下 `U "$Q/serve.py"` 配合 `node "$Q/browser.cjs"` 退出 0。仅回环、本轮构建、模拟身份、内存记录服务。Chrome 核对管理员新增、启停、操作员选择与权限、缺码历史、上海当天和 Dev 默认、重复 12/13、修改 Check 回显、零周期、筛选、停用历史、双语及故障网页 1 和公共 2 互读。删除合成行后 SQLite 复用 13。Q/browser.log、serve.log。未测真实登录或 dev。

## 后续授权、终验与资源

正式源码尚未整合，dev 未迁移切换，目标环境暂不可用。正式入口为 `uv run run.py`、`pnpm dev`。交 Human Owner 决定整合及迁移切换授权。真实采用时须停写停热加载，重新核对目标、权限、结构、依赖、脚本、外部调用及两个零计数。静态检查不能排除动态 SQL 或间接依赖。重新备份、异库试恢复和试升，异常保持停写，保护增量并核实实际版本，禁止盲重跑或 stamp。切换后主会话优先回查网页记录，真实写入与清理另批。005 r4 保持 qa_passed 待终验，006 单独终验。未改 005 或 BE-015。

Chrome、49561 服务进程 65935、内存库和测试连接已关闭。未清退持久资源。保留 Q 下副本、缓存、日志、脚本、构建和备份，以及 D 下历史材料、专属 arch-maint006-mysql 容器、arch-maint006-data 卷、arch-maint006-net 网络、50572 端口与三 QA 库，供复核、整合及回退。开发库仍按交接登记保留。终验且必要证据持久化后另批定向清退。

# QA4 独立验证（历史）

**qa_blocked**。按 [r1 规格](spec.md) 与 [第四次交接](tasks.md) 在 fresh context 复验。F1–F7 原反例全部通过，AC2–4 和 AC5 已授权检查完成，扩展组保留三项基线失败。AC1 缺少专属 MySQL 8.4 验证授权与证据。下方 QA1–3 的 qa_failed 均为各自历史候选结论。

## 候选和环境

- macOS arm64，R 为仓根，D 为 R/.local/ARCH-MAINT-006，Q 为 D/qa4。正式 HEAD 91e0fd692dfa23f5585270d619714415dad4f328，回退基线含未提交的 005 r4。仓根 `python3 "$D/package006.py" --verify` 前后成功，Q/package.log。33 项 SHA-256 `5c75b692e1076d47d7f5d8770c2f3c30ade1a84d10090458dd8260f1988bb044`。核对基线、正式路径、历史迁移、双语 JSON 键、增量文档链接及 git apply --check --whitespace=error，未应用补丁。旧版合同摘要和破坏性说明一致。检查 CODE_INDEX、manifest、记录模型及路由，旧模型、关联、两套挂载已删除，前端 RecordsPage 经 api/records.js 继续调用 /maintenance/logs。
- `cp -Rc "$D/src" "$D/base" "$Q"` 建独立副本。用 python3 hashlib 对照 D/sha.json 复核两份副本 33 项前后摘要，退出 0。相对 D/qa3-handoff 仅后继迁移、专项测试和两份模块 README 有变化。
- B 为各副本的 platform-world/backend-python，`source "$D/env"; source "$Q/context"` 加载 .env.example、TESTING=True、MYSQL_PORT=1、正式 .venv、PYTHONPATH=B、Q 内缓存与临时目录及 D/c2-historical。U 表示 `uv run --offline --no-sync --locked python`，uv 0.7.8、Python 3.13.3、SQLite 3.47.1。只用无库或内存合成夹具。B 下 `U -m alembic heads` 两份退出 0，唯一头分别为 f68a51bd2390 和 c716ab3d90ef。候选 `U -m compileall -q app/maintenance alembic/versions/*c716* tests/test_{business_module_permissions,maintenance_records,openapi_router_tags}.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。

## AC1 夹具复验及阻塞

B 下逐个执行 `U "$Q/<脚本>.py"`，positional、probe、extra、drift、round、dialect、datecheck 全部退出 0，结果见 Q 同名日志。复核输出及专项断言。

- F7 通过。ingress 的 archive 触发器按位置向 maintenance_logs 写 17 值。原有 11、12，引用均 NULL。升级报 Unverified dependency archive，DDL 为空，版本 f68a51bd2390，主库、临时结构及行不变。再次写入后读到 11、12、13 均为 normal、NULL。另用 `U -` 独立创建 TEMP VIEW retained AS SELECT id FROM main."maintenance_logs" 和 TEMP TRIGGER 配合 REPLACE INTO [maintenance_logs] VALUES 位置写入，分别重置夹具。两例均零 DDL、版本不变、视图可查或触发器可继续写入，退出 0，Q/variants.log。
- F1 定义列改名、F2 引号星号视图和触发器、F3 大写外键、F4 表达式、部分及唯一索引、F5 类型和默认值漂移、F6 旧项、日志及版本临时遮蔽均零 DDL，原版本保留，含故意设置的 drift。专项覆盖旧表非空、孤立及有效引用、结构、行和视图比对。CONTROL 正常三条 DDL。round 两轮降升核对日志 1、类型 10、字段 1、停机 1、故障 0，主键及完整值、时间、JSON 和非唯一设备索引保持，降级恢复旧空表、空引用和索引，无物理外键。
- dialect 仅离线编译四表历史定义。跨库文本检查不能证明服务器元数据可见性、动态 SQL 或外部脚本安全。未操作 Docker 或任何 MySQL。需另批开发及 QA 各自专属 MySQL 8.4、独占窗口、权限及备份恢复资源，核实身份、时区、停写、版本、依赖和零计数，分别执行空库全链、带数据升级、非空与异常零 DDL、备份校验、异库恢复试升、数据及索引对照、读写及降级再升。失败保持停写，核对实际结构与版本，保护增量，不盲重跑或 stamp。补齐开发交接后再独立复验。

## AC2–4 隔离结果

`U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，68 passed，Q/records.log。各组 ID 来自独立重置夹具。

- AC2 四字段示例公共 POST 两次 200，12、13，integration。带产线、任务和 items.maintenanceId 的公共两条及网页一条按 ID 回查 12、13、14，来源 integration、integration、web，自定义值保留。设备、产线、任务及组合列表精确匹配、筛后计数、单条跨页、空页、无匹配和缺失 ID 404 通过。乱序日期四种列表均为 14、13、12、15。
- AC3 两套旧 CRUD 十项 404，无数据库访问。公私及别名旧顶层键含 null 和 snake_case、列表及专用旧筛选 422，无写入或旧响应键。设备缺失、空白、null、64/65、历史空码、项目停用或未知、日期和周期边界、字段权限、模块禁用及旧 SQL 检查通过。两私有入口四方法匿名 401、仅 auxiliary 403。Swagger 与 v1 公开合同组件及示例一致，16 路径、19 操作、8 个业务键 GET。
- AC4 配置 fault-fields.json 后 fault-archive.json 连续 POST 200，1、2。网页互读组 1、2、3，operator、faultCause、correctiveAction、handlingResult 原值保留。详情、三个专用 GET、组合分页、非法字段、日期及编码、停机回归通过。乱序日期四种列表均为 3、2、1、4。
- 扩展组 `U -m pytest -q tests/test_{maintenance_records,auxiliary_business,module_registry,openapi_router_tags,business_module_permissions,role_api_permission_startup}.py -m no_db -p no:cacheprovider --basetemp=$Q/pt --tb=short` 退出 1，112 passed、3 failed。基线同选项仅跑 openapi_router_tags 和 business_module_permissions，目录 Q/ptbase，退出 1，5 passed、同三项失败。Q/all.log 与 base.log 对照为公共 Swagger 标签集合、/energy/current 预期 401 实际 404、stop-records 的 auxiliary 权限和 maintenance 断言冲突。C2 通过，未改断言。

## AC5 页面与交付

- Q/src/platform-world/frontend-javascript 加载 .env.example，代理 http://127.0.0.1:49461、应用端口配置 49462，操作员及主管页面权限 maintenance.log、maintenance.fault。Node 22.19.0，pnpm 11.11.0，P 表示 `pnpm --config.verify-deps-before-run=false`。执行 `P exec node --test tests/module-registry/{page-access,registry}.test.mjs tests/maintenance-log.test.mjs` 退出 0，27 passed。执行 `P build --outDir "$Q/dist"` 退出 0，保留块大小提示。Q/ui.log、build.log。
- 沙箱绑定回环首次退出 1。获准后 B 下 `U "$Q/serve.py"` 配合 `node "$Q/browser.cjs"` 退出 0。模拟身份、本轮构建和本地内存服务。Chrome 验证管理员新增、启停、操作员权限与选择、上海当天和 Dev 默认、缺码历史、重复登记 12/13、修改 Check 回显、零周期、筛选、停用历史、双语及故障网页 1 与公共 2 互读。删除合成行后 SQLite 复用 13。Q/browser.log、serve.log。未验证真实登录。
- 正式入口 `uv run run.py` 和 `pnpm dev`。006 尚未整合、迁移或切换，目标环境不可用。正式整合、dev 迁移切换、真实写入及清理均另批。切换后由主会话优先回查网页记录，005 r4 保持 qa_passed 待终验，006 单独验收。未改 005 或 BE-015。

## QA4 资源

Chrome 退出，49461 服务进程 83784 正常关闭，内存连接释放。未清退持久资源。保留 Q 下两份副本、测试目录、缓存、脚本、构建及日志和 D 历史证据供复核、整合与回退。终验且必要证据持久化后另批定向回收。

# QA3 独立验证（历史）

**qa_failed**。依据 [r1 规格](spec.md) 第 3 节和 [第三次交接](tasks.md)，F1–F6 原例已通过，AC1 仍有未解除依赖获放行。以下 QA1、QA2 各自记录当次历史候选。Human Owner 尚未终验。

## 交接核对

fresh context，macOS arm64，R 为仓根，D 为 R/.local/ARCH-MAINT-006，Q 为 D/qa3。HEAD 91e0fd692dfa23f5585270d619714415dad4f328 加已整合未提交的 005 r4。前后执行 `python3 "$D/package006.py" --verify` 均匹配 33 项 SHA-256 b828293a1b50cabbdc0b3d0403a828383545961589746607f5f3543338aac5d3，Q/package.log。核对正式树、基线、历史迁移、逐文件摘要、双语键、增量链接及 git apply --check --whitespace=error，未应用。对比 D/qa2-handoff/sha.json，只有 c716ab3d90ef 和 test_maintenance_records.py 两个摘要变动。复核记录路由装配、旧项删除、索引、前端废键清除及双语 v1 破坏性说明。

用 `cp -Rc "$D/src" "$D/base" "$Q"` 建独立副本。B 为各副本下 platform-world/backend-python，`source "$D/env"; source "$Q/context"` 使用 .env.example、TESTING=True、MYSQL_PORT=1、正式 .venv、PYTHONPATH=B、Q 缓存与临时目录、D/c2-historical。U 为 `uv run --offline --no-sync --locked python`，uv 0.7.8、Python 3.13.3、SQLite 3.47.1。无库或 SQLite 内存 Operations 夹具，未连接任何 MySQL。

## AC1 实质失败及独立阻塞

- **F7 未列出列名的日志写入依赖漏检**。在 B 执行 `U "$Q/positional.py"` 退出 0 表示取证完成，见 Q/positional.log。独立夹具降至 f68a51bd2390，建 ingress(id INTEGER) 和 AFTER INSERT 触发器 archive，以 `INSERT INTO maintenance_logs VALUES(...)` 依次写 17 列，引用为 NULL。向 ingress 写 12 成功，日志 11、12 均无旧引用，旧表空。监听后执行升级，实际先 DROP INDEX main.ix_maintenance_logs_maintenance_id，再 ALTER TABLE main.maintenance_logs DROP COLUMN maintenance_id、DROP TABLE main.maintenance，版本变为 c716ab3d90ef。向 ingress 写 13 失败，SQLite 报 table maintenance_logs has 16 columns but 17 values were supplied。未满足首条 DDL 前停止。
- 后继迁移第 110 行对仅提及 maintenance_logs 的定义还要求出现星号。位置写入不含星号、maintenance_id 或独立的 maintenance 标识符，依然依赖列数和顺序。第 102 行同库 MySQL 未限定库名的定义有相同文本判定风险，限静态判断。请 Development 让无法证明安全的依赖在首条 DDL 前停止，涵盖视图、触发器、例程和事件，避免仅按某种 SQL 写法判定。加入回归，重跑本例应零 DDL、版本结构及数据不变、触发器仍可写入，再测正常往返、全部阻断和接口并按新摘要重新交接。
- `U -m alembic heads` 两份副本退出 0，各唯一头 f68a51bd2390、c716ab3d90ef。候选 `U -m compileall -q app/maintenance alembic/versions/*c716* tests/test_{business_module_permissions,maintenance_records,openapi_router_tags}.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。复用已审查脚本，在 B 执行 `U "$Q/<脚本>.py"`，probe、extra、drift、round、datecheck、dialect 均退出 0，见 Q 同名 log。
- F1 两项定义改名、F2 引号星号视图及触发器、F3 大写外键、F4 三种表达式索引及部分和唯一索引、F5 类型与默认值、F6 三种临时遮蔽均零 DDL，主版本未改，含故意设置的 drift。专项另查非空、孤立和有效引用、原始表结构、行、视图、索引。CONTROL 正常三条 DDL，round 连续两次降升核对主键、整行、时间、JSON、类型 10、字段 1、保养 1、停机 1、空故障集合、设备非唯一索引及降级空表和空引用。
- dialect 仅离线编译四个历史建表声明。Docker、专属 MySQL 未授权。另批后开发与 QA 各自在独占 MySQL 8.4 完成空链、带数据升级、权限和依赖、漂移阻断、备份校验与异库恢复、业务读写、数据及索引比对、降级再升。失败保持停写，查实际结构和版本，保护增量，不盲重跑或 stamp。

## AC2–4 隔离通过

`U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，Q/records.log 为 66 passed。以下 ID 分属独立夹具。

- AC2 四字段示例连续 POST 200、12/13、integration。附产线、任务、自定义 items.maintenanceId 的公共及网页互读 12/13/14，来源 integration、integration、web。按 ID、设备、产线、任务、组合回查，精确匹配、过滤计数、单条跨页、空页、无匹配和缺失 ID 404。乱序日期四种列表均为 14、13、12、15。
- AC3 两套旧 CRUD 十项 404，无数据库访问。日志公私及别名旧键、snake_case、null 和旧过滤 422，无副作用和旧响应键。设备必填、空白、64/65、项目、日期边界、周期、字段权限、历史空码、模块禁用及旧表 SQL 检查通过。两私有路径四方法匿名 401、仅 auxiliary 403。Swagger 与合同路径、示例和组件核对 16 路径、19 操作、8 个业务键 GET。
- AC4 按 fault-fields.json 配置，fault-archive.json 连续 POST 200、1/2，互读组 1/2/3。operator、faultCause、correctiveAction、handlingResult 原值保留。详情、三个专用 GET、组合分页、非法编码日期和字段、网页互读及停机回归通过，乱序四种列表均为 3、2、1、4。

扩展 `U -m pytest -q tests/test_{maintenance_records,auxiliary_business,module_registry,openapi_router_tags,business_module_permissions,role_api_permission_startup}.py -m no_db -p no:cacheprovider --basetemp=$Q/pt --tb=short` 退出 1，110 passed、3 failed。基线只跑 openapi_router_tags、business_module_permissions，临时目录 Q/ptbase，同选项退出 1，5 passed、同三项失败。Q/all.log、base.log 对照为 Swagger 标签集合、/energy/current 预期 401 实得 404、stop-records 的 auxiliary 权限与 maintenance 断言冲突。C2 通过。

## AC5 页面与交付

Q/src/platform-world/frontend-javascript 加载 .env.example，代理 http://127.0.0.1:49361，应用端口 49362，操作员与主管页面权限 maintenance.log、maintenance.fault。Node 22.19.0、pnpm 11.11.0。P 代表 `pnpm --config.verify-deps-before-run=false`。

- `P exec node --test tests/module-registry/{page-access,registry}.test.mjs tests/maintenance-log.test.mjs` 退出 0，27 passed。`P build --outDir "$Q/dist"` 退出 0，有块大小提示，Q/ui.log、build.log。
- 沙箱首次回环绑定退出 1，获准后 B 下 `U "$Q/serve.py"` 配合 `node "$Q/browser.cjs"` 联合退出 0。审查复用 QA2 流程并改为本轮构建及端口，Chrome 模拟身份通过管理员新建、启停、操作员授权与选择、上海当天及 Dev 默认、缺码历史、重复 12/13、修改 Check 回显、零周期、筛选、停用历史、双语及故障网页 1 和公共 2 互读。删除合成行后复用 13。Q/browser.log、serve.log。未测真实登录。
- 正式入口 `uv run run.py`、`pnpm dev`。回退须保留含 005 的基线。006 尚未正式整合，dev 未迁移或切换，目标不可用。整合、迁移切换、真实写入及清理均另批。切换后由主会话优先回查网页记录，005 r4 保持 qa_passed 待终验，006 分别验收。未改 BE-015。

## QA3 资源

Chrome 已退出。向 uv 发 INT 后服务仍在，核对 Q/serve.py 后定向 TERM 76358，serve.log 确认正常关闭，内存库释放。无持久资源清退。Q 下两份副本、脚本、日志、缓存、测试目录和构建及 D 历史证据保留供返工复核，终验且证据持久化后另批定向回收。

# QA2 独立验证（历史）

本轮 **qa_failed**。QA1 的 F1、F2 原反例均已通过，AC1 新增反例仍违反 [r1 规格](spec.md) 第 3 节的首条 DDL 前停止要求。以下 SQLite 结果不外推为 MySQL 实测。没有最终验收、整合、迁移真实库或切换服务。

## 候选和环境

按 [第二次交接](tasks.md) 在 macOS arm64 新上下文验证。R 为仓根，D 为 R/.local/ARCH-MAINT-006，Q 为 D/qa2。HEAD 为 91e0fd692dfa23f5585270d619714415dad4f328，实际基线含未提交的 005 r4。前后执行 `python3 "$D/package006.py" --verify` 成功，33 项补丁 SHA-256 为 `5570b8432cb349309fa32bb1c82011bee25845716048b25bfee277f9326cb9f8`。对照 D/qa1-handoff/sha.json 只有后继迁移及 tests/test_maintenance_records.py 两个 after 摘要变化。逐项摘要、历史迁移保护、双语键、增量文档链接及 git apply --check --whitespace=error 通过。未应用补丁。核对 CODE_INDEX、manifest 只装配 records、旧模型和关联层移除、前端无废弃键、双语 v1 破坏性说明和 005 合同摘要。

`cp -Rc` 分别复制 D/src 和 D/base 到 Q/src、Q/base。B 为副本下 platform-world/backend-python，执行 `source "$D/env"; source "$Q/context"`，使用 .env.example、TESTING=True、MYSQL_PORT=1、正式 .venv、PYTHONPATH=B，缓存和临时文件在 Q，冻结夹具 D/c2-historical。U 表示 `uv run --offline --no-sync --locked python`。uv 0.7.8、Python 3.13.3、SQLite 3.47.1。仅用内存合成数据或无库测试。

## AC1 复验和新失败

- `U -m alembic heads` 候选唯一 c716ab3d90ef。候选 `U -m compileall -q app/maintenance alembic/versions/*c716* tests/test_{business_module_permissions,maintenance_records,openapi_router_tags}.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。审查专属库用例和迁移预检，`U "$D/dev2/dialect.py"` 仅离线编译两个历史建表声明，见 Q/dialect.log。
- 在 B 分别执行 `U "$Q/<脚本>.py"`，probe、extra、drift、round、datecheck 各退出 0，见 Q 同名 log。观察脚本退出 0 仅表示完成取证。probe 复现两项定义列改名、双引号星号视图和触发器，均零 DDL、仍为 f68a51bd2390，旧表存在。测试组另核对原始结构、七表数据、视图列与内容及非空、孤立、有效引用和原依赖等阻断。round 连续两次降升，核对主键及整行、日期、JSON、10 条类型、1 条字段、1 条保养、1 条停机及空故障集合、设备非唯一索引和空旧结构，均保持预期。
- 以下各项由 Q/drift.py 单独重置 isolated 夹具，降至 f68a51bd2390 后建立单一偏差，监听 DDL，调用同一迁移，再读取 main 的版本、表、索引和日志行。三条 DDL 指 DROP INDEX ix_maintenance_logs_maintenance_id、ALTER TABLE maintenance_logs DROP COLUMN maintenance_id、DROP TABLE maintenance。除注明外均实际执行三条并升为 c716ab3d90ef。
- **F3 外键漏检**。FK 场景 `CREATE TABLE extra(ref INTEGER REFERENCES MAINTENANCE(id))`。dependencies 对反射的表名作区分大小写的比较，删表后 `INSERT INTO extra VALUES(NULL)` 报 no such table: main.MAINTENANCE。
- **F4 索引及唯一约束漏检**。REF 场景 `CREATE INDEX extra ON maintenance_logs(abs(maintenance_id))`，反射警告跳过表达式索引，先删引用索引再删列失败，版本仍为 f68a51bd2390，同连接已查不到原索引。此处仅断言已发生 DDL，未假定外层回滚结果。DEF、ITEM 的 lower(label_en)、lower(name) 表达式索引也漏检。PARTIAL 将同名设备索引限制为 WHERE equipment_code IS NULL，UNIQUE 额外声明 UNIQUE(equipment_code)，均获放行。第 166–168、194–197 行的反射结果未完整代表实际索引和约束。
- **F5 列结构漂移**。DRIFT 和 DEFAULT 以原结构、索引和数据重建日志表，仅将 cycle_days INTEGER 分别改为 BLOB 或 INTEGER DEFAULT -1。第 206–219 行未拦截。MySQL 分支亦未核对该列默认值，待实测。
- **F6 临时表遮蔽**。SHADOW 插入旧项 7 后创建空的同名 TEMP 表，升级后 main.maintenance 仍在。SHADOWLOG 先令日志 11 引用 42，执行 `CREATE TEMP TABLE maintenance_logs AS SELECT * FROM main.maintenance_logs WHERE 0`，升级后三条 DDL 已执行，主表仍含旧列和值 42，旧表和引用索引已消失。VERSION 将主版本设为 drift，同名 TEMP 版本为合法前序，主版本仍为 drift 却已执行三条 DDL。第 175、226–232 行未限定对象，检查和操作可能落到不同对象。
- Development 请覆盖上述真实依赖、结构与目标一致性，加入回归。按相同场景验证首条 DDL 前停止、主库与临时对象、版本、索引、数据不变，再跑正常往返和原负例，按新摘要重新交接。不改历史迁移。专属 MySQL 和 Docker 尚未授权，无实例操作。另批后双方分别在独占环境完成空链、带数据升级、权限、依赖和漂移阻断、备份校验、异库恢复、保留结构和数据、降级再升及读写验证。失败保持停写，查实际版本与结构，保护增量，不盲重跑或 stamp。

## AC2–4 隔离验证

`U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，Q/records.log 为 40 passed。各组 ID 来自独立重置夹具。

- AC2 通过。probe 按 maintenance.json 四字段连续 POST，200、12/13、integration。另带产线、任务、自定义 items.maintenanceId 的两次公共和一次网页登记按 ID 回查 12/13/14，来源依次 integration、integration、web。核对组合及设备、产线、任务专用 GET，精确筛选、计数、每页一条跨页、空页、无匹配、缺失 ID 404。datecheck 按 12 月 2、3、3、1 日写入，四种列表均为 14、13、12、15。
- AC3 通过。两组旧 CRUD 十项均 404，禁止访问数据库。公私日志含别名旧顶层键及旧筛选含 snake_case、null 对应负例 422，无新增或内容改变，响应无旧键。覆盖设备缺失、空白、null、64/65、项目、上海日期边界、周期、字段权限、历史缺码、模块禁用、旧表 SQL。另查私有日志两入口四方法未登录 401、仅 auxiliary 403。Swagger 和 v1 公开路径、组件与示例通过，16 路径、19 操作、8 个业务键 GET。
- AC4 通过。配置 fault-fields.json，公共 fault-archive.json 连续 POST 200、1/2，独立互读组 1/2/3，items 的 operator、faultCause、correctiveAction、handlingResult 原值保留。同样覆盖详情、三个专用 GET、组合分页、非法编码日期和字段、网页互读及停机回归。乱序日期四种列表均为 3、2、1、4。

扩展组 `U -m pytest -q tests/test_{maintenance_records,auxiliary_business,module_registry,openapi_router_tags,business_module_permissions,role_api_permission_startup}.py -m no_db -p no:cacheprovider --basetemp=$Q/pt --tb=short` 退出 1，84 passed、3 failed。Q/base 的唯一头为 f68a51bd2390，两个副本 heads 均正常。基线同选项仅跑 openapi_router_tags、business_module_permissions，临时目录 Q/ptbase，退出 1，5 passed、相同 3 failed。Q/all.log 和 Q/base.log 对照为公共标签集合、/energy/current 预期 401 实际 404、stop-records 的 auxiliary 与 maintenance 权限断言冲突。保留基线失败，C2 通过。

## AC5 页面和交付

Q/src/platform-world/frontend-javascript 加载 .env.example，VITE_PROXY_TARGET=http://127.0.0.1:49261，VITE_APP_PORT=49262，操作员和主管页面权限均设为 maintenance.log、maintenance.fault。Node 22.19.0、pnpm 11.11.0，P 代表 `pnpm --config.verify-deps-before-run=false`。

- `P exec node --test tests/module-registry/{page-access,registry}.test.mjs tests/maintenance-log.test.mjs` 退出 0，27 passed。`P build --outDir "$Q/dist"` 退出 0，有块大小及输出目录提示。Q/ui.log、build.log。
- 复核 QA1 脚本后独立构建并换用 Q/dist 和本次端口。首次沙箱回环绑定退出 1，获准后 B 下 `U "$Q/serve.py"` 配合 `node "$Q/browser.cjs"` 联合退出 0。仅回环和模拟身份，Chrome 通过管理员新建、启停、操作员选择和权限、上海当天及 Dev 默认值、缺码历史、重复登记 12/13、修改 Check 回显、零周期、筛选、停用后历史、双语和故障网页 1 与公共 2 互读。删除合成行 13 后 SQLite 复用 ID 13。Q/browser.log、serve.log。未验证真实登录。
- 006 尚未正式整合，dev 未切换，目标不可用。后端入口 `uv run run.py`，前端 `pnpm dev`。回退需保留含 005 的基线。整合、dev 迁移与切换、真实写入和清理均另批。切换后主会话优先按网页记录回查，005 r4 保持 qa_passed 待终验，006 单独验收，BE-015 草稿未动。

## QA2 资源

Chrome、内存夹具和 49261 服务已退出，Q/serve.log 确认进程 68755 结束。未清退持久资源。保留 Q 下两份副本、脚本、缓存、构建、测试临时目录及日志供退修与复验。D 下历史证据仍保留。终验且持久化必要证据后另批定向回收。

# QA1 独立验证

依据 [批准规格](spec.md) 和 [开发交接](tasks.md)，fresh-context Verification 在 macOS arm64 独立验证。**qa_failed**。AC1 可复现预检漏检。专属 MySQL 另有授权阻塞，不能以 SQLite 或静态检查代替。未最终验收，未正式整合，dev 未切换，006 当前不可用。005 r4 保持 qa_passed 待终验，BE-015 草稿未改。

## 候选与环境

R 为仓根，D 为 R/.local/ARCH-MAINT-006，Q 为 D/qa1。正式 HEAD 为 91e0fd692dfa23f5585270d619714415dad4f328，含未提交的 005 r4 工作树为实际基线。前后运行 `python3 "$D/package006.py" --verify` 退出 0，核对 D/base、baseline.json、D/src、files.txt、sha.json 和 33 项补丁，SHA-256 为 `59e4bedb5f652ac404bfbae40fa641b5f1c6375b57cf34632774d176702960a7`。逐项摘要、旧合同摘要、增量文档链接、双语键、历史迁移未改及 git apply --check --whitespace=error 均通过。未应用补丁。核对 CODE_INDEX、双语说明、manifest 和记录层，旧模型和旧路由已移除，前端 maintenance 下未找到旧项请求与废弃翻译键。

测试使用 D/src、D/base 的独立副本 Q/src、Q/base。分别设 B 为副本下 platform-world/backend-python，执行 `source "$D/env"`，使用 .env.example、TESTING=True、MYSQL_PORT=1、正式 .venv，PYTHONPATH=B，另设 UV_CACHE_DIR=Q/cache、PYTHONPYCACHEPREFIX=Q/cache/pycache、TMPDIR=Q、ARCH_ACQ002_HISTORICAL_BACKEND=D/c2-historical、ARCH_BE005_REPOSITORY=R。U 代表 `uv run --offline --no-sync --locked python`，uv 0.7.8、Python 3.13.3。仅 SQLite 内存夹具、无库测试及模拟身份。

## AC1 失败与复测条件

- `U -m alembic heads` 两副本退出 0，各唯一头 f68a51bd2390、c716ab3d90ef。候选 `U -m compileall -q app/maintenance alembic/versions/*c716* tests/test_{business_module_permissions,maintenance_records,openapi_router_tags}.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。下述 30 项测试中正常往返及旧表有行、孤立引用、有效引用、外键、显式列视图和索引漂移阻断通过。
- 独立观察脚本 `U "$Q/probe.py"` 退出 0，输出 Q/probe.log。每个场景独立从 isolated 内存夹具降至 f68a51bd2390，两项计数均为零，保留日志 11。执行下列单项变更后监听升级 DDL 并读取版本。旧表触发器对照组在首条 DDL 前停止。以下三个反例均实际执行 DROP INDEX ix_maintenance_logs_maintenance_id、ALTER TABLE maintenance_logs DROP COLUMN maintenance_id、DROP TABLE maintenance，版本变为 c716ab3d90ef。脚本正常结束只表示已采集结果。
- **F1 结构异常漏检**。分别执行 `ALTER TABLE maintenance_type_definitions RENAME COLUMN code TO legacy_code` 或 `ALTER TABLE maintenance_field_definitions RENAME COLUMN field_key TO legacy_key`。两种情况均已破坏保留业务的必需列。新迁移 20261218_1200_c716ab3d90ef_retire_maintenance_items.py 第 116–125 行仅检查定义表存在，结构循环只覆盖日志和旧项。此路径为方言共用，MySQL 未实测。违反规格第 3 节第 1–3 条。
- **F2 SQLite 视图依赖漏检**。执行 `CREATE VIEW legacy_select AS SELECT * FROM "maintenance_logs"`。视图原先包含引用列，升级会静默改变视图输出。迁移第 104–106 行对星号查询只匹配无引号表名。此证据限 SQLite。
- Development 请补齐定义结构、依赖检查及回归，用相同反例证明升级前停止，DDL 为零，版本、表、列、索引、数据和视图输出不变，再复跑正常往返和原全部负例。按新摘要重新交接 fresh-context QA。不得改历史迁移。
- **另行阻塞**。未授权 Docker 或 MySQL，未操作任何实例或 005 资源。另批后 Development 和 QA 各用专属环境验证 AC1 空链、带数据升级、权限与依赖、结构漂移、停写、备份校验、异库恢复、保留数据及索引比对、降级再升级与可读写。失败保持停写，核查实际结构与版本，禁止盲重跑或 stamp，保护增量后按授权恢复。

## AC2–4 接口与权限

1. `U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，30 passed。Q/records.log。另跑 `U "$Q/datecheck.py"` 退出 0，Q/datecheck.log。以下 ID 各自来自重置夹具。
2. AC2 隔离通过。probe.py 四字段 POST 两次 200，ID 12、13，来源 integration。带产线、任务和自定义 items.maintenanceId 的公共两条和网页一条回读 12、13、14，来源 integration、integration、web。按 ID、设备、产线、任务和组合条件核对精确匹配、计数、每页一条跨页、空页、无匹配、404。另按 12 月 2、3、3、1 日顺序写入，组合及三个专用 GET 均为 14、13、12、15，日期优先、同日 ID 倒序。
3. AC3 隔离通过。两组旧 CRUD 十种组合 404，无数据库访问。公私日志和别名的旧顶层键含 null 和 snake_case、旧过滤及专用查询返回 422，读回未变化，响应无旧键。设备必填、空白、null、64/65、项目禁用或未知、日期和周期边界、上海跨日、字段权限、历史缺码、禁用模块及设备写入 SQL 均通过。另查两个私有日志入口 GET、POST、PUT、DELETE，匿名 401、仅 auxiliary 的 supervisor 403。Swagger 与发布合同路径、组件一致，16 路径、19 操作、8 个业务键 GET。
4. AC4 隔离通过。按 fault-fields.json 配置后 fault-archive.json 公共 POST 两次 200，ID 1、2。网页互读夹具 ID 1、2、3，operator、faultCause、correctiveAction、handlingResult 原值保留。四种回查、组合分页、非法字段、日期、编码及停机回归通过。独立乱序写入四条后组合和三个专用 GET 顺序均为 3、2、1、4。
5. 扩展组 `U -m pytest -q tests/test_{maintenance_records,auxiliary_business,module_registry,openapi_router_tags,business_module_permissions,role_api_permission_startup}.py -m no_db -p no:cacheprovider --basetemp=$Q/pt --tb=short` 退出 1，74 passed、3 failed。基线只跑同选项 openapi_router_tags、business_module_permissions，临时目录 Q/ptbase，退出 1，5 passed、相同 3 failed。Q/check.log 和 Q/base.log 均为公共标签集合断言、/energy/current 预期 401 实得 404、stop-records 的 auxiliary 权限与通用 maintenance 断言冲突。冻结夹具就绪后 C2 通过。保留既有失败，未放宽断言。

## AC5 页面与交付

Q/src/platform-world/frontend-javascript 加载 .env.example，代理 http://127.0.0.1:47651，应用端口配置 47652，操作员和主管页面授权均为 maintenance.log、maintenance.fault。Node 22.19.0、pnpm 11.11.0，P 代表 `pnpm --config.verify-deps-before-run=false`。

- `P exec node --test tests/module-registry/{page-access,registry}.test.mjs tests/maintenance-log.test.mjs` 退出 0，27 passed。若干构建块超过建议大小，`P build --outDir "$Q/dist"` 退出 0。见 Q/ui.log、build.log。
- 沙箱首次绑定回环端口退出 1，经授权在 127.0.0.1:47651 运行 `U "$Q/serve.py"` 及 `node "$Q/browser.cjs"`，联合验证退出 0。复用经审阅的夹具和浏览器步骤，换为 QA 构建、端口，限制页面请求为本地并追加编辑内容断言。Chrome 验证管理员新建、启停、操作员授权和选择、上海当天与登录人 Dev、缺码历史、重复登记 12/13、编辑 Check、零周期、筛选及停用历史、双语、故障网页 1 和公共 2 互读。删除夹具 13 后 SQLite 复用该 ID。Q/browser.log、serve.log。未验证真实登录或现场。
- 正式入口为后端 `uv run run.py` 和前端 `pnpm dev`。回退基线需包含未提交 005，不能仅取 HEAD。正式整合、迁移、切换和真实写入另批。切换后主会话按规格优先复用网页记录做公共回查，005、006 分别交 Human Owner 终验。

## 资源与终验

Human Owner 未最终验收。QA Chrome、47651 服务和内存连接均已关闭，服务日志确认进程 61089 退出。未清退持久资源。保留 D/qa1 的候选与基线副本、脚本、缓存、临时目录、构建和日志供复现，D 下开发证据仍保留。终验、证据持久化并另获清理授权后定向回收。

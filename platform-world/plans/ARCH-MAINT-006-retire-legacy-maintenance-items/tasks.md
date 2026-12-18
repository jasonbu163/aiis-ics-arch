Task ID: ARCH-MAINT-006
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: QA5 qa_passed。第五轮候选已整合至正式工作树，本机 dev 已迁移并切换，GET 回查完成。详见文末。005 r4 与 006 r1 分别待 Human Owner 终验。

# 旧维保项退役开发交接

## r1 第五次开发交接，补充 AC1 专属 MySQL 验证

本节为当前 developer_handoff。QA4 对第四轮候选为 qa_blocked，见 [独立记录](checklist.md)。D/qa4-handoff 封存第四轮文档与补丁，原摘要 `5c75b692e1076d47d7f5d8770c2f3c30ade1a84d10090458dd8260f1988bb044`。下文各轮结论和未授权状态均为当次历史记录。

Human Owner 补充授权原文为「授权 ARCH-MAINT-006 r1 使用本机已有 mysql:8.4.6 镜像，创建专属隔离容器、卷和网络，仅绑定本机端口，供开发和独立 QA 分库验证迁移、降级及备份恢复。正式整合、dev 迁移与切换、真实写入及清理另批。」

### 交付与差异

R 为仓根，D 为 R/.local/ARCH-MAINT-006，Y 为 D/dev5。以正式 Git HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加未提交 005 r4 工作树快照 D/base 为基线。新候选 D/src 未提交，D/candidate.patch 共 33 项，SHA-256 `4b4dc0a30409be634ae28b2a191272fbbd03cf367b7d3901f4e546eaca93e147`，清单 D/files.txt、D/sha.json。与 D/qa4-handoff/sha.json 逐项比对，仅 platform-world/backend-python 下三项增量。

- `alembic/versions/20261218_1200_c716ab3d90ef_retire_maintenance_items.py`。MySQL 识别历史 DATETIME 的实际 now() 表达及 DEFAULT_GENERATED，降级复原该默认值。补查 SHOW CREATE TABLE 的 DEFAULT NULL 声明，阻断可空列省略写入的语义漂移。
- `tests/test_maintenance_records.py`。新增撤掉默认值的独立阻断。每次撤销默认值、表达式索引及临时表夹具后，比对日志原始 DDL。默认值负例用 SET DEFAULT NULL 恢复实际前序。
- `tests_mysql/test_maintenance_records_mysql.py`。补传历史停写与目标参数，检查专属空库及并发会话，允许分别指定两位数字的新空库后缀。增加备份与升级前后其他表内容摘要比对、阶段和重复设备回读证据。全程未改历史迁移、未用 stamp、未在中断库重跑。

### 专属环境与执行命令

主会话登记 D/mysql/resources.log。使用既有 mysql:8.4.6 镜像、容器 arch-maint006-mysql（主机 cde90b458c17）、卷 arch-maint006-data、网络 arch-maint006-net。唯一映射 127.0.0.1:50572 → 3306/tcp，UUID `c6ee4bd2-faef-11f1-915d-32a0ae373917`，会话 +08:00，实测时差 28800 秒。Development 仅使用下述 arch_maint006_dev 前缀的专属库，未使用 QA 库或常驻库。以下 empty、upgrade、restore 及其后缀均省略此前缀和连接下划线。

- B 为 D/src/platform-world/backend-python。加载 `source "$D/env"`、`source "$Y/context"`，使用 .env.example、TESTING=True、正式 .venv、Y 下缓存和临时目录，U 代表 `uv run --offline --no-sync --locked python`。Y/guard.py 以 umask 077 执行。仅从 D/mysql/bootstrap.env 读取隔离凭据到进程环境，子进程输出先脱敏再记录。运行前核对实例、主机、版本、库名、时区、空库与其他会话。
- `U "$Y/guard.py" preflight` 退出 0，Y/preflight.log。各轮 `U "$Y/guard.py" test` 调用 `U -m pytest -q -s -p no:cacheprovider --tb=short tests_mysql/test_maintenance_records_mysql.py::test_retirement_mysql` 对应 Python 环境。前缀及独占确认均为 arch_maint006_dev，第四次运行 ARCH_MAINT006_EMPTY_ATTEMPT、UPGRADE_ATTEMPT、RESTORE_ATTEMPT（均带 ARCH_MAINT006_ 前缀）依次为 04、03、02，备份目录 Y/run04。当前 guard.py 固定已用开发库，仅供复核，禁止照搬重放。
- 独占的新空库在身份核对和无其他连接确认后，由测试为前序历史迁移传递环境参数及 `-x obs_r10_writers_quiesced=yes -x scheduling_retire_target=<核验库名>:<核验UUID>`。未设置历史数据删除、恢复越过或版本替代参数。备份使用 `--single-transaction --set-gtid-purged=OFF --routines --events --triggers`。最终 PATH 优先 D/mysql/bin，其次 /opt/homebrew/opt/mysql-client/bin。主会话提供的受限 mysqldump 包装器只调用固定隔离容器的同版导出，恢复使用宿主 mysql。

### 中断与修复

1. Y/test.log 退出 1，empty 在历史观察迁移要求显式停写确认时停止。只读 `U "$Y/guard.py" readback` 退出 0，Y/stopped01.log、defaults01.log 确认 8c0e2a4d6f18，六张 r8 表原样存在，无 r10 归档，时间列元数据为 now()。检查全链补齐观察、排班两处必需参数。
2. Y/attempt02.log 退出 1。empty_02 升至 c716ab3d90ef，upgrade 升至 f68a51bd2390 并写入合成夹具。宿主 mysqldump 9.3.0 的 --routines 查询 8.4.6 缺少的 LIBRARIES，备份中断，Y/arch_maint006_dev.sql 不完整，禁止恢复。Y/stopped02.log 只读核对退出 0。后续换用同版客户端，保留完整选项。
3. Y/attempt03.log 退出 1。empty_03、upgrade_02、restore 均到 c716ab3d90ef。Y/run03 完整备份恢复及试升、降升完成，restore 读写成功。upgrade_02 在省略 cycle_days 写入时出现 1364。Y/stopped03.log 只读核对退出 0，发现测试撤销异常时原用 DROP DEFAULT，日志列显示 int，其他两库为 int DEFAULT NULL，三库 COLUMN_DEFAULT 都为 NULL。按此证据修正预检与夹具还原。各次保留已用库，后续均由主会话补充独立新空库。

### 最终 DEV self-check

1. Y/attempt04.log 退出 0，**1 passed in 21.05s**。三个目标均为 0 个对象，无其他会话。empty_04 走完整链至 c716ab3d90ef，upgrade_03 从空链至 f68a51bd2390，写入日志 11、字段 88，保留 10 条项目及停机类型定义。Y/run04/arch_maint006_dev.sql SHA-256 `f2871605efae3515cc850548494fe4019b23fb5af8308e52ff2b703a793b2223`，恢复前校验摘要，使用独立 restore_02 恢复，对照台账、配置及除版本、旧项、日志外 75 张表逐行摘要，再由正式 Alembic 试升。备份后 `shasum -a 256` 复核一致。
2. upgrade_03 共 13 次拒绝均无 DDL，结构、版本和测试数据快照不变。含两项配置列改名、异常默认值、缺少 DEFAULT NULL、表达式索引、临时遮蔽、两种视图、有行无引用、有效引用、孤立引用、意外外键及额外普通索引。通过 Alembic Operations 实际执行 c716ab3d90ef → f68a51bd2390 → c716ab3d90ef 往返，降级时旧表空、引用全 NULL、无物理外键，复升再次校验结构与数据。两个带数据目标均比对原业务字段、日期时间、JSON、配置及其余表，随后仅写 status、equipment_code 登记同设备 EQ，再读为两条。
3. Y/readback04.log 只读核对退出 0。三库均 77 个表对象、3 个触发器、版本 c716ab3d90ef，旧表及引用列已移除。三个 maintenance_logs 的 SHOW CREATE TABLE 仅剔除自增计数后完全一致，含非唯一设备索引及 cycle_days DEFAULT NULL。带数据两库均读回 11、12，原始 11 的 daily、L、T、web、2026-12-01、note=keep 仍在。
4. `U -m compileall -q tests_mysql/test_maintenance_records_mysql.py tests/test_maintenance_records.py alembic/versions/*c716*` 退出 0。`U -m pytest -q tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，Y/sqlite04.log **68 passed**。仓根 `python3 .local/ARCH-MAINT-006/package006.py` 和追加 `--verify` 均退出 0，Y/package.log、verify.log 复核基线、历史迁移、摘要、双语与补丁。接口实现、前端、合同未改，沿用第三、四轮页面、接口及已知三项扩展组基线问题证据，本轮未重跑浏览器和无关扩展组。

### 独立交接及临时资源

请 fresh-context Verification 复核第五次摘要，使用只属于 QA 的 arch_maint006_qa_empty、arch_maint006_qa_upgrade、arch_maint006_qa_restore，ARCH_MAINT006_MYSQL_PREFIX 和 ARCH_MAINT006_EXCLUSIVE_WINDOW 均为 arch_maint006_qa，三个 ATTEMPT 默认不设。先核对身份、独占窗口及空库，沿用已登记的服务器 UUID、端口、凭据来源及同版导出包装器，在 QA 自有目录设独立绝对路径 ARCH_MAINT006_BACKUP_DIR。无意外时执行上述专项测试。遇失败先停写、记录真实版本和结构，不重用中断库。静态定义检查仍无法排除动态 SQL、外部脚本和未公开依赖，真实采用前必须独立复核。未正式整合、未迁移或切换 dev、未实际业务写入，006 尚未上线。未授予 QA 或终验结论。

本轮测试进程及连接已退出，无持久资源清退。Y、D/qa4、D/qa4-handoff、D/mysql、历史候选和前轮材料均保留供核查，含 Y/run03、run04 备份与早期失败现场。上述容器、卷、网络、端口及九个开发专属库（empty 至 empty_04、upgrade 至 upgrade_03、restore 至 restore_02）继续保留，另有主会话登记的独立 QA 库。终验、证据持久化且另获清理授权后定向回收，保护其他任务和常驻资源。

## r1 第四次开发交接，处理 QA3 F7

本节为当前 developer_handoff。QA3 对上轮候选结论为 qa_failed，见 [独立记录](checklist.md)。第三轮补丁、清单及文档已封存于 D/qa3-handoff，旧 SHA-256 为 `b828293a1b50cabbdc0b3d0403a828383545961589746607f5f3543338aac5d3`。前三轮原始记录保留，各轮「当前」均指该次历史交接。

R 为仓根，D 为 R/.local/ARCH-MAINT-006，X 为 D/dev4。HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加正式树已整合的 005 r4，基线 D/base。第四次候选仅在未提交的 D/src。D/candidate.patch 共 33 项，SHA-256 `5c75b692e1076d47d7f5d8770c2f3c30ade1a84d10090458dd8260f1988bb044`。D/files.txt 与 D/sha.json 已重建。逐项比对 D/qa3-handoff/sha.json，仅 platform-world/backend-python 下以下四项变化。

- `alembic/versions/20261218_1200_c716ab3d90ef_retire_maintenance_items.py`。SQLite 主库与临时视图和触发器、MySQL 目标库视图、触发器、例程及事件中出现独立标识符 maintenance、maintenance_logs 或 maintenance_id 即暂停，覆盖按位置写入和非星号引用。外库按目标库限定名检查，兼顾引号、注释、换行及大小写，其他库无目标限定的同名表不据此阻断。无法读取的定义继续停止。
- `tests/test_maintenance_records.py`。新增 17 列触发器阻断后可继续写入的断言及跨库定义文本离线测试。
- `app/maintenance/README.md` 和 `app/maintenance/README.zh-CN.md`。说明位置写入依赖及静态检查边界。保守匹配可能因文本提及名称而停查，无法证明动态 SQL、间接调用或外部脚本无依赖，仍需停写后人工核实。

### 第四轮 DEV self-check

在前述 B 目录使用 `source "$D/env"` 和 `source "$X/context"`，仅 TESTING=True、MYSQL_PORT=1、.env.example、原 .venv 与 X 下缓存及临时目录。U 为 `uv run --offline --no-sync --locked python`。

1. 修正前后分别执行 `U "$D/qa3/positional.py"`，退出 0 表示完成取证。X/before.log 复现执行三条 DDL 后 17 值写入 16 列失败。X/positional.log 修正后打印 archive 依赖、零 DDL、f68a51bd2390。新增测试在原日志 11 与首次触发写入 12 后对照主库和临时结构、索引、版本和所有行均未变化，再经 ingress 写入 13，读回 11、12、13 均为 normal 且维护项引用 NULL。
2. `U "$D/qa3/extra.py"`、`U "$D/qa3/drift.py"`、`U "$D/qa3/round.py"` 均退出 0。X/extra.log 六个反例与 X/drift.log 十一个异常均无 DDL，保留原主版本、表和索引。正常控制升级成功。X/round.log 连续两轮往返，保留数据、配置和设备非唯一索引。
3. `U -m alembic heads` 唯一头 c716ab3d90ef。沿用第一轮 compileall 命令退出 0。`U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，X/records.log **68 passed**，含 F1–F7、接口、权限、Swagger、筛选分页、日期、否定用例及故障互读。四字段示例 ID 12/13，保养回查 12/13/14，故障回查 1/2/3。
4. 仓根 `python3 .local/ARCH-MAINT-006/package006.py` 和追加 `--verify` 均退出 0，X/package.log、verify.log 核对正式基线、历史迁移、双语、链接和补丁可应用性。所有前端、接口实现、合同和通用权限测试摘要与上轮一致。引用第三轮前端 27 项、构建、Chrome 和扩展组 109 passed、3 项基线失败证据，本轮未重跑这些未改表面。

交 fresh-context Verification 复核第四次摘要、F1–F7 和 r1 验收矩阵。SQLite 仅为 Operations 夹具，跨库定义测试仅处理文本。AC1 真实 MySQL 全链、权限、跨库元数据、备份恢复等仍待另批。未动任何 MySQL、Docker、正式实现、真实服务或数据库，未整合、切换、发布或清理，006 未上线。本轮无常驻进程，内存库已释放。X、D/qa3-handoff、D/qa3 及前轮资源保留供复核、整合及回退，终验和证据持久化后另批回收。

## r1 第三次开发交接，处理 QA2 F3–F6

本节为当前 developer_handoff。QA2 结论为 qa_failed，见 [独立记录](checklist.md)，旧候选 SHA-256 `5570b8432cb349309fa32bb1c82011bee25845716048b25bfee277f9326cb9f8` 与第二轮任务记录封存于 D/qa2-handoff。QA1、QA2 与前两次开发证据原样保留。后文各轮的「当前」均指当次历史交接。

- R 为仓根，D 为 R/.local/ARCH-MAINT-006，W 为 D/dev3。HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加已整合的 005 r4 正式工作树，基线 D/base。候选仅在 D/src，D/candidate.patch 33 项 SHA-256 `b828293a1b50cabbdc0b3d0403a828383545961589746607f5f3543338aac5d3`。与 D/qa2-handoff/sha.json 逐项比对，只有 platform-world/backend-python 下 `alembic/versions/20261218_1200_c716ab3d90ef_retire_maintenance_items.py` 和 `tests/test_maintenance_records.py` 改动。未修改历史迁移、正式实现或其他角色文档。
- F3 遍历 main 的真实表，读取 SQLite 原生 foreign_key_list，按不区分大小写的父表及目标列识别旧项引用、隐式主键引用和日志旧列引用。F4 用 index_list、index_xinfo 检查四张表全部显式、隐式索引的名称、来源、键顺序、排序方向、排序规则、唯一与部分索引标志。表达式、额外唯一键及同名替换均须在破坏前停止。
- F5 用 table_xinfo 核对真实类型、是否允许空值、默认值、主键位置及隐藏列，并审查约束。**SQLite 分支只用于既有 Operations 隔离夹具**。其中维护日志旧文本列为 TEXT，日期时间列可空且无默认值，id 为 INTEGER PRIMARY KEY，table_xinfo 的 notnull 为 0。旧项表两个时间列非空且默认 CURRENT_TIMESTAMP。SQLite 结果不证明真实 005 全链。
- 正式目标为 MySQL 8.4，按 d2f4a6b8c0e2 建表定义（第 114、425 行）及 63ee9a7124d0、b3a950e71c24、a14c802e71b5、f68a51bd2390 的变更分别核对。两表主键自增、非空，原文本列为定长上限各异的 VARCHAR，两个 DATETIME 非空且 DEFAULT now()，cycle_days 无业务默认值。核对 COLUMNS 的类型、空值、默认值、EXTRA 和指定排序规则，STATISTICS 的完整键顺序、可见性、前缀、方向、表达式与唯一性。共享 MySQL 测试已写入错误默认值、函数索引和临时遮蔽场景，仅编译，尚未执行。当前仅用 `U "$W/dialect.py"` 离线编译历史四表声明，退出 0，W/dialect.log。服务端元数据表达与实测仍待专属环境确认。
- F6 在版本及计数前拒绝目标临时对象遮蔽，SQLite 针对 main 和 temp 分查，MySQL 用同连接 SHOW CREATE TABLE 分辨临时对象，校验实例、目标库与授权。版本、非空计数及 Alembic 各条 DDL 使用同一显式 schema。异常用例监听首条 DDL，比较升级前后 main、temp 结构、索引、版本、完整数据与适用的视图输出，避免被临时对象掩盖。

### 第三轮 DEV self-check

U、P、B 与第一轮相同。B 下依次加载 `source "$D/env"`、`source "$W/context"`，TESTING=True，MYSQL_PORT=1，使用 .env.example、已有 .venv、W/cache、W 下临时目录和冻结 C2 夹具。未连接 MySQL、Docker 或真实服务。

1. 返工前用 `U "$D/qa2/drift.py"` 复现旧候选问题，见 W/before.log。最终各跑 `U "$D/qa2/extra.py"`、`U "$D/qa2/drift.py"`、`U "$D/qa2/round.py"` 退出 0。核对 W/final-{extra,drift,round}.log，extra 六例及 drift 十一异常均 DDL 为零，主版本仍为 f68a51bd2390，VERSION 场景保持故意写入的 drift。旧表、旧索引及非空引用未被改动。CONTROL 执行三条限定 main 的 DDL 后升级。连续两轮降升对照日志、配置、停机、故障、JSON、主键和索引，记录值不变。
2. `U -m alembic heads` 退出 0，唯一头 c716ab3d90ef。沿用第一轮 compileall 命令退出 0。最终 `U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，W/final.log **66 passed**。含旧阻断、F1–F6、新增列排序规则异常、Swagger、权限、分页和自定义字段。四字段 ID 12、13，保养回读 12、13、14，故障回读 1、2、3。
3. 并行扩展复测在补充最后一条 SQLite 列排序规则校验和 MySQL 待运行场景前启动。`U -m pytest -q tests/test_{maintenance_records,auxiliary_business,module_registry,openapi_router_tags,business_module_permissions,role_api_permission_startup}.py -m no_db -p no:cacheprovider --basetemp=$W/pt --tb=short`，W/all.log。退出 1，109 passed、3 failed，与 QA2 和未改基线相同，仍为班次及缺陷 Swagger 标签、/energy/current 状态码、停机 auxiliary 归属。未放宽原断言。
4. 本轮前端源码未变。沿用第二轮环境和命令，端口改为 45306、45307，输出 W/dist，W/ui.log 27 passed，W/build.log 构建成功，仍有块大小提示。用 `U "$W/serve.py"` 和 `node "$W/browser.cjs"` 在 127.0.0.1:45306 重跑模拟账号与 SQLite 内存服务，Chrome 退出 0，W/browser.log 确认配置、启停、上海当天、重复、编辑、历史及故障互读，日志 12/13、故障 1/2。最后一条列排序规则校验在专项测试复跑，未改变页面或接口。
5. 仓根 `python3 .local/ARCH-MAINT-006/package006.py` 与追加 `--verify` 均退出 0，见 W/package.log、verify.log，核对链接、双语、历史迁移、正式基线、摘要和补丁可应用性。请 fresh-context Verification 独立复核最新摘要、F1–F6、正常往返及 AC1–5。仍未获 AC1 MySQL 实测、Docker、正式整合、dev 迁移切换、真实写入或清理授权，006 尚未上线。

临时 Chrome 和 45306 测试进程已退出（W/serve.log 进程 72899），内存连接释放。W、D/qa2-handoff、D/qa2 及前序资源继续保留，供独立复核、整合及回退，待终验与证据持久化后另批回收。

## r1 第二次开发交接，处理 QA1 F1、F2

本节为当前 developer_handoff。QA1 对旧候选结论为 qa_failed，见 [checklist.md](checklist.md)。旧补丁、摘要、清单和任务记录封存于 D/qa1-handoff，独立证据在 D/qa1。下文第一轮记录中的路径、命令和旧摘要仅作历史依据。R 为仓根，D 为 R/.local/ARCH-MAINT-006，V 为 D/dev2。

- 基线仍为 HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加 005 r4 正式工作树，D/base 未改。新交接为未提交的 D/src，D/candidate.patch 33 项 SHA-256 `5570b8432cb349309fa32bb1c82011bee25845716048b25bfee277f9326cb9f8`。D/files.txt、D/sha.json 已重建。逐项比对封存的 sha.json，仅 platform-world/backend-python 下的 `alembic/versions/20261218_1200_c716ab3d90ef_retire_maintenance_items.py` 与 `tests/test_maintenance_records.py` 有增量。历史迁移未改。
- F1 按 `63ee9a7124d0` 与 `b3a950e71c24` 的建表定义，在升降级首条 DDL 前核对两个保留定义表的完整列、类型、长度、空值、默认值、主键、唯一约束、普通索引及排序规则。SQLite 核对真实索引比较方式，MySQL 另核对自增列、可见性及索引前缀等。V/dialect.py 从历史源码提取两个 create_table 参数，仅用 SQLAlchemy 离线编译 MySQL 方言，`U "$V/dialect.py"` 退出 0，V/dialect.log。未执行 SQL 或连接 MySQL，仍须专属环境确认实际元数据。
- F2 预检同时检查 SQLite 主库和临时视图及触发器，识别引号、限定名、别名、连接、子查询中的日志表与星号。在无法排除依赖时保守停止，例如含星号表达式的日志视图可能需要人工复核。MySQL 亦检查本库星号访问及跨库限定名。动态 SQL 和外部依赖仍需停写后另行复查。
- 共享迁移测试增加两项定义列改名以及反引号星号视图。每项阻断均监听 CREATE、ALTER、DROP、RENAME、TRUNCATE，断言零条并比对升级前后建表及索引、版本、七张表的行与依赖视图列和内容。SQLite 另测双引号、方括号、main 限定名、连接与 CTE、定义索引及额外列漂移、旧表触发器。测试来源为内存夹具，已授权环境的 MySQL 用例也将复用共享检查。

### 返工复测

沿用第一轮 B、U、P。加载 `source "$D/env"`，扩展组再加载 `source "$V/context"`，缓存与临时目录在 V，冻结 C2 依赖在 D/c2-historical。所有后端实测均限 SQLite 或无库。

1. 修正前后各执行 `U "$D/qa1/probe.py"` 退出 0。V/before.log 复现两项列改名和双引号星号视图均执行三条 DDL。V/after.log 同三例与触发器对照均停止，DDL 为空、版本 f68a51bd2390、旧表存在。`U -m pytest -q tests/test_maintenance_records.py -k 'retirement or dependency_prevents or definition_and_trigger' --tb=short -p no:cacheprovider` 退出 0，V/guard.log 11 passed。
2. 第一轮相同 heads、compileall 命令退出 0，唯一头 c716ab3d90ef。`U -m pytest -q -s tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，V/records.log 40 passed，含正常往返、全部原阻断、别名、权限、Swagger、分页、负例及设备和故障回查。独立夹具四字段 POST ID 12、13，保养公共与网页 12、13、14，故障 1、2、3，来源、自定义值和顺序均符合断言。
3. 扩展组 `U -m pytest -q tests/test_{maintenance_records,auxiliary_business,module_registry,openapi_router_tags,business_module_permissions,role_api_permission_startup}.py -m no_db -p no:cacheprovider --basetemp=$V/pt --tb=short`，V/all.log。退出 1，84 passed、3 failed。C2 通过，剩余为第一轮和 QA1 基线均复现的班次及缺陷标签、/energy/current 状态码、停机路由 auxiliary 权限归属三项。未放宽原断言。
4. 前端沿用第一轮权限、指向 127.0.0.1:45296，VITE_APP_PORT=45297。`P exec node --test tests/module-registry/{page-access,registry}.test.mjs tests/maintenance-log.test.mjs` 退出 0，27 passed。`P build --outDir "$V/dist"` 退出 0，保留块大小提示。用 V/serve.py 及 V/browser.cjs 复用隔离流程，限定本机请求，`U "$V/serve.py"` 与 `node "$V/browser.cjs"` 联合退出 0。Chrome 复核管理员配置、操作员登记、重复、修改回显、项目启停、历史与双语、故障双向回显。保养 ID 12、13，故障 1、2。见 V/ui.log、build.log、serve.log、browser.log。
5. 仓根 `python3 .local/ARCH-MAINT-006/package006.py` 及追加 `--verify` 均退出 0，包含历史迁移、工作树基线、双语 JSON、链接和补丁可应用性检查。请 fresh-context Verification 在独立副本复核新摘要、QA1 反例与 AC1–5 范围。AC1 专属 MySQL、Docker、正式整合、切换、真实写入和清理仍未执行，待另批。006 未上线。临时 Chrome 和 45296 测试进程已退出，内存库释放，V 及 D/qa1-handoff、D/qa1 与第一轮资源保留供复核，终验和证据持久化后另批定向回收。

## 第一轮历史交接（QA1 已退回）

### 原候选与范围

仓根 R 下 D 为 `.local/ARCH-MAINT-006`。Git HEAD `91e0fd692dfa23f5585270d619714415dad4f328`，以包含已整合 005 r4 的正式工作树快照 D/base 和 D/baseline.json 为准。候选 D/src 未提交。D/candidate.patch 共 33 项，SHA-256 `59e4bedb5f652ac404bfbae40fa641b5f1c6375b57cf34632774d176702960a7`。D/files.txt 和 D/sha.json 分别列出路径、增删和逐文件前后摘要。正式树 Development 仅写本文件。主会话的索引另审。

- 移除旧项模型、注册、CRUD、关联查找和旧锁。保留日志主键、设备、配置项目、停机、故障及自定义字段。两组旧入口十种组合返回 404。拒绝顶层旧写入和旧筛选含 snake_case，私有请求只针对退役键新增校验，公共请求继续拒绝额外字段。新增要求去空白后 1–64 字符设备编码，局部修改省略保留原值。历史缺码可读可改。
- 同步原 v1 双语合同、OpenAPI、模块与前端说明、翻译和结构索引。既有四字段及故障 JSON 示例无需变更。未改 005、BE-015、外部项目或历史迁移。
- 新增显式后继 `f68a51bd2390 → c716ab3d90ef`，检查目标、版本、结构、权限、依赖、旧表行数与非空引用数。任一非零先停，报告计数和样例 ID。仅在通过后删除旧索引、列和空表。降级恢复空表与原索引、全 NULL 可空列，无物理外键。MySQL 目标身份使用独立核验的 MAINT_RETIRE_EXPECTED_SCHEMA、MAINT_RETIRE_EXPECTED_SERVER_UUID。全局元数据权限和目标 DDL 权限分开检查。动态 SQL、外部脚本及调用方仍需人工复核。

### 实际候选路径

```text
M CODE_INDEX.md
M contracts/published/http-api/maintenance-records-v1/README.md
M contracts/published/http-api/maintenance-records-v1/README.zh-CN.md
M contracts/published/http-api/maintenance-records-v1/openapi.json
A platform-world/backend-python/alembic/versions/20261218_1200_c716ab3d90ef_retire_maintenance_items.py
M platform-world/backend-python/app/maintenance/README.md
M platform-world/backend-python/app/maintenance/README.zh-CN.md
M platform-world/backend-python/app/maintenance/api/records.py
D platform-world/backend-python/app/maintenance/api/routes.py
M platform-world/backend-python/app/maintenance/crud/__init__.py
D platform-world/backend-python/app/maintenance/crud/async_maintenance.py
M platform-world/backend-python/app/maintenance/crud/records.py
M platform-world/backend-python/app/maintenance/manifest.py
M platform-world/backend-python/app/maintenance/models/__init__.py
M platform-world/backend-python/app/maintenance/models/maintenance.py
M platform-world/backend-python/app/maintenance/record_domain.py
M platform-world/backend-python/app/maintenance/schemas/__init__.py
M platform-world/backend-python/app/maintenance/schemas/maintenance_in.py
M platform-world/backend-python/app/maintenance/schemas/maintenance_out.py
M platform-world/backend-python/app/maintenance/schemas/maintenance_query.py
M platform-world/backend-python/app/maintenance/schemas/records.py
M platform-world/backend-python/app/maintenance/services/__init__.py
D platform-world/backend-python/app/maintenance/services/async_maintenance.py
M platform-world/backend-python/app/maintenance/services/records.py
M platform-world/backend-python/tests/test_business_module_permissions.py
M platform-world/backend-python/tests/test_maintenance_records.py
M platform-world/backend-python/tests/test_openapi_router_tags.py
M platform-world/backend-python/tests_mysql/test_maintenance_records_mysql.py
M platform-world/frontend-javascript/README.md
M platform-world/frontend-javascript/README.zh-CN.md
M platform-world/frontend-javascript/src/app/maintenance/locales/en-US.json
M platform-world/frontend-javascript/src/app/maintenance/locales/zh-CN.json
M platform-world/frontend-javascript/tests/maintenance-log.test.mjs
```

## DEV self-check

后端工作目录 B 为 D/src/platform-world/backend-python，设置 R、D、B 后在 zsh 执行 `source "$D/env"`。加载副本 .env.example，TESTING=True、MYSQL_PORT=1、UV_PROJECT_ENVIRONMENT 指向正式后端 .venv、UV_CACHE_DIR 指向 D/cache，PYTHONPATH=B。U 代表 `uv run --offline --no-sync --locked python`。仅内存 SQLite 与无库测试。

1. `U -m alembic heads` 前后均退出 0，唯一头由 f68a51bd2390 变为 c716ab3d90ef。最终 `U -m compileall -q app/maintenance alembic/versions/*c716* tests/test_{business_module_permissions,maintenance_records,openapi_router_tags}.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。运行时源码未再导入旧模型。SQLite 验证历史迁移、退役、降级再升级，以及旧表单独有行、孤立引用、有效引用、外键、视图、索引漂移时未先删旧结构。
2. 实施中 `U -m pytest -q -s tests/test_maintenance_records.py tests/test_auxiliary_business.py tests/test_module_registry.py -m no_db -p no:cacheprovider --tb=short` 退出 0，D/targeted.log 45 passed。最后将私有未知键处理收窄后，`U -m pytest -q tests/test_maintenance_records.py -p no:cacheprovider --tb=short` 退出 0，D/final.log、暂停恢复后 D/resume.log 均为 30 passed。覆盖模块禁用、十个 404、不访问旧表、422 无副作用、权限、历史空码、零周期、上海日期、项目启停、设备边界、字段校验、停机回归。核对运行时和合同 16 路径、19 操作、8 个业务键 GET、组件及示例。
3. 独立重置夹具中，四字段公共 POST 两次返回 200 和 ID 12、13。带产线、任务及合法自定义 items 的保养两次公共写入及一次网页写入分别回读 12、13、14，故障对应 1、2、3。按日志 ID、设备、产线、任务及组合列表核对来源、值、精确匹配、每页 1 条、空页、缺失 ID。保养 items.maintenanceId 字符串保留，故障 operator、faultCause、correctiveAction、handlingResult 原值互读。启动调试时修正夹具及动态响应时间戳比较，比较实际 data。
4. 扩展检查 D/check 内的 `U -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py tests/test_module_registry.py tests/test_openapi_router_tags.py tests/test_business_module_permissions.py tests/test_role_api_permission_startup.py -m no_db -p no:cacheprovider --basetemp=$D/testtmp --tb=short` 退出 1，D/tests.log 为 73 passed、4 failed。D/baseline-test 是 D/base 的独立副本，在该副本运行相同选项的后两组相关测试 test_openapi_router_tags.py、test_business_module_permissions.py，D/baseline.log 退出 1，4 passed、同四项失败。补齐冻结夹具后设置 ARCH_ACQ002_HISTORICAL_BACKEND=D/c2-historical、ARCH_BE005_REPOSITORY=R、PYTHONPYCACHEPREFIX=D/cache/pycache，再执行 `U -m pytest -q tests/test_openapi_router_tags.py::test_openapi_excludes_disabled_hr_routes_and_c2_stays_clean -p no:cacheprovider --basetemp=$D/c2tmp --tb=short` 退出 0，D/c2.log 1 passed。仍有三项既存问题，Swagger 预期的三个 Auxiliary Shift 标签和 Quality - Defects 不在当前装配中，/energy/current 为 404 而测试期望 401，stop-records 沿用 auxiliary 权限而通用审计只接受 maintenance。未修改这些权限、路由或放宽断言。未声称整组通过。
5. 在 D/src/platform-world/frontend-javascript 使用既有依赖链接。加载 .env.example 后在测试进程设 VITE_PROXY_TARGET=http://127.0.0.1:45286、VITE_APP_PORT=45287。P 表示 `pnpm --config.verify-deps-before-run=false`。`P exec node --test tests/module-registry/page-access.test.mjs tests/module-registry/registry.test.mjs tests/maintenance-log.test.mjs` 退出 0，D/ui.log 27 passed。首次默认页面授权为空导致浏览器未见日志，补设 VITE_OPERATOR_PAGE_ACCESS_JSON 与 VITE_SUPERVISOR_PAGE_ACCESS_JSON 均为 `["maintenance.log","maintenance.fault"]`，`P build --outDir "$D/dist4"` 退出 0，仅有块大小和既有输出目录提示，见 D/build.log。
6. B 下 `U "$D/serve.py"` 仅监听 127.0.0.1:45286，提供本次构建、模拟身份和真实记录路由的 SQLite 内存夹具。`node "$D/browser.cjs"` 最终复跑退出 0，D/browser.log 及 D/serve.log。Chrome 验证配置新增、启停、管理员与操作员边界、历史缺码、登录人及上海当天、重复登记 12/13、修改回显、停用后历史、双语及故障 1/2 双向读取。测试删除第二条后 SQLite 复用 ID 13。无真实登录、常驻服务或设备 I/O。
7. 仓根最后执行 `python3 .local/ARCH-MAINT-006/package006.py` 和同命令加 `--verify` 均退出 0。核对正式基线、历史迁移、逐文件摘要、新链接、双语 JSON 键和 `git apply --check --whitespace=error -p1`。未应用补丁。

## 限制与下一步

fresh-context Verification 先复核 r1、正式基线和上述摘要，在 D 内自有隔离目录复跑对应命令，更换临时目录、端口、输出及日志，独立判断 AC2–5 和阻塞项。MySQL 仅编写、编译测试，未运行、未连接、未做 Docker 操作。AC1 不以 SQLite 替代。另获授权后，可在各自专属 MySQL 8.4、+08:00 和独占窗口内审查并运行 `U -m pytest -s -q tests_mysql/test_maintenance_records_mysql.py::test_retirement_mysql -p no:cacheprovider`。需 mysql 和 mysqldump、ARCH_MAINT006_MYSQL_PREFIX 为 arch_maint006_dev 或 arch_maint006_qa、同值 ARCH_MAINT006_EXCLUSIVE_WINDOW，及 ARCH_MAINT006_MYSQL_SERVER_UUID、ARCH_MAINT006_MYSQL_PORT、ARCH_MAINT006_MYSQL_PASSWORD 和独立绝对路径 ARCH_MAINT006_BACKUP_DIR。各前缀配 _empty、_upgrade、_restore 三个专属空库。核对前史迁移前置条件、完整升级、数据快照、阻断、降级再升级及独立恢复。执行结果与 MySQL 元数据可见性尚待验证。

正式源码尚未整合，dev 未切换，006 当前不可用于目标环境。正式整合、迁移、切换、真实写入与清理另批。切换前停写停热加载，复核身份、时区、版本、依赖和零计数，完成一致备份、摘要、异库试恢复及试升。DDL 失败保持停写，记录实际结构和版本，不重跑或 stamp，保护增量后决定恢复。正式启动入口为后端 `uv run run.py` 与前端 `pnpm dev`。切换后由主会话优先回查网页记录，005 r4 与 006 r1 分别待 Human Owner 验收。

## 临时资源

本次浏览器和 127.0.0.1:45286 测试进程已退出，内存数据库随进程释放。保留 D 下 base、src、baseline-test、c2-historical、缓存、夹具、测试临时目录、构建、脚本、日志、补丁与摘要，供 QA 复核、整合及回退比对。终验、证据持久化且另获授权后定向回收。未清退 005 或其他资源，未创建容器、卷、网络或真实库。

## 2026-12-18 正式整合与本机 dev 切换

主会话执行，Development 根据主会话交接及 D/adopt 日志补记。此前各轮的交付状态和权限均以当时为准。本次沿用 [QA5](checklist.md) 的 qa_passed 和第五轮 developer_handoff。Human Owner 授权原文为「授权 ARCH-MAINT-006 r1 正式整合、本机 dev 迁移及服务切换。先核对目标库、旧数据与依赖，完成备份、异库恢复及试升级，仅执行 f68a51bd2390 → c716ab3d90ef。发现旧维保项、非空引用或其他异常立即停止并报告。切换后仅只读回查，真实测试写入及清理另批。」

1. 预检确认本机 dev 为 MySQL 8.4.6、会话 +08:00、唯一版本 f68a51bd2390。初次临时只读检查缺 Alembic Operations 上下文，未执行迁移。修正临时调用后完整复查，旧表行数与日志非空引用均为 0，依赖、权限、结构、索引和约束通过。停止 5190 Vite、8000 重载器与工作进程，备份前复核。见 stop-stop.log、backup-backup.log。
2. D/adopt/backup-path 指向 D/backups/20261218-225024。pre-migration.sql 共 4,131,379 字节，日志和 SHA256SUMS 一致，SHA-256 为 `8cb64fef79025519353e721930f0218e38341785fa1d0ee8249c9f34dd559135`。在专属库 arch_maint006_r1_live_trial 恢复后比对 78 表、762 列、所有数据、版本及 3 个触发器。显式字符集声明与常量字符集前缀差异经核对语义等价。仅试升 f68a51bd2390 → c716ab3d90ef，数据核对通过。见 backup-restore.log、move-trial.log。
3. 正式基线为 HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加未提交的 005 r4，保留 D/base 和 D/baseline.json。主会话用 `git apply` 整合已验补丁 `4b4dc0a30409be634ae28b2a191272fbbd03cf367b7d3901f4e546eaca93e147`，33 项摘要和范围外漂移检查通过。dev 再次预检后只升同一步，移除空 maintenance 表、maintenance_logs.maintenance_id 及对应索引。升级后与试升库对照 749 列及结构，76 张保留数据表共 5,848 行摘要一致。见 integrate.log、move-live.log。
4. 正式后端执行 `UV_OFFLINE=1 UV_NO_SYNC=1 uv run run.py`，前端执行 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 5190 --strictPort`。8000、5190 恢复。finalget.log 记录健康检查、文档、19 项公共操作与模式、Vite 代理和 5 个页面入口通过，旧集合与详情 4 次 GET 返回 404，4 种旧筛选键在 5 条路径上的 20 组请求返回 422。停机 6 条按 ID、产线和可用任务号回查，故障 2 条按 ID、设备回查，分页通过。停机实绩的业务键接口为产线和任务号。故障记录缺产线和任务号，这两种查询仅验空结果。保养 0 条，只验空列表、空键结果和不存在的 ID。主会话切换后仅 GET，5 张台账与配置表摘要未变，业务测试写入 0 条，未证明 dev POST。

005 r4（QA3 qa_passed）待验配置管理中新建、调整保养项目和网页新增、修改保养日志及回显。主会话优先复用网页记录补公共 API 只读回查。006 r1（QA5 qa_passed）待验退役、数据保全、迁移恢复及合同。两项分别待 Human Owner 终验。真实测试写入、清理另批。

本轮未清退持久资源。正式 dev 服务继续运行。保留 D（仓根 .local/ARCH-MAINT-006）下候选、基线、证据、受保护的真实备份及 D/mysql/resources.log 登记的 arch-maint006-mysql、arch-maint006-data、arch-maint006-net（127.0.0.1:50572），共 13 个隔离库，含 9 个开发库、3 个 QA 库及 1 个含真实 dev 数据的试升库。用于回退、审计和终验，证据持久化且另获清理授权后定向处理，保护 005 和常驻资源。

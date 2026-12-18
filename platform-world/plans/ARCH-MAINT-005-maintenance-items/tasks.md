Task ID: ARCH-MAINT-005
Revision: r4
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Handoff: r4 文件末尾空行返工交 fresh-context Verification。已切换本机 dev 现有版本仍是原 r4；本次增量待独立复核及主会话整合。

## r4 文件末尾空行返工（2026-12-18 上海时间）

主会话在正式整合后全量 `git diff --check HEAD` 发现 `platform-world/frontend-javascript/src/app/maintenance/api/records.js` 第 21 行文件末尾多一个空行。以下 P 指该相对路径，D 指仓根 `.local/ARCH-MAINT-005`。Development 复现后先核对正式 31 文件与旧清单 after 值全部一致，在 D/handoff-r4/ 归档原 candidate.patch、sha.json、files.txt、P 原文件和当时的 tasks.md。仅修改 D/src 下的 P，从 1417 字节减至 1416 字节，移除末尾 1 个 LF，保留正常终止 LF。未动正式业务源码、数据库或服务。下文正式迁移和整合证据对应归档旧版本，其补丁与 31 项 after 校验使用 D/handoff-r4/，旧 D/adopt/guard.py 固定原补丁指纹，不能用新候选重放原切换。

- 旧完整补丁 SHA256 `d839c4a77d460931548d3097c351268581fa413931fa58d9db744b488c2a0cc1`。新 D/candidate.patch 相对 D/base 的 31 文件 SHA256 `8e3f7d3566230e9883a0f5f9765739488fce5edbdb661439078424f24551ecf8`，清单 D/sha.json 与 D/files.txt。增量 D/eof-only.patch SHA256 `b43bfd16154b0818490e0498f768bc5fd92e637ae224f2c97a93250d99f26b16`。P 原 SHA256 `ef5d5d51a7265e66892051617ce60339c04948dc8069a94d998df08522fb9d66`，新 SHA256 `d78f32b80707d332920c5b402c0190a5468a364f3f096e1b9c5609cfc94bcc19`，其余 30 项完全相同。
- 仓根 `python3 "$D/repack4.py"` 生成补丁，`python3 "$D/repack4.py" --verify` 退出 0。后者供增量整合前复核，逐项检查旧正式 after 与 D/base、D/src、变更清单和字节差异。在 D 下临时独立 Git 目录先以 before 文件校验并应用完整补丁，逐个核对 31 个结果，再替换为旧 P 单独试应用增量。原先 `git diff --no-index --check` 无诊断但因比较文件不同返回 1，改以临时索引存入 HEAD 的 P 后执行 `git diff --check` 退出 0。仓根 `git apply --check -p1 --whitespace=error "$D/eof-only.patch"` 与 `python3 "$D/check.py"` 通过。正式树尚有该末尾空行，复核后主会话只需应用增量，再按新清单比对及复查完整工作树。
- 在 D/src/platform-world/frontend-javascript 采用下文 r4 同一测试环境及角色变量，命令前缀 `pnpm --config.verify-deps-before-run=false`。依次执行 `exec node --check src/app/maintenance/api/records.js`、`exec node --test tests/module-registry/page-access.test.mjs tests/module-registry/registry.test.mjs tests/maintenance-log.test.mjs`、`build --outDir "$D/dist4-eof"` 均退出 0，26 passed，构建保留块大小提示。D 下 `diff -qr dist4 dist4-eof` 退出 0，构建产物完全一致。本次未重跑 Chrome、后端或 MySQL，原功能和迁移证据保留。最终验收归 Human Owner。

临时验证 Git 目录已自动回收。D/handoff-r4/、D/repack4.py、新清单及补丁、D/dist4-eof、D/ui4-eof.log 和 D/build4-eof.log 保留至增量整合、验收和证据持久化后定向清理。实际 dev 备份单独保护，8000 和 5190 保持运行。

## r4 原版本整合交接历史

Handoff: r4 已整合至本机 dev，迁移及服务切换后的只读回查通过。待 Human Owner 手工验证与最终验收。

## r4 本机 dev 正式整合与迁移（2026-12-18 上海时间）

Human Owner 明确“授权 ARCH-MAINT-005 r4 本机 dev 迁移、源码整合及服务切换。”以下操作由主会话执行，Development 只读复核脚本、日志、备份指纹和正式文件哈希并补记。D 为仓根 `.local/ARCH-MAINT-005`。本节更新目标环境状态，先前交接及独立验证记录保留原时点事实。

- 主会话在仓根以 `zsh "$D/adopt/runner.zsh"` 为命令前缀，依次执行 `stop`、`backup backup`、`backup restore`、`compare`、`move trial`、`apply`、`move live`，重启两端后执行 `readback`。脚本从正式 platform-world/backend-python 使用项目 uv 运行。D/adopt/guard.py 校验实例、上海时区、版本链、源文件和数据。D/adopt 下的 backup.py、compare.py、move.py、apply.py、readback.py 与 backup.log、restore.log、compare.log、trial.log、integrate.log、live.log、readback.log 留存过程证据。
- 停止热加载及核对空闲状态后备份本机 dev。D/backups/20261218-114116/pre-migration.sql 共 4,131,370 字节，SHA256 `a84529550d13ec950aae79cf57d979bc629118e4c3e721749d8bd2f6efce7861`，Development 使用 `shasum -a 256` 复核一致。恢复至任务专属 MySQL 的 arch_maint005_r4_restore。恢复成功后的首次严格 DDL 文本比对不一致，进一步核实 5 张表 8 列仅显式 utf8mb4 写法不同，另 1 个生成表达式的 ASCII 常量元数据前缀为 _utf8mb4 与 _ascii。逐列核对、SHOW CREATE 和存储数据比对后确认等价。恢复库 78 表、761 列、3 个触发器、数据与迁移前版本通过核验。
- 先在恢复库试升 a14c802e71b5 → f68a51bd2390，再将补丁 SHA256 `d839c4a77d460931548d3097c351268581fa413931fa58d9db744b488c2a0cc1` 整合到正式工作树。Development 使用 Python 标准库逐项计算正式文件哈希，与 D/sha.json 中 31 个 after 值全部一致。仅本机 dev 目标 industrial_level_2_system（127.0.0.1:3307，MySQL 8.4.6，UTC+08:00）执行同一单步升级。两次升级均仅改变 maintenance_logs 结构，触发器及原数据核验通过。保养日志与维保项原表均为空，实际历史引用保留的验证证据来自隔离测试。
- 正式 platform-world/backend-python 以 `UV_OFFLINE=1 UV_NO_SYNC=1 uv run run.py` 启动 8000，platform-world/frontend-javascript 以 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 5190 --strictPort` 启动。首次回查用固定字面量检查前端 API 源码，实际 URL 由代码拼接，修正检查脚本后通过。主会话只读 GET 核对健康、Swagger、19 个公共操作及合同、五个网页路由与 Vite 源码和双语资源、代理、已有 ID 与业务键分页。停机 6 条、故障 2 条、保养 0 条，回查前后 6 张台账和配置表哈希不变。
- 未登录或写入 dev 测试记录，原权限和配置未变。当前保养项目为 daily、level1、level2、level3。故障日志字段仅 faultLevel，设备润滑项目与四项故障留档示例均未写入 dev。网页登录后登记、公共接口联测及最终验收仍待进行，最终验收归 Human Owner。

资源保留。8000 和 5190 为本机常驻开发服务，继续运行，不纳入清退。专属开发测试库、独立验证库、恢复库、任务容器卷网络与候选资源待验收和证据持久化后按授权定向回收。D/backups/20261218-114116/ 为真实 dev 备份及恢复证据，单独保护，不随普通临时资源清退，确认不再需要恢复后再处理。本次 Development 复核无新增临时资源。

## r4 隔离开发交接历史

Handoff: r4 原候选已补齐 Development 专属隔离 MySQL 证据，重交 fresh-context Verification 独立续验 B-R4-QA1-001。

## r4 Development 补验与重新交接（2026-12-18 上海时间）

Human Owner 已明确“授权 ARCH-MAINT-005 r4 专属隔离 MySQL 测试及验收后清理。”本次仅增补开发证据。原 r4 31 文件候选未改，D 为仓根 `.local/ARCH-MAINT-005`。仓根测试前后均执行 `python3 "$D/pack.py" --verify`，基线、候选及补丁复核通过，D/candidate.patch SHA256 为 `d839c4a77d460931548d3097c351268581fa413931fa58d9db744b488c2a0cc1`。正式业务源码未整合，目标服务未切换。

在 D/src/platform-world/backend-python 沿用下文 r4 后端自检环境（正式 .venv、D/cache、.env.example、TESTING=True、MYSQL_PORT=1），额外设置 PYTHONDONTWRITEBYTECODE=1、PYTHONPATH=. 和以下四项，仅连接 127.0.0.1 专属开发库，凭据从指定文件只读获取。

```sh
export ARCH_MAINT_MYSQL_PORT=49367
export ARCH_MAINT_MYSQL_SERVER_UUID=d8f41385-fa93-11f1-b316-226088aaa38e
export ARCH_MAINT_MYSQL_DATABASE=arch_maint005_dev
export ARCH_MAINT_MYSQL_ENV_FILE="$D/db/r4/instance.env"
uv run --offline --no-sync --locked python -m pytest -q tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider --tb=short > "$D/db/r4/dev-test.log" 2>&1
```

- 退出 0，1 passed in 0.99s。用例先核对 UUID、库名、+08:00 和空库，再构造维保前序表子集与版本夹具，调用实际迁移函数执行 a14c802e71b5 → f68a51bd2390 → a14c802e71b5 → f68a51bd2390。异常外键动作、孤立引用、字段定义和历史 JSON 冲突均触发预期阻断。安全降级恢复非空及外键，孤立 ID、非空设备编码、空 ID 分别阻止有损降级。已验证新旧读写、历史名称、同码多条、零周期状态过滤和 REPEATABLE READ 并发。先写入旧引用时删除等待后被拒，先删除维保项时写入等待后返回 422。
- 同环境用 `uv run --offline --no-sync --locked python -` 经 SQLAlchemy 只读回查，退出 0，READBACK PASS。MySQL 8.4.6、UUID、目标和时区匹配，版本 f68a51bd2390，日志无外键，设备编码非唯一索引存在。日志 #11 保留 18，#12、#13 同为 D，#14 引用 19，#15 为 FREE 且 warning。维保项仅余 18、19，孤立引用 0。开发库已非空，不在其上复跑空库用例。
- 本次没有操作 Docker、QA 库、常驻库、8000、5190 或其他服务。不是全库迁移演练，真实切换及验收仍须独立决定。下文先前未获授权和 skipped 的记录保留为历史，当前开发补验以本节为准。独立 Verification 须自行复核。
- 资源由协调者登记，desktop-linux Compose 项目 arch-maint-005-r4，容器 arch-maint-005-r4-mysql（ID 4fc1cf21cfaa），卷 arch-maint-005-r4-data，网络 arch-maint-005-r4-net，端口 127.0.0.1:49367。测试连接已释放，未清理数据。专属库、D/db/r4/ 及先前候选与验证资源保留供复验及整合，待正式整合、验收和证据持久化后由协调者按授权定向回收。

## r4 首次交接历史


## r4 候选及实现

依据 [批准规格](spec.md) r4 及继续有效的 r3、r2 条款。D 指仓根 `.local/ARCH-MAINT-005`。基线 D/base 为正式 HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 和已有工作树变更。候选 D/src，补丁 D/candidate.patch SHA256 `d839c4a77d460931548d3097c351268581fa413931fa58d9db744b488c2a0cc1`。D/files.txt 为 31 个文件完整路径，D/sha.json 为逐文件哈希。D/handoff-r3 与 D/handoff1 存历史，旧候选不可直接应用。正式树 Development 仅更新本文件，PW 索引由主会话负责。候选未提交、未整合、未对 8000 或 5190 切换。

- r3 所列原 28 个文件继续纳入候选。r4 在 platform-world/frontend-javascript 的双语 README、src/app/maintenance 下 records.js、views/RecordsPage.vue、locales/{zh-CN,en-US}.json 和 tests/maintenance-log.test.mjs 上继续修改，并触达 views/TypesPage.vue。配置管理保养项目仍使用 maintenanceType，原类别、路径和权限不变。新增表单设备编码和项目必填在前，保养日期默认上海当天，操作人使用已有 user store 的 username，无已知用户时留空。日期和操作人可改，内容与周期选填，保留自定义字段。无周期时表单和详情隐藏下次日期及状态，混合列表无周期行以破折号占位，整个当前页均无周期时隐藏这两列。0 天仍计算。取消完成及一键更新，每次登记新增独立日志，保留纠错、删除确认、查询和历史兼容。
- platform-world/backend-python 下 app/maintenance 双语 README、api/records.py、schemas/records.py 与 tests/test_maintenance_records.py 继续修改，未扩大旧 API 必填规则。contracts/published/http-api/maintenance-records-v1 下双语 README、openapi.json 与 examples/maintenance.json 更新，新增 examples/fault-fields.json、fault-archive.json。公共四字段示例取首装 daily 项目，实际需先核对启用项与必填自定义字段。POST 后按 data.id 回查，无周期仍为 nextDate=null、status=pending。
- 故障固定字段不包含四项人工留档信息。沿用字段管理 fault-logs → items → fault_logs.custom_values，示例键 operator、faultCause、correctiveAction、handlingResult，均为选填字符串。网页与公共 API 共用定义。按需由管理员核对现有键并逐项配置，未增加默认种子、新表、权限或与停机实绩联动写入。
- 迁移、旧 ID 并发保护、日期 SQL 和维护项删除 409 等承接 r3，同一候选仍直接从 a14c802e71b5 升至 f68a51bd2390，未执行任何旧候选迁移。直接 SQL 绕过应用层引用保护。

## r4 DEV self-check

1. D/src/platform-world/backend-python 在正式 .venv 设置 UV_PROJECT_ENVIRONMENT，UV_CACHE_DIR=D/cache，set -a 后加载正式 .env.example，覆盖 TESTING=True、MYSQL_PORT=1 再 set +a。U 指 `uv run --offline --no-sync --locked python`。`PYTHONPATH=. U "$D/schema.py"` 成功生成合同，`U -m compileall -q app/maintenance alembic/versions/*f68a* tests/test_maintenance_records.py tests_mysql/test_maintenance_records_mysql.py` 和 `U -m alembic heads` 退出 0，唯一 head f68a51bd2390。
2. `U -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider` 退出 0，D/tests-r4-1.log 为 **34 passed、1 skipped**。包含四字段公共 POST 重复写入及 ID 回查、零周期和清空、四个自定义字段双向读写、停机未增加、19 个公共操作及示例、旧客户端、上海跨日状态与分页、SQLite 迁移、冲突与安全回退。唯一跳过为未授权的隔离 MySQL。
3. D/src/platform-world/frontend-javascript 链接正式 node_modules，加载正式 .env.example。仅测试构建进程覆盖 VITE_PROXY_TARGET=http://127.0.0.1:45185、VITE_APP_PORT=45186，VITE_OPERATOR_PAGE_ACCESS_JSON 与 VITE_SUPERVISOR_PAGE_ACCESS_JSON 同为 `["maintenance.log","maintenance.fault"]`。首次只指定操作员时构建被既有主管权限包含规则阻止，修正测试环境后 `pnpm --config.verify-deps-before-run=false build --outDir "$D/dist4"` 成功，D/build4.log 有原有块大小提示。未修改角色默认配置。`pnpm --config.verify-deps-before-run=false exec node --test tests/module-registry/page-access.test.mjs tests/module-registry/registry.test.mjs tests/maintenance-log.test.mjs` 退出 0，D/ui4.log 为 26 passed。
4. 后端上述环境 `PYTHONPATH=. U "$D/serve4.py"` 使用内存 SQLite、角色测试头与 D/dist4，D/serve4.log。仓根 `node .local/ARCH-MAINT-005/browser4.cjs` 两次均退出 0，Chrome 1550×950。首次管理员网页新增 lubrication、设备润滑、Equipment lubrication。操作员选择同设备同项目连续新增，#12 无周期，#13 零天即将到期。第二次 #14、#15 验证上海默认日期 2026-12-18 和默认用户名 Dev，改为 2026-01-02 及 Corrected，零天已超期。网页编辑清空周期 PUT cycleDays=null，扩展保留，检查第一条内容不变。按设备筛选、重置、详情、按 ID 删除确认、停用后历史保留及新增选项移除、公共 POST 422、重新启用后公共四字段写入回查均通过。测试 SQLite 删除最大 ID 后下一次插入可能复用该 ID。中英文菜单和项目、操作员配置页跳转及两个私有配置接口 403 验证通过。网页故障 #1、#3 录入四项后公共回查，公共故障 #2、#4 写入后网页详情逐项核对。未联真实登录、SMA 或生产数据。r4 浏览器未跨午夜，采用后端固定时间自检。
5. 仓根执行 `python3 "$D/pack.py" > "$D/files.txt"`、`python3 "$D/check.py"` 和 `python3 "$D/pack.py" --verify` 退出 0，核对修改链接、JSON、双语键、正式基线、哈希及 git apply --check -p1 --whitespace=error。

## r4 限制与资源

隔离 MySQL 仍待专项授权。未操作 Docker、实际库或执行 MySQL DDL、两种事务顺序实测。获准后按下方 r3 的空库、UUID、时区和端口条件执行 `U -m pytest -q tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider`，保留独立 QA 空库。真实切换另行批准。先核实身份和前序版本、停写停热加载，检查结构、外键、孤立与自定义键冲突，备份并异库验证恢复。核对候选一致性并整合后精确升级至 f68a51bd2390，复核无 FK、索引和历史值，按正式 uv run run.py 与 pnpm dev 入口重启。按实际权限配置并核对项目及故障字段，目标可用后用户自行新增，主会话继续联测。任何异常即停，安全时降回 a14c802e71b5 并配套回切代码。有损或部分 DDL 时保留现场，异库恢复备份并核对增量，禁止伪造或删除日志。

本轮 Chrome 和 pytest 临时内存库已释放。D/serve4.py PID 8529 监听 45185，保留隔离内存库供复核。主会话另负责 D/preview4/ 和已启动的 45188 用户预览，无验收结论。D 下 src、base、dist4、脚本、日志、补丁、校验文件、历史归档及既有临时资源留供验证整合。未操作旧 45165 和 45175。正式整合、验收及证据持久化后由主会话核实占用、停任务服务并定向回收，保护正式依赖和其他任务。

---

## r3 历史交接，已由 r4 替代

Task ID: ARCH-MAINT-005
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Handoff: r3 新候选交 fresh-context Verification。隔离 MySQL 尚未获授权，未满足该验证项。

## r3 候选与实现

按 [批准规格](spec.md) r3 和未变更的 r2 条款在隔离副本开发。D 为仓根 `.local/ARCH-MAINT-005`。正式 HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加原工作树改动构成 D/base。D/src 为本次候选。D/candidate.patch 的 SHA256 为 `5e8695656f5e5685016ed85befad2b58dea1206a33bff73ffa4341a38f28563c`。D/sha.json 逐文件记录基线和候选哈希，D/files.txt 共 28 项。D/handoff1 保留 r2 历史，禁止应用旧补丁。正式树本角色只更新本文件，候选尚未整合、提交或切换，8000 和 5190 不提供本次功能。

- CODE_INDEX.md、platform-world/backend-python/alembic/versions/20261217_1200_f68a51bd2390_log_equipment.py。替换未采用的 r2 迁移，直接从 a14c802e71b5 升级到 f68a51bd2390。检查版本、列、索引、实际外键目标和动作、孤立 ID、保养自定义键和 JSON 冲突。按实际约束名移除外键，保留 ID，加可空设备编码和非唯一索引，核对历史 ID 对与空编码。降级先检查孤立、空 ID、非空设备编码，安全时恢复非空及限制性外键，恢复后的约束名可不同。
- 同后端 app/maintenance 下 README 双语、api/{records,routes}.py、crud/{async_maintenance,records}.py、models/maintenance.py、record_domain.py、schemas/{maintenance_in,maintenance_out,records}.py、services/records.py，以及 tests/test_maintenance_records.py 和 tests_mysql/test_maintenance_records_mysql.py。取消 ORM 关系，设备登记无建档、无推导。历史列表按页收集非空 ID 批量补查名称与编码，旧名称过滤使用子查询。旧 ID 写入与维保项删除先用 SELECT FOR UPDATE 锁同一项，删除再锁定当前引用，冲突 409。直接 SQL 或绕过该事务的其他写入没有这些保护。
- platform-world/frontend-javascript 下双语 README、src/app/maintenance/{api/records.js,records.js,views/RecordsPage.vue,locales/en-US.json,locales/zh-CN.json}、tests/maintenance-log.test.mjs。maintenance.log → /maintenance/log → /api/v1/maintenance/logs → maintenance_logs，按日志 ID 操作。配置管理复用 maintenance.types.title、maintenance.types、/maintenance/types、管理员权限和两个页签，字段管理保持独立。contracts/published/http-api/maintenance-records-v1 下双语 README、examples/maintenance.json、openapi.json 说明兼容 ID 和计算结果，未增加公共管理能力。

## r3 DEV self-check

1. D/src/platform-world/backend-python 内以正式 .venv 设置 UV_PROJECT_ENVIRONMENT，UV_CACHE_DIR=D/cache，set -a 加载正式 .env.example，覆盖 TESTING=True 和 MYSQL_PORT=1，再 set +a。下述 U 为 `uv run --offline --no-sync --locked python`。首次提取合同发现删除 ORM 导入时误移除 Mapped，已恢复。重跑 `PYTHONPATH=. U "$D/schema.py"` 成功。执行 `U -m alembic heads` 唯一 head f68a51bd2390，`U -m compileall -q app/maintenance alembic/versions/*f68a* tests/test_maintenance_records.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。
2. `U -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider` 退出 0，D/tests-r3-2.log **33 passed, 1 skipped**。首次发现 SQLite 内联外键反射遗漏 CASCADE，改为 PRAGMA 核对后通过。覆盖移除 ORM、无建档 SQL、旧 ID 校验和删除保护、历史列表和名称过滤、异常外键、孤立 ID、冲突、升降级、状态日期、权限、分页、别名和 19 个公共操作及示例。
3. D/src/platform-world/frontend-javascript 链接正式 node_modules，加载正式 .env.example 后仅进程内覆盖 VITE_PROXY_TARGET=http://127.0.0.1:45175 和 VITE_APP_PORT=45166。`pnpm --config.verify-deps-before-run=false build --outDir "$D/dist3"` 成功，D/build3.log 有块大小提示。`pnpm --config.verify-deps-before-run=false exec node --test tests/module-registry/page-access.test.mjs tests/module-registry/registry.test.mjs tests/maintenance-log.test.mjs` 退出 0，25 passed，D/ui3.log。仓根 `python3 "$D/check.py"` 核对变更新链接、JSON、双语键，`python3 "$D/pack.py" > "$D/files.txt"` 与 `python3 "$D/pack.py" --verify` 核对差异、正式基线、哈希和 git apply --check -p1 --whitespace=error，均通过。
4. 后端上述环境 `PYTHONPATH=. U "$D/serve3.py"` 提供 127.0.0.1:45175、内存 SQLite、测试角色头和 D/dist3。仓根 `node .local/ARCH-MAINT-005/browser3.cjs` 首次在详情加载完成前填写操作人导致超时，脚本等待保存可用后重跑退出 0。Chrome 验证中英文配置管理与两个页签、字段管理、非管理员接口 403、网页停用 daily 后保留历史名称且新增不可选、公共配置过滤及 POST 422，再启用后 POST 200。日志新增零天、编辑八天、完成、详情、筛选重置、历史完成和删除确认通过，保留类型与扩展字段。D/serve3.log 无维保项请求。未联真实登录，r3 浏览器未快进午夜，跨日由本次后端固定时钟测试覆盖。

## r3 阻塞与切换

仅 MySQL 项因隔离环境专项授权缺失而跳过。未执行 MySQL DDL、Docker、真实库操作或双事务联测。获准后只用核实过的独占空库，设置 ARCH_MAINT_MYSQL_ENV_FILE、ARCH_MAINT_MYSQL_SERVER_UUID、ARCH_MAINT_MYSQL_PORT、ARCH_MAINT_MYSQL_DATABASE=arch_maint005_dev（独立验证用 arch_maint005_qa）。执行 `U -m pytest -q tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider`。该用例限定 127.0.0.1、UUID、库名、+08:00 和空库，构造维保前序子集及版本夹具，覆盖异常 FK、孤立、升级、降级、双向阻断、设备及历史读写、REPEATABLE READ 下两种并发顺序。测试库保留供复核，不能对非空库重跑。

真实切换另行授权。先确认实例身份、时区、实际版本 a14c802e71b5、目标结构和历史数据，停写和停止热加载，备份并异库试恢复。核对候选一致性后整合，在目标环境使用项目 uv 运行 Alembic 升至 f68a51bd2390。核验列、索引、无外键及历史 ID 后再从正式 uv run run.py 与 pnpm dev 入口启动。异常即停，未产生有损数据时可降至 a14c802e71b5 后配套回切代码。部分 DDL、孤立或有损回退时保留现场，异库恢复备份、核对增量后再决定切换。不得伪造引用或清空日志。目标可用后用户自行新增，主会话继续公共接口联测。

临时资源中本次 Chrome 与 pytest 内存库已释放。D/serve3.py PID 96919 仅监听 45175，使用独立内存 SQLite，保留供复核。D 下 src、base、dist3、handoff1、cache、脚本、日志、补丁、校验文件、db 和 notifier 供验证及整合使用，旧 45165 本轮未操作。整合且验收后由主会话核实占用和持久化证据，停止任务进程并定向清理，保护正式依赖链接目标。

---

## r2 历史交接，已由 r3 替代

Task ID: ARCH-MAINT-005
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Handoff: ARCH-MAINT-005 r2 交 fresh-context Verification 复核下述精确候选，隔离 MySQL gate 未满足。

已核对 [批准规格](spec.md)，仅在仓根 .local/ARCH-MAINT-005/src 隔离实施。常驻服务和真实库未切换。

## 候选及实现

D 为仓根 `.local/ARCH-MAINT-005`。基于 `91e0fd692dfa23f5585270d619714415dad4f328` 和当时正式工作树已有改动，D/base 为同布局基线，D/src 为隔离候选。D/candidate.patch SHA256 为 `a129b58e240260381383e7eb66ee8ed65437cb74b7dfa9674d173fb5af8d22dd`。D/sha.json 含 25 个文件前后 SHA256，D/files.txt 列出全路径。正式树 Development 只写本文件，未提交、未整合源码，未触碰热更新服务。主会话负责 PW 导航索引。

- CODE_INDEX.md 和 platform-world/backend-python/alembic/versions/20261217_1200_f68a51bd2390_log_equipment.py。a14c802e71b5 → f68a51bd2390，核实版本表（存在时）、列、索引、外键、配置和历史 JSON 键。保留旧 ID，不填设备编码。存在非空设备编码或缺失外键值时禁止降级。
- 同后端 app/maintenance 下双语 README、models/maintenance.py、schemas/{maintenance_in,maintenance_out,records}.py、{api,services,crud}/records.py 和后端 tests/test_maintenance_records.py、tests_mysql/test_maintenance_records_mysql.py。私有 maintenance 权限与匿名集成路由沿用原装配。输入按设备编码或有效旧 ID 校验，保留外键删除保护。请求共用上海业务日，合并后计算，按 last_date 与 cycle_days 在 SQL 计数分页前筛选，读取不回写。无效老周期无法算出日期时显示 pending，写入越界返回 422。
- platform-world/frontend-javascript 双语 README、src/app/maintenance 下 records.js、api/records.js、views/RecordsPage.vue、locales/{zh-CN,en-US}.json 和 tests/maintenance-log.test.mjs。页面 maintenance.log → /maintenance/log → 私有 /api/v1/maintenance/logs → maintenance_logs.equipment_code。保留旧值缺失时的维护能力，按日志 ID 操作。午夜重查，保存不发派生字段。contracts/published/http-api/maintenance-records-v1 双语 README、examples/maintenance.json 和 openapi.json 同步。

## DEV self-check

以下路径均相对 D/src/platform-world。后端在 backend-python 设置 UV_PROJECT_ENVIRONMENT 为正式后端 .venv，UV_CACHE_DIR 为 D/cache，set -a 后加载正式 .env.example，覆盖 TESTING=True、MYSQL_PORT=1 再 set +a。U 表示 `uv run --offline --no-sync --locked python`。

1. `U -m alembic heads` 退出 0，唯一 head f68a51bd2390。`U -m compileall -q app/maintenance alembic/versions/*f68a* tests/test_maintenance_records.py tests_mysql/test_maintenance_records_mysql.py` 退出 0。直接 uv 启动 alembic 入口失败，改用模块入口。以 PYTHONPATH=. 执行 `U "$D/schema.py"` 从 create_app(testing=True) 提取公开合同，退出 0。
2. `U -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider`。SQLite 覆盖冲突、升级、安全及有损回退、空值与长度、旧 ID、权限、自定义字段、固定上海午夜、-1/0/7/8、零天、历史异常、溢出、部分清空、别名及业务码跨页、更新时间和 19 个公开操作示例。首轮示例未同步，扩展迁移测试时发现测试辅助函数缩进错误，均已修正。D/tests3.log 为 30 passed, 1 skipped，外层 zsh 写只读 status 变量失败后重跑，D/tests4.log 退出 0，30 passed、1 skipped。
3. frontend-javascript 的 node_modules 链接正式依赖，加载正式前端 .env.example 后覆盖 VITE_PROXY_TARGET=http://127.0.0.1:45165、VITE_APP_PORT=45166。`pnpm --config.verify-deps-before-run=false build` 完成，D/build.log 有块大小提示。`pnpm --config.verify-deps-before-run=false exec node --test tests/maintenance-log.test.mjs` 1 passed。仓根 `python3 "$D/check.py"` 核对变更新链接、JSON 解析及双语键，`python3 "$D/pack.py" --verify` 复核基线、哈希及 git apply --check -p1 --whitespace=error，均通过。
4. 在上述后端环境 `PYTHONPATH=. U "$D/serve.py"`，仅监听 127.0.0.1:45165，使用测试角色头、内存 SQLite 和构建 dist。沙箱绑定受限，获准后执行。仓根 `node "$D/browser.cjs"` 退出 0。Chrome 首轮发现缺失编码文案位置错误，修复并重建后验证中文新增、零天预览、改 8 天、完成、详情、筛选重置、历史完成、删除确认及英文缺失值与列名。未请求维保项，提交体无 nextDate/status，类型和扩展保持。未模拟浏览器跨午夜，固定跨日由 API 测试和前端日期单测覆盖。未联真实认证、第三方或常驻服务。

## 阻塞、切换和回收

隔离 MySQL 尚未获专项授权，测试明确跳过，未验证真实 MySQL DDL、回退、旧关联、新旧写入或目标可用性。授权后只对独占实例设置 ARCH_MAINT_MYSQL_ENV_FILE（含 MYSQL_ROOT_PASSWORD）、ARCH_MAINT_MYSQL_SERVER_UUID、ARCH_MAINT_MYSQL_PORT、ARCH_MAINT_MYSQL_DATABASE=arch_maint005_dev（独立 QA 使用 arch_maint005_qa），执行 `U -m pytest -q tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider`。只允许已核对的空库，测试按维保前序子集建表并复用冲突、升级和回退场景，保留结果。不得复用其他任务库。

正式切换仍需独立授权。先核实名址、UUID、时区、前序版本和表结构，停写并停热加载，核查自定义键、存量日期及周期，备份并异库试恢复。复验候选和正式基线后整合，执行精确 Alembic 升级，复查列、FK、索引和历史值，再按正式 uv run run.py 及 pnpm dev 入口重启验证。任一步异常即停。安全时降至 a14c802e71b5 后配套回切旧代码，有损或部分 DDL 时保留现场，在独立库恢复升级前备份并核对增量后再决定切换。禁止删除日志或虚构外键。目标就绪后由用户自己新增，主会话跟进公共接口。

临时资源中 Chrome 已关闭，测试内存库随测试释放。D 下 base、src（含构建和依赖链接）、cache、脚本、日志、补丁、校验文件及主会话管理的 db、notifier 保留供验证、整合与复查。D/serve.py PID 67894 使用 127.0.0.1:45165 及独立内存库，供复查，未占用 45166。整合并验收且证据持久化后由协调者核实占用、停本任务进程、仅清理本任务资源，保护链接目标。

Task ID: ARCH-ENERGY-008
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Handoff: fresh-context Verification

# ARCH-ENERGY-008 r1 实施与 Development 交接

Human Owner 于 2026-11-27 批准 [r1 规格](spec.md) 并启动 STD Development。获批规格 SHA-256 为 `ec70143f6e3211fd912c03753944bb3a456278cbd5dbbd45d54b28d1f2c18d05`，获批草案 SHA-256 为 `84416d10dc4e197d1899edbf289f39fb3cc2ef52f4dd84033407e88717144cb3`。Development 使用 `backend-arch` 与 `code-document-indexer`。真实库迁移及服务切换由 Human Owner 针对具体目标另行批准。

## 交接对象

| 项目 | 已核对的交接事实 |
| --- | --- |
| 正式工作树 | `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，冻结时 Git HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`。正式业务源码尚未整合，热加载使用中的正式服务需等待获批的迁移与采用窗口。 |
| 私有候选 | `/private/tmp/arch-energy-008-r1.Z7RTbbYj/candidate`。私有基线 commit 为 `7542680b01d17dcbc4f2737411206c1f484c7a28`，含冻结时正式工作树中已采用但未提交的 006 和 007 Alembic 前驱。 |
| 可恢复补丁 | `/private/tmp/arch-energy-008-r1.Z7RTbbYj/ARCH-ENERGY-008-r1.patch`。SHA-256 为 `3dbf0dff90e1475498fe34b1b23c2426a2230e747006d0eebb86b7e161dad8e8`。 |
| 文件摘要 | `/private/tmp/arch-energy-008-r1.Z7RTbbYj/ARCH-ENERGY-008-r1-files.json`。25 个文件各有 preimage 与 postimage SHA-256，新增文件的 preimage 为 null。清单 SHA-256 为 `a4d78d5ed1040dc54f5e00561e67f562319d5f8300909bfb0868b5afda8983d5`。 |
| Diff 审计 | 候选运行 `git diff --check HEAD` 和 `git diff --binary --full-index HEAD`。从私有基线归档重放补丁后，25 个 postimage 逐文件匹配。正式树 25 个 preimage 逐文件匹配，正式树只读运行 `git apply --check` 通过。 |
| 新迁移 | 唯一 Alembic head 为 `b5a134be681f`，直接前驱为 `32ab7e787d26`。迁移执行需显式设置 `ENERGY_TASK_USAGE_EXPECTED_SCHEMA` 和 `ENERGY_TASK_USAGE_EXPECTED_SERVER_UUID`。 |

## 实际文件

- `CODE_INDEX.md`
- `backend/alembic/versions/20261127_1100_b5a134be681f_energy_sample_task_usage.py`
- `backend/app/equipment_observation/README.md`、`README.zh-CN.md`
- `backend/app/equipment_observation/api/energy_public_read_contract.py`、`routes.py`、`write_source_contract.py`
- `backend/app/equipment_observation/models/records.py`
- `backend/app/equipment_observation/services/async_energy_task_usage.py`、`energy_registered_ingest.py`、`energy_statistics.py`
- `backend/tests/test_energy_task_usage.py`、`test_energy_price_migration.py`、`test_energy_public_reads.py`、`test_equipment_observation_r10_flow.py`、`test_openapi_router_tags.py`
- `backend/tests_mysql/test_energy_task_usage_mysql.py`
- `contracts/published/http-api/energy-public-reads-v1/{README.md,README.zh-CN.md,openapi.json,examples/task-usage.json}`
- `contracts/published/http-api/energy-registered-ingest-v1/{README.md,README.zh-CN.md,openapi.json,examples/task-batch.json}`

既有回归同步四处预期和夹具。迁移图断言承接新的唯一 head 并保留前驱链断言，公开快照路径集合和 Energy 公有鉴权集合增加新 GET，共用 SQLite 夹具的能耗样本表补可空 `task_no`。原有行为断言继续运行。

## DEV self-check

在 macOS 使用仓库 uv 环境和 Python 3.13.3，`PYTHONPATH` 显式指向隔离候选的 `backend`。使用独占 MySQL 8.4.6 容器、回环端口 56999、READ COMMITTED 和 +08:00，全部 SQL 和迁移只指向 UUID 已核验的合成库。旧版与候选版均以 `uv --no-cache run --offline --no-sync run.py` 启动，绑定独立端口 57008 和 57009。MySQL pytest 复用 `OBS010_TEST_{PORT,UUID,PASSWORD,ACK}` 隔离指纹并自建随机合成库。

| 验收项 | Development 实测 |
| --- | --- |
| AC01 | 执行空库全链 `alembic -x obs_r10_writers_quiesced=yes upgrade head`。另一个合成库先到前驱，用旧版真实 HTTP 登记与旧 Bearer 各形成一条持久样本和回执，再执行 `alembic upgrade head`。迁移前后原始字段摘要一致，样本 2 行的 SHA-256 为 `fdef77f85e0ff539ab02f6d15c62e1aaa0f9a4ed2f212c11a8e906ca255eb3e2`，回执 2 行的 SHA-256 为 `8d0568fb84cace5bfae4d052680dc91ce6d9150add92e97aa176b44ed6c5cd2a`。历史新增字段全为 SQL NULL，原索引和回执外键保留，数据库 `EXPLAIN` 确认选用新增索引。无关后继上沿用原 profile revision 可读。 |
| AC02 | 标准入口真实发送单表、多表与乱序采集包，旧 latest/samples 分别得到 1010 与 1010／1000 两个独立时刻，回包字段不暴露任务号。MySQL 聚焦用例覆盖整包归属、前导零、非法字段、显式 null 和不存在于任务表的合法号。旧 Bearer 写入验匿名 401 和老回执重放，原 Web 权限及原公有读由回归覆盖。 |
| AC03 | 候选对旧包省略或显式 null 均返回原持久回执和 recordId，新增标签 409。MySQL 验证新包等价表示重放、移除或改标签 409、并发同包一回执、触发器全包回滚以及提交后丢失确认的 503 重试。 |
| AC04 | 真实 HTTP 验得 10 kWh、最新 1010、历史两点。聚焦用例覆盖零、时刻不足、同刻一致及冲突、回拨、质量、缺字段、规则及间隔。MySQL 在事实 SELECT 前注入无归属样本，确认计量配置与归属边界只用同一事实语句，冲突后仍返回最新 1010。覆盖外部任务的端点冲突、不同组独立及缺单位优先 `unit_unknown`。 |
| AC05 | 真实 HTTP 验得区间 2.5 m³ 及瞬时最新值 0。聚焦用例覆盖区间相接、求和、空隙、重叠、缺字段、无效／部分端点和同实际端点按记录 ID 排序。MySQL 验证外部区间相交与仅相接、空单位返回 null、停用指标存量可读，以及数值超界只影响相应指标。 |
| AC06 | 实际网络 HTTP 对照发布向量及 SMA 固定 JSON Pointer 的数字、零、null、空数组。MySQL 验证百分号编码中文、精确大小写、点号任务、空结果、稳定 422 和 503。503 覆盖关闭路由夹具、目标错配与实际表不可用。读前后样本相同，OpenAPI 验证 Energy 与显式空 security。实际 Uvicorn 200／422 访问日志未输出 task-usage 原始查询，旧 latest 和 Web 保持各自原访问日志行为。 |
| AC07 | 隔离 MySQL 执行实际降级。全空归属可降级，已有非空归属拒绝丢弃。模拟只提交新增列后重跑升级补齐索引，再次升级保持原历史和回执摘要。保留新结构且运行旧源码实测历史与原包重放，最终兼容版本复用已归属回执。 |

### 命令结果

- `uv --no-cache run --offline --no-sync alembic heads` 在冻结基线返回 `32ab7e787d26 (head)`，在候选返回 `b5a134be681f (head)`。两次退出 0。
- `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short -m no_db -k 'not test_openapi_contains_only_public_core_operation_tags and not test_openapi_excludes_disabled_hr_routes_and_c2_stays_clean' tests/test_energy_task_usage.py tests/test_energy_public_reads.py tests/test_energy_registered_ingest.py tests/test_equipment_observation_r10_flow.py tests/test_energy_price_migration.py tests/test_openapi_router_tags.py tests/test_core_migration_baseline.py`。71 passed，2 deselected，1 条 Python sqlite datetime adapter deprecation warning，退出 0。
- `uv --no-cache run --offline --no-sync python -m pytest --noconftest -q --tb=short tests_mysql/test_energy_task_usage_mysql.py tests_mysql/test_energy_registered_ingest_mysql.py tests_mysql/test_energy_public_reads_mysql.py`。4 passed，退出 0。
- 额外运行两个宽范围 OpenAPI 用例，在冻结旧基线同样失败。Core 总标签集合有既有差异，C2 即使指向正式 Git 的只读历史，仍缺任务外的 `ARCH_ACQ002_HISTORICAL_BACKEND` 预退役夹具。Energy 精确分类与原鉴权断言各自通过。
- uv 环境用内置 `compile()` 编译 81 个观测、迁移和能耗测试 Python 文件，退出 0。检查变更文档的相对链接及新用量锚点通过。标准入口 smoke、历史摘要对账、SQL NULL／索引／外键实查均退出 0。

## 采用边界与已知限制

本轮正式 dev 尚未采用 r1。真实目标的迁移、正式整合、服务切换与发送方采用须另行批准并按顺序协调。先备份和核对目标身份及前驱，执行迁移和历史对账，核对正式源码后启用服务，再切换发送方。试验范围为合成数据与已核验隔离环境。正式数据量下的聚合耗时和索引 DDL 窗口留待目标维护前核对。隔离结构降级用 `LOCK TABLES`，正式应用回退保留新结构和带归属回执。

## 临时资源收尾

已停止本任务两条 Uvicorn 启动进程，释放 57008／57009。专属 MySQL 容器与合成库已随 Docker --rm 移除，释放 56999。已回收旧版运行副本、补丁重放副本、临时 profile、合成运行配置、用例专属临时树及日志。保留上列私有候选、补丁和摘要清单供 fresh-context Verification 及后续整合。正式树整合、逐文件复核及独立验证证据固化后，协调者确认无其他依赖再回收。

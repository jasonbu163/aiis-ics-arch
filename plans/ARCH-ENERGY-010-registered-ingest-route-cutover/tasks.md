Task ID: ARCH-ENERGY-010
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Handoff: r2 隔离候选和聚焦自检交 fresh-context Verification

# ARCH-ENERGY-010 r1 开发交接

2026-11-30（上海时间），以[获批 r1](spec.md#能耗组优先登记写入沿用原路径--r1)实施。PM 登记批准时的规格 SHA-256 为 `e300ffd0d667808b53b23a50f2c7d891f4cff1627184b4826d405cd0576e9105`。规格末尾的 r2 增量仍待批准。开发使用后端架构和项目治理规范，隔离环境使用仓库 uv 锁定环境。

## 候选与范围

| 对象 | 核对结果 |
| --- | --- |
| 正式工作树 | `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，基线 `2fb1e99677df38354d09f095580dedc067a5139a`。正式 21 个文件前像逐字节匹配，`git apply --check` 退出 0。8000 从正式工作树热加载，运行源码候选在隔离路径。 |
| 候选 | `/private/tmp/arch-energy-010-r1.qZCw5l/candidate`。从基线 Git 归档冻结，私有归档基线提交为 `3f07d771c1964dbc76f32f7bc4fd4431050817b2`。 |
| 恢复补丁 | `/private/tmp/arch-energy-010-r1.qZCw5l/ARCH-ENERGY-010-r1.patch`，SHA-256 `45c7fd822e79b22cdfb1e0ec651b6a28c90d8dc74ca8dc648e6da1cc4d04f52a`。 |
| 文件清单 | `/private/tmp/arch-energy-010-r1.qZCw5l/ARCH-ENERGY-010-r1-files.json`，SHA-256 `4869ff69d99505d5988666663204ca937c381365c8cb829ab050355a8b1cdb44`。另外从冻结前像重放补丁，21 个后像相符。 |

- 原 `POST /api/v1/integration/energy/registered-samples` 直接调用既有组优先批次服务。移除 `/v2` 路由和重复的 OpenAPI 定义。原路径保留原 operation ID，从可信内网通过已登记且启用的来源免 Bearer 写入。
- 新的现行双语合同、OpenAPI 和合成批次位于 `contracts/published/http-api/energy-registered-ingest/`。历史两个版本的 README 标明适用时期，v1 来源管理链接继续可用。历史 OpenAPI 及全部请求、回执向量逐字节一致。
- 七个获批测试文件改为对应新合同或验证前驱兼容。机器 Bearer 上传、来源管理、采样查询、单价、批次规范化、数据表及 Alembic 沿用冻结基线。

## Development 自检

| 标准 | 观察结果 |
| --- | --- |
| AC01 | 候选 OpenAPI 仅注册一个登记 POST，标签为 `Energy`，`security: []`，请求和成功回执示例逐项匹配现行向量。回环 HTTP 原路径写入成功，`/v2` 返回 404。 |
| AC02 | 用冻结前驱的原路径和 `/v2` 在同一合成 MySQL 分别保存两批，合计 2 条回执及 14 条样本。通过候选原路径以组优先正文重放，保留原回执 ID、排序和记录 ID。全列比较覆盖摘要及合同和结果版本。改读数或任务号返回 409，查回的事实完全相同。 |
| AC03 | 新时刻表计优先报文返回 422 `equipment_observation.metric_scope`。聚焦回归覆盖禁用来源、无效组合、严格 JSON、数量与区间校验、第二条插入失败整批回滚及未知提交重试。实际回环同包并发只新增 1 条回执、7 条样本。 |
| AC04 | 实际注册的 129 个非目标路径及各 operation 与前驱逐项一致。隔离测试复验机器 Bearer 写入、来源管理权限、最新值、历史与任务用量，验证切换前后的既有读数。两项额外表计与曲线 MySQL 用例的造数调整待 r2 批准，见下文。 |
| AC05 | 两个随机回环端口分别运行冻结前驱和候选 Uvicorn。候选新写批次由前驱两种入口等价取回，再由候选原路径取回相同回执。重放全程维持 3 条回执、21 条样本，再次候选新写达 4 条回执、28 条样本。 |
| AC06 | 聚焦 no_db 46 通过。专属 MySQL 8.4.6、READ COMMITTED、+08:00 上聚焦 7 通过，最终回环 Uvicorn 复验 1 通过。运行时 OpenAPI、Python 编译、JSON 解析、修改的文档链接及 Git diff 空白检查通过。 |

### 命令与环境

在归档后端目录使用 `UV_PROJECT_ENVIRONMENT=<正式仓库>/backend/.venv`、`PYTHONPATH=$PWD`、`PYTHONDONTWRITEBYTECODE=1` 和合成应用配置。数据库专用容器绑定随机回环端口 49703，测试每项创建并回收自己的合成 schema。两项既有比较测试用同一专用容器，前驱和切换候选分别使用独立 schema。

- 无 DB 回归命令为 `uv --no-cache run --offline --no-sync python -m pytest -q -m no_db tests/test_energy_registered_ingest.py tests/test_energy_sampling_groups.py tests/test_energy_task_usage.py tests/test_energy_public_reads.py tests/test_energy_meters.py tests/test_energy_curve_groups.py tests/test_openapi_router_tags.py -k 'not contains_only and not excludes_disabled'`，退出 0，46 passed，2 deselected。
- 隔离 MySQL 回归命令为 `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short tests_mysql/test_energy_registered_ingest_mysql.py tests_mysql/test_energy_sampling_groups_mysql.py tests_mysql/test_energy_task_usage_mysql.py tests_mysql/test_energy_public_reads_mysql.py`，退出 0，7 passed。为复验最终回环测试，以同样环境执行 `python -m pytest -q --tb=short tests_mysql/test_energy_sampling_groups_mysql.py -k predecessor_receipts`，退出 0，1 passed，含实际回环 HTTP。
- 复建 MySQL 证据时，从冻结基线另归档一份源树，将 `ENERGY010_TEST_PREDECESSOR` 指向其 `backend`。提供独立实例的 `OBS010_TEST_PORT`、`OBS010_TEST_UUID`、`OBS010_TEST_PASSWORD` 以及 `OBS010_TEST_ACK=ARCH-OBS-010-r1:127.0.0.1:<port>:<uuid>`。测试核验服务器 UUID 并使用独占临时库。旧路由模块与旧 OpenAPI 请求定义从冻结快照加载，批次服务依赖与候选相同。在最终专项测试中用两个 Uvicorn 回环监听运行这两套路由。
- 基线和候选各执行全局标签及 C2 两个相同检查，均退出 1。全局标签断言失败前驱已存在。C2 使用只读 Git 对象时缺少既有 `ARCH_ACQ002_HISTORICAL_BACKEND` 前置路径。上述两项未计入 46 项通过。早期 MySQL 用 `pytest` 控制台入口导入正式树的同名测试模块而中止，改用当前归档的 `PYTHONPATH` 及 `python -m pytest` 后完成测试。

### r1 外的回归造数待批准

同一专用 MySQL 上执行 `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short tests_mysql/test_energy_meters_mysql.py tests_mysql/test_energy_curve_groups_mysql.py`。冻结前驱 2 通过，候选 2 失败。两用例分别在 `test_energy_meters_mysql.py:134` 和 `test_energy_curve_groups_mysql.py:155` 把原路由收到表计优先正文后实际返回的 422 `equipment_observation.metric_scope` 与预期 200 比较。表计用例需把追加项放入已组优先的 `items["electricity"]`。曲线用例需将字面量的 `meter1` 与 `electricity` 层级互换。整个检索中另有公有读 MySQL 通过共享 `batch()` 调用，已通过现行候选回归。两文件保持冻结前像，交 [r2 待批准增量](spec.md#6-arch-energy-010-r2-待批准增量)处理。

## 交接与资源收尾

正式源码保留前像，本机实际调用方仍按在用服务合同操作。后续按获批版本进行独立验证，再在获准窗口核对发送方、待投递队列及回执后采用候选。采用沿用现有库结构。

已回收 Development 的专属 MySQL 容器、合成库和凭据，两个回环 Uvicorn 监听均随专项测试结束关闭。已回收冻结执行副本、补丁重放副本、路由对照快照、pytest 目录和候选测试日志。保留上表候选、补丁和逐文件摘要供独立验证及正式整合核对。正式整合完成并固化证据后清理。


## ARCH-ENERGY-010 r2 开发交接

2026-11-30（上海时间），按[获批 r2](spec.md#6-arch-energy-010-r2-已批准增量)实施。审批登记后规格 SHA-256 为 `87312cb1f05f66dd5a3d98ce28e9b29d090afab9f7320bf4de23cdecc1c19513`。以正式 HEAD `2fb1e99677df38354d09f095580dedc067a5139a` 的新归档重放 r1 补丁后修改两处。

- `backend/tests_mysql/test_energy_curve_groups_mysql.py:153` 的 `primary: 0` 样本改到 `items["electricity"]["meter1"]`。
- `backend/tests_mysql/test_energy_meters_mysql.py:132` 将新增表计的 `reading: 0` 样本追加到共享批次的 `items["electricity"]`。

两文件各一行增量，原测试断言保留。r1 候选的 21 个文件后像逐字节复用，包括运行源码、合同和其它测试。公有读取使用共享 `batch()` 进行回归，测试文件沿用正式基线。正式 23 个文件前像核对一致，Python 编译、候选 `git diff --check HEAD` 和正式 `git apply --check` 均退出 0。

| 对象 | 路径及 SHA-256 |
| --- | --- |
| 候选 | `/private/tmp/arch-energy-010-r2.MRtUxn/candidate`，私有归档基线 `2512cb05ea9a1c60bf2e62055de4ff51831795e4` |
| 完整补丁 | `/private/tmp/arch-energy-010-r2.MRtUxn/ARCH-ENERGY-010-r2.patch`，`c7e5d14b66ca8c9706a272668b686c6d5795b6db567cc389642cc7d70960de9d` |
| 前后像清单 | `/private/tmp/arch-energy-010-r2.MRtUxn/ARCH-ENERGY-010-r2-files.json`，`cf9a881ab00887c25115d7fb1cdbc3defb433d2f203442caa6885a2e5b4ba525`，共 23 文件 |

### r2 聚焦自检

使用仓库 uv 锁定环境与合成配置。独占 MySQL 8.4.6、READ COMMITTED、+08:00，回环端口 65001，容器数据位于 tmpfs。通过 `OBS010_TEST_PORT`、`OBS010_TEST_UUID`、`OBS010_TEST_PASSWORD` 和 `OBS010_TEST_ACK` 确认专用测试实例，每项在临时 schema 执行。以下命令退出 0，3 passed（60.78 s）。

```zsh
uv --no-cache run --offline --no-sync python -m pytest -q --tb=short \
  tests_mysql/test_energy_meters_mysql.py::test_meter_migration_permissions_and_atomic_updates \
  tests_mysql/test_energy_curve_groups_mysql.py::test_curve_migration_guarded_successor_and_http \
  tests_mysql/test_energy_public_reads_mysql.py::test_public_reads_on_mysql_and_loopback_http
```

表计与曲线两个用例均通过原路径写入、回执重放及各自业务断言，公有读用例通过既有读取、实际回环与鉴权断言。按本轮聚焦范围复验这三个用例，r1 运行源码的检查及 r1 的两个造数失败记录保留于上文，对应独立记录见 [r1 Verification](checklist.md)。

### r2 资源与交接

本轮专属 MySQL 容器、临时合成 schema 和测试凭据已回收，回环监听随用例退出。pytest 临时目录及候选日志已回收。保留 r1 和 r2 隔离候选、补丁与摘要，用于恢复、独立验证及正式整合核对，证据固化并完成整合后回收。正式源码仍保持交付前像。本轮交 fresh-context Verification。

## 2026-11-30 本机 dev 采用

Human Owner 授权「直接合并到dev就好了啊。不用过度测试。」协调者在 r2 [独立验证通过](checklist.md)后，以正式 HEAD `2fb1e99677df38354d09f095580dedc067a5139a` 核对 23 个文件前像，执行 `git apply --check` 后将完整 r2 补丁合入正式工作树。23 个正式后像均与候选清单一致。CODE_INDEX 及双语目录已同步。

2026-11-30 14:04:32+08:00，现有本机 dev 服务经热加载正常提供 8000，OpenAPI 返回 200。Energy 下原 `POST /api/v1/integration/energy/registered-samples` 是唯一登记写入操作，免 Bearer，组优先请求示例正确。对旧 `/v2` 路径发起 GET 请求返回 404。原 operation ID 和其余 129 条路径的操作摘要均与前驱核对一致。在线检查为只读，沿用现有数据库结构。待 Human Owner 最终验收。

已核对 23 个正式后像并回收 Development 的 `/private/tmp/arch-energy-010-r1.qZCw5l` 与 `/private/tmp/arch-energy-010-r2.MRtUxn`，两份候选、补丁及摘要均随各自目录清理。

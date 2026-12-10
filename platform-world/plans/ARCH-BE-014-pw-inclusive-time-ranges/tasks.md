Task ID: ARCH-BE-014
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式工作树完成获批 r1 实施和自检，交独立 Verification 复验 AC01–AC08。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Updated: 2026-12-09 Asia/Shanghai

# Development 实施与交接

已在正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch` 实施四条 GET 的可选 `endInclusive`，运行隔离合成验证并核对公开合同。基线 HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`，获批 [r1 规格](spec.md) 的 SHA-256 为 `3d11654146787066db86523f30cc1cef7d812135196fe944bb37f37abc829bcc`。

## 实现与范围

1. `/api/v1/plans` 和 `/api/v1/performances` 的登录路由各自从已公开的查询类型派生单字段输入，经 Service 把开关传给共用查询。起止采用原时间归一化，闭区间比较原始列并在倒序时返回 `task.invalid_request`。登录范围和集成计划的查询模型分别绑定，保持注册预检与集成计划忽略额外参数的行为。
2. `/api/v1/quality/results` 使用派生的登录查询类型，复用日期格式和范围校验，并在 `true` 时使用含上界查询。集成质量绑定原查询类型，额外参数保持 HTTP 422。
3. `/api/v1/acquisition-data/history` 在原路由显式接收参数，沿用单端拒绝和七天上限。双端相等在 `true` 时查同一时刻，清空两端仍走最近分页。计数和列表共用同一过滤条件。
4. 新增三个 OpenAPI 快照和六份双语合同说明改动。对照旧文件和当前运行时契约，快照差异为目标 GET 新增布尔参数，历史文件保留原字节。

正式改动共 25 个文件。精确 SHA-256 列表位于 `.local/ARCH-BE-014/dev/source-manifest.sha256`，清单自身的 SHA-256 为 `ffb09a27f6bb36d84f25751d5a931cb6c075013f5f2900ba20510f0012dfb4e1`。

| 文件范围 | 交接文件 |
| --- | --- |
| `platform-world/backend-python/app/` | `plan/api/routes.py`、`plan/services/async_workflow.py`、`performance/api/routes.py`、`performance/services/async_workflow.py`、`task/crud/async_records.py`、`quality/api/results.py`、`quality/schemas/results.py`、`quality/services/results.py`、`quality/crud/results.py`、`plc_facts/api/v2.py`、`plc_facts/services/async_v2.py`、`plc_facts/crud/async_v2.py` |
| `platform-world/backend-python/tests/` | `test_generic_task_flow.py`、`test_quality_results.py`、`test_plc_facts_v2.py`、`test_acquisition_data_browse.py` |
| `contracts/published/http-api/` | [通用任务](../../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)、[质量](../../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)、[采集](../../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md) 各自的 `README.md`、`README.zh-CN.md` 与新 OpenAPI 快照。新文件名分别为 `openapi-pw-time-ranges-r1.json`、`openapi-pw-time-ranges-r1.json`、`openapi-acquisition-dev-r6.json`。 |

## Development 自检

macOS arm64，项目既有 uv 环境，Python 3.13.3、pytest 9.0.2、FastAPI 0.135.1、SQLAlchemy 2.0.48。测试使用同进程 ASGI、内存 SQLite 或任务目录的合成 SQLite 夹具。采集夹具使用等价的最小历史表和 `json_length` UDF，由夹具提供目标守卫和固定时钟，查询仍经过实际 API、Service 和 CRUD。运行器跳过正式 `.env`、安装合成配置并拦截 IPv4/IPv6 socket 绑定和连接。复用的质量测试包含其既有隔离 SQLite 迁移。MySQL 证据覆盖实际查询的方言编译及绑定项。

| 验收项 | 自检证据 |
| --- | --- |
| AC01 | 四条 GET 实测默认和显式 `false` 排除终点，`true` 命中两条终点。相邻窗口、下界、整秒和一微秒端点的实际记录 ID 与总数符合预期。 |
| AC02 | 四条 GET 实测等时点两条命中、无命中点返回空页、闭区间倒序返回适配后的 422。旧合法等值和倒序按各路由原结果断言。 |
| AC03 | 三条业务列表复验任一端及无端请求。采集复验双端配对、任一端拒绝与清空后的最近结果。 |
| AC04 | 三条业务列表复验跨偏移等时点、单上界和倒序。采集维持 `+08:00`。四条路由验证缺偏移、超六位小数及空上界的旧错误。 |
| AC05 | 采集复验恰好 168 小时，闭区间包含到界样本，多一微秒返回 422。合成过期、其他 PLC 和其他 DB 记录验证过滤在最近 50 条分页之前执行。 |
| AC06 | 实际查询验证成功信封、时间字段和质量字段定义。三条业务列表用现行权限依赖的用户替身复验匿名 401、无模块权限的操作员 403、管理员 200。采集免 Bearer，含相同时间的跨页 ID、精确总数和非法开关 422。使用 MySQL 方言检查四条查询的列表和计数语句、上下界、采集有效期与微秒绑定。 |
| AC07 | 实测集成计划忽略新参数，集成质量拒绝新参数，默认半开。按 SMA 五个参数的请求形状验证相邻半开窗口。正常装配及其 OpenAPI 均验证 v1 退役路由缺席。采集消费的现行合同回归及历史测试基线例外见下。 |
| AC08 | 三份新快照与运行时比较并分别反向投影至历史快照。仅四条正常装配的 GET 暴露可选布尔开关，默认 false。新增 README 链接有效，Python 编译和差异空白检查通过。 |

在仓库根运行以下命令。此次回归运行器使用独立缓存和离线 `uv`，合成操作全程在现有依赖环境完成。

```sh
dev="$PWD/.local/ARCH-BE-014/dev"
UV_CACHE_DIR="$dev/uv-cache" PYTHONDONTWRITEBYTECODE=1 \
  uv run --directory platform-world/backend-python --no-sync --frozen --offline \
  python "$dev/run-synthetic.py" pytest -q -m no_db \
  -k 'not test_mysql_authorized_ingest_browse_and_cleanup' \
  --basetemp "$dev/pytest-approved-final" -p no:cacheprovider \
  tests/test_generic_task_flow.py tests/test_quality_results.py tests/test_plc_facts_v2.py \
  tests/test_acquisition_data_browse.py tests/test_acquisition_consumption_contract.py
```

- 规格选集原样执行结果为退出 1，192 通过、2 失败、1 跳过、1 未选。日志 `spec-regression.log`。规格已排除需显式数据库授权的 `test_mysql_authorized_ingest_browse_and_cleanup`。跳过项是历史 BE012 B runner 的保留候选限制。
- 用 `git archive HEAD platform-world/backend-python` 导出原 HEAD 到 `dev/baseline`，复用正式 Python venv，在归档后端路径用相同合成运行器及任务本地 `--basetemp "$dev/pytest-baseline"` 单跑下表两个完整节点。退出 1，两个节点在原 HEAD 重现相同失败，详见 `baseline.log`。
- 再加 `-rs`，把 `-k` 改为 `not test_mysql_authorized_ingest_browse_and_cleanup and not test_business_runner_accepts_only_guarded_previous_and_successor and not test_single_forward_successor`，使用 `--basetemp "$dev/pytest-filtered-final"`。退出 0，192 通过、1 跳过、3 未选，`final-regression.log`。AC01–AC08 对应本轮用例均执行。
- 静态自检核对基线 HEAD、25 个精确产品路径、16 个 Python 文件编译、全部新增合同链接、三个原快照字节、移除开关后的三份快照 JSON 结构，以及 `git diff --check -- platform-world/backend-python contracts/published/http-api`。退出 0，`static-checks.log`。既有源码文件头仍与职责一致。

| 预存失败节点 | 两次运行的相同结果 |
| --- | --- |
| `tests/test_plc_facts_v2.py::test_business_runner_accepts_only_guarded_previous_and_successor` | 历史守卫要求 `/private/tmp`，项目任务夹具位于仓库 `.local`。在连接前报 `dedicated public temporary source required`。 |
| `tests/test_acquisition_consumption_contract.py::test_single_forward_successor` | 旧静态测试固定检查 Alembic head `9e0c5d41b7a2`，当前 HEAD 和候选都返回 `63ee9a7124d0`。 |

## 验证环境与资源交还

正式工作树已经承载候选。交接状态为 `developer_handoff`，由 fresh-context Verification 依据上述指纹和 r1 规格独立复验。此次证据覆盖隔离 ASGI、SQLite 结果及 MySQL 方言编译。正式服务的载入和采用状态待后续目标验证，前端接入待接口验收后由原聊天同步。

Development 临时资源集中在 `.local/ARCH-BE-014/dev/`，包含合成运行器、旧 HEAD 归档、测试夹具、日志、uv 任务缓存及文件指纹。保留至独立 Verification 和 Human Owner 最终验收，证据持久化后由协调者回收。测试进程已全部结束，测试数据仅位于进程内或任务目录。

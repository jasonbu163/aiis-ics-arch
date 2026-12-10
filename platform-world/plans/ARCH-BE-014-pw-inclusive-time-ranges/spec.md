Task ID: ARCH-BE-014
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-BE-014 r1，交 Development 按本规格实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW 四个既有 GET 显式启用时间范围含终点
Owner: Platform World Python 后端（计划、实绩、质量、PLC 事实模块）
Acceptance Chain Reference: 当前 ARCH-BE-014 r1 范围批准 → Development 交接 → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-FE-012、ARCH-TASK-001、ARCH-QUALITY-001、ARCH-ACQ-003、ARCH-ACQ-006
Created: 2026-12-09 Asia/Shanghai
Updated: 2026-12-09 Asia/Shanghai

# PW 时间范围含终点 API 审阅稿

## 1. 结论与源码基线

在四条现有 GET 增加可选布尔查询参数 `endInclusive`，默认 `false`。PW 后续发送 `endInclusive=true` 时，后端按实际时刻执行闭区间查询。既有不传参数的调用继续使用半开区间，现有集成计划和集成质量列表保留各自合同。采集历史是 PW 和 SMA 等程序共用的 v2 读取入口，参数由各调用方自行选择。

| GET 路由 | 时间参数与数据列 | 当前源码与访问 |
| --- | --- | --- |
| `/api/v1/plans` | `createdFrom`、`createdTo`，查询 `plan_main.created_at` | `app/plan/api/routes.py` → `app/plan/services/async_workflow.py` → `app/task/crud/async_records.py`。需要登录并具备计划权限。 |
| `/api/v1/performances` | `createdFrom`、`createdTo`，查询 `performance_main.created_at` | `app/performance/api/routes.py` → `app/performance/services/async_workflow.py` → 同一 `task_page`。需要登录并具备实绩权限。 |
| `/api/v1/quality/results` | `createdFrom`、`createdTo`，查询 `quality_main.created_at` | `app/quality/api/results.py`、`schemas/results.py` → `services/results.py` → `crud/results.py`。需要登录并具备质量权限，列表保留 `data.fields`。 |
| `/api/v1/acquisition-data/history` | `from`、`to`，查询 `acq_plc_facts_history.sampled_at`（接口字段 `sampledAt`） | `app/plc_facts/api/v2.py` → `services/async_v2.py` → `crud/async_v2.py`。当前开发读取合同免 Bearer，历史有效性取 `expires_at > now`，含未登记 PLC 的有效历史。 |

上表 `app/` 位于 `platform-world/backend-python/`。四列的 MySQL 类型均为 `DATETIME(6)`。依据为 `app/plan/models/plan.py` 的 `stamp()`、`app/performance/models/performance.py` 的 `created_at`、`app/quality/models/results.py` 的 `QualityDateTime` 以及 `app/plc_facts/models/v2.py` 的 `SampleV2.sampled_at`。质量 SQLite 测试通过该类型绑定带 `+08:00` 的固定六位小数文本。采集历史按采样时间过滤，入库时间 `storedAt` 继续只作记录信息。

- **PW 调用**。计划与实绩共用 `platform-world/frontend-javascript/src/app/plan/components/TaskPage.vue`，通过各自 `api/index.js` 发起列表请求。实绩拆分管理 `app/performance/views/split/index.vue` 另用 `api/performance.js` 分页取候选，当前只传页码及页大小。任务质量 `app/quality/views/results/QualityList.vue` 通过 `app/quality/api/index.js` 请求结果列表。采集 `app/acquisition-data/views/history/index.vue` 请求指定区间，或在清空两端后省略时间参数请求最近样本。当前上述调用都省略新参数。
- **公开与共享调用**。通用任务 v2 合同的 `GET /api/v1/integration/plans` 与登录计划列表共用当前查询模型和服务。质量 v1 的 `GET /api/v1/integration/quality` 复用查询模型、Service 和 CRUD，公开页只含记录分页。SMA 的 `automation-world/semantic-mapping-agent/src-tauri/src/services/acquisition.rs`（`fetch_history`）发送 `plcId`、`dbNumber`、`from`、`to`、`page`，依赖半开区间与现有分页。PLC Facts v2 合同 README 也指定 FFS、FF 等可采用这些读取入口。仓外实际请求参数未知。默认半开适用于调用方身份未知的请求。
- **历史与独立路径**。退役 v1 的 `GET /api/v1/integration/plc-facts/history`（含旧 cursor）见 `contracts/published/http-api/plc-facts-v1/`。当前 registry 不挂载该路由。现行消费续读和投递走 `app/plc_facts/api/consumption.py`、`services/async_consumption.py` 和 `crud/async_consumption.py` 的 `eventSeq`／有效期路径。维护操作走 `app/plc_facts/services/sync_v2_maintenance.py` 等独立入口。当前 `crud.history` 只由 v2 范围历史服务调用。样本上报、最近点位、选项、历史详情、消费与数据维护各按既有合同。

## 2. 请求与结果合同

**R01 · 选择模式。** 四条目标 GET 的实时 OpenAPI 声明 `endInclusive` 为可选 query boolean、默认 `false`，描述说明它控制上界比较。调用使用 `endInclusive=true` 或 `endInclusive=false`，按现有 FastAPI/Pydantic 布尔解析和路由错误适配处理。非法布尔值返回 HTTP 422，见 R02、R03 的既有命名空间。请求的时间省略用缺省参数表示，空串继续按非法时间处理。向 URL 传递 `+08:00` 时，由查询序列化器编码 `+`，手工 URL 使用 `%2B`。

**R02 · 计划、实绩、任务质量。** 下界存在时使用 `created_at >= createdFrom`。上界存在时，`true` 使用 `created_at <= createdTo`，缺省或 `false` 使用 `created_at < createdTo`。仅起点、仅终点、两端都省略均可查。仅起点或两端都省略时，开关无实际效果。两端均有且模式为 `true` 时，起止相等即查询该精确时刻，起点晚于终点返回 HTTP 422。计划和实绩倒序使用现有 `task.invalid_request` 及 `details={"field":"createdTo","reason":"invalid_time_range"}`。质量倒序复用已有模型范围错误，`quality.invalid_request` 及 `details.reason=value_error`。非法布尔值同路由的 `*.invalid_request`，`details.field=endInclusive`。`false` 或缺省时，计划和实绩合法等值／倒序仍返回 HTTP 200、空列表、`total=0`、`totalPages=0`。质量仍返回 HTTP 422 `quality.invalid_request`。

**R03 · 采集历史。** 继续用双端配对规则，单独提供任一端返回 HTTP 422 `plc_facts_v2.invalid_request`。双端省略时进入最近模式，在现有 PLC/DB 筛选和有效期过滤后取最近最多 50 条，保持现有分页方式。显式 `true` 也可走该模式且结果与省略开关相同。双端存在时按 `sampled_at >= from` 和 `sampled_at <= to`（`true`）或 `sampled_at < to`（缺省／`false`）。`true` 允许从与到相等，精确匹配该时间点的全部未过期样本，空结果返回 HTTP 200。倒序以及跨度大于 168 小时均返回 HTTP 422 `plc_facts_v2.invalid_request`。恰好 168 小时有效。默认与 `false` 模式仍要求 `from < to`。非法布尔或重复 query key 继续用该路由的 `plc_facts_v2.invalid_request`。

**R04 · 归一化与精度。** 计划、实绩沿用 `TaskDateTime` 与 `app/task/domain.py:local_time`，质量沿用 `QueryFilters` 的时间解析和 `QualityDateTime` 绑定。其现有显式偏移／`Z` 转换为上海实际时刻，按归一化结果判断等值或倒序。采集历史沿用 `app/plc_facts/v2_domain.py:parse_time`，只收带 `+08:00` 的现有格式。四条路由支持最多六位小数，SQL 保留微秒。输入 `2026-12-09T10:00:00+08:00` 表示精确到 `10:00:00.000000` 的一个时刻，闭区间包括 `10:00:00.000000` 并排除随后 `10:00:00.000001`、`10:00:00.500000`。带亚秒的终点依其给定值精确比较。直接比较原列和绑定时间，避免向上界补一秒、改为自然日、截断列、时区二次换算或应用层事后过滤。现有各路由的合法时间格式、非法时间处理及范围下限继续适用。

**R05 · 分页和兼容。** 同一个 SQL 谓词集合用于列表页和对应总数。沿用计划／实绩按 `createdAt,id` 同方向排序（默认倒序，可升序），质量和采集历史按各自时间与 ID 倒序，保留权限、有效期、其他筛选、分页参数及响应信封。相邻默认窗口 `[A,B)` 与 `[B,C)` 只在第二个窗口返回 `B` 的记录。显式闭区间 `[A,B]` 与 `[B,C]` 各自返回 `B`，适合独立查询。增量拼接应继续使用默认半开。共享查询模型可拆出仅供登录入口绑定的最小扩展，或在路由明确传入默认半开的内部开关。`/integration/plans` 保留现有额外参数忽略规则，传未声明的 `endInclusive=true` 仍为半开。`/integration/quality` 保留 `extra='forbid'`，带该未声明字段返回 HTTP 422 `quality.invalid_request`，`details.field=endInclusive`、`details.reason=extra_forbidden`。集成计划及集成质量 OpenAPI 均不声明此参数。实绩集成现有写入及按任务号读取继续走各自服务。

**R06 · 机器合同。** 更新 `generic-task-workflow-v2`、`quality-results-v1`、`plc-facts-v2` 的双语当前说明，并链接本次各自新增的 OpenAPI 快照。明确质量的私有入口和集成入口语义，明确 v2 采集历史为共用路由且默认半开。既有 JSON、Schema、向量、示例及历史链接作为原基线保留。三组快照测试对比运行时与后继快照，并以既有快照为基线比较 operation 的差异，仅允许目标 GET 多出的 `endInclusive` 参数。通用任务现有回归比较响应、请求体、安全项和组件，本次加上参数对比。质量沿用逐路径对比，PLC 后继快照沿用与 r5 相同的整份快照对比。业务版本、路由、operation ID、权限、响应模型和采集写入合同沿用现状。

## 3. 范围与路径

实现限于第 1 节的四个 GET、必要的查询下沉、对应合同及定向测试。实际使用的文件从下列范围选择，优先复用已有模型、验证适配、参数绑定和索引。

| 层面 | 路径 |
| --- | --- |
| 计划、实绩查询 | `platform-world/backend-python/app/{plan,performance}/api/routes.py`、`app/{plan,performance}/services/async_workflow.py`、`app/task/schemas/workflow.py`、`app/task/crud/async_records.py`。这里及后续表格文件的 `app/` 均相对该后端根目录。 |
| 质量查询 | `app/quality/api/results.py`、`app/quality/schemas/results.py`、`app/quality/services/results.py`、`app/quality/crud/results.py`。 |
| 采集历史查询 | `app/plc_facts/api/v2.py`、`app/plc_facts/services/async_v2.py`、`app/plc_facts/crud/async_v2.py`。 |
| HTTP 合同 | `contracts/published/http-api/generic-task-workflow-v2/{README.md,README.zh-CN.md,openapi-pw-time-ranges-r1.json}`、`contracts/published/http-api/quality-results-v1/{README.md,README.zh-CN.md,openapi-pw-time-ranges-r1.json}`、`contracts/published/http-api/plc-facts-v2/{README.md,README.zh-CN.md,openapi-acquisition-dev-r6.json}`。 |
| 回归 | `platform-world/backend-python/tests/{test_generic_task_flow.py,test_quality_results.py,test_plc_facts_v2.py,test_acquisition_data_browse.py}`。其中 `test_acquisition_data_browse.py` 仅调整受新参数影响的历史查询测试及替身。可选的专用 MySQL 回归落于 `platform-world/backend-python/tests_mysql/test_pw_inclusive_time_ranges.py`。 |
| STD 记录 | 批准后由各角色依阶段使用 `platform-world/plans/ARCH-BE-014-pw-inclusive-time-ranges/{spec.md,tasks.md,checklist.md}`，协调者同步 `platform-world/{PLAN.md,PLAN.zh-CN.md,plans/README.md,plans/README.zh-CN.md}` 的任务索引。 |

前端及双语 UI 文案归原 PW 界面工作，接口最终验收后再衔接，含采集历史允许相等的 UI 校验。`platform-world/docs/generic-plan-performance-guide{,.zh-CN}.md` 记录现行 PW 界面的终点排除口径，在本接口阶段仍适用，待前端实际接入时再核对。其他页面、写入、数据和 schema、来源注册、消费续读、设备、配置和生产采用各按原流程。55408、5190 继续使用各自当前接口，现有后端与数据库服务也留在原环境使用。

## 4. 验收矩阵

使用隔离合成记录。各路由在受筛选的同一数据组放 `L−1µs`、`L`、`U−1µs`、`U`、`U+1µs`、`U+500000µs`，其中 `L=2026-12-09T09:00:00+08:00`、`U=2026-12-09T10:00:00+08:00`。再放第二条与 `U` 同时刻的记录，ID 可区别。采集样本的 `storedAt` 刻意设在查询区间以外，并另备不同 PLC／DB 和过期样本，使用固定夹具时钟控制有效性。下表比较 HTTP 状态、记录 ID、总数和分页，忽略响应生成时间等动态值。

| ID | 验收 |
| --- | --- |
| AC01 | 四条 GET 分别查 `L..U`。缺省与 `false` 同为 HTTP 200，仅有 `L`、`U−1µs`。显式 `true` 返回这两条和两条 `U`。下界前和上界后的记录均未命中。将上界单独改为 `10:00:00.000001`，`true` 再命中该微秒记录。两相邻窗口的缺省结果只有后一窗包含 `U`，闭区间结果两窗都包含它。 |
| AC02 | 四条路由显式 `true` 查询 `U..U`，HTTP 200 且恰好两条 `U`，按 ID 决定同刻分页。取夹具中无记录的 `10:00:00.000002` 为双端，HTTP 200 空页。倒序均走 R02 或 R03 的 422。合法等值、倒序在缺省及 `false` 下分别比对各路由旧结果。 |
| AC03 | 计划、实绩、质量分别查仅 `createdFrom=U`（三种开关请求均匹配 `U` 及之后）、仅 `createdTo=U`（`true` 再含 `U`）、两端都省略（照常列表）。采集只填任一端在两种模式均为既有 422。双端省略在三种请求下回到相同最近结果。 |
| AC04 | 计划、实绩、质量用 `2026-12-09T02:00:00Z` 与 `2026-12-09T10:00:00+08:00` 做等时点、单上界和跨表示倒序断言。采集使用 `+08:00` 进行同精度断言、使用 `Z` 得 422。四条路由都复验无偏移和超六位亚秒输入得到既有 422。 |
| AC05 | 采集显式查询 `L` 到 `L+168h`，两种模式均有效且到界样本只在 `true` 命中。跨度再加 `1µs` 均得 422。使用多于 50 条未过期样本和更晚的过期／其他 PLC 或 DB 样本，验证清空时间后先应用有效期和设备筛选，再在最近最多 50 条内按页码取数。显式区间对合格记录按真实总数分页。 |
| AC06 | 四条成功信封、创建／采样时间字段、质量页面字段定义及计划／实绩／质量权限保留。验证三条登录路由的匿名 401、有身份但缺权限 403、获权 200。采集在启用的合成目标仍可免 Bearer 读取。用 `pageSize=1` 断言跨页完整集合、排序、总数及总页数与单页结果一致，含筛选和并列时刻。提交非法 `endInclusive` 断言各自现行 422 信封。 |
| AC07 | 以实际 HTTP 请求验证集成计划的半开（包括额外 flag 被忽略）、集成质量的半开、未知 flag 422 及默认相等／倒序 422。按 SMA 实际请求形状走采集 GET，闭区间能力上线后，省略 flag 的两相邻窗口仍无重复。正常装配的路由和 OpenAPI 继续没有已退役 v1 历史入口。运行现行消费和采集其他读取回归。核对消费与修复的范围和谓词没有被复用变更。 |
| AC08 | 三份新快照与对应运行时 OpenAPI 测试保持既有强度，分别去掉新增参数后与被冻结基线的范围做结构比对。正常装配仅四个目标 GET 声明 `endInclusive`，别名、位置、类型、缺省和描述均正确。检查新文档链接、试算矩阵及冻结工件的工作树 diff。 |

## 5. 交接、隔离与回退

Development 和 Verification 使用 `backend-arch`，以项目 `uv.lock` 和现有测试入口运行。首选同进程 ASGI 与隔离合成库。计划、实绩、质量复用现有装配。采集夹具使用隔离 SQLite 中等价的最小 `acq_plc_facts_history` 表及 `json_length` 测试 UDF，替换 MySQL 专属目标守卫和时钟，实跑原 API → Service → CRUD 的 SQL 过滤、计数和分页。若有允许使用的任务专属 MySQL 8.4 夹具，可直接实跑上述矩阵并记录 MySQL 证据。SQLite 适配只在测试夹具生效。对实际生成的列表和计数语句做 MySQL 方言编译／绑定断言，核对时间精度、`>=`、`<`、`<=`、有效期和绑定值。SQLite 与方言编译记录明确其证据范围。Docker、测试目标部署和其他库操作各按项目授权执行。每组夹具使用合成标识和数据，Development 交接记录命令、环境、退出码和对应验收项。

批准后从 `platform-world/backend-python/` 在合成配置下执行以下定向回归。数据库地址、库名、账号、凭据和采集配置均用合成值，日志及夹具资源落入任务 `.local`。测试进程移除其他既有任务的环境授权标记。采集 browse 文件整组带 `no_db` 标记，故另用 `-k` 显式排除其中受旧任务 ACK 控制的真实 MySQL 用例。

```sh
env -u ARCH_ACQ003_LIVE_READ_WRITE -u ARCH_ACQ003_FIXTURE_ACK TESTING=True \
  uv run pytest -q -m no_db -k 'not test_mysql_authorized_ingest_browse_and_cleanup' \
  tests/test_generic_task_flow.py tests/test_quality_results.py tests/test_plc_facts_v2.py \
  tests/test_acquisition_data_browse.py tests/test_acquisition_consumption_contract.py
```

另运行受影响 Python 静态检查与链接差异检查。Verification 从精确批准规格和交接开始，在 fresh context 独立重跑。

兼容风险主要来自共享模型意外扩大集成语义、对闭区间上界的错误取整、历史最近模式误走范围分页。通过上述两类集成调用、微秒边界和 50 条分页的验收保护。如果将来需要回退，先由前端采用方停止发送新参数，旧半开模式可立即继续使用，再按既有发布流程回退对应源码与合同。无 schema 改动，回退依赖项只有调用方启用状态与服务版本。真实预览／dev 切换按原聊天后续授权进行。

## 6. 审批记录

- 2026-12-09 Asia/Shanghai · PM 在 `.local/ARCH-BE-014/spec.md` 提交 r1 审阅稿，SHA-256 为 `3cdbc80c3ea4fe71d24f1af5c3fc00e23f0932d91566d2759d4a3f976164e799`。
- 2026-12-09 Asia/Shanghai · Human Owner 在本聊天明确回复「批准 ARCH-BE-014 r1。按 STD 实施后端，交接后安排独立 Verification。接口验收后，前端在原聊天同步时一起适配。」
- 2026-12-09 Asia/Shanghai · PM 将获批 r1 登记到 `platform-world/plans/ARCH-BE-014-pw-inclusive-time-ranges/spec.md`，交 Development 按本规格实施。收到实际 `developer_handoff` 后开展 fresh-context Verification，随后由 Human Owner 最终验收。范围、验收或风险发生实质变化时，按 STD 提交下一 Revision。

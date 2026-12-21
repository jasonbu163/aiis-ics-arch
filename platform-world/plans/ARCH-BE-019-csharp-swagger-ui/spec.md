Task ID: ARCH-BE-019
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 于 2026-12-21 批准 ARCH-BE-019 r1 范围，交 Development 按本版实施并记录自检。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 开发环境 Swagger UI、同源 OpenAPI 双入口及无库交互验证
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-011, ARCH-BE-017, ARCH-BE-018
Created: 2026-12-21 Asia/Shanghai

# C# 开发者从 /docs 查看和调试接口

**审阅目标**　沿用原有开发配置，执行 `dotnet run` 后打开 `http://127.0.0.1:18108/docs`。展开 Plan，输入错误的分页参数，直接看到服务端如何报错。无需另起前端、联网加载页面或准备 MySQL 实例。首次无库启动仍需提供满足配置校验的合成连接串。

## 1. 开发路径与现状

依据 [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md) 第 2–4 节及推进步骤 3。011 r3 已终验，008 r1 QA2 通过待终验，017 r1 仍是独立打包草稿。当前 C# 只有 `/openapi/v1.json`，三项 Plan 旧 Tag 为 Api，两个 GET 错误响应缺失，健康探针缺 operationId。此次只对齐查找、调试和验证流程。

| 操作 | Python · platform-world/backend-python | C# · platform-world/backend-csharp |
| --- | --- | --- |
| 准备与启动 | `uv sync`，`uv run run.py` | 固定 SDK 和锁还原，沿用 011 一次性 User Secrets 与 Development profile，`dotnet run` |
| 打开文档 | `core/registrar.py` 装配 FastAPI 并排序已注册 Tag，`/docs` 读取 `/openapi.json` | `Program.cs` 编排，`Common/Serialization/PlanOpenApi.cs` 适配元数据，新增同名入口并保留旧 JSON |
| 查列表参数和处理 | [routes.py](../../backend-python/app/plan/api/routes.py) → [list_plans](../../backend-python/app/plan/services/async_workflow.py) → [task_page](../../backend-python/app/task/crud/async_records.py) | [ListPlansEndpoint](../../backend-csharp/app/Plan/Endpoints/ListPlansEndpoint.cs) → [PlanQueryIn](../../backend-csharp/app/Plan/Contracts/PlanQueryIn.cs) → [PlanService](../../backend-csharp/app/Plan/Services/PlanService.cs) → [PlanQueries](../../backend-csharp/app/Plan/Persistence/PlanQueries.cs) |
| 回归 | `tests/`，`uv run pytest -q` | `tests/AIIS.Backend.Tests/`，沿用 MSTest 无库过滤 |

## 2. 交付要求

**R1　一个生成器、两个地址。** 保留 FastEndpoints.OpenApi 和 Microsoft.AspNetCore.OpenApi 现有 v1 生成链。所有环境下同源 GET `/openapi.json` 和 `/openapi/v1.json` 均直接返回 200 JSON，访问策略相同。只给 v1 增加别名，不复制静态文件、不改原文档路由模板、不把文档端点列为业务操作。

**R2　开发页面。** 仅 Development 挂载 `/docs`，允许同源跳转到其索引。使用 [Swashbuckle.AspNetCore.SwaggerUI 11.0.1](https://www.nuget.org/packages/Swashbuckle.AspNetCore.SwaggerUI/11.0.1) 内置页面、脚本、样式和图标，固定读取本服务 `/openapi.json`。按 [Swagger UI 配置](https://swagger.io/docs/open-source-tools/swagger-ui/usage/configuration/) 显式禁用外部 validator 和查询串配置覆盖，禁止外部文档、CDN 和自动业务调用。其他环境不挂载页面或资源，本期不加部署开启开关。保持原回环启动、配置校验、日志和授权。

**R3　操作清单。** 只从已启用端点产生元数据。每项有清晰摘要、唯一稳定 operationId、一个英文 Tag，按完整 Tag 名排序。保留 [008 QA2 原始 JSON](../../../plans/ARCH-BE-008-csharp-backend-plan-slice/evidence/qa2/formal-probes-attempt2/formal-openapi.json) 中按方法和路径对应的三项 Plan ID，健康探针补 `GetServiceHealth`。均匿名，无 JWT、Authorize、虚假锁或额外安全要求。区分 security 缺省、显式空数组与继承，不以图标推断授权。

| Tag 与操作 | 页面和 JSON 须准确表达 | HTTP 响应 |
| --- | --- | --- |
| Plan · GET `/api/v1/plans` | 六个可编辑单值 query，page 默认 1、pageSize 默认 20 且范围 1–100，正整数、Int32 偏移限制。coilNo 模糊匹配，grade、materialStatus、status 按现有查询。createdAt、id 倒序与分页字段 | 200、422、500、503 |
| Plan · GET `/api/v1/plans/{id}` | 必填 path 正 Int32，区分格式错误与记录不存在 | 200、404、422、500、503 |
| Plan · POST `/api/v1/plans` | application/json，标明会写库。按卷号创建，冲突与提交结果未知分开说明，未知先按 coilNo 查询并精确核对，禁止盲重试 | 200、409、415、422、500、503 |
| Service · GET `/health` | 无参数，原始 `{"status":"alive"}`，只表示进程存活 | 200 |

**R4　可试的示例。** 每项给出可用的合成请求和 200 响应示例。按实际 DTO、绑定器、校验器和异常映射提供每种已列错误状态的模型、错误键及示例，覆盖同一状态的不同业务原因。Plan 成功信封含 code、message、data、timestamp，失败 data 为 null，含 errorCode 及可空 errors。响应 timestamp 为 Unix 毫秒，业务时间为上海整秒带 `+08:00`。

- POST 示例用 `{"coilNo":"EXAMPLE-001","grade":"G","spec":"S","weight":"1.2300","thickness":"0.123","width":"10.00"}`。明确这六项必填、其余省略默认值、仅 remark 可为 null、未知或重复键拒绝。十进制输入支持数字或字符串，超精度非零位拒绝，三项尺寸重量按上述字段顺序输出固定 4、3、2 位字符串。
- pageSize 的说明写明有效范围和 101 失败示例，避免客户端 maximum 拦截此例。必须经 Try it out 和 Execute 真正请求服务端，不放宽服务端约束。

**R5　同步说明。** 双语 README 给出上表操作、无库前提、排错、写入风险和验证步骤。提供无库模板 `Server=127.0.0.1;Port=<未监听端口>;Database=docs_demo;User ID=demo;Password=demo_only`，说明替换端口后仅为本次启动进程传入 `Database__ConnectionString`，不覆盖已有 User Secrets。同步 CODE_INDEX 与 [HTTP 规范](../../../contracts/pw-api-standard.zh-CN.md)、[操作索引](../../../contracts/pw-api-index.zh-CN.md) 的 C# 双语段落，列出实际 ID、Tag、入口和环境限制。[接入指南](../../../contracts/pw-api-integration-guide.zh-CN.md) 仍仅适用 Python。禁止虚构 taskNo、upsert、by-taskno、时间过滤、Integration、登记或租约能力。

**R6　双语展示。** 新增摘要、参数说明、响应说明和 POST 写入警告等项目文案使用 .NET 原生资源，英文基础资源与简体中文资源键、占位符对称。显式取两种语言，在同一文档固定按中文在前、英文在后展示，不随宿主语言变化。保留原生 Swagger UI 控件、英文 Tag、operationId、字段名及响应机器值，不加语言切换器。

## 3. 获批后的写入边界

以下相对 `platform-world/backend-csharp/`，只改直接相关部分。

- `AIIS.Backend.Api.csproj`、`Directory.Packages.props` 仅新增 R2 的 UI 包，固定 11.0.1。通过现有 NuGet.Config 官方源核验 net10.0 包与内容哈希，用 SDK 定向再生成工程根和 `tests/AIIS.Backend.Tests/` 的 packages.lock.json，复核仅该 UI 直接及测试传递引用变化。禁止手改锁、整套 Swashbuckle、第二生成器、漂移升级或改源。
- `Program.cs` 限挂载及健康元数据，`Common/Serialization/PlanOpenApi.cs` 及按需新增同目录 `PlanOpenApiExamples.cs` 限文档。必要时仅在 `app/Plan/Endpoints/` 的 CreatePlanEndpoint、GetPlanEndpoint、ListPlansEndpoint 三个 .cs 中补文档元数据。
- 仅新增 `Common/Serialization/PlanOpenApiText.resx` 与 `Common/Serialization/PlanOpenApiText.zh-CN.resx` 承载 R6，读取逻辑归现有文档适配层。
- `tests/AIIS.Backend.Tests/Contracts/HttpTests.cs`、可新增同目录 `SwaggerUiTests.cs`，`README.md`、`README.zh-CN.md`、`CODE_INDEX.md`。仓根 `contracts/pw-api-standard{,.zh-CN}.md`、`contracts/pw-api-index{,.zh-CN}.md` 严限 R5。任务文件按角色分管，索引由主协调同步。

不动 Python、业务行为、模块注册规则、鉴权、配置文件、真实秘密、数据库、部署或发布。无自建前端、工程重组、Windows 打包、CI、tag 或服务切换。生产临时开放、业务兼容和数据库采用另批。

## 4. 逐项验收

Development 与独立 Verification 各自在 macOS 使用 SDK 10.0.403。临时副本、隔离 APPDATA、合成配置、日志、缓存和浏览器资料放仓根 `.local/ARCH-BE-019/` 各自子目录。应用和子进程仅使用符合 011 校验的合成连接串、未监听回环端口和独立 HTTP 端口，禁止访问真实秘密、数据库或执行成功业务写入。

| 验收 | 可复验结果 |
| --- | --- |
| AC1 · R1–R2 | API 和测试 csproj 分别执行 `dotnet restore <项目路径> --configfile NuGet.Config --locked-mode`，再执行 `dotnet build AIIS.Backend.Api.csproj --no-restore`、`dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'`，均成功。复核锁差异，缺连接串仍按 011 退出 1 |
| AC2 · R1–R4 | Development、Staging、Production 各自在同一进程、相同协议、Host、端口、请求头与模块状态下比较两条 JSON，不跨进程比较动态 servers 地址。各组内忽略对象键顺序后深度相等，引用可解析。逐项断言四个操作、Tag 顺序、ID、参数、模型、示例、错误与安全声明。校验合成 POST 示例可经现有绑定与校验，不向服务提交 |
| AC3 · R2–R4 | 新浏览器上下文禁外网、保留回环，检查页面与网络记录。无外部请求尝试、无自动业务请求，查询串无法改文档源。展开两组、检查示例，列表输入 pageSize=101 并执行，实际 GET 返回 HTTP/code 422、errorCode=plan_invalid_request、errors 含 field=pageSize 和 rule=pagination_range。记录请求、响应和页面证据，确认查库前返回 |
| AC4 · R1–R3 | 以 `Modules__Plan__Enabled=false` 重启独立开发进程，清缓存重载。页面与两份 JSON 仅余 Service，无残留 Plan 组或操作。GET 集合、GET 详情、POST 集合（空对象）均 404，健康正常。恢复开关重启后四项恢复 |
| AC5 · R1–R2 | 不用开发 profile，分别以 Production、Staging 启动独立进程。`/docs`、索引和开发时实际脚本与样式路径均 404，两份 JSON 和健康仍为 200，无文档 UI 泄漏 |
| AC6 · R5–R6 | 比对两份资源原始键、占位符与非空译文，核验两份 JSON 及浏览器双语摘要、参数和执行前可见的写入警告，无缺键回显。双语步骤、链接、操作 ID 与实测一致。审计全部 diff 和新增文件，保全并行改动，确认正式源码与受验入口一致。记录命令、退出码、环境、限制、资源回收与保留条件 |

## 5. 风险、回退与交接

文档可能落后于手工绑定，浏览器也可能拦截错误样例，故同时验证生成结果和真实交互。还原失败、锁图超范围或浏览器证据不足时记录阻塞，不擅自换包或以 HTTP 测试代替浏览器。回退只撤本任务代码、锁、测试和文档差异，复核原 JSON 与无库回归，保护其他工作。

2026-12-21，PM 创建 r1 草稿，待 Human Owner 范围决定。获批后 Development 使用 `backend-arch` 核对 API 契约，按 `i18n-workflow` 管理双语键、`code-document-indexer` 同步源码索引，按 `project-governance` 维护文档并写 tasks.md。developer_handoff 后由 fresh-context Verification 独立复验并创建 checklist.md，再交 Human Owner 终验。范围、依赖、风险或验收实质变化须另修 Revision 并重新批准。

2026-12-21，Human Owner 批准范围，原文为“批准 ARCH-BE-019 r1，按规格实施 Swagger UI 和 Python 版本的开发体验对齐，做隔离无数据库验证和真实浏览器交互测试。”

批准前 spec.md SHA-256 为 `11a6bc728930281cc04b3c7dfadd77b0eccf32a50bf17b61482cee826a13203e`。本次仅登记批准并交接 Development，r1 范围与验收要求不变。

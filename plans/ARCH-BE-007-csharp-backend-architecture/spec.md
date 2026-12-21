Task ID: ARCH-BE-007
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 于 2026-12-21 批准 ARCH-BE-007 r2 架构设计。下一步只审阅 ARCH-BE-011 r3 规格，各项软件实施另批。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 独立 C# 后端架构、Python 开发体验与 PW 接口对齐
Owner: AIIS ICS Architecture Backend
Acceptance Chain Reference: 第 7 节，设计审阅与各实施任务分别批准
Related Task: ARCH-BE-008, ARCH-BE-011, ARCH-BE-014, ARCH-BE-015, ARCH-BE-016, ARCH-BE-017, ARCH-BE-018
Created: 2026-10-28
Updated: 2026-12-21

# C# 后端架构与 Python 开发体验对齐

**设计目标**　熟悉 Python 后端的人，进入 C# 工程后能按相同的业务模块找代码、启动服务、打开 Swagger UI、检查接口和查看测试结果。两端共用 PW 接口规范和项目管理流程，代码沿用各自语言的常用写法。

r2 自 2026-12-21 获批生效，取代[已批准的 r1](evidence/spec-r1-approved.md)。r2 延续独立后端、单 API 工程、模块内分层、直接访问 MySQL 和逐模块替代的路线，补充迁移后的目录、日常操作、Swagger UI 和逐项核对接口的方法。**本次只审阅设计，不实施软件。**

| 关注点 | 当前状态 | r2 目标 |
| --- | --- | --- |
| 找代码 | 两端已有 `app` 业务目录，C# 只有 Plan | 同一业务用相同模块标识，职责和查找顺序一致 |
| 启动 | C# 默认连接串为空，需外部配置 | 开发者配置一次后直接 `dotnet run`，能从终端定位缺失配置 |
| 查接口 | Python 有 `/docs`，C# 只有 `/openapi/v1.json` 文档 | 两端开发环境均从 `/docs` 调试，C# 保留原 JSON 地址 |
| 对接 | Python 继续正式交付，C# 有三项匿名 Plan 操作 | 逐项证明调用方、权限、业务结果与数据兼容后再切换 |

## 1. 按业务找代码

以下路径分别相对 [Python 工程](../../platform-world/backend-python/README.zh-CN.md) 和 [C# 工程](../../platform-world/backend-csharp/README.zh-CN.md)。保留 C# 的 PascalCase 目录、类型与文件名，模块标识沿用 `plan`。首期一个 API 项目加测试项目，按真实能力增加模块，不预建空目录、通用仓储或多个服务。

| 要做的事 | Python | C# | 责任边界 |
| --- | --- | --- | --- |
| 找启动入口 | `run.py`、`main.py`、`core/registrar.py` | [Program.cs](../../platform-world/backend-csharp/Program.cs) | 只负责宿主、配置、依赖与路由装配 |
| 启用模块 | `app/plan/manifest.py`、`app/module_registry.py` | [app/Plan/ModuleManifest.cs](../../platform-world/backend-csharp/app/Plan/ModuleManifest.cs)、`Common/Modules/ModuleRegistry.cs` | 模块本地唯一声明，显式注册 |
| 找路由 | `app/plan/api/` | `app/Plan/Endpoints/` | 绑定输入、调用服务、返回结果 |
| 查字段和校验 | `app/plan/schemas/`、共用 `app/task/schemas/` | `app/Plan/Contracts/`、`Validators/` | 输入、查询、输出 DTO 与 EF 实体分开，FluentValidation 校验输入形状 |
| 查业务 | `app/plan/services/`、`domain.py` | `app/Plan/Services/`、`Domain/` | Service 负责用例和事务，Domain 保持纯规则 |
| 查表和查询 | `app/plan/models/`、`crud/`、`database/` | `app/Plan/Persistence/`、`Infrastructure/Persistence/` | 模块拥有实体、映射和查询，基础设施装配 DbContext |
| 查公共行为 | `common/`、`settings.py` | `Common/`、`Configuration/`、`Infrastructure/Logging/` | 公共响应、序列化、时间、配置校验和日志 |
| 找测试 | `tests/`、`tests_mysql/` | `tests/AIIS.Backend.Tests/` | 用测试类别分开无库回归和 MySQL 验证 |

**排查计划列表的筛选条件**　 从 `GET /api/v1/plans` 开始，Python 查 [routes.py](../../platform-world/backend-python/app/plan/api/routes.py) 的 `PWQueryFilters` 和 [async_workflow.py](../../platform-world/backend-python/app/plan/services/async_workflow.py) 的 `list_plans`，再跟到 [app/task/crud/async_records.py](../../platform-world/backend-python/app/task/crud/async_records.py) 的 `task_page` 查看最终分页查询。C# 从 [ListPlansEndpoint.cs](../../platform-world/backend-csharp/app/Plan/Endpoints/ListPlansEndpoint.cs) 依次查 [PlanQueryIn.cs](../../platform-world/backend-csharp/app/Plan/Contracts/PlanQueryIn.cs)、[PlanService.cs](../../platform-world/backend-csharp/app/Plan/Services/PlanService.cs) 和 [PlanQueries.cs](../../platform-world/backend-csharp/app/Plan/Persistence/PlanQueries.cs)。参数能用但文档缺项时，再查 [PlanOpenApi.cs](../../platform-world/backend-csharp/Common/Serialization/PlanOpenApi.cs) 的手工绑定说明。

新增模块时，在所属模块声明稳定 ID、开关、依赖和出口。注册前拒绝重复 ID、缺失依赖和路由冲突。停用后重启，实际路由和文档同时移除。注册不连库、不建表、不启动采集。跨模块写入经所属 Service，避免相互注入形成循环依赖。

## 2. 开发者日常操作与项目管理

命令分别从各自工程目录执行，使用仓库锁定工具链。表内标明尚待实施的入口，不能当作当前启动教程。

| 操作 | Python | C# |
| --- | --- | --- |
| 准备环境 | `uv sync`，依赖归 `pyproject.toml`、`uv.lock` | 按 `global.json` 使用 SDK 10.0.403，`dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode`，测试项目同样单独还原 |
| 配置与启动 | 工程自有配置，`uv run run.py` | 目标为非敏感 `appsettings.json` 加 Development User Secrets，一次设置 `Database:ConnectionString` 后直接 `dotnet run` |
| 定位问题 | 查看终端和 JSONL 日志 | 目标为开发终端简洁文本，部署 stdout 和所有落盘日志为 JSONL。当前开发终端也输出 JSONL |
| 测试 | `uv run pytest -q`，数据库测试按专项说明 | 还原后 `dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'`。旧进程测试依赖 macOS，Windows 另验 |
| 查打包方法 | [BUILD.zh-CN.md](../../platform-world/backend-python/BUILD.zh-CN.md) | Windows 首版按 017 草案在双语 README 给出完整教程。若后续独立成双语 BUILD，README 保留链接，只维护一份操作正文 |

沿用 ASP.NET Core 原生配置及 typed Options。命令行、进程环境、开发 User Secrets、环境 JSON、基础 JSON 按此顺序优先。部署由宿主注入 `Database__ConnectionString`，不带开发 profile 或秘密文件。禁止复制 Python 的真实配置。启动校验失败应指出配置键和环境，日志保留事件、请求标识、结果与错误码，排除口令、Token、连接串、客户正文和异常中的敏感值。`/health` 只证明进程存活。

两端用双语 README 说明准备、启动、测试、排错和打包入口，用 PLAN 和任务目录指向同一份任务记录。结构改变同步 CODE_INDEX。新接口同时维护对应的双语共用文档，业务样例只用合成数据。STD 沿用 PM 规格、精确批准、Development 交接、独立 Verification 与 Owner 终验，语言切换不新增审批流程。

## 3. Swagger UI 的使用体验

**目标操作**　开发者打开 `http://127.0.0.1:18108/docs`，展开 Plan，找到列表、详情和创建，查看请求示例与错误响应，直接用 Try it out 检查参数。当前 C# 尚无此页面。

1. **同一份文档。** 保留 FastEndpoints.OpenApi 与 Microsoft.AspNetCore.OpenApi 生成链。新增 `/openapi.json` 作为 v1 入口，与 `/openapi/v1.json` 返回同一份定义。Swagger UI 读取本服务的 JSON，优先采用 `Swashbuckle.AspNetCore.SwaggerUI` 内置资源，避免外网 CDN 和第二套生成器。依赖版本与锁变更由后续任务验证。[FastEndpoints 说明](https://fast-endpoints.com/docs/openapi-documents) · [微软接入示例](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/using-openapi-documents?view=aspnetcore-10.0)
2. **容易查找。** 每项业务操作只设一个英文主 Tag，按完整名称字母序排组。子组采用 `模块 - 子模块`，集成组只追加 ` - Integration`。首期仅展示实际启用的三项 Plan 业务操作，无占位集成组。健康探针归 Service 组。[008 QA2 历史快照](../ARCH-BE-008-csharp-backend-plan-slice/evidence/qa2/formal-probes-attempt2/formal-openapi.json) 中三项业务 Tag 均为 Api，两项业务 GET 只列 200，/health 的 Tag 为 AIIS.Backend.Api 且缺少 operationId。后续须同步修正元数据和补齐真实错误响应。隐藏别名和退役路由不进入文档。
3. **可以照着试。** 明确路径、参数位置、必填、可空、默认值、精度、分页、请求类型和成功及错误示例。手工解析字段也须可输入。示例反映该版本真实 DTO，C# 创建示例使用 `coilNo`，不能套用 Python 的 `taskNo`。执行请求可能写入，页面不得自动发送业务请求。
4. **如实表达权限。** 当前匿名 Plan 不显示虚构的 JWT 或 Authorize。后续只有已实现对应认证的操作才声明安全方案。区分未声明 security、显式空数组和操作级要求，说明登记、来源、租约等附加条件。锁图标无法替代服务端校验。
5. **按环境控制。** Development 默认启用 UI。其他环境默认关闭页面和 UI 资源，部署调试如需临时开放，须显式配置并限制访问。UI 开关不改变业务授权，也不关闭现有 Production `/openapi/v1.json`，保留 017 的无库探测。新增同义 JSON 路径遵循原文档访问策略。

## 4. 按 PW 共用规范核对业务接口

[ARCH-BE-018 r1 终验](../../platform-world/plans/ARCH-BE-018-shared-api-documentation/checklist.md) 的 Python 基线为 54 组、238 项操作，其中 49 项 Integration。共享表合入并行 ARCH-PLC-004 r2 的 v3 capabilities、samples 后为 240 项、51 项 Integration。v3 的验收和环境采用单独核实。上述数字不代表 C# 覆盖量。

每个拟迁移操作先用 [HTTP 规范](../../contracts/pw-api-standard.zh-CN.md) 填写两端合同，按 [操作索引](../../contracts/pw-api-index.zh-CN.md) 定位方法、路径与 Tag，再用 [接入指南](../../contracts/pw-api-integration-guide.zh-CN.md) 核对调用顺序和准入条件。指南当前仅适用于 Python。对照选定版本的路由、序列化、服务、实际响应和数据库结果，记录未支持项、证据和批准的差异。

| 核对项 | 设计要求和当前差异 |
| --- | --- |
| 方法与身份 | 保留 `/api/v1`、复数资源、显式动作和唯一稳定的 operationId。Python `POST /plans/upsert` 与 `POST /integration/plans/upsert` 按 taskNo 写入，可按 `/by-taskno/{taskNo}` 回查。C# 只有 `POST /plans`、`GET /plans`、`GET /plans/{id}`，按卷号创建。这里省略公共前缀 |
| 权限与生命周期 | 沿用 015 r2 的用户权限 legacy/actions 区分。不能把私有操作匿名开放。Integration 逐项核对可信网络、开关、凭据与来源。DAA 普通样本免 Bearer 仍要登记，SMA 专属消费需要服务凭据与租约。016 r1 的观测、能耗指标发现免 Token，来源键不能充当密码。保留约定隐藏别名，退役机器接口按原方法保持 404/405 |
| 字段与精度 | 核对 camelCase、动态键、类型、枚举、重复和未知键。省略、null、零和空串各自测试。集成实绩更新省略状态仍设 running，可能重开已完成任务。Python 任务自定义数值忽略尾零后最多 12 位小数，超过 5 位按中点远离零舍入到 5 位，舍入后整数最多 10 位。C# weight、thickness、width 输出固定 4、3、2 位字符串，输入超精度的非零位拒绝 |
| 分页与时间 | 计划默认第 1 页、每页 20，范围 1–100，默认 createdAt、id 倒序。核对 total、空页、筛选和排序。C# 固定倒序，缺少 Python 时间筛选。014 r1 的 endInclusive 只适用于 Python 计划、实绩、质量结果和采集历史四项普通 GET。默认半开，true 包含精确终点，禁止把整秒扩到整秒末尾。按规范分别检查相等、倒序及微秒边界 |
| 响应与重试 | 分别断言 HTTP、code、message、data、outcome、errorCode 及字段错误，保留各操作实际结构。Python 任务错误可含 details，C# 可含 errors。绑定、校验和业务错误均走约定响应。提交未知时，Python 按 taskNo 对账，C# 遇 `plan_write_outcome_unknown` 先按 coilNo 查找并精确比对，禁止盲重试 |

## 5. 独立运行、数据与现场边界

- **调用关系。** Python 继续经 SQLAlchemy 访问 MySQL。C# 经 FastEndpoints、Service、EF Core 和 Oracle MySQL Provider 独立访问 MySQL。保持单一 Provider，稳定版本、直接依赖和锁定结果一并验证。不通过 FastAPI 代办业务。
- **数据归属。** [C# 映射](../../platform-world/backend-csharp/app/Plan/Persistence/PlanEntityConfiguration.cs) 使用 `plans.coil_no`，[Python 模型](../../platform-world/backend-python/app/plan/models/plan.py) 使用 `plan_main.task_no`。[通用任务迁移](../../platform-world/backend-python/alembic/versions/20261111_1400_5f7a9c1e3b25_generic_task.py) 会删除旧表。学习切片保持隔离，不能换连接串直接共写。已有表由 Alembic 或明确的维护任务唯一管理，启动与请求不得自动迁移、建表或 seed，不以全库 revision 作为模块运行条件。
- **事务。** 请求范围 DbContext 不跨请求共享，同一实例不并发操作。查询参数化、分页并传递取消信号。仅 Service 控制提交和回滚，业务写入与幂等回执共用事务，唯一约束兜底。逐项核对索引、字符比较、外键、默认值和精度。数据库事务内不等待 MES 或 PLC。
- **时间。** 公共时间工具统一 Asia/Shanghai，外部日历输入只转换一次，MySQL DATETIME 保留原精度，API 带 `+08:00`，查询加号编码为 `%2B`。Unix 毫秒时间戳单独处理。区分事件、采集、保存、实际更新与刷新，旧 UTC 数据先核实再单独批准迁移。C# 创建要求偏移 28800 秒且会话和全局时区名均为 `+08:00` 或 `Asia/Shanghai`。历史审计的 SYSTEM 会被拒绝，本轮未检查真实数据库。
- **现场。** DAA 负责采集，SMA 负责语义映射，Field Flow 负责现场流程。API 不轮询 PLC。未来 MesIntegration 适配外部报文，业务模块拥有业务写入。接收、数据库提交、MES 确认和设备执行分别记录。异步投递须持久记录身份、内容摘要、状态、回执和未确认结果，按合同限制超时和重试。客户报文、频率和真实环境另议，不恢复旧 Worker。
- **切换。** 同一业务效果只有一个有效写入方。先隔离对照，再冻结旧写入，核对在途请求、消费进度和回执，停旧后启新。回退先停新并对账，保留所有已接收数据，不自动降级或清表。不得伪造用户身份或绕过外键。

## 6. 推进顺序与后续验证

沿用 S0 架构设计、S1 隔离学习、S2 独立场景试点、S3 按模块替代、S4 逐步以 C# 为主的路线。[008 r1 QA2](../ARCH-BE-008-csharp-backend-plan-slice/checklist.md) 只覆盖 S1 的旧计划切片，仍待 Owner 终验。后续各项分别进入 STD，以下为将来需要的证据。

| 顺序 | 范围 | 后续验收示例 |
| --- | --- | --- |
| 1 | 本 r2 架构设计 | 按第 7 节审阅 |
| 2 | [011 r3 草案](../ARCH-BE-011-dotnet-local-environment-loading/spec.md) | 合成配置一次设置、跨进程重启，验证优先级、无秘密泄露、日志、health 与 JSON，不连真实库 |
| 3 | Swagger UI 独立任务，未立项 | 浏览器打开 /docs，核对两个 JSON 的操作、模型和安全声明一致。用 Try it out 发送 `GET /api/v1/plans?pageSize=101`，无库核对 422、`errorCode=plan_invalid_request` 和 `pageSize/pagination_range`，确认无写入。停用 Plan 后重启，页面、JSON 和实际路由均无三项。再验证部署默认无 UI、原 JSON 仍可读 |
| 4 | [017 r1 草案](../../platform-world/plans/ARCH-BE-017-csharp-windows-delivery/spec.md) | Windows x64 自包含目录 ZIP、双语教程、干净 Windows 原生无库启动和停止。依赖变更后复核专用锁 |
| 5 | Plan 业务对齐 | 同一批合成输入分别对照隔离 MySQL、HTTP、读回、权限、并发、回滚、重放、提交未知、跨上海零点和微秒边界，验证启动无 DDL |
| 6 | GitHub Actions 另批 | 独立发布批准后仅由 Owner 手动推送不可变 annotated tag，验证构建、下载与校验。部署另批 |
| 7 | 逐模块扩展 | 按业务依赖核实实际调用方、等价差异、回执、切换和回退。未覆盖能力继续由 Python 提供，真实 MES、设备和下线另批 |

## 7. 本次审阅、批准与变更范围

| 编号 | 本次设计审阅标准 |
| --- | --- |
| AC01 | 第 1 节能从 Python 的计划列表定位到 C# 路由、参数、服务、查询和文档，明确模块启停与依赖边界 |
| AC02 | 第 2 节能区分日常启动、配置、日志、测试、打包及项目管理的现状和目标 |
| AC03 | 第 3、4 节明确 Swagger 入口、单一文档来源、英文分组、调用权限、调试场景和三份 PW 文档的适用范围 |
| AC04 | 第 4、5 节说明同名接口、认证、旧表和时间差异，能够判断何时不可切换 |
| AC05 | 第 6 节区分软件证据、独立 QA、Owner 终验与环境采用，后续任务不会继承本设计批准 |

2026-10-28，Human Owner 批准精确 r1 设计。含批准记录的历史附件 SHA256 为 `7e7eaec65fb02370caf6626ead0518a330db6e807b1c8ce804ac06c4e7c2e021`，附件内保留批准前原稿哈希及当时路径。

2026-12-21，Human Owner 明确回复“批准 ARCH-BE-007 r2 架构设计。”批准前 r2 审阅稿 SHA256 为 `3175c9db77ff476882f242f344ad14246debd47a7b3e2e842a53127e68925fce`。

本轮 PM 只修订本 spec，主协调保留 r1 附件并仅同步 PW 的 PLAN 与 plans/README 双语 007 行。使用 aiis、project-governance。后续实施按范围使用 backend-arch、code-document-indexer、i18n-workflow 等技能，独立取得精确批准，再由 Development 交接、fresh-context Verification 验证和 Owner 终验。本轮不创建 tasks 或 checklist，不改共用规范、代码、配置、锁文件、数据库或其他任务，不构建、运行、发布或部署。

本次批准仅覆盖 r2 架构设计。后续软件实施、独立 QA 和最终验收分别记录。ARCH-BE-011 r3 当前仅供审阅，尚未获实施批准。

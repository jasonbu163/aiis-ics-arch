Task ID: ARCH-BE-018
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-018 r1，交 Development 按 STD 实施文档规范化，交接后由独立 fresh-context Verification 核验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: PW 双后端共用 HTTP API 文档规范、接口索引及接入指南
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner
Related Task: ARCH-BE-015 r2、ARCH-BE-016 r1、ARCH-BE-008 r1、ARCH-BE-017 r1

# PW API 文档规范化

让调用方从[契约中枢](../../../contracts/README.zh-CN.md)找到某个操作、所需凭据、请求与结果示例，并判断 Python 和 C# 各自能否使用。两端共用一套对外接口规范和文档模板。既有差异逐项披露，批准本文仅授权文档工作。

## 1. 交付内容与验收

| 需求 | 对应验收条件 |
| --- | --- |
| R1 共用规范 | AC1 中英文均提供同一份操作模板。覆盖方法与版本路径、资源命名及参数位置、唯一 operationId、英文 Tag 与排序、权限与采用条件、camelCase 与必填/缺省/null、精度与时间、分页、响应体与 HTTP/业务错误、重试与幂等、版本及退役。每项区分共同约定、当前例外和适用后端。至少给出创建、分页、校验失败各一例，列出字段和可查证出处。 |
| R2 接口索引 | AC2 按[015 r2](../ARCH-BE-015-pw-api-standardization/spec.md)及[016 r1](../ARCH-BE-016-machine-api-retirement/spec.md)验收后的行为，列出 Python 54 个可见组的名称、操作数和定位入口，逐项列出 49 个 Integration 方法、路径、Tag、访问条件、合同链接。常规 189 项按组导航到 Swagger。另逐项对照 C# 三条 Plan 业务操作与 Python 对应能力，标明路径、鉴权、字段、响应、时间和分页差异。其余能力明确 C# 未提供，不推断替换兼容性。 |
| R3 接入指南 | AC3 DAA、SMA、MES、第三方四类调用方均能查到准备条件、发现或查询、提交、结果核对和失败处理。每类至少一组脱敏请求与响应，注明适用后端、必要头和不可盲目重放的情况。覆盖下列接入边界。 |
| R4 修订旧指引 | AC4 两种语言均修正第 2 节的七类误导，区分可见、隐藏兼容和已退役。第 3 节的 32 处链接逐处对账，允许清单内修改文件的本地相对链接无失效目标，新增或变更的锚点可达。 |
| R5 可复核性 | AC5 按第 4 节复核 14 份快照、两端操作和双语文档，公布可重做的步骤与标签对照。两种语言的方法路径、状态、限制、计数、示例语义一致。交付差异只含允许文档，快照零变化。 |

共同规范以已验收的源码合同为依据，实际行为以对应版本的路由、Schema、序列化与合同测试为证。OpenAPI 描述可见面，历史快照保留当时语义。冲突列出版本、证据及影响，不能确定的行为标为待核实。时间按上海业务时间与 `+08:00` 说明，列明精度和查询边界，限定[可选闭区间](../ARCH-BE-014-pw-inclusive-time-ranges/spec.md)的四个入口，保留默认半开语义。

[C# Plan](../../backend-csharp/README.zh-CN.md) 只含 `POST /api/v1/plans`、`GET /api/v1/plans/{id}`、`GET /api/v1/plans`，无登录。单列存活检查与 OpenAPI JSON，说明模块关闭时的可见性。重点对照 Python 的 `POST /api/v1/plans/upsert`、任务号与 C# 卷号模型。禁止用 Python Swagger 代替 C# 证据。

## 2. 调用方必须看清的七项边界

1. 旧机器观测与能耗合同页首或索引标明历史状态。按 016 列五个公开操作和一个隐藏 POST 的退役结果、替代路径和登记要求，保留同路径 GET 区别。说明先对账、再按新合同组包。观测区分 latest/history，能耗区分登记用量与单价。
2. 维保集成在可信网络内免凭据读取和新增，配置仅查，后台管理另验权限。免 Token 不代表可向公网开放。
3. DAA 普通样本上报和五个采集 GET 与消费者专用 Bearer 分开。列出来源登记与代次、SMA 消费者专属目标需要的凭据、租约及投递标识。Swagger 无锁不能证明无条件访问。
4. 排班按 Configuration、Records、Shifts、Teams 四个 Integration 分组定位六项操作，标明采用开关。
5. 采集手测按 Acquisition 的 Data、Data - Integration、Sources 分组定位读、写及管理。
6. 计划、实绩和质量指向现行 `by-taskno/{taskNo}`，注明隐藏旧入口和质量的 `quality/results`。说明字段发现、upsert 与回查，以及实绩省略 productionStatus 会设为 running 的风险。
7. 班组、班次归排班。区分常规用户 Bearer、消费者 Bearer、无静态 security 声明，澄清 legacy 的 auxiliary 与 actions 的 maintenance.stop_records、maintenance.records。权限键和 Tag 独立说明。

## 3. 精确写入范围

以下路径相对仓根，每个文件名均省略成对的 `.md` 和 `.zh-CN.md`。仅新增前三对，其余限于上述指引、入口和链接。

- 新增 `contracts/pw-api-standard`、`contracts/pw-api-index`、`contracts/pw-api-integration-guide`。
- 更新 `contracts/README`、`platform-world/docs/README`、`platform-world/backend-python/README`、`platform-world/backend-python/app/maintenance/README`。
- `contracts/published/http-api/` 下仅 `equipment-observation-v1`、`scheduling-v1`、`plc-facts-v2`、`plc-facts-v1`、`energy-registered-ingest-v1` 的 README 对。历史正文保留，只补状态、后继入口和链接。
- `platform-world/docs/` 下仅 `maintenance-management-guide`、`scheduling-management-guide`、`generic-plan-performance-guide`。另含 `docs/acquisition-data-guide` 与 `platform-world/frontend-javascript/README`，后二者仅修链接。

32 处以重复引用分别计数。每种语言中 energy-registered-ingest-v1、plc-facts-v1、plc-facts-v2、acquisition-data-guide 分别 3、1、6、4 处旧 backend 路径改指 `platform-world/backend-python/` 下对应文件。generic-plan-performance-guide 与前端 README 各 1 处指向[字段配置指南](../../docs/FIELD_SETTINGS_GUIDE.zh-CN.md)。

本任务三文件及 PW 双语 PLAN、任务目录由各自角色按阶段维护。排除其他文件、历史任务、C# 工程及其 README、代码、测试、自动化、配置、快照与发布物。与 017 独立，不改运行行为、权限或业务，不启动或切换服务，不接触真实数据、数据库、设备、Docker 或部署。

## 4. 核对方法与交接

1. 记录正式树版本及已有差异。按 [Python 分组测试](../../backend-python/tests/test_openapi_router_tags.py) 的无库测试配置在隔离进程读取 `create_app(testing=True).openapi()`，不发业务请求。枚举 paths 的 HTTP 方法，检查 operationId 唯一、每项一个 Tag，按完整英文标签及 Integration 前缀分别统计。参考值为 180 路径、238 操作、54 组，其中 Integration 20 组 49 项。隐藏路由另查源码。C# 静态核对 [Plan manifest](../../backend-csharp/app/Plan/ModuleManifest.cs) 和 [Program](../../backend-csharp/Program.cs)。
2. 在 `contracts/published/http-api/` 按下表读取。仅为比较补齐缺少的 `/api/v1`，按方法和路径匹配，另比对标签。基线 100 个操作匹配，覆盖全部 49 项 Integration。22 个标签差异按消费者 7、采集数据 6、来源 3、排班 6 逐项映射。此结果不证明请求体、错误或响应兼容。

| 快照文件 | 所在合同目录 |
| --- | --- |
| openapi-pw-api-r2.json | energy-curve-groups-v2、energy-meters-v1、energy-pricing-integration-v1、energy-pricing-v1、energy-public-reads-v1、generic-task-workflow-v2、quality-results-v1 |
| openapi-be016-r1.json | energy-registered-ingest、observation-write-sources-v1 |
| openapi.json | maintenance-records-v1、scheduling-v1 |
| openapi-lreal-r1.json | acquisition-consumers-v1 |
| openapi-acquisition-dev-r6.json、openapi-acquisition-sources-r4.json | plc-facts-v2 |

3. 以各 Markdown 所在目录解析相对链接并核对锚点，交叉检查示例与来源。用 Git 核对新增、已跟踪差异及快照，记录命令、退出码和未验证项。计数漂移逐项解释，缺少证据不得判通过。若需变更范围、风险或验收，停止并提交新 Revision。
4. 适用 `project-governance`、`aiis`、`backend-arch`，跨调用方追溯用 `interface-lineage-audit`。批准后 Development 在 tasks.md 记录自检和精确差异，交接后 fresh-context Verification 独立复做 AC1–5 并写 checklist.md，最后交 Human Owner 终验。临时资源仅限 `.local/ARCH-BE-018/`，交接记录保留和清理情况。回退仅撤本任务文档差异，保护并行修改。

## 5. 审批记录

Human Owner 已明确批准 r1 范围，原文为「批准 ARCH-BE-018 r1，按 STD 实施文档规范化，交接后安排独立 Verification。」代码对齐、新快照、自动检查及部署验证均留待另案决定。

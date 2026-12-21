# PW HTTP API 规范

[English](pw-api-standard.md) · [HTTP 规范](pw-api-standard.zh-CN.md) · [操作索引](pw-api-index.zh-CN.md) · [接入指南](pw-api-integration-guide.zh-CN.md)

## 单项操作模板

每个采用版本、每项操作填一张表，双端分别填写，不支持的能力明示，附路由、序列化与样例出处。下表用于编写文档，既有行为以对应版本实现为准。

| 每项必记 | Python | C# Plan |
| --- | --- | --- |
| 方法、版本资源、参数位置 | /api/v1 下用复数名词，路径传身份，查询传筛选，变更用 JSON 正文。保留 /upsert 等显式动作。 | 集合 POST 和 GET，详情 GET 路径传 id，无 upsert。 |
| 唯一 operationId、英文 Tag 与排序 | 原样记录 operationId。每项一个 Tag，按完整名称字母序排列，外部组用 “ - Integration” 后缀。 | 每项一个英文 Tag，按完整名称字母序排列。原样保留 JSON 中 C# 自身的唯一 operationId。 |
| 权限及采用 | 分列用户授权、可信网络、登记、消费者凭据与模块开关。 | 启用 Plan 后匿名，无登录。 |
| camelCase 必填、缺省、null | 任务 upsert 必填 taskNo，省略业务值保留，仅可空项能用 null 清空。集成实绩更新时省略状态也设为 running。 | 平面对象区分大小写，拒绝未知键和重复键。仅 remark 可为 null。六个必填项见下。 |
| 数值精度与时间 | 任务自定义数值忽略尾零后最多 12 位小数，超过 5 位按中点远离零舍入到 5 位，舍入后整数超过 10 位拒绝。 | Decimal 收数字或字符串，拒绝超精度非零位。weight/thickness/width 输出固定 4/3/2 位小数字符串。日历时间精确到秒。 |
| 分页与顺序 | 计划从第 1 页开始，pageSize 默认 20（1–100），默认按 createdAt/id 倒序。采集历史默认 50。 | 计划默认值相同，固定倒序，偏移超过 Int32 返回 422。 |
| HTTP 与业务响应 | 检查状态、code 和 data，再看 outcome。任务错误含 errorCode 与 details。时间戳依合同而异。 | 成功含 code 200、message success、data、timestamp。错误另含 errorCode、空 data 和可选 errors。 |
| 重试与幂等 | task.commit_unknown 先按 taskNo 对账。upsert 可改变状态。维保新增不可盲重放。 | 503 plan_write_outcome_unknown 先按 coilNo 查询并精确核对再决定是否重试。重复返回 409。 |
| 版本、别名、退役 | 记录快照、隐藏别名、退役状态与后继，切换前查目标采用情况。 | 核对选定版本 Program 和 manifest，无 Python 别名。 |

Python 示例可记录 GET /api/v1/acquisition-data/history，operationId 为 plc_facts_v2_history，Tag 为 Acquisition - Data。质量自定义数值最多 10 位整数和 4 位小数。质量人工新建成功为 HTTP 201、code 200。

## 时间窗口

业务时间用 Asia/Shanghai 和 `+08:00`，查询字符串把加号编码为 `%2B`。此处信封中的 timestamp 若存在，表示 Unix 毫秒。仅以下 Python GET 提供 `endInclusive=true`。

- `/api/v1/plans`、`/api/v1/performances`、`/api/v1/quality/results` 支持单填或同时填 createdFrom、createdTo，须显式偏移或 Z。
- `/api/v1/acquisition-data/history` 显式查询须同时填带 +08:00 的 from 和 to，最长七天。都省略查最近最多 50 条未过期样本。

省略 `endInclusive` 或传 `false` 时，默认使用半开区间 `[起点, 终点)`，相邻窗口的共同边界只计一次。起止相等或倒序时，计划和实绩返回 HTTP 200 空页，质量和采集历史返回 HTTP 422。传 `endInclusive=true` 时，四个入口均包含精确终点，起止相等只查该时刻，倒序返回 HTTP 422。整秒终点包含 .000000，排除其后的 .000001。相邻闭区间会重复命中边界。集成计划与质量维持半开，C# 无此筛选。

## 示例

C# 仅在 Development 提供 [Swagger UI](http://127.0.0.1:18108/docs)。所有环境的 `GET /openapi.json` 与 `GET /openapi/v1.json` 返回同一份 v1 文档。以下操作均匿名，关闭 Plan 并重启后仅保留 Service。

| Tag | HTTP | operationId |
| --- | --- | --- |
| Plan | GET `/api/v1/plans` | `AIISBackendappPlanEndpointsListPlansEndpoint` |
| Plan | GET `/api/v1/plans/{id}` | `AIISBackendappPlanEndpointsGetPlanEndpoint` |
| Plan | POST `/api/v1/plans` | `AIISBackendappPlanEndpointsCreatePlanEndpoint` |
| Service | GET `/health` | `GetServiceHealth` |

以下为 C# 合成请求，无 Authorization，POST 用 Content-Type application/json。成功响应节选字段。新卷号创建成功返回 HTTP 200，data 为 PlanOut。先记下 id，再分页核对。

```http
POST /api/v1/plans
Content-Type: application/json

{"coilNo":"EXAMPLE-001","grade":"G","spec":"S","weight":"1.2300","thickness":"0.123","width":"10.00"}
```

```json
{"code":200,"message":"success","data":{"id":1,"coilNo":"EXAMPLE-001","weight":"1.2300"}}
```

`GET /api/v1/plans?coilNo=EXAMPLE-001&page=1&pageSize=20` → HTTP 200

```json
{"code":200,"data":{"items":[{"id":1,"coilNo":"EXAMPLE-001"}],"total":1,"page":1,"pageSize":20,"totalPages":1}}
```

`GET /api/v1/plans?pageSize=101` → HTTP 422

```json
{"code":422,"message":"plan_invalid_request","data":null,"errorCode":"plan_invalid_request","timestamp":1800000000000,"errors":[{"field":"pageSize","rule":"pagination_range"}]}
```

[C# Plan](../platform-world/backend-csharp/README.zh-CN.md) · [PlanQueryIn](../platform-world/backend-csharp/app/Plan/Contracts/PlanQueryIn.cs) · [DTO](../platform-world/backend-csharp/app/Plan/Contracts/) · [Python Task](published/http-api/generic-task-workflow-v2/README.zh-CN.md) · [Quality](published/http-api/quality-results-v1/README.zh-CN.md) · [PLC](published/http-api/plc-facts-v2/README.zh-CN.md)

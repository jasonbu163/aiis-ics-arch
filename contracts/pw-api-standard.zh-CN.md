# PW HTTP API 规范

[English](pw-api-standard.md) · [HTTP 规范](pw-api-standard.zh-CN.md) · [操作索引](pw-api-index.zh-CN.md) · [接入指南](pw-api-integration-guide.zh-CN.md)

## 单项操作模板

每个采用版本、每项操作填一张表，双端分别填写，不支持的能力明示，附路由、序列化与样例出处。下表用于编写文档，既有行为以对应版本实现为准。

| 每项必记 | Python | C# 计划示例 |
| --- | --- | --- |
| 方法、版本资源、参数位置 | /api/v1 下用复数名词，路径传身份，查询传筛选，变更用 JSON 正文。保留 /upsert 等显式动作。 | GET 详情按 id 或 by-taskno，写用 POST /plans/upsert。 |
| 唯一 operationId、英文 Tag 与排序 | 原样记录 operationId。每项一个 Tag，按完整名称字母序排列，外部组用 “ - Integration” 后缀。 | 字段 6 项和计划 7 项沿用 Python 的标识与分组，均计入全模块的 240 项。 |
| 权限及采用 | 分列用户授权、可信网络、登记、消费者凭据与模块开关。 | User 会话及业务授权。可信回环 Integration 免票。 |
| camelCase 必填、缺省、null | 任务 upsert 必填 taskNo，省略业务值保留，仅可空项能用 null 清空。集成实绩更新时省略状态也设为 running。 | taskNo 必填，省略保留，显式 null 按字段校验。 |
| 数值精度与时间 | 任务自定义数值忽略尾零后最多 12 位小数，超过 5 位按中点远离零舍入到 5 位，舍入后整数超过 10 位拒绝。 | 按任务规则处理自定义数值，上海时间精确到微秒。 |
| 分页与顺序 | 计划从第 1 页开始，pageSize 默认 20（1–100），默认按 createdAt/id 倒序。采集历史默认 50。 | 计划默认值相同，支持 sortOrder。 |
| HTTP 与业务响应 | 检查状态、code 和 data，再看 outcome。任务错误含 errorCode 与 details。时间戳依合同而异。 | 使用任务信封与毫秒 timestamp。 |
| 重试与幂等 | task.commit_unknown 先按 taskNo 对账。upsert 可改变状态。维保新增不可盲重放。 | task.commit_unknown 先按 taskNo 核账，禁止自动重试。 |
| 版本、别名、退役 | 记录快照、隐藏别名、退役状态与后继，切换前查目标采用情况。 | 隐藏 by-task 别名。三个退役动作固定 410。 |

Python 示例可记录 GET /api/v1/acquisition-data/history，operationId 为 plc_facts_v2_history，Tag 为 Acquisition - Data。质量自定义数值最多 10 位整数和 4 位小数。质量人工新建成功为 HTTP 201、code 200。

## 时间窗口

业务时间用 Asia/Shanghai 和 `+08:00`，查询字符串把加号编码为 `%2B`。此处信封中的 timestamp 若存在，表示 Unix 毫秒。仅以下 Python GET 提供 `endInclusive=true`。

- `/api/v1/plans`、`/api/v1/performances`、`/api/v1/quality/results` 支持单填或同时填 createdFrom、createdTo，须显式偏移或 Z。
- `/api/v1/acquisition-data/history` 显式查询须同时填带 +08:00 的 from 和 to，最长七天。都省略查最近最多 50 条未过期样本。

省略 `endInclusive` 或传 `false` 时，默认使用半开区间 `[起点, 终点)`，相邻窗口的共同边界只计一次。起止相等或倒序时，计划和实绩返回 HTTP 200 空页，质量和采集历史返回 HTTP 422。传 `endInclusive=true` 时，四个入口均包含精确终点，起止相等只查该时刻，倒序返回 HTTP 422。整秒终点包含 .000000，排除其后的 .000001。相邻闭区间会重复命中边界。集成计划与质量维持半开，C# 在上述四个入口支持相同的时间边界。

## 示例

C# 全模块隔离候选覆盖 54 组、240 项公开操作，其中 51 项 Integration。正式入口仅用 SharedDev。需要补表时 C# 拒绝执行 DDL。尚未终验，未切换前端、真实库或现场设备。

登录后使用本端 Bearer。以下合成示例仅限隔离开发库。

```http
POST /api/v1/plans/upsert
Content-Type: application/json
Authorization: Bearer <access>

{"taskNo":"EXAMPLE-001","priority":5}
```

`GET /api/v1/plans/by-taskno/EXAMPLE-001` → HTTP 200

`GET /api/v1/plans?pageSize=101` → HTTP 422

[C# Plan](../platform-world/backend-csharp/README.zh-CN.md) · [Workflow](../platform-world/backend-csharp/app/Plan/Workflow/) · [Task](../platform-world/backend-csharp/app/Task/) · [Python Task](published/http-api/generic-task-workflow-v2/README.zh-CN.md) · [Quality](published/http-api/quality-results-v1/README.zh-CN.md) · [PLC](published/http-api/plc-facts-v2/README.zh-CN.md)

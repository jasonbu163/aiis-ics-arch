# 通用计划与实绩 HTTP API v2 候选

[当前源码 OpenAPI](openapi-pw-api-r2.json)。旧快照保留用于版本对照。原地址继续调用同一处理逻辑，不重定向。旧地址不在 Swagger 列出。

GET `/api/v1/performances/by-taskno/{taskNo}`、GET `/api/v1/plans/by-taskno/{taskNo}`。使用路径任务号，重复传查询参数 `taskNo` 返回 422。其他参数、访问范围与原查询一致。

[English](README.md) · [含 PW 时间筛选的 OpenAPI](openapi-pw-time-ranges-r1.json) · [原 OpenAPI](openapi.json) · [合成请求](examples/requests.json)

候选属于 ARCH-TASK-001 r3。接入前请核对目标环境实际合同。示例按顺序用于初始配置修订为 `1` 的临时数据夹具；实际采用环境先读取当前修订并登记合适的字段身份。

## 创建时间筛选

`GET /api/v1/plans` 和 `GET /api/v1/performances` 支持单独填写 `createdFrom` 或 `createdTo`，也可同时填写。时间须带明确偏移或 `Z`。起点包含在范围内。传 `endInclusive=true` 时包含 `createdTo` 指定的精确时刻。例如 `2026-12-09T10:00:00+08:00` 包含该秒的 `.000000`，排除 `.000001`。此模式下起止相等查该时刻，倒序返回 HTTP 422。省略该参数或传 `false` 时终点仍排除。`GET /api/v1/integration/plans` 沿用半开区间。相邻半开区间的共同边界只在后一段返回。

## 集成流程

1. 通过 `GET /api/v1/integration/task-field-configs?module=plan` 或 `module=performance` 读取当前字段定义。
2. 向 `POST /api/v1/integration/plans/upsert` 提交计划，最少填规范化任务号。业务值放在以稳定字段键索引的 `items`。
3. 通过 `GET /api/v1/integration/plans?productionStatus=new` 筛选并分页读取计划。现场处理由调用方决定。
4. 向 `POST /api/v1/integration/performances/upsert` 提交同号实绩。有同号计划时，实绩当前状态和本次提交且允许回写的共享值在同一事务更新计划。无计划时也可保存实绩。
5. 通过对应的 `/by-taskno/{taskNo}` 获取记录。收到 `task.commit_unknown` 时先按任务号 GET 对账，再决定是否重发。

实绩集成 POST 在创建和更新时都将省略的 `productionStatus` 设为 `running`，只带 `taskNo` 也一样。显式传入时只接受 `new`、`running`、`completed` 和 `error`。非法值（包括 `null`）返回 `422`，整包不写入。状态按成功处理顺序更新，迟到的省略状态上报也会把已完成的任务切回生产中。

部分更新会保留省略的业务值字段，可空值字段提交 `null` 才清空。0、false 和空字符串均为值。提交自动采集项时使用本次观测时间，缺省时清空观测时间。仅更新状态且缺省观测时间时保留旧观测时间。业务时间输入须带时区，输出为上海时间。

同号计划先存在时，首次保存实绩继承启用的 `order_snapshot` 和 `snapshot_auto` 共享字段。仅共享字段可以配置 `snapshot_auto`（订单快照 + 自动上报）。实绩集成 POST 可写这个模式的字段，首包明确传值时也以上报值为准。开启 `syncEnabled` 后，只有本次提交的值才会回写同号计划，单纯继承初值不触发字段回写。普通 `order_snapshot` 仍不可通过实绩 POST 修改或回写；`automated` 不继承计划初值。

实绩先建也可通过普通计划 POST 补建，缺省不回填，补建不会给已有实绩补做快照。显式 `backfillExisting` 请求回填允许回写的历史共享值，本次给定的计划值优先。

计划和实绩的自定义数值通过 POST 最多接受 12 位有效小数（忽略末尾零，按科学计数展开后的数值计算）。最多 5 位时保留原值，6～12 位按十进制四舍五入到 5 位，正负半值都远离零。超过 12 位或舍入后超出 10 位整数范围时返回 `422 task.invalid_request`（`number_out_of_range`），整包不写。实绩回写计划使用同一个舍入值。

```json
{ "taskNo": "GUIDE-PRECISION", "items": { "measuredTemperature": 384.087646484375 } }
```

字段启用且允许该入口写入时，示例中的数值保存为 `384.08765`，响应和 GET 返回 JSON 数字。

## 字段管理

现有配置 GET、PUT 和单项删除继续兼容。GET 返回字段定义。管理员可在一次 PUT 中使用
`module=shared` 和当前 `configRevision` 提交多个共享字段变更。

`POST /api/v1/task-field-configs/batch-delete` 仅供管理员调用，接收当前 `configRevision` 与 1 至 100 个
互不重复的共享字段身份（`scope=shared_sync`、`slotNo`、`name`）。后端在配置锁内逐项执行既有历史和使用保护，
整批一次性提交。成功返回 `outcome=deleted`、按请求顺序排列的 `deleted` 和各推进一次的
`configVersion`、`configRevision`。

修订冲突或字段受保护时返回 409，身份不存在返回 404，无效请求返回 422。这些拒绝均不删除任何字段。
`fields.1.name` 等细节路径标识可定位项，全局历史证据问题可返回 `fields`。收到
`503 task.commit_unknown` 或丢失响应时，先读取当前配置核对字段和修订，再决定是否重试。
MES、SMA 等外部引用仍需另行核对，GET 不提供删除资格。

计划和实绩本地字段使用同一个 PUT 保存单项或多个变更，分别指定 `module=plan` 或
`module=performance`。两个独立本地字段管理页通过 `POST /api/v1/task-field-configs/local/batch-delete`
批量删除字段，接口仅供已登录管理员调用。请求包含模块、当前 `configRevision` 和 1 至 100 个互不重复的身份。
计划只接受 `scope=plan_local`，实绩只接受 `scope=performance_local`，混组和共享身份均被拒绝。
响应形态、原子性和失败后核对规则与上述机制一致。共享批删仍只接受共享身份。两条管理接口均位于集成 API 之外。

## 权限和切换

任务集成入口按项目可信网络边界开放，无需前端 Bearer 或登记生产者。`producerId` 是标签，`fieldConfigVersion` 只作信息。网页入口要求登录和对应角色授权，只有管理员可修改、删除字段定义。

[v1 合同](../generic-task-workflow-v1/README.zh-CN.md)保留原流程。客户端需把 `syncValues`、`localValues` 替换为当前 `items`。原领取、下发回执、计划状态动作和实绩专用补建 POST 返回 HTTP 410 和 `task.endpoint_retired`，新 OpenAPI 中隐藏。切换前逐一核对客户端。迁移设计保留历史业务值、下发批次和人工动作证据。

采集事实、设备观测及业务时间采用沿用各自目标守卫。源码允许 `ae20b4d6f831`，实际 profile 和有效采用证据仍须与真实目标精确一致。数据库迁移、服务切换和采用各自另行审批。

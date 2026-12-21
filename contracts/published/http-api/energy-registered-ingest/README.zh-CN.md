# 能耗登记批量写入

[OpenAPI](openapi-be016-r1.json) · [合成查询与写入](example-be016-r1.json) · [历史快照](openapi-pw-api-r2.json)

## 查询可写指标

`GET /api/v1/integration/energy/consumption/metric-definitions?sourceKey=demo&meterId=m1&groupKey=power`

仅限受控内网，无需 Token。示例参数均必填。`sourceKey` 可复制，仅检查本域登记启用状态。同域来源在相同筛选下看到相同定义。附带凭据不改变结果。

仅返回该表计和组下启用的数值指标，按 `metricKey` 排序。目录外表计返回空数组。停用采样组不阻止现有指标上报。`measurementMode` 为 cumulative、instantaneous 或 interval。仅当本次所选指标含 interval 时，必须同时填写区间起止。

成功读取 `data.definitions`，无匹配返回空数组，单位可为 null。写入重新校验。参数缺失、重复、未知或非法返回 422，来源未知、已删除或停用返回 403，服务不可用返回 503。

**旧机器接口已退役。** 停止原有投递，核清未确认回执，分别登记观测与能耗来源，刷新 SMA 或第三方目录，按新合同重新组包。旧事件不自动转换，不要跨合同重放。保留已有数据和回执。

## 登记与上报

[English](README.md) · [旧版 OpenAPI](openapi.json) · [合成批次与回执](examples/batch.json) · [切换规格](../../../../plans/ARCH-ENERGY-010-registered-ingest-route-cutover/spec.md)

在获准的内网以 UTF-8 `application/json` 调用 `POST /api/v1/integration/energy/consumption/registered-samples`，正文最多 65,536 字节。使用已[登记](../energy-registered-ingest-v1/README.zh-CN.md)且启用的 `sourceKey`，区分大小写。此操作免 Bearer。

正文包含 `sourceKey`、`target: "energy"`、`observedAt`、可选 `taskNo` 和 `items[groupKey][meterId]`。每个表计项包含非空的 `values`，使用已配置的指标键和有限数值。省略 `quality` 或传 null 时记为 `unknown`，另可显式传 `good` 或 `bad`。区间指标填写按先后排列的 `intervalStartAt` 和 `intervalEndAt`。时间携带偏移，微秒后的位只能是零。任务号去除首尾空白并转为大写后须匹配 `[A-Z0-9_.-]{1,50}`，省略或传 null 时样本不归属任务。

同一来源、同一采集时刻的读数一次提交。单次事务写入一个回执及全部样本。成功响应包含 `receiptId` 和各表计、组的 `recordId`，按 UTF-8 表计键、组键排序。等价重试返回原标识和上海时间。相同来源与采集时刻的正文发生实质变化（含任务归属变化）时返回 409。来源、输入、大小、媒体类型及服务可用性错误参见 OpenAPI。503 且提交结果未知时，重发等价批次。

## 历史登记格式切换与回退（仅限原登记来源）

1. 核对发送方、待发送请求和待确认回执，在获批窗口协调切换。保留原来源、采集时刻、任务归属和读数。
2. 表计优先正文调整为 `items[groupKey][meterId]`。已用组优先 `/v2` 的发送方保留正文，改用上述现行登记路径。切换后 `/v2` 返回 404。
3. 用现行登记路径重放等价待重试请求。两种前驱入口生成的回执均可复用。核对回执和样本历史后恢复投递。
4. 回退时一并恢复前驱应用以及对应的发送路径和报文格式。保留已存样本和回执，按原始事实等价重发。

保留[公有查询](../energy-public-reads-v1/README.zh-CN.md)。

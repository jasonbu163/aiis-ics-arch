# 能耗登记批量写入

[English](README.md) · [OpenAPI](openapi.json) · [合成批次与回执](examples/batch.json) · [切换规格](../../../../plans/ARCH-ENERGY-010-registered-ingest-route-cutover/spec.md)

在获准的内网以 UTF-8 `application/json` 调用 `POST /api/v1/integration/energy/registered-samples`，正文最多 65,536 字节。使用已[登记](../energy-registered-ingest-v1/README.zh-CN.md)且启用的 `sourceKey`，区分大小写。此操作免 Bearer。

正文包含 `sourceKey`、`target: "energy"`、`observedAt`、可选 `taskNo` 和 `items[groupKey][meterId]`。每个表计项包含非空的 `values`，使用已配置的指标键和有限数值。省略 `quality` 或传 null 时记为 `unknown`，另可显式传 `good` 或 `bad`。区间指标填写按先后排列的 `intervalStartAt` 和 `intervalEndAt`。时间携带偏移，微秒后的位只能是零。任务号去除首尾空白并转为大写后须匹配 `[A-Z0-9_.-]{1,50}`，省略或传 null 时样本不归属任务。

同一来源、同一采集时刻的读数一次提交。单次事务写入一个回执及全部样本。成功响应包含 `receiptId` 和各表计、组的 `recordId`，按 UTF-8 表计键、组键排序。等价重试返回原标识和上海时间。相同来源与采集时刻的正文发生实质变化（含任务归属变化）时返回 409。来源、输入、大小、媒体类型及服务可用性错误参见 OpenAPI。503 且提交结果未知时，重发等价批次。

## 切换与回退

1. 核对发送方、待发送请求和待确认回执，在获批窗口协调切换。保留原来源、采集时刻、任务归属和读数。
2. 表计优先正文调整为 `items[groupKey][meterId]`。已用组优先 `/v2` 的发送方保留正文，改用原路径。切换后 `/v2` 返回 404。
3. 用原路径重放等价待重试请求。两种前驱入口生成的回执均可复用。核对回执和样本历史后恢复投递。
4. 回退时一并恢复前驱应用以及对应的发送路径和报文格式。保留已存样本和回执，按原始事实等价重发。

[机器 Bearer 写入](../equipment-observation-v2/README.zh-CN.md)和[公有读接口](../energy-public-reads-v1/README.zh-CN.md)继续使用各自合同。本次切换沿用现有能耗表。

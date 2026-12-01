# 能耗组优先登记写入 v2

[English](README.md) · [OpenAPI](openapi.json) · [合成批次](examples/batch.json)

历史合同，适用于沿用原路径切换前的组优先 `/v2` 入口。 [现行组优先写入与切换说明](../energy-registered-ingest/README.zh-CN.md)

在获准的内网以 UTF-8 `application/json` 调用 POST `/api/v1/integration/energy/registered-samples/v2`，使用已登记且启用的 `sourceKey`。入口免 Bearer。[v1 入口](../energy-registered-ingest-v1/README.zh-CN.md)使用 `items[meterId][groupKey]`，v2 使用 `items[groupKey][meterId]`。

保留 `sourceKey`、`target: "energy"`、`observedAt`、可选 `taskNo` 和 `items`。叶子包含 `values`、可选质量 `quality`，需要区间的指标同时填写区间起止。沿用来源登记、严格 JSON、65,536 字节限制、默认质量 `unknown`，时区和区间规则及回执形状均按 v1。

同一来源同一采集时刻的各表计和组应一次提交。两个入口共享规范正文摘要与回执身份。等价重试在任一入口都取回原 `receiptId` 和各表计、组的原 `recordId`，涵盖升级前的 v1 回执。同一来源同一时刻提交不同内容（包括拆成多包）返回 409。提交结果未知时重发等价原包。应用回退后可把组和表计互换层级，保留原来源、采集时刻和任务归属，走 v1 重试。

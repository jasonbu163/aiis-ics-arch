# PLC 事实 v3

[English](README.md) · [OpenAPI](openapi.json) · [请求结构](schema.json) · [合成向量](vectors.json) · [v2 字段规则](../plc-facts-v2/README.zh-CN.md)

## 发送前

启用 v3 写入前先切换全部读服务，确保执行整样本保护。启动、重启、更换目标或重联后，首发前同源调用 `GET /api/v1/integration/plc-facts/v3/capabilities`。要求 HTTP 200、code 200 且 data 四项与能力向量一致。仅证明服务与结构就绪。拒绝跨目标重定向。超时、路由缺失、响应无效、能力失配或后续路由失效时，暂停该目标 v3 派发并保留队列，重新核对通过后恢复。禁止 POST 探测或降版重编冻结样本。独立 v2 绑定可继续。

## 一个 DB 一份完整样本

`POST /api/v1/integration/plc-facts/v3/samples` 使用 UTF-8 application/json，1–1024 个不重复点 ID，含空白的原文最多 1048576 字节，分块同限。普通开发入口不带消费者头。先登记 plcId、instanceId 和 sourceGeneration。消费者绑定目标继续受保护。发送方须按采集配置核对成员齐全。

沿用 v2 严格 JSON、标识字节限额、序列、有效期与点规则。禁止重复键和非有限数。观测时间带 +08:00。good 值须符合 PLC 类型，REAL 和 LREAL 分别须在 binary32 和 binary64 舍入后有限。bad 值须为 null 且提供非空原因。结构校验后仍需运行时语义校验。向量使用固定时间供解析测试，新合成流须在冻结前换用有效时间与新身份。

## 确认和重放

要求 HTTP 200、code 200、message 为 `success`，contractVersion、instanceId、sampleId 一致，status 为 `committed`，outcome 为 `created` 或 `duplicate`。提交不明或回执无效时保留原文与目标。两版共享 (instanceId, sampleId) 和 (instanceId, plcId, dbNumber, sourceGeneration, sourceSeq) 唯一域。有效期内同文重试仍核对登记和事件。异文或序列冲突返回 409。错误使用 `plc_facts_v3.*`。410 过期、413 超限、415 媒体错误、422 校验失败均不得拆分或丢弃样本。

## 读取

[历史详情](../plc-facts-v2/openapi-full-sample-r1.json)与[授权 next](../acquisition-consumers-v1/openapi-full-sample-r1.json) 读取 v3 须带 `fullSample=true`，否则返回 409 `full_sample_required`，游标不动。协商后的样本必须有 ingestContract，null 表示未记录。缺字段或忽略参数不能证明支持。单轮核对使用历史 ID。latest 跨轮跨版本累积有效点，历史已清退也可保留，无 512 点截断或协商。客户端超预算须明确失败。分页浏览各页独立观测。

# 能源单价外部接口 v1

[当前源码 OpenAPI](openapi-pw-api-r2.json)。旧快照保留用于版本对照。

[English](README.md)

三个接口供既有可信内网中的 SMA 和第三方调用，均免 Bearer、免写入登记。部署时将入口限制在可信内网。项目目录和价格记录与[需登录的 Web 单价 API](../energy-pricing-v1/README.zh-CN.md)共享。

| 方法和路径 | 成功时的 `data` |
| --- | --- |
| `POST /api/v1/integration/energy/pricing/hours` | `hourStart`、小时总备注 `remark` 和仅含提交项目的 `values` |
| `GET /api/v1/integration/energy/pricing/current` | 已启用项目各自的现价和记录元数据数组 |
| `GET /api/v1/integration/energy/pricing/hours` | `items`、`columns`、`total`、`page`、`pageSize` |

成功响应为 HTTP 200，信封包含 `code`、`message`、`data` 和 Unix 毫秒响应时间 `timestamp`。`hourStart` 是上海小时起点，`observedAt` 是逐项记录时间，`updatedAt` 是逐项保存时间，三种业务时间均输出固定 `+08:00`。

## 写入小时单价

使用 `application/json` 发送非空的 `items` 映射，键为已配置且启用的项目键，区分大小写，值为 `{price, remark?}`。只提交本合同所列字段。金额接受 0–999999.9999 的 JSON 数字或十进制字符串，最多四位有效小数，响应为 JSON 数字。`observedAt` 省略或为 null 时，取该请求的一次服务端当前时间。显式时间使用带偏移或 `Z` 的 ISO 时间，允许秒及最多六位小数。服务器按 `Asia/Shanghai` 划入自然小时并固定记录操作人为 `integration`。

一个事务更新该小时的提交项目。同一小时同一项目采用最后一次成功写入的价格和记录元数据，未提交项目保留价格及元数据。逐项备注最多 500 字符，小时总备注最多 2,000 字符。省略哪一处备注就保留哪一处，发送 null 或空字符串可清除。重复提交可能推进保存时间。输入无效或时间在未来时返回 HTTP 422。项目不存在或已停用也返回 HTTP 422，`errorCode` 分别为 `energy.pricing_item_missing` 和 `energy.pricing_item_disabled`。一项失败则整包回滚。

## 读取现价和小时历史

现价数组按目录排序和项目键列出已启用项目。每项包含 `itemKey`、`nameZh`、`nameEn`、`unit`、`price`、`remark`、`observedAt`、`updatedAt` 和 `operator`。查询时按各项目最新有效小时取值。补录较早小时后，历史可读到补录值，现价继续采用较新有效小时。无适用价格时，后五项为 null。零价返回 0，空单位返回空字符串。SMA 可在 `data` 中选取 `itemKey=electric` 的对象并读取 `price` 和 `observedAt`。Web 单价页进入或刷新时读取各项现价，并展示各自的记录时间。

小时由新到旧返回。`date` 可传单个严格 `YYYY-MM-DD`，按上海自然日筛选。非法或重复日期返回 HTTP 422。省略日期查全部历史。页码从 1 开始，`page` 默认 1，`pageSize` 默认 24，范围 1–100。每行包含 `hourStart`、`remark` 和以原项目键索引的 `values`，逐值包含 `price`、`remark`、`observedAt`、`updatedAt`、`operator`。缺少某项目键表示该小时没有该项目记录。`columns` 包含已启用项目以及查询范围内有记录的停用项目，独立于分页。

## 合成示例

启用 `electric` 和 `industrial_water`，确保服务端时钟晚于示例记录时间，依次提交 [09:05 电价和水价](examples/write-0905.json)、[09:25 更新电价](examples/write-0925.json)和 [10:10 更新电价](examples/write-1010.json)。现价分别为 10:10 的电价 0.85 和 09:05 的水价 3.60。09:00 历史行保留原水价并显示新的电价 0.82，10:00 历史行只含电价。

[旧版 OpenAPI](openapi.json) · [ARCH-ENERGY-011 r1](../../../../plans/ARCH-ENERGY-011-external-energy-pricing/spec.md)

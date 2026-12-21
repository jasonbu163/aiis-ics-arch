# 排班管理集成 API v1

> 下文旧组名仅对应历史快照。现行 Swagger 使用 Scheduling - Configuration - Integration（GET /effective-config）、Scheduling - Records - Integration（POST /records、GET /records、GET /records/{id}）、Scheduling - Shifts - Integration（GET /current-shift）与 Scheduling - Teams - Integration（GET /teams）。 [HTTP 规范](../../../pw-api-standard.zh-CN.md) · [操作索引](../../../pw-api-index.zh-CN.md) · [接入指南](../../../pw-api-integration-guide.zh-CN.md)

[English](README.md) · [OpenAPI](openapi.json) · [推送示例](examples/push.json)

公有接口位于 `/api/v1/integration/scheduling`，按上海业务日处理，Swagger 分组为 `Integration - Scheduling`。启用 `SCHEDULING_ADOPTED` 后，能访问服务的调用者可直接查询和推送，无须发送认证头、API 密钥或 Cookie。公有响应省略联系方式和审核用户标识，用户操作和配置管理仍走私有 API。

| 接口 |
| --- |
| `POST /records` |
| `GET /records?startDate=2026-12-14&endDate=2026-12-14&page=1&pageSize=20` |
| `GET /records/{id}` |
| `GET /effective-config?date=2026-12-14` |
| `GET /teams` |
| `GET /current-shift?at=2026-12-15T02:30:00%2B08:00` |

列表日期范围含首尾日，`source` 精确匹配，`pageSize` 范围为 1 至 100。结果按业务日和 ID 倒序排列。指定日期查询返回有效版次、启用的班次和可写字段，空档期版次为空。写入由服务端解析有效版次。调用方可提交 `versionId` 用于拒绝过期配置。一条排班内的 `shiftCode` 不得重复，各班次分别选择启用的 `teamId`。整单及班次字段使用各自的 `items`，字段键区分大小写并保持原样。

公有推送由服务端固定登记 `source=integration`。所有调用者共享 `externalRef` 编号空间。使用稳定、全局唯一的编号，重试携带同一编号及等价正文。成功信封包含 `code: 200`、`message`、毫秒时间戳 `timestamp` 和类型化 `data`。POST 返回 `data.id` 与 `data.created`。等价重放返回同一 ID 与 `created: false`。对象的键次序和班次数组次序不影响原始请求指纹。同号异载荷返回 409。重放先于动态配置校验。新请求按当前配置校验，并在同一事务内保存记录及其各班次。

班次配置时段为上海本地时刻。记录的起止时间使用 `+08:00`，跨午夜记录归起始日。时点查询接受携带偏移量的时间戳，以 `start <= at < end` 返回全部匹配明细。历史迁移中起止时间未知的班次不会命中。

未知记录返回 404。重放冲突、无有效版次或版次过期返回 409。HTTP 422 有两种已声明的形态。参数或请求体结构校验失败返回含字段位置的 `detail` 数组。日期范围颠倒或班组不可用等领域校验失败返回 `code`、`message`、`errorCode: scheduling.invalid` 和 `data: null`。其他领域错误采用同一信封和相应的稳定键。未采用状态返回 503。

## 无凭据调用示例

在同目录下，可对已启用的隔离服务推送示例。先核对日期、版次、班次、班组及外部编号。

```sh
curl --json @examples/push.json http://127.0.0.1:18321/api/v1/integration/scheduling/records
```

使用返回的 ID 查询 `GET /records/{id}`，响应中的 `data.source` 为 `integration`。两个调用者发送同一编号和等价正文时，会得到同一个 ID。

## 旧调用者切换

历史 Web、迁移和原机器来源保留原值。同一编号在原机器来源和 `integration` 空间独立，切换后重发有可能新建记录。旧调用者应先核对历史成功回执，只续报未成功的业务。原记录的来源已是 `integration` 时，沿用上述重放规则。

正式服务的网络可达范围与启用另行批准。部署及切换方法见[后端排班指南](../../../../platform-world/backend-python/app/scheduling/README.zh-CN.md)。

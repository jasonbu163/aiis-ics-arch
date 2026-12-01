# 维保记录集成 API v1

[English](README.md) · [OpenAPI](openapi.json) · [批准范围](../../../../plans/ARCH-MAINT-001-maintenance-records/spec.md)

每类记录独立读写。通过 `Authorization: Bearer <machine-token>` 提交机器凭据。后端私有配置 `MAINTENANCE_MACHINE_GRANTS` 为 JSON 对象，键是高熵 token 的小写 SHA-256 十六进制摘要。每个授权包含由 1–64 个 ASCII 字母、数字、点、下划线或连字符组成的稳定 `source`，以及可选的 `read`、`create` 类型数组。空对象关闭机器访问。网页新增登记 `web`，机器新增由后端按凭据登记，后续编辑保留来源。读取权限覆盖获授类型的人工记录及已启用字段。

| 操作 | `/api/v1/integration/maintenance` 下的路径 |
| --- | --- |
| 字段定义 | `GET /field-configs?recordType=<type>`，需要该类读或新增权限 |
| 分页列表 | `GET /<type>?page=1&pageSize=20&source=sma`，需要该类读权限 |
| 单条详情 | `GET /<type>/{id}`，需要该类读权限 |
| 新增记录 | `POST /<type>`，需要该类新增权限 |

类型为 `stop-records`、`fault-logs`、`maintenance-logs`。自定义值放在 `items`，使用当前配置中的稳定键。先读取启用的字段定义，再上报。停机和故障时刻带时区偏移，响应采用上海 `+08:00`。保养日期为纯日期，上报中配置的 `maintenanceId` 须已存在。查询区间 `from`、`to` 两端包含，按停机开始、故障发生或上次保养日期筛选。每页 1–100 条。

POST 成功返回 HTTP 200，使用 Core 成功信封，`data.id` 为新记录 ID。持有读权限的调用方可用同类 GET 按 ID 查回。每次成功 POST 都创建新记录。响应丢失后先查询和核对业务内容，再决定是否重发。凭据缺失或无效为 401，权限不足为 403，详情找不到为 404，非法输入为 422。

以下使用合成数据。[停机 POST](examples/stop.json) · [故障 POST](examples/fault.json) · [保养 POST](examples/maintenance.json)

私有停机接口保留 `/api/v1/stop-records` 和原 `auxiliary` 权限。保养与维保项路径、原权限和响应外层沿用既有合同。Swagger 按记录类型分组，操作摘要标明「网页」或「集成」。采用与迁移边界见批准范围。

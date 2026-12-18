# 维保记录集成 API v1

**同一 v1 路径的破坏性变更。** 日志新增必须传 `equipmentCode`，项目可选，使用启用的 `maintenanceType`。用日志 `id` 区分记录。移除请求和响应顶层的 `maintenanceId`、`maintenanceName`、`maintenanceCode`，列表和专用查询移除 `maintenanceId`、`equipmentName`。继续传入对应旧键（含蛇形命名）返回 422。自定义 `items` 内的业务键仍按字段定义处理。私有 `/maintenance/items` 和 `/items` 返回 404。

变更前 Git HEAD `91e0fd692dfa23f5585270d619714415dad4f328` + 未提交的 ARCH-MAINT-005 r4 (openapi.json SHA-256 `f006e0a08abbed3d6555504296d57eafc86405ad190d07322972bb24a4827d1b`).

[English](README.md) · [OpenAPI](openapi.json) · [台账范围](../../../../plans/ARCH-MAINT-001-maintenance-records/spec.md) · [状态和类型范围](../../../../platform-world/plans/ARCH-MAINT-002-stop-status-and-types/spec.md)

本版本维保集成接口无需认证。能访问接口的调用方均可查询已启用字段、读取记录（包括网页录入的记录）和新增记录。仅在可信网络开放。网页新增来源为 `web`，集成新增为 `integration`。后端自动赋值，编辑保留原来源。自定义字段须启用并允许集成写入。

| 操作 | `/api/v1/integration/maintenance` 下的路径 |
| --- | --- |
| 字段定义 | `GET /field-configs?recordType=<type>` |
| 启用的类型 | `GET /type-configs?recordType=<type>` |
| 分页列表 | `GET /<resource>?page=1&pageSize=20&source=integration` |
| 单条详情 | `GET /<resource>/{id}` |
| 新增记录 | `POST /<resource>` |

类型为 `stop-records`、`fault-logs`、`maintenance-logs`。自定义值放在 `items`，使用当前配置中的稳定键。先读取启用的字段定义，再上报。停机和故障时刻带时区偏移，响应采用上海 `+08:00`。保养日期为纯日期。查询区间 `from`、`to` 两端包含，按停机开始、故障发生或上次保养日期筛选。每页 1–100 条。

资源路径为 `stop-records`、`fault-logs`、`logs`。保养配置仍传 `recordType=maintenance-logs`，旧 `/maintenance-logs` 的列表、详情和新增作为隐藏别名继续可用。

顶层字段 `lineCode` 去首尾空白后为 1–64 字符，停机必填。选填的 `taskNo` 去首尾空白后为 1–50 个 ASCII 字母、数字、点、下划线或短横线，转大写。选填编码可省略或传 null，空白字符串返回 422。

三个资源均支持 `GET /<resource>/by-linecode/{lineCode}` 和 `GET /<resource>/by-taskno/{taskNo}`，故障另支持 `GET /fault-logs/by-equipmentcode/{equipmentCode}`，保养另支持 `GET /logs/by-equipmentcode/{equipmentCode}`。例如 `GET /logs/by-taskno/TASK-001`。支持 `source`、`from`、`to`、`page`、`pageSize`。多个编码或含斜杠的编码使用列表参数，例如 `GET /fault-logs?lineCode=LINE-01&taskNo=TASK-001&equipmentCode=FEED-01`。完整编码等值匹配，先取条件交集再计数，业务时间、ID 降序，默认页码 1、每页 20。无匹配返回 200，`data.total` 为 0，`data.items` 为空数组。

停机的 `endTime` 省略或为空时为 `active`。结束大于或等于 `startTime` 时为 `completed`，早于开始时返回 422。POST 的可选 `status` 字段保留供旧调用方兼容。列表和详情根据记录的结束时间返回状态，含存量记录。

首次填写 `stopType` 或 `maintenanceType` 前，调用 `GET /type-configs`，分别传 `recordType=stop-records` 或 `maintenance-logs`。成功信封的 `data.recordType` 为对应类别，`data.items` 按 `sortOrder`、`code` 排序，每项含 `code`、`labelZh`、`labelEn`、`sortOrder`。提交类型时使用配置中的精确编码。未知、跨类及已停用的值返回 422，原有省略和传空语义保留。已知历史别名仍转为稳定编码，例如 `routine` 对应 `daily`。采用迁移前核对现有调用方的实际编码。

POST 成功返回 HTTP 200，使用 Core 成功信封，`data.id` 为新记录 ID。可用同类 GET 按 ID 查回。每次成功 POST 都创建新记录。响应丢失后先查询和核对业务内容，再决定是否重发。详情找不到为 404，非法输入为 422。

示例假设无必填自定义字段。提交前核对字段定义和集成写入权限。[停机 POST](examples/stop.json) · [故障 POST](examples/fault.json) · [保养 POST](examples/maintenance.json)

Swagger 公共分组以 ` - Integration` 结尾。

### 保养日志设备编码与日期

顶层传 `equipmentCode`，去首尾空白后 1–64 字符，可重复，无需建档。空白、null、超长返回 422。历史日志可能缺少设备编码。`GET /logs?equipmentCode=FEED-01&status=warning&page=1&pageSize=20` 精确匹配设备。保养业务编码路径也可按状态查询。

通过格式校验后忽略传入的 `nextDate` 和 `status`。后端按 `lastDate`（YYYY-MM-DD）加 `cycleDays`（0–2147483647，零表示当天）个自然日计算，日期越界返回 422。依据不足返回 null 和 pending。读取和筛选均按上海当天计算，不写回。剩余天数为负时 overdue，0–7 天 warning，8 天起 normal。如 2026-11-30 保养，周期 7 天，则当天查询得到 2026-12-07 和 warning。

### 快速登记与故障人工留档

1. 管理员在配置管理的保养项目页签维护项目，沿用 `maintenanceType` 编码。先用 `GET /type-configs?recordType=maintenance-logs` 确认启用编码。[四字段新增](examples/maintenance.json)向 `POST /logs` 发送设备编码、保养项目、保养日期和操作人。示例使用 daily，也可换成已配置且启用的 lubrication。用返回的 `data.id` 调用 `GET /logs/{id}`。无周期时下次日期为 null，状态为 pending。每次登记独立新增。公共接口允许省略保养项目。
2. 停机实绩沿用原入口。故障处理完成后可人工登记，不自动生成记录。管理员在字段管理选择故障日志，按[四项字段定义](examples/fault-fields.json)逐项添加字符串字段，均选填、启用、列表显示、网页可编辑、集成可写。先检查并保留已有定义，示例不自动安装。操作人用 `operator`，故障原因用 `faultCause`，处理措施用 `correctiveAction`，处理结果用 `handlingResult`。
3. 用 `GET /field-configs?recordType=fault-logs` 核实键与权限，再向 `POST /fault-logs` 提交[人工留档示例](examples/fault-archive.json)，四项均放入 `items`。用 `GET /fault-logs/{id}` 回查 `data.items`。未配置时继续使用原故障示例。

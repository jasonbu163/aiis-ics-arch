# 维保管理操作手册

仅限可信内网。集成免凭据查询和新增，配置仅可查，后台管理另验权限。 [HTTP 规范](../../contracts/pw-api-standard.zh-CN.md) · [操作索引](../../contracts/pw-api-index.zh-CN.md) · [接入指南](../../contracts/pw-api-integration-guide.zh-CN.md)

[English](maintenance-management-guide.md) · [PW 文档](README.zh-CN.md)

| 我要做什么 | 从这里开始 |
| --- | --- |
| 操作员登记、修改或查回 | [停机实绩](#stop) · [故障日志](#fault) · [保养日志](#log) |
| 管理员设置选项和字段 | [配置与权限](#setup) |
| 接入方新增并与网页核对 | [接口索引](#api) · [请求示例](#examples) · [数据关系](#data) · [排错](#help) |

**案例读法**　“当时观察”来自 2026-12-18 本机联测，时间均为上海时间。操作步骤和请求按现行合同整理，供教学使用。只在获准的测试环境重做，先查已有配置和记录。为本轮替换设备、产线和任务号并在各步骤保持一致，使用实际返回的 ID。网页与接口示例可任选一种录入，同一事件执行两次会多出一条。

仅在获准的隔离环境用合成数据演练。按上海时间（Asia/Shanghai）统一替换日期和查询范围，采样用已发生的时间，保留 `+08:00`。先查键，已占用就整组换新，记录可能长期保留。每笔只向一个后端提交一次，结果不明先查单，禁止自动重试或换端补写。切端后重新登录。

## 空台账起步

1. 管理员先在维保管理 → 配置管理按编码查全部状态。标准迁移预置停机 `equipment`、`coilChange`、`material`、`scheduled`、`qualityIssue`、`other`，保养 `daily`、`level1`、`level2`、`level3`。实际列表可能为空或已调整。已有项核对含义并沿用，停用项经确认编辑恢复，缺项按 2.1 新增。`electrical` 和 `motorLubrication` 是案例扩展。故障不用上述选项。扩展字段初始可为空，只有需要留存附加信息时才做 2.2。
2. 有写权限的操作员可在三个台账分别点新增，统一用 `LINE-A`、`GUIDE-A-001`、2027-01-20。停机选 `equipment`，11:30 保存后查停机中，编辑补 11:55 查已结束 25 分钟。故障用 `MOTOR-A`，名称「编码器异常」，11:30 发生、11:50 恢复，选已处理。保养同设备选 `daily`，周期 8 天。分别按产线和任务查详情，后两项再核设备，保养下次为 1 月 28 日。缺选项返回第 1 步。后文历史例独立，勿重复登记同一事件。

若两类选项都空且允许补建，按 2.1 使用编码 `equipment`（设备故障 / Equipment failure）和 `daily`（日常保养 / Daily），各自排序 0，启用保存。配置载入失败时先联系运维，不能当作无记录。

## 1 选择台账

```mermaid
flowchart TD
  A[要记录什么？] --> B[产线停机] --> C[停机实绩：记开始，复产后补结束]
  A --> D[故障已处理] --> E[故障日志：人工留档]
  A --> F[完成保养] --> G[保养日志：直接登记，可填周期]
```

三类记录独立保存，不自动转单。一次故障若造成停机，可在两处填相同产线和任务号，分别查询。

<a id="setup"></a>

## 2 配置管理与字段管理

登录网页，打开“维保管理”。台账页面授权控制入口，私有接口另校验角色权限。下表列 legacy 键。班组和班次归排班。维保私有接口使用用户 Bearer。legacy 模式停机用 auxiliary，故障与保养用 maintenance。actions 模式停机用 maintenance.stop_records，故障与保养用 maintenance.records，各加 .read 或 .write。Swagger Tag 不授予权限。两项管理操作均要求管理员。

| 页面 | 路径 | 页面授权标识 | 私有接口权限 |
| --- | --- | --- | --- |
| 停机实绩 | `/auxiliary/stop` | `auxiliary.stop` | `auxiliary` |
| 故障日志 | `/maintenance/faults` | `maintenance.fault` | `maintenance` |
| 保养日志 | `/maintenance/log` | `maintenance.log` | `maintenance` |
| 配置管理 | `/maintenance/types` | `maintenance.types` | 管理员 |
| 字段管理 | `/maintenance/fields` | `maintenance.fields` | 管理员 |

### 2.1 管理员准备下拉选项

1. 在配置管理切换下表页签，先找编码。已有同义项时沿用配置，缺少时点“新增类型”或“新增保养项目”，按表填写，开启“启用”并保存。

| 页签 | 编码 | 中文名称 | 英文名称 | 排序 |
| --- | --- | --- | --- | --- |
| 停机类型 | `electrical` | 电气故障 | Electrical | 10 |
| 保养项目 | `motorLubrication` | 主电机润滑 | Main Motor Lubrication | 4 |

2. 刷新台账，打开新增确认选项。回到配置管理点编辑，将项目改为“主传动电机润滑”及“Main Drive Motor Lubrication”，保存后核对新名称。排序填 0–65535 的整数，按排序再按编码排列。编码创建后锁定，1–50 位 ASCII 字母、数字、下划线或短横线，以字母开头。同类忽略大小写查重，冲突时检查历史别名。
3. 完成第 3、5 章登记后，仅对获准测试项编辑，关闭启用并保存。刷新后用原值筛选历史，新增时应不再可选。重新启用、保存并刷新恢复选择。若要复现停机三条记录，还需确认 `equipment`、`material` 可用。

### 2.2 管理员准备扩展字段

1. 在字段管理选择对应台账，逐个核对下表，保留已有定义。缺少时点新增字段，填字段键、双语名称和排序，值类型选字符串。键用小写字母开头，后续可用英文字母、数字、下划线，共 1–64 位。编辑时键和值类型锁定。

| 台账 | 字段键 | 中文名称 | 英文名称 | 排序 |
| --- | --- | --- | --- | --- |
| stop-records | affectedEquipment | 影响设备 | Affected equipment | 10 |
| fault-logs | faultLevel | 故障等级 | Fault level | 5 |
| fault-logs | operator | 操作人 | Operator | 10 |
| fault-logs | faultCause | 故障原因 | Fault cause | 20 |
| fault-logs | correctiveAction | 处理措施 | Corrective action | 30 |
| fault-logs | handlingResult | 处理结果 | Outcome | 40 |
| maintenance-logs | lubricantModel | 润滑脂型号 | Grease Model | 0 |

2. 示例开启“启用”“列表显示”“网页可编辑”“集成可写”，关闭“必填”，逐项保存。启用控制当前可用性，必填约束对应渠道可写字段的新增。列表显示仅影响列，两种写入开关分别决定表单输入和公共提交。
3. 刷新台账验证列与新增表单，再按第 6 章查字段定义。字段缺失时核对类别与启用，接口拒写时检查集成可写。故障案例的 `faultLevel` 当时已存在，[合同配置示例](../../contracts/published/http-api/maintenance-records-v1/examples/fault-fields.json)只给后四项，五项均需现场确认。

<a id="stop"></a>

## 3 停机实绩

操作员要跟踪复产时间。先准备第 2 章的停机类型和影响设备字段。

1. 打开停机实绩 → 新增。产线填 `TEST-LINE-003`，任务号填 `TASK-20261216-001`，日期用 2026-12-16。照首行填开始、类型和影响设备，先不填结束，保存。应显示停机中（`active`），网页提交时长 0。
2. 按产线与任务号查询，点编辑补结束并保存。详情应显示已结束（`completed`）。网页将时间差四舍五入到分钟，结束可等于开始。按表另两行分别新增完整区间。

| 当时观察的 ID | 区间 | 分钟 | stopType | items.affectedEquipment |
| --- | --- | --- | --- | --- |
| 3 | 11:30–11:55 | 25 | electrical | 主传动电机 |
| 5 | 11:05–11:15 | 10 | equipment | 入口辊道轴承 |
| 4 | 10:30–10:45 | 15 | material | 入口输送辊道 |

3. 分别按产线、任务号查回。网页默认每页 20 条，可选 10、20、50、100。小页用第 7 章接口核对。当时观察到总数 3，每页 2 条的三页依次为 `[3,5]`、`[4]`、`[]`。
4. 当时停用 `electrical` 后历史可读，公共新增返回 422，恢复启用后可写。另一次在 `TEST-LINE-005` 同日填 10:00 至 09:30 被拒，查回 0 条。遇此提示先改正结束日期或时间。

<a id="fault"></a>

## 4 故障日志

操作员在故障处理后留档，先确认故障五项字段可在网页编辑。

1. 故障日志 → 新增。设备编码和任务号都填 `QA006-F-20261218-2334`，产线填 `QA006-L-20261218-2334`。故障编码填 `QA006-ENC-2334`，名称填“主传动电机编码器信号丢失”。
2. 发生和恢复分别填 2026-12-18 22:30 和 22:48，状态选已处理（`resolved`）。照下表填写并保存。设备、故障名称、发生时间必填，恢复不能早于发生。

| 字段键 | 当时观察的值 |
| --- | --- |
| faultLevel | 一般 |
| operator | 张三 |
| faultCause | 编码器信号线接头松动，导致反馈信号中断 |
| correctiveAction | 重新紧固编码器接头，检查信号线路并进行试运行 |
| handlingResult | 编码器反馈信号恢复正常，设备运行稳定 |

3. 重置后依次按设备、产线、任务号查询，点详情核对五项、18 分钟区间和状态。若有误，编辑后重新打开详情。时间范围按发生时间，创建时间只代表留档时刻。当时观察的 #3 由公共接口新增，来源为 `integration`，网页新建则为 `web`。

<a id="log"></a>

## 5 保养日志

操作员登记润滑并调整下一次保养日期。先确认项目已启用且润滑脂型号可编辑。

1. 保养日志 → 新增。必填设备编码 `TEST-MOTOR-001` 和项目“主传动电机润滑”（`motorLubrication`）。填产线 `TEST-LINE-006`、任务号 `TASK-20261218-006`、润滑脂型号 `Mobil Polyrex EM`、备注“首次网页保养日志联调测试”。保养日期默认上海当天，操作人默认登录用户名，均可改。教学日期填 2026-12-18，周期填 8，保存。
2. 按设备查询，记下日志 ID，检查详情。每次编辑同一行的日期和周期后保存并回查。以下按上海业务日 2026-12-18 复算，跨日按查询当天重算。

| 保养日期 | 周期（天） | 下次日期 | 状态 |
| --- | --- | --- | --- |
| 2026-12-18 | 8 | 2026-12-26 | normal |
| 2026-12-18 | 7 | 2026-12-25 | warning |
| 2026-12-18 | 0 | 2026-12-18 | warning |
| 2026-12-10 | 7 | 2026-12-17 | overdue |
| 2026-12-18 | 清空 | null | pending |

3. 零周期表示当天到期。清空周期后该行不显示下次日期和状态，接口返回 `nextDate=null`、`status=pending`。剩余至少 8 天正常，0–7 天即将到期，负数已超期。若日期越界，缩短周期。
4. 当时网页 #1 在项目从“主电机润滑”改名后仍按编码回显。停用后新增选项从 5 变 4，编辑旧值置灰，重新启用后恢复。再次保养用新增，按第 7 章登记另一任务并核对两条 ID。公共新增可省略项目，设备仍必填。历史缺码显示“未登记”。

<a id="api"></a>

## 6 公共接口与 Swagger UI

仅在可信网络开放。公共接口免认证，能访问的人可读取包括网页记录在内的数据，并可新增。修改、删除、管理配置使用授权网页。打开目标后端 Swagger UI（通常为 `/docs`），找下表私有组名加 ` - Integration` 后缀的公共组。例如 `Maintenance - Logs - Integration`。

私有前缀 `/api/v1/maintenance`，公共前缀 `/api/v1/integration/maintenance`。表中每行对应一对分组，路径均接在相应前缀后。

| 私有组名 | 共用资源路径 | 私有操作 | 公共操作 |
| --- | --- | --- | --- |
| Maintenance - Field Configs | `/field-configs` | GET, PUT | GET |
| Maintenance - Type Configs | `/type-configs` | GET, POST, PUT /{code} | GET |
| Maintenance - Stop Records | `/stop-records` | CRUD | GET, POST, GET /{id} + 2 |
| Maintenance - Fault Logs | `/fault-logs` | CRUD | GET, POST, GET /{id} + 3 |
| Maintenance - Logs | `/logs` | CRUD | GET, POST, GET /{id} + 3 |

**8 个公共专用 GET**　加上两条配置路径、三条列表兼新增路径、三条详情路径，共 16 条路径、19 个操作。

```text
GET /stop-records/by-linecode/{lineCode}
GET /stop-records/by-taskno/{taskNo}
GET /fault-logs/by-linecode/{lineCode}
GET /fault-logs/by-taskno/{taskNo}
GET /fault-logs/by-equipmentcode/{equipmentCode}
GET /logs/by-linecode/{lineCode}
GET /logs/by-taskno/{taskNo}
GET /logs/by-equipmentcode/{equipmentCode}
```

1. 先用 `GET /field-configs?recordType=fault-logs` 核对 `data.fields`，另两类换成 `stop-records`、`maintenance-logs`。用 `GET /type-configs?recordType=maintenance-logs` 或 `recordType=stop-records` 从 `data.items` 取启用编码。故障无此类型查询。
2. 列表可组合 `lineCode`、`taskNo`，故障和保养还可用 `equipmentCode`。完整编码等值匹配，含斜杠时用列表参数。专用路径只放一个编码。列表和专用查询均支持 `source`、`from`、`to`、`page`、`pageSize`，保养另支持 `status`。区间含两端，分别按开始、发生、保养日期。时间戳带偏移，查询字符串中加号写 `%2B`，保养日期只用 YYYY-MM-DD。
3. 条件取交集再计数，按业务时间、ID 降序。默认第 1 页，每页 20 条（1–100）。无匹配返回 200，`data.total=0`、`data.items=[]`。翻过末页也为空，仍保留匹配总数。

<a id="examples"></a>

## 7 接入方新增并回查

以下三份 JSON 是教学改写。先按第 6 章核对启用项和集成写权限，补齐本地其他必填字段。Swagger UI 展开对应 POST → Try it out → 替换请求体 → Execute。成功均为 HTTP 200，取 `data.id` 替换同类详情路径中的 `{id}`。每次成功都会新增，响应丢失先按业务编码、时间、来源和内容查重，再决定是否重发。

成功响应教学节选如下。假如保养新增返回 42，取内层的 `data.id`，下一步用 `GET /logs/42`。ID 由服务动态分配。

```json
{"code": 200, "message": "success", "data": {"id": 42}}
```

### 7.1 停机区间

1. `POST /stop-records`，传入已算好的分钟数，公共接口按传入值保存。

```json
{
  "lineCode": "TEST-LINE-003",
  "taskNo": "TASK-20261216-001",
  "startTime": "2026-12-16T11:30:00+08:00",
  "endTime": "2026-12-16T11:55:00+08:00",
  "duration": 25,
  "stopType": "electrical",
  "items": {"affectedEquipment": "主传动电机"}
}
```

2. `GET /stop-records/{id}` 核对 `data.duration=25`、`data.status=completed`。网页按产线和来源 `integration` 对照。若状态为 `active`，检查是否漏填结束。
3. `GET /stop-records/by-linecode/TEST-LINE-003`，再用 `GET /stop-records/by-taskno/TASK-20261216-001?page=1&pageSize=2` 改页码为 2、3。只有第 3 章三条都在时才能对照当时分页。

### 7.2 故障处理结果

1. `POST /fault-logs`，五个扩展值都放入 `items`。

```json
{
  "equipmentCode": "QA006-F-20261218-2334",
  "lineCode": "QA006-L-20261218-2334",
  "taskNo": "QA006-F-20261218-2334",
  "faultCode": "QA006-ENC-2334",
  "faultName": "主传动电机编码器信号丢失",
  "occurredAt": "2026-12-18T22:30:00+08:00",
  "recoveredAt": "2026-12-18T22:48:00+08:00",
  "status": "resolved",
  "items": {
    "faultLevel": "一般",
    "operator": "张三",
    "faultCause": "编码器信号线接头松动，导致反馈信号中断",
    "correctiveAction": "重新紧固编码器接头，检查信号线路并进行试运行",
    "handlingResult": "编码器反馈信号恢复正常，设备运行稳定"
  }
}
```

2. `GET /fault-logs/{id}` 对照网页详情的 `resolved`、来源 `integration` 和 `data.items` 五项。若 422，逐键核对第 2 章配置。
3. 下列查询均应包含新 ID。组合查询为空时逐个移除条件排查。

```text
GET /fault-logs/by-equipmentcode/QA006-F-20261218-2334
GET /fault-logs/by-linecode/QA006-L-20261218-2334
GET /fault-logs/by-taskno/QA006-F-20261218-2334
GET /fault-logs?equipmentCode=QA006-F-20261218-2334&lineCode=QA006-L-20261218-2334&taskNo=QA006-F-20261218-2334&source=integration
```

### 7.3 同设备再次保养

1. 保留第 5 章网页记录，换任务号，执行 `POST /logs`。

```json
{
  "equipmentCode": "TEST-MOTOR-001",
  "lineCode": "TEST-LINE-006",
  "taskNo": "QA006-M-20261218-2338",
  "maintenanceType": "motorLubrication",
  "lastDate": "2026-12-18",
  "cycleDays": 30,
  "operator": "李四",
  "content": "复查主传动电机轴承润滑情况，补充润滑脂，检查电机温升及运行振动。",
  "items": {"lubricantModel": "Mobil Polyrex EM"}
}
```

2. `GET /logs/{id}`，核对 `data.nextDate=2027-01-17`，当时 `data.status=normal`。网页查设备，核对项目、润滑脂和来源。日期或状态不符时核对保养日期、周期和上海当天，服务端会重算。
3. 下列设备查询依次取 1、2、3 页。当时观察到总数 2，依次为 `[2]`、`[1]`、`[]`。#2 为 `integration`，原 #1 为 `web`，内容未变。仅筛选新任务时应排除 #1。

```text
GET /logs/by-equipmentcode/TEST-MOTOR-001?page=1&pageSize=1
GET /logs/by-linecode/TEST-LINE-006
GET /logs/by-taskno/QA006-M-20261218-2338
```

<a id="data"></a>

## 8 数据关系

虚线表示业务查找规则。五表之间没有这些物理外键。每类台账单独分配 ID，因此停机 #3 与故障 #3 可以同时存在。

```mermaid
flowchart LR
  S[stop_records] -. stopType .-> T[maintenance_type_definitions]
  M[maintenance_logs] -. maintenanceType .-> T
  S -. items .-> D[maintenance_field_definitions]
  F[fault_logs] -. items .-> D
  M -. items .-> D
```

| 表 | 识别与约束 |
| --- | --- |
| `stop_records` | 主键 id。新增要求产线，历史 line_code 可空。stop_type 取停机类型。 |
| `fault_logs` | 主键 id。equipment_code 必填，fault_code 是故障业务编码。 |
| `maintenance_logs` | 主键 id。equipment_code 为非唯一索引，历史可空。maintenance_type 取项目编码。 |
| `maintenance_type_definitions` | 联合主键 (record_type, code)，按类别查双语名称和启用状态。 |
| `maintenance_field_definitions` | 主键 id，(record_type, field_key) 唯一。三类记录的 items 键按类别解释，值保存在各自 custom_values JSON。 |

产线、设备、任务号可重复，定位单条用资源和 ID。列表的 `data.items` 是记录数组，详情的 `data.items` 才是该记录的扩展值。

<a id="help"></a>

## 9 排错与版本边界

| 现象 | 先检查什么 |
| --- | --- |
| 看不到页面或网页返回 403 | 核对登录、模块、页面授权和第 2 章私有权限。配置与字段页须管理员。 |
| 新增类型不可选或返回 503 | 核对类别、启用和精确编码，刷新。配置表未就绪时联系维护人员核实迁移。 |
| 422 | 查字段定义、区间和必填值。产线与保养设备去首尾空白后 1–64 位。任务号限 1–50 位 ASCII 字母、数字、点、下划线或短横线，转大写。可选编码不用时省略，勿传空串。 |
| 查不到或详情 404 | 重置来源、时间和页码，确认上海时区、资源及实际 ID。保养正式资源是 `logs`，配置值是 `maintenance-logs`。 |

同一 v1 路径已有破坏性变更。公共前缀下 `/maintenance-logs` 的列表、新增和详情仍是隐藏别名。私有旧路径 `/api/v1/stop-records`、`/api/v1/fault-logs`、`/api/v1/maintenance-logs` 仍兼容。新接入使用第 6 章正式路径。

旧维保项 CRUD `/api/v1/maintenance/items` 和 `/api/v1/items` 已退役，返回 404。保养日志请求和响应已移除顶层 `maintenanceId`、`maintenanceName`、`maintenanceCode`，列表与专用查询移除 `maintenanceId`、`equipmentName`。继续传入这些旧键（含蛇形写法）返回 422。嵌套 `items` 仍按字段定义处理。旧 `maintenance` 表及 `maintenance_logs.maintenance_id` 和对应索引已移除，恢复需独立批准。

[现行合同](../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md) · [OpenAPI](../../contracts/published/http-api/maintenance-records-v1/openapi.json) · [迁移与恢复说明](../backend-python/app/maintenance/README.zh-CN.md)

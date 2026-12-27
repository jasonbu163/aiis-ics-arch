# 排班管理操作手册

[English](scheduling-management-guide.md) · [PW 文档](README.zh-CN.md)

排班管理按上海业务日保存班次和班组安排。管理员配置规则，录入人员按指定日期安排班组，查阅人员从看板、列表或接入接口读回结果。

| 页面 | 路径 | 用途 |
| --- | --- | --- |
| 排班看板 | `/scheduling/calendar` | 按月查阅，点日期进入当天列表，有写权限时可新增 |
| 数据管理 | `/scheduling/records` | 按日期范围和来源筛选、分页、查看详情和编辑字段 |
| 配置管理 | `/scheduling/config` | 维护班组、版次、班次、自定义字段 |

```mermaid
erDiagram
    scheduling_versions ||--o{ scheduling_shifts : configures
    scheduling_versions |o--o{ scheduling_main : applies_to
    scheduling_main ||--|{ scheduling_assignments : contains
    scheduling_shifts |o--o{ scheduling_assignments : snapshots
    scheduling_teams |o--o{ scheduling_assignments : snapshots
    scheduling_fields }o..o{ scheduling_main : defines_record_items
    scheduling_fields }o..o{ scheduling_assignments : defines_shift_items
```

字段定义决定两个层级的 `items` 怎样输入和显示。图中的字段定义连线表示字段解释关系，两个 `items` 均为 JSON，不含指向字段定义表的外键。

仅在获准的隔离环境用合成数据演练。按上海时间（Asia/Shanghai）统一替换日期和查询范围，采样用已发生的时间，保留 `+08:00`。先查键，已占用就整组换新，记录可能长期保留。每笔只向一个后端提交一次，结果不明先查单，禁止自动重试或换端补写。切端后重新登录。

## 菜单没有出现时

1. 由运维按[部署说明](../deployment/README.zh-CN.md)核实采用条件。TS、JS 构建的 `VITE_SCHEDULING_ADOPTED` 默认关闭，关闭时不展示新版入口。后端也须单独启用，Python 看 `SCHEDULING_ADOPTED`，C# 核对实际 `Modules:Scheduling:Adopted`（本地业务输入映射前述开关）。未启用拒绝业务，检查 `scheduling.not_adopted` 和业务码 503，C# 私有接口可为 HTTP 200。开关不在网页。
2. 草稿启用至少要一个启用班次，示例两个都开。若选日无班次，检查生效日、是否停用、是否已有更新版次，再刷新。只用排班本身的班组和班次，订单与任务字段只是文本，不自动建计划。下文网页案例可将任务号统一换成 `GUIDE-A-001`，保留接口第二卷独立编号。

## 1. 首次配置

使用平台管理员账号，或使用具有配置管理页面访问权及 `scheduling.config`、`scheduling.read` 权限的账号。加载班组列表和自定义字段列表使用 `scheduling.read`。以下为合成演练。示例业务日为 `2027-01-20`，请在获准的环境里选一个尚未被其他版次占用的上海业务日。首次发布从当天或未来日期起生效。换日期时一并替换下文的排班日、凌晨查询日、订单号和任务号示例。

1. 在**配置管理 → 班组 → 新增**添加「演练甲班」和「演练乙班」。负责人分别填「组长甲」和「组长乙」，人数都填 `8`，状态设为「已启用」，联系电话留空。保存后应出现两条已启用班组。
2. 在**配置管理 → 版次 → 新增**填写版次编码 `GUIDE-V1`，版次名称「演练两班制」。保存后应显示「草稿」。
3. 在该版次行点**配置班次**，分别新增下表两班，保存后确认启用班次为 `2 / 2`。班次编码在同一版次内唯一。
4. 在**配置管理 → 自定义字段**检查「工作内容」，再新增下表标为示例的字段。已有同键定义时先核对类型和填写范围。保存后核对启用、必填和列表展示开关。
5. 回到**配置管理 → 版次**，在 `GUIDE-V1` 行点**启用**，填生效日期 `2027-01-20`，点**确认启用**。未来生效时先显示「待生效」，到达业务日且该版次适用时显示「生效中」。在新增排班中选该日期，即可看到对应版次和两个启用班次。

| 班次名称 | 班次编码 | 开始 | 结束 | 次日结束 | 排序 | 启用 |
| --- | --- | --- | --- | --- | --- | --- |
| 白班 | `day` | 08:00 | 20:00 | 否 | 1 | 是 |
| 夜班 | `night` | 20:00 | 08:00 | 是 | 2 | 是 |

| 字段键 | 中文名称 / 英文名称 | 类型 | 填写范围 | 必填 | 列表展示 | 来源 |
| --- | --- | --- | --- | --- | --- | --- |
| `workContent` | 工作内容 / Work content | 多行文本 | 按班次 | 否 | 是 | 初始化默认字段 |
| `orderNo` | 关联订单 / Order No. | 短文本 | 整条排班 | 否 | 是 | 示例 |
| `taskNo` | 任务号 / Task No. | 短文本 | 整条排班 | 是 | 是 | 示例 |
| `productionTarget` | 生产目标 / Production target | 数字 | 按班次 | 是 | 是 | 示例 |

本例四个字段均启用，排序依次可用 `0`、`10`、`20`、`30`。启用字段进入录入表单，必填项在新增时校验，勾选列表展示后显示为列。整条排班字段只录一次，按班次字段在各已安排班次分别录入。短文本填写单行，多行文本允许换行，数字填写数值。停用字段保留已保存的值。

## 2. 创建、查阅与更正

使用平台管理员账号，或使用具有相应页面访问权的账号。查看数据管理与排班看板需要 `scheduling.read`，在数据管理中新增或编辑还需要 `scheduling.write`。

1. 在**数据管理 → 新增**选 `2027-01-20`，确认生效版次为 `GUIDE-V1`。在整条排班区填关联订单 `MO-20270120-001`、任务号 `COIL-20270120-001`。勾选安排白班、夜班，各选对应班组并填下表。
2. 点**保存**。出现必填提示时按字段旁提示补齐，可用**定位下一项**移动到下一处错误。保存成功后应回到当天列表并看到新记录 ID。
3. 到**排班看板**切换至 2027 年 1 月。确认 20 日显示班组摘要，悬停可查排班摘要。点击 20 日进入**当天排班**。
4. 在列表核对日期范围与来源。手动新增记录的来源是「手动录入」。改筛选后点**查询**，用表底分页控制浏览记录，点**重置**可清除筛选。点记录行的**详情**核对订单号、任务号和两班时段。
5. 如需更正生产目标，在记录行点**编辑字段**，例如把夜班目标从 `100` 改为 `105`，保存后重新打开详情确认。该操作合并可编辑的整条或班次字段，日期、版次、班组及已记录时段保持原样。仅保留已有记录时无需补录后来新增的必填字段，编辑该字段时仍按它的规则校验。

| 班次 | 班组 | 工作内容 | 生产目标 |
| --- | --- | --- | --- |
| 白班 | 演练甲班 | 首件检验 | 120 |
| 夜班 | 演练乙班 | 连续生产和交接班 | 100 |

## 3. 切换、停用与跨日查询

已发布版次的班次配置冻结。调整时在**配置管理 → 版次 → 复制为草稿**新建编码，修改班次后独立发布。系统按选定排班日期取当日及之前最近的有效发布日期。新发布的版次从生效日接替前版。已保存的记录继续读原有班次快照。

| 操作 | 本例怎样核对 |
| --- | --- |
| 取消待生效版次 | 将 `GUIDE-V1` 复制为 `GUIDE-V2`，发布于 `2027-01-22`。赶在 22 日前按该行的**停用**，填写介于当前业务日与 22 日之间的日期，含两端。取消后此版次退出选版，不接替前版。若未停用 `GUIDE-V1`，22 日仍可用 `GUIDE-V1`。 |
| 停用当前已生效版次 | 在 20 日 `GUIDE-V1` 已生效且排班保存后，给它设停用日期 `2027-01-21`。21 日起没有其他版次接替时，有效配置返回 `version: null` 和 `shifts: []`，新增排班受阻，系统不会自动回退到更早的版次。 |
| 保存历史和跨日 | 20 日记录仍在当天列表详情。20 日夜班的结束是 21 日 08:00，即使 21 日无生效版次，按 21 日 02:00 查询仍可命中这条已保存的夜班。 |

按时点查询使用带时区偏移的 RFC 3339 时间，以 `start <= at < end` 匹配已保存的班次。对于本例的夜班，20 日 20:00 命中，21 日 08:00 不再命中该条明细。跨午夜班次始终归开始日。若同一时点有多条匹配，接口会全部返回。历史迁移记录缺少起止时间时不参与时点匹配。

## 4. 接口接入

### 公有接口

现行 Swagger 使用 Scheduling - Configuration - Integration（GET /effective-config）、Scheduling - Records - Integration（POST /records、GET /records、GET /records/{id}）、Scheduling - Shifts - Integration（GET /current-shift）与 Scheduling - Teams - Integration（GET /teams）。前缀为 `/api/v1/integration/scheduling`。启用 `SCHEDULING_ADOPTED` 后，可达调用方可免凭据读写。部署网络决定可达范围，接入前应确认调用方所在网络获准访问。公有班组响应不含联系方式。

| 方法及相对路径 | 用途 |
| --- | --- |
| `GET /effective-config?date=2027-01-20` | 查询该业务日版次、启用班次及启用字段 |
| `GET /teams` | 取得可用班组及其 ID |
| `POST /records` | 新建来源为 `integration` 的排班，支持幂等推送 |
| `GET /records` | 分页读取，可用 `startDate`、`endDate`、`source`、`page`、`pageSize` |
| `GET /records/{id}` | 按排班记录 ID 读取主记录和班次快照 |
| `GET /current-shift?at=…` | 按带时区偏移的时点查询全部匹配班次 |

查询日期含首尾日，来源精确匹配，每页 1 至 100 条，按业务日和记录 ID 倒序。成功信封含 `code`、`message`、`data`、`timestamp`，其中 `code` 为 `200`。

以下终端示例在停用操作前运行。`BASE` 请替换为获准访问的后端地址，示例 ID 请换为查询返回的对应 ID。推送是一次独立的排班写入，因此案例使用同一订单的另一卷 `COIL-20270120-002`。班次编码和 `items` 的键保持配置中的大小写。可选的 `versionId` 用于阻止使用过期的配置提交。

```sh
BASE='https://pw.example.invalid/api/v1/integration/scheduling'
curl --fail-with-body "$BASE/effective-config?date=2027-01-20"
curl --fail-with-body "$BASE/teams"

# 将下方示例 ID 换成前面两个查询返回的实际 ID。
VERSION_ID=11
DAY_TEAM_ID=21
NIGHT_TEAM_ID=22

push_schedule() {
  curl --fail-with-body --json @- "$BASE/records" <<JSON
{
  "externalRef": "EXAMPLE-SCHEDULE-20270120-01",
  "date": "2027-01-20",
  "versionId": $VERSION_ID,
  "items": {"orderNo": "MO-20270120-001", "taskNo": "COIL-20270120-002"},
  "shifts": [
    {"shiftCode": "day", "teamId": $DAY_TEAM_ID, "items": {"workContent": "First article inspection", "productionTarget": 120}},
    {"shiftCode": "night", "teamId": $NIGHT_TEAM_ID, "items": {"workContent": "Production and handover", "productionTarget": 100}}
  ]
}
JSON
}

push_schedule
```

第一次成功应返回 `data.created: true`。直接再次运行 `push_schedule`，应返回相同 `data.id` 和 `data.created: false`。若保留同一个 `externalRef` 但把夜班目标从 `100` 改成 `101` 后重试，应返回 HTTP 409 和 `scheduling.replay_conflict`。对象键顺序、班次数组顺序不影响原始请求指纹。所有公有调用方共用 `externalRef` 编号空间。重放先于动态配置校验，旧请求的等价重试仍能找回原记录。

```sh
RECORD_ID=123  # 换成 POST 返回的 data.id。
curl --fail-with-body "$BASE/records/$RECORD_ID"
curl --fail-with-body "$BASE/records?startDate=2027-01-20&endDate=2027-01-20&source=integration&page=1&pageSize=20"
curl --fail-with-body --get --data-urlencode 'at=2027-01-21T02:00:00+08:00' "$BASE/current-shift"
```

详情中的 `data.items` 包含订单及任务号，`data.shifts[].items` 保存每班字段。凌晨查询在 `data.matches` 中返回匹配明细，每条含 `recordId` 和 `scheduleDate`。可用推送返回的 ID 确认 20 日夜班。如手动示例也已保存，会同时匹配两条。发布合同和字段格式可参阅 [API v1 合同](../../contracts/published/http-api/scheduling-v1/README.zh-CN.md)及 [OpenAPI](../../contracts/published/http-api/scheduling-v1/openapi.json)。

### 私有接口

平台登录后使用 `/api/v1/scheduling`。平台管理员可操作，其他账号需通过平台角色分配 API 权限，前端还要有对应页面访问权。

| 权限 | 操作 |
| --- | --- |
| `scheduling.read` | `GET /calendar`、`/records`、`/records/{id}`、`/effective-config`、`/teams`、`/teams/{id}`、`/fields` |
| `scheduling.write` | `POST /records`、`PATCH /records/{id}/fields` |
| `scheduling.config` | 版次和班次配置查询、草稿新增编辑复制、版次启停，以及班次、班组、自定义字段的配置写入 |

### 常见问题

私有接口的业务失败可能使用 HTTP 200 业务信封，请读取响应体的 `code` 和 `errorCode`。公有业务失败以相应 HTTP 状态返回，信封含 `code`、`message`、`errorCode` 和 `data: null`。请求格式校验失败的 HTTP 422 另有 `detail` 数组，含字段位置。

| 状态或业务码 | 先查什么 |
| --- | --- |
| 401 | 私有接口的会话缺失、失效或不合法，重新登录。 |
| 403 | 核对私有接口所需权限和对应角色授权。菜单缺失时另核对页面访问权。 |
| 404 | `scheduling.not_found` 时检查记录 ID。旧排班 API 已退役并返回 HTTP 404。 |
| 409 | `scheduling.no_version` 检查日期是否有生效版次。`scheduling.stale_version` 重查当天配置。`scheduling.replay_conflict` 核对同号原请求。`scheduling.frozen_version` 时从已发布版次复制草稿。普通 `scheduling.conflict` 检查重复配置或并发写入。 |
| 422 | 有 `detail` 数组时按字段位置修正参数或请求体。`scheduling.invalid` 时检查日期范围、启用班次与班组、必填及字段类型和作用范围。 |
| 503 | `scheduling.not_adopted` 时核对后端采用开关及目标环境。前端菜单还取决于 `VITE_SCHEDULING_ADOPTED` 与权限。 |

旧前端书签 `/auxiliary/shift` 通过原页面守卫后，会在启用新版且具备看板权限时跳转到新版看板。维保旧书签独立保留。运行状态与维护步骤参阅[排班后端说明](../backend-python/app/scheduling/README.zh-CN.md)。

## 5. 六张数据表与业务标识

| 表 | 职责及键 |
| --- | --- |
| `scheduling_main` | 一条排班的业务日、来源、备注、整条 `items`。主键 `id`。可空 `version_id` 引用版次。`(source, external_ref)` 唯一用于推送去重。历史追溯字段 `legacy_shift_id` 可空且唯一，未引用已退役的旧表。 |
| `scheduling_assignments` | 每条排班的班次明细。主键 `id`。`scheduling_main_id` 引用主记录，`shift_id` 和 `team_id` 可空，分别引用班次、班组。`(scheduling_main_id, shift_code)` 唯一。保存班次名称、班组名称、负责人、起止时间等快照及按班次 `items`。 |
| `scheduling_versions` | 版次配置及生效、停用日期。主键 `id`，`version_code` 唯一。生成的 `publication_day` 唯一，草稿或生效前取消没有可参与选版的发布日期。 |
| `scheduling_shifts` | 版次内的班次名称、时段、是否次日结束、启用状态及排序。主键 `id`。`version_id` 引用版次，`(version_id, shift_code)` 唯一。 |
| `scheduling_teams` | 班组资料及状态。主键 `id`，`team_name` 唯一。 |
| `scheduling_fields` | 字段名称、类型、作用范围、启用、必填和列表设置。主键 `id`，`field_key` 唯一。 |

`taskNo` 是全场业务关联标识。不同模块可独立保存同一个值，任务编号分配与业务唯一性由管理规则保证。跨模块关系无需新增外键、唯一约束或级联删除。上表列出的是现有排班模块内部约束。

| 标识 | 含义 |
| --- | --- |
| `orderNo` | 业务订单号。一个订单可对应多个任务号，可通过示例自定义字段保存。 |
| `taskNo` | 任务号，本例用钢卷号。在排班中按 `scheduling_main.items.taskNo` 自定义字段保存，必填取决于字段配置。 |
| `externalRef` | 公有新增调用方分配的幂等标识。同编号只用于重试等价请求。 |
| 记录 ID | 平台为一条排班分配的主键，用于查看该记录或编辑其字段。 |

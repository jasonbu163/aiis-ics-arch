# 能耗管理操作手册

[English](energy-management-guide.md) · [PW 文档索引](README.zh-CN.md)

「能耗管理 → 配置管理」和「数据管理」仅限管理员。管理员在前者定义采样、曲线和单价项目，在后者核对采集方通过登记接口提交的读数。有相应页面和读取权限的用户可在「能耗统计」查看授权表计的曲线和时段用量，在「能耗单价」查现价和小时历史。

```mermaid
flowchart LR
    A[采样组与表计] --> B[定义表计指标]
    B --> C[登记来源提交样本]
    C --> D[样本与写入回执]
    B --> E[曲线组绑定指标]
    D --> F[数据管理与能耗统计]
    E --> F
    G[单价项目] --> H[小时单价]
    H --> I[现价和历史]
```

所有业务时间按上海时间理解。接口中的示例采集时间带 `+08:00`。本手册的表计和读数为合成示例，请在获准的测试环境操作。

仅在获准的隔离环境用合成数据演练。按上海时间（Asia/Shanghai）统一替换日期和查询范围，采样用已发生的时间，保留 `+08:00`。先查键，已占用就整组换新，记录可能长期保留。每笔只向一个后端提交一次，结果不明先查单，禁止自动重试或换端补写。切端后重新登录。

## 第一块电表

1. 让运维确认已启用观测服务、能耗目标与读取范围。管理员登录能耗管理 → 配置管理。按第 1 节分别新增并保存启用的采样组 `electricity`（电量 / Electricity，排序 10）、表计 `meter-01`（一号表 / Meter 1，可读角色至少保留 admin 并勾选实际查看岗位）和启用的写入登记 `training-collector`。先查同键，已有则核对并沿用。
2. 在表计指标配置选 `meter-01` 和 `electricity`，新增 `energyInterval`，名称「时段电量 / Interval electricity」，空槽 2，物理量 `energy`、时段增量、kWh、小数 1，启用并显示列，顺序 10。先用第 3 节发现 GET 确认该键和 `interval`。无需单价或曲线即可收数。
3. 可信内网免 Bearer，向交接后端发一包。替换为已结束的完整区间，避免和第 3 节同刻。

```http
POST /api/v1/integration/energy/consumption/registered-samples
Content-Type: application/json

{"sourceKey":"training-collector","target":"energy","taskNo":"GUIDE-A-001","observedAt":"2027-01-20T10:15:00+08:00","items":{"electricity":{"meter-01":{"quality":"good","values":{"energyInterval":2.5},"intervalStartAt":"2027-01-20T10:00:00+08:00","intervalEndAt":"2027-01-20T10:15:00+08:00"}}}}
```

4. 核对 HTTP 200，保存回执 `receiptId` 和一条 `recordId`。管理员在数据管理按表、组、采集时刻核对 2.5。403 查能耗写入登记，发现为空查表计和启用指标。普通 PLC 事实、设备观测不会自动转入。
5. 要在曲线概览查看，配置启用曲线组 `guidePower`（时段电量 / Interval electricity，排序 10），选上述组，添加上述表和指标，实线、启用。持统计页面、用量读权及表计范围的用户在能耗统计查 10:00–10:15，完整无重叠应为 2.5 kWh。缺口、跨界或重叠先对区间。瞬时 kW 不能直接累加，用量也不能重复计入累计与增量。
6. 单价另走第 5 节。管理员先在单价项目配置启用 `electric`（电价 / Electricity，CNY/kWh，排序 10）。将价格正文顶层加 `"observedAt":"2027-01-20T10:00:00+08:00"`，与上例同步换到过去且未占用的上海小时，查该日历史。若该小时适用 0.78，手算 2.5 × 0.78 = 1.95 CNY。系统不按同名自动配价或出账。无价格先核对项目启用、小时和单价读权，不能当零。

登录用户看统计需 `monitor.energy` 页面和用量读取权限，看单价需 `auxiliary.price` 页面和价格读取权限。表计可读角色留空数组会让所有登录角色失去该表读取权。

## 1. 按顺序配置

表单字段旁的问号可用鼠标悬停或 Tab 聚焦查看。编辑时仍可查看锁定字段的说明。下表按工作区顺序列出字段。

### 采样组配置

| 字段 | 说明 |
| --- | --- |
| 采样组键 | 固定标识，例如 `natural_gas`。对应采样请求 `items` 下的第一层键。 |
| 中文名称、英文名称 | 各语言下用于识别采样组的名称，例如「天然气」和 Natural Gas。 |
| 排序 | 数字越小，采样组在目录中越靠前。 |
| 启用 | 启用后可用于新配置。停用时已有绑定可保留。 |

### 表计管理

| 字段 | 说明 |
| --- | --- |
| 表计标识 | 定位一块仪表，例如 `natural-gas-01`。采样请求将它放在对应采样组下。 |
| 中文名称、英文名称 | 在各语言的表计列表、选择器和图例中显示。 |
| 可读角色 | 控制哪些角色可读该表及其能耗数据。按岗位授权。配置曲线时需有组内全部表计的访问权限，包括停用曲线绑定的表计。 |

### 表计指标配置

| 字段 | 说明 |
| --- | --- |
| 表计 | 选择提供读数的表计，例如 `argon-01`。 |
| 采样组 | 选择指标所属的组，例如 `argon`。 |
| 指标键 | 写入包中 `values` 的字段名。表计、采样组和指标键三者一起定义指标，须逐字匹配。累计体积可用 `totalVolume`。 |
| 槽位 | 同一表计与采样组内的存储位置，取 1 至 100，各指标使用不同槽位。首次写入后锁定。 |
| 中文名称、英文名称 | 在数据区和选择器展示的指标名，例如「累计氩气用量」和 Cumulative Argon Volume。 |
| 物理量键 | 说明测量的量，例如电量 `energy`、体积 `volume`。参与同图校验。 |
| 计量方式 | 累计读数用连续读数的差计算用量。区间量随样本提供起止时间。瞬时值是采集时刻的读数。 |
| 单位、小数位 | 使用仪表读数的实际单位，例如 `kWh`、`m³`、`Nm³`。小数位控制显示精度。同图启用曲线需要相同单位。 |
| 启用 | 决定是否接收该指标的新样本。 |
| 显示列、列顺序 | 控制数据管理中指标列的可见性及位置，较小的顺序值靠前。 |
| 已确认连续性及换表规则 | 确认累计读数可连续比较，并已经明确清零或换表的处理规则。统计累计用量会检查此设置。 |
| 允许的最大采样间隔（秒） | 限制相邻采样点之间的时间间隔。填 `3600` 表示最多一小时，超限时用量统计标记不完整。 |

### 曲线设置

先填写曲线组与采样组，再选择「添加曲线」。调整采样组时，编辑器清空曲线列表。

| 字段 | 说明 |
| --- | --- |
| 曲线组键 | 图表配置的唯一固定标识，例如 `natural-gas-usage`。 |
| 中文标题、英文标题 | 图表在两种语言中的标题，至少填写一个。 |
| 采样组 | 决定这张图可用的指标范围。需要分开展示不同采样组时，为每组建一张图。 |
| 曲线的表计与指标 | 为每条曲线选本组的表计和数值指标。更换表计后要重选指标。同图启用的曲线使用相同物理量和单位，多表同图还要使用相同的计量方式。 |
| 线型、曲线启用 | 实线或虚线用于区分曲线，曲线启用控制该线是否显示。每组至少配置一条启用曲线。用上移或下移调整图例顺序。 |
| 排序、启用 | 较小排序值的图靠前。启用控制整张图是否出现在概览中。 |

[曲线组接口合同](../../contracts/published/http-api/energy-curve-groups-v2/README.zh-CN.md)

### 写入登记

| 字段 | 说明 |
| --- | --- |
| 来源键 | 调用方的固定标识，对应请求 `sourceKey`，例如 `training-collector`。 |
| 名称 | 在登记列表中区分来源，例如「培训采集器」。 |
| 状态 | 启用时允许此来源调用登记接口，可复用已经启用的来源。 |

### 单价项目配置

| 字段 | 说明 |
| --- | --- |
| 项目键 | 小时单价请求 `items` 下的键，例如 `electric`。 |
| 单位 | 计价单位，例如 `CNY/kWh`，可以留空。项目已有价格时，改成其他非空单位会被拒绝。 |
| 中文名称、英文名称 | 用于单价页面显示，至少填写一种。 |
| 排序 | 较小的值在现价和历史排列中靠前。 |
| 状态 | 外部小时单价写入需要启用的单价项目。 |

## 2. 五图七表

按表中的顺序建图，开启图和全部曲线。所有指标采用累计读数，槽位可各用 1，小数位可设为 2。合成读数可确认连续性并将最大采样间隔设为 `3600` 秒。

| 排序 | 图表中文与英文标题 | 采样组键 | 表计标识（依图例顺序） | 指标键 | 物理量键 | 单位、线型 |
| ---: | --- | --- | --- | --- | --- | --- |
| 0 | 累计电量 / Cumulative Electricity | `electricity` | `meter-01`、`meter-02`、`meter-03` | `totalEnergy` | `energy` | kWh，前两条实线、第三条虚线 |
| 10 | 工业用水 / Industrial Water | `industrial_water` | `water-01` | `totalVolume` | `volume` | m³，实线 |
| 20 | 氢气用量 / Hydrogen Usage | `hydrogen` | `hydrogen-01` | `totalVolume` | `volume` | Nm³，实线 |
| 30 | 氩气用量 / Argon Usage | `argon` | `argon-01` | `totalVolume` | `volume` | Nm³，实线 |
| 40 | 天然气用量 / Natural Gas Usage | `natural_gas` | `natural-gas-01` | `totalVolume` | `volume` | Nm³，实线 |

## 3. 写入和查询

先在受控内网按表计和组查询当前可写指标。使用下方示例的已启用能耗来源，逐表核对 `data.definitions` 中的指标键和计量方式。

`GET /api/v1/integration/energy/consumption/metric-definitions?sourceKey=training-collector&meterId=meter-01&groupKey=electricity`

在受控内网向 `POST /api/v1/integration/energy/consumption/registered-samples` 提交 JSON。登记来源须已启用，接口免 Bearer。样本写入必须提供 `observedAt`。一个批次表示同一来源在同一时刻的读数，允许包含多个采样组和表计。任务号可省略，用于按任务查看用量。

```json
{
  "sourceKey": "training-collector",
  "target": "energy",
  "taskNo": "ENERGY-TRAINING-01",
  "observedAt": "2026-11-30T15:00:00+08:00",
  "items": {
    "electricity": {
      "meter-01": {"quality": "good", "values": {"totalEnergy": 1200}},
      "meter-02": {"quality": "good", "values": {"totalEnergy": 927}},
      "meter-03": {"quality": "good", "values": {"totalEnergy": 553}}
    },
    "industrial_water": {"water-01": {"quality": "good", "values": {"totalVolume": 240}}},
    "hydrogen": {"hydrogen-01": {"quality": "good", "values": {"totalVolume": 640}}},
    "argon": {"argon-01": {"quality": "good", "values": {"totalVolume": 750}}},
    "natural_gas": {"natural-gas-01": {"quality": "good", "values": {"totalVolume": 975}}}
  }
}
```

1. 先登记 `training-collector` 或在请求中代入已启用的测试来源。选用该来源尚未占用的采集时间。提交首包，确认 HTTP 200 和回执里的七条记录。
2. 复制第一包，把时间改为 `2026-11-30T15:30:00+08:00`。按表中图例顺序将七个读数更新为 1235、950、565、244.50、648.50、753.20、986.50，保持指标键不变。确认这包也返回七条记录。
3. 有统计页面、用量读权及图中所有表计访问权的用户打开「能耗统计 → 曲线概览」。留空采集时间看近期采样，或明确选择上海时间 `2026-11-30 15:00:00` 至 `15:30:00`。展开各图状态详情。对以上两包，三块电表用量为 35、23、12 kWh，用水为 4.50 m³，氢气、氩气、天然气分别为 8.50、3.20、11.50 Nm³。结果以边界读数有效、连续性确定、间隔合规为前提。
4. 管理员打开「数据管理」，按表计、采样组及时间查样本和质量。曲线显示的是采集读数，时段用量按统计规则计算。明确时间窗缺少边界读数、读数品质不合格或间隔超限时，查看详情中的不完整原因。

相同来源、采集时刻和规范化请求的重发返回原回执。成功批次占用该时刻后，再交不同内容会返回 409。每包在同一事务提交，任一指标失败会拒绝整包。区间量需要 `intervalStartAt`、`intervalEndAt`，更完整的请求约束详见合同。[登记写入合同](../../contracts/published/http-api/energy-registered-ingest/README.zh-CN.md)

外部读取示例使用受控内网接口。

```http
GET /api/v1/integration/energy/consumption/latest?meterId=argon-01&groupKey=argon
GET /api/v1/integration/energy/consumption/samples?meterId=argon-01&groupKey=argon&from=2026-11-30T15%3A00%3A00%2B08%3A00&to=2026-11-30T15%3A30%3A00%2B08%3A00&page=1&pageSize=20
GET /api/v1/integration/energy/consumption/task-usage?taskNo=ENERGY-TRAINING-01&meterId=argon-01&groupKey=argon&metricKey=totalVolume
```

历史接口含两个时间边界。任务用量按任务样本的范围、连续性和归属计算。同一窗口包含其他任务或未归属样本时，结果可能标记为 `task_boundary`。数值 0 是有效读数，空数组、缺失指标和空值应按相应接口的缺失语义处理。[对外读取合同](../../contracts/published/http-api/energy-public-reads-v1/README.zh-CN.md)

## 4. 排查登记写入 422

发生 `equipment_observation.metric_scope` 时，打开「配置管理 → 表计指标配置」，核对表计是否在当前目录中，并逐项检查表计标识、采样组键、指标键及启用状态。

| 已保存的指标三元组 | 请求片段 | 结果 |
| --- | --- | --- |
| `(argon-01, argon, totalVolume)` | `"argon": {"argon-01": {"values": {"totalVolume": 750}}}` | 匹配 |
| `(argon-01, argon, totalVolume)` | `"argon": {"argon-01": {"values": {"argon-01": 750}}}` | 指标键不匹配，整包拒绝 |

`argon-01` 是此示范的表计标识。曾有测试配置把它同时当成指标键保存，当时应按实际配置匹配请求。变更指标定义时，由有权限的操作者核对历史数据与曲线绑定。修正后重新核对发送方使用的键。[服务端校验](../backend-python/app/equipment_observation/services/energy_registered_ingest.py)

## 5. 维护小时单价

在「能耗单价」查看每个启用项目自己的现价和记录时间。历史以上海小时组织，可筛选某一天。采样读数与项目价格分别维护。

外部调用 `POST /api/v1/integration/energy/pricing/hours`，可只提交需要更新的项目。

```json
{"items":{"electric":{"price":0.78,"remark":"Synthetic electricity price"}}}
```

单价写入省略或传空 `observedAt` 时使用服务器时间。提供时间时应携带时区，且不得晚于当前时刻。调用重复写入同一上海小时和项目时，以最近成功写入为准。同小时未提交的项目和记录元数据保持不变。使用 `GET /api/v1/integration/energy/pricing/current` 查各项目现价，使用 `GET /api/v1/integration/energy/pricing/hours?date=2026-11-30` 查指定自然日，省略 `date` 则查询全部历史并分页。外部单价接口可在受控内网调用，无需 Bearer 或写入登记。[单价接口合同](../../contracts/published/http-api/energy-pricing-integration-v1/README.zh-CN.md)

小时 POST 核对 `data.hourStart` 和 `data.values.electric.price=0.78`。历史 GET 的日期换成该小时所在上海日期，按 `data.items[].hourStart` 找对应行，核对行内 `values.electric.price`。该小时未录电价时可缺少 `electric` 键。现价 GET 在 `data[]` 找 `itemKey=electric`，无适用价格时 `price` 为 null，零价为 0。逐项 `observedAt` 指记录时间，`updatedAt` 指保存时间。补录旧小时不覆盖较新小时的现价。

## 6. 数据表职责

| 表 | 保存内容 |
| --- | --- |
| `energy_sampling_groups`、`energy_meters` | 采样组目录及表计的标识、显示名和可读角色。 |
| `energy_metric_configs` | 表计、采样组、指标键和存储槽位的映射及统计规则。 |
| `energy_curve_group_configs` | 图级采样组与显示设置，以及 `series` 中的逐线表计和指标。 |
| `energy_write_sources`、`energy_ingest_receipts` | 登记来源及批次写入回执。 |
| `energy_consumption_main` | 样本采集时间、质量及按槽位保存的指标值。 |
| `energy_price_items`、`energy_price_hour_meta`、`energy_price_item_hours` | 单价项目目录、小时级元数据及每个项目的小时单价。 |

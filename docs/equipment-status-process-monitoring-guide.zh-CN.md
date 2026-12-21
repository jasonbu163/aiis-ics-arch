# 设备状态、过程监控和能耗操作手册

[English](equipment-status-process-monitoring-guide.md) · [登记观测](../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md) · [登记能耗](../contracts/published/http-api/energy-registered-ingest/README.zh-CN.md)

「能耗管理」下的能耗统计沿用地址 `/monitor/consumption` 和页面授权键 `monitor.energy`。能耗单价沿用地址 `/auxiliary/price` 和页面授权键 `auxiliary.price`。旧直链 `/monitor/energy` 已退出。已有 `monitor.consumption` 的部署须由负责人审查并显式处理，页面权限不会增加 `energy-consumption-read`、表计范围或管理权限。 能耗仍核对私有 profile 的 MySQL 服务和库名，其他模块迁移推进版本时无需随之调整能耗配置。 [清退规格](../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

## 写入登记来源

**旧机器接口已退役。** 停止原有投递，核清未确认回执，分别登记观测与能耗来源，刷新 SMA 或第三方目录，按新合同重新组包。旧事件不自动转换，不要跨合同重放。保留已有数据和回执。

1. 按第 2–3 节配置区域、指标、各目标槽位，以及对应的卡片或曲线。
2. 用管理员账号登录，打开 **设备状态 → 配置管理 → 写入登记**，新增 `sma-demo-1`，填写可选名称并启用。列表支持按标识或名称查找。普通列可拖动表头边界调整宽度，**重置列宽**只恢复当前表。
3. 向 `POST /api/v1/integration/observations` 发送 JSON，`observedAt` 填实际采样时间并携带时区。实时和历史可使用同一来源标识，分两个请求写入。具体请求和响应见合同中的合成向量。
4. 在设备状态或过程监控选择该来源。实时按任务整包替换，要同时显示多个区域就一并发送。历史按包追加，缺少的指标形成缺测。可通过 `GET /api/v1/integration/observations/latest` 获取一条实际保存的指标。
5. 停用后可读已有数据，写入会被拒绝。删除后普通选择和公开查询隐藏来源，管理员可在数据管理中按已删除来源查看保留记录。

[写入登记合同及示例](../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md)

## 1. 准备环境和权限

仅在受控内网的隔离测试环境演练。准备已启用的观测来源 `sma-demo-1`、能耗来源 `meter-demo` 和表计 `obs-demo-meter`。确认可使用测试任务和全局配置键。

## 2. 创建加热区、指标和两路槽位

以 admin 打开 **设备状态 → 配置管理**，在上卡选择配置类别，在下卡点 **新增**，填完点 **保存**。槽位设置默认列出全部已绑定槽位，包含实时、历史和停用项。选择写入目标、采样组或输入关键词后点 **查询**，点 **重置**恢复全部。**重置列宽**只恢复当前表的列宽。

1. **区域配置**。此处的 **指标键** 填区域键 `heatZone1`（`groupKey`）。**类别**选 **温控工艺**，**中文名称／英文名称**填「加热区 1」／「Heating Zone 1」，**排序**填 `10`，打开 **启用**。
2. **指标设置**。新增下表两条，**采样组**下拉选择「加热区 1」，**类别**随区域带出，**类型**选 **数字**，**单位**填 `°C`（可选），**小数位**填 `1`。

   | 指标键 | 中文名称 | 英文名称 |
   | --- | --- | --- |
   | `zone1Actual` | 实际温度 | Actual temperature |
   | `zone1Set` | 设定温度 | Set temperature |

3. **槽位设置**。对下表逐条新增，**采样组**在表单中手填区域键 `heatZone1`，**指标键**下拉选对应名称，每条打开 **启用**。

   | 写入目标 | 采样组 | 槽位 | 指标键 |
   | --- | --- | --- | --- |
   | 实时（`latest`） | `heatZone1` | 1 | `zone1Actual` |
   | 实时（`latest`） | `heatZone1` | 2 | `zone1Set` |
   | 历史（`history`） | `heatZone1` | 1 | `zone1Actual` |
   | 历史（`history`） | `heatZone1` | 2 | `zone1Set` |

每个目标、每个区域独立使用 1–100 号槽。已用槽位的绑定及指标类型、单位等物理含义受保护。只看实时的指标可只建实时槽。修改显示名后，发送方仍使用原有稳定键。

## 3. 配置卡片和曲线

1. **设备状态 → 配置管理 → 卡片设置 → 新增**。**指标键**填卡片键 `heatZone1Card`（`cardKey`），**页面**选 **温控工艺**，**中文标题／英文标题**填「加热区 1 温度」／「Heating Zone 1 Temperature」，**排序**填 `10`，打开 **启用**。点 **添加指标** 两次，选实际温度和设定温度，启用两项并保存。每张卡最多启用 10 项。
2. **过程监控 → 配置管理 → 曲线设置 → 新增**。**指标键**填图框键 `heatingTemperature`（`curveGroupKey`），**类别**选 **温控工艺**（温度类），**中文标题／英文标题**填「加热区温度」／「Heating Zone Temperatures」，**排序**填 `10`，打开 **启用**。点 **添加指标** 加入并启用两条 `°C` 数值指标。分别选择 **线型**，例如实际温度用 **实线**，设定温度用 **虚线**，再保存。旧配置默认显示实线。同一图框使用同类别、同单位的数值指标。卡片、曲线、实时写入和历史留存各有独立配置，画出历史值还需要启用历史槽并收到样本。

## 4. 手动发现、上报和查看

按目标查询。确认 `data.definitions` 中有这两个指标后，将示例时间换为实际采集时间。上报实时数据时，查询和正文统一改为 `latest`。

```http
GET /api/v1/integration/observations/metric-definitions?sourceKey=sma-demo-1&target=history
```

```http
POST /api/v1/integration/observations
Content-Type: application/json

{"sourceKey":"sma-demo-1","target":"history","taskNo":"000042","observedAt":"2026-11-18T10:15:00+08:00","items":{"heatZone1":{"zone1Actual":810.2,"zone1Set":815.0}}}
```

`GET /api/v1/integration/observations/latest/by-taskno/000042?sourceKey=sma-demo-1&target=history`

打开 **设备状态 → 温控工艺**，选择测试来源，在任务下拉选 `000042` 或使用 **跟随最近采样**，点 **查询**。卡片的「实际温度 (°C)」应显示 `810.2`，「设定温度 (°C)」应显示 `815.0`。点击卡片右上方的时钟可展开各项采集时间。缺测项显示「—」，布尔值以中性标签显示 `true` 或 `false`。页面默认每五秒刷新一次。手动 **刷新** 重查已应用的筛选，**恢复默认** 返回初始设备并跟随最近采样。其他卡片入口为 **生产参数、传动工艺、清洗工艺**。

打开 **过程监控 → 温度曲线**。首次进入会在授权来源内找最近可绘制样本，并加载截至该采集时刻的八小时历史。查旧任务时，输入或选择任务号（例如 `000042`），直接点 **查询**。自动填入的时间不限制新任务查询。来源可保留 **全部授权来源**，也可手动限定，标题栏会显示结果来源。手动填写完整的上海时间范围后，优先按该范围查询。清空范围即可重新按任务定位。查询成功后，**刷新** 和 **自动刷新** 均沿用已应用的来源、任务和时间。**恢复默认** 在当前来源范围内重新跟随最近数据。历史横轴使用 `observedAt`，无可绘制样本时只显示原因。其他曲线入口为 **传动监控、清洗监控**。

## 5. 添加第二个区域和检查数据

新建另一个温控区域 `heatZone2`，登记 `zone2Actual`（「2 区实际温度」／「Zone 2 actual temperature」）和 `zone2Set`（「2 区设定温度」／「Zone 2 set temperature」），便于按名称从下拉列表选择。在各自目标下分别使用该区的槽 1、2。按需新建第二张卡，在现有 `heatingTemperature` 图框追加同为 `°C` 的两个指标。下一次发送同一来源和任务的新整包时，在 `items` 同时传 `heatZone1` 和 `heatZone2`，保留仍需显示的实时值。重新查询温度曲线后，用 **选择区域** 勾选单区或多区，也可点 **全选区域**。

| admin 入口 | 筛选、显示和编辑 |
| --- | --- |
| **设备状态 → 数据管理** | 按设备、采样组（填 `heatZone1`）和任务号筛选实时快照。点 **指标列设置**选择显示列和顺序，点 **详情**核对原始采样值，可保存备注。 |
| **过程监控 → 数据管理 → 过程样本** | 同样按设备、采样组和任务号筛选，还可选采集时间范围。用 **指标列设置**选择显示列和顺序，点 **详情**核对采样值，可保存备注和 **异常／已复核** 标记。 |
| **能耗管理 → 数据管理** | 按表计和采样组查询，在 **表计指标配置**设置 **显示列**和 **列顺序**。在列表核对采样值，通过 **详情**保存备注和 **异常／已复核** 标记。 |

这些设置用于显示和标注，界面不提供原始值编辑或删除。

## 6. 配置并上报能耗

1. 打开 **能耗管理 → 配置管理 → 表计指标配置**。默认显示有权访问的所有表计指标。可选表计和采样组或输入关键词后点 **查询**，点 **重置**恢复全部。点 **新增**，在表单选择具体的测试表计，将 **采样组**填为 `electricity`。确认 **采样组**、**指标键** `energyInterval`、**槽位** `1`，双语名称「时段用电量」／「Interval electricity use」，**物理量键** `electricityConsumption`，**计量方式**选 **时段增量**（`interval`），**单位** `kWh`，**小数位** `1`。打开 **启用**和 **显示列**，**列顺序**可设 `10`，保存。连续性和最大采样间隔规则用于累计读数。
2. 查询该表计的指标，确认计量方式为 interval。将示例时间替换为真实采集时间和计量区间，再提交。

```http
GET /api/v1/integration/energy/consumption/metric-definitions?sourceKey=meter-demo&meterId=obs-demo-meter&groupKey=electricity
```

```http
POST /api/v1/integration/energy/consumption/registered-samples
Content-Type: application/json

{"sourceKey":"meter-demo","target":"energy","observedAt":"2026-11-18T10:15:00+08:00","items":{"electricity":{"obs-demo-meter":{"values":{"energyInterval":2.5},"intervalStartAt":"2026-11-18T10:00:00+08:00","intervalEndAt":"2026-11-18T10:15:00+08:00"}}}}
```

3. 在 **能耗管理 → 能耗统计** 选表计、`electricity` 和「时段用电量」，将统计起止设为示例样本的实际完整区间，点 **查询**。区间完整时示例为 **时段用量 2.5 kWh**。到 **能耗管理 → 数据管理**按表计和采样组核对原记录。若区间有缺口、重叠或跨统计边界，查看不完整原因。

**累计读数**（`cumulative`）的用量取起止边界读数之差，需要确认单位、连续性及换表规则，并设置允许的最大采样间隔。缺边界、连续性未知、读数下降或质量异常时，用量不补零。**时段增量**只合计完整覆盖统计区间、互不重叠的合格增量。**瞬时量**（`instantaneous`，如 kW 功率）只看读数或曲线，不能直接求和为用量。只含累计或瞬时指标的包不带区间字段。同一笔消耗避免同时叠加累计计算和区间增量。

## 7. 排查和收尾

- **没有设备／表计选项**。检查人类读取权限、profile 的登记和读范围，以及服务是否已加载。**有选项但无数据**时，再核对启用的指标、卡片或曲线、对应槽位、任务和采集时间范围。检查回执中的 `stale`、`no_history_metrics` 或跳过项。
- 403 检查本域登记是否启用，422 核对参数、指标类型和时间，409 核查同一采集时刻的正文冲突。503 时先核对目标与回执，提交结果未知时按原时间原文重试。保留来源、采集时间和记录编号，清理前确认归属和授权。

## 能耗来源登记

管理员在「能耗管理 → 配置管理 → 写入登记」启用写入来源。配置好各表计的采样组和指标后，使用免 Token POST 提交同一实际采集时刻的一包数据，再通过登录后的数据管理和能耗统计查看。[能耗批量写入合同及样例](../contracts/published/http-api/energy-registered-ingest/README.zh-CN.md)

## 能耗公有查询

在受控内网使用 `GET /api/v1/integration/energy/consumption/latest` 读取各表计和采样组的最新样本，使用 `GET /api/v1/integration/energy/consumption/samples` 按采集时间分页查询。两条 GET 均免 Token，同路径的旧写入 POST 返回 405。[查询参数、回包与接入示例](../contracts/published/http-api/energy-public-reads-v1/README.zh-CN.md)

Task ID: ARCH-ENERGY-014
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r1，交 Development 按 STD 实施表单提示及操作手册
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 能耗配置字段的就地说明与使用手册
Owner: Platform World 能耗管理
Acceptance Chain Reference: .codex/workflows/development-lifecycle-workflow.md
Related Task: ARCH-ENERGY-009, ARCH-ENERGY-010, ARCH-ENERGY-011, ARCH-ENERGY-012, ARCH-ENERGY-013

# ARCH-ENERGY-014 r1 能耗配置提示与操作手册

## 目标与范围

给能耗配置的填写者提供字段旁的即时提示，并交付一份从定义到查询的操作手册。示范用累计电量图放三块电表，工业用水、氢气、氩气、天然气各用一块仪表及一张图。采样组仍是现有的图级数据范围。各气体采用独立采样组，配置独立图。产品仍支持其他满足共轴条件的同组多表场景。[多表配置合同](../../contracts/published/http-api/energy-curve-groups-v2/README.zh-CN.md)

**R01 配置提示。** 覆盖「采样组配置、表计管理、表计指标配置、曲线设置、写入登记、单价项目配置」的新增与编辑弹窗。对现有可填写字段在标题文字右侧放置小型帮助图标，包括表计读权限和曲线明细行的表计、指标、线型与启用开关。提示写明参数的用途，容易填错的字段加一个具体值或后果。保留两栏布局、原始行列顺序、控件尺寸、弹窗宽度、滚动及页脚行为。使用 PW Ant Design Vue 的表单、Tooltip 与反馈规范，悬停和键盘聚焦均可查看，沿用项目的 Escape 行为与焦点恢复。现有标签关联、字段必填标记、输入校验和提交行为沿用现行实现。提示中英文键对称且切换语言即时更新。避免在标题下增加常驻说明行。[PW 界面约定](../../platform-world/frontend-javascript/README.zh-CN.md#pw-界面约定)

**R02 操作手册。** 在 `platform-world/docs/` 交付 `energy-management-guide.zh-CN.md` 与 `energy-management-guide.md`，接入同目录双语索引。覆盖模块入口与数据流、六项配置字段、五图案例、读写合同的常用示例、统计边界、数据查看、单价及常见报错。使用合成值，引用现行合同。独立说明表计标识、采样组键、指标键、物理量键、写入来源键和单价项目键各自的用途。参数语义与弹窗提示一致。附录是供当前配置查阅的初稿。

**R03 422 排查。** 手册纳入登记写入的 `equipment_observation.metric_scope` 案例。通过一个匹配和一个不匹配的 `(meterId, groupKey, metricKey)` 说明差异，解释整包提交与回执重放。问题排查及示例采用现有键，配置修复由有权限的操作者独立处理。

## 实施面与交接

- 前端允许修改 `platform-world/frontend-javascript/src/app/energy/components/` 下的 `EnergySamplingGroups.vue`、`EnergyMeters.vue`、`EnergyAdmin.vue`、`EnergyCurveGroups.vue`、`EnergyWriteSources.vue`、`EnergyPriceItems.vue`，能耗模块两份 locale，以及确有复用收益时增加一个模块内提示组件。相应回归可覆盖 `platform-world/frontend-javascript/tests/module-registry/` 内的能耗表单测试。
- 文档范围为 R02 的两份手册及同目录 `README.md`、`README.zh-CN.md`。按项目流程同步所属任务索引。发布合同、数据库、迁移、接口权限、存量配置和历史样本均在本任务实施面之外。
- Development 读取 `frontend-ui` 与 `i18n-workflow`，沿用仓库 pnpm 工具链。按已批准的静态检查和隔离浏览器范围完成工作，再交 fresh-context Verification。若 Tooltip 与弹窗的标签语义、窄屏折行或 Escape 行为冲突，限于能耗组件修正并复验。回退可撤下仅本任务的界面及文档改动。
- 生产发布、真实 dev 写入、表计配置代填、数据库迁移和服务切换均另行授权。

## 验收

| 编号 | 验收方式 |
| --- | --- |
| AC01 | 六项配置的新增、编辑弹窗都可看到字段右侧提示，覆盖中文与英文，包括表计读权限、曲线行设置以及只读的已锁定键。各弹窗使用至少一条既有配置验证编辑。 |
| AC02 | 浏览器对比改动前后的指标弹窗和曲线编辑器。宽屏的两栏与窄屏的现有布局均保持原布局，无新增行、遮挡或水平溢出。验证长英文标签、键盘聚焦、Esc、鼠标移入移出、必填提示和打开下拉框。 |
| AC03 | 隔离环境用合成配置检查打开、输入、取消及保存，核对请求仍按现行接口发送。运行 `pnpm test:modules`、`pnpm build`、`git diff --check`，记录结果。 |
| AC04 | 从 PW 双语文档索引能找到两份手册，链接有效。以新操作者视角复读六项配置、五图、合成写入、历史与统计查询、单价和 422 排查。按示例可识别三电表的图例顺序、气体单位及每张用量图的来源。 |
| AC05 | 复核 422 排查与当前验证器一致，能从已存的指标键构造正确请求。文档区分示范键与现有键，区分累计体积读数和时段差值，并说明 `observedAt` 在样本写入和单价写入两种接口中的不同要求。 |

## 批准记录

2026-12-14（Asia/Shanghai）起草 r1。

2026-12-14（Asia/Shanghai），Human Owner 明确批准本规格 r1。批准原文为「批准 ARCH-ENERGY-014 r1，按 STD 启动 Development，完成参数 Tooltip 和模块使用手册，保持现有布局和业务逻辑不变。」

## 附录 · 操作手册初稿

### A. 从采样到图表

管理员依次配置采样组、表计、指标、曲线和写入来源。采集方按既有来源登记提交样本。操作者在「数据管理」查原始读数，在「能耗统计」查趋势和时段用量。「能耗单价」单独维护价格项目的现价与历史。

```mermaid
flowchart LR
    G[采样组] --> M[表计指标定义]
    T[表计] --> M
    S[登记来源] --> I[批次写入]
    M --> I
    I --> D[样本与回执]
    M --> C[曲线组与表计绑定]
    D --> V[数据管理与能耗统计]
    C --> V
    P[单价项目] --> H[小时单价]
    H --> U[现价与历史]
```

### B. 填写顺序与字段

1. **配置管理 → 采样组配置。** 采样组键对应请求外层 `items` 的键，例如 `argon`。中英文名称用于各自语言的显示。排序值越小越靠前。启用后可供新增配置选用。历史读取沿用已存在的绑定和权限规则。
2. **表计管理。** 表计标识定位实际仪表，例如 `argon-01`，用作请求 `items.argon` 下的键。中英文名显示在选择器与图例。可读角色控制普通 Web 用户读取该表的权限，按实际岗位授权。
3. **表计指标配置。** 表计、采样组和指标键共同唯一确定数据定义。新增累计指标时填写下表。已保存的表计、采样组和指标键在编辑时锁定，槽位首次使用后也锁定。
4. **曲线设置。** 每张图填写唯一曲线组键、中英文标题、一个采样组、图排序和图启用。先选采样组，再添加曲线。每条曲线选表计、指标和线型，并按需要启用。移动曲线顺序会改变图例排列。跨表同图须在同一采样组内，启用曲线的物理量、单位和计量方式相容。停用整张图或单条线影响展示。
5. **写入登记。** 来源键填写调用方的稳定标识，例如 `energy008-manual`，对应 POST 的 `sourceKey`。名称帮助识别来源，启用开关决定该来源能否通过登记接口写入。已有启用登记可复用。一个包可包含多个采样组。
6. **单价项目配置。** 项目键用在单价 API 的 `items` 中，例如 `electric`。中英文名称用于价格展示，至少填一种。计价单位表示单价的币种与计量单位，例如 `CNY/kWh`，允许留空。排序影响现价及历史的列顺序。只有启用项目能接收外部单价写入。

| 指标字段 | 含义与例子 |
| --- | --- |
| 表计、采样组 | 例如氩气供气表 `argon-01` 与 `argon`。写入和曲线绑定都用这一对键。 |
| 指标键 | 例如新建时采用 `totalVolume`，必须和 POST 的 `values` 键逐字一致。 |
| 槽位 | 表计与采样组内的数值存储位置。同组指标要分配不同槽位。测试每表每组一个指标，可各用 1。 |
| 双语名称 | 例如「累计氩气用量」和 Cumulative Argon Volume，供选择器和数据区显示。 |
| 物理量键 | 描述量纲用途，如体积用 `volume`，累计电量用 `energy`，参与同图校验。 |
| 计量方式 | 累计读数按边界读数差及连续性规则计算用量。区间量带所属区间，瞬时值按采集时刻解释。 |
| 单位、小数位 | 例如 `Nm³` 及 2 位小数。单位应与实际仪表口径一致，小数位用于展示。 |
| 启用 | 决定该指标是否接受新样本。 |
| 显示列、列顺序 | 决定指标是否在数据列表作为列显示及排列位置。 |
| 已确认连续性及换表规则 | 对累计量确认读数连续且清零、换表等情况具备明确处理规则。合成的单调测试读数可以开启。 |
| 允许的最大采样间隔（秒） | 相邻采样的间隔上限。填 `3600` 时 30 分钟的样本符合间隔规则。超限时查看状态详情，读数展示和时段用量判定各按其规则处理。 |

### C. 五图示范配置

在「曲线设置」按以下顺序添加并启用。表计和采样组应先存在，指标须绑定到对应表计与采样组。每条线都启用，并采用累计读数。

| 排序 | 图标题 | 采样组 | 表计 | 新建时建议指标键 | 单位和线型 |
| ---: | --- | --- | --- | --- | --- |
| 0 | 累计电量 / Cumulative Electricity | `electricity` | `meter-01`、`meter-02`、`meter-03` | `totalEnergy` | kWh，前两条实线，第三条虚线 |
| 10 | 工业用水 / Industrial Water | `industrial_water` | `water-01` | `totalVolume` | m³，实线 |
| 20 | 氢气用量 / Hydrogen Usage | `hydrogen` | `hydrogen-01` | `totalVolume` | Nm³，实线 |
| 30 | 氩气用量 / Argon Usage | `argon` | `argon-01` | `totalVolume` | Nm³，实线 |
| 40 | 天然气用量 / Natural Gas Usage | `natural_gas` | `natural-gas-01` | `totalVolume` | Nm³，实线 |

### D. 样本写入与 422 排查

在受控内网的 Swagger Energy 分组打开 `POST /api/v1/integration/energy/registered-samples`。此登记写入接口免 Bearer，必须提供已启用的来源与带时区的采集时间。可选任务号便于按任务查询。以下是复用已登记测试来源、适配已保存氩气指标键的第一包。

```json
{
  "sourceKey": "energy008-manual",
  "target": "energy",
  "taskNo": "ENERGY-012-GAS-TEST",
  "observedAt": "2026-11-30T13:00:00+08:00",
  "items": {
    "hydrogen": {
      "hydrogen-01": {"quality": "good", "values": {"totalVolume": 600.00}}
    },
    "argon": {
      "argon-01": {"quality": "good", "values": {"argon-01": 720.00}}
    }
  }
}
```

第二包把 `observedAt` 改为 `2026-11-30T13:30:00+08:00`，氢气值改为 `612.50`，氩气值改为 `728.60`。两个时间均用于既定 dev 合成测试。成功时每包返回回执及两条样本记录。相同来源、采集时刻和请求内容重发会返回原回执，请求内容不同且该时刻已有成功回执时返回冲突。

`422 equipment_observation.metric_scope` 表示表计超出当前能耗目录范围，或请求中的指标三元组找不到已启用定义。打开「配置管理 → 表计指标配置」，逐条对照表计、采样组、指标键和启用状态。此例的实际定义为 `argon-01 / argon / argon-01`，曲线也绑定该键。`values.totalVolume` 对应另一条指标定义，因此这个包会被拒绝。重发时用上例的 `values["argon-01"]`。若后来在测试环境改用 `totalVolume` 新绑定，则同时核对曲线与发包配置。一个指标不匹配，整个包回滚，氢气记录也不会入库。[当前写入合同](../../contracts/published/http-api/energy-registered-ingest/README.zh-CN.md) · [验证器](../../platform-world/backend-python/app/equipment_observation/services/energy_registered_ingest.py)

### E. 读取、统计与单价

- 「能耗统计」选择曲线概览，清空时间范围可查看各图近期读数。五类曲线各占一行。选上海时间 `2026-11-30 13:00:00` 至 `13:30:00` 并查询，展开两张气体图的状态详情。合成样本连续性已确认且间隔符合规则时，氢气预期用量为 `12.50 Nm³`，氩气为 `8.60 Nm³`。累计读数仍以各曲线的原始量显示。明确时间窗缺少边界读数时，时段用量显示缺失；超采样间隔则查看统计状态。
- 「数据管理」按表计、采样组和采集时间查询，检查读数与质量。外部客户端可在受控内网调用 `GET /api/v1/integration/energy/latest?groupKey=argon&meterId=argon-01`。查询历史用 `GET /api/v1/integration/energy/samples`，提供表计及带偏移的 `from` 和 `to`，可按采样组与页码筛选。用 `task-usage?taskNo=ENERGY-012-GAS-TEST` 可读按任务汇总的结果。[对外读取合同](../../contracts/published/http-api/energy-public-reads-v1/README.zh-CN.md)
- 「能耗单价」显示每个启用项目各自的最新有效单价和记录时间，历史可按上海自然日筛选。外部客户端用 `POST /api/v1/integration/energy/pricing/hours` 提交例如 `{"items":{"electric":{"price":0.78}}}`。省略 `observedAt` 使用服务端当前时间。同一上海小时只更新提交的项目，未提交值及元数据继续保留。用 `GET /api/v1/integration/energy/pricing/current` 查现价，或 `GET /api/v1/integration/energy/pricing/hours?date=2026-11-30` 查示范日历史。项目价格与样本量各自维护。[单价对外合同](../../contracts/published/http-api/energy-pricing-integration-v1/README.zh-CN.md)

### F. 存储与维护索引

| 数据表 | 职责 |
| --- | --- |
| `energy_sampling_groups`、`energy_meters` | 采样组目录及表计标识、名称和读取角色。 |
| `energy_metric_configs` | 表计、采样组、指标与存储槽位的映射及统计规则。 |
| `energy_curve_group_configs` | 图级采样组和展示配置，按 `series` 保存逐线表计和指标。 |
| `energy_write_sources`、`energy_ingest_receipts` | 来源登记与成功写入回执。 |
| `energy_consumption_main` | 每表每组的样本、质量、时间及按槽位保存的指标值。 |
| `energy_price_items`、`energy_price_hour_meta`、`energy_price_item_hours` | 单价项目目录、小时级元数据和逐项目小时价格。 |


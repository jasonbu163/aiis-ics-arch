Task ID: ARCH-ENERGY-008
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 按 STD 实施。真实库迁移和服务切换另行批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 能耗采样携带任务号并按任务查询各表计指标的观测用量
Owner: Core 能耗管理
Acceptance Chain Reference: Human Owner 精确范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-OBS-010、ARCH-ENERGY-003、ARCH-ENERGY-007

# 能耗采样支持 taskNo 与按任务汇总用量 · r1

## 1. 目标与现状

SMA 或其他发送方可以在能耗登记 POST 中为一包样本提供可选的 `taskNo`。样本仍按采集时刻独立保存。SMA、CA 等调用方可按任务号查询每个表计、采样组和指标的观测用量，同时继续使用原有最新值和历史分页 API。

- 能耗观测由 `backend/app/equipment_observation/` 提供。当前登记写入以来源和规范化采集时刻识别一包，事务内保存一份 `energy_ingest_receipts` 回执和每个表计／采样组一行 `energy_consumption_main`。已发布的登记请求和样本表目前均无任务号。旧机器 Bearer v2 写入也保存独立能耗样本。[登记写入合同](../../contracts/published/http-api/energy-registered-ingest-v1/README.zh-CN.md) · [批次实现](../../backend/app/equipment_observation/services/energy_registered_ingest.py) · [样本模型](../../backend/app/equipment_observation/models/records.py)
- 当前公有最新值和历史分页直接读取能耗样本。已有 Web 时间范围统计按指标设置的计量方式、质量、边界与连续性计算。单价模块另有自己的合同。[公有读取合同](../../contracts/published/http-api/energy-public-reads-v1/README.zh-CN.md) · [时间范围统计](../../backend/app/equipment_observation/services/energy_statistics.py) · [单价合同](../../contracts/published/http-api/energy-pricing-v1/README.zh-CN.md)
- 实时／过程的登记 POST 已使用顶层 `taskNo` 和固定的任务号规范化规则。本草案沿用字段、字符串格式及规范化规则。能耗任务号仅保存发送方的声明，允许格式合法但业务系统中不存在的值。能耗读写不连计划／实绩或实时／过程业务表，不增加外键、存在性查验或自动匹配。[实时／过程登记合同](../../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md) · [观测任务号规范化](../../backend/app/equipment_observation/domain.py) · [通用任务号规则](../../backend/app/task/domain.py)

```mermaid
flowchart LR
    A["登记 POST<br/>来源、采集时刻、一表或多表"] --> B["现有样本表<br/>每个表计和采样组各一行"]
    B --> C["现有公有 GET<br/>最新一条和历史分页"]
    D["r1 发送方在整包提供 taskNo"] -.-> A
    B -.-> E["r1 样本行保存可空 task_no"]
    E --> F["r1 按任务查询<br/>分别计算各表计、组和指标的用量"]
```

## 2. 写入与存储

**R01 · 请求。** 继续通过 `POST /api/v1/integration/energy/registered-samples` 提交 UTF-8 JSON。沿用免 Bearer、来源须登记且启用、65,536 字节上限、原时间／质量／指标／数值和区间校验。只增加一个可选顶层 `taskNo`，与 `observedAt` 同层。省略或传 JSON `null` 均表示无任务归属。非 `null` 值复用实时／过程登记的规范化函数，要求原字符串为 ASCII，去首尾空白并转大写后匹配 `[A-Z0-9_.-]{1,50}`。保留前导零，空串、纯空白、非法字符及其他类型为 422 `equipment_observation.invalid_task`。无任务号的旧调用继续有效。能耗仍接受原有样本质量及存储方式，用量读侧的充分性判断不增加写入限制。

一包的所有表计和采样组共用同一任务号。单表与多表使用同一个入口和同一种 `items[meterId][groupKey]` 结构。以下是候选 r1 请求，去掉 `taskNo` 即符合现有请求格式。示例为合成数据。假定 `meter-01/electricity/totalEnergy` 为累计电量，单位 `kWh`，配置确认连续性且最大采样间隔不小于 120 秒。

单表在 11:01 发送累计读数 1000。

```http
POST /api/v1/integration/energy/registered-samples
Content-Type: application/json

{
  "sourceKey": "energy-line-01",
  "target": "energy",
  "taskNo": " task-0042 ",
  "observedAt": "2026-11-27T11:01:00+08:00",
  "items": {
    "meter-01": {
      "electricity": {
        "quality": "good",
        "values": { "totalEnergy": 1000 }
      }
    }
  }
}
```

同一来源在 11:03 用一包上报电表及水表。电表的 `activePower` 为瞬时功率，单位 `kW`。水表的 `intervalWater` 为区间增量，单位 `m³`。

```http
POST /api/v1/integration/energy/registered-samples
Content-Type: application/json

{
  "sourceKey": "energy-line-01",
  "target": "energy",
  "taskNo": "TASK-0042",
  "observedAt": "2026-11-27T11:03:00+08:00",
  "items": {
    "meter-01": {
      "electricity": {
        "quality": "good",
        "values": { "totalEnergy": 1010, "activePower": 0 }
      }
    },
    "meter-02": {
      "water": {
        "quality": "good",
        "intervalStartAt": "2026-11-27T11:01:00+08:00",
        "intervalEndAt": "2026-11-27T11:03:00+08:00",
        "values": { "intervalWater": 2.5 }
      }
    }
  }
}
```

**R02 · 回执与重试。** 继续使用独立能耗来源身份、固定目标 `energy` 和规范化 `observedAt` 确定事件身份。规范任务号进入有归属包的正文摘要。省略或传 `null` 时，摘要仍由与上线前完全相同的规范正文生成，既有摘要、事件键及回执版本无须重写。只改变表示方式（例如等价任务号、时区、数值、键序）会重放同一回执及 `recordId`。同一事件身份新增、移除或更换规范任务号，或更改其他规范正文，仍为 409 `equipment_observation.event_conflict`。同一来源在同一采集时刻只有一次整包写入机会。需要在同一包混合多个任务号的调用场景留待另议。

成功响应继续使用原有 `sourceKey`、`target`、`observedAt`、`outcome`、`receiptId`、`records`。已停用、删除或未登记来源按照现有规则拒绝写入及重放。所有样本与回执仍原子提交，收到提交结果未知的 503 时重试原包。完全相同的重放不产生新样本。其他采集时刻的样本各自追加保留，乱序到达仍按真实 `observedAt` 查询。

**R03 · 结构与存量。** 在 `energy_consumption_main` 增加 `task_no VARCHAR(50) COLLATE utf8mb4_bin NULL`。已有行、旧 Bearer v2 写入和无任务号登记写入的归属均为 SQL `NULL`。不推算或批量回填历史归属。保留原样本主键、能耗回执外键、样本 JSON 槽位、时间、质量和原索引 `ix_energy_sample_meter_time(meter_id, group_key, observed_at, id)`。新增一个非唯一索引 `ix_energy_sample_task_meter_time(task_no, meter_id, group_key, observed_at, id)`，用于任务筛选。任务内的用量按当前 `energy_metric_configs` 的槽位、计量方式、单位和规则计算，无需新增表、每任务最新表或预汇总表。

**R04 · 既有查询兼容。** 继续使用以下两条公有读取合同及原回包字段，无需新参数。历史可读全体匹配的样本，包括旧的无归属数据和带任务号的新行。两条 GET 的样本回包保持原样，任务号仅通过新的精确任务查询使用。

| 公有读取 | 查询行为 |
| --- | --- |
| `GET /api/v1/integration/energy/latest` | `meterId`、`groupKey` 均可选。每个表计／采样组按 `observedAt DESC, id DESC` 选出实际最新的一整条，保留其质量和值。11:03 样本中的 `totalEnergy` 为 1010。 |
| `GET /api/v1/integration/energy/samples` | 必填 `meterId`、`from`、`to`，可选 `groupKey`、`page`、`pageSize`。采集时间范围包含两端，按 `observedAt DESC, id DESC` 分页，默认第一页、每页 20 条且 `pageSize` 范围 1–100。11:01 的 1000 与 11:03 的 1010 均单独返回。 |

同路径的旧机器 `POST /api/v1/integration/energy/samples` 保留 Bearer、输入、回执和历史重放。Web 样本与时间范围统计保留原有登录权限、筛选、计算和回包。

## 3. 公有任务用量 GET 合同（候选）

**R05 · 请求与权限。** `GET /api/v1/integration/energy/task-usage` 必须传 `taskNo` 查询参数，按 R01 的任务号规则规范化。可分别通过 `meterId`、`groupKey`、`metricKey` 过滤，组合时取交集。三个过滤键复用现有能耗标识校验，接受 1–64 个可编码为 UTF-8 的字符，排除首尾空白及 Unicode General Category 为 C 类的字符，按输入原值进行区分大小写的比较。固定路径承载查询，合法的字面任务号 `.`、`..` 在查询参数内可直接表示。本接口按一个任务号读取，返回所有匹配汇总项。[共用标识规范化](../../backend/common/integration/envelope.py)

与既有公有能耗 GET 一样，在受控内网使用，无需 `Authorization`，附带该头不改变结果。数据范围为现有服务目标库内匹配的能耗记录，沿用 `OBSERVATION_ENABLED`、仓库外私有 profile 及现有能耗 MySQL 服务 UUID／库名核验。公有路径无须用户角色、机器生产者或来源登记；原 Web 读范围继续由 Web 接口执行。无关迁移推进全库版本时，实际所需结构兼容即继续服务。OpenAPI 归入 `Energy`，新 GET 明确声明 `security: []`。请求只读，日志沿用现有路径的状态与错误原因，避免新增原始任务号与指标值日志。

```http
GET /api/v1/integration/energy/task-usage?taskNo=TASK-0042&meterId=meter-01&groupKey=electricity&metricKey=totalEnergy
Accept: application/json
```

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "taskNo": "TASK-0042",
    "items": [
      {
        "meterId": "meter-01",
        "groupKey": "electricity",
        "metricKey": "totalEnergy",
        "measurementMode": "cumulative",
        "unit": "kWh",
        "state": "observed",
        "reason": null,
        "amount": 10,
        "from": "2026-11-27T11:01:00.000000+08:00",
        "to": "2026-11-27T11:03:00.000000+08:00",
        "latest": 1010,
        "latestObservedAt": "2026-11-27T11:03:00.000000+08:00"
      }
    ]
  }
}
```

**R06 · 回包。** `items` 按 `meterId`、`groupKey`、`metricKey` 的 UTF-8 升序排列。每个三键组合最多一项，仅列出本任务样本实际出现且可用配置解读的数值指标。定义仍存在的停用指标同样可按存量样本查询。数组可以为空，响应始终原样回显规范任务号。

- `amount` 为 JSON 数字或 `null`。可确定的用量取 `state: "observed"`、`reason: null`，`from` 和 `to` 为该用量对应的实际观测边界。证据不足时取 `state: "incomplete"` 和下节的固定原因；瞬时指标取 `state: "reading"`、`reason: "instantaneous_not_usage"`。`amount` 为 `null` 时两个用量边界也为 `null`。单位未配置时 `unit` 返回 `null`。
- `latest` 是该任务在该表计／采样组最新采集时刻的该指标读数。沿用统计的读数判断，该时刻所有匹配任务的样本都须为 `good`、含该值且同刻值一致；否则 `latest` 和 `latestObservedAt` 均为 `null`。缺测时不从之前时刻补值。用量不可算时仍可返回可确定的最新读数。
- 两种数值均保留合法的零和现有数值精度。时间输出按上海时区、六位小数和 `+08:00`。回包只含上列字段，不带来源、回执、任务表信息、费用或业务结算状态。SMA 固定三个筛选键时返回至多一项，可从 `/data/items/0/amount`、`/data/items/0/latest` 和 `/data/items/0/latestObservedAt` 取值。空数组或数值为 `null` 时按缺测处理。

格式合法但未有归属样本、筛选未命中或无可解读指标时返回 HTTP 200。例如查询 `taskNo=UNSEEN-1` 得到以下完整回包。

```json
{"code":200,"message":"success","data":{"taskNo":"UNSEEN-1","items":[]}}
```

请求缺少 `taskNo` 或过滤键不合法时返回 422 `equipment_observation.invalid_request`。显式任务号格式错误时返回 422 `equipment_observation.invalid_task`。开关关闭、profile 不可用、目标身份不符或读取依赖不可用时返回 503 `equipment_observation.not_ready`。错误使用现有观测信封，`message` 和 `errorCode` 相同。两类响应的例子如下。

```json
{"code":422,"message":"equipment_observation.invalid_task","data":null,"errorCode":"equipment_observation.invalid_task"}
```

```json
{"code":503,"message":"equipment_observation.not_ready","data":null,"errorCode":"equipment_observation.not_ready"}
```

## 4. 按表计、采样组和指标计算

**R07 · 使用现有计量约束。** 以 `(meterId, groupKey, metricKey)` 为单元计算。两个表计的 `kWh`、同表不同组的 `kWh` 也各自返回。调用方可据键和单位选择自己的指标。先按任务号收集事实，再以同一读取视图核对影响该指标的时间边界和冲突。现有按时间查询的统计逻辑继续使用调用方指定的 `from/to`。新接口的计算边界来自已保存的观测，并只覆盖这些边界内能证明的用量。

| 计量方式 | r1 计算规则 |
| --- | --- |
| `cumulative` 累计 | 取本任务在此表计／组的首末采集时刻为边界，须至少有两个不同采集时刻。各匹配任务样本应为 `good` 且有该指标值。沿用已确认连续性、有效正整数 `maxGapSeconds`、同刻值一致、读数不回拨的条件。同刻同值用于计算一个边界，原始行仍分别保留。首末间隔（包括两端）出现同表计／组的其他任务或无归属采样时，返回 `task_boundary`，不跨归属计算差值。连续性证据齐备时用末值减首值，可得真正的 0。 |
| `interval` 区间增量 | 使用本任务包含此指标的样本所载实际区间构成候选边界。沿用区间 `[start, end)` 规则，要求从最早起点到最晚终点连续覆盖、互不重叠，参与区间的样本为 `good` 并具有该数值。一个完整的区间即足以计算。候选范围内带区间但缺该值的本任务样本、缺失或不合法的端点、空隙和重叠均使结果不完整。同表计／组的其他任务或无归属样本含同一指标且实际区间与该范围重叠时，返回 `task_boundary`。仅边界相接可用，沿用现有已存的带符号增量直接相加。 |
| `instantaneous` 瞬时 | 返回按 R06 可确定的 `latest`。用量始终为 `null`。例如瞬时功率 `activePower: 0` 仍是有效读数。 |

累计和区间缺单位使用 `unit_unknown`。累计时刻不足使用 `insufficient_samples`，其他累计缺证据沿用 `continuity_unknown`、`gap_rule_unknown`、`bad_or_missing_sample`、`same_time_conflict`、`sample_gap`、`counter_decreased`。区间缺证据使用 `bad_or_missing_sample`、`interval_overlap`、`interval_gap`，归属冲突统一使用 `task_boundary`。若计算结果无法按原能耗数值合同无损返回，使用 `amount_out_of_range` 和 `amount: null`，该请求内的其他指标仍可返回。汇总不把缺值当零、不把累计回拨视为重新起算、不插值、不做单位转换或跨指标加总。

累计和区间按固定顺序返回首个原因。先检查单位，再检查能否确定候选范围。能确定范围时检查归属冲突。随后先将与候选范围重叠且缺此指标的本任务区间识别为 `bad_or_missing_sample`，其余沿用现有统计规则和检查顺序。累计按采集时刻、记录 ID 升序检查，区间按实际起点、终点、记录 ID 升序检查。成功算出用量后才检查能否按现有数值合同输出。

以 §2 样本为完整输入时，电表返回观测用量 10 kWh 与最新累计读数 1010，水表返回观测用量 2.5 m³，功率返回最新读数 0。若同一电表、同一组在 11:02 还存在另一任务的样本，或有一条无归属的旧合同样本，则电表累计用量为 `null`，最新累计读数仍为 1010。若两次电量读数都为 1000，且时段连续、无跨任务样本，则为 0 kWh。后续或迟到的样本可能改变结果，因此业务调用方应把一次响应当成当前观测快照。

## 5. 拟实施范围、风险及采用

以下范围供精确 r1 批准后实施。本轮写入权限限本文件。

| 面向 | 拟实施文件范围 |
| --- | --- |
| 观测后端 | `backend/app/equipment_observation/models/records.py`、`services/energy_registered_ingest.py`、`api/{routes,write_source_contract,energy_public_read_contract}.py`。在该模块内新增一个任务用量服务；如需提取共用的纯计算，限 `services/energy_statistics.py` 且保持已有统计行为。 |
| 结构 | `backend/alembic/versions/` 新增一条明确的后继迁移。基线从本次静态核对的源码唯一 head `32ab7e787d26` 起核对，实施前复核并行后继。保存旧迁移和既有应用运行入口。 |
| 合同和说明 | `contracts/published/http-api/energy-registered-ingest-v1/` 与 `energy-public-reads-v1/` 的双语 README、OpenAPI 和合成示例，及观测模块双语 README 的对应段落。真实源码结构增加时按根契约更新 `CODE_INDEX.md`。 |
| 验证 | `backend/tests/` 与 `backend/tests_mysql/` 各一份聚焦采样任务用量测试；复用已有登记、公开读和旧 v2 回归。若现有唯一 head 断言直接依赖当前 head，仅在相关迁移测试更新该断言并保留历史前驱覆盖。 |

Development 应应用 `backend-arch`，实际新增源码文件时应用 `code-document-indexer`，使用仓库 `uv`、FastAPI ASGI 和专属隔离 MySQL。保持能耗指标、表计和原访问开关。费用与分时单价、单价存储 JSON 重构、曲线合并显示、现有 Web 页面改动、客户端实现及现场联调留后续。真实或共享库的备份、迁移、服务切换与部署另行取得 Human Owner 对具体目标的批准。

显式 Alembic 在核对目标身份与真实前驱后增加可空列和索引。验证 MySQL 隐式提交后可辨认并安全恢复到完整结构，保留原样本、回执和必需约束。正式采用需先核对目标、容量和索引 DDL 影响，在受控窗口准备可验证备份，先完成新结构和历史对账，再启用该后端版本，最后切换发送方到带任务号的请求及新 GET。日常读取不用全库 revision 白名单。

应用回退时先让新调用方切回旧接口和无归属的**新采集时刻**请求，保留新列、索引、已写任务号与回执。已发送的带任务号原包待兼容版本恢复后再重放，不能去掉任务号后重发同一身份。破坏性结构降级不作为应用回退步骤。有任何非空任务号时迁移必须拒绝丢弃该列。核对热加载的工作树及正式采用时点，防止先加载新模型而目标库尚无新增列。

## 6. 独立验收标准

| 编号 | 可验证结果 |
| --- | --- |
| AC01 升级与历史 | 对有旧登记样本、旧 Bearer v2 样本和旧回执的专属前驱库执行实际 Alembic。对账原 ID、时间、质量、槽位值、回执和标注，新增列的存量值全部为 SQL NULL，已有索引保留，新增索引可按任务筛选。另验证空库全链及并行无关后继，目标 profile 保持原配置。 |
| AC02 正常入口与兼容 | 通过真实 FastAPI 路由免 Bearer 发送 §2 的单表和多表请求。核对一个采集时刻的两表共用同一规范任务号，早晚读数为两行。不存在于计划／实绩的合法任务号写读成功，前导零保留，另覆盖省略、显式 null、错误类型及过长。旧 v2 仍要求机器 Bearer，现有 Web 权限及公有最新／历史输入、排序、分页和字段照旧。 |
| AC03 旧摘要与并发 | 以迁移前经原合同形成的持久回执及原包为夹具。升级后省略与显式 null 均重放原回执并保持原摘要，各 `recordId` 一致。写入新带任务号包后，以等价任务号、表示和乱序键重放无增行；只增、删或改标签返回 409。覆盖同源并发与 503 提交结果未知后重试，核对一包一回执、每表／组一行、整包提交或回滚。 |
| AC04 累计与读数 | 用 §2 样本验得 10 kWh、最新 1010、历史两点。验证两个良好时刻同值返回 0、一个时刻用量未知、同刻相同／冲突读数、回拨、质量非 good、缺值、缺连续性和超长间隔。最新组样本缺字段时不补旧值。另用同组其他／无归属任务阻断累计跨度，再以不同表或组的对照样本证明它们相互独立。对同时缺单位且存在跨归属的累计夹具验证优先返回 `unit_unknown`，与有单位的同类夹具返回 `task_boundary` 对照。 |
| AC05 区间、瞬时及单位 | 验证单个完整区间、两个相接增量求和、空隙、重叠、区间内遗漏指标及其他任务的交叠、相接。瞬时 0 有效且无 amount。验证同键不同表、同表不同组和不同单位各自成项，未配置单位或用量超出可表示范围只影响相应指标。 |
| AC06 公有 GET 合同 | 无 Authorization 与随请求附无效头的结果相同。用 UTF-8 百分号编码筛选 `meterId=电表-01`、`groupKey=电量`、`metricKey=累计电量` 的合成数据，验证筛选、大小写规则、`.` 与 `..`、排序、合法空结果、422 及关闭／错配／实际表不可用的 503。读取前后样本与配置无写入。核对运行时 OpenAPI、发布快照和合成向量，并从实际隔离 HTTP 回包验证 SMA 固定 JSON Pointer 对数字、零、null 和空数组的含义。 |
| AC07 回退和交接 | 在隔离 MySQL 证明含任务归属的结构不可有损降级，模拟结构部分提交后按定义安全完成。旧代码回退保留结构时仍可读历史，旧原包可重放，重新启用新代码后带任务号样本和回执可用。记录命令、环境、源码整合状态与限制，完成聚焦回归和合同链接检查，无真实库或现场动作。 |

## 7. 决策与交接

Human Owner 于 2026-11-27（Asia/Shanghai）授权按 STD 起草规格，并确认逐次采样、最新值与历史查询须保留，能耗任务号仅作独立标记。

提交 Human Owner 审阅的选择包括以下三项。

1. 顶层可选 `taskNo` 作用于整包。省略和 `null` 等价，在原事件身份下改变归属会发生冲突。
2. 公有入口用固定路径和精确任务号参数，按表计／组／指标回包。继续通过原两个公有 GET 读取原始样本及历史分页。
3. 累计按同一表计、同一组的任务首末观测计算，出现其他任务或无归属采样时整个跨度的用量为空。区间只汇总实际连续且可归属的增量。瞬时值仅作为读数。汇总目标是当前观测覆盖，任务完整周期或结算留后续定义。

Human Owner 于 2026-11-27（Asia/Shanghai）批准精确 r1。获批草案的 SHA-256 为 `84416d10dc4e197d1899edbf289f39fb3cc2ef52f4dd84033407e88717144cb3`。批准原话如下。

> 批准 ARCH-ENERGY-008 r1，按 STD 启动 Development。真实库迁移和服务切换另行批准。

由 Development 创建 `tasks.md`，提交精确 Revision、工作树／diff 和隔离自检，再交 fresh-context Verification 验证并记录 `checklist.md`。最终验收由 Human Owner 决定。本次草案及批准记录无临时资源。

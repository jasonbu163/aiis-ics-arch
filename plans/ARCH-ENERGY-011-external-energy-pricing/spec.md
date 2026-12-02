Task ID: ARCH-ENERGY-011
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 按 STD 实施和自检。正式 dev 采用、真实数据库写入、服务切换和调用方实际接入另行批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 能耗单价外部写入、现价与小时历史读取
Owner: Core 能耗管理
Acceptance Chain Reference: Human Owner 精确范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-ENERGY-001、ARCH-ENERGY-007、ARCH-ENERGY-010

# 能耗单价外部接口 · r1

## 1. 目标与现状

SMA 和第三方在可信内网按稳定项目键写入价格、读取各项目现价并按上海自然日查小时历史。三个入口共享 `energy` 模块现有动态单价和存储。Web 继续使用带登录权限的单价接口，现有现价卡按项目展示各自价格和记录时间。外部写入成功后，重新进入「能耗单价」或使用页面「刷新」读取结果。[现有单价合同](../../contracts/published/http-api/energy-pricing-v1/README.zh-CN.md) · [现价卡与刷新](../../frontend-js/src/app/energy/views/price.vue) · [可信内网接入先例](../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)

## 2. 需求与接口合同

| ID | 方法与路径 | 成功时的 `data` |
| --- | --- | --- |
| R01 小时写入 | `POST /api/v1/integration/energy/pricing/hours` | `hourStart`、小时总备注 `remark`、仅含本次提交项目的 `values` |
| R02 各项目现价 | `GET /api/v1/integration/energy/pricing/current` | 已启用项目各自的现价及元数据数组 |
| R03 小时历史 | `GET /api/v1/integration/energy/pricing/hours?date=YYYY-MM-DD` | `items`、`columns`、`total`、`page`、`pageSize` |

**R04 接入与权限。** 三个接口均免 Bearer、免写入登记，依赖部署侧已有的可信内网隔离。调用方只需已配置的单价项目键和请求数据。POST 使用 `application/json`，服务端固定将操作者记为 `integration`，沿用已有关联的单价写入日志。请求字段限于下述单价合同，额外字段如 `sourceKey`、`taskNo` 和 `operator` 由现有输入校验拒绝。Swagger 三个操作归入 `Energy`，用 `Public —` 标记并声明为免认证。现有 `GET /api/v1/energy/pricing/{items,current,hours}` 继续使用 `energy-price-read`，录价 POST 继续使用 `energy-price-manage`，项目新增及维护还需管理员。[权限与响应路由](../../backend/app/energy/api/energy_pricing.py) · [业务事务](../../backend/app/energy/services/async_energy_pricing.py)

**R01 小时写入。** `items` 是非空 `{itemKey: {price, remark?}}` 映射。使用目录中已启用的项目键，项目键区分大小写。`price` 接收 JSON 数字或十进制字符串，范围为 0–999999.9999，最多四位有效小数，超精度拒绝，响应为 JSON 数字。省略 `observedAt` 或传 `null` 时取该请求的一次服务端当前时刻。显式传入时用带偏移的 ISO 时间，允许秒及最多六位小数，按 `Asia/Shanghai` 归入自然小时。金额、时间或结构不合法，或 `items` 为空，均返回 422，未来时刻也属于时间校验错误。项目不存在或已停用时，HTTP 422 分别带 `energy.pricing_item_missing` 或 `energy.pricing_item_disabled`，任一项目失败整个请求回滚。[数据结构](../../backend/app/energy/schemas/energy_pricing.py) · [时间和精度校验](../../backend/app/energy/schemas/energy_price.py)

按 `(hourStart, itemKey)` 更新本次传入的项目。同小时同项目采用最后一次成功写入的价格和记录元数据，其他项目的价格、逐项备注、记录时间、保存时间和操作者保留。整包提交一个事务，同小时并发沿用现有小时锁和项目锁。项目 `remark` 最多 500 字符，省略保留原项目在该小时的备注，`null` 或 `""` 清除。顶层 `remark` 最多 2000 字符，省略保留该小时总备注，显式传值独立更新该公共备注，`null` 或 `""` 清除。重发同一正文可以再次推进保存时间。价格存储沿用 `energy_price_items`、`energy_price_item_hours`、`energy_price_hour_meta`。[小时写入与时段查询](../../backend/app/energy/crud/async_energy_price.py)

**R02 现价与现价卡。** 对每个已启用项目，在 `observedAt` 截至服务端查询时刻的记录中取该项目最新有效小时的值，按项目排序及项目键返回。旧小时补录进入历史，现价仍取已有较新小时。同一次查询的项目可以来自不同小时、具有不同记录时间。结果每项含 `itemKey`、`nameZh`、`nameEn`、`unit`、`price`、`remark`、`observedAt`、`updatedAt`、`operator`。无适用价格时后五项为 `null`，现价卡显示「—」。价格为 0 时返回和显示 0。数据库空单位继续返回 `""`。现价卡取各自 `observedAt` 显示当地记录时间，按现有加载和刷新时机取值。外部 GET 和 Web 通过同一现价查询服务读取。[当前查询](../../backend/app/energy/services/async_energy_pricing.py) · [现价卡](../../frontend-js/src/app/energy/views/price.vue)

**R03 小时历史。** `date` 可省略，省略时按小时倒序分页查所有日期，传入时按严格的 `YYYY-MM-DD` 上海自然日筛选，非法或重复 `date` 返回 422。`page` 从 1 开始，默认 1，`pageSize` 默认 24，范围 1–100。每行包含 `hourStart`、`remark` 和按原始 `itemKey` 索引的 `values`，各值含 `price`、`remark`、`observedAt`、`updatedAt`、`operator`。每小时只返回当时实际保存的项目，缺少某项目键即该小时无该项目记录。`columns` 包含已启用项目及查询范围内有历史的停用项目，独立于分页和空结果。[小时历史与 schema](../../contracts/published/http-api/energy-pricing-v1/README.zh-CN.md)

三条接口成功均为 HTTP 200，沿用 `code`、`message`、`data`、`timestamp` 信封。业务时间 `hourStart` 是上海小时起点，`observedAt` 是逐项记录时间，`updatedAt` 是逐项保存时间。三种业务时间按固定 `+08:00` 输出，信封 `timestamp` 是响应产生时刻的 Unix 毫秒。SMA 读取电价时，可在 `data` 数组按 `itemKey` 选 `electric`，从该对象提取 `price` 和 `observedAt`。[成功信封](../../backend/common/response.py) · [SMA 数组选择](../../automation-world/semantic-mapping-agent/src-tauri/src/domain/http_mapping/mod.rs)

## 3. 隔离用例

配置已启用的 `electric` 和 `industrial_water`，隔离测试的服务端时钟晚于下列单价记录时间。使用 `POST /api/v1/integration/energy/pricing/hours` 发送以下三包，时区都是上海。

```json
{
  "observedAt": "2026-11-30T09:05:00+08:00",
  "items": {
    "electric": {"price": 0.78},
    "industrial_water": {"price": 3.60, "remark": "水价首录"}
  }
}
```

```json
{
  "observedAt": "2026-11-30T09:25:00+08:00",
  "items": {"electric": {"price": 0.82}}
}
```

```json
{
  "observedAt": "2026-11-30T10:10:00+08:00",
  "items": {"electric": {"price": 0.85}}
}
```

| 核对位置 | 期望值 |
| --- | --- |
| 第二包写入响应 | `hourStart` 为 09:00，`values` 只有 `electric` 0.82，记录时间 09:25 |
| `GET /api/v1/integration/energy/pricing/hours?date=2026-11-30` 的 10:00 行 | 电价 0.85，记录时间 10:10，`values` 无水价键 |
| 同日历史的 09:00 行 | 电价 0.82，记录时间 09:25。水价 3.60，记录时间 09:05，原备注和保存时间保留 |
| `GET /api/v1/integration/energy/pricing/current` 和刷新后的两张现价卡 | 电价 0.85，记录时间 10:10。水价 3.60，记录时间 09:05 |

## 4. 获批后的变更范围

| 面 | 允许的文件与职责 |
| --- | --- |
| 后端 | `backend/app/energy/api/energy_pricing.py`、`backend/app/energy/api/routes.py`，按现有模块注册新增三条路由，复用单价 schema、应用服务、精确 JSON 解析及数据库事务 |
| 测试 | `backend/tests/test_energy_price_api.py`、`backend/tests/test_openapi_router_tags.py`、`backend/tests_mysql/test_energy_pricing_mysql.py`，覆盖路由合同、权限及在隔离 MySQL 的实际读写 |
| 合同 | `contracts/published/http-api/energy-pricing-integration-v1/` 下的双语 README、`openapi.json`、合成示例。`contracts/README.md`、`contracts/README.zh-CN.md`、`backend/app/energy/README.md`、`backend/app/energy/README.zh-CN.md` 与根 `CODE_INDEX.md` 增加对应索引或边界说明 |
| 任务记录 | 本任务的 Development `tasks.md`、Verification `checklist.md` 及协调者同步的任务索引 |

本范围以现有表和字段完成，无 Alembic 变更。Web 价格页纳入回归验收，实现限于外部后端入口及其合同。采样登记入口切换由 [ARCH-ENERGY-010](../ARCH-ENERGY-010-registered-ingest-route-cutover/spec.md) 管理。SMA、第三方实际接入配置和价格用量结算另行安排。实施遵循 `backend-arch` 与 `code-document-indexer`，验证使用仓库的 `uv`、声明的隔离数据库和现有前端。

## 5. 验收

| ID | 隔离验收标准 |
| --- | --- |
| AC01 路由、认证与 Swagger | 从未登录调用方访问三条外部操作，成功响应无需 Bearer、登记记录或来源键，POST 操作者为 `integration`。运行时 OpenAPI 和发布快照均为 `Energy`、`Public —`、免认证，恰有本规格三操作。已有 Web 价格 API 仍按原有读、写和管理权限返回成功或拒绝。 |
| AC02 按项、新小时与跨入口可见 | 完成 §3 三包并对照两个 GET 的结果、私有 GET 和页面的刷新结果。读取实际已保存项目，确认同小时写电价保留水价原值及元数据。Web 写入的有效记录通过外部 GET 可读。同小时内两个入口并发写不同项目后，两条记录均可读。较早小时再写电价，历史可见且现价仍来自 10:00 小时。 |
| AC03 校验与原子性 | 将正常项目和不存在或停用项目混合提交，复验两个 GET 及底层记录均无部分更新。覆盖空包、非法金额及精度、非法时刻和未来时刻、无效及重复日期，保留现有错误状态。分别验证顶层、逐项备注的省略和主动清除。 |
| AC04 现价与历史边界 | 核对无记录的启用项目返回 `null`、零价正常显示、空单位呈现一致。查自然日边界、分页、留空日期及查询范围内有记录的停用项目列，保持小时的实际稀疏值。 |
| AC05 交付核对 | 聚焦测试、隔离 MySQL 写读、实际页面卡片回归、OpenAPI 路径与双语合同链接均有可复核结果。记录交付候选和所用隔离环境，实际 dev 采用以另行批准的目标验证为准。 |

## 6. 采用与审批

目标启用前确认三个入口仅从既有可信内网可达。外部调用可改写已有小时单价，接入或回退时先协调发送方停止投递，确认待发送包、已成功请求及含有待确认响应的请求。需要恢复前驱服务时，已提交单价仍由前驱 Web 和小时历史读取。业务更正按核对后的项目和小时进行，数据恢复由 Human Owner 另外批准。

2026-11-30（Asia/Shanghai），Human Owner 确认三条免 Bearer、免登记入口的方向并授权起草 r1。

2026-12-02（Asia/Shanghai），Human Owner 明确批准：「批准 ARCH-ENERGY-011 r1，按 STD 启动 Development。」获批草案的 SHA-256 为 `bcc9990d03e5bf12254ea001fec0e39a43038a7283130efc07ba0c63f1d7b893`。

Development 按 r1 实施、自检并记录 `developer_handoff`，随后由 fresh-context Verification 独立验证，最终验收由 Human Owner 决定。正式 dev 采用、真实数据库写入、服务切换及 SMA 等调用方实际接入分别取得 Human Owner 授权。

无临时资源。

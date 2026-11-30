Task ID: ARCH-ENERGY-007
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 按 STD 实施；真实库迁移和服务切换另行批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 单价项目计价单位可空及已有价格项目清空单位
Owner: Core 能耗管理
Acceptance Chain Reference: 精确范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-ENERGY-001、ARCH-ENERGY-006

# 能耗单价项目计价单位可空及编辑 · r1

## 1. 目标与当前证据

允许管理员在已有价格的单价项目中清空计价单位，并使用中英文名称分别表达需要显示的单位。数据库使用 SQL `NULL` 表示新写入的空单位。单价项目、金额、历史备注和时间继续保留。

2026-11-26 只读核对本机 dev 得到以下事实。

- 数据库迁移版本与源码唯一 Alembic head 均为 `6d2e8c4a1b70`。
- `energy_price_items.unit` 当前为 `VARCHAR(128) NOT NULL`，字符集和排序规则分别为 `utf8mb4`、`utf8mb4_0900_ai_ci`，无显式默认值或列注释。当前四个项目中 SQL `NULL` 与字节长度为零的单位均为零。
- `industrial_water` 的单位当前为 `CNY/m³`，已有一条项目小时价格。价格表当前有一条小时头和一条明细。三张单价表均无触发器。当前仅核对，尚未进行迁移前后对账。
- 已对项目非单位字段、小时头和价格明细的关键字段生成未落盘的只读摘要，用于理解对账范围。真实迁移时重新采集以当时数据为准，不将现场价格、个人信息或数据库身份写入本规格。

现有项目创建允许单位为空字符串。已有价格时，后端拒绝把非空单位改为空，前端保存时发送空字符串。响应模型要求 `unit` 为字符串。 [现有接口合同](../../contracts/published/http-api/energy-pricing-v1/README.zh-CN.md) · [项目保存逻辑](../../backend/app/energy/services/async_energy_pricing.py) · [弹窗](../../frontend-js/src/app/energy/components/EnergyPriceItems.vue)

## 2. 范围与决策

1. 修改 `energy_price_items.unit` 的可空属性，补充显式 Alembic 后继及对应模型、API 输入输出和页面适配。
2. 新增和编辑项目均可将单位留空。对已有价格的项目，清空单位和保留原单位都允许，名称、排序和启停状态仍可按现有合同编辑。
3. 单位作为输入的展示文本，非空时按保存值显示。中英文名称由配置维护，切换语言时选择对应名称；名称缺失的回退沿用现有规则。单位留空时可以在名称里分别填写中英文单位。
4. 本草案保留已有价格项目对不同非空单位的保护，供 Human Owner 审阅。清空后再次输入非空单位也会触发现有的 `energy.pricing_unit_in_use`，包括重新填入清空前相同的文字。需要采用不同的计量或结算基准时新建项目。
5. 用户希望的界面验收以已有价格的 `industrial_water` 合成夹具为例。一次编辑提交中文名 `工业用水（元/m³）`、英文名 `Industrial Water (CNY/m³)` 和空单位。保存后重开、切换语言，现价卡、录价字段和历史列各显示相应名称一次。
6. 本项调整价格项目定义及其显示。`taskNo`、能耗采样、按任务汇总、曲线和分时费用按各自未来任务处理。

## 3. 数据和 API 合同

### 3.1 数据库表示

新后继将 `energy_price_items.unit` 调整为允许 SQL `NULL` 的 `VARCHAR(128)`，保留长度、字符集、排序规则及其余列、主键和表定义。实际目标属性先读取后核对，以免改写既有列属性。当前 dev 的属性见第 1 节。

升级仅把**字节长度为零**的既有空字符串转为 SQL `NULL`。非空单位的存储原值保持不变，包括仅由空白字符组成的旧存储值。新请求按现有输入规则去除首尾空白，处理后为空时保存 `NULL`。不按排序规则的宽松字符串相等比较来确定待转换行。

价格事实继续使用 `energy_price_hour_meta` 和 `energy_price_item_hours`。升级前后逐字段核对以下内容。

- 项目的 `item_key`、中英文名称、`sort_order`、`enabled`。单位仅允许上述零字节空串到 `NULL` 的预期变化。
- 小时头的 `id`、`hour_start`、总 `remark` 和 `updated_at`。
- 小时明细的 `item_key`、`hour_start`、`price DECIMAL(10,4)`、逐项 `remark`、`operator`、`observed_at`、`created_at`、`updated_at`。

### 3.2 输入和输出

下列管理接口沿用登录 Bearer、权限、路径和响应信封。项目读取需要 `energy-price-read`，项目新增或修改需要 `energy-price-manage` 和管理员角色。

| 操作 | r1 输入与持久化行为 | 响应兼容 |
| --- | --- | --- |
| `POST /api/v1/energy/pricing/items` | `unit` 省略、`null`、空字符串或去首尾空白后为空，存 SQL `NULL`；非空文本按现有长度及 trim 规则保存 | `data.unit` 返回字符串。数据库为空时返回 `""` |
| `PATCH /api/v1/energy/pricing/items/{itemKey}` | 省略 `unit` 保留当前数据库值。显式 `null`、空字符串或 trim 后为空时存 `NULL`。允许已有价格项目清空单位 | `data.unit` 仍为字符串。SQL `NULL` 返回 `""` |
| `GET /api/v1/energy/pricing/items` | 返回项目定义，包括停用项目 | 每项 `unit` 仍为字符串，SQL `NULL` 返回 `""` |
| `GET /api/v1/energy/pricing/current` | 返回启用项目各自最近适用的现价 | 每项 `unit` 仍为字符串，SQL `NULL` 返回 `""` |
| `GET /api/v1/energy/pricing/hours` | 延续日期、分页、列集合和历史值语义 | `columns` 各项 `unit` 仍为字符串，SQL `NULL` 返回 `""` |
| `POST /api/v1/energy/pricing/hours` | 沿用同小时部分提交、其他项目不变及金额精度 | 沿用现有小时结果 |

对已有价格的项目，PATCH `unit` 的非空值若与当前存储文本不同，按现有错误合同返回 `422` 和 `energy.pricing_unit_in_use`。本次允许清空，允许重复提交当前相同的非空值。清空后的当前值是 `NULL`，再次提交任何非空单位属于不同值。对尚无价格的项目，沿用允许调整单位的行为。使用现有项目行锁与录价事务保证并发下的结果一致。

例如一次更新已有价格的工业用水项目可发送以下内容。

```http
PATCH /api/v1/energy/pricing/items/industrial_water
Authorization: Bearer <登录令牌>
Content-Type: application/json

{
  "nameZh": "工业用水（元/m³）",
  "nameEn": "Industrial Water (CNY/m³)",
  "unit": null
}
```

保存后数据库 `unit` 为 SQL `NULL`，成功响应 `data` 中的 `unit` 为 `""`。旧客户端继续收到字符串，已传空字符串的客户端也可以清空已有价格项目。其他字段省略时保留原值。项目键和小时价格记录不因编辑改变。

输入 OpenAPI 描述新增和修改时均允许 `unit: string | null`。各项目、现价和历史列响应中的 `unit` 保持字符串，空值用 `""`。同步核对发布的 OpenAPI 与运行中的 schema。输入 trim、项目键、名称至少填一种语言、金额、日期、权限和错误信封的既有合同保持。

## 4. 页面交互

- 复用现有「配置管理 → 单价项目配置」新增／编辑弹窗。单位为空可以保存，已有价格项目清空单位与编辑中英文名称可在一次保存中完成。重开时单位输入框为空。
- 配置列表中的空单位清晰显示为空值。旧响应字符串与容错处理的空值均不能导致搜索、`.trim()` 或表单重开报错。
- 现价卡、录价弹窗、历史列与价格详情按当前语言使用名称。单位为空时没有额外单位或空括号；非空单位原样显示。金额、无价格状态、停用／启用项目的现有行为继续工作。
- 调整原先声称已有价格项目完全无法改单位的中英文提示。针对仍受保护的非空变更，错误提示应准确说明规则。新增和修改的可见文案进入现有中英文 locale。
- 按项目弹窗基线使用现有组件。验证 `1440 × 900` 和 `1024 × 768` 下浅色、深色主题的标题、正文、页脚与可滚动性，点击遮罩按现有取消行为关闭且不提交。

## 5. 迁移和采用方案

新建一条 Alembic 后继，前驱为 `6d2e8c4a1b70`。开发开始前再核对当前源码 head，若已有并发后继，先提交修订方案。不得改写既有 revision。结构变更与零字节空串归一遵守第 3 节，日常价格读写按自身业务依赖工作。

隔离 MySQL 验证有数据的前驱升级和空库全链升级。迁移实施应考虑 MySQL DDL 的隐式提交。中断后先核对 revision、实际列属性、零字节空串与价格事实，针对可识别阶段安全恢复或重跑；不能仅凭 revision 判断 DDL 已全部完成，也不能手工改写 Alembic 版本来跳过检查。

本次后继的降级方案为先在受控窗口将 SQL `NULL` 归一为空字符串，再恢复 `NOT NULL`。空值的物理表示会变化，界面及 v1 接口均仍表示为空。降级不得覆盖新录入的金额、备注或时间。继续回退到更早历史版本应另行评估其自身边界。

将来实际采用先核对目标身份、前驱和数据，备份并验证备份。迁移前暂停或排空旧版价格读取与写入，完成升级、按第 3 节逐字段对账后切换到已验证的新服务，再回归项目列表、现价与小时历史。旧后端的响应模型要求字符串，直接读取新出现的 SQL `NULL` 可能发生响应校验错误，不能让旧服务在单位已可为 `NULL` 时继续处理价格请求。

起草阶段授权限于只读核对和本规格起草。精确 r1 已获批准进入 Development。真实或共享数据库的备份、迁移、服务暂停与切换另行按具体目标获得批准。

## 6. 拟实施文件范围

精确 r1 获批后，Development 在以下文件内完成所需的最小修改。

| 用途 | 允许修改的文件 |
| --- | --- |
| 数据库结构 | `backend/alembic/versions/` 新增一条以 nullable pricing item unit 为意图的后继 migration；`backend/app/energy/models/energy_pricing.py` |
| 单价合同及服务 | `backend/app/energy/schemas/energy_pricing.py`、`backend/app/energy/services/async_energy_pricing.py`，必要时 `backend/app/energy/api/energy_pricing.py` |
| 单价界面 | `frontend-js/src/app/energy/components/EnergyPriceItems.vue`、`frontend-js/src/app/energy/views/price.vue`、`frontend-js/src/app/energy/components/energyPricing.js`、`frontend-js/src/app/energy/locales/zh-CN.json`、`frontend-js/src/app/energy/locales/en-US.json` |
| 契约和模块说明 | `contracts/published/http-api/energy-pricing-v1/README.md`、`README.zh-CN.md`、`openapi.json`、`examples/item.json`；`backend/app/energy/README.md`、`README.zh-CN.md` |
| 验证 | `backend/tests/test_energy_price_api.py`、`backend/tests/test_energy_price_service.py`、`backend/tests/test_energy_price_migration.py`、`backend/tests/test_core_migration_baseline.py`、`backend/tests_mysql/test_energy_pricing_mysql.py`、`frontend-js/tests/module-registry/price-page.test.mjs`，以及最多一个聚焦新增编辑弹窗的前端测试文件 `frontend-js/tests/module-registry/energy-price-items.test.mjs` |
| 实施记录与索引 | 本任务 `tasks.md` 由 Development 创建；如源码结构实际变化需要，更新 `CODE_INDEX.md`。角色交接后的状态索引由协调者按现有规则同步 |

Development 在上述允许触达的文件范围内实施最小改动。历史 Alembic、用户当前数据、其他业务模块和现有工作树改动均应保留。若实施确需触及其他文件或实质扩大范围，先交 PM 修订规格。

Development 应应用 `backend-arch`、`frontend-ui` 和 `i18n-workflow`；如新增或改变源码结构，按 `code-document-indexer` 核对。前后端继续使用仓库现有 `uv` / `pnpm` 环境。

## 7. 隔离验收标准

| 编号 | 可验证结果 |
| --- | --- |
| AC01 升级及对账 | 专用隔离 MySQL 的 `6d2e8c4a1b70` 前驱含非空单位、零字节空串及含空格的非零字节单位。升级后结构可空，仅零字节空串成为 SQL `NULL`。按第 3 节逐字段对账项目及价格事实，其他项目和数据不变。空库完整迁移链到新 head 成功。 |
| AC02 新建和修改 | POST 分别以省略、`null`、`""` 和空白输入创建，数据库均为 `NULL`；非空单位按原规则保存。PATCH 分别覆盖省略保持、显式 `null` 清空和空字符串清空，包含已有历史价格项目。重复当前非空单位成功，不同非空单位及清空后填非空按第 3.2 节保护。 |
| AC03 合同兼容 | 通过真实 ASGI 路由验证 items 创建、修改、列表、current 和 hours columns 的 `unit` 始终是字符串，SQL `NULL` 返回 `""`。验证输入 OpenAPI 可传 null、响应仍为 string，既有 Bearer、角色、错误、分页及项目键合同保持。 |
| AC04 页面闭环 | 从正常登录入口操作已有价格的工业用水夹具，一次保存两个示例名称和空单位。重开确认空单位，中英文切换后检查现价卡、录价字段、历史列和价格详情，名称里的单位只出现一次。检查其他已启用项目和单位非空项目。按第 4 节覆盖尺寸、主题和遮罩行为。 |
| AC05 历史与并发 | 编辑前后核对原有价格明细与小时头的金额、备注、操作人、时刻和项目键。相同小时的其他项目无变化。隔离环境测试清空单位与写同一项目价格的并发，最终状态符合事务顺序并保留已提交价格。 |
| AC06 中断及降级 | 隔离 MySQL 模拟修改列属性和转换空值之间的中断。核对实际结构和数据后按设计恢复，完成版本升级与对账。含新录价格及 SQL `NULL` 的后继按第 5 节降级到前驱，空单位可读，所有价格事实保留。 |
| AC07 交接 | Development 记录实际命令、结果和隔离环境，构建并核对 OpenAPI 和文档链接，交出正式源码整合状态。fresh-context Verification 独立验证候选。真实库采用、手动试录和 Human Owner 最终验收按相应授权记录。 |

## 8. 决策及交接记录

| 日期 | 记录 |
| --- | --- |
| 2026-11-26（Asia/Shanghai） | Human Owner 批准按 STD 起草单位可空及已有价格项目编辑规格。当时授权限于只读核对和规格起草。 |
| 2026-11-26（Asia/Shanghai） | PM 起草 `ARCH-ENERGY-007 r1`。响应保持 string 空值，以及已有价格项目清空后非空单位受保护，均列入草案供 Human Owner 审阅。 |
| 2026-11-26（Asia/Shanghai） | Human Owner 明确批准 `ARCH-ENERGY-007 r1`，按 STD 启动 Development。真实库迁移和服务切换另行批准。获批前草案 SHA-256 为 `c5c43008d7d1c0c052627938e1736a243aa6eb1c9eb98c7db5151b4d9a8697b0`。 |

Human Owner 已用以下指令批准精确 r1。

> 批准 ARCH-ENERGY-007 r1，按 STD 启动 Development。真实库迁移和服务切换另行批准。

本阶段无临时资源。

Task ID: ARCH-ENERGY-009
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 按 STD 实施。真实库迁移和服务切换另行批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 能耗采样组目录和组优先登记写入
Owner: Core 能耗管理
Acceptance Chain Reference: Human Owner 精确范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-OBS-010、ARCH-ENERGY-002、ARCH-ENERGY-005、ARCH-ENERGY-008

# 能耗采样组配置与组优先写入 · r1

## 1. 目标与现状

管理员可在「能耗管理 → 配置管理 → 采样组配置」维护同一采样组的中英文名称、排序和启用状态。例如 `electricity` 可以由 `meter-01`、`meter-02`、`meter-03` 的指标共同引用。采集方可在现有登记写入之外选择组优先的 POST，把三块表放在同一个 `electricity` 键下。

- 当前采样组键随表计指标配置、能耗样本和曲线组配置保存。「表计指标配置」新增时由管理员录入组键，「曲线设置」从所选表计的指标提取组键。设备状态已有独立采样组配置，本页参照其操作方式与能耗现有表格组件。[数据模型](../../backend/app/equipment_observation/models/records.py) · [表计指标配置](../../frontend-js/src/app/energy/components/EnergyAdmin.vue) · [曲线设置](../../frontend-js/src/app/energy/components/EnergyCurveGroups.vue) · [设备状态配置管理](../../frontend-js/src/app/equipment/views/observations/admin.vue)
- 已发布登记 POST 使用 `items[meterId][groupKey]`。一次请求提交一份回执及每个表计／采样组一条读数。登记来源与较早的机器 Bearer 写入各有身份空间。[登记写入 v1](../../contracts/published/http-api/energy-registered-ingest-v1/README.zh-CN.md) · [幂等事务](../../backend/app/equipment_observation/services/energy_registered_ingest.py)
- 本任务使用 STD，因为增加持久配置表、历史键回填和对外写入合同。规格中的接口、启停和迁移规则是供本次审批的候选决定。

## 2. 采样组目录与管理接口

**R01 · 数据模型。** 新增 InnoDB、`utf8mb4` 表 `energy_sampling_groups`。一行对应一个可跨表计复用的采样组。

| 列 | 约束与语义 |
| --- | --- |
| `group_key` | `VARCHAR(64) COLLATE utf8mb4_bin`，主键。创建后固定，以原始键精确匹配。 |
| `name_zh`、`name_en` | `VARCHAR(128) NOT NULL`。中英文各提交一个去除首尾空白后的非空名称。 |
| `sort_order` | `BIGINT NOT NULL DEFAULT 0`，API 接受 `-9007199254740991` 到 `9007199254740991` 的整数。越小越靠前，相同时按组键 UTF-8 字节序。 |
| `enabled` | `BOOLEAN NOT NULL DEFAULT TRUE`，API 接受 JSON 布尔值。 |

沿用观测标识校验。组键是 1–64 个可编码 UTF-8 的字符，排除首尾空白及 Unicode 通用类别为 C 的字符，保留大小写和字面内容。允许原合同接纳的 `.`、`..`、`/`、百分号和非 ASCII 键。`energy_metric_configs` 继续用 `(meter_id, group_key, metric_key)` 表达成员和指标槽位。现有样本和曲线保留自己的键及索引，目录引用由配置服务校验。本次只加目录表，不引入表计关系表、跨域外键或单价绑定。[标识校验](../../backend/common/integration/envelope.py) · [曲线组模型](../../backend/app/equipment_observation/models/energy_curve_group.py)

**R02 · 管理 API。** 由已登录管理员使用用户 Bearer，在 Swagger 的 `Energy` 下提供下表端点。路径相对 `/api/v1`。检查现有能耗目标库身份和实际结构依赖。目录是管理员共享配置，已有表计范围仍应用于指标、曲线和数据接口。

| 方法与路径 | 请求与结果 |
| --- | --- |
| `GET /energy/sampling-groups` | 读取所有目录项，包含停用项，按 `sortOrder` 后接 `groupKey` 排序。空库返回空数组。 |
| `POST /energy/sampling-groups` | 接受 `groupKey`、`nameZh`、`nameEn`，可省略 `sortOrder`、`enabled` 以采用默认值。返回创建后的完整目录项。 |
| `PATCH /energy/sampling-groups?groupKey=...` | 查询参数为精确 UTF-8 编码组键。正文可部分更新 `nameZh`、`nameEn`、`sortOrder`、`enabled`，至少传一项。省略的字段保留，显式 `null`、正文带 `groupKey` 或未知字段返回 422。返回保存后的完整目录项。 |

成功为 HTTP 200，沿用 `{code,message,data}`，`data` 的对象字段为 `groupKey,nameZh,nameEn,sortOrder,enabled`。沿用观测错误信封。未认证 401 `equipment_observation.unauthenticated`，非管理员 403 `equipment_observation.forbidden`，目标不存在 404 `equipment_observation.not_found`，重键 409 `equipment_observation.configuration_conflict`，非法字段 422 `equipment_observation.invalid_request`，目标不可用 503 依现有 `not_ready`／`commit_unknown` 区分。通过 HTTP 查询参数一次性编码组键，使 `.`、`..`、`%2e` 和含 `/` 的键均能定位原行。管理端点以启停维护目录，物理删除、重命名组键和批量重绑定留待单独讨论。

**R03 · 启停和配置引用。** 启用目录项可用于新增表计指标、建立曲线组和切换既有曲线组的表计／采样组组合。上述操作在同一事务内校验目录项存在且启用，失败返回 422 `equipment_observation.sampling_group_unavailable`，既有表计权限、曲线及指标校验继续执行。并发停用与新增引用按提交顺序有确定结果。已保存的指标与曲线可按原范围读取和编辑，包括原组合的曲线编辑；独立的指标、曲线和写入来源启停继续按现有合同工作。目录停用只约束新建配置引用。原已配置指标的采样、重试、统计、历史查询和任务查询继续可用。

**R04 · 配置页。** 「能耗管理 → 配置管理」的上卡切换器按「采样组配置 → 表计管理 → 表计指标配置 → 曲线设置 → 写入登记 → 单价项目配置」排列。首次进入、刷新页面或离开后重新进入时，默认选中并展示首项「采样组配置」。切换各项时展示对应配置内容。窄屏按相同顺序从左到右、从上到下换行。

采样组配置沿用 `BaseCard`、`ActionButton`、公共列宽工具和紧凑弹窗。表格显示组键、中文名、英文名、排序和状态，支持关键词查询及重置，操作列固定居右，新增和编辑弹窗提供中英文名、排序、开关，编辑时组键只读。表格能容纳已停用项，保存错误就地提示，遮罩／取消丢弃未保存编辑。名称和状态文案用中英 i18n。

「表计指标配置」用目录选择创建时的组键，配置列表仍可查询停用组的原行。「曲线设置」的新引用选项是选定表计已有指标的组与启用目录的交集，编辑原范围时保留停用的原选项。两处配置标签按界面语言显示 `名称（组键）`，遇到目录加载失败提示重试，原分组标识仍可用于核对。指标编辑的原键继续只读。统计、数据管理及公有 GET 保留当前查询、无筛选行为与回包。组目录的排序应用于本页和其引用下拉。[能耗配置入口](../../frontend-js/src/app/energy/views/admin.vue) · [前端设计](../../frontend-js/DESIGN.zh-CN.md)

## 3. 登记写入合同

**R05 · 两条固定入口。** 发送方用标准 `Content-Type: application/json`、UTF-8 JSON，在获准的内网按所用版本选择路径。两条入口均沿用启用来源登记（`sourceKey`）、目标库和现有网络部署边界。发送方无需 Bearer。保留另外的旧机器 Bearer POST `/api/v1/integration/energy/samples` 及其认证。

| API | `items` 层级 |
| --- | --- |
| 现行 `POST /api/v1/integration/energy/registered-samples` | `items[meterId][groupKey]` |
| 新增 `POST /api/v1/integration/energy/registered-samples/v2` | `items[groupKey][meterId]` |

两个版本保留 `sourceKey`、`target: "energy"`、`observedAt`、可选 `taskNo` 和 `items`。叶子仍是 `values` 及原有的质量和区间字段。严格 JSON、65,536 字节上限、重复键拒绝、名称精确匹配、数字精度、空 `items` 或空子映射拒绝、质量默认 `unknown`、区间校验及时区转换与 v1 一致。每个发送方一次采集仍只提交一包，包中可同时包含多个采样组；同一来源同一采集时刻先发 `electricity` 再单独发 `industrial_water`，第二包按正文不一致返回 409。以下为隔离示例，先按这些键配置表计与指标。

```json
{
  "sourceKey": "energy008-manual",
  "target": "energy",
  "taskNo": "ENERGY-ACCEPT-20261128",
  "observedAt": "2026-11-28T08:00:00+08:00",
  "items": {
    "electricity": {
      "meter-01": {"quality": "good", "values": {"totalEnergy": 1300}},
      "meter-02": {"quality": "good", "values": {"totalEnergy": 820}},
      "meter-03": {"quality": "good", "values": {"totalEnergy": 480}}
    },
    "industrial_water": {"water-01": {"quality": "good", "values": {"totalVolume": 217}}},
    "hydrogen": {"hydrogen-01": {"quality": "good", "values": {"totalVolume": 512}}},
    "argon": {"argon-01": {"quality": "good", "values": {"totalVolume": 705}}},
    "natural_gas": {"natural-gas-01": {"quality": "good", "values": {"totalVolume": 940}}}
  }
}
```

**R06 · 共用既有回执和样本事务。** 按路由解释请求。v2 将严格解析的映射转换到 v1 的规范正文，再执行同一套验证、排序、摘要和事务逻辑。存储身份继续由能耗写入登记内部身份、`target="energy"` 和事件键 `energyreg1_` 加规范化 `observedAt` 组成。摘要仍为原规范字节的 SHA-256，省略 `taskNo` 或 `null` 时保持原摘要，有归属时包含原规范任务号。两个路径写入相同的回执 `contract_version=aiis.energy-registered/v1`、`result_version=r1`。回执版本描述共同的存储合同，`/v2` 标识组优先的 HTTP 组织形式。

- 同身份、同规范正文在同一路径或跨路径重试时，返回原 `receiptId` 及 `records[]` 的原 `recordId`，也适用于升级前 v1 回执。记录顺序仍为表计键、组键的 UTF-8 字节序。响应保留 `sourceKey`、`target`、上海时间 `observedAt`、`outcome`、`receiptId` 和每条记录的 `meterId`、`groupKey`、`recordId`。同一身份更改规范读数、组／表覆盖、质量、区间或规范任务归属返回 409 `equipment_observation.event_conflict`。
- 首次提交使用原 `energy_metric_configs` 校验实际表计、组、指标与槽位。某一项失败，整包回滚。新包仍在同一事务内保存一份 `energy_ingest_receipts` 和每表／组一行 `energy_consumption_main`，`local_values`、区间、质量与 `task_no` 沿用原格式。来源停用／删除时，按既有规则连同重试返回 403 `equipment_observation.source_not_enabled`。允许原包在提交结果未知时重发，维持已有同包并发、重试和不同来源隔离。
- 新版 Swagger 归入 `Energy`，请求 schema 和示例按组优先定义，显示免 Bearer 和原回包。相同错误条件与现有路径使用相同 HTTP 状态和 `equipment_observation.*` 错误键，含 403、409、413、415、422 和 503。沿用登记日志的结果码和样本条数，避免记录正文、任务号或指标值。发布目录为 `contracts/published/http-api/energy-registered-ingest-v2/`，附双语说明、OpenAPI 及可对照的合成请求／响应。[现有 HTTP 路由](../../backend/app/equipment_observation/api/routes.py) · [登记规则](../../contracts/published/http-api/energy-registered-ingest-v1/README.zh-CN.md)

## 4. 迁移、采用和回退

**R07 · 后继 Alembic。** 源码唯一 head 当前为 `b5a134be681f`，拟新增一条后继，Development 写入前复核有无并行迁移。以下为隔离验证和未来实际采用的顺序。

1. 在线核对 MySQL、非系统库、显式 `ENERGY_SAMPLING_GROUP_EXPECTED_SCHEMA`、`ENERGY_SAMPLING_GROUP_EXPECTED_SERVER_UUID`、精确前驱 revision 和相关表的实际结构。实际采用前另行确认目标、维护窗口、容量、备份及可恢复性。旧版本的业务配置和相关事实写入须在迁移回填期间停止，避免读取组键后新增遗漏。
2. 从 `energy_metric_configs.group_key`、`energy_consumption_main.group_key` 和 `energy_curve_group_configs.group_key` 取并集，含仅历史或仅曲线引用的键。按精确 UTF-8 键去重及校验，不归并大小写、改写键或按名推断类型。若前驱出现无法按现合同保留的异常键、无法确认的结构或冲突，停止并报告，避免静默丢弃。评估已有样本表的扫描量，在实际采用前记录用时预期。
3. 创建目录表，为每个已有键写一行，`name_zh = name_en = group_key`、`sort_order=0`、`enabled=true`。管理员可再设置名称，例如 `electricity` 对应「电力 / Electricity」。空库目录为空。迁移仅写新增表。MySQL DDL 已提交但回填尚未完成时，复核精确表定义和存量行，在仍是前驱时安全补齐缺失回填；遇到不可解释的行或结构停止。保留已写目录行，避免 `REPLACE` 覆盖任何配置。核对目录覆盖与旧表的行数和关键字段后再启用新版。
4. 真实采用时在目标环境核对管理员配置、v1 与新版 Swagger，先保全在途消息再显式切换各调用方。日常服务仍以实际表依赖和配置的库身份运行，不以全库 Alembic revision 作为请求门禁。原 v1 与历史读路径无需依赖目录表的状态。

应用回退时，调用方可将组优先原包无损换序为 v1，在原来源、原采集时刻和原任务归属下重试。保留目录、样本和回执，Alembic downgrade 拒绝删除目录。回退期间若旧程序新增了组键，恢复新版前对账并经采用流程补录缺失目录项。应用、现场部署、真实数据库迁移与服务切换均由 Human Owner 另行批准。需在可能热加载的正式 dev 上交付时，先使用隔离验证候选，避免把未迁移的 dev 进程切到新版。

## 5. 获批后拟实施的文件范围

| 面向 | 拟写入范围 |
| --- | --- |
| 后端 | `backend/app/equipment_observation/models/__init__.py` 及新增 `models/energy_sampling_group.py`、`services/energy_sampling_groups.py`、`api/energy_sampling_group_contract.py`；现行 `services/{configuration,async_energy_curve_groups,energy_registered_ingest}.py`、`api/{routes,write_source_contract}.py` 中本规格需要的能耗路径和校验。复用已装配的 module registry。 |
| Alembic | 在 `backend/alembic/versions/` 增加一条 `energy_sampling_groups` 后继迁移。现有迁移历史保持原样。 |
| 前端 | `frontend-js/src/app/energy/` 中 `views/admin.vue`、`components/{EnergySamplingGroups,EnergyAdmin,EnergyCurveGroups}.vue`、`api/observations.js`、中英 locale。共享表格和弹窗组件供复用。 |
| 合同与文档 | 新 `contracts/published/http-api/energy-registered-ingest-v2/` 的双语 README、OpenAPI、合成样例，`contracts/README*`、`backend/app/equipment_observation/README*` 和 `frontend-js/README*` 对应说明。已有 v1 工件按原合同继续发布。新增源码结构按根规则同步 `CODE_INDEX.md`。协调者按角色职责维护任务索引。 |
| 验证 | `backend/tests/`、`backend/tests_mysql/` 各新增一份聚焦测试，复用现有登记、表计、曲线、任务用量、公开读取和旧机器写入回归。若依赖全库唯一 head 的现有测试需更新，仅针对本次后继迁移调整相关断言。`frontend-js/tests/module-registry/` 增加一份聚焦配置页及选项验证。 |

Development 应使用 `backend-arch`、`frontend-ui`、`i18n-workflow` 和 `code-document-indexer`。仓库 `uv` 与 `pnpm` 按现有锁文件执行。价格／用量／费用联合曲线、多表同图、任务关联、SMA／DAA／CA 客户端改造、设备状态业务改造和旧 POST 退役留后续。本次已讨论的七表采样场景可继续使用 v1。

## 6. 独立验收标准

| 编号 | 可验证结果 |
| --- | --- |
| AC01 存量和空库 | 在专属前驱 MySQL 库通过真实 v1 入口先生成有／无任务号的样本与回执，配同一组多表、区分大小写的键、仅样本及仅曲线出现的键。升级后核对每个组只一条、已引用键全部保留，旧样本 ID、时间、质量、槽位值、任务归属、配置和回执原值一致。验证空库迁移、错库和异常键拒绝、识别同形空表的安全重试。 |
| AC02 管理与权限 | 管理员可新增、编辑、排序及启停，刷新后持久化。验证 Unicode、`.`、`..`、`%2e`、含 `/` 的组键查询更新，无二次解码和别名碰撞；覆盖重复、错误类型、空正文、缺字段、非管理员和无登录。停用组不能建立新指标或曲线绑定，保留原绑定可读可编辑；并发停用和创建的结果符合事务顺序。 |
| AC03 界面 | 核对 R04 的六项顺序及各项切换后的内容。首次进入打开采样组配置，切到其他项后分别刷新页面、离开后重新进入，均默认选中并展示采样组配置。三块电表各自选择 `电力（electricity）`，保留各自的指标和曲线范围。覆盖中英文、关键词和重置，列宽拖动、记忆及重置，横向滚动时操作列固定在右。PC `1440 × 900`、平板横屏 `1024 × 768`，明暗主题下检查表单不截断、遮罩取消和键盘可操作，窄屏上卡发生换行时核对从左到右、从上到下仍按 R04 顺序。验证目录失败重试以及原表计／来源／单价配置入口。 |
| AC04 新入口与存储 | 通过隔离 Swagger／HTTP 发送 §3 示例以及另一个更晚的采集时刻。每包返回一条回执及七条样本，电力的三块表分别保留，历史是两个不同的采样时刻。最新值、历史、公有任务用量和原统计可读取，数据管理的表计留空可见现有权限范围内各表样本；统计无筛选按最近可读采集时刻定位。核对 v2 OpenAPI 和合成向量。 |
| AC05 跨版本重试 | 使用迁移前形成的 v1 回执在 v2 等价重放；再以 v2 创建首个事件、用 v1 等价重放。覆盖时区、键序等价、数字等价、默认质量及省略／`null` 任务号，核对摘要格式、回执版本、同一 ID、记录顺序和数据库无增行。同一来源同刻分组拆包，以及单独改变读数、质量或 `taskNo`，均为 409。 |
| AC06 校验和并发 | 覆盖未知／停用／删除来源、未知表计、未配置表计／组组合、未知及停用指标、非法时间／区间／质量、JSON 重复键、空子映射、介质和请求大小。对有一个无效表／组的批次核对旧表无增行。并发提交 v1/v2 同包仅一份回执和各表／组一行，冲突包按原规则拒绝。验证 503 提交结果未知后经任一路径重发。停用目录项时已有合法配置采样与重试仍可用。 |
| AC07 兼容和回退 | 旧机器 Bearer 写入和发现、登记来源管理、机读 GET 及 Web 表计权限按各自合同回归。隔离库推进一次无关迁移，保持目标配置后旧读取及新管理和写入运作。回退到旧源码保留新增目录，重发由 v2 原包等价还原的 v1 请求取回回执，再启用新版读回各目录项。记录显式降级拒绝。 |
| AC08 工程交付 | 核对实际可执行的运行入口、`uv` 的后端编译和聚焦用例、隔离 MySQL、`pnpm` 前端测试及构建、浏览器关键流程、合同 JSON 和 Markdown 链接。分别记录源码整合、独立验证环境和目标可用状态。实际 dev 采用和 Human Owner 手测另行记录。 |

## 7. 决策与交接

2026-11-28（Asia/Shanghai），Human Owner 提出调整采样组配置并同时调整 POST，请协调者选择交付流程。本稿采用 STD，提交审阅以下三个决定。

1. 用一张可独立维护的目录表集中双语名、排序、状态，既有键回填，停用仅停止新增配置引用。按 Human Owner 补充的顺序排列六项配置，默认展示首项「采样组配置」，顺序及进入行为见 R04。
2. 新增按组组织的写入 v2，保留 v1。两条入口共享原事件身份和回执，继续每来源每采集时刻只收一包。
3. 新增结构在隔离库验证，实际迁移、切服务和调用方采用分别安排。

Human Owner 于 2026-11-28（Asia/Shanghai）明确批准精确 r1。获批草案的 SHA-256 为 `cfa9d2fa0aa2c4a9864f1a9498602923238bb7cb38b6f9cda26fe9ec671436fa`。批准原话如下。

> 批准 ARCH-ENERGY-009 r1，按 STD 启动 Development。真实库迁移和服务切换另行批准。

Development 按本规格实施并记录 `tasks.md`。实际交接后由 fresh-context Verification 独立验证并记录 `checklist.md`，再由 Human Owner 最终验收。本次规格起草及批准登记无临时资源。

Task ID: ARCH-ENERGY-012
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-ENERGY-012 r2，交 Development 按 STD 实施并准备五图及双水表同图隔离验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 能耗统计多表计同图与曲线组概览
Owner: Platform World 能耗统计与设备观测
Acceptance Chain Reference: .codex/workflows/development-lifecycle-workflow.md
Related Task: ARCH-ENERGY-002, ARCH-ENERGY-009

# ARCH-ENERGY-012 r2 同类能源多表计曲线

## 1. 目标与依据

在「能耗管理 → 能耗统计」按保存的曲线组展示图表。每张图选一个采样组，每条曲线分别绑定该组下的一块表计及一个指标。同类能源的多块表计可同图，适用于电、水、氢、氩、天然气及后续配置的采样组。本任务以 `groupKey` 标识能源类型，指标定义决定可共用的纵轴。管理员通过现有「配置管理 → 曲线设置」维护这些图，统计用户用同一个上海时间筛选查看整页或单张图。

现行曲线组在配置行顶层保存一个必填 `meterId`，v1 按此字段过滤并授权。能耗指标及样本读取已经按表计及采样组区分数据。这个 Revision 扩展曲线配置的表达能力，复用现有指标、样本和汇总接口，并保留已验收的手动、单组及停用采样组历史行为。当前页面已采用曲线标题和底部表计图例，本任务沿用该展示约定。[单表曲线规格](../ARCH-ENERGY-002-energy-curve-settings/spec.md) · [采样组目录规格](../ARCH-ENERGY-009-sampling-group-catalog-and-ingest/spec.md) · [现行 v1 合同](../../contracts/published/http-api/energy-curve-groups-v1/README.zh-CN.md) · [配置服务](../../platform-world/backend-python/app/equipment_observation/services/async_energy_curve_groups.py) · [统计页](../../platform-world/frontend-javascript/src/app/energy/views/consumption.vue)

## 2. 共用纵轴与配置

**R01 同图规则。** `curveGroupKey` 全局唯一且创建后固定。保留双语标题、整数排序、曲线组开关及有序的曲线开关和 `solid`／`dashed` 线型。标题至少填写一种语言，显示时优先使用当前语言。组内至少一条启用曲线。每条引用使用 `(meterId, groupKey, metricKey)` 匹配已配置的数值指标，同一组合只能出现一次。不同表计可使用相同的 `metricKey`。启用曲线必须同一 `quantityKey` 与单位，沿用缺省单位可相互匹配的规则。跨表计图的启用曲线还必须使用同一 `measurementMode`，例如均为累计读数。存量单表配置继续沿用 v1 校验。单位与物理量从定义读取，界面沿用指标的小数位设置。

**R02 配置操作。** 将采样组放在图级，表计和指标放在每条曲线行。表计选项来自当前可管理范围内在该组具有数值指标的表计，指标选项来自该行表计在该组的指标。切换采样组时清空尚未保存的曲线绑定，切换某行表计时清空该行指标。已保存的旧绑定保留供核对，原采样组停用后仍可读取和编辑原表计／组组合，新增任一表计／组组合须核对目录已启用。指标本身停用写入时仍允许已存历史绘图。列表的表计筛选可匹配任一绑定，显示关联表计、双语组名、曲线、顺序和状态，保留关键词、固定操作列、列宽记忆、遮罩取消及失败重试。使用现有 PW 组件和中英文 i18n。

**R03 服务端校验。** 服务端复核 R01 和 R02，校验新增表计／组组合时复用目录锁。PATCH 锁定当前组，合并省略字段，按稳定的表计和指标标识顺序读取并锁定需校验的指标，在一个事务内保存整张图。校验旧绑定以及合并后的全部绑定，包含停用曲线。目录停用与新增引用按事务顺序生效。验证失败保持原配置及顺序。定义变更使现有曲线失效时，统计卡显示配置不可用，管理员可在原配置内修正。

## 3. Web 合同与存量兼容

**R04 曲线组 v2。** 前端配置和统计统一使用以下登录用户 Bearer 接口，沿用成功 `{code, message, data}` 和失败 `{code, message, data, errorCode}` 信封。`-v2` 为独立路径段，避免与 v1 PATCH 的任意编码组键冲突。

| 方法与路径 | 行为 |
| --- | --- |
| `GET /api/v1/energy/curve-configs-v2` | 管理员读取全部可管理曲线组，含停用组。 |
| `POST /api/v1/energy/curve-configs-v2` | 管理员创建曲线组，返回保存后的配置。 |
| `PATCH /api/v1/energy/curve-configs-v2/{curveGroupKey}` | 管理员更新曲线组，返回合并后的配置。键沿用 v1 编码，含点段和字面百分号。 |
| `GET /api/v1/energy/consumption/curve-configs-v2` | 具有 `energy-consumption-read` 的用户读取可见的启用组。 |

请求和回包字段沿用 v1 的 `curveGroupKey`、`titleZh`、`titleEn`、`groupKey`、`sortOrder`、`enabled` 和 `series`。v2 每个 `series` 元素必填 `meterId`、`metricKey`、`enabled` 和 `lineStyle`。顶层不接受 `meterId`，曲线元素不接受 `groupKey`，未知字段、显式 `null` 和空 PATCH 按现行严格校验拒绝。PATCH 不接受更换组键，省略字段保留，提交 `series` 时整体替换。两条 GET 可传 `meterId`，匹配组内任一已绑定表计，按 `sortOrder`、`curveGroupKey` 升序返回。

**R05 表计授权。** 沿用服务端有效表计目录和角色表计范围。列表仅返回全部绑定均在调用者范围内的组。选定 `meterId` 仍须通过该表计的权限检查，筛选结果也须通过整组权限检查。对于部分可读的组，响应省略整组及其标题、表计、空占位和计数。PATCH 先检查是否有权编辑原配置，再检查提交结果中的全部绑定。缺少身份返回 401，所需角色或显式引用表计权限不足返回 403，未知或原绑定部分不可管理的组在 v2 PATCH 返回 404，键冲突返回 409，非法字段、重复指标组合、指标或单位／物理量／测量模式不符、采样组停用时的新增引用返回 422，数据库不可用或提交结果不明沿用 503。曲线配置及样本读取仍各自执行权限检查。

**R06 统一存储与单表兼容。** `energy_curve_group_configs.group_key` 仍为组级字段。所有曲线组统一使用现有 `series` JSON 数组存储表计绑定，每个元素均保存 `meterId`、`metricKey`、`enabled`、`lineStyle`。单表和多表使用同一种格式，表中移除 `meter_id` 和其索引。v2 可在同一 `curveGroupKey` 下增减表计。

- v1 的四条路径沿用已发布请求和回包。GET 仅返回所有曲线均绑定同一块表计的组，以该唯一表计投影顶层 `meterId`，在回包的 `series` 元素中省略 `meterId`。停用曲线计入绑定集合。可选的 `meterId` 筛选、整组授权、组开关及排序沿用原合同。删除原表计索引后，两版列表从 `series` 内的绑定按标识精确匹配和授权。统计列表先限定启用配置，配置读取限于现有配置表，样本查询继续使用既有端点。
- v1 POST 把请求顶层 `meterId` 写进每个曲线元素。v1 PATCH 在锁定原配置后，先投影旧格式并校验原绑定权限，再按 v1 规则合并请求，只更新提交的字段。仅改表计时将保留的全部曲线绑定到新表计，提交 `series` 时按合并后的表计整体替换曲线，省略的配置、顺序与线型按 v1 规则保留。服务端检查合并后的绑定并写回统一格式。v1 PATCH 多表组返回 404。通过 v2 改回单表后，v1 可重新读取和编辑。

## 4. 统计页与数据语义

**R07 页面入口与筛选。** 保留 `/monitor/consumption` 和 `monitor.energy` 页面授权。加载到至少一组可读启用配置后，默认进入「曲线概览」，按配置顺序展示全部可读启用组。用户可从同一选择器切换到具体曲线组或「手动查询」。未配置、没有可读启用组或配置读取失败时，进入手动查询，保留原表计／采样组／指标筛选和最近可读目标行为。读取失败提供重试，用户已经主动切到手动时重试保留其选择，并恢复可用的曲线组选项。刷新后已选择的组退出可见范围时，清除该组数据与标题并提示，再回到可用的概览或手动入口。重置清空时间和手动筛选并恢复当前可用的默认入口。额外的已存配置继续按同一排序出现在概览中，卡片数量由配置决定。

**R08 共享时间。** 三种入口共用一套 `Asia/Shanghai` 日期时间选择、查询、重置和刷新。完整且正序的时间范围按 `+08:00` 提交，所有配置卡使用相同的 `from`／`to` 及样本闭区间，并沿用汇总端点自身的区间指标规则。半选、非法日期或起止相等时给出校验反馈。时间为空时，每个表计／采样组取最近最多 20 条真实记录，单张图用各序列最新窗口的可用起止确定时间轴，早于其他表的采集数据按自身时间显示。历史模式逐页取该表／组范围内记录，每页 100 条。保留空时间模式的手动刷新和现有自动刷新开关。自动刷新只在空时间且无未提交筛选时执行，沿用 5 秒间隔并避免重叠轮询。切换筛选、退出页面或重查后，旧响应无效。

**R09 数据与绘图。** 使用现有 `/api/v1/energy/consumption/options`、`definitions`、`samples` 和 `summary`，手动模式继续按现有需要调用 `latest-target`。同一轮查询可在当前用户范围内复用同一 `(meterId, groupKey)` 的样本分页结果，限制并行请求，单张普通查询失败可单独提示和重试。收到表计权限变化的拒绝时清除受影响卡片配置与数据并重新取得授权列表。每条曲线独立使用自己的样本、真实 `observedAt` 与记录 ID。数值 `0` 正常显示，样本中的缺值断线，单个有效点可见，同一时刻的记录沿用现有处理。没有共同采样时刻时仍可同图，禁止按另一块表的时间补点、算术求和、单位换算或凭空补值。某一条无读数时保留其图例身份，整卡无数据时保留卡片标题和明确空状态。

**R10 标题、图例与汇总。** 复用 `CurveChart`。保存组显示曲线组标题，手动图显示指标标题，表计名称与 ID 在卡片底部图例展示。需要区分不同指标时加指标名称，同名冲突时加指标键。曲线以 `(meterId, groupKey, metricKey)` 确定图例开关、线型、颜色及 tooltip 绑定，跨表同名指标可独立开关。现有过程图继续用原有区域和曲线标识。每张配置图沿用第一条启用曲线的汇总，跨表计卡明确标示汇总对应的表计名称、ID 和指标。最近模式按该序列自身样本首末时间取汇总，只有一个采集时刻时沿用现有不足样本及最新读数判定。历史模式使用共享时间，保留后端的最新读数时间、质量和不完整原因。手动和旧单表配置的汇总选择规则沿用现状。

## 5. 五图验收配置

使用隔离测试数据与配置页建立以下五个启用配置，按表内顺序显示。名字和 ID 是本次验收输入。部署可按业务配置其他能源、表计和图表，启动、迁移和首次访问均不写入验收配置。

| 曲线组标题（中／英） | 采样组 | 指标 | 表计与线型 |
| --- | --- | --- | --- |
| 累计电量／Cumulative electricity | `electricity` | `totalEnergy`，`kWh` | `meter-01` 车间总进线电表／Workshop Main Incomer Meter，实线。`meter-02` 加工线电表／Machining Line Electricity Meter，实线。`meter-03` 公辅系统电表／Utilities Electricity Meter，虚线。 |
| 累计用水量／Cumulative industrial water | `industrial_water` | `totalVolume` | `water-01`，实线。 |
| 累计用氢量／Cumulative hydrogen | `hydrogen` | `totalVolume` | `hydrogen-01`，实线。 |
| 累计用氩量／Cumulative argon | `argon` | `totalVolume` | `argon-01`，实线。 |
| 累计天然气量／Cumulative natural gas | `natural_gas` | `totalVolume` | `natural-gas-01`，实线。 |

四种体积曲线按各自指标配置显示单位和表计名称。隔离环境另给 `industrial_water` 增加一块带合法指标的合成表计，验证原用水卡可同时绘制两条独立曲线，卡片仍为五张。额外启用一张可读配置，验证概览按配置增加第六张，旧配置仍可单独查询。

## 6. 迁移、风险与回退

**R11 回填、校验与删列。** 新增一条显式 Alembic 后继，复用现有表，保持主键、顶层 `group_key` 与其余列。起草时源码唯一迁移 head 为 `63ee9a7124d0`，Development 写入前复核。

1. 在线核对 MySQL 非系统目标、`ENERGY_CURVE_MULTI_METER_EXPECTED_SCHEMA`、`ENERGY_CURVE_MULTI_METER_EXPECTED_SERVER_UUID`、精确前驱和配置表结构。迁移期间暂停所有版本对曲线配置的读写，取得可恢复的配置备份。登记迁移前的行数、组键、配置字段和有序曲线内容，用于回填和重试对账。
2. 校验旧 `meter_id` 和原 `series` 结构，再在同一事务中把每行顶层 `meter_id` 写入其所有曲线。按组键核对每条曲线的新 `meterId` 与旧值一致，去除新增字段后应与原数组一致。核对行数、键、采样组、标题、排序、开关、指标、线型和曲线顺序，再提交回填。历史指标定义当前缺失或停用时保留原引用，配置修复继续走 R03。异常或冲突时中止，留存可核对的组键和原因。
3. 确认回填完整后，显式删除 `ix_energy_curve_groups_meter` 与 `meter_id`，核对目标结构和统一 JSON 格式后再完成 revision。MySQL DDL 已提交而 revision 未更新时，确认操作证据及预期状态后续跑。列和索引都在时重新核对已回填值与原列，跳过已匹配的回填。列和索引都已删除时核对目标结构、逐条绑定及迁移前记录，完成 revision。碰到不明结构、单独缺列或缺索引、回填不一致或缺失对账依据时停止。上述步骤保留配置以外的样本、目录和回执，也适用于空配置表。应用日常读写沿用现有库身份与实际结构依赖。

**R12 回退。** 可回退前端并保留兼容 v1 的新后端。旧后端依赖 `meter_id` 和旧 JSON，采用它前须在获批维护窗口暂停曲线配置读写，并完成反向迁移。

1. 在任何降级写入前确认所有组均可投影为 v1。任一组绑定多块表计即拒绝降级，停用组和停用曲线也计入。遇到阻塞时保留统一结构、配置和兼容后端，数据调整另行审批。
2. 恢复原类型和排序规则的 `meter_id` 为暂时可空。按每组唯一的曲线表计回填该列，在同一事务中剥除 `series` 中的 `meterId`，验证原组和有序曲线可无损往返，再恢复 `NOT NULL` 及原索引。重试核对目标身份、revision、精确中间结构及行内容，区分列已增、回填已提交、原定义与索引已恢复的阶段。出现不一致或无法核对时停止。旧后端仅在复核旧结构、数据及目标 revision 后采用。
3. 真实目标的备份、数据库迁移、服务采用和配置改动分别取得授权。隔离验证涵盖 MySQL DDL 锁表影响、升级和降级重试、其他模块迁移推进后的运行兼容性。旧后端采用前后继续保护样本、回执和目录。

主要风险包括删列前回填遗漏、DDL 中断、旧后端加载新结构、表计权限泄漏和多图查询放大。Development 记录回填对账、失败恢复和七表历史样本分页的请求量。Verification 核对配置无损、v1 投影、真实样本对应关系和请求竞态。环境采用前先核对热加载状态，避免旧进程或未迁移的新进程访问过渡结构。获批采用时先完成迁移，再验证后端 v2 和 v1，最后切换前端。

## 7. 获批后的范围与文件

| 面向 | 允许范围 |
| --- | --- |
| Python 后端 | `platform-world/backend-python/app/equipment_observation/` 下 `models/energy_curve_group.py`、`crud/async_energy_curve_groups.py`、`services/async_energy_curve_groups.py`、`api/energy_curve_contract.py`、`api/routes.py` 的曲线配置相关代码及模块 README 双语说明。 |
| Alembic | `platform-world/backend-python/alembic/versions/` 新增一条本任务后继，覆盖 `series` 回填校验、删列和条件降级。既有迁移历史保留。 |
| JavaScript 前端 | `platform-world/frontend-javascript/src/app/energy/` 下 `views/consumption.vue`、`api/observations.js`、`components/EnergyCurveGroups.vue`、`components/energyCurveGroups.js`、`components/EnergyCurveStatus.vue`、中英文 locale 的曲线与统计相关代码及前端 README 双语说明。共享 `src/app/monitor/components/observations/CurveChart.vue` 仅做可选表计身份的必要调整。 |
| 合同 | `contracts/published/http-api/energy-curve-groups-v2/` 下双语 README 和 OpenAPI，以及 `contracts/README.md`、`contracts/README.zh-CN.md` 对应条目。既有 v1 工件按发布合同保留。若新增关键源码改变已维护索引，在所属 `CODE_INDEX.md` 同步入口。 |
| 聚焦验证 | `platform-world/backend-python/tests/test_energy_curve_groups.py` 覆盖统一写入和 v1 投影，`platform-world/backend-python/tests_mysql/test_energy_curve_groups_mysql.py` 覆盖存量回填、结构变更和回退，`platform-world/frontend-javascript/tests/module-registry/energy-curve-groups.test.mjs` 覆盖配置和统计行为。依赖后继 head 的 `test_schema_maintenance.py` 仅调整必要断言。任务证据随角色记录，临时资源归 `.local/ARCH-ENERGY-012/`。 |

开发和独立验证按 `backend-arch`、`frontend-ui`、`i18n-workflow` 处理 API、配置与界面，新增源码或索引按 `code-document-indexer`。使用已有 `uv`、`pnpm` 和项目锁文件。保留正式工作树内并行任务已存在的改动。

**排除项。** 采样上报、采样组目录与表计管理合同、样本与任务用量计算、外部读写、小时单价、计费及费用曲线、设备与 AW 运行时、生产部署均在本次范围之外。图表只呈现各表的配置指标。开发和验证使用合成数据，本任务范围不包含真实开发库写入、真实环境迁移、重启或服务切换。涉及 Docker 资源动作时沿用项目的独立批准边界。

## 8. 验收与交接

| ID | 独立验收结果 |
| --- | --- |
| AC01 五图与通用多表 | 用配置 UI 建立 §5 五组，保存、刷新后概览恰有五张，电量三线及线型与配置一致，四张体积图各一线且单位取自定义。增加第二块用水表后仍为五张，水图两线独立。增加额外启用组后按排序显示第六张，停用后退出统计概览。 |
| AC02 持久化与兼容 | v1 与 v2 创建、编辑后，核对每条曲线均存显式 `meterId`。v1 回包保持顶层表计和原曲线字段。覆盖 v1 只改标题、只改表计、仅替换曲线以及未提交字段保留。原键编辑成多表后 v2 可读可编辑，v1 列表无该组且 v1 PATCH 为 404。恢复单表后 v1 继续可读可写。覆盖表计筛选、同时 PATCH、无效 PATCH 回滚、特殊键、停用采样组原绑定、增绑拒绝及指标停用后的历史。 |
| AC03 同图校验与权限 | 允许不同表使用同名指标。拒绝重复组合、组外引用、跨物理量、跨单位和多表跨测量模式。用相同体积单位的水／气组验证仍受采样组限制。验证无登录、非管理员、无统计权限、仅有一部分成员表计权限及无权筛选。包含一个停用且不可读的绑定时整组仍不可见。变更角色范围后刷新清除受影响组。 |
| AC04 真实读数与界面 | 使用七块表计的合成读数，覆盖不同采样时刻、同刻多记录、真实零值、缺测、单有效点、整卡无数据、两个表同名指标及历史超过一页。逐条核对时间、值、量纲、tooltip、图例身份、独立开关及汇总来源。用局部请求失败、恢复及乱序响应验证其他卡及当前查询状态。 |
| AC05 模式、过滤与刷新 | 浏览器核对初次默认概览、选单组、手动、恢复默认、列表空态及失败退回。覆盖上海跨日闭区间、临界点、非法／半选范围、历史停自动刷新及空范围恢复。PC `1440 × 900` 和横屏平板 `1024 × 768` 验证主要操作、中英文、明暗主题和底部图例。共享过程图保持原区域选择和显示行为。 |
| AC06 隔离迁移与工程核对 | 前驱 MySQL 库用 v1 建立单表多指标、停用配置和样本，再迁移。逐组对照旧表计和每条新增 `meterId`，复核原字段、顺序、样本及回执。核对 `meter_id` 和其索引已删除，空表也可升级。覆盖错库、异常旧结构、回填失败、回填提交后重试和 DDL 提交后重试。兼容的无关迁移推进后读写继续可用。存在多表组时降级拒绝且无写入，全部为单表时验证反向迁移、DDL 重试、原列索引及旧后端读取。执行后端聚焦测试、前端模块测试和构建，核对运行时 OpenAPI、v1 合同与 Markdown 链接。记录隔离环境、工作树或 diff、实际命令、退出码、限制及正式源码整合状态。 |

2026-12-11（Asia/Shanghai），Human Owner 已批准 r1，Development 启动后收到以下范围变更。

> 这样看来 **`energy_curve_group_configs` 的 meter_id 字段去掉不就好了？统一使用 series 字段来存吧。防止后续混乱了。**

协调者在 r1 Development 首次实施写入前暂停交接，当时尚未形成实施改动、补丁、迁移或测试结果。r2 用逐条 `series` 绑定替代 r1 的两种存储格式，保留同类能源多表同图、五图隔离验收和 v1 Web 合同。提交时状态为 `draft`，等待 Human Owner 对精确 r2 的范围批准。获批后 Development 记录 `tasks.md` 与 `developer_handoff`，协调者将同一 Revision、实际源码和自检材料交给 fresh-context Verification，最后由 Human Owner 验收。真实 dev 库迁移和服务切换另行批准。本次 PM 修订无临时资源。

Human Owner 于 2026-12-11（Asia/Shanghai）明确批准 ARCH-ENERGY-012 r2。获批草案的 SHA-256 为 `874a6cf24b050d52446193ff96eec4f147819980bceafb6c89d258c74cef7d7b`。批准原话如下。

> 批准 ARCH-ENERGY-012 r2，按 STD 启动 Development。单表和多表统一用 series 存表计绑定，先回填核对再删 meter_id。按五图和双水表同图做隔离验证，真实 dev 库迁移和服务切换等我另行批准。

## 9. r1 批准历史

Human Owner 于 2026-12-11（Asia/Shanghai）明确批准了 r1。批准原话和当时的规格随附于下，登记批准后的 SHA-256 为 `4d0cd7155709e48312657157f96654725e77e969ad34ead9448c0d325eb980ed`。提取历史文本并去除每行开头的 `r1|` 即可复原原文件及其换行。

<details>
<summary>ARCH-ENERGY-012 r1 完整原文与批准记录</summary>

<!-- ARCH-ENERGY-012:r1:BEGIN -->
````text
r1|Task ID: ARCH-ENERGY-012
r1|Revision: r1
r1|Status: owner_approved
r1|Owner Role: PM
r1|Allowed Writers: PM, Human Owner
r1|Handoff: Human Owner 已批准 ARCH-ENERGY-012 r1，交 Development 按 STD 实施并准备五图隔离验证
r1|Workflow Mode: STD
r1|Execution Mode: agent_team_same_session
r1|Task Namespace: aiis-ics-arch
r1|Classification: root
r1|Capability: 能耗统计多表计同图与曲线组概览
r1|Owner: Platform World 能耗统计与设备观测
r1|Acceptance Chain Reference: .codex/workflows/development-lifecycle-workflow.md
r1|Related Task: ARCH-ENERGY-002, ARCH-ENERGY-009
r1|
r1|# ARCH-ENERGY-012 r1 同类能源多表计曲线
r1|
r1|## 1. 目标与依据
r1|
r1|在「能耗管理 → 能耗统计」按保存的曲线组展示图表。每张图选一个采样组，每条曲线分别绑定该组下的一块表计及一个指标。同类能源的多块表计可同图，适用于电、水、氢、氩、天然气及后续配置的采样组。r1 以 `groupKey` 标识能源类型，指标定义决定可共用的纵轴。管理员通过现有「配置管理 → 曲线设置」维护这些图，统计用户用同一个上海时间筛选查看整页或单张图。
r1|
r1|现行曲线组在配置行顶层保存一个必填 `meterId`，v1 按此字段过滤并授权。能耗指标及样本读取已经按表计及采样组区分数据。这个 Revision 扩展曲线配置的表达能力，复用现有指标、样本和汇总接口，并保留已验收的手动、单组及停用采样组历史行为。当前页面已采用曲线标题和底部表计图例，本任务沿用该展示约定。[单表曲线规格](../ARCH-ENERGY-002-energy-curve-settings/spec.md) · [采样组目录规格](../ARCH-ENERGY-009-sampling-group-catalog-and-ingest/spec.md) · [现行 v1 合同](../../contracts/published/http-api/energy-curve-groups-v1/README.zh-CN.md) · [配置服务](../../platform-world/backend-python/app/equipment_observation/services/async_energy_curve_groups.py) · [统计页](../../platform-world/frontend-javascript/src/app/energy/views/consumption.vue)
r1|
r1|## 2. 共用纵轴与配置
r1|
r1|**R01 同图规则。** `curveGroupKey` 全局唯一且创建后固定。保留双语标题、整数排序、曲线组开关及有序的曲线开关和 `solid`／`dashed` 线型。标题至少填写一种语言，显示时优先使用当前语言。组内至少一条启用曲线。每条引用使用 `(meterId, groupKey, metricKey)` 匹配已配置的数值指标，同一组合只能出现一次。不同表计可使用相同的 `metricKey`。启用曲线必须同一 `quantityKey` 与单位，沿用缺省单位可相互匹配的规则。跨表计图的启用曲线还必须使用同一 `measurementMode`，例如均为累计读数。存量单表配置继续沿用 v1 校验。单位与物理量从定义读取，界面沿用指标的小数位设置。
r1|
r1|**R02 配置操作。** 将采样组放在图级，表计和指标放在每条曲线行。表计选项来自当前可管理范围内在该组具有数值指标的表计，指标选项来自该行表计在该组的指标。切换采样组时清空尚未保存的曲线绑定，切换某行表计时清空该行指标。已保存的旧绑定保留供核对，原采样组停用后仍可读取和编辑原表计／组组合，新增任一表计／组组合须核对目录已启用。指标本身停用写入时仍允许已存历史绘图。列表的表计筛选可匹配任一绑定，显示关联表计、双语组名、曲线、顺序和状态，保留关键词、固定操作列、列宽记忆、遮罩取消及失败重试。使用现有 PW 组件和中英文 i18n。
r1|
r1|**R03 服务端校验。** 服务端复核 R01 和 R02，校验新增表计／组组合时复用目录锁。PATCH 锁定当前组，合并省略字段，按稳定的表计和指标标识顺序读取并锁定需校验的指标，在一个事务内保存整张图。校验旧绑定以及合并后的全部绑定，包含停用曲线。目录停用与新增引用按事务顺序生效。验证失败保持原配置及顺序。定义变更使现有曲线失效时，统计卡显示配置不可用，管理员可在原配置内修正。
r1|
r1|## 3. Web 合同与存量兼容
r1|
r1|**R04 曲线组 v2。** 前端配置和统计统一使用以下登录用户 Bearer 接口，沿用成功 `{code, message, data}` 和失败 `{code, message, data, errorCode}` 信封。`-v2` 为独立路径段，避免与 v1 PATCH 的任意编码组键冲突。
r1|
r1|| 方法与路径 | 行为 |
r1|| --- | --- |
r1|| `GET /api/v1/energy/curve-configs-v2` | 管理员读取全部可管理曲线组，含停用组。 |
r1|| `POST /api/v1/energy/curve-configs-v2` | 管理员创建曲线组，返回保存后的配置。 |
r1|| `PATCH /api/v1/energy/curve-configs-v2/{curveGroupKey}` | 管理员更新曲线组，返回合并后的配置。键沿用 v1 编码，含点段和字面百分号。 |
r1|| `GET /api/v1/energy/consumption/curve-configs-v2` | 具有 `energy-consumption-read` 的用户读取可见的启用组。 |
r1|
r1|请求和回包字段沿用 v1 的 `curveGroupKey`、`titleZh`、`titleEn`、`groupKey`、`sortOrder`、`enabled` 和 `series`。v2 每个 `series` 元素必填 `meterId`、`metricKey`、`enabled` 和 `lineStyle`。顶层不接受 `meterId`，曲线元素不接受 `groupKey`，未知字段、显式 `null` 和空 PATCH 按现行严格校验拒绝。PATCH 不接受更换组键，省略字段保留，提交 `series` 时整体替换。两条 GET 可传 `meterId`，匹配组内任一已绑定表计，按 `sortOrder`、`curveGroupKey` 升序返回。
r1|
r1|**R05 表计授权。** 沿用服务端有效表计目录和角色表计范围。列表仅返回全部绑定均在调用者范围内的组。选定 `meterId` 仍须通过该表计的权限检查，筛选结果也须通过整组权限检查。对于部分可读的组，响应省略整组及其标题、表计、空占位和计数。PATCH 先检查是否有权编辑原配置，再检查提交结果中的全部绑定。缺少身份返回 401，所需角色或显式引用表计权限不足返回 403，未知或原绑定部分不可管理的组在 v2 PATCH 返回 404，键冲突返回 409，非法字段、重复指标组合、指标或单位／物理量／测量模式不符、采样组停用时的新增引用返回 422，数据库不可用或提交结果不明沿用 503。曲线配置及样本读取仍各自执行权限检查。
r1|
r1|**R06 单表兼容。** 配置仍保存于 `energy_curve_group_configs`。全部曲线指向一块表计时，保留非空的顶层 `meter_id` 和 v1 `series` JSON 格式。绑定多块表计时，`meter_id` 保存 `NULL`，在现有 JSON 数组中为每条曲线保存显式 `meterId`。v2 读取存量配置时按原 `meter_id` 展开各行，读取过程无需写表。v2 管理页可在原 `curveGroupKey` 下把单表组编辑为多表，或恢复为单表，使用同一事务切换存储形式。v1 四条路径的请求、回包、筛选和已有单表行为继续按原合同，列表仅包含非空 `meter_id` 的组，PATCH 多表组按未知组返回 404。组恢复为单表后重新可由 v1 读取和编辑。旧数据、组键、排序、曲线顺序及启停状态在迁移中保留。
r1|
r1|## 4. 统计页与数据语义
r1|
r1|**R07 页面入口与筛选。** 保留 `/monitor/consumption` 和 `monitor.energy` 页面授权。加载到至少一组可读启用配置后，默认进入「曲线概览」，按配置顺序展示全部可读启用组。用户可从同一选择器切换到具体曲线组或「手动查询」。未配置、没有可读启用组或配置读取失败时，进入手动查询，保留原表计／采样组／指标筛选和最近可读目标行为。读取失败提供重试，用户已经主动切到手动时重试保留其选择，并恢复可用的曲线组选项。刷新后已选择的组退出可见范围时，清除该组数据与标题并提示，再回到可用的概览或手动入口。重置清空时间和手动筛选并恢复当前可用的默认入口。额外的已存配置继续按同一排序出现在概览中，卡片数量由配置决定。
r1|
r1|**R08 共享时间。** 三种入口共用一套 `Asia/Shanghai` 日期时间选择、查询、重置和刷新。完整且正序的时间范围按 `+08:00` 提交，所有配置卡使用相同的 `from`／`to` 及样本闭区间，并沿用汇总端点自身的区间指标规则。半选、非法日期或起止相等时给出校验反馈。时间为空时，每个表计／采样组取最近最多 20 条真实记录，单张图用各序列最新窗口的可用起止确定时间轴，早于其他表的采集数据按自身时间显示。历史模式逐页取该表／组范围内记录，每页 100 条。保留空时间模式的手动刷新和现有自动刷新开关。自动刷新只在空时间且无未提交筛选时执行，沿用 5 秒间隔并避免重叠轮询。切换筛选、退出页面或重查后，旧响应无效。
r1|
r1|**R09 数据与绘图。** 使用现有 `/api/v1/energy/consumption/options`、`definitions`、`samples` 和 `summary`，手动模式继续按现有需要调用 `latest-target`。同一轮查询可在当前用户范围内复用同一 `(meterId, groupKey)` 的样本分页结果，限制并行请求，单张普通查询失败可单独提示和重试。收到表计权限变化的拒绝时清除受影响卡片配置与数据并重新取得授权列表。每条曲线独立使用自己的样本、真实 `observedAt` 与记录 ID。数值 `0` 正常显示，样本中的缺值断线，单个有效点可见，同一时刻的记录沿用现有处理。没有共同采样时刻时仍可同图，禁止按另一块表的时间补点、算术求和、单位换算或凭空补值。某一条无读数时保留其图例身份，整卡无数据时保留卡片标题和明确空状态。
r1|
r1|**R10 标题、图例与汇总。** 复用 `CurveChart`。保存组显示曲线组标题，手动图显示指标标题，表计名称与 ID 在卡片底部图例展示。需要区分不同指标时加指标名称，同名冲突时加指标键。曲线以 `(meterId, groupKey, metricKey)` 确定图例开关、线型、颜色及 tooltip 绑定，跨表同名指标可独立开关。现有过程图继续用原有区域和曲线标识。每张配置图沿用第一条启用曲线的汇总，跨表计卡明确标示汇总对应的表计名称、ID 和指标。最近模式按该序列自身样本首末时间取汇总，只有一个采集时刻时沿用现有不足样本及最新读数判定。历史模式使用共享时间，保留后端的最新读数时间、质量和不完整原因。手动和旧单表配置的汇总选择规则沿用现状。
r1|
r1|## 5. 五图验收配置
r1|
r1|使用隔离测试数据与配置页建立以下五个启用配置，按表内顺序显示。名字和 ID 是本次验收输入。部署可按业务配置其他能源、表计和图表，启动、迁移和首次访问均不写入验收配置。
r1|
r1|| 曲线组标题（中／英） | 采样组 | 指标 | 表计与线型 |
r1|| --- | --- | --- | --- |
r1|| 累计电量／Cumulative electricity | `electricity` | `totalEnergy`，`kWh` | `meter-01` 车间总进线电表／Workshop Main Incomer Meter，实线。`meter-02` 加工线电表／Machining Line Electricity Meter，实线。`meter-03` 公辅系统电表／Utilities Electricity Meter，虚线。 |
r1|| 累计用水量／Cumulative industrial water | `industrial_water` | `totalVolume` | `water-01`，实线。 |
r1|| 累计用氢量／Cumulative hydrogen | `hydrogen` | `totalVolume` | `hydrogen-01`，实线。 |
r1|| 累计用氩量／Cumulative argon | `argon` | `totalVolume` | `argon-01`，实线。 |
r1|| 累计天然气量／Cumulative natural gas | `natural_gas` | `totalVolume` | `natural-gas-01`，实线。 |
r1|
r1|四种体积曲线按各自指标配置显示单位和表计名称。隔离环境另给 `industrial_water` 增加一块带合法指标的合成表计，验证原用水卡可同时绘制两条独立曲线，卡片仍为五张。额外启用一张可读配置，验证概览按配置增加第六张，旧配置仍可单独查询。
r1|
r1|## 6. 迁移、风险与回退
r1|
r1|**R11 迁移。** `meter_id` 当前为 `NOT NULL`。新增一条显式 Alembic 后继，仅把现有列改为可空，保留列类型、二进制排序规则、索引、原数据和现有 JSON 列。`NULL` 明确标记逐条绑定格式，可避免给多表组指定代表表计。无新表及数据回填。起草时源码唯一迁移 head 为 `63ee9a7124d0`，Development 写入前复核。迁移核对 MySQL 非系统目标、显式设置的 `ENERGY_CURVE_MULTI_METER_EXPECTED_SCHEMA` 和 `ENERGY_CURVE_MULTI_METER_EXPECTED_SERVER_UUID`、精确前驱及配置表实际结构。预检失败或发现异常结构时停止。对 DDL 已提交而 revision 未更新的重试，须确认列的目标定义及索引完全匹配，确认后再完成迁移。应用日常读写沿用现有库身份和实际结构依赖，不按全库 Alembic revision 门禁。
r1|
r1|**R12 回退。** 可先回退前端并保留兼容两种格式的后端和扩展后的表结构，v1 继续提供单表配置。部署到完全不理解多表格式的旧后端前须在停写期间核对不存在 `meter_id IS NULL` 的配置行。Alembic 降级在存在任一这类行时拒绝执行，无论配置是否启用。出现阻塞时保留表结构、配置及兼容后端，后续数据调整另行审批。确认零行时，仅在获批的维护窗口验证恢复 `NOT NULL`。真实目标的备份、数据库迁移、服务采用和配置改动分别取得授权。隔离验证覆盖 MySQL DDL 锁表影响、失败重试及其他模块迁移推进后的运行兼容性。
r1|
r1|主要风险包括表计权限泄漏、同名指标串线、旧前端误解配置及多图查询放大。Development 记录七表历史样本分页的请求量和失败行为，Verification 核对无跨用户缓存、无陈旧响应覆盖及图表结果与原始样本逐条相符。环境采用前先核对服务热加载状态，确保待迁移的目标进程继续运行其已采用版本。获批采用时先迁移，再验证后端 v2 路径和 v1 回归，最后切换前端。
r1|
r1|## 7. 获批后的范围与文件
r1|
r1|| 面向 | 允许范围 |
r1|| --- | --- |
r1|| Python 后端 | `platform-world/backend-python/app/equipment_observation/` 下 `models/energy_curve_group.py`、`crud/async_energy_curve_groups.py`、`services/async_energy_curve_groups.py`、`api/energy_curve_contract.py`、`api/routes.py` 的曲线配置相关代码及模块 README 双语说明。 |
r1|| Alembic | `platform-world/backend-python/alembic/versions/` 新增一条本任务后继。既有迁移历史保留。 |
r1|| JavaScript 前端 | `platform-world/frontend-javascript/src/app/energy/` 下 `views/consumption.vue`、`api/observations.js`、`components/EnergyCurveGroups.vue`、`components/energyCurveGroups.js`、`components/EnergyCurveStatus.vue`、中英文 locale 的曲线与统计相关代码及前端 README 双语说明。共享 `src/app/monitor/components/observations/CurveChart.vue` 仅做可选表计身份的必要调整。 |
r1|| 合同 | `contracts/published/http-api/energy-curve-groups-v2/` 下双语 README 和 OpenAPI，以及 `contracts/README.md`、`contracts/README.zh-CN.md` 对应条目。既有 v1 工件按发布合同保留。若新增关键源码改变已维护索引，在所属 `CODE_INDEX.md` 同步入口。 |
r1|| 聚焦验证 | `platform-world/backend-python/tests/test_energy_curve_groups.py`、`platform-world/backend-python/tests_mysql/test_energy_curve_groups_mysql.py`、`platform-world/frontend-javascript/tests/module-registry/energy-curve-groups.test.mjs`，以及依赖修改后继 head 的 `test_schema_maintenance.py` 中必要断言。任务证据随角色记录，临时资源归 `.local/ARCH-ENERGY-012/`。 |
r1|
r1|开发和独立验证按 `backend-arch`、`frontend-ui`、`i18n-workflow` 处理 API、配置与界面，新增源码或索引按 `code-document-indexer`。使用已有 `uv`、`pnpm` 和项目锁文件。保留正式工作树内并行任务已存在的改动。
r1|
r1|**排除项。** 采样上报、采样组目录与表计管理合同、样本与任务用量计算、外部读写、小时单价、计费及费用曲线、设备与 AW 运行时、生产部署均在本次范围之外。图表只呈现各表的配置指标。开发和验证使用合成数据，本任务范围不包含真实开发库写入、真实环境迁移、重启或服务切换。涉及 Docker 资源动作时沿用项目的独立批准边界。
r1|
r1|## 8. 验收与交接
r1|
r1|| ID | 独立验收结果 |
r1|| --- | --- |
r1|| AC01 五图与通用多表 | 用配置 UI 建立 §5 五组，保存、刷新后概览恰有五张，电量三线及线型与配置一致，四张体积图各一线且单位取自定义。增加第二块用水表后仍为五张，水图两线独立。增加额外启用组后按排序显示第六张，停用后退出统计概览。 |
r1|| AC02 持久化与兼容 | v2 载入并编辑旧配置，核对标识、顺序、样式和 v1 回包。原组键升级为多表后 v2 可读可编辑，v1 列表无该组且 v1 PATCH 为 404。恢复为单表后 v1 继续可读可写。覆盖同时 PATCH、无效 PATCH 回滚、特殊键、停用采样组原绑定、增绑拒绝及指标停用后的历史。 |
r1|| AC03 同图校验与权限 | 允许不同表使用同名指标。拒绝重复组合、组外引用、跨物理量、跨单位和多表跨测量模式。用相同体积单位的水／气组验证仍受采样组限制。验证无登录、非管理员、无统计权限、仅有一部分成员表计权限及无权筛选。包含一个停用且不可读的绑定时整组仍不可见。变更角色范围后刷新清除受影响组。 |
r1|| AC04 真实读数与界面 | 使用七块表计的合成读数，覆盖不同采样时刻、同刻多记录、真实零值、缺测、单有效点、整卡无数据、两个表同名指标及历史超过一页。逐条核对时间、值、量纲、tooltip、图例身份、独立开关及汇总来源。用局部请求失败、恢复及乱序响应验证其他卡及当前查询状态。 |
r1|| AC05 模式、过滤与刷新 | 浏览器核对初次默认概览、选单组、手动、恢复默认、列表空态及失败退回。覆盖上海跨日闭区间、临界点、非法／半选范围、历史停自动刷新及空范围恢复。PC `1440 × 900` 和横屏平板 `1024 × 768` 验证主要操作、中英文、明暗主题和底部图例。共享过程图保持原区域选择和显示行为。 |
r1|| AC06 隔离迁移与工程核对 | 前驱 MySQL 库先建立 v1 配置及样本，再迁移并比对原值、列定义、索引和样本。验证错库拒绝、DDL 重试、兼容范围内无关迁移后的读写、多表存在时降级拒绝，以及零多表时的隔离降级。执行后端聚焦测试、前端模块测试和构建，核对运行时 OpenAPI、v1 既有合同与 Markdown 链接。记录隔离环境、工作树或 diff、实际命令、退出码、限制及正式源码整合状态。 |
r1|
r1|2026-12-11（Asia/Shanghai）起草 r1，提交 Human Owner 审阅一个采样组对应一种能源类型、默认概览、配置 v2 路径和仅放宽 `meter_id` 的迁移范围。提交时状态为 `draft`。批准后 Development 记录 `tasks.md` 和 `developer_handoff`，协调者再将同一 Revision、实际源码与自检材料交给 fresh-context Verification，最后由 Human Owner 验收。真实环境采用及数据动作另行审批。
r1|
r1|Human Owner 于 2026-12-11（Asia/Shanghai）明确批准 ARCH-ENERGY-012 r1。获批草案的 SHA-256 为 `5a7ab793f82b31a1e1ecfedefa53e1f92552fc82df64257265792c68f139f7e1`。批准原话如下。
r1|
r1|> 批准 ARCH-ENERGY-012 r1，按 STD 启动 Development。同类能源都要支持多表同图，先按五张图的配置做隔离验证，真实 dev 库迁移和服务切换等我另行批准。
r1|
r1|本次 PM 草案及批准登记无临时资源。
````
<!-- ARCH-ENERGY-012:r1:END -->

</details>

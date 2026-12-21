Task ID: ARCH-BE-015
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-015 r2，交 Development 按 STD 隔离实施前后端调整，自检交接后安排独立 Verification。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 接口命名、角色授权与页面操作同步
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 精确批准 → Development 交接 → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-MAINT-002 r1、003 r1、004 r1、005 r4、006 r1、ARCH-BE-014 r1
Created: 2026-12-16 Asia/Shanghai

# PW 接口与权限规范化 · r2 已批准

建议让同一操作的集成路径只多一段 `/integration`，按业务能力授予普通角色权限，为本次改名保留兼容入口。客户、第三方和 SMA 继续能查到可写字段。

维保 [002 r1](../ARCH-MAINT-002-stop-status-and-types/checklist.md)、[003 r1](../ARCH-MAINT-003-stop-line-query/checklist.md)、[004 r1](../ARCH-MAINT-004-maintenance-api-standardization/checklist.md)、[005 r4](../ARCH-MAINT-005-maintenance-items/checklist.md)、[006 r1](../ARCH-MAINT-006-retire-legacy-maintenance-items/checklist.md) 均已正式验收。以 006 完成后的实现为样板，沿用 005 的保养项目与快速登记，006 的退役决定优先于历史兼容条款。

| 审阅决策 | r2 选择 |
|---|---|
| URL | 采用下表，旧路径保留隐藏别名。维保仅作命名样板和权限回归基线，5 个私有组、5 个公共组、8 个编码专用 GET 原样保留。 |
| 业务编码 | 单条 ID 保留原路径，任务号专用 GET 用 `by-taskno/{taskNo}`。组合筛选和分页仍可用。 |
| 公共配置 | 保留现有只读发现地址与必要响应，禁止新增公共管理接口。 |
| 权限 | 保留两个角色数组，选择新版语义后 write、config 分别含同域 read。旧配置默认原义。 |
| 前端 | 统一更新请求和操作权限，不调整菜单、pageId、布局或主题。 |
| 未纳入 | 暂缓新增对外开放的历史数据、目录搬迁、授权表、数据库迁移及旧入口退役。若需改选，先修订规格。 |

## 一、路径与文档合同

审阅时正式工作树以示例配置生成 OpenAPI，共 172 条路径、231 个操作，含 50 个集成操作。此前工作簿仅供追溯。按此基线预计 241 个正式操作，含 52 个集成操作，隐藏兼容入口不计入。

以下省略 `/api/v1`。只迁移表中操作，保留方法、路径参数名、业务校验、数据范围、时间精度、权限及请求响应结构。同路径两侧仍保留不同的字段可见性和写入约束。表中花括号表示原路径参数。

| 方法与当前路径 | 建议正式路径 |
|---|---|
| GET、POST `/sys-dict`，PUT、DELETE 其 `/{id}`，GET 其 `/type/{dict_type}` | 替换根为 `/system/dictionaries`，保留后缀 |
| GET、POST `/sys-dict-items`，PUT、DELETE 其 `/{id}` | 替换根为 `/system/dictionary-items` |
| GET `/integration/plans/by-task/{taskNo}`、`/integration/performances/by-task/{taskNo}`、`/quality/results/by-task/{taskNo}` | 仅将 `by-task` 改为 `by-taskno` |
| GET `/integration/quality`、GET `/integration/quality/by-task/{taskNo}`、POST `/integration/quality/upsert` | `/integration/quality/results`、`/integration/quality/results/by-taskno/{taskNo}`、`/integration/quality/results/upsert` |
| GET、POST `/integration/energy/samples`，GET 同级 `latest`、`task-usage`，POST 同级 `registered-samples` | 将这五个操作的根改为 `/integration/energy/consumption`，保留各后缀。保留机器凭证与公开访问的区别。 |

上述 20 个操作逐一保留原方法和旧地址，复用同一处理及鉴权，不重定向、不重复写，旧地址不列入 Swagger。保留既有正式 operationId，新操作 ID 唯一。

**任务号专用读取**。以下基路径各追加 `/by-taskno/{taskNo}`，共 10 个新 GET。新路径只接受路径任务号，拒绝重复提供查询串 taskNo（422）。使用原模块编码规范，精确匹配。原列表的 taskNo 过滤保持。无权时不得通过新路径读取数据。

- `/plans`、`/performances` 各增加一条私有单条查询，复用原私有详情权限和响应、同模块集成按号查询的未命中语义。保留 /{id} 和分页入口。质量直接采用上表路径。
- `/integration/observations/latest`、`/integration/energy/consumption/task-usage` 新路径与原 GET 传入相同 taskNo 等价。前者仍需 sourceKey、target，只返回最新一条。后者仍为任务用量汇总。
- `/equipment/latest-cards`、`/equipment/admin/latest-snapshots`、`/monitor/history-samples`、`/monitor/history-default-context`、`/monitor/history-curves`、`/monitor/admin/history-samples` 同样等价，其他参数及必填性不变，Admin 入口仍限 Admin。
- 不新增公开观测历史、按任务切分能耗原始样本、额外故障码或班次码专用 GET。无对应操作的一侧不自动补齐。采集、消费者、控制代理及其他独立认证合同不改。

**英文 Swagger**。每项一个主标签，集成侧仅追加 ` - Integration`，同组相邻。以下为基标签，括号内按资源展开为 `模块 - 子模块`。不改变摘要语言和原有认证标识。

| 资源 | 基标签 |
|---|---|
| 认证、用户、字典、服务 | User (Authentication, Management)，System (Dictionary, Dictionary Items)，Service，Project，Control Agent，Schema Maintenance |
| 任务与质量 | Task (Fields)，Plan，Performance，Quality (Results, Fields, SPC) |
| 排班 | Scheduling (Calendar, Records, Versions, Shifts, Teams, Fields, Configuration)。版次下班次与当前班次归 Shifts，生效配置归 Configuration。 |
| 设备、监控、通用观测与采集 | Equipment (Observation)，Monitor (Observation)，Observation (Metrics, Samples)，Acquisition (Data, Sources, Consumers)。PLC 上报归 Data。 |
| 能源 | Energy (Pricing, Consumption, Configuration)。单价归 Pricing，样本、用量、消费查询归 Consumption，指标及管理配置归 Configuration。 |
| 维保 | Maintenance (Stop Records, Fault Logs, Logs, Field Configs, Type Configs)。5 个私有组与 5 个追加 ` - Integration` 的公共组一一对应。 |

**已验收的维保样板**。私有根为 `/maintenance`，公共根为 `/integration/maintenance`。保留 20 个私有、19 个公共操作，合计 39 个，及 18 个不计入 Swagger 的在用台账兼容操作。公共路径、方法及可见范围对照[现行合同](../../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md)。维保不计入上表 20 个改名操作或本次 10 个新增 GET。

| 根下资源 | 公共业务编码专用 GET 后缀 | 数量 |
|---|---|---|
| `stop-records` | `/by-linecode/{lineCode}`、`/by-taskno/{taskNo}` | 2 |
| `fault-logs`、`logs` | 各有上述两条及 `/by-equipmentcode/{equipmentCode}` | 6 |

保留分页、组合筛选、单条 `/{id}`、独立权限和响应。字段与类型配置仍用 `recordType=maintenance-logs`。保养项目由管理员通过类型配置维护，编码字段为 `maintenanceType`。网页快速登记必填设备编码与保养项目，公共新增必须有 `equipmentCode`，项目可省略，提供时校验启用编码。保留停用项目历史回显、周期与状态计算和故障人工留档。

**字段发现**。GET `/integration/task-field-configs?module=plan|performance`、`/integration/quality/field-config`、维保字段与类型、排班有效配置与班组、机器认证指标定义均保持原路径、过滤和授权。验证可按当前合同确定版本、启用字段、类型、可空性、归属及同步规则，不能将启用等同于可写。保留已发布响应字段，暂缓删除旧展示元数据或新增 definitions 别名。不公开停用项、完整后台管理数据或配置增删改。能源小时价格业务上报沿用原合同。

## 二、方案 B 与前端

保留 `SUPERVISOR_API_PERMISSIONS_JSON`、`OPERATOR_API_PERMISSIONS_JSON`。建议新增显式 `API_PERMISSION_MODE=legacy|actions`，缺省 legacy，不接受其他值。旧模式继续精确匹配既有键，先校验原始子集，再过滤未知和禁用项，保留 write 单独配置不含 read 的原行为。新模式只采用下表键，错误或混用旧键启动失败，禁用模块不授予也不挂载。逐模块 manifest 声明新版键并保留旧模式映射；user、control_agent 仍由显式注册处理。禁止将旧键与新键简单并集。

| 旧键或入口 | actions 模式授权域与操作 |
|---|---|
| plan、performance、quality、project | 同名域，各有 .read 与 .write。普通列表与详情、SPC 用 read，原可修改的业务写入用 write。任务字段 GET 按 module 取 read。 |
| system、system-dict | 分别为 user、system.dictionary 的 .read 与 .write。用户操作人及目标限制不变。 |
| auxiliary、maintenance | 分别为 maintenance.stop_records、maintenance.records 的 .read 与 .write。后者只覆盖故障日志和保养日志。在用台账别名同样检查，不新增项目权限。 |
| scheduling.read、.write、.config | 三键保留。版次、班次、班组及字段管理仍按原 config 接口集合，含版次查看。 |
| energy-price-read、energy-price-manage | energy.pricing.read、energy.pricing.write。项目维护仍限 Admin。 |
| equipment-observation-read、monitor-observation-read、energy-consumption-read | equipment.read、monitor.read、energy.consumption.read。无实际授权入口的 energy-consumption-manage 不映射普通写权限。 |
| control-agent-read、control-agent | control_agent.scopes.read。签发仍限 Admin，验证仍用独立凭证。 |

仅 actions 同域 write 或 config 自动含 read，二者不互含。Operator 展开后须为 Supervisor 子集，校验时不得先丢弃禁用键。空数组无普通授权，大小写精确，无通配符。Admin 沿用原检查。计划写入仍限 Admin 和有权 Supervisor，任务及质量字段维护、维保字段和类型管理、观测管理及 schema 维护保留原上限。不得借新模式扩大匿名、机器、数据范围或字段写入权。旧写无读、旧 config 无读等迁移会新增读取时须列出差异，禁止自动切换真实环境。

登录及 GET /auth/me 追加只读 `capabilities` 字符串数组，按角色上限和实际授权计算可执行的上述动作，保留原响应字段。旧模式按接口实际能力投影，不推导新继承。页面 pageId 门禁独立。刷新会话同步，退出清空，缺失时不展示受控写操作。复核共享 TaskPage、实绩补建计划、质量、维保、排班、能源、系统等在用页面，补建必须同时有计划页面和计划写权限。保留 canWrite、行级及字段级限制。后端独立拦截越权。更新受影响请求、Mock、测试及双语提示，不新增页面。

## 三、执行边界和验收

1. **启动**。ARCH-BE-015 r2 已获批准，Development 创建 tasks.md，在仓根 `.local/ARCH-BE-015/` 建独立源码副本、数据库、配置、日志、缓存、构建目录和空闲端口，使用合成数据，记录源快照、脏差异和可复现命令。Docker 资源需另获本任务授权。禁止复用维保任务的实例、备份、端口或凭证，禁止访问常驻库或改动 8000、5190、55408。
2. **允许面**。仅 PW backend-python 的配置声明及示例、core 权限和组合、上述已挂载模块的 manifest、路由与必要查询、认证响应及相关测试，frontend-javascript 的会话、现有页面及请求、Mock、翻译和测试。同步受影响的 PW 双语说明与索引、必要 CODE_INDEX、SMA 双语指南及 contracts/published/http-api 下 task workflow、quality、energy、observation、business integration 直接关联说明、示例和后继快照。旧发布快照不可覆盖。维保仅允许按本规格接入共用授权、按钮门控与回归测试，禁止调整其业务、路由、数据结构和已验收合同。禁止真实配置、迁移、现场操作、AW 运行时代码、C#、部署、推送及无关清理。
3. **AC1 路由**。以启动时实际装配及维保 006 验收后正式树为基线，逐项比对前后方法、路径、标签、operationId、安全声明、参数和响应。核验 20 个旧入口等价且隐藏、10 个新增 GET、无意外丢失或开放。浏览器实查 Swagger。覆盖不存在、非法编码、分页、同刻、时区、权限拒绝、来源与设备范围、多记录及只写一次。复验 ARCH-BE-014 时间边界。
4. **AC2 权限**。用隔离环境分别跑两模式的空配置、只读、只写、仅配置、子集正反例、未知、禁用、角色越界、匿名和机器负例。旧模式逐接口与基线比对，不允许隐式扩权。核验新旧 URL 相同拒绝效果和字段发现到合成上报回查闭环。
5. **AC3 前端与合同**。按仓库 uv、pnpm 执行相关静态、编译、单元、合同与链接检查。浏览器使用三角色核验读写分离、菜单与按钮、刷新和退出、直接请求拒绝、正确 URL，覆盖计划、实绩、质量、系统字典、维保和排班。逐项列出未验证的真实第三方环境，不以模拟结果替代现场验证。
6. **AC4 维保回归**。两种权限模式下验证上述 5+5 分组、39 个操作、8 个编码 GET 与 18 个在用隐藏别名，逐项核对鉴权、无重复写入和公共字段范围。验证快速登记、项目启停及历史回显、公共新增与分页回查。退役边界必须同时通过以下反例。
   - `/maintenance/items`、`/items` 两个集合的 GET、POST 和各自 `/{id}` 的 GET、PUT、DELETE 共十个组合均为 404，无重定向、占位或写入。Swagger、权限、菜单、前端请求和模型不得恢复旧维保项。
   - 保养日志新增或修改传顶层 `maintenanceId`、`maintenanceName`、`maintenanceCode`（含 null 或同时传有效设备码），以及列表或专用查询传 `maintenanceId`、`equipmentName`，连同各自蛇形写法均返回 422。相应响应无上述三个旧顶层字段，保留日志 id、公共新增 data.id、分页 data.items 及自定义 items 内合法同名键。保留缺设备码历史记录的原有读改语义。
7. **AC5 交接**。比较正式树与隔离起点，保留并行修改，若冲突涉及范围或验收，退回 PM 新 Revision。仅合入获批差异，复核指纹、构建入口和回归，记录回退补丁及资源清单。Development 自检交接后由独立 fresh-context Verification 创建 checklist.md 复核正式候选，在独立隔离环境复验。QA 通过后仍待 Human Owner 最终验收。回退仅撤回本任务差异并恢复原授权模式，禁止覆盖维保或其他在途修改。验收后定向回收自有资源并记录。

## 批准记录

- r1（2026-12-16）仅为审阅稿，未获批准，已由 r2 替代。
- r2 按 Human Owner 要求更新维保样板、退役边界及验收基线，移除已完成的手测与终验前置条件。
- Human Owner 批准原文「批准 ARCH-BE-015 r2，按 STD 启动隔离开发，前后端一起调整，交接后安排独立 Verification。」
- 获批 r2 审阅稿 SHA-256 为 `409b00aa49c9c3bf8373eb505620620e8695fda0e8130f10a7a0cc82d477f699`。

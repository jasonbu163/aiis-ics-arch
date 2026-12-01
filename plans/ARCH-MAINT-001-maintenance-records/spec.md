Task ID: ARCH-MAINT-001
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-MAINT-001 r1 及 D01–D04，交 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 维保三类记录、字段管理与外部上报查询
Owner: AIIS ICS Architecture 维保管理模块
Acceptance Chain Reference: 本规格第 7–8 节及 Development Lifecycle Workflow
Related Task: ARCH-BE-005、ARCH-TASK-003、ARCH-TASK-004
Created: 2026-12-01 Asia/Shanghai

# 维保管理 · r1 规格

## 1. 目标与范围

「维保管理」依次展示「停机实绩」「故障日志」「保养日志」「字段管理」。停机页面、后端归属和 Swagger 分组由 `auxiliary` 迁入 `maintenance`，沿用 `/api/v1/stop-records`、`stop_records` 及原记录 ID。「辅助管理 → 班组管理」沿用现有菜单、班次规则、路由和数据。保养日志延续已有的维保项关系与维护操作。

三类记录分别保存和查询。即使同一次设备故障造成停机，故障和停机也各自记账。停机时长取停机实绩，故障经过取故障日志。三个业务表之间无关联、同步或自动生成。字段管理提供一个管理员入口，包含三套独立字段配置。网页使用私有 API，SMA 和第三方使用公有 API。[辅助模块现状](../../backend/app/auxiliary/README.zh-CN.md) · [维保路由](../../backend/app/maintenance/api/routes.py)

```mermaid
flowchart TB
    W[网页登录用户] --> P[私有 API]
    S[SMA／第三方] --> I[公有 API]
    P --> V[按记录类型校验，新增时登记 source]
    I --> V
    C[管理员按记录类型维护字段] --> V
    V --> A[(stop_records)]
    V --> B[(fault_logs)]
    V --> D[(maintenance_logs)]
    D -->|沿用既有维保项关系| E[(maintenance)]
```

## 2. Human Owner 决策

Human Owner 已确认 D01–D04。消费方历史数据和真实调用方的核对结果归后续采用记录。

| 决策 | r1 已批准口径 |
| --- | --- |
| D01 停机对象 | 停机按产线记，拟用 `line_code` / `lineCode` 保存稳定业务编码。新网页录入和新公有 POST 要求产线编码。历史停机以及兼容的旧私有请求可缺省，页面显示「—」。故障按设备编码记。产线和设备编码由调用方或项目提供，本轮无主数据页面或外键。 |
| D02 两分钟口径 | 符合时间顺序的短停机照常记账。移除页面旧提示「停机时间 > 2分钟」。保留旧 `duration` 整数分钟及历史值。旧报表统计规则继续沿用。未来若采用门槛，按起止时间计算严格 `>120` 秒，另行确认统计范围。 |
| D03 外部认证与来源 | 公有 API 使用后端私有配置的机器 Bearer 凭据，逐类授予读或新增权限，凭据映射一个来源键。读权限覆盖被授权类型中的全部记录及已启用自定义字段，包含人工记录和仅网页可写的字段。部署方明确配置前默认不授予机器访问。网页新增由服务端填写 `web`，机器新增按凭据填写，例如 `sma`、`mes`。 |
| D04 停机兼容与切换 | 首版保留前端 `/auxiliary/stop`、路由名 `AuxiliaryStop`、页面键 `auxiliary.stop` 及旧私有 API 的 `auxiliary` 权限。页面归属以维保 manifest 和菜单体现。已有 `maintenance` 权限不自动获得停机操作权限。维保后端关闭时停机路由退出，班组 API 继续由 `auxiliary` 开关管理。现场是否另有旧调用方、旧时间口径或消费方授权配置，在采用前核对。 |

## 3. 数据与业务要求

| ID | 表与归属 | 字段与语义 |
| --- | --- | --- |
| R01 | `stop_records` · 现有表，迁入 `maintenance` | 保留 `id`、`start_time`、可空 `end_time`、`duration`（整数分钟）、`shift`、`operator`、`reason`、`stop_type`、`status` 和已有创建与更新时间。按 D01 增加可空产线编码。停机分类与状态兼容历史记录。 |
| R02 | `fault_logs` · 拟新增 | `id`、`equipment_code`、`fault_name`、可空 `fault_code`、`occurred_at`、可空 `recovered_at`、`status`、`created_at`、`updated_at`。首版状态拟用 `open`（待处理）和 `resolved`（已处理）。处理状态和设备恢复时刻各表示一项事实。 |
| R03 | `maintenance_logs` · 现有表 | 保留 `id`、`maintenance_id`、`maintenance_type`、`content`、`last_date`、`next_date`、`cycle_days`、`status`、`operator`、`remark` 及已有创建与更新时间。沿用 `maintenance_logs.maintenance_id → maintenance.id` 的非空外键，维保项查询、关联和保护规则沿用现状。 |

**R04 来源与写入。** 三张表各增加一个 `source` 列及一个自定义值 JSON 列，拟名 `custom_values`。`source` 只在新增时由后端填写，作为只读的列表、详情与查询字段。历史来源无法证明时留空，页面显示「—」。先前的空值在普通编辑时保留。私有与公有请求均由服务端保护该列，调用方提交 `source` 无法指定或覆盖它，公有接口拒绝此额外字段。每次成功公有 POST 新增一个独立 ID。首版范围包含来源列，排除来源登记页或表、外部单号、幂等键、回执表、自动重试、批量写入及 upsert。超时或丢失响应时，调用方先核对查询结果，避免直接重发造成重复。

**R05 字段定义。** 以 `maintenance_field_definitions` 保存每类定义，`(record_type, field_key)` 组合唯一。同一个键可以出现在不同类型。定义含稳定键、中文名、英文名、值类型、启用、必填、列表显示、列顺序、网页可编辑与公有可写。首版拟支持字符串、有限数值和布尔值，使用既有稳定键语法 `[a-z][A-Za-z0-9_]{0,63}`，保留系统字段名。配置可新增、修改展示及写入选项、停用和重新启用。已保存键和类型保持稳定，定义停用后保留历史值，首版无物理删除或键复用。

**R06 字段值。** 三类记录按各自定义检查 `items` 对象。未知键、停用键、类型错误及当前入口无权写的键返回 `422`，整次操作回滚。新网页和公有 API 创建时检查本入口可写的必填项。新网页提交 `items` 对象，空配置可传 `{}`。既有 `/stop-records` 与 `/maintenance-logs` 创建请求省略 `items` 时兼容原固定字段写法。私有 PUT 省略 `items` 时保留原值，提交部分字段时合并增量，非必填字段显式传 `null` 清空。停用字段的历史值在私有详情可查。公有 GET 按授权的记录类型输出已启用字段的值，可写选项只控制写入。稳定键大小写和下划线按原样保存和返回，由后端保护动态键免受通用序列化键转换。

**R07 时间。** 新业务时刻、创建时间和更新时间按 `Asia/Shanghai` 存储，MySQL 使用 `DATETIME` 并保留已有精度，适用的 SQLite 夹具使用含 `+08:00` 的 RFC 3339 时间文本。新请求使用带偏移的时间，在接入边界转换一次，API 业务时间输出带 `+08:00`。现有私有 `/stop-records` 兼容网页和已知旧调用方发送的无偏移时间，按上海业务时间解释。历史实际时区须先核对证据，迁移禁止批量推断时区或改写原值。验收覆盖存储、数据库默认时钟、时间范围过滤和浏览器显示。页面时刻为 `YYYY-MM-DD HH:mm:ss`，界面统一提示时区。结束和恢复缺失可以留空，有值时不得早于开始和发生。保养的 `lastDate`、`nextDate` 为纯日期，按 `YYYY-MM-DD` 传输。

## 4. API 与 Swagger

下表省略 `/api/v1` 前缀。私有记录入口支持列表和详情 GET、POST 新增、按 ID 的 PUT 和 DELETE。公有记录入口只支持列表和详情 GET、POST 新增。`{id}` 指所选类型表中的记录 ID。

| 业务 | 私有 API | 公有 API | Swagger 分组 |
| --- | --- | --- | --- |
| 停机实绩 | `/stop-records`、`/stop-records/{id}` · 沿用 | `/integration/maintenance/stop-records`、`/integration/maintenance/stop-records/{id}` | `Maintenance - Stop Records` |
| 故障日志 | `/fault-logs`、`/fault-logs/{id}` · 新增 | `/integration/maintenance/fault-logs`、`/integration/maintenance/fault-logs/{id}` | `Maintenance - Fault Logs` |
| 保养日志 | `/maintenance-logs`、`/maintenance-logs/{id}` · 沿用 | `/integration/maintenance/maintenance-logs`、`/integration/maintenance/maintenance-logs/{id}` | `Maintenance - Logs` |
| 字段定义 | `GET`、`PUT /maintenance/field-configs?recordType=…` · 管理员 | `GET /integration/maintenance/field-configs?recordType=…` · 已获该类读或新增权限 | `Maintenance - Field Configs` |
| 维保项 | `/items`、`/items/{id}` · 既有各方法 | 保养调用方使用预先配置的 `maintenanceId` | `Maintenance` |

**R08 私有接口兼容。** 既有方法、查询参数、响应外层、错误语义和授权基线沿用。`/stop-records` 使用现有信封。`/maintenance-logs` 的列表和删除使用现有信封，详情、新增、更新仍返回记录对象。新增响应字段可供原网页和新 UI 使用。保养日志保留既有「完成」操作、维保名称/编码查询及包含记录的维保项删除保护。新故障页面用 `maintenance` 权限，其页面可见性按现有 pageId 配置机制单独授予。认证、操作权限和管理员检查均在后端完成。公有机器凭据只用于已授权的集成路径。

**R09 公有接口。** 使用现有 Core 成功信封。POST 成功为 HTTP 200，`data.id` 为已提交的新记录 ID。GET 详情的 `data` 为该条记录，含 `id`、业务字段、`source` 和 `items`。分页 GET 采用 `page`（默认 1）、`pageSize`（默认 20，上限 100）、可选 `from`、`to` 和 `source`，返回 `data.items`、`total`、`page`、`pageSize`。`from` 与 `to` 是含等号的范围端点，按停机开始、故障发生或上次保养日期筛选，输入遵循 R07 时间或纯日期格式。排序按对应业务时间倒序，同一时间及缺失时按 ID 倒序。`recordType` 取 `stop-records`、`fault-logs`、`maintenance-logs`，公有字段定义 GET 返回所选类型的已启用定义，包含稳定键、双语名称、值类型、必填和公有可写选项。私有配置 GET 可查本类的启用和停用定义，PUT 保存该类完整定义集合并在一个事务内校验和提交，保留已有定义的键与类型。缺失或无效凭据为 401，有效凭据缺少本类操作权限为 403。授权后的详情缺失为 404，非法字段、时间、引用或筛选为 422。OpenAPI 写明请求、响应、权限、样例与错误。

调用示例使用合成编码。先查询 `/api/v1/integration/maintenance/field-configs?recordType=stop-records`，按定义上报 `POST /api/v1/integration/maintenance/stop-records`，再以返回的 `data.id` 读回。此例假定 `affectedProcess` 已配置为可写。

```json
{
  "lineCode": "LINE-01",
  "startTime": "2026-11-30T10:00:00+08:00",
  "endTime": "2026-11-30T10:12:00+08:00",
  "duration": 12,
  "items": {"affectedProcess": "入口送料"}
}
```

停机上报必填 `startTime` 和 D01 的 `lineCode`，其余沿用停机业务字段。`duration` 可按既有单位给出，传值时为非负整数分钟。网页已结束停机沿用起止时间差四舍五入到整分钟的计算口径。故障上报使用 `equipmentCode`、`faultName`、`occurredAt`，可选 `faultCode`、`recoveredAt`、`status`，默认 `open`。保养上报要求存在的 `maintenanceId`，可用现有保养业务字段，含 `content`、`lastDate`、`nextDate`、`cycleDays`、`maintenanceType`、`operator`、`status`、`remark`。各类都可附 `items`。

**R10 Swagger 和契约。** 停机的操作只出现在 `Maintenance - Stop Records`，原 `Auxiliary - Stop Records` 标签退出。三个记录分组下的操作摘要标明「网页」或「集成」，OpenAPI 对应声明用户登录或机器授权。班组相关的 `Auxiliary - Shift Teams`、`Auxiliary - Shifts`、`Auxiliary - Shift Rules` 保留原分组。公有合同置于根 `contracts/published/http-api/maintenance-records-v1/`，以可核对的 OpenAPI、双语使用说明和脱敏示例供 SMA 或第三方接入。

## 5. 网页范围

**R11 列表与弹窗。** 三页用现有壳层、主题 token、单卡列表的标题/操作、筛选与表格分页。列表提供类型适用的对象、状态、时间和来源筛选，展示自定义可见列，支持详情及按授权维护。表格复用既有本机列宽能力，列宽按页面和稳定字段键隔离，提供「重置列宽」及「恢复默认列宽」提示，宽表可横向滚动。详情与新增、编辑复用紧凑三段式弹窗，标题和页脚固定可达。详情只提供「关闭」，新增、编辑提供右对齐的「取消」「保存」。点击遮罩关闭，期间不提交操作。

**R12 配置界面。** 维保下的「字段管理」仅管理员可访问。三个选择项各展示对应定义，支持新增、编辑和停用。业务页的表单按本类可编辑规则渲染。可见文案进入对称中英文 i18n。对话中已确认的交互预览是风格参考，其演示数据、方案参考导航、原理图和接口示例归规格与合同文档。正式页面读取后端。参考[前端设计基线](../../frontend-js/DESIGN.zh-CN.md)和[本地字段管理](../ARCH-TASK-003-local-field-management/spec.md)。

## 6. 结构变更、风险与允许范围

**R13 加法迁移。** 使用显式 Alembic 后继新增两张表与指定列，保护原主键、历史值和既有外键。通过 `maintenance` 的 manifest 统一登记停机模型和路由。让 [已有报表源码](../../backend/app/reports/crud/async_efficiency.py)继续访问同一个 `StopRecord` 映射，核对 `model_requires` 与导出，保留已知直接 import 的兼容入口。仅注册一个模型和一组业务路由，报表模块保持现有禁用状态。Registry 启动与日常访问以实际结构兼容性为准，允许无关后继迁移推进全库 revision。

| 风险 | 验收和采用边界 |
| --- | --- |
| 接入超时重复创建 | 在公有合同明确普通 POST 行为，以读回和人工核对处理提交结果不明的情况。 |
| 旧权限、接口或时间口径受影响 | 在隔离环境用旧版本请求、页面授权以及带历史数据的夹具复验。真实采用前另行核对调用方、角色、历史时间、切换窗口、备份和恢复。 |
| 代码回退后使用新增记录 | 演练回退至兼容旧版源码并保留加法 schema 和新增数据。真实回退单独授权。回退及重新采用均核对 ID 和样本条数，降级处置避免删除新增业务数据。 |

通过批准后的 Development 写入限于下列面，按实际需要修改。

- `frontend-js/src/app/{auxiliary,maintenance}/` 的停机迁移、维保三页和字段管理。直接相关验证归 `frontend-js/tests/module-registry/`，公开说明归双语 `frontend-js/README*`，复用公共组件与工具。
- `backend/app/{auxiliary,maintenance}/` 的对应业务源码和双语模块说明。允许对 `backend/app/reports/` 的 StopRecord 导入或依赖声明做最小兼容调整。允许 `backend/alembic/versions/` 显式后继及 `backend/tests/`、`backend/tests_mysql/` 聚焦回归。机器凭据校验归 `maintenance`，按需在 `backend/settings.py` 增加该模块的配置接入，更新适用的 `backend/.env.example`、`backend/.env.docker.dev.example`、`backend/.env.docker.prod.example`，示例仅含安全默认和占位符。`backend/README*` 与 `backend/app/README*` 只同步受影响归属或配置说明。
- 根 `contracts/published/http-api/maintenance-records-v1/`、`contracts/README*`、结构变化对应 `CODE_INDEX.md` 及本任务的 `tasks.md`。独立 Verification 的结果写入本任务的 `checklist.md`。索引由协调人按实际阶段机械同步。

审批范围排除报表业务改写、两分钟统计开发、真实现场/SMA 配置联调、现有 dev/生产库迁移与历史写入、部署、发布及真实设备动作。共用认证或 Registry 规则需要实质性改造时回 PM 修订范围。实施读取 `backend-arch`、`frontend-ui`、`i18n-workflow` 和 `code-document-indexer`。技术自检归 Development，验收归 fresh-context Verification。

## 7. 验收标准

| ID | 隔离验收 |
| --- | --- |
| AC01 | 维保菜单四项和三张业务页路由、面包屑及实际数据请求正确。班组菜单、班次接口和 Swagger 标签可回归。旧停机直链与按旧 pageId 生成的菜单继续按授权访问。 |
| AC02 | 从含记录的旧库升级，确认停机和保养各自主键集合、历史字段值及维保项关联保留。验证空库初始化、单一 `StopRecord` 映射、旧报表导入兼容以及模块在兼容的无关后继 revision 下正常读写。 |
| AC03 | 验证三类私有 CRUD，旧停机和保养请求与响应外层保持兼容。存在日志的维保项删除受到原保护。三类分别新增、修改、删除后，其他两类记录保持隔离。 |
| AC04 | 管理员在不同类使用同一个键并配置不同标签/类型。验证配置与动态列互不影响、非法更新原子拒绝、停用保留历史、未知/禁用/越权 `items` 恰当拒绝、合法 `0` 与 `false` 保留、稳定键精确读回。普通用户无法直连配置写入。 |
| AC05 | 分别以合成网页用户和机器凭据新增三类记录，按 ID 与分页读回相应数据和正确来源。历史空值可读，更新保持来源。重复公有 POST 产生不同 ID，非法提交不留记录。验证无效凭据、错类型、仅读/仅写、篡改 `source`、越权访问私有路径和公有更新/删除均会被拒绝。 |
| AC06 | 验证上海时区的新旧写入、读回、筛选、纯日期语义和时序错误。浏览器与服务器时区不同仍得到相同结果。`119`、`120`、`121` 秒合法停机均可录入，既有整数分钟与历史记录仍可读取。 |
| AC07 | OpenAPI 路由方法唯一，分组、摘要、权限和示例匹配运行时。停机退出原辅助标签，三个公有入口只提供新增和读取，私有维保项继续在 `Maintenance`。校验公开合同链接和示例。 |
| AC08 | 在 `1440 × 900` 和 `1024 × 768` 验证浅色、深色的三类列表及字段管理。验证列宽拖拽、翻页/筛选/刷新/重开保留与恢复默认；长表单正文独立滚动，标题/页脚可达，遮罩取消不写入。核对中英文、空态、无权限和错误状态。 |
| AC09 | 使用所属工具链通过受影响的源码、API、Alembic、隔离数据库和构建检查。前端运行 `pnpm check:modules`、`pnpm test:modules`、`pnpm build`，后端按 `uv` 锁文件运行聚焦测试。报告环境、实际命令、退出码及隔离覆盖。真实采用与现场验证保持单独门槛。 |

## 8. 审批与交接

2026-12-01，Human Owner 请求起草，PM 建立 `ARCH-MAINT-001 r1`。

Human Owner 随后确认四项按草案执行，并明确批准 `ARCH-MAINT-001 r1` 按 STD 开始开发。Development 据此形成实施及兼容切换计划和 `developer_handoff`。交接后由 fresh-context Verification 按本规格验证，最终验收交 Human Owner。[开发流程](../../.codex/workflows/development-lifecycle-workflow.md)

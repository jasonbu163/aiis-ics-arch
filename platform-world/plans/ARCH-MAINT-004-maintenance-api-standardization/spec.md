Task ID: ARCH-MAINT-004
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-MAINT-004 r1，交 Development 按 STD 实施。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 维保业务编码及 API 命名试点
Owner: Platform World 维保管理
Acceptance Chain Reference: 本规格验收标准及 Development Lifecycle Workflow
Related Task: ARCH-MAINT-002, ARCH-MAINT-003

# 维保管理业务编码与接口规范化

第三方可凭产线、任务或设备编码查回多条记录。只在维保试点统一私有 URL、集成 URL 和 Swagger UI 分组。保留 ID 单条查询、既有数据、权限及第三方合同兼容入口。

## 需求与决策

1. 停机实绩新增 taskNo，故障日志和保养日志各新增 lineCode、taskNo。五列均可空、普通非唯一索引。沿用停机现有 lineCode，网页新增和公共新增必填，保留旧私有停机格式的可空兼容。设备编码、维保项引用及各记录原有必填规则不变。无跨模块外键、自动反查、补写、级联或按任务覆盖。每次 POST 新增一条，来源仍由后端确定。
2. 两字段为顶层系统字段。lineCode 沿用现有完整编码规则，去首尾空白，1–64 字符。taskNo 复用计划实绩 task_number 规则，去首尾空白转大写，匹配 `^[A-Z0-9._-]{1,50}$`。新增选填字段省略或 null 表示无值，更新省略保留、显式 null 清空。网页空输入按无值处理。非法编码或纯空白编码返回 422。历史数据不猜填，缺失显示「—」。迁移前核对现有自定义键冲突，不覆盖或提升 items 同名值，有歧义停止并报告。
3. 三页查询、重置、列表、新增、编辑、详情和对应私有 API、公共 POST 入参及 GET 出参同步。列表及表单首行先产线编码、任务号，再接原设备编码或维保项等信息。保留已有筛选、状态联动和只读标签、类型管理、自定义字段、菜单和中英文。公共 POST 继续返回原创建 ID 信封。保留私有保养详情及写入的原直接响应。
4. 以下路径省略 /api/v1。私有 CRUD 全部方法随表中基路径迁移，前端和仓内调用同步。旧私有入口作为隐藏兼容别名复用原鉴权和处理，避免影响旧客户端。字段和类型配置保留原方法。私有 Swagger 标签为 Maintenance - 后接表中名称，公共标签再追加 - Integration。

| 名称 | 原私有路径 | 正式私有路径 | 公共路径，前置 /integration/maintenance |
|---|---|---|---|
| Items | /items | /maintenance/items | 无 |
| Stop Records | /stop-records | /maintenance/stop-records | /stop-records |
| Fault Logs | /fault-logs | /maintenance/fault-logs | /fault-logs |
| Logs | /maintenance-logs | /maintenance/logs | /logs |
| Field Configs | /maintenance/field-configs | 原样 | /field-configs |
| Type Configs | /maintenance/type-configs | 原样 | /type-configs |

5. 公共三类记录保留 POST、GET 列表、GET /{id}，旧 /integration/maintenance/maintenance-logs 的上述三操作作为隐藏兼容入口，不重定向。配置参数及内部记录标识维持 maintenance-logs。保留公共两个配置 GET。维保项、故障和保养私有权限维持 maintenance，停机维持 auxiliary，配置维持管理员，公共仍免认证、仅限可信网络。禁止扩大公开字段范围或开放修改、删除。
6. 三个正式公共记录路径各追加 GET /by-linecode/{lineCode}、GET /by-taskno/{taskNo}，故障再追加 GET /by-equipmentcode/{equipmentCode}，共七条。返回列表分页信封，禁止将编码当作 ID。三类公共列表支持 lineCode、taskNo，故障另支持 equipmentCode，编码按完整值等值匹配。含斜杠等不能作为单路径段的合法编码走普通列表查询。专用查询支持 source、from、to、page、pageSize，路径条件不可被查询串覆盖。保留原私有筛选语义及公共停机 lineCode 查询。
7. 公共列表条件取交集再计数、分页，业务时间倒序、ID 倒序。page 默认 1，pageSize 默认 20、范围 1–100。无匹配返回 200、total 为 0、items 为空数组。from/to 两端包含，按 startTime、occurredAt 或 lastDate。时间戳入参带偏移，按上海时间转换一次，出参 +08:00，保养日期保持纯日期。
8. Swagger UI 显示 6 个私有和 5 个公共标签，18 个正式公共操作。摘要、参数、请求及响应示例准确，隐藏旧别名，无重复操作 ID。同步公开合同、示例及双语说明，明确旧路径兼容和新查询用法。

## 实施边界

仅限 platform-world/backend-python 的维保模块、对应 Alembic 单次增量迁移及相关测试，platform-world/frontend-javascript 的维保页面、调用、翻译和对应测试，contracts/published/http-api/maintenance-records-v1，以及直接受影响的维保引用、双语 README、PW PLAN、任务目录和 CODE_INDEX.md。保留已有工作树修改。技术交接采用 backend-arch、frontend-ui、i18n-workflow、interface-lineage-audit，文档按 project-governance。禁止全局重命名、修改权限 Key 或 .env、改造其他模块 API、增加来源登记、全局 Swagger 改版或私有专用查询。不得以全库 revision 限制日常运行。

## 验收标准

1. 在隔离 MySQL 上模拟含原记录和配置的升级，验证五列、索引、原值与空值，演练回退及再升级。核对已有停机报表与旧请求。不得在常驻库执行测试或迁移。若须新建 Docker 资源，先获专项授权。
2. 自动化覆盖七个入口、三类新旧 POST 和 GET、数字编码与 ID 区分、大小写规范化、非法值、近似编码、多记录、时间端点、交集、跨页与空页。对照别名及正式路径的响应、权限、字段可见性和写入次数，覆盖匿名、普通角色、管理员和越权拒绝。
3. 核对运行时 OpenAPI 与公开合同，浏览器实查 Swagger UI 分组、示例和免认证查询。在隔离环境验证三页新增、编辑清空、筛选重置、列表详情回读、旧记录、状态、配置和中英文，检查网络请求使用正式路径。按项目工具链执行范围内测试、构建、文档链接及差异检查。
4. Development 仅在精确批准后创建 tasks.md 并记录实际命令、环境、源码整合、结果和资源清单。developer_handoff 后由 fresh-context Verification 创建 checklist.md 独立复核。QA 通过后另行确认本机 dev 备份、迁移和只读回查授权，环境就绪再交 Human Owner 继续手测及最终验收。

## 风险、回退与待定项

新源码依赖新增列，隔离验证避免热加载影响常驻服务，目标切换前先核对版本和备份。异常时停止切换，恢复相容应用，优先保留新增列与数据。删除列有数据丢失风险，真实库恢复和降级另批。临时资源限仓根 .local/ARCH-MAINT-004/，登记并在验收后定向回收。旧别名退役时间、全局权限及其他模块推广另议。

## 修订与批准

2026-12-16 r1 初稿。Human Owner 同意启动试点并在调整后继续手测。

2026-12-16 Human Owner 原文「批准 ARCH-MAINT-004 r1，按 STD 开始开发。」范围不变，未授权真实数据库操作、发布或部署。

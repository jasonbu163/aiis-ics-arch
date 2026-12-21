Task ID: ARCH-MAINT-007
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-MAINT-007 r1，交 Development 编写双语手册及文档目录，交接后独立 QA
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 维保管理模块使用手册与可复用的案例写法
Owner: Platform World 维保管理
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-MAINT-002 r1、003 r1、004 r1、005 r4、006 r1

# 维保管理模块使用手册 · r1

## 1. 读者与交付

让操作员能沿网页登记、修改和查回一条记录，管理员能配置可选项目和扩展字段，接入方能用公共 API 完成同一业务并在网页核对。首页按这三种需求提供直达入口。沿用[排班手册](../../docs/scheduling-management-guide.zh-CN.md)的双语组织方式，其他模块可直接复用章节安排、案例表格和验收方法，无需另建通用模板文件或修改项目规范。

批准后仅交付 `platform-world/docs/maintenance-management-guide.zh-CN.md`、`platform-world/docs/maintenance-management-guide.md`，并在同目录 [中文目录](../../docs/README.zh-CN.md) 和 [英文目录](../../docs/README.md) 增加对应入口。两份手册互链。STD 角色文档和 PW 计划、任务目录按职责分阶段同步。

## 2. 章节方案

每个操作案例按「目的与角色 → 前置配置 → 页面位置或请求 → 填写值 → 保存后预期 → 回查与异常处理」展开。步骤编号，提供可复制输入和可观察结果。将日常操作放在技术参考之前。

| 章 | 内容与读者能完成的操作 |
| --- | --- |
| 1 业务流程 | 用一张流程图说明停机实绩记录停机区间、故障日志供处理后人工留档、保养日志可直接登记。三类记录独立，无强制串联或自动转单。 |
| 2 配置管理与字段管理 | 按实际页面列出查看、增改和管理员权限。配置停机类型和保养项目，演示编码、双语名称、排序、改名、停用及恢复。配置三类台账字段，解释启用、必填、列表、网页编辑和集成写入的区别。 |
| 3 停机实绩 | 新增、补结束时间、时长和状态、按产线与任务查回，核对分页、停用类型和非法区间。 |
| 4 故障日志 | 处理后登记故障、填写扩展字段，核对详情、设备、产线和任务筛选。区分故障时间与记录创建时间。 |
| 5 保养日志 | 网页登记、编辑日期和周期、清空周期、历史回显、项目启停、同设备再次登记。说明网页必选项目、公共新增项目可选，设备编码必填。 |
| 6 公共接口与 Swagger UI | 网页处理私有管理操作，Swagger UI 以 ` - Integration` 识别公共接口。列出 5 组私有与 5 组公共的对应关系，按资源索引 16 条公共路径、19 个操作，含 8 个业务编码专用 GET。 |
| 7 接入案例 | 三类台账各给一份完整 POST JSON、成功响应关键字段、按返回 ID 查回及适用的业务编码查询，展示组合筛选、空页、来源与网页对照。说明可信网络内免认证，公共只开放新增与查询，重复提交会新增，响应丢失先查回。 |
| 8 数据关系 | 用逻辑关系图和简表解释 `stop_records`、`fault_logs`、`maintenance_logs`、`maintenance_type_definitions`、`maintenance_field_definitions`。区分日志 ID、业务编码、类型码和 `items` 内的字段键。按实现标注实际约束，业务关联不推断外键。 |
| 9 排错与版本边界 | 从现象定位权限、配置、时间和查询条件。说明正式路径 `logs` 与配置值 `maintenance-logs`、字段与类型 GET 适用范围、保留别名及旧维保项 CRUD 404、旧 ID 请求 422。链接现行合同与恢复说明。 |

## 3. 贯穿案例及可核对结果

以下为 2026-12-18 本机联测历史快照。手册分别标明「当时观察」和「按现行合同整理的示例」。重做时使用获准的测试环境、独立测试编码和实际返回 ID，先核对已有配置和数据。示例不依赖开发库、截图、临时目录或真实账号。未留存的请求、字段值和响应不得写成实测原文。

- **停机**。[002](../ARCH-MAINT-002-stop-status-and-types/checklist.md)、[003](../ARCH-MAINT-003-stop-line-query/checklist.md)、[004](../ARCH-MAINT-004-maintenance-api-standardization/checklist.md) 的 `TEST-LINE-003`、`TASK-20261216-001`，12 月 16 日 11:30–11:55 为 25 分钟。每页 2 条依次呈现 `[3,5]`、`[4]`、`[]`，总数 3。停用 `electrical` 后历史可读，新写入 422，恢复后可写。另例 `TEST-LINE-005` 从 10:00 到 09:30 被拒，回查 0 条。
- **故障**。[006](../ARCH-MAINT-006-retire-legacy-maintenance-items/checklist.md) 公共新增 #3，主传动电机编码器信号丢失，当日 22:30–22:48（+08:00），`resolved`。设备和任务均为 `QA006-F-20261218-2334`，产线 `QA006-L-20261218-2334`。既有 `faultLevel=一般` 加 `operator`、`faultCause`、`correctiveAction`、`handlingResult` 共五项。明确合同示例只演示后四项，不假定五项已预置。
- **保养**。[005](../ARCH-MAINT-005-maintenance-items/checklist.md) 和 006 的 `motorLubrication` 从“主电机润滑”改为“主传动电机润滑”。停用后新增选项从 5 变 4，历史仍回显，编辑旧值置灰，恢复后可选。网页 #1 使用 `TEST-MOTOR-001`、`TEST-LINE-006`、`TASK-20261218-006`、`lubricantModel=Mobil Polyrex EM`。以上海业务日 2026-12-18 为准，剩余 8 天正常、7 天及当天即将到期，12 月 10 日加 7 天为 17 日已超期。区分零周期与清空周期，清空后网页隐藏日期和状态，接口为 `null` 和 `pending`。
- **再次登记**。公共新增保养 #2 沿用同设备、产线、项目及润滑脂型号，任务 `QA006-M-20261218-2338`，12 月 18 日加 30 天得到 2027-01-17。按设备每页 1 条依次为 `[2]`、`[1]`、`[]`，总数 2。对照 `integration` 与 `web`，原 #1 保持不变。说明跨日重做时按上海当天重算状态。

## 4. 验收与边界

| 编号 | 独立核对方法及通过条件 |
| --- | --- |
| AC1 | 从双语目录分别进入手册并切换语言。检查相对链接、锚点、图和表格，核对九章、案例参数与结果一致。其他模块可按同一格式复用步骤。 |
| AC2 | 对照[前端说明](../../frontend-javascript/README.zh-CN.md)、路由、页面与后端鉴权，逐项走读五页操作及权限，能定位输入、结果和恢复步骤。核对第 3 节历史锚点，独立复算时间、日期和分页。 |
| AC3 | 对照[公共合同](../../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md)、[OpenAPI](../../../contracts/published/http-api/maintenance-records-v1/openapi.json) 与现行路由，核数、校验方法、参数、示例字段层级和读回路径。离线解析两版全部 JSON 示例，检查自定义键前置条件及敏感信息。 |
| AC4 | 对照[模块说明](../../backend-python/app/maintenance/README.zh-CN.md)、模型和迁移核实五表、逻辑关联及退役边界。历史结论、可复用示例和版本差异可区分，冲突须列出并交 PM 处理。 |
| AC5 | Development 记录来源、检查命令、结果及限制，交接后由 fresh-context Verification 独立复核 AC1–5。核对差异范围，离线检查不宣称重新完成实机联测。 |

全程只做文档，遵守 `project-governance`，不改代码、配置、合同、历史任务或 BE-015，不启动服务、访问数据库、发请求、操作 Docker、写测试数据、提交或发布。回退只撤销本任务新增手册及其入口，保留任务证据。涉及功能变更另行立项。

## 5. 批准记录

2026-12-19（上海时间），主会话转达 Human Owner 原话「批准 ARCH-MAINT-007 r1，按 STD 开始编写双语维保管理模块使用手册及独立 QA，作为后续业务模块的文档样板。仅限文档，不修改代码及数据库。」

获批审阅稿 SHA-256 为 `4a6d1500baa2b4c9675f83dcc2eca3fa06bf3b62c4b942ddb69bf8dd02a9a58b`。本次仅登记范围批准与交接，最终验收待独立 QA 后由 Human Owner 决定。

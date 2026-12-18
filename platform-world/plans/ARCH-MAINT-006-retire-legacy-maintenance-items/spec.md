Task ID: ARCH-MAINT-006
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-MAINT-006 r1，交 Development 按 STD 开始隔离开发和验证，另批事项见第 6 节
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 旧维保项退役
Owner: Platform World 维保管理
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-MAINT-005 r4、ARCH-MAINT-004 r1、ARCH-BE-015 r1

# 旧维保项退役与保养日志验收

## 1. 基线与两项验收

[005 规格](../ARCH-MAINT-005-maintenance-items/spec.md)、[交接](../ARCH-MAINT-005-maintenance-items/tasks.md)、[独立 QA](../ARCH-MAINT-005-maintenance-items/checklist.md)及 [PW 计划](../../PLAN.zh-CN.md)记录 r4 已整合 31 个文件，dev 已迁移至 f68a51bd2390、切换 8000 / 5190，QA3 为 qa_passed，待终验。以包含未提交变更的正式树为准。本文不改变旧证据、批准记录或状态，不沿用 005 的操作授权。

006 r1 已获范围批准，替代 005 r4 从 r3、r2 继承的旧表、可空引用、凭有效 ID 省略设备编码、关联校验与查名、局部更新保留引用、并发删除保护、旧 CRUD 和相应兼容回归要求。vibe-l2-front-end 已退出支持范围。应告知其他调用方这是破坏性变更，需移除旧字段和筛选，改用设备编码、新项目编码及日志 ID。

剩余手测统一推迟到 006 正式整合并切换后，同一批记录可分别引用证据。

- **005 r4** 依据原 QA 验收当时的兼容行为。结合切换后的网页配置、快速登记、修改回显、公共回查及隔离故障留档证据验收延续功能。记录旧兼容已由 006 替代，不在新环境要求旧接口成功。
- **006 r1** 独立验收旧入口和依赖消失、数据保全、迁移恢复、合同与新旧请求结果。分别提交「最终验收 ARCH-MAINT-005 r4」和「最终验收 ARCH-MAINT-006 r1」给 Human Owner 决定，任一通过不自动关闭另一项。

## 2. 实施范围与可观察结果

路径均以 /api/v1 为前缀。起草阶段仅授权编写本规格。现已批准的隔离开发和验证范围限下表及直接相关测试、双语说明、结构索引、PW PLAN 与 plans/README 双语索引和本任务各角色文档。

| 表面 | 退役项与保留项 |
| --- | --- |
| platform-world/backend-python/app/maintenance | 从 manifest 移除 api/routes.py 的两套挂载。对 `/maintenance/items` 和隐藏别名 `/items` 分别删除集合 GET、POST 及 `/{id}` 的 GET、PUT、DELETE。共十个方法与路径组合，直接请求均应 404，无重定向、兼容占位或写入。保留 api/records.py 中的日志、字段和配置路由及原权限。 |
| 模型与依赖 | 删除 Maintenance 映射、包导出、专用 schemas、crud 和 services 的 async_maintenance、ReferencedMaintenanceError 及仅为旧引用存在的锁与删除保护。清除 records 各层的 legacy_items、名称和编码查找、旧筛选子查询与 ID 校验。逐项拆分 models/maintenance.py、schemas/maintenance_in、maintenance_out、maintenance_query 等混合文件，保留 MaintenanceLog 和有效导入。运行时、注册元数据及新库建模均不得再依赖旧表。 |
| 日志合同 | 保留私有 `/maintenance/logs`、`/maintenance-logs`，公共 `/integration/maintenance/logs`、`/integration/maintenance/maintenance-logs` 已有方法和别名覆盖范围。公共仅新增与查询。私有和公共新增均须提供去首尾空白后 1–64 字符的 equipmentCode，可重复。私有局部更新省略时保留原值，历史缺码可读可改，不推断编码。显式 null、空白和过长拒绝。 |
| 旧输入与输出 | 日志新增、修改出现顶层 maintenanceId、maintenanceName、maintenanceCode 即 422，包括 null、同时传有效设备码及对应 snake_case。所有日志列表和专用查询显式拒绝旧 maintenanceId、equipmentName（原按维保项名称或编码模糊匹配）及其 snake_case，返回 422，禁止静默扩大范围。所有日志响应移除上述三个旧字段，不能以 null 占位。保留日志主键 id、公共新增 data.id、分页 data.items、记录自定义 items 及原有字段规则，禁止递归清删同名业务键。 |
| 保养业务 | 保留 maintenance_type_definitions、配置管理保养项目 maintenanceType、启停和历史回显、停机类型、字段管理、权限与来源。网页仍要求设备和项目，公共项目可选，传入时沿用现有校验。保留产线、任务号、周期、操作人、日期、上海业务日计算和纠错。保留故障与停机语义，不新增故障实绩。 |
| 前端与文档 | platform-world/frontend-javascript/src/app/maintenance 下核对调用、表单、筛选和双语 locales，清除 maintenanceId 和确属旧项的 equipmentName 等废弃键，保留其他在用翻译。同步模块 README、受影响的前端 README、CODE_INDEX.md。核对所有正式与隐藏路由、Swagger 标签、说明、请求必填、示例、响应及组件引用。 |
| 发布合同 | 在 [maintenance-records-v1](../../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md) 原路径同步双语 README、openapi.json 和受影响示例，显著标明破坏性变化、旧版 Git 基线和调用方迁移办法。仅改仓内合同，不发布。核对运行时公开子集仍为 16 条路径、19 个操作、8 个业务键 GET。私有旧项 CRUD 不计入公共操作。 |

[BE-015 r1](../ARCH-BE-015-pw-api-standardization/spec.md) 仍为草稿。后续由其 PM 重核 6 个私有组去掉维保项后剩 5 组、5 个集成组及 005 新增按设备查询后的 8 个专用 GET（草稿写 7）。从 maintenance.records 的拟议 read/write 范围移除维保项，重核别名、能力矩阵、回归及整合前置条件。本任务不改该稿、不实施权限改革、不重写历史任务或迁移，不改外部项目、通用路由或无关业务。

## 3. 破坏性迁移与恢复

1. 仅在 backend-python/alembic/versions 新增显式后继迁移。实施前复核实际链、唯一 head 和 005 前置结构。遇并行分支或不符先停查明。运行时不得新增全库版本门禁。
2. 每次升级先核对实例、库、权限、时区、版本、表列、索引、约束和外键，查跨表引用、视图、触发器、存储程序、事件、脚本、导入导出和仍在用的调用方。停写并关闭热加载后，在首条 DDL 前再次核查并保持写入隔离。迁移本身也须在破坏前检查，不能只靠旧快照。
3. **两项必须同时为零**。统计 maintenance 全部行和 maintenance_logs 中 maintenance_id IS NOT NULL 的行（含孤立值）。任一非零、依赖未解除、检查权限不足或结构异常，均须在首条 DDL 前停止，报告脱敏数量、样例 ID、依赖与版本，另议处置。禁止自动解绑、映射、清空或强删。仅有正常设备日志允许继续。
4. 先做本次全量一致备份，登记校验和、恢复位置、旧源码与服务版本，在独立库试恢复、比对并试升。通过后仅删除 ix_maintenance_logs_maintenance_id、maintenance_logs.maintenance_id 及空 maintenance 表和其自有索引。比对保留表行数、主键集合、逐行业务值、时间、自定义 JSON、项目及字段定义、设备非唯一索引，保证保留数据无变化。
5. MySQL DDL 可能部分提交。任何失败立即维持停写，记录实际结构和 revision，禁止盲重跑或 stamp。隔离验证安全降级重建 005 空表、原索引及可空列（全 NULL、无物理外键），再升级。若无法无损降级或已部分执行，异库恢复核验后按获批方案配套回切旧源码与库。已有切换后新写入时先保护增量并取得恢复决定，禁止旧备份覆盖新业务。

## 4. 开发自测与独立 QA 的共同验收矩阵

两方各自在专属隔离环境对同一候选执行，记录命令、退出码、请求与响应摘要、读回 ID、版本和限制。测试范围含 backend-python/tests/test_maintenance_records.py、tests_mysql/test_maintenance_records_mysql.py、受影响的装配及权限测试、frontend-javascript/tests/maintenance-log.test.mjs。将旧兼容正例改为退役断言，保留前序迁移夹具和历史证明。

- **AC1 数据库**。隔离 MySQL 空库走完整升级链，并从 005 前序结构带正常业务记录升级，验证新库与升级库一致、保留数据可读写、降级再升级与备份恢复。分别构造旧表单独有行、非空孤立引用、有效引用、意外依赖及结构漂移，断言均无部分变更。SQLite 和静态检查不能代替 MySQL 证据。
- **AC2 保养公共接口**。在隔离库用 [四字段示例](../../../contracts/published/http-api/maintenance-records-v1/examples/maintenance.json) POST，另带 lineCode、taskNo、合法 items 连续登记同设备同项目，确认不同 ID、历史不变、source=integration。按 `/{id}`、`/by-equipmentcode/{equipmentCode}`、`/by-linecode/{lineCode}`、`/by-taskno/{taskNo}` 和组合列表回查。验证精确匹配、先筛后计数、日期和 ID 倒序、小页跨页无重漏、空页、无匹配和不存在 ID。核对网页记录 source=web 也可回查。
- **AC3 负例与退役**。两组 CRUD、两端日志及别名逐项按第 2 节检查状态码、无副作用和无旧字段。覆盖设备缺失、空白、null、64/65 字符、停用或未知项目、非法日期、负周期、越界、未授权自定义字段和私有权限。验证导入注册、模块禁用、无旧表 SQL、Swagger 与发布合同一致，保留 005 日期边界、零周期和历史空码行为。
- **AC4 故障日志补验**。在隔离环境按 [故障留档示例](../../../contracts/published/http-api/maintenance-records-v1/examples/fault-archive.json) 和字段示例配置，验证公共 `/integration/maintenance/fault-logs` POST、ID、设备、产线、任务号专用 GET、组合分页、非法输入及网页互读。核对 operator、faultCause、correctiveAction、handlingResult 在 items 中原值回显，停机接口回归无变化。
- **AC5 页面与交付**。以 uv、pnpm 做相关编译、单测、构建、双语及链接检查，浏览器核对管理员配置、操作员选择、启停、历史回显、上海当天及登录人默认值、重复登记和修改。核对候选与正式树差异、启动入口、可回退版本和目标可用性。未获环境授权时明确阻塞，不以跳过代替通过。

## 5. 切换后联测与授权

开发与 QA 不写 dev。待独立 QA 通过、另获正式整合与 dev 迁移及切换授权并完成第 3 节后，主会话核对实际入口和目标，再安排以下操作。

1. **Human Owner 仅做网页手测**。在配置管理新建并调整保养项目，在保养日志新增、修改并核对回显。主会话优先用该记录 ID 和实际填写的业务键回查，不要求用户调用 API 或造故障数据。
2. **主会话负责 dev 公共 API**。先只读核对字段配置、保养日志及现有故障记录，按可用键核对详情和列表。缺数据的路径说明覆盖缺口。不得用网页记录证明 dev POST 成功。优先以隔离写入证据覆盖重复和异常场景。
3. **真实写入默认零条**。如需验证 dev POST，执行前逐项提交实际地址、展开后的唯一标记、日期、已启用项目、字段要求、数量、读回及清理权限，另获明确授权。建议仅一次 `POST /api/v1/integration/maintenance/logs`，样例 `{"equipmentCode":"QA006-<批次>","maintenanceType":"daily","lastDate":"<上海当天>","operator":"QA006","lineCode":"QA006-L","taskNo":"QA006-<批次>"}`。先确认无冲突，超时先查重，不自动重发。故障默认只读，如另批最多一次 `POST /api/v1/integration/maintenance/fault-logs`，样例 `{"equipmentCode":"QA006-F-<批次>","faultCode":"QA006","faultName":"联测","lineCode":"QA006-L","taskNo":"QA006-F-<批次>","occurredAt":"<实际时间带+08:00>"}`。不为联测修改 dev 配置。
4. 写入前确认已有获授权的私有删除路径或明确保留决定。主会话记录返回 ID 和读回结果，仅在清理获批且 ID、标记、来源、内容均未变化时，通过私有 DELETE `/api/v1/maintenance/logs/{id}` 或 `/api/v1/maintenance/fault-logs/{id}` 定向删除，复查 ID 和列表。无法确认即停报残留，不直改库、不扩展公共删除、不动用户记录或配置。

## 6. 批准记录与交接

- Human Owner 已接受第 2 节的 404 / 422、设备必填与项目可选的公共合同、现有 v1 路径显式标注破坏性变更。若要求另发合同版本或保留过渡期，先修订规格。
- Human Owner 在本会话的批准原文为「批准 ARCH-MAINT-006 r1，按 STD 开始隔离开发和验证，接受上述退役与合同方案。Docker、专属 MySQL 操作、正式整合、dev 迁移与切换、真实写入及清理另批。」本次仅批准隔离开发和验证，尚未最终验收。发布、部署、推送及生产操作不在范围。
- 获批后 Development 按 backend-arch、interface-lineage-audit、frontend-ui、i18n-workflow 与项目约定实施并创建 tasks.md。主会话按 project-governance 同步索引，审计实际差异。developer_handoff 后由 fresh-context Verification 独立创建 checklist.md，复核同一候选。实质变化回 PM 新 Revision。
- 未来临时资源限仓根 `.local/ARCH-MAINT-006/` 和独立登记的专属资源，保护 005 现场、备份及常驻服务。交接列明资源归属、保留原因和清退时点，终验且证据持久化后按授权定向清退。起草阶段无临时资源。

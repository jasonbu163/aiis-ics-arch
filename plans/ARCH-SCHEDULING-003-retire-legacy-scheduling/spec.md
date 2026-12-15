Task ID: ARCH-SCHEDULING-003
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 执行退役与正式 dev 迁移
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 通过正式 dev 的 Alembic 后继迁移清退旧辅助排班三表及其运行依赖
Owner: AIIS ICS Architecture 排班管理模块
Acceptance Chain Reference: 本规格第 5 节与 Development Lifecycle Workflow
Depends On: ARCH-SCHEDULING-002 r1 正式 dev 已采用 Scheduling，当前迁移基线 `ca43e5c82ad1`

# 正式 dev 旧排班退役

## 1. 基线与授权

- [002 规格](../ARCH-SCHEDULING-002-dev-integration/spec.md)、[正式采用记录](../ARCH-SCHEDULING-002-dev-integration/tasks.md#正式-dev-采用)和[独立复核](../ARCH-SCHEDULING-002-dev-integration/checklist.md)记录了新排班启用及旧表保留策略。采用后正式库 `industrial_level_2_system` 位于本机 `3307`，实例指纹 `ac2319a3fdc8`，当时唯一版本为 `ca43e5c82ad1`。`shifts`、`shift_teams`、`shift_rules` 当时均为空，未回填。任何在线操作以前置核对的实际实例、库名、迁移版本、表和依赖为准。
- Human Owner 已要求删除正式 dev 的旧排班表及其中的旧测试数据，并授权更新 Alembic。迁移直接删除上述三表，旧行不导入新排班。新 `scheduling_*` 六表及其中的配置和记录应完整保留，包括 Owner 刚建的班组、版次与班次。若新表中发现以前回填的记录，则在证据中标出数量，按新表保护边界保留。
- 本轮正式库只读核对时，旧三表各 0 行，唯一可见外键为 `shifts.team_id` 引用 `shift_teams.id`，未发现跨表外部引用或旧三表触发器。新表已有 4 个班组、1 个草稿版次、2 个班次和 1 个字段，排班记录为 0。Owner 正在继续手测，保护范围以执行时快照为准。
- 源码中的旧 `/shift-teams`、`/shifts`、`/shift-rules` API 仍使用旧表。旧 `/auxiliary/shift` 在已采用环境走新版书签过渡。维保有独立旧书签 `/auxiliary/stop` 和 `StopRecord` 兼容导入，清退范围与其分开。

## 2. 交付范围

- **R01 受控迁移。** 新增一条继承 `ca43e5c82ad1` 的显式向前 Alembic revision，保持单一 head 和既有 revision 内容不变。DDL 只删除 `shifts`、`shift_teams`、`shift_rules`，按依赖顺序先退役 `shifts`。不得以关闭外键检查方式越过依赖。正式操作限定已批准 dev 实例及 schema。使用显式目标身份核对和在线预检，检查前置版本、表清单、表结构及可见外键、视图、触发器、例程与写入者。目标错误、未授权非空库、意外依赖、缺表或部分状态在执行 DDL 前中止。当前主线和其他环境运行期仍按实际所依赖的表工作，服务启动与日常请求不依赖全库固定 revision。
- **R02 退役依赖。** 先收敛旧 API 读写和前端入口，再执行删表。已退役入口应按已记录的 404 或 410 行为结束，避免查询已删表和返回数据库错误。旧书签继续引导有权限的用户进入排班看板。未启用 Scheduling 时也不能加载已退役的旧表页面。同步处理直接依赖旧排班的 API 注册、运行期模型元数据、前端入口和测试，避免 schema tooling 再引入旧三表。历史回填脚本可保留为退役前维护路径，对缺失旧表的退役库必须明确结束。维保兼容导入、旧维保书签、菜单权限、Scheduling 公开和私有合同、回环监听和 UI 样式沿用现状。
- **R03 保护与恢复。** 在隔离库演练空表、带旧合成测试行、目标不匹配和意外外部依赖等路径。正式应用前保留三表定义、精确计数和可核验备份引用，审批已覆盖正式 dev 旧测试行清除。若检测出无法归类为此前已知数据的交叉引用或调用方，停止受影响的删除并报告。MySQL DDL 部分成功或结果不明时，按实际表清单与版本诊断，禁用盲目重跑、标记版本或全库覆盖。优先从受控备份恢复需要的旧表结构，且任何恢复操作须另行获得授权。迁移不得以降级伪造已清除的行。
- **R04 正式验证。** 验证旧三表及其运行引用已经退役，新六表结构、用户配置和排班记录保留，正式 `5190` 排班、能耗和维保入口仍可读。002 的 Owner 创建排班流程可继续，任何正式样例由 Owner 自行创建。以只读核对和隔离写入回归分别记录正式数据与功能证据。

允许触达排班清退迁移、旧辅助排班路由及直接调用、相应 model 注册、直接相关测试、双语模块说明及 `CODE_INDEX.md` 相关段落。保护其他模块已有改动。正式库以外的现有实例、001 与 002 的容器、卷、库、账号、手测记录及备份均保留。排除无关部署和服务切换、旧数据回填、清理测试资源、Git 提交与推送。任务临时证据存放在 `.local/ARCH-SCHEDULING-003/`。

## 3. 实施与切换顺序

1. 盘点旧表调用方和数据库依赖，核对正式 dev 只读数据与已完成手测状态。用独立演练数据先验证迁移、拒执行和旧路由退役行为。
2. 正式应用前核对库身份及精确 head，保留有校验结果的备份证据。确认旧写暂停并排空在途请求，正式服务加载退役后的调用路径，再对指定正式 dev 执行新 revision。保护用户刚建立的新配置。
3. 复查唯一版本、旧三表缺失、关键新数据、回环监听与实际访问入口。记录已执行与仍待 Owner 的动作。002 的正式创建练习与 003 清退分开验收。

## 4. 验收标准

| ID | 验收项 | 可观察结果 |
| --- | --- | --- |
| AC01 | 迁移链与保护条件 | 唯一新增 head 继承 `ca43e5c82ad1`。隔离可从前置版本清退空和合成旧表，身份错误、外部依赖及未经许可的非空库在 DDL 前拒绝。 |
| AC02 | 正式 dev 清退 | 备份引用与校验、目标身份、三表行数和依赖证据可核对。仅删除上述三张旧表及旧行。正式 `alembic_version` 写入新增 revision，其余业务表与新排班数据有清退前后核对，旧数据回填为零。 |
| AC03 | API 与页面 | 旧排班请求的退役结果稳定，前端从旧书签进入有权限的新看板或提示无权。新排班公私路由、版本配置、页面筛选与详情继续工作，维保和能耗读取回归通过。 |
| AC04 | 交付与恢复边界 | 记录迁移实际目标、部分失败处置、正式可用状态、隔离验证与 Owner 手测各自覆盖面，以及保留资源和证据。 |

## 5. 交接与批准历史

- 此次清退改变了 002 r1 的旧表保留约定。002 的采用与手测证据继续保留，003 单独记录相应的范围、实现与独立验证。
- Development 按 [Development Lifecycle Workflow](../../.codex/workflows/development-lifecycle-workflow.md) 和 `backend-arch` 执行。若调整前端书签或提示，遵循 `frontend-ui`、`i18n-workflow`。代码结构改变需同步相应索引，使用 Docker 库时遵循 `docker-project-ops`。正式验收由 fresh-context Verification 在本任务 `checklist.md` 记录结果后交给 Owner。

Human Owner 已批准精确 r1。获批草案的 SHA-256 为 `05ccdc2fa81813c0614988f2fd890f02d5496a5585800abd8430e2af3a2c1e21`。批准原话如下。

> 批准 ARCH-SCHEDULING-003 r1，按规格执行旧排班退役及正式 dev 数据库迁移。

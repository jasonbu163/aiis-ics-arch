Task ID: ARCH-SCHEDULING-004
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r1，交 Development 按 STD 编写操作手册
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 为排班配置人员、日常操作者及系统接入方提供双语操作手册
Owner: Platform World 排班管理
Acceptance Chain Reference: .codex/workflows/development-lifecycle-workflow.md
Depends On: ARCH-SCHEDULING-002 r1 正式 dev 采用及 ARCH-SCHEDULING-003 r1 旧排班退役
Related Task: ARCH-SCHEDULING-001, ARCH-ENERGY-014

# ARCH-SCHEDULING-004 r1 排班管理操作手册

## 1. 目标与基线

参照能耗管理手册的双语交付和示例编排，让首次操作的管理员能够配置排班、发布适用版次、创建和查回记录。为接入方说明公私接口、业务任务号口径和常见异常。以 002 正式创建路径、003 退役后事实、当前实现和已发布合同为准。[能耗手册](../../platform-world/docs/energy-management-guide.zh-CN.md) · [排班正式采用](../ARCH-SCHEDULING-002-dev-integration/tasks.md) · [旧排班退役](../ARCH-SCHEDULING-003-retire-legacy-scheduling/tasks.md) · [集成 API v1](../../contracts/published/http-api/scheduling-v1/README.zh-CN.md)

## 2. 需求与交付范围

- **R01 双语手册及入口。** 交付 `platform-world/docs/scheduling-management-guide.zh-CN.md` 与 `platform-world/docs/scheduling-management-guide.md`，在同目录中英文 README 增加入口，两份手册互链。主要读者依次为配置管理员、录入及查阅人员、集成开发者。按使用顺序组织章节，用一张关系或流程图说明班组、版次、班次、字段、排班记录与班次明细的关系，用参数表和一套贯穿全文的合成示例说明操作。
- **R02 首次配置与日常操作。** 覆盖看板、数据管理、配置管理三个入口，以及班组、版次、班次、自定义字段的配置和启用顺序。描述字段类型、启用、必填、列表显示和整条排班与按班次的作用范围。示例用白班 08:00～20:00、夜班 20:00～次日 08:00，填写班组、工作内容、生产目标、关联订单与任务号。明确所填字段的示例定义与模块默认定义，并以指定业务日期发布版次、录入、保存、看板点击日期、列表筛选分页、打开详情与编辑字段串起示例。记录每段操作的实际页面位置、填写值和可见结果。
- **R03 生效、停用与历史读取。** 说明草稿、复制、启用、生效日期、待生效取消与已生效版次停用的不同结果。说明无有效版次时新增受阻、历史快照继续可读、跨午夜班次归起始日及按时点查询的语义。用同一案例说明停用前后有效配置、历史记录与凌晨班次查询结果。
- **R04 公私接口与故障排查。** 列明 `Integration - Scheduling` 分组下六个公有操作，提供适配示例日期、版次、班组及字段定义的新增、等价重放、详情读回和跨日查询。说明采用后的公有接口免凭据，访问范围受部署网络控制。梳理私有操作与 `scheduling.read`、`scheduling.write`、`scheduling.config` 的权限对应。按现行实现覆盖 401、403、404、409、422、503 的典型原因与排查入口，区别业务错误信封和参数验证错误详情。旧排班 API 已返回 404，旧书签按权限衔接新版看板。[现行公有 API 合同](../../contracts/published/http-api/scheduling-v1/README.zh-CN.md) · [后端运行说明](../../platform-world/backend-python/app/scheduling/README.zh-CN.md)
- **R05 数据表与任务号口径。** 列出 `scheduling_main`、`scheduling_assignments`、`scheduling_versions`、`scheduling_shifts`、`scheduling_teams`、`scheduling_fields` 的职责、主要键、实际模块内关系及快照位置。说明 `taskNo` 是全场统一的业务关联标识，各模块可独立保存同一任务号。任务号分配与业务唯一性由管理规则保证，数据库无需为跨模块关联新增外键、唯一约束或级联删除。说明当前排班用整条排班自定义字段保存 `scheduling_main.items.taskNo`，其必填由字段配置决定。区分 `orderNo`、`taskNo`、`externalRef` 和排班记录 ID。订单可以关联多个任务号，钢卷号可作为本业务示例的任务号。既有排班模块内部约束按当前实现如实记录。

## 3. 实施与验证边界

- 实施范围为两份手册和同目录两份 README 的文档入口。项目台账与任务证据按 STD 角色更新。文档示例使用合成标识和参数占位，手册可独立于临时环境、凭据文件或录屏阅读。
- 界面提示、样式、权限、API 合同、代码、数据结构及迁移均在本任务范围外。跨模块业务联查实现、任务号校验与唯一性实现、回填或存量配置调整留作独立议题。验证采用当前合同、源码和已持久化验收记录，正式 dev 数据写入与服务操作不属于本规格。若需验证写入示例，使用获准的独立合成环境，记录实际证据覆盖面。
- 文档发现差异时以已交付行为与公开合同交叉核对，并说明复核口径。回退仅撤回手册及其索引链接。

## 4. 验收

| 编号 | 可观察结果 |
| --- | --- |
| AC01 | 两份手册从对应语言的 PW 文档索引可达，语言互链和引用可打开。图、参数表、步骤和 API 示例的中英文语义一致。 |
| AC02 | 按手册能用合成案例新建并启用一个含白班和跨日夜班的版次，区分整条字段与班次字段，创建排班后由看板和详情查回。每个关键步骤可识别实际页面、输入与预期结果。 |
| AC03 | 手册给出待生效版次取消、已生效版次停用、空档新增受阻和历史记录保留的可核对结果。跨日时点查询以上海时间为准，并解释班次起点包含、终点排除和多匹配结果。 |
| AC04 | 六个公有端点、私有权限、JSON 字段层级与 HTTP 示例经现行源码及合同复核。示例区分相同 `externalRef` 的等价重试与异载荷冲突，展示有效配置、班组来源、详情读回和跨日查询的参数。旧 API 退役及故障排查与当前行为一致。 |
| AC05 | 六张现行排班表的职责、内部关系和字段存储位置经 ORM 或 Alembic 复核。正文清楚区别业务任务号、人为唯一口径、订单与幂等键。跨模块无物理关联的原则与现有模块内部约束均准确呈现。 |
| AC06 | 对文档及入口做链接和格式检查。Development 记录用于证实案例与合同的一手来源及覆盖限制。独立 Verification 按 AC01–AC06 复核后交 Human Owner 终验。 |

## 5. 交接与批准历史

Human Owner 已要求按 STD 发起操作手册任务并先提供规格。Human Owner 已批准本 r1。由 Development 编写手册及双语索引入口并自检，随后进入 fresh-context Verification。清退及其证据由此前任务的收尾记录承载。

获批草案的 SHA-256 为 `f1cfb7cc19b2d3456f97e8ade65b9d9a7b514ef33438bcae2018d25f6711c750`。批准原话如下。

> 批准 ARCH-SCHEDULING-004 r1，按规格编写排班管理操作手册。

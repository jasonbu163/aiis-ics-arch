Task ID: ARCH-FE-008
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-FE-008 r1，交 Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: frontend-js 工作区切换上卡与业务列表分页规范
Owner: aiis-ics-arch 根项目契约与 frontend-js Core 设计基线
Acceptance Chain Reference: 本规格范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-FE-006

# 工作区切换上卡与业务列表分页规范

## 1. 目标与依据

Human Owner 已确认会话中展示的维保样式，并要求将约定写入根目录 AGENTS.md，同步更新 frontend-js 的 DESIGN.md 与 DESIGN.zh-CN.md。确认的样式是在同宽的上下卡内，上卡以靠左的独立按钮切换工作区，下卡的分页紧随表格并从左边缘开始排列。会话原型用示例字段演示组合效果。

[维保字段管理](../../frontend-js/src/app/maintenance/views/FieldsPage.vue)是独立按钮上卡的在用参考，[维保记录列表](../../frontend-js/src/app/maintenance/views/RecordsPage.vue)是分页的在用参考。字段管理当前直接展示整张字段表，记录列表提供每页条数选择。共享 frontend-ui 指导属于 AIIS 仓库的独立任务，双方按各自 Revision 验收。

## 2. 设计要求

1. 同页至少有两个当前用户可访问的独立工作区，且切换会更新下方主卡的相关标题、操作、工具或内容时，使用切换上卡。只有一个可访问工作区时直接展示主卡。同一数据的筛选或轻量视图切换仍适用现有的卡头或工具区规则。主卡可按内容采用原有的二段或三段结构。
2. 上卡采用紧凑的 BaseCard，与下方主卡同宽。上卡只承载切换按钮，常规宽度下单行靠左，与下卡标题及内容的左边缘对齐，窄屏允许按可用宽度换行。按钮互斥，使用公共 `card-action-segmented` 的独立按钮样式（项目现有 `card-action-segmented--independent`）与共享 `ActionButton` 的视觉和尺寸，当前主题参考高度为 40px。选中项采用主题主色，未选中项采用次要按钮样式，支持键盘操作及明暗主题。默认省略上卡独立标题与按钮共用底板。下卡标题居左、整卡操作靠右。
3. 业务列表采用分页时，在同一张主卡内紧随表格，整组沿表格左边缘按「总条数、每页条数选择、翻页」排列。翻页控件按「上一页、页码、下一页」组织。空结果仍保留位置与页大小选择，并按边界禁用不可用的翻页动作。维保记录列表的 10、20、50、100 条/页及默认 20 条/页可作为项目参考，具体档位和默认值按业务约定。现有不分页表格仍按其业务需求决定是否分页。
4. 根契约保留简洁的长期适用规则，详细布局、触发条件和例子由双语 DESIGN 承载。现有页面在后续获批范围内逐步对齐。示例中的业务字段、演示数据及表内纵向滚动不进入布局验收要求。

## 3. 写入边界

| 责任 | 允许路径与内容 |
| --- | --- |
| PM | 本任务 `spec.md`。 |
| Development | 根 `AGENTS.md` 的业务列表卡片布局节、`frontend-js/DESIGN.md`、`frontend-js/DESIGN.zh-CN.md`，及本任务 `tasks.md`。保留既有筛选、Tooltip、表格列宽与弹窗规则。 |
| Verification | 本任务 `checklist.md`。 |
| 协调者 | 根及 `frontend-js/` 中的双语 `PLAN.md`、`PLAN.zh-CN.md`，及根 `plans/README.md`、`plans/README.zh-CN.md` 中本任务对应的索引项，仅同步实际状态和已存在文档的链接。 |

保持工作树中已有并行修改。本任务排除业务页面、路由、共享组件、样式、模板、配置、测试、依赖、后端、数据和服务操作。现有页面差异由协调者在会话内只读盘点，页面整改另立范围。

## 4. 验收

| 编号 | 可检查结果 |
| --- | --- |
| AC01 | 根 AGENTS.md 明确新建或获批调整页面的切换上卡与分页默认规则，并指向项目设计基线。 |
| AC02 | 双语 DESIGN 一致描述工作区触发条件、只有一个时直接使用主卡、同宽和左对齐、独立互斥按钮与共享样式、窄屏换行和下卡分段。维保字段管理可作为上卡参考。 |
| AC03 | 双语 DESIGN 一致描述主卡内分页的位置、三类控件顺序、每页条数可选以及空状态。举例时明确档位为项目参考，并以维保记录列表作为在用示例。 |
| AC04 | 文档措辞与当前实现相符。维保字段管理只作为工作区切换参考，记录列表作为分页参考。未引入原型数据、强制表内纵向滚动或通用新增分页要求。 |
| AC05 | 对照批准的文件清单、工作前后差异、双语语义及新增或修改 Markdown 链接。执行 `git diff --check` 并记录实际命令、退出码和未执行项。本范围采用文档静态检查，前端构建和 UI 回归留给后续软件改造。 |

## 5. 风险与交接

主要风险是把预览组合当作已上线页面、将参考档位固定到所有业务，或覆盖当前工作树的既有文档修改。用在用实现分开说明参考、按业务选档和合并前后差异检查来控制。发现需要新增组件、调整主题或修改业务源码时，由 PM 另行核定范围。需要撤销时只还原本任务文档增量，保留其他作者修改。

Development 和 Verification 使用 `project-governance` 与 `frontend-ui` 的适用规则。Verification 在 fresh context 按精确 Revision 和 Development 交接独立验证。最终验收由 Human Owner 记录。

## 6. 修订与批准

2026-12-01（上海时间），PM 起草 r1，记录已确认的设计方向与本任务写入边界。

Human Owner 于同日明确批准两项独立任务的精确 Revision，原话如下。

> 批准 ARCH-FE-008 r1 和 FUI-004 r1

获批时本规格草案的 SHA-256 为 `0a5df80d4427da02c1f7ae39003283ac2a30a08f6dbcf48dca6de5596daef167`。该批准适用于本规格既定 r1 范围、写入清单和验收条件。交 Development 实施、自检并记录交接，再进入独立 Verification 和 Human Owner 最终验收。

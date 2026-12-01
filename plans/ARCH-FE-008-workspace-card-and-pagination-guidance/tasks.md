Task ID: ARCH-FE-008
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development, Human Owner
Handoff: 交 fresh-context Verification 独立复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 工作区切换上卡与业务列表分页规范 · 开发记录

## r1 实施

2026-12-01（上海时间），按 [获批规格](spec.md) 在正式 `main` 工作树更新以下文档。

- [AGENTS.md 第 10 节](../../AGENTS.md#10-业务列表卡片布局) 补充切换上卡的触发条件与默认布局，明确分页的卡内位置、控件顺序和空列表行为，并链接到设计基线。
- [英文设计基线](../../frontend-js/DESIGN.md) 和 [中文设计基线](../../frontend-js/DESIGN.zh-CN.md) 同步规定同宽上下卡、独立互斥按钮和窄屏换行，以及主卡内表格左下的分页。用维保字段管理说明上卡，用维保记录列表说明每页条数和分页。每页档位与默认值仍按业务需要决定。

Development 实施面为上述三份文档，保留原有筛选、Tooltip、列宽和弹窗规则。页面和样式属于此次只读参考。

## DEV self-check

环境为本地 Darwin arm64、Python 3.9.6、Git 2.50.1。验证针对交付工作树中的文档。

| 检查 | 命令及结果 |
| --- | --- |
| AC01–AC03 文字与双语一致性 | 读取修改后的 `AGENTS.md` 第 10 节和双语 DESIGN 对应两节，逐项对照 `spec.md`。核对多工作区、单工作区、轻量切换、二段或三段主卡，以及分页和空列表场景。 |
| AC04 在用参考 | `python3` 静态断言退出 0。确认 `FieldsPage.vue` 使用 `card-action-segmented--independent` 与 `ActionButton`，展示整张字段表。确认 `RecordsPage.vue` 在表格后且在 `BaseCard` 内使用 `total, sizes, prev, pager, next`，档位为 10、20、50、100，默认 20。 |
| AC05 写入范围与原有内容 | `git diff --unified=0 -- AGENTS.md frontend-js/DESIGN.md frontend-js/DESIGN.zh-CN.md` 退出 0。对照写入前捕获的正文，三个文件的目标章节以外逐字节一致。目标章节内保留任务前已有的标题帮助与筛选规则。相对于 Git HEAD 的差异包含任务前已有的业务列表章节。 |
| AC05 链接与格式 | `python3` 的相对路径与标题锚点检查退出 0。两个 AGENTS 基线锚点和双语设计中六个组件或页面链接均解析成功。`git diff --check -- AGENTS.md frontend-js/DESIGN.md frontend-js/DESIGN.zh-CN.md` 退出 0。 |
| AC05 候选标识 | `git rev-parse HEAD`、`git branch --show-current` 和 `shasum -a 256` 均退出 0，结果见交接。 |

本范围采用文档静态检查。前端构建、浏览器回归和业务数据验证留给页面改造任务。更新后的设计指导已在正式工作树可用。

## developer_handoff

- 任务 `aiis-ics-arch::ARCH-FE-008 r1`，批准后的 `spec.md` SHA-256 为 `5ae192ae8c86d3af96954b1988cb451bee81b273d1c81cf9c82d0a36a09bb6a8`。
- 交付工作树在 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，分支 `main`，HEAD 为 `2fb1e99677df38354d09f095580dedc067a5139a`。以下为带有任务前既有编辑的工作树候选指纹。

| 路径 | 写入前 SHA-256 | 候选 SHA-256 |
| --- | --- | --- |
| `AGENTS.md` | `a3566f77305701a225d07e75c8c875df27ecfa5c65e09bc2396923969a10242a` | `5a7703505092db815daf33c8d20caaa9e60ba1b82a7aab6d47a140c735205920` |
| `frontend-js/DESIGN.md` | `e12b5786e1a8d4e07aab41aeab651a09547a18a390b4e340b1854158709248e6` | `90e61da2d53596234a8ab38d57ceed31e8beb2be32c8f5396e90afbba0296cf2` |
| `frontend-js/DESIGN.zh-CN.md` | `83e3be7e53566be5ac1432c269b0fea36e548d0330f7dd3bf0384944b1a3415e` | `e6e55f5c82d2acabd4e8ea4a7dc9f97713f1197dd287b08900862c9afab63431` |

请 fresh-context Verification 核对精确候选、双语语义、链接和在用参考，注意区分维保字段管理上卡与维保记录列表分页。动态布局和业务行为仍需后续页面改造时验证。

无临时资源。

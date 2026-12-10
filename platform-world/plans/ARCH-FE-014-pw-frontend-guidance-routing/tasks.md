Task ID: ARCH-FE-014
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式 main 工作树已完成 r2 文档迁移与 DEV 自检，交 fresh-context Verification 核对 AC01–AC05
Workflow Mode: STD
Execution Mode: agent_team_same_session

# PW 前端规范入口迁移记录

依据[已批准的 r2](spec.md#8-human-owner-精确范围批准) §4 与 AC01–AC05。批准后的 `spec.md` SHA-256 为 `a46005eb02f08436c38e4b5b8ad54fd9d5a703d5daa611a9a6d737ef98eaa26f`。正式交付位置是本机 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，分支 `main`，基准 HEAD `66c8c5e7fbac7d10f4aa136b0305e6522b32af66`，交接为未提交工作树。

## 实施与逐项承接

1. 核对批准规格、固定历史对象及共享 FUI-014 r1 生效前置。完成工作树入链扫描后才编辑长期入口。对应 AC01、AC04。
2. 在 [AGENTS.md](../../../AGENTS.md#2-仓库边界) 设置一个按需入口，保留[第 10 节兼容锚点](../../../AGENTS.md#10-业务列表卡片布局)。把 PW 业务时间显示细则及项目约定放入[中文 README](../../frontend-javascript/README.zh-CN.md#pw-界面约定)和[英文 README](../../frontend-javascript/README.md#pw-interface-conventions)。对应 AC01–AC03。
3. 核对双语承接、应用接线及恢复对象，删除精确的两个 PW DESIGN 路径。协调者同步双语 frontend PLAN 的两个现行规范引用以及四个 PW 任务索引的 r2 行。对应 AC02、AC04、AC05。

| 旧双语 DESIGN 段落 | 新入口和接线依据 |
| --- | --- |
| 开篇及适用范围 | 双语项目入口接至共享 SKILL、FRAMEWORK 及 DESIGN，保留 PW Vue、Vite、JavaScript、Ant Design Vue 4.2.6、主题和 locale。新项目 TS 默认、获准 JS 和 Element Plus 存量入口分别链接。 |
| 主题、登录与顶栏 | 共享 DESIGN 的主题、登录、壳层和验收章节。PW 主题实底和色角色以 `theme.css` 为准，品牌区和盾牌链接登录页与 BrandLogo。导航、44 px 工具、EN／中、一次约 420 ms 转场、滚动与焦点回避、固定及浮动侧栏和玻璃降级链接 MainLayout、HeaderUtilityCapsule 与转场入口。README 保留三个视口、两种语言和主题、对比度及操作检查口径。 |
| 页面布局与工作区切换 | 共享工作区规则及 PW BaseCard、独立切换按钮、同宽上卡与主卡标题对齐。第二栏高度、圆角、字体和行高保存在项目约定。 |
| 业务列表卡片 | 共享表格、操作列和分页章节，PW 链接 PwListCard、PwPagination、列宽工具及操作列测宽。承接内边距、筛选与工具条、选择框及空态尺寸、Plan／Performance 长值、重置语义、分页、停机筛选分组及维保的档位。日期另列 PW 业务时间小节。 |
| 卡头、状态与操作 | 共享卡头状态、局部工具和行内动作规则，PW 保留 ActionButton 规格、刷新次序、行内组、页面组及详情／编辑／删除色角色。 |
| Tooltip | 共享帮助规则。PW 明确 Ant 及页面宿主、`bottomLeft`、`top`、焦点和 Escape，并链接 TaskPage。 |
| 弹窗布局 | 共享业务弹窗规则与 FRAMEWORK，PW 保留 `standard-form-dialog`、各尺寸、焦点与嵌套关闭。曲线设置对应逐字段一行与指标区，任务表单的清空更新字段草稿，批量字段编辑使用独立草稿。筛选、翻页、刷新保留草稿的约定适用于提供这些功能的弹窗。 |
| 维保字段管理 Ant Design Vue 试点 | 双语原业务段包含 `/maintenance/fields` 管理员范围、三个互斥工作区、本机列宽作用域、空表分页及重置、浮层、独立滚动及取消／失败行为，链接 FieldsPage。 |
| 任务质量 Ant Design Vue 变体 | 双语质量管理段包含 `/quality/list` 服务端筛选及翻页、本地化页长、任务号与目标分列余宽、固定操作列、日期／页长／帮助／布尔浮层，以及保存、草稿与离页清理，链接 QualityList。 |

## DEV self-check

| 验收 | 实际检查及结果 |
| --- | --- |
| AC01 | `shasum -a 256 .codex/skills/frontend-ui/DESIGN.md .codex/skills/frontend-ui/DESIGN.zh-CN.md` 退出 0，分别匹配规格 §5 的 `d93236dfed010ec06e1009431de18ff3d1c0b421ffe0e11eff8e34826565db59`、`ca88df181f2b6a04651211de94bff6a06f61e2bedf6cc164bcb60dd13c6c5ea9`。逐条比对旧根表格规范及 FUI-014 r1 获终验的共享第 39、42、43、50、52 行。适用表空态可重置且只清当前表，偏好按稳定字段本机存储并保持业务数据、配置版本和跨设备同步的边界，最右固定操作列按当页按钮及表头定宽、默认约 16 CSS px 每侧并保持可操作。现场工作树 Python 断言退出 0。根旧 §10 锚点可解析，根只保留一个 UI 条件入口，剥除批准范围内两处替换及 §8–10 后，其余根文字与 HEAD 逐字节一致。 |
| AC02 | 两条正式 DESIGN 路径已删除。以 `git show HEAD:platform-world/frontend-javascript/DESIGN.md` 及中文同路径对照上表，双语 README 项目段结构、行内标识、指定数字及语义对齐，原 README 既有行均保留。Python 断言退出 0。 |
| AC03 | `rg -n 'endInclusive\|RangePicker\|range-picker' platform-world/frontend-javascript/src/app/{plan,quality,acquisition-data}` 退出 0。TaskPage 为计划和实绩共用，TaskPage 和 QualityList 在存在终点时请求 `endInclusive=true`。采集历史的显式闭区间需要两个端点，允许相等与恰好七天，清空恢复最近 50 条。逐一复核 FieldsPage 与 QualityList 的宿主、Escape 与回焦逻辑、质量服务端分页及保存时的关闭限制，并核对双语手册和发布合同的默认半开区间。运行依据为 [ARCH-FE-013 r1 历史验收](../ARCH-FE-013-pw-date-ui-formal-integration/checklist.md#human-owner-最终验收)。 |
| AC04 | 实施前用 `git ls-files -z --cached --others --exclude-standard -- '*.md'` 和 Python 按实际相对路径扫描，744 份有效文件中 22 份有 45 个入链，分为 17 个现行、2 个双语互链、24 个历史引用及本批准规格 §1 的 2 个清退前输入。删除后同样扫描保留 24 个历史和 2 个批准输入，现行入链归零。新增的 95 个 README／AGENTS／PLAN 本地目标和锚点均可达，历史 §10 的原链接可用。初次用 HEAD 对比历史入链时识别到 ARCH-FE-008 验收追加段早于本次 DEV，按实施前工作树清点复核后脚本退出 0。旧链接包括验收登记时称「现行」的引用，由 README 历史入口按原版本查阅。 |
| AC04 恢复核对 | `git show <commit>:<file> \| shasum -a 256` 以四个文件核对规格 §4 全长指纹，退出 0。现目录的两文件在删除前与固定 `a7c0fddc1ce0e6b0cb4740b94eeedb7944e6c0bb` 文件逐字节一致，旧目录的两文件与固定 `2b4c529bb2980e8a57655834ea8216c3fcda5173` 指纹一致。本机 r1 原件 `archive-origin/ARCH-FE-014/r1/spec.md` SHA-256 为 `49b4eb3c32938572c18042b4d7101c25056b206b3e2cc927e94e4df126063079`，其 §8 批准、§9 前置和原指纹可读。 |
| AC05 | `git diff --check`、`git diff --cached --check` 均退出 0，`git diff --name-only HEAD -- platform-world/frontend-javascript contracts platform-world/backend-python platform-world/docs` 与未跟踪文件检查显示仅批准的前端 Markdown 路径有差异。未改应用源码、配置、后端、合同、业务手册、共享 Skill 或模板。`lsof -nP -iTCP:5190 -sTCP:LISTEN` 退出 1，当前无监听，本修订没有启动服务。 |
| AC05 治理索引 | `bash .codex/skills/project-governance/scripts/check-governance-bundle.sh . platform-world` 全仓退出 1，输出中本任务诊断 0 条、其他任务诊断 744 条（包含重复报告）。另用 Python 定向检查四个索引的 r2 状态、待验证文案、PLAN 精确 spec 链接和任务目录的 spec／tasks 链接，退出 0。任务文件加入后共复核 743 份 Markdown，AGENTS、双语前端 README／PLAN 与 tasks 新增的 101 个本地目标及锚点均可达。 |

## developer_handoff

Development 在正式工作树修改 `AGENTS.md`、`platform-world/frontend-javascript/README.md`、`platform-world/frontend-javascript/README.zh-CN.md`，删除同目录 `DESIGN.md` 和 `DESIGN.zh-CN.md`，新建同 bundle 的 `tasks.md`。截至交接，前三个文件的 SHA-256 依上述顺序为 `f6041e5021b35e607e04494dfb764d5dafaeca03cd6e397034e5e08c3f6bc965`、`d6eca8ee7fb5c17fd278c23816724d8326fb038b90a43fa4ac890955fcc4a272`、`29a1093690afe85188fab351895d1f16ec0fafea0f2e6a3b68a4399cacac6bdb`。交接的 `tasks.md` SHA-256 由协调会话随此工作树传递。独立 Verification 以本段精确位置、HEAD 和指纹定位实际文件与删除状态，再核对协调者维护的六个索引路径。

本次是静态文档交付。应用运行、浏览器、编译与现场环境沿用既有任务证据，未在 r2 重跑。现行规则链接依赖已安装 AIIS skill。历史链接依固定 Git 对象查阅，浅克隆须具备对应提交。工作树含其他任务已有修改，交接及后续复核按 r2 精确文件范围执行。

无本次 DEV 临时资源。PM 的 r1 原件继续作为批准历史证据保留。

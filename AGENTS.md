# AIIS ICS Architecture 项目契约

本文件是本仓库的中文 canonical 长期工程契约。通用方法来自已安装的 AIIS skills；稳定运行事实归根目录 README 与 PLAN；使用 3MD 的一次性任务范围、证据和验收只写入对应的 `plans/<task>/` 三文件；DIRECT 的当前会话记录按开发 workflow 执行。

## 1. 开始前必读

非琐碎工作开始前，依次阅读本文件、`README.md` / `README.zh-CN.md`、`PLAN.md` / `PLAN.zh-CN.md`，再阅读最近触达目录的 README 与 PLAN。STD 写入任务及 BACKFILL 回填现有任务时还必须完整阅读所属 `spec.md`、`tasks.md`，以及交接后由 Verification 创建的 `checklist.md`。

根目录只放跨仓库架构入口，不承载项目客户业务。公共模块可以包含可复用领域 Model / Schema / Service / CRUD 与业务 API；`platform-world/backend-python/app/energy/` 的能源单价及已批准公共业务切片属于已批准公共能力。客户专属规则、页面、真实数据与资源仍归消费项目。稳定的模块规则写在对应模块 README；持续工作的阶段状态写在 PLAN；具体范围和证据写在任务 bundle。

## 2. 仓库边界

- `platform-world/backend-python/` 是 FastAPI、SQLAlchemy、Alembic 和 Core Service 的源码。
- `platform-world/frontend-javascript/` 保持 Vue 3 + Vite + JavaScript 的 Core 前端模板形态。新增或重构页面优先遵循本项目的[前端设计基线](platform-world/frontend-javascript/DESIGN.zh-CN.md)（[英文版](platform-world/frontend-javascript/DESIGN.md)），沿用本项目的主题和共享组件。`/maintenance/fields` 采用[维保字段管理 Ant Design Vue 试点](platform-world/frontend-javascript/DESIGN.zh-CN.md#维保字段管理-ant-design-vue-试点)的页面组件变体，`/quality/list` 采用[任务质量 Ant Design Vue 变体](platform-world/frontend-javascript/DESIGN.zh-CN.md#任务质量-ant-design-vue-变体)。PW JavaScript 统一使用 Ant Design Vue，两条路由保留各自的设计变体。需要查看实现时，参考 `frontend-ui` 的[工业 JavaScript 模板](.codex/skills/frontend-ui/templates/frontend-admin-industrial-ant-design-vue-js/)。
- `automation-world/` 统一管理现场采集和语义映射。`automation-world/field-flow-studio/` 是 Field Flow Studio（FFS）。后续文档与任务统一使用 FFS，CA 仅用于指代历史名称和旧兼容入口。Field Flow 各运行时源码与 FFS 同属 AW。DAA/SMA 为独立工程，均不依赖 backend 进程内轮询 PLC。
- 旧布局的根 `tools/` 已退出当前仓库结构。项目级独立工具不默认导入后端、数据库或 `.env`。
- `contracts/` 是根目录 Core 跨运行时公开合同中心；源码版本由 Git refs 固定，不建立实体 `release/` 源码目录。
- `docs/` 保存跨仓库与流程类长期文档，由根目录 PLAN 统一管理，只建立双语 README 索引而不建立独立 PLAN。
- 项目客户模块、真实 PLC/数据库地址、输入工件、构建产物、日志和密钥不进入公开架构仓。

前后端模块采用 `app/<module>/.../manifest` 约定。后端 manifest 是模块向 Registry opt-in 的唯一入口；前端 route/locale、菜单、默认入口与权限装配共同消费模块 Registry。ARCH-FE-001 r3 的源码装配已通过独立 QA，Human Owner 最终验收仍由其任务记录，不将装配能力扩大为后端授权或生产接受。

`main` 是持续 Core 开发线；大版本维护线使用字面分支 `release/1.x.x`、未来的 `release/2.x.x`、
`release/3.x.x` 等，并只能在独立获批的对应大版本发布任务中 fast-forward。精确源码版本只由不可变的
annotated tag（例如 `v1.0.0`、`v1.2.1`、`v2.1.2`）固定；已发布 tag 不得移动、force-update、删除或
重建。源码不复制到实体 `release/` 目录，构建产物、GitHub Release 页面和部署状态也不属于源码定版
事实。创建或发布这些 Git refs 必须由独立获批任务明确授权，并由 Human Owner 手工执行。

## 3. 运行与安全边界

- 后端使用 `uv` 和仓库锁文件；前端使用 `pnpm`；Rust 使用 Cargo。
- 本仓使用Tauri的AW agent与工具，面向使用者的普通开发启动统一使用`pnpm tauri dev`。应用运行所需Cargo features由该应用Tauri配置统一传递，不要求使用者改换启动别名或手填驱动feature；专用测试、编译与打包命令在相应任务文档另行说明。
- FastAPI 请求线程不得轮询 PLC。新采集、重连和本地设备事实由独立 DAA 承接。FFS 的旧 CA 入口保留原 Rust/Tauri 直库快照兼容参考。Field Flow 是独立现场流程 runtime，具体读写、恢复与切换仍按各自获批范围。
- 未经独立批准不得恢复 Celery、Redis、Beat、Flower、Python Worker 或旧工业命令合同。
- 数据库表结构变化必须通过显式 Alembic / schema-maintenance 任务；模块 Registry 不自动建表。
- **数据库迁移与模块运行兼容性**。新增或调整业务模块时，启动和日常读写不得要求全库 `alembic_version` 等于固定 revision，也不得用全库 revision 白名单决定模块可用性。无关迁移推进全库 revision 后，模块所需的数据结构和业务约束仍兼容时，模块应继续运行，已有配置无需随全库 revision 同步更新。沿用必要的目标库身份、权限和业务校验；结构兼容检查按模块的实际依赖和需要设置，无需为每次请求统一增加表结构预检。修改模块依赖的表、列、约束或数据语义时，在对应迁移任务中验证受影响的读写。显式迁移和维护操作可按操作要求校验精确 revision。
- 示例环境文件只能使用占位符、默认关闭选项和通用权限；真实 `.env` 永不提交。
- 工具默认从自身 `inputs/` 读取、向自身 `outputs/` 写入；跨工具传递必须人工确认并显式指定路径。
- **独立后端服务日志**。本地开发入口的终端默认输出简洁文本。落盘日志和部署入口的标准输出（stdout）使用 JSON Lines（JSONL），每行是一条完整的 JSON 记录。
  本仓 `platform-world/backend-python/` 的 FastAPI 服务已采用此约定，本地开发入口为 `uv run run.py`。`platform-world/backend-csharp/`、未来 AW 的 Axum 后端及 AIW 后端按此约定规划。
  DAA、SMA、DS 沿用各自的运行日志约定。

## 4. 写入任务治理

写入型任务先遵循 [Development Lifecycle Workflow](.codex/workflows/development-lifecycle-workflow.md)：默认 STD，实际选择 `pm` / `development` / `verification` TOML 角色，Verification 使用 fresh context（工具支持时 `fork_turns="none"`）；明确 DIRECT 不用 3MD，明确 BACKFILL 先实施后真实回填，默认仅影响当前任务。只读讨论不启动团队或创建空 bundle；角色失败不静默降级，session routing/registry 不作为开发依赖。详细流程、旧工具兼容、通知和资源收尾归该 canonical workflow。

STD 遵循 `spec.md -> Human Owner 批准 -> tasks.md -> developer_handoff -> fresh-context Verification checklist.md -> Human Owner final acceptance`。STD 的 Revision、范围、allowlist、验收或风险发生实质变化时，停止写入并回到 PM 新 Revision。

STD 中 `tasks.md` 是 Development 的事实面；`checklist.md` 只能由独立 Verification 创建或更新。BACKFILL 的实际记录者和验证独立性按 canonical workflow 如实注明。QA 通过不等于 Human Owner 最终验收，也不授权发布、部署、数据库写入、真实设备操作或 Git/GitHub 推送。

## 5. 文档与代码质量

- 根 README/PLAN/CHANGELOG 与 [PW 部署和初始化说明](platform-world/deployment/README.md)（[中文版](platform-world/deployment/README.zh-CN.md)） 保持英文主文档与中文 pair；本契约中文为唯一执行语言版本。
- `docs/` 不替代 `contracts/` 或 `plans/`：公开合同继续归根目录 `contracts/`，任务范围、Development 证据与 Verification 结论继续归 `plans/`；运行与发布操作事实只归相应 README、PW 部署说明和当前任务 `tasks.md`。
- 用户可见文案必须进入 i18n，中文和英文键保持对称。
- 新增或修改的关键源码保持中文头部说明或现有文件风格；真实结构发生变化时同步维护 `CODE_INDEX.md`。
- 裸运行工具入口只显示帮助，不读取默认输入或产生副作用。
- 不运行全局 `/init`、`/document-init`，不把一次性任务内容复制回本契约。

## 6. 交付前检查

STD 交接或 BACKFILL 回填时先更新所属任务文档；三个模式均运行与范围匹配的静态检查、编译、单元测试和文档链接检查，记录真实命令、退出码、环境限制和未授权边界。发布版本、版本分支/tag、托管平台设置、Docker `up/down/build`、真实数据库迁移和 FFS 现场操作（含旧兼容入口）均需另行批准。

- **源码交付一致性**：开发默认在约定的交付源码工作树中进行。使用临时副本或其他隔离工作树时，须在交付和回收候选前，将应交付的变更整合至正式工作树，并核对其与已验证候选的一致性及实际构建、启动入口。变更已进入正式工作树且完成核对即可视为已整合，允许尚未 Git commit。整合受阻时，保留可恢复的候选或完整补丁，并在交接中注明位置和阻塞原因。
- **交付状态**：交接及任务结束时，分别报告正式源码是否已整合、验证在哪个环境完成及其结果、目标环境当前能否使用。待执行的迁移、配置或服务切换应写入交付结论。
- **临时资源落点与生命周期**：任务创建的临时工程、隔离源码、测试程序、运行环境、临时记录、测试数据、日志和构建产物统一放在本仓库根目录的 `.local/<任务标识>/`。适用于前端、后端、AW 各应用和运行时，以及其他工具链。`.local/` 按 Git 忽略。显式指定另建 Git worktree 时，其位置与清退按 worktree 流程执行。任务完成并验收后，先确认正式源码已整合、必要证据已持久化，再停止所属临时服务并回收该任务已无依赖的资源。确需保留的，记录路径、用途、原因和清理触发条件。整合与清退须保护真实配置、数据库和历史数据，以及其他任务资源。
- **隔离数据库的 Docker 资源**：启动时登记本任务专属的容器、卷、网络及端口。任务完成并验收后，按获批范围定向清退并逐项核对，保护常驻开发库、共享卷和外部网络。确需保留时记录资源标识、用途、原因和清退条件。执行与交接遵循[共享开发流程的任务资源收尾](.codex/workflows/development-lifecycle-workflow.md#任务资源收尾)。
- **临时资源收尾报告**：每次交接及任务结束时，在报告末尾列明本任务已回收的临时资源，以及仍保留的资源路径、保留原因和清理时点或触发条件。未创建临时资源时，注明「无临时资源」。

## 7. 时间与时区

本节是新增开发与后续触达旧模块时的统一时间合同，不代表既有实现和历史数据已完成整改，也不触发任务范围外的批量改造或数据迁移。

- 第一版项目业务时区与存储时区统一为 `Asia/Shanghai`（东八区，UTC+08:00）。后端、Tauri、数据库、API、UI、报表和业务导出遵循同一口径，不随访问电脑、服务器或容器的系统时区自动变化。
- 业务事件、创建、更新等日历时间统一按上海本地时间保存。MySQL 使用 `DATETIME`，保留原有精度；SQLite 时间文本使用携带 `+08:00` 的 RFC 3339 格式。不得在同一字段混存 UTC 和上海时间。
- API 与普通业务 IPC 的时间戳明确携带 `+08:00`。UI 时间输入、显示、日期筛选、自然日和班次统计均按上海时区处理。外部其他时区的输入在接入边界转换一次，禁止重复加减八小时。
- UI 中的业务日历时间默认使用 24 小时制 `YYYY-MM-DD HH:mm:ss`，显示到秒；仅在诊断或明确业务需求下显示毫秒等更高精度。显示精度不改变底层存储、API/IPC 原始值和日志保留的时间精度；时区及字段含义通过页面统一说明或字段旁提示交代，避免在每个单元格重复堆叠。
- 时间字段必须对应明确的事实语义，区分事件发生、采集、保存、实际更新和界面刷新时间；“更新时间”不得用界面刷新或查询时刻冒充。缺少真实日历时间时显示缺失状态，不猜测日期，也不直接把单调计数当日历时间格式化。
- 调整旧模块时，核对时间输入、生成、数据库默认值、存储、查询、API 与 UI 全链路；发现不一致，纳入当前任务整改。历史数据先确认原有时区，再制定显式迁移步骤，禁止盲目整体加八小时；数据库结构及历史数据迁移仍遵循本契约的任务与批准边界。
- 时区通过项目统一配置或公共时间工具管理，不在各模块散落硬编码。新项目可在首次写入数据前选定其他业务及存储时区；已有数据的项目改变存储时区，必须单独评估和迁移。
- Unix 时间戳、单调时钟、耗时、纯日期及需保留原貌的协议数据按自身语义处理，不机械转换成东八区日历时间。

## 8. 表格列宽与本机偏好

本节适用于新增开发与后续触达旧模块时的业务数据表。现有表格按当前任务范围逐步整改，不因本规则生效而触发任务范围外的全量改造。

- 普通业务数据列默认支持通过拖拽表头列边界调整宽度，同时设置合理的最小列宽；表格总宽度超出容器时允许横向滚动，避免内容被强行挤压。
- 选择框、序号、操作等特殊功能列可根据交互需要固定宽度，作为默认可拖拽规则的例外。
- 业务数据表至少保留一列可扩展的数据列，如名称、标识或备注。列宽合计小于容器时，由弹性列分配剩余空间，表头和数据行均铺满至右缘。拖拽和恢复列宽后仍须保留此行为。
- 业务表格设有操作列时，将其放在最右侧并固定在表格右缘。操作列按表头和当前页最宽的可见按钮组定宽，表头居中，行内按钮组靠右，默认左右各留约 16 px。单按钮列只保留按钮和两侧必要留白。剩余宽度由弹性数据列吸收。横向滚动时，操作列及其按钮保持可见、可操作。`platform-world/frontend-javascript/` 使用[共享操作列测宽](platform-world/frontend-javascript/src/components/common/useTableActionColumn.js)和 Ant Table 固定操作列。
- 用户调整后的列宽应在翻页、筛选、数据刷新及页面切换时保留，并在页面重新加载或应用重启后恢复。
- 列宽作为本机界面偏好保存，按应用、页面/表格及稳定字段标识隔离，不使用翻译后的字段标题作为存储键；不写入业务数据或业务配置版本，跨设备同步另立范围。
- 每张表提供“重置列宽”入口，清除当前表的本机列宽偏好并恢复默认布局。按钮提示使用“恢复默认列宽”。列结构变化时，失效的偏好回退到默认值。
- 拖拽、列宽记忆和恢复默认通过公共表格组件或公共列宽工具统一提供，页面不重复实现同一套机制。两个 Ant 变体复用公共列宽存取工具，表头上方的重置入口及固定操作列按[维保字段管理](platform-world/frontend-javascript/DESIGN.zh-CN.md#维保字段管理-ant-design-vue-试点)与[任务质量](platform-world/frontend-javascript/DESIGN.zh-CN.md#任务质量-ant-design-vue-变体)各自变体验收。

## 9. 业务弹窗布局与验收

本节适用于 `platform-world/frontend-javascript/` 中新建或调整的业务弹窗。现有弹窗随所属任务逐步对齐。

- 遵循[前端设计基线的弹窗布局](platform-world/frontend-javascript/DESIGN.zh-CN.md#弹窗布局)，以计划／实绩列表和本地字段管理的在用弹窗为参考。常规详情、查看、新增和编辑采用紧凑三段式布局，业务弹窗用 Ant Modal 和现有共享布局，维保字段管理与任务质量保留各自页面宿主。
- 常规 Ant Modal 的边框和阴影由内容面统一承载。标题靠左，与页面主卡标题同级。标题、正文和页脚的左右边距对齐，正文按业务含义分组。内容超长时正文独立滚动，标题和页脚保持可见、可操作。
- 页脚操作统一右对齐。纯查看使用只读展示，页脚只放「关闭」。新增和编辑的页脚放「取消」和主操作「保存」。使用共享 `ActionButton` 或该页面约定尺寸的 Ant Button。
- 按[前端设计基线](platform-world/frontend-javascript/DESIGN.zh-CN.md#弹窗布局)区分普通表单、只读详情、带表格弹窗和紧凑确认。可调列宽的弹窗表头上方放紧凑工具条。危险确认默认聚焦取消，页脚提供等效退出时省略标题栏关闭。
- 所有业务弹窗（含确认弹窗）都必须开启点击遮罩关闭。弹窗可关闭时，点击弹窗外部等同于「关闭」或「取消」，不提交表单，也不执行待确认操作。可关闭时 Escape 遵循同样规则，焦点返回触发项或所属区域。嵌套时最上层优先关闭，保留父窗草稿和滚动锁。新增或调整弹窗时一并验证。
- 交付前在浏览器按 PC 和平板横屏两个尺寸验收，覆盖浅色和深色主题。优先使用现场设备的实际浏览器可视区，设备未确定时用 PC `1440 × 900`、平板横屏 `1024 × 768`，单位为 CSS 像素。核对标题和页脚是否始终可达、正文能否独立滚动，以及字段、按钮有无截断或重叠。手机窄屏和平板竖屏在有明确使用场景时纳入验收。

## 10. 业务列表卡片布局

`platform-world/frontend-javascript/` 新建或调整的业务列表遵循前端设计基线的[工作区切换](platform-world/frontend-javascript/DESIGN.zh-CN.md#页面布局与工作区切换)和[列表卡片布局](platform-world/frontend-javascript/DESIGN.zh-CN.md#业务列表卡片)。

- 同页有至少两个当前用户可访问的独立工作区，且切换会更新主卡时，使用与主卡同宽的紧凑上卡。复用公共互斥切换，默认使用靠左的独立按钮，与下卡内容左边缘对齐。仅有一个可访问的工作区时直接展示主卡。
- 常规列表优先使用 [PwListCard](platform-world/frontend-javascript/src/components/common/PwListCard.vue)。无独立筛选时用两栏，有独立筛选时用三栏。筛选、表级工具、表体和页脚按[设计基线](platform-world/frontend-javascript/DESIGN.zh-CN.md#业务列表卡片)对齐。
- 标题、筛选、表格和分页使用一致的横向边距。简短的时间或筛选口径放在标题旁的帮助入口。
- `platform-world/frontend-javascript/` 新建或调整的复选框统一采用 [设计基线中的小方框样式](platform-world/frontend-javascript/DESIGN.zh-CN.md#业务列表卡片)。表格选择列的表头和行复选框均居中，选中记录时高亮整行，包括固定列。表单及表格内用于编辑布尔字段的复选框只显示控件自身的状态。
- 筛选区按卡片可用宽度成组换行。查询和重置优先与末组筛选同排，按钮成组靠右，并与筛选控件底边对齐。
- 列表采用分页时，在主卡内紧跟表格并与左缘对齐，依次排列总条数、翻页、每页条数。跳页启用时位于翻页组末尾，固定页长的场景省略档位选择。空列表保留已有控件并禁用不可用的翻页动作。详见[业务列表卡片](platform-world/frontend-javascript/DESIGN.zh-CN.md#业务列表卡片)。

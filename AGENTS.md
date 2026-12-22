# AIIS ICS Architecture 项目契约

本文件是本仓库的中文 canonical 长期工程契约。通用方法来自已安装的 AIIS skills；稳定运行事实归根目录 README 与 PLAN；使用 3MD 的一次性任务范围、证据和验收只写入对应的 `plans/<task>/` 三文件；DIRECT 的当前会话记录按开发 workflow 执行。

## 1. 开始前必读

非琐碎工作开始前，依次阅读本文件、`README.md` / `README.zh-CN.md`、`PLAN.md` / `PLAN.zh-CN.md`，再阅读最近触达目录的 README 与 PLAN。STD 写入任务及 BACKFILL 回填现有任务时还必须完整阅读所属 `spec.md`、`tasks.md`，以及交接后由 Verification 创建的 `checklist.md`。

根目录只放跨仓库架构入口，不承载项目客户业务。公共模块可以包含可复用领域 Model / Schema / Service / CRUD 与业务 API；`platform-world/backend-python/app/energy/` 的能源单价及已批准公共业务切片属于已批准公共能力。客户专属规则、页面、真实数据与资源仍归消费项目。稳定的模块规则写在对应模块 README；持续工作的阶段状态写在 PLAN；具体范围和证据写在任务 bundle。

## 2. 仓库边界

- `platform-world/backend-python/` 是 FastAPI、SQLAlchemy、Alembic 和 Core Service 的源码。
- <a name="10-业务列表卡片布局"></a>涉及 Web 或桌面前端设计、评审、实现或初始化时，按需读取 [frontend-ui](.codex/skills/frontend-ui/SKILL.md)。涉及 PW JavaScript 前端时，同时查阅[项目界面约定](platform-world/frontend-javascript/README.zh-CN.md#pw-界面约定)或[英文版](platform-world/frontend-javascript/README.md#pw-interface-conventions)。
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
- PW 新功能先由 TS + Python 实现并验证，再由 JS + C# 按同一业务规范、API 合同和验收用例独立复现。分版记录结果和差异，单侧通过只证明该侧。持久化只验授权方向。两端都获准读写时，用不同样本分别验证 Python 写、C# 读和 C# 写、Python 读。单方有写权时只测该方向。按适用范围核对业务键、字段、权限、状态、时间与错误语义。
- PW 在同一环境中两端共用一个 MySQL 业务库和同一组表，不设常驻第二库。共享库结构变更只走显式获批的 Python Alembic 迁移链。C# EF Core 仅映射既有结构，不自动建表、迁移或另建迁移链。现有 schema-maintenance 的 `initialize` 和 `upgrade` 直接按 SQLAlchemy metadata 补建缺失整表，不调用 Alembic，不得替代共享库迁移。已授权的隔离场景和非 DDL 维护范围不变。可按任务临时隔离验证。旧匿名 Plan 切片继续隔离。
- PW 每笔业务只经一个后端提交一次，禁止双写、失败换端补写和结果未知时自动重试。共库不代表会话互通，切换后重新登录。真实接入、写入、迁移和切换分别另批。
- 其他数据库表结构变化必须通过显式 Alembic / schema-maintenance 任务。模块 Registry 不自动建表。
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
- 时间字段必须对应明确的事实语义，区分事件发生、采集、保存、实际更新和界面刷新时间；“更新时间”不得用界面刷新或查询时刻冒充。缺少真实日历时间时显示缺失状态，不猜测日期，也不直接把单调计数当日历时间格式化。
- 调整旧模块时，核对时间输入、生成、数据库默认值、存储、查询、API 与 UI 全链路；发现不一致，纳入当前任务整改。历史数据先确认原有时区，再制定显式迁移步骤，禁止盲目整体加八小时；数据库结构及历史数据迁移仍遵循本契约的任务与批准边界。
- 时区通过项目统一配置或公共时间工具管理，不在各模块散落硬编码。新项目可在首次写入数据前选定其他业务及存储时区；已有数据的项目改变存储时区，必须单独评估和迁移。
- Unix 时间戳、单调时钟、耗时、纯日期及需保留原貌的协议数据按自身语义处理，不机械转换成东八区日历时间。

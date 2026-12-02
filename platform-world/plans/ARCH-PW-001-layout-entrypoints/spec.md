Task ID: ARCH-PW-001
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-PW-001 r2，交 Development 按本规格实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: PW 目录命名、源码和部署入口收尾，及现行文档与在办任务归属
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: 本规格第 5、7 节及 [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-GIT-001、ARCH-DOCKER-002
Created: 2026-12-02 Asia/Shanghai
Updated: 2026-12-02 Asia/Shanghai

# PW 目录、运行入口与文档归位 · r2 规格

## 1. 目标与基线

本任务对应总体整理第二步，吸收原第三步的 PW 在办计划部分。使已迁入 `platform-world/` 的各工程和部署入口使用当前路径，在 PW 建立现行文档与在办任务入口。公共契约及跨界任务由其现有归属承载。

- 当前 `backend-python/`、`backend-dotnet/`、`frontend-javascript/` 均已有工程。`frontend-typescript/` 拼写已正确，当前仅有双语空 README。
- 三份 Compose 已在 `platform-world/deployment/`。用本机 Compose 5.4.0 执行 `config --no-env-resolution --quiet` 均能解析，开发及生产解析出的现用 build 和 bind 路径仍有不匹配。文件还指向旧的 `./backend`、`./frontend-js` 和部署目录下的 `./runtime/backend/logs`。
- 根 `.dockerignore` 已移除。部署目录有原根文件的同字节副本。Python 后端及 JavaScript 前端各自具备项目级和 Dockerfile 专用忽略规则。
- 后端现役代码与测试部分路径按原仓根深度查找契约、前端模板或私有文件边界。搬迁后只排除 PW 会放宽仓内私有文件限制。
- PW 的 README、PLAN、任务目录和 docs 索引已有双语文件，部分为空。子项目已有说明含移动前的相对链接。根 PLAN 与目录保留了多个 PW 在办条目，另有跨界和已验收记录。
- `docs/multi-project-pm.md` 的本仓 dev 段落仍有旧 Compose 和 env 路径。通用项目模板及历史迁移说明使用的是各自的目录语境。两套平台操作手册的内容与证据约束详见第 10 节。

## 2. 需求

- **R1 工程命名**。将 `platform-world/backend-dotnet/` 原树迁到同级 `backend-csharp/`，保全源码、项目内名称、已获批的忽略规则、在途改动和本机资料。核对目标目录无冲突，现有工程的路径无活动运行依赖。TypeScript 目录沿用现状。
- **R2 Compose 路径**。以第一份 Compose 所在的 `platform-world/deployment/` 为相对路径基准。开发和生产 Python build context 指向 `../backend-python`，开发前端 context 指向 `../frontend-javascript`。各模式 env 文件、开发源码 bind、生产 `dist` 与 `nginx.conf` 均使用同一基准。生产 `/app/logs` 绑定 `../backend-python/logs/production`。同步准备步骤和环境文件分层，保留原项目名、服务名、网络、端口默认值、映像、卷键和 bootstrap 默认状态。
- **R3 Docker 忽略**。核对现行 Compose、当前构建命令和操作入口不以部署目录为构建上下文后，清退 `platform-world/deployment/.dockerignore`。应用项目级和 Dockerfile 专用规则继续随各自上下文。
- **R4 当前运行及测试路径**。修正后端查找根 `contracts/`、同级前端模板和临时公开测试夹具的来源。恢复私有 profile、凭据与恢复文件的全仓库排除范围。维持已批准的历史、独立候选和容器布局的判定，保留显式测试覆盖、文件权限、大小和数据库目标等隔离 gate。私有路径符号链接按解析后目标判断。
- **R5 现行入口导航**。同步第 3 节列出的当前 PW 目录、路径命令和入口索引。PW 双语 README 提供简短工程图及宿主机和部署入口。部署 README 明示命令起点及从仓库根通过 `-f` 的调用规则。原部署说明中涉及 AW Studio 的检查可改为链接到相应 AW 项目。
- **R6 全层级文档盘点与修正**。按第 8 节逐份读现用 PW README、前端设计与字段索引、后端打包与脚本说明、部署与路径命令。以实际源码树、公开示例、Dockerfile 和现行启动入口为准，修正旧路径、命令起点、相对链接和直接受迁移影响的说明。逐份登记核对结果，正确的内容保留原样。部署操作集中在 `platform-world/deployment/README*`，根与组件 README 链到相关段落。保留按步骤准备 env、显式迁移、按需创建账户、停止保卷、回滚范围与排障。C# 依工程现行配置写 README，待批准的原生配置方案仍标注为计划。TypeScript 双语 README 说明预留状态。
- **R7 PW 在办计划归位**。将第 9 节明确列出的在办条目的 PLAN 汇总与角色文档索引迁到 PW 双语入口，根 PLAN 和根任务目录各留一条 PW 导航。现有任务的 `spec.md`、`tasks.md`、`checklist.md`、补丁及证据保留原目录和内容，PW 索引直接相对链接。已有组件 PLAN 可保留自身基线及模块入口，并链入 PW 汇总。未来新立的 PW 专属任务使用 PW 或其拥有模块的 `plans/<task>/`。在办状态依据相同 Revision 的获批范围、交接、最新有效独立验证及 Owner 接受记录。已完成和跨界条目留原归属。
- **R8 PW 长期文档收录**。按第 10 节将 PW 专属计划与实绩操作手册的双语正文归入 `platform-world/docs/`，在旧地址保留链接。PW docs 新建双语导航内容，收录保留于根的共享文档和因在办验收暂留原位置的手册。两处索引定位唯一有效正文，发布合同继续归 `contracts/`。

## 3. 精确实施面

花括号只表示列出的文件名展开。每个文件限对应需求的路径改动，已正确的路径保留。

| 边界 | 精确路径与权限 |
| --- | --- |
| C# 目录 | `platform-world/backend-dotnet/` → `platform-world/backend-csharp/`。整个原树只作同级迁移，文档仅按本表和第 8、9 节调整。 |
| 部署 | `platform-world/deployment/docker-compose.{dev,database-only,prod}.yml`，仅调整路径与对应提示。`platform-world/deployment/.dockerignore` 按 R3 清退。 |
| 活动路径守卫 | 以下均相对 `platform-world/backend-python/`。`app/equipment_observation/profile.py`、`app/task/eligibility.py`、`app/plc_facts/{consumption_config,v2_config}.py`、`scripts/plc_facts_maintenance/source_registry.py`。如复用所需，可新增 `common/project_paths.py` 用于路径解析。 |
| 契约、模板和隔离验证 | 以下均相对 `platform-world/backend-python/`。`tests/module_admission_fixtures.py`、`tests/test_{acquisition_consumption_contract,acquisition_source_registry,business_integration_provider,energy_curve_groups,energy_price_api,energy_public_reads,energy_task_usage,equipment_observation_r10,generic_task_flow,maintenance_records,monitor_frontend_permissions,observation_write_sources,plc_facts_v2,quality_results}.py`、`tests_mysql/test_energy_sampling_groups_mysql.py`。只修相应源文件依赖。可新增 `tests/test_pw_path_migration.py` 验证既有测试未覆盖的新布局私有路径限制。 |
| 活动导航 | 根 `README.md`、`README.zh-CN.md`、`CODE_INDEX.md` 的 PW 路径及运行入口。PW 内仅写第 8 节列为允许调整的文件，范围限归位、链接、目录语境和运行说明。 |
| 部署与共享导航 | `docs/README{,.zh-CN}.md` 的 PW 手册/部署入口。 `docs/multi-project-pm.md` 中本仓当前 Core 的启动及部署入口（第 21 节），历史验证命令按第 8 节限定处理。 |
| PLAN 与任务目录 | 第 9 节所列双语汇总和导航文件，实施限冻结任务行及链接。旧 bundle 写入或物理搬迁为空集。 |
| PW 长期文档 | 第 10 节指定的两份原址、两份目标正文及第 8 节的索引和现行入链。 |
| 本任务角色文档 | 精确批准后 Development 写本任务 `tasks.md`，交接后 fresh-context Verification 写本任务 `checklist.md`。本规格及其批准记录由 PM 或 Human Owner 维护。 |

## 4. 范围与风险

- AW、AIW 的计划归属及实现、全仓历史修订、公共契约、`AGENTS.md`、其他仓库写入和忽略规则重整在本次实施面之外。ARCH-GIT-001 已获批的 C# 项目规则随树移动。
- BE009、BE012、ACQ002、ACQ003、ACQ004 等历史隔离 MySQL 场景按原记录的冻结布局和 gate 使用。现役引用审计要区分这些历史用途。MySQL 运行、迁移、回滚、Docker 构建、启动、停止、真实部署与 Git 暂存或发布需分别取得授权。
- 私有 `.env`、data、日志和现有环境应保全。验证使用合成数据、独立的干净任务环境及忽略规则核对，现有 `.venv/` 原地保留。回退只逆向本任务变更。发现冲突、活动进程占用或在途验收仍依赖拟调整的路径时，先保留该路径和并行改动，记录受影响部分。需要改任务、风险或写入面时交 PM 修订。

## 5. 验收

| ID | 可核对的结果 |
| --- | --- |
| AC01 | 新 `backend-csharp/` 为原工程完整迁移。用移动前后的文件集合和摘要核对源码、项目文件、锁文件与 `.gitignore`，记录批准面内的文档差异。私有文件仍受 Git 忽略保护。核验敏感输入的计数与状态，证据省略其内容。TypeScript 无新实现。 |
| AC02 | 三份 Compose 以脱敏 env 或公开示例通过 `config --quiet`，并核对解析出的 project name、服务、卷、启动前置、context、env 路径、全部 bind 来源及容器目标。源码上下文、Dockerfile、Nginx 配置和 env 示例可定位，生产 `dist` 与日志准备项按明确类型及文档核对，可用隔离夹具验证。确认不会因本次调整生成新数据库卷名。 |
| AC03 | 逐一对照当前构建入口和应用上下文。移除部署目录的重复忽略文件后，应用级和 Dockerfile 专用规则继续覆盖 env、私有数据、缓存及生成物。用 Git 只读检查和脱敏路径清单复核。 |
| AC04 | 用现有 PW Python 清单和 `uv.lock` 建立独立干净环境。以合成设置运行受影响的无数据库测试，覆盖契约、模块隔离和 profile 路径。核对新 PW 布局中仓内其他界的文件及指向仓内的符号链接仍拒绝，仓外合成文件按原条件判断。记录命令、退出码和测试数。 |
| AC05 | 静态核对现役 MySQL 测试的公开 fixture 定位及既有 guard，使用既有 pnpm 工具链核对前端模块测试。检查改动的活动文档链接、启动命令工作目录与正式树路径，记录差异、延期的运行验证和临时资源收尾。 |
| AC06 | Development 交接列全第 8 节冻结文件及结果，覆盖 PW 54 份 README、8 份相关说明和仓内 PW 外的现用入口。Verification 复核双语同义、命令起点与路径参数、公开 env 模板、三种 Compose 用途、产物/日志目录、回退与排障入口以及相对链接/锚点。历史说明与现行可复制命令按时点可辨。遗留链接若超出允许面，记录路径与原因。 |
| AC07 | 第 9 节冻结的在办任务各在 PW 双语 PLAN、目录有同一 Revision、状态、下一 gate 与真实文档链接。根只有 PW 汇总导航及原归属条目。比对实施前后旧 bundle 的文件集合与内容摘要，包括角色文档、候选补丁和证据。核对已完成、跨界、撤回条目仍留原归属，无虚构、重复或升级的状态。 |
| AC08 | 两份计划与实绩手册在 PW 各有唯一正文，原址和当前入口均可到达。双语配对、章节/示例语义与有效锚点保留。两个 PW docs 索引中的共享文档与设备状态手册仍指向根正文及既有入口。根与 PW 索引能到达部署的唯一操作说明，所有保留或调整的旧入链有可复核去向。 |

## 6. 实施与自检顺序

1. 核对正式树、Compose、文档与在办证据的基线，确认 C# 同级目标和手册目标无冲突 → AC01、AC07、AC08 的实施前证据。
2. 调整 Compose、Python 路径与测试。按 R3 核对后移除部署目录重复忽略文件 → AC01–AC05。
3. 核对并调整现用 README、入口和手册，归位 PW 的计划与文档索引 → AC06–AC08。
4. 核对正式工作树差异与验证候选，记录验证限制和临时资源收尾。运行态部署与数据库验证按独立授权处理。

## 7. Handoff 与批准

- 采用根契约、`aiis` 与 `project-governance`。Docker 配置遵循 `docker-expert` 和 `docker-project-ops`，后端路径与维护工具遵循 `backend-arch` 和 `backend-script-tooling`。涉及应用打包运行说明时采用 `backend-packaging`，实际结构索引采用 `code-document-indexer`。前端只核对现有工程、设计文档与测试入口。
- 实施批准口径为「批准 ARCH-PW-001 r2」。批准后 Development 维护 `tasks.md` 并交接，fresh-context Verification 按 AC 独立验证并写入 `checklist.md`。按角色证据同步 PLAN 和目录，由 Human Owner 最终验收。
- 2026-12-02 r1 由 PM 起草，草案 SHA-256 为 `07633763842a42071cdf890b4658eb34953c73d4f0d7b2f4d3da8a45ced79e75`。r1 的 C# 命名、Compose、Docker 忽略和 Python 运行/测试路径范围及 AC01–AC05 按上文保留。r1 未获精确批准，未进入 Development。
- 2026-12-02 用户要求分析调整 PW 全层级 README 和部署文档，收纳 PW 在办计划，补充 PW docs 收录。r2 在本规格引入 R6–R8、AC06–AC08 和第 8–10 节。
- 2026-12-02（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-PW-001 r2」。获批草案 SHA-256 为 `922b7ba7f170f638a9f6e21a031977d7241eeb0d88775598b0e3483a2cdecfe1`。交 Development 执行精确 r2，并按本节约定进入独立验证与最终验收。

## 8. README、部署与入口文档的冻结清单

`README pair`、`PLAN pair` 均指对应目录的 `.md` / `.zh-CN.md` 两份文件。下表路径相对 `platform-world/`，C# 行采用迁移后的路径。花括号仅展开列出项。Development 按表逐份核对并登记「已调整」「核对有效」或「保留时点证据」。新增、遗漏或超出下表的写入交 PM 修订。

| 位置 | 必读与可改内容 |
| --- | --- |
| PW 根、`deployment/`、`docs/`、`plans/` | 这四处的 README pair。PW 根说明工程地图、技术栈归属与入口。部署 README pair 收敛宿主机、三种 Compose、env 层级、启动依赖、显式迁移和运行说明。其余两对分别承载长期文档、在办任务导航。 |
| `backend-python/` | README pair、`BUILD.md`、`BUILD.zh-CN.md`、`alembic/README`。维护运行、打包、脚本位置与示例命令语境。 |
| `backend-python/app/` | 本层和 `{aiis_demo,auxiliary,energy,equipment,equipment_observation,maintenance,monitor,plc_facts}/` 的 README pair，另含 `MODULE_CONTRACT.md`、`MODULE_CONTRACT.zh-CN.md` 与 `{auxiliary,equipment}/plans/` 的 README pair。只纠正路径、入口和链接，保留模块含义及公共合同内容。 |
| `backend-python/scripts/` | 本层和 `{business_time_adoption,energy_price_retirement,plc_facts_maintenance}/` 的 README pair。核对工作目录、配置、运行形态及历史脚本的适用边界。 |
| `backend-python/tests/historical_observation/README.md` | 只读核对。保全历史验证说明与冻结布局。 |
| `backend-csharp/` | 本层、`plans/` 的 README pair 与 `CODE_INDEX.md`。核对现行 SDK/配置、启动/测试入口与任务记录链接。 |
| `frontend-javascript/` | 本层、`src/app/`、`src/styles/` 的 README pair，加 `DESIGN.md`、`DESIGN.zh-CN.md`、`FIELD_SETTINGS_GUIDE.zh-CN.md`。限定路径、文档入口及现行命令说明，保留设计规则和功能。 |
| `frontend-typescript/` | README pair。写清预留目录、当前状态与实际 JavaScript 前端入口。 |

本表共 54 份 README 和 8 份相关说明。任务记录、归档证据与本机 `data/`、`.venv/`、依赖、日志、构建输出从文档编辑面排除。核对环境模板只读公开示例。部署 README 可用仓库相对路径演示从根和从部署目录运行，不以某台机器的绝对路径为前提。

PW 之外的当前部署入口限根 README pair、根 `CODE_INDEX.md`、`docs/README{,.zh-CN}.md` 和 `docs/multi-project-pm.md`。多项目指南第 21 节改链到部署相应小节，保留已有片段定位、采用历史和语境。该指南第 13 节中迁移时的旧命令限加时点标注及现行入口链接，项目仓示例结构仍按原用途。对仓内其他世界、合同与邻近消费仓的实际链接做只读核对，范围外正文延后；已知的手册旧入链按第 10 节保全。

## 9. 在办计划收纳清单

归属以实际建设与验收对象为准。PW 提供的 HTTP 接口及合成消费者测试可归 PW。验收要求实际修改或联合验证现场端、跨界流程或根级工程契约时留原责任方。对照目前 bundle 的适用 Revision、有效验收分节和现有根索引，使用下列冻结清单，不通过名称前缀或单行索引推断状态。

下表原路径相对根 `plans/`，其中目录地址保持不变。相同 Revision 若先失败后通过，保留原失败记录并以最新有效证据汇总。实际实施前如看到状态或并行任务有变化，记录并按权威状态避免回退。若归类或实施面变化，交 PM 重新核定。

| PW 在办任务原目录 | 当前聚合状态 | PW 职责 |
| --- | --- | --- |
| `ARCH-TASK-001-generic-plan-performance` | r3 `qa_passed` | 平台计划、实绩及共享字段实现。 |
| `ARCH-TASK-002-shared-field-management` | r1 `qa_passed` | 平台共享字段设置和删除保护。 |
| `ARCH-TASK-005-plan-performance-number-rounding` | r3 `qa_passed` | 平台数值输入与存储。 |
| `ARCH-ACQ-002-legacy-projection-retirement` | r2 `qa_passed` | 平台旧入口及表清退，保留对原调用方的交接边界。 |
| `ARCH-ACQ-005-acquisition-source-deletion` | r1 `qa_passed` | 后端来源登记与 Web 查询。 |
| `ARCH-BE-001-role-api-permissions` | r3 `qa_passed` | 平台后端权限配置。 |
| `ARCH-BE-003-mapping-service-api-pilot` | r3 `qa_passed` | 平台温控服务 API 与数据库隔离验收。 |
| `ARCH-BE-006-mapping-business-api-expansion` | r1 `qa_passed` | 平台映射输入端点及业务页面，现场调用方实施另立范围。 |
| `ARCH-BE-007-csharp-backend-architecture` | r1 `owner_approved` | 平台 C# 架构设计，实施见 BE-008。 |
| `ARCH-BE-008-csharp-backend-plan-slice` | r1 `qa_passed` | 平台 C# 首期 Plan 学习切片。 |
| `ARCH-BE-011-dotnet-local-environment-loading` | r2 `draft` | 平台 C# 原生开发配置。 |
| `ARCH-BE-012-simplified-plc-facts` | r4 `qa_blocked` | 平台提供方，原隔离数据库矩阵仍待验证。 |
| `ARCH-DOC-002-plan-performance-user-guide` | r1 `draft` | 平台页面与 HTTP 手册及合成操作样例。 |
| `ARCH-DOCKER-002-reusable-deployment` | r2 `developer_handoff` | PW Compose 入口，仍待独立 Verification。 |
| `ARCH-ENERGY-011-external-energy-pricing` | r1 `qa_passed` | 平台能耗外部接口；候选采用待确认。 |
| `ARCH-FE-001-frontend-module-auto-assembly` | r3 `qa_passed` | 平台 Web 模块装配。 |
| `ARCH-FE-005-acquisition-data-module` | r2 `qa_passed` | 平台 Web 数据查询。 |
| `ARCH-FE-006-frontend-design-guidance` | r1 `qa_passed` | 平台 JavaScript 项目的设计基线。 |
| `ARCH-OBS-004-configuration-management-layout` | r1 `qa_passed` | 平台观测配置页面。 |
| `ARCH-OBS-005-write-source-registration` | r1 `qa_passed` | 平台观测登记及读写提供方。 |
| `ARCH-OBS-008-runtime-compatibility` | r1 `qa_passed` | 平台观测读写的运行兼容。 |

其余在办任务维持原归属。关键判断如下。

- `ARCH-ACQ-001` 是跨交付的路线，`ARCH-ACQ-008 r2` 实施并验收 SMA，`ARCH-OBS-001` 同时持有跨端设计、现场边界与分节验收，继续分别从根入口追踪。PW 相关文档可链接具体阅读入口，不合并验收状态。
- `ARCH-DOC-001`、`ARCH-MULTI-001`、`ARCH-MULTI-002` 涉及项目级或多界设计。 `ARCH-FE-008` 的范围同时覆盖根项目契约和前端设计基线。相关计划留根。
- AW、AIW、已经 `owner_accepted` 或归档的任务，以及已撤回改走 DIRECT 的 `ARCH-BE-013` 原记录保留原处。
- `ARCH-DOCKER-002` 的 r2 交接留原任务路径。其独立复验使用原批准候选及当时布局，当前 PW 布局验证归本任务。 `ARCH-ENERGY-011` 的候选补丁和摘要文件仍待采用，保留其相对定位。 `ARCH-BE-008` 的精确候选和 QA 记录按原位置追溯。 `ARCH-BE-011` 的 r1 冻结附件与 r2 草案均留原址，C# 更名后由该任务 PM 在启动前核对路径合同。 `ARCH-DOC-002` 待批准的文档范围按第 10 节由相应任务接续。

允许调整根 `PLAN{,.zh-CN}.md`、根 `plans/README{,.zh-CN}.md` 的上述汇总与 PW 导航。归位到 `platform-world/PLAN{,.zh-CN}.md` 与 `platform-world/plans/README{,.zh-CN}.md`，登记本任务，并分别链接原规格与真实存在的角色文档。已有 `platform-world/{backend-python,backend-csharp,frontend-javascript}/PLAN{,.zh-CN}.md`、`platform-world/backend-python/app/{auxiliary,equipment}/PLAN{,.zh-CN}.md` 只修相关路径及指向 PW 汇总的链接，保全既有基线；现有模块 `plans/README` 路径见第 8 节。角色文档尚未形成时显示真实待办，不填空文件。整个旧 bundle 的移动、复制与正文改写均在本 Revision 之外。

## 10. 长期文档收录及兼容路径

| 文档 | 归位及依据 |
| --- | --- |
| `docs/generic-plan-performance-guide{,.zh-CN}.md` | PW 计划与实绩操作手册。将两份正文归入 `platform-world/docs/generic-plan-performance-guide{,.zh-CN}.md`，原文件改为双语对应的轻量链接。SMA、MES 或 CA/FF 在示例中是 PW HTTP 调用方，手册通过 Swagger 模拟。 |
| `docs/equipment-status-process-monitoring-guide{,.zh-CN}.md` | PW 操作内容由 PW docs 双语索引收录，正文原地保留。ARCH-OBS-001 r12 的 Development 及独立 Verification 使用原地址并记录精确指南摘要，待该范围最终验收。公开的观察写入合同仍使用 `#registered-write-sources` 和 `#写入登记来源` 两个原地址。 |
| `docs/acquisition-data-guide{,.zh-CN}.md` | 包含 DAA 上报、SMA/CA/FF 读取及第三方操作，保留根正文，从 PW docs 相对链接。 |
| `docs/generic-task-workflow-discussion{,.zh-CN}.md`、`docs/equipment-status-process-monitoring{,.zh-CN}.md` | 跨端链路、过往方案和验证证据保留根正文，从 PW docs 相对链接。 |
| `docs/multi-project-pm.md` | 多仓架构与交付指南保留根正文。PW 部署和宿主机现行操作由部署 README pair 维护，PW docs 可同时链接共享指南及操作所在小节。 |

正文移动限上表计划与实绩手册的两份旧文件和两份目标文件。允许调整其现行入链的路径为根 `docs/README{,.zh-CN}.md`、PW 的 `docs/README{,.zh-CN}.md`、`frontend-javascript/README{,.zh-CN}.md` 和 `frontend-javascript/FIELD_SETTINGS_GUIDE.zh-CN.md`（后三类相对 PW）。迁移正文只调整相对链接，保全双语配对、标题、合同引用、示例和有效锚点。当前已知入链通过两份原路径到达，另核对未迁移手册的原锚点。SMA 现用手册和旧任务记录继续使用保留入口。旧路径的历史字节按原 Task ID 的证据与固定源码版本核对。PW docs 保持 README 导航，计划与事实记录归原任务。

`ARCH-DOC-002 r1` 草案限定两份手册在根的旧路径，尚未获得实施批准。其后续执行前由该任务 PM 修订精确路径并提交范围批准。当前迁移只归位操作手册，接续的接口、功能与内容更新按原任务另行推进。

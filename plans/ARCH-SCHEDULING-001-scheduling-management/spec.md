Task ID: ARCH-SCHEDULING-001
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r2，交 Development 按第 11 节开展隔离实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 独立排班管理、排班公私有接口及旧排班迁移
Owner: AIIS ICS Architecture 排班管理模块
Acceptance Chain Reference: 本规格第 2、9、11 节及 Development Lifecycle Workflow
Related Task: ARCH-MAINT-001
Created: 2026-12-14 Asia/Shanghai

# 排班管理 Scheduling · r2 规格

第 1 至 10 节保留获批 r1 的业务基线和原批准记录。r2 的实现及验收以第 11 节为准，继续适用未被该节替换的条款。

## 1. 目标与现状

在 PW 增加独立一级「排班管理」，在当前 Ant Design Vue 正式项目体系中交付排班看板、数据管理、配置管理。前后端目录、模块标识、i18n、权限、错误码命名空间均使用 `scheduling`，业务表使用 `scheduling_`。辅助管理菜单在新模块采用时隐藏，保留旧接口过渡、数据和旧依赖。Swagger 新接口独立归入 Scheduling。设计基准是仓库根 `.local/scheduling-antd-preview/app/` 以及同目录 `qa/` 中的 `calendar.png`、`records.png`、`detail.png`、`config.png`、`slots.png`。以下界面条款固化所需行为，候选与正式构建均可独立于预览运行。

| 现有实现 | 本期交付 |
| --- | --- |
| 辅助管理 → 班组管理，`/auxiliary/shift`，页面权限 `auxiliary.shift` | `/scheduling` 默认打开月历，三个独立页面与权限 |
| `shift_teams`、`shifts`、`shift_rules`，白班夜班占固定列 | 六张排班表，主记录与动态班次明细，版次、班组和字段定义 |
| 旧路由为 `/api/v1/shift-teams`、`/api/v1/shifts`、`/api/v1/shift-rules`，受 `auxiliary` 权限约束 | 分离平台用户 API 和授权机器 API，保留旧路由过渡 |
| 日历在已分页的列表上找同日首条，旧规则读取也不会生成排班 | 月历完整查月并聚合，同日多条可追溯。由用户录入、外部推送或历史迁移形成记录 |

现状可复查 [旧模型](../../platform-world/backend-python/app/auxiliary/models/auxiliary.py)、[旧路由](../../platform-world/backend-python/app/auxiliary/api/auxiliary.py)、[旧界面](../../platform-world/frontend-javascript/src/app/auxiliary/views/shift/index.vue)、[旧前端 manifest](../../platform-world/frontend-javascript/src/app/auxiliary/manifest.js)。

## 2. 隔离开发、整合与清退

手测保护是实施约束。当前 `run.py` 启用 Uvicorn reload，正式 Vite 有源码监听且默认指向本机后端。源码、路由、权限配置或共享数据库结构变化都可能影响手测。正式工作树已有其他任务的未提交修改。

| 阶段 | 许可及交付条件 |
| --- | --- |
| PM | 写入本规格供精确版本批准。业务实现、Docker 和服务调用尚未启动 |
| 隔离 Development | 收到对本任务 r1 的明确批准与任务专用 Docker 启动授权后，前后端都在 `.local/ARCH-SCHEDULING-001/` 的隔离源码副本开发。以可定位的 Git 基线开工，并记录必要的已授权前置差异。交付补丁、隔离浏览器入口、接口与迁移结果、资源清单及可复现命令。正式前后端业务代码、运行配置、服务和库维持当前手测状态 |
| 候选 Verification | 接收精确候选与 Development handoff 后，由 fresh-context Verification 独立验证。记录隔离验证结论、前后端联调结果和整合前留待验证的事项。保留候选、必要环境和补丁，等待 Human Owner 明确指定目标工作树、候选及整合时机 |
| 正式源码整合 | 依据后续单独明确的 Owner 指令，将已验证的范围整合至指定正式 dev 工作树。先核对目标分支、未提交修改、当前 Git 基线、重叠文件、Alembic heads 和实际启动入口。保护其他任务未提交工作。对安全可解的漂移在候选上适配和复测，对语义、验收或 allowlist 的实质变化提交 PM 修订。完成后核对正式 diff、正式源码 build、迁移链和实际入口，以 fresh-context Verification 复核整合及变化面。必要的运行验证继续指向隔离库或隔离验证副本 |
| 终验与清退 | Human Owner 最终验收、正式源码一致性核对和必要证据持久化后，依据明确的任务资源清退授权处理登记项。停止本任务进程并复查端口，定向清退本任务容器、卷、网络、隔离代码和环境。保留常驻库、共享资源、其他任务和此前排班预览。未清退项记录路径、用途和触发条件 |

隔离验收要求如下。

- 隔离副本须包含当前项目工具链所需的源码与 lockfile，前端用 pnpm 锁定依赖，后端用 uv 锁定依赖。运行环境、配置、日志、种子、浏览器及构建产物落在任务目录。进入各自隔离工作目录，核对后端 Python import 根与前端 Vite 项目根、监视范围及依赖解析。正式源码或可变依赖目录不可挂载、链接进候选运行环境。临时环境不会参与正式 Vite/Uvicorn 的监听范围。
- 新建任务专用 Docker MySQL，优先沿用项目已验证的 MySQL 大版本和 database-only 启动方式。启动前确认 Docker context，使用独立的项目名、容器、卷、网络、库名及账号。仅在必要时发布独占宿主机端口到 `127.0.0.1`，启动前检查占用，前后端也用确认空闲的专属回环端口。独占资源逐项登记实际名称、端口、context 和归属。容器镜像拉取或操作需遵循项目授权及工具审批，不能使用全局 prune 和会影响常驻服务的操作。
- 使用隔离环境生成的凭据和已核对的连接配置。任何迁移、seed、启动、测试写入前核对实际连接库名、主机、端口和容器映射。前端实际 API 基址、Vite 代理、浏览器请求目标、认证 Origin 和后端 CORS 指向同一隔离链路，消除默认代理回退。仅初始化合成排班数据和专用角色、测试账号、机器授权。运行日志与证据脱敏。自动初始化、外部集成、其他副作用按需关闭。无需使用两项手测关联的真实配置、凭据、数据库、服务或测试账号。
- 整合是正式工作树源码写入，可能触发正式手测环境的重载。整合授权与正式服务启停、真实 dev 数据库迁移、启用切换、Git 推送及发布分别处理。本任务仅在隔离环境执行数据库变更，整合后如目标环境仍待迁移或配置，交付中直接标记可用性限制。正式工作树里的源码变化必须可与验证过的候选逐项对应。

## 3. 业务规格

- R01 独立注册 Scheduling。前后端通过现有模块 Registry 和 manifest 装配。页面路径 `/scheduling/calendar`、`/scheduling/records`、`/scheduling/config`，pageId 对应 `scheduling.calendar`、`scheduling.records`、`scheduling.config`。隐藏 Auxiliary 仅处理导航，旧书签按既有授权核对兼容跳转至排班看板，跳转后仍校验新页面授权。权限迁移遵循最小权限，旧的宽泛业务权限不会直接赋予新配置管理、编辑或机器推送能力。保留维保等模块依赖的原权限、路由与导入行为。
- R02 版次新增、编辑草稿、复制、启动、停用。草稿能新增编辑班次，对班次启停与排序，可配置超过四个班次，编码在版次内唯一。可选择当日或未来生效，至少一个班次启用后方可启动。已启动配置冻结，修改通过复制并发布新版。候选版次按业务日取最新已生效者，生效日含当天。该版次自停用日至下一版次生效前为空档。待生效版次在生效前取消等同从未生效，不截断既有有效版次。同一生效日只允许一个未取消的发布，并发也只能产生一个新生效版次。启停影响后续新增，预先保存的安排仍依历史快照展示。无有效版次时拒绝新增。
- R03 班组支持新增、编辑、启停，停用后不能作为新排班班组，保持既有快照。手动录入或机器推送时，从所选日期生效版次的启用班次中选一个或多个，各班次选择对应启用班组。允许同日多条且每条排班内班次编码不得重复。由服务端解析版次、计算班次时间并保存快照，拒绝不存在或过期的配置引用。页面字段编辑仅更新允许修改的 `items` 值，不改变日期、版次、来源、班次、班组或当时的快照时间。创建需校验当时适用的必填项，后来新设必填字段不妨碍查看旧记录或修改与该字段无关的历史值。
- R04 自定义字段定义支持 `record` 和 `shift` 两种作用范围，新建时选择。支持单行文本、多行文本、数字、中英文标签、启停、必填、排序、列表显示。稳定键按原样保存和序列化，已使用字段不得改键、类型及范围，停用字段的历史值仍展示并在更新其他字段时保存。默认数据仅初始化班次级 `workContent`，白班、夜班及其他班次分别填写展示。`plannedChecks` 为合成验收夹具中的整单字段。
- R05 使用 `Asia/Shanghai` 业务时区。排班业务日为 `DATE`，MySQL 业务时间按上海本地 `DATETIME` 保存，API 时间戳带 `+08:00`，入站其他时区只在接入边界转换一次。跨午夜归班次开始日，查询使用 `start <= at < end`，返回所有匹配项。缺失起止时间的迁移班次不参与时刻匹配。版次时段与实际排班记录的起止时间意义在 OpenAPI 中区分。

~~~mermaid
flowchart LR
    CFG["版次 · 班次 · 班组 · 字段"] --> S["Scheduling Service"]
    UI["手动新增"] --> P["私有 API"] --> S
    M["外部推送"] --> I["公有 API"] --> S
    S --> R["生成快照并在同一事务写入主表和明细"]
    LEG["历史迁移及核对"] --> R
    R --> Q["月历 · 分页 · 详情 · 外部查询"]
~~~

## 4. 数据库合同

六张排班业务表。新表主键、外键的签名、精度和审计列遵循现有 SQLAlchemy / Alembic 规范。原班组 ID 类型保持兼容。版次和明细的来源外键对迁移记录可空，新增记录走完整校验。

| 表 | 字段与用途 | 关键约束 |
| --- | --- | --- |
| `scheduling_main` | `id`、`schedule_date`、`version_id`、`source`、`external_ref`、`request_hash`、`legacy_shift_id`、`items` JSON、`remark`、创建和修改审计 | `(schedule_date,id)` 查询索引，`(source,external_ref)`、`legacy_shift_id` 唯一，日期本身允许重复 |
| `scheduling_assignments` | `id`、`scheduling_main_id`、`shift_id`、`team_id`、`shift_code`、`shift_name`、`team_name`、`leader`、`members`、`starts_at`、`ends_at`、`items` JSON、`sort_order` | 每单 `shift_code` 唯一，索引满足版次、班组与时点检索。已有历史值由快照读取 |
| `scheduling_versions` | `id`、`version_code`、`name`、`effective_from`、`disabled_from`、`remark`、创建和修改审计 | 版次编码唯一，持久化约束与事务满足同日起用冲突和并发要求 |
| `scheduling_shifts` | `id`、`version_id`、`shift_code`、`shift_name`、`start_time`、`end_time`、`end_day_offset`、`enabled`、`sort_order`、创建和修改审计 | `(version_id,shift_code)` 唯一，结束时间为真实的正向时长，跨日偏移 0 或 1 |
| `scheduling_teams` | `id`、`team_name`、`leader`、`members` 人数、`phone`、`status`、创建和修改审计 | 班组名称唯一，引用排班的班组可停用 |
| `scheduling_fields` | `id`、`field_key`、`label_zh`、`label_en`、`value_type`、`value_scope`、`multiline`、`required`、`enabled`、`show_in_list`、`sort_order`、创建和修改审计 | 键全局唯一，键大小写的数据库约束与 API 校验一致。通过字段键逻辑关联主表与明细 JSON |

~~~mermaid
erDiagram
    scheduling_versions ||--o{ scheduling_shifts : contains
    scheduling_versions o|--o{ scheduling_main : applies
    scheduling_main ||--|{ scheduling_assignments : contains
    scheduling_shifts o|--o{ scheduling_assignments : identifies
    scheduling_teams o|--o{ scheduling_assignments : assigns
~~~

## 5. API 与权限合同

私有 API 前缀为 `/api/v1/scheduling`，Swagger 标签为 `Scheduling - 排班管理`。沿用平台用户会话、角色和分开配置读、写权限的现行机制。公有 API 前缀为 `/api/v1/integration/scheduling`，Swagger 标签为 `Integration - Scheduling - 排班管理`。参照 [维保机器授权](../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md) 的 Bearer、稳定来源、可单独授予读和推送、默认关闭机制，Scheduling 单独授权。浏览器用户会话与机器凭据在各自端点校验。平台用户读写权限和三个页面授权各自验证。机器响应使用显式字段投影，班组查询无需公开联系方式及用户审计字段。

| 功能 | 私有 API 相对路径 |
| --- | --- |
| 月历 | `GET /calendar`，月份参数 `month=YYYY-MM`，完整月份按业务日归组 |
| 记录 | `GET /records`、`GET /records/{id}`、`POST /records`、`PATCH /records/{id}/fields`、`GET /effective-config` |
| 版次 | `GET /versions`、`GET /versions/{id}`、`POST /versions`、`PUT /versions/{id}`、`POST /versions/{id}/copy`、`POST /versions/{id}/activate`、`POST /versions/{id}/disable` |
| 班次 | `GET /versions/{id}/shifts`、`POST /versions/{id}/shifts`、`PUT /shifts/{id}`、`PATCH /shifts/{id}/enabled` |
| 班组 | `GET /teams`、`GET /teams/{id}`、`POST /teams`、`PUT /teams/{id}`、`PATCH /teams/{id}/status` |
| 字段 | `GET /fields`、`POST /fields`、`PUT /fields/{id}`、`PATCH /fields/{id}/enabled` |

| 功能 | 公有 API 相对路径 |
| --- | --- |
| 推送 | `POST /records` |
| 按日期范围等条件查询与详情 | `GET /records`、`GET /records/{id}` |
| 指定日期配置和可用班组 | `GET /effective-config`、`GET /teams` |
| 时刻班次匹配集合 | `GET /current-shift?at=2026-12-04T02:30:00%2B08:00` |

两类写入复用统一的领域校验与事务。创建请求含 `date`、可选预期 `versionId`、`remark`、`items` 和 `shifts[]`。班次元素含 `shiftCode`、`teamId`、`items`，机器额外必填 `externalRef`。有效日期配置接口返回适用版次、启用班次及可写字段。记录列表日期区间含首尾日，支持来源筛选、总量与分页，默认按业务日倒序、同日按 ID 倒序稳定排序。编辑字段以记录和班次为边界合并已提交键，缺省保留，显式清除仅允许非必填字段。OpenAPI 要覆盖参数、统一响应、错误码、时区、授权和合成示例。

机器来源从认证授权解析，隔离不同可信调用者的 `externalRef`。指纹基于已认证、结构校验后的规范业务请求，与源和编号绑定。将重复判断置于有效版次、启停和必填等新建动态校验之前。同一身份及编号的相同请求返回已有记录，结果标识 `created=false`。同一编号而输入内容不同返回 409。并发以唯一约束与事务保证只创建一次。事务失败无半条记录。原始请求指纹保留，后续网页编辑字段不改变它。

## 6. 前端交互

| 页面 | 验收基准 |
| --- | --- |
| 排班看板 | 主体一张大日历，切月和回到今天，年月日遵循业务时区。当日含多记录时汇总并可从日期进入当天数据管理。完整月份独立查询，不能取列表首页替代。 |
| 数据管理 | 标准三栏业务列表卡片。第一栏标题、新增及按需返回看板，第二栏日期范围、来源、查询、重置，第三栏表格工具条、记录和分页。摘要与工作内容按班次分行，字段列按定义生成。详情、编辑字段位于右侧固定操作列，复用共享按钮及 8 px 组内间距、测宽和列宽重置。弹窗分班次展示与填写，手动新增日期变动会刷新可选配置及校验。 |
| 配置管理 | 同宽上下卡，上卡只放版次、班次、班组、自定义字段四个独立切换按钮。下卡为选中工作区，各自支持对应配置。班次卡头版次选择、新增、重置列宽在常规桌面和平板横屏同排。 |

正式页面复用 MainLayout、ModuleNavigation、BaseCard、PwListCard、PwPagination、ActionButton、标准 Ant Modal、useTableColumnWidths、useTableActionColumn 及当前正式主题。侧边栏、品牌与顶部工具沿用当前正式外壳，操作和表头符合正在使用的主题、深浅色及中英文规范。验收候选用真实隔离后端与专用角色打开，不依赖模拟 API 或预览账号。预览临时外壳、状态与合成专用数据不进入正式业务代码。

## 7. 旧数据、切换和回滚

- 使用显式 Alembic 新建六张表，用具备目标库身份校验及可重复执行能力的数据维护步骤回填。迁移演练覆盖空库迁到最新、本任务旧版合成数据升级、本任务重复执行、非排班迁移后继续读写。迁移不靠应用启动，运行期不得检查全库 revision 固定值。
- `shift_teams` 每行保留原 ID，并保全班组及审计字段。每条 `shifts` 对应一条 `scheduling_main`，保留原 ID 映射 `legacy_shift_id`、日期、备注与可验证的时间信息，来源设为 `legacy`。保留同日多条，成员和负责人原文分别进入白、夜班明细。缺失部分可标识为未知。既有 `team_id` 是记录级单值，旧界面还存在名字匹配和默认班组 ID 回退，只在逐班存在可靠关联证据时填入新明细，不能批量套给两班。原记录与单值 team ID 由旧表和映射可追溯。无法证明历史版次、班组或时段时留空，历史时间语义未证实则保留原值的追溯证据，由报告交代目标缺失，禁止统一平移八小时。
- 将 `shift_rules` 转为候选草稿与可解的班次配置。旧名、班制、周期及旧 ID 在迁移报告或映射材料中保留。异常时段、多条规则的冲突与是否能完整恢复记录逐项报告。后续切换由实际 Owner 明确生效版次和日期，旧当前规则不补写进既往排班。
- 明确唯一写源。隔离环境演练迁移前旧接口照常工作，切换前暂停旧写并完成补迁和核对，切换后使用 Scheduling 写源。源码整合后仍需显式采用才改变旧写行为和启用 Scheduling 入口，保证迁移和授权可先就绪。保留旧表和旧读路径作为兼容期快照，显式记录旧接口弃用及旧写停用的服务语义，禁用后的写返回平台规范的明确冲突错误。将持续读取最新数据或依赖旧写接口的调用者纳入切换清单，确认迁走后才切换。若发现关键消费者无法切换，报告阻塞并回 PM 修订合同，不能静默改旧响应、回退到旧写、或开启长期双写。旧路由和维保兼容导入保留。
- 对账按输入、输出、成功、异常、重跑数量及抽样逐字段比对，报告记录可见性、无法还原原因和需要人为决定的数据。演练切换失败时先冻结写入，保留旧源和新业务写入，只有确认没有新增需要保全的数据或完成补偿对账，才可另批切回。正式 dev 或其他真实库的停写、迁移、切换、补偿与回滚都由另外的明确授权覆盖。

## 8. 文件范围及排除项

隔离和正式整合使用同一变更范围。以下范围仅批准与本任务直接相关的文件，单独批准正式整合前，正式树只允许本 bundle 的角色文档和经协调者机械同步的本任务索引。

| 层 | 文件范围 |
| --- | --- |
| Python 后端 | `platform-world/backend-python/app/scheduling/**`、`app/auxiliary/{api,services}/**` 内 Scheduling 过渡、两模块的 README 双语文件、后端 `settings.py`、`core/role_permissions.py`、`.env.example` 与 `.env.docker.{dev,prod}.example` 中仅 Scheduling 配置、`alembic/versions/*_scheduling_management.py` 新 revision、`scripts/scheduling_migration/**`、`tests/**`、`tests_mysql/**` 的排班测试及直接受影响断言 |
| JavaScript 前端 | `platform-world/frontend-javascript/src/app/scheduling/**`、`src/app/auxiliary/{manifest.js,locales/**}` 的导航和兼容变更、`src/config/permissions.js` 必需权限接线、`.env.example` 与 `.env.docker.dev.example` 中仅 Scheduling 配置、`tests/module-registry/**` 的排班及直接受影响断言 |
| 公有合同和索引 | `contracts/published/http-api/scheduling-v1/**` 的双语合同、示例及 OpenAPI，`contracts/README.md`、`contracts/README.zh-CN.md`、`CODE_INDEX.md`、本任务拥有者的双语 PLAN 和 plans catalog 中本任务索引，两端 README 双语文件中排班入口和导航说明 |
| 角色记录与试验 | `plans/ARCH-SCHEDULING-001-scheduling-management/{spec.md,tasks.md,checklist.md,evidence/**}` 依角色阶段写入，任务目录 `.local/ARCH-SCHEDULING-001/**` 仅保存隔离环境和候选 |

范围不含自动轮班、定时生成、考勤、调班审批、统计报表、生产日历、交接班、跨模块消费接线、整体编辑或删除历史排班、删除旧表和辅助模块、正式环境写库、发布、部署或推送。复用共享基础设施，仓库外消费项目和其他在途任务的代码及配置不在候选范围内。碰到必要的未列文件或依赖变更，按实质变化规则回 PM 修订。

## 9. 验收与交接

| 编号 | 验证标准 |
| --- | --- |
| AC01 隔离 | 核对项目根、实际连接与浏览器请求。列出任务专属监听、Docker context、资源名、库名和启动命令，证明两项手测的服务、源码及数据库在候选阶段未被占用、重启或写入 |
| AC02 装配与权限 | Vue 实际构建、正式模块发现、菜单与默认页、辅助菜单隐藏和旧书签。只读、写入、配置、机器授权矩阵，拒绝未授权访问且不扩大旧授权 |
| AC03 配置 | 五个以上班次、跨日、版次复制/冻结/未来生效/取消/停用空档、同日与并发冲突。班组新增编辑停用，字段两种范围与动态列 |
| AC04 业务与 UI | 月历包含超出单页的数据和同日多条。点击日期、查询、重置、分页、新增、逐班工作内容、详情与字段编辑。修改班组、停用字段、版次切换后核对旧快照。检查桌面和平板横屏、深浅色和双语 |
| AC05 公私有 API | 校验并发幂等、已停用后重放、相同编号冲突、独立来源、字段键原样和原子事务。时点匹配覆盖夜班与交班边界，验证 Swagger 两组、契约示例和角色授权 |
| AC06 数据迁移 | 显式 Alembic、隔离历史样本、重复迁移与合法迁移图。核对数量、ID、同日多条、原始字段、未知关系与冲突报告，确认无关 Alembic revision 后仍可读写。演练唯一写源、兼容与恢复路径 |
| AC07 整合与清退 | 验证结果绑定精确候选。正式整合后对同一交付范围做差异、Alembic heads 和隔离构建/入口复验。记录正式整合、验证环境和目标可用性。终验后按登记项完成只针对任务资源的停止/移除并逐项复查 |

Development 依次完成隔离环境预检、模型与迁移、领域与接口、正式前端接线、隔离联调和证据清单。阅读项目 workflow、backend-arch、frontend-ui、i18n-workflow 及适用部署说明。交接 `tasks.md` 应写明任务 r1、候选基线与补丁的摘要、验证结果、限制和资源归属。Verification 用 fresh context 记录在 `checklist.md`，覆盖精确候选和整合后变化面，单列仍待授权的真实环境采用及收尾。

## 10. 风险、待核对与审批

| 风险 | 处置 |
| --- | --- |
| 两项手测、正式树未提交改动或共享基础组件在候选期间漂移 | 等待 Owner 指定整合时机和目标，先核对基线及重叠文件。候选验证与正式整合分别记录 |
| 并行任务增加 Alembic revision | 整合前对照当前迁移图，完成候选重基或合规汇合与隔离复验，保护现有 revision |
| 旧调用者和存量数据语义尚未穷尽 | 源码审计只能证明本仓已知调用者。正式切换前确认外部消费者与历史原始时区，保留未知值和对应记录，异常及阻塞显式报告 |
| 隔离工具误读正式环境或资源冲突 | 按第 2 节核对唯一资源、实际连接、启动和代理。身份不一致时禁止写入 |

Human Owner 于 2026-12-14（Asia/Shanghai）批准精确 `ARCH-SCHEDULING-001 r1`。会话批准原文如下。

> 我批准 ARCH-SCHEDULING-001 r1，授权在 .local/ARCH-SCHEDULING-001/ 进行前后端隔离开发、联调和独立验证，允许启动和使用本任务专属的 Docker MySQL 临时库、卷和网络。不要影响现有两个模块的手测，完成后保留候选版本，等我明确发起再整合到正式 dev。

后续整合指令应指明任务和验过的候选、正式工作树及可整合时机。最终验收及清退指令应明确规格和任务资源范围。PM 阶段无新增运行临时资源。

## 11. r2 公有排班接口免凭据与 Swagger 分组

### 11.1 手测反馈和候选基线

Human Owner 在隔离 Swagger 手测公有推送时收到 HTTP 401 `Invalid scheduling credentials`。要求公有排班接口去除 Bearer token，分组标题改为 `Integration - Scheduling`。该变更涉及访问控制、请求来源、幂等分区和对外合同，按 STD 提交精确 r2。

获批 r1 的规格 SHA-256 为 `ffe43bf742c38f953ecdce17c9f3dbccd121e6ba0c619992d026f6ec3dde49e5`。[r1 Development](tasks.md) 和 [r1 Verification](checklist.md#qa6--arch-scheduling-001-r1--2026-12-14-上海) 保留其交接与 QA6 `qa_passed` 历史，终验待定。r2 从隔离工作树中 QA6 和后续 DIRECT 界面、表单校验调整的候选继续，实施前核对实际运行源码及补丁。同期保留的 `ARCH-SCHEDULING-001-r1-qa6-direct-validation.patch` 摘要为 `a7b43773c8f3d58cf9293b8b2deab62c1d7d4705dab9573f1c16281c2f2f2bca`。QA6 的独立结论只覆盖其精确候选，后续 DIRECT 改动及 r2 需按各自实际证据记录。正式源码整合仍待另行指令。

### 11.2 增量需求

- R06 本节替换第 5 节中公有 API 的机器授权方案，以及第 1、2、3、9 节中对该组接口要求机器授权的相应描述。六个 `/api/v1/integration/scheduling` 操作全部免调用凭据。采用状态允许访问时，客户端无需 Bearer、API key、Cookie、浏览器会话或其他身份凭据即可查询和推送。旧 Authorization 请求头及其他身份元数据不参与判定和来源归属。移除该组使用的 Bearer 依赖、授权配置、专用鉴权 401/403 声明和文档。私有 API 的登录、页面和后端权限及 Swagger 标签沿用 r1，其他模块的身份机制、表结构和数据保持现状。
- R07 服务器对公有推送的新记录固定登记 `source=integration`。保留请求体、必填 `externalRef`、稳定请求指纹、原子事务、重放先于动态配置校验。所有公有调用者共享这一来源的编号空间，`(source, external_ref)` 约束继续生效。相同编号及同一正文在此空间重放返回原记录、`created=false`。同一编号、不同正文返回 409。客户端提交的任意来源或身份不能改变该空间。历史 Web、迁移和原机器来源保留原值，继续可读，无数据回填。若原凭据曾登记为其他来源，其编号与新 `integration` 空间独立，跨切换重发可能产生一条新记录，所以旧调用者切换前须核对历史回执并只续报未成功业务。历史记录已在 `integration` 空间的，沿用该空间的正常幂等判断。
- R08 公有 Swagger 分组名精确为 `Integration - Scheduling`，六条路径及方法保持原样。生成的实时和发布 OpenAPI 均不为这六项声明调用安全方案。存在全局安全继承时显式标记这六项 `security: []`，避免 Swagger 要求 Authorize。更新排班双语合同、OpenAPI、无请求凭据示例和受影响测试。新示例展示共用编号空间、原样请求体、固定来源和切换约束。
- R09 保留 `SCHEDULING_ADOPTED` 采用开关及当前本机回环隔离，模块未采用时继续拒绝访问并保持既有 503 合同。启用后，能访问服务的任何调用者均可读取公有排班信息及新增记录。记录暴露、未经归属的写入及外部编号冲突属于正式上线风险。正式网络可达范围及采用由 Human Owner 另行批准，本期验证只在任务隔离环境进行。本期不增加身份替代机制，不扩大监听或对外公开。

### 11.3 开发范围、验收和手测保留

变更限于第 8 节白名单中的排班后端公有路由、配置、安全与接口合同代码、来源展示所需的排班前端文案、排班配置样例、双语合同及直接回归测试。无需改变数据库结构、重写旧记录、调整私有权限、重置运行库或改动其他模块。保留 QA6 及后续 DIRECT 的看板、数据管理和校验体验。

| 验收项 | 检查方法 |
| --- | --- |
| AC08 公有访问与 Swagger | 采用后六个操作均使用无 Authorization、无 Cookie 请求验证成功或返回相应领域结果。OpenAPI 六项同属 `Integration - Scheduling` 且无调用安全要求，公开合同与实时 Swagger 一致。私有路由的未登录和权限拒绝、未采用 503、已有公开响应字段投影均回归 |
| AC09 来源与写入 | 在同一任务容器内的专用 QA schema 用合成编号验证新增固定为 `integration`、无凭据并发重放只创建一条、同号不同载荷 409、动态配置变化后相同请求仍可重放。另测旧来源保持、旧来源同号与新来源隔离、失败无半条数据、非凭据信息不能改变来源 |
| AC10 手测保护 | 保留任务手测库、既有记录和监听边界。Development 和 Verification 的造数、清理或冒烟写入用隔离 QA schema，已有候选手测库只做必要的只读核对。保留 **2026-12-19** 排班的首次成功推送给 Human Owner，自动化和代理不得代发该用例。正式 dev 源码、运行配置和当前两个模块手测保护继续适用 |

Development 按 r2 准备可恢复候选、运行与合同证据。fresh-context Verification 对增量负责，保留 r1 验证历史。独立验证完成后提交无凭据手测说明和候选证据，正式 dev 整合、真实库迁移、网络采用及资源清退仍沿用第 2 节授权边界。

### 11.4 r2 批准

Human Owner 于 2026-12-14（Asia/Shanghai）在收到精确 `ARCH-SCHEDULING-001 r2` 及第 11 节范围说明后回复如下。获批草案登记前的 SHA-256 为 `21da664826edc8da1be89ca4ea992ea7307e0426fca40cbc298cc5f04b65a53c`。

> 批准

批准覆盖第 11 节的隔离开发及验证，保留手测数据并由 Human Owner 完成 12 月 19 日的首次成功推送。正式 dev 整合仍等 Human Owner 另行发起。

Task ID: ARCH-PW-008
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-PW-008 r1 正式工作树，交主会话启动 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 首次使用指南开发记录

依据 [已批准规格](spec.md)，SHA-256 `58d402c494c4c96df89d1d9a3f89c93ce505dd076660e54b0e5c371f025a69d0`。Development 直接编辑正式工作树，HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。执行前两个 docs 目录均无未提交变更。仅以下每个文件基名对应的 `.md`、`.zh-CN.md` 及本文件由本角色写入。

- 新增 `platform-world/docs/` 下 `initial-setup-and-user-guide`、`system-management-guide`、`quality-management-guide`。
- 修改同目录 `generic-plan-performance-guide`、`energy-management-guide`、`scheduling-management-guide`、`maintenance-management-guide`、`README`。
- 修改根 `docs/` 下 `equipment-status-process-monitoring-guide`、`acquisition-data-guide`、`README`。根计划跳转页未改。
- 22 份产品文档的集合 SHA-256 为 `1c56a179e71bcdc7088e67762289d4f4db30cc9cbff5edb32940639c266e0160`。从仓库根以 Python `sorted(paths)` 对相对路径 Path 排序，逐一拼接 `str(p).encode()+p.read_bytes()`，一次性取摘要，不含本文件、规格与主会话索引。

## DEV self-check

下表页面位置均相对 `platform-world/frontend-typescript/src/app/` 和 `platform-world/frontend-javascript/src/app/` 两棵树，逐模块核对 manifest.ts / manifest.js、locales 与表单。Py 和 C# 分别相对 `platform-world/backend-python/app/`、`platform-world/backend-csharp/app/`。合同简称对应 `contracts/published/http-api/`。本轮仅静态走读。

| AC | 手册及检查结果 | 依据及限制 |
|---|---|---|
| AC01 | 九对中英文正文，两个 README 均到总册，PW 目录含八分册与 plan、performance、device、process 四个锚点。旧计划跳转可达。 | 两目录路径实查，核对十模块 manifest 及旧观测登记标题引用。 |
| AC02 | 总册 1–4 从已部署起点分三类读者，十行前置、操作、回查和跳过条件，列上线待办。 | PW deployment/README 和 docs/backend-configuration-guide 两种语言，两前端 README 页面数组与各模块权限。 |
| AC03 | 总册 3 按 GUIDE-A-001 走 120 m、45 → 120、1.25 → 1.24 → 1.23 mm。采样用过去时刻，排班另选未占用的当日或未来日，跨日联动替换。 | 核对生产、质量和观测任务号格式。排班任务文本、维保编码用于检索，采集无自动业务映射。 |
| AC04 | 逐册独立从空表检查编号步骤、权限、填写、结果、失败与查回。系统账号、人工计划与质量、台账和排班走网页，实绩和采样走合成请求。 | 接入参照 contracts/pw-api-standard、pw-api-index、pw-api-integration-guide 双语；仅查询的卡片、曲线和 SPC 指明数据出处。 |
| AC05 | 系统 1–2 登录、创建、查询、复登和按钮检查。修正仅按前端密码长度判断的风险，两个后端另验至少 8 位、字母与数字。 | system/views/user/index.vue。Py user/services/async_user.py、backend-python/core/security.py，C# User/Management/UserData.cs、UserChanges.cs。登录页无逐人权限配置，角色页范围由各自构建交付。 |
| AC06 | 计划与实绩双入口及 3–9，五字段开关、首次快照、更新、完工、空值、补建与一次回填。核对首次 synced、状态与长度变化，省略实绩状态会重开。补充原说明未列的 snapshot_auto。 | plan/components/TaskPage.vue、fieldSettings.ts / .js、views/shared-fields/SharedFieldForm.vue。Py task/domain.py、performance/schemas/workflow.py、plan 与 performance 的 services/async_workflow.py。C# Plan/Workflow/Domain.cs、Performance/Input.cs、PerformanceRules.cs。generic-task-workflow-v2。 |
| AC07 | 质量 1–4，空定义与缺配置分开，人工 201、同号 409、集成合并和不变，未推断状态回写。SPC 子组需足量原始点。 | quality/views/local-fields、results/QualityList.vue、spc/index.vue。Py alembic 版本 f0a2b4c6d8e1、quality/api/results.py、services/results.py、services/async_quality.py。C# Quality/QualityService.cs、Rules.cs、Spc.cs。quality-results-v1。Python 开模拟可能空表写入，C# 该查询仅读既有点。 |
| AC08 | 设备与过程双入口及 1–7，按来源、启用区域、指标和槽逐级检查，历史单包不能充当实时包，补查第二时间点。清除旧能耗重复步骤和结果未知的直接重试提示。 | equipment、monitor 的 views/observations。Py equipment_observation/services 下 async_metric_definitions.py、registered_ingest.py、reads.py，C# Observation/Sources.cs、Ingest.cs、Read.cs。observation-write-sources-v1。 |
| AC09 | 能耗首表及 1–6，单表 15 分钟覆盖 2.5 kWh，另算 1.95 CNY，七表边界差值复算一致。区分登记、价格和统计，不把手算写成系统账单。 | energy/views/admin.vue、consumption.vue、price.vue。Py equipment_observation/services 内 energy_registered_ingest.py、energy_statistics.py、energy/services/async_energy_pricing.py，C# Energy/Endpoint.cs、Catalog.cs、Ingest.cs、Statistics.cs、Pricing.cs。energy-registered-ingest、energy-public-reads-v1、energy-pricing-integration-v1。 |
| AC10 | 排班入口及 1–5，默认关闭、草稿至少一个启用班次、示例两班，首日按版本快照查询，次日 08:00 不含。 | scheduling/manifest、views/CalendarPage.vue。Py scheduling/config.py、api/security.py、services/async_records.py，C# Configuration/LocalBusinessInput.cs 将本地输入映射到 Modules:Scheduling:Adopted，Scheduling/ModuleManifest.cs、ConfigurationService.cs、RecordService.cs。C# 私有错误可为 HTTP 200、业务 503。 |
| AC11 | 维保起步及 1–9，标准迁移 6 种停机、4 种保养，另查扩展编码。25 分钟及 8 天后日期一致。保留原有三台账网页和公开写入差异。 | maintenance/views/RecordsPage.vue，Py alembic b3a950e71c24、63ee9a7124d0、maintenance/api/records.py、services/records.py，C# Maintenance/RecordService.cs、ConfigurationStore.cs，maintenance-records-v1。历史观察仅沿用 ARCH-MAINT-007 r1 已整理的 2026-12-18 本机案例及其 002–006 证据口径，006 r1 独立隔离检查不等于本次双端实机结果。 |
| AC12 | 采集起步对照表与 1–8，external-a、PLC-A、gen-a、DB 21、序号字符串、点 42、原字节回执和历史 ID 查回。普通来源没有独立停用开关，接管和删除需另核身份。 | acquisition-data/views/sources、history。Py plc_facts/api/v2.py、services/async_v2.py、async_source_registry.py，C# Acquisition/Endpoint.cs、Registry.cs、Rules.cs、SampleStore.cs、Queries.cs。plc-facts-v2/v3。 |
| AC13 | 依上表区分双端权限、采用、模拟测量与实际保存。旧 SMA 投递阶段断言移除，CA 限历史名，六册原案例和跳转保留。 | 当前工作树静态行为优先。未核实任何目标部署、环境特有授权、来源、开关或数据。 |
| AC14 | 中英文二三级标题数逐对相符，逐节比对输入、结果和边界。链接、示例、方法路径检查见下。 | 排班 shell 内工作内容按语言本地化，业务键和数值一致。 |
| AC15 | 产品范围 16 个已跟踪修改与 6 个未跟踪新增，另新增本 tasks.md。保留全部其他任务改动。 | 无实现、私密配置、合同或数据写入。独立验证由主会话另派。 |

## 检查命令与结果

在正式工作树用系统本地只读工具完成，最终组合命令 `set -e` 退出 0。

1. `git rev-parse HEAD`、`shasum -a 256 platform-world/plans/ARCH-PW-008*/spec.md`、`git status --short -- docs platform-world/docs`、`git diff --check -- docs platform-world/docs` 均退出 0。另以 `git diff --stat -- docs platform-world/docs` 看已跟踪范围。前期 `rg` 探查个别推测文件名无匹配，改用实际目录定位到上表文件。
2. `python3 - <<'PY'` 内联只读检查，按规格路径展开两种后缀、比对状态清单，检查空白、代码围栏、本机路径、凭据模式与目录锚点，退出 0。逐文件相对解析 Markdown 链接，检查目标存在、显式 id/name 或标题 slug，290 处均找到。未访问外链或渲染页面。
3. 同一内联方式用 `json.loads` 解析 json 围栏和 http 内请求体，共 36 段，双语逐块对象一致。另将排班 heredoc 的三个 ID 变量替成整数检查 JSON 和两班结构。用正则提取方法路径、按章节补前缀、按路径参数匹配 C# 模块 Contract.json 与 published/http-api 各 openapi*.json 的 paths 并集，61 份快照覆盖提取的 65 组引用，未匹配 0。资源表中单独的 /{code}、/{id} 片段按第 6 章前缀及 maintenance/api/records.py 与 C# Maintenance/Operations.cs 另核。并集匹配只检查拼写，行为另按上表核对。退出 0。
4. `python3` 内联 Decimal、date、timedelta 断言七表差值 35、23、12、4.50、8.50、3.20、11.50，2.5 × 0.78 = 1.95，1 月 20 日加 8 天为 28 日，11:30 至 11:55 为 25 分钟，退出 0。

## developer_handoff

ARCH-PW-008 r1 已整合至正式工作树，供 fresh-context Verification 依规格独立检查。无正式源码功能变化，目标环境可用性未知。风险为目标版本、部署采用、权限及已占用业务键，历史样本需按说明替换。未编译或测试应用，未访问浏览器、运行接口、数据库、容器、现场程序，未安装依赖、迁移、联网或进行 Git 写操作。文档交接不授权运行、上线或发布。

无临时资源。

## 2026-12-26 · QA1 后的 r1 修订与 DEV self-check

按 [QA1 退回记录](checklist.md) 在同一正式工作树修订。沿用上表的模块路径、源码依据和限制。修订前按首轮算法重算 22 份摘要，与首轮交接一致。此次写入总册、系统、计划与实绩、质量、能耗、维保、观测、采集八对中英文手册及本文件。排班、两处产品索引沿用首轮内容，未写规格、独立检查记录或主会话索引。

| AC | 复核与修订 |
|---|---|
| AC01、AC02 | 九对正文和两处目录可达。总册第 2 节按实际侧栏列十个入口，区分分册标题和菜单。F04 对齐系统设置 → 用户管理、Maintenance Management → Configuration Management、Energy Management 下四页以及列表、看板和采集子页。保留原有入口与锚点。 |
| AC03、AC04 | 再走总册与各分册首笔输入、失败与查回。A 号 120 m、45 → 120 m、显式完工与质量 1.25 → 1.24 → 1.23 mm 一致。B 单独查。采样换过去时间并同步改筛选，排班另选当日或未来日。 |
| AC05 | F04 系统第 1–2 节。双端 system/views/user/index.vue 的 canWrite、showRoleField、isVisibleTarget、canManageTarget 区分角色显示、写权与本人限制。补充启用确认、查回和重置沿用创建密码要求。 |
| AC06 | F01 计划第 7–8 节。双端 fieldSettings 对灰显开关有约束。Py performance/services/async_workflow.py、C# Performance/PerformanceService.cs 与 PerformanceRules.cs 区分 POST 的 performance、planSync 和 GET 的 hasPlan、items。B 提交查 skipped/no_plan，详情查 20 和 0，补建后两边重查。 |
| AC07 | 质量第 3 节与计划第 7 节按业务 404 区分首次无记录和路由失败。Py task/crud/async_records.py、task/errors.py、quality/services/results.py、quality/domain.py 及 C# Plan/Workflow/Services.cs、Performance/PerformanceService.cs、Quality/QualityService.cs 对应 task.not_found 和 quality.not_found。保留人工与集成分支、SPC 来源差异。 |
| AC08 | F02 观测登记及第 2–4 节。两端 equipment/views/observations/admin.vue 的指标表单无启用开关。Py async_metric_definitions.py、C# Observation/Sources.cs 约束来源、区域、目标槽。单指标只走实际温度及所选目标槽 1，双路另核设定值。 |
| AC09 | F03、F04 能耗首表及第 3–5 节。双端 energy/manifest 中配置、数据管理限管理员，统计须另核页面、读取和表计范围。Py async_energy_pricing.py 与 C# Energy/Pricing.cs 分别查小时 POST、历史 items 行与现价数组，区分缺键、null、零价。保留 2.5 kWh 和 1.95 CNY 手算。 |
| AC10、AC11 | 排班入口、首日两班与跨日边界沿用首轮。维保首步指明配置管理所在菜单。三台账独立，25 分钟和 1 月 28 日复算一致。 |
| AC12 | 采集首表按 Py equipment_observation/api/routes.py、C# Observation 与 Energy 模块合同补观测 latest 的 sourceKey、target，以及能耗历史的 meterId、from、to。普通 DB 21、值 42 与历史 id 查回保持独立。 |
| AC13、AC14、AC15 | 双前端十模块 manifest 的 titleKey 列表与两语资源逐项比对，排除隐藏兼容页作为操作入口。重新核对两语步骤、静态样本、链接、接口及范围。仅文档，不推断目标环境行为。 |

正式根目录只读检查如下，最终命令均退出 0。

- `git rev-parse HEAD`、`shasum -a 256 platform-world/plans/ARCH-PW-008*/spec.md` 与首轮相同。`git status --short --untracked-files=all` 共 87 项，两处 docs 计 22 项，`git diff --stat -- docs platform-world/docs` 显示 16 个已跟踪修改，其余 6 个新增。其他工作树变化未纳入交接。`git diff --check -- docs platform-world/docs` 无输出。
- `rg`、`sed -n` 和 `python3 -B -` 内联只读复核。探查个别推测路径不存在，已按实际文件重查。290 处相对链接及锚点可达，36 段 JSON 或 HTTP 正文解析且双语对象一致，两段排班 heredoc 代入数字 ID 后各有两班。复核标题层级数量、本机路径、常见凭据模式和行尾空白。Decimal 复算七表差值及费用，日期和时间差断言通过。
- 内联路径检查初次误将私有排班 calendar 及维保表中两个短片段按公共完整路径处理，改按章节区分私有前缀并展开对应资源后，62 份 Contract.json 和 openapi*.json 的 paths 并集匹配本轮提取的 67 组方法与路径，未匹配 0。此统计按显式方法与路径提取，未展开所有组合写法。响应语义另对照上述实现。

## developer_handoff · QA1 后第二次交接

ARCH-PW-008 r1，正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，已整合，未提交。按首轮同一算法，22 份产品文档集合 SHA-256 为 `9ad6892c855b30f47c33055946fc028b96144616f2204ec0d3e765fbf02a679f`。请主会话发起新的 fresh-context Verification，独立复核 F01–F04 与全部 AC。仅本机静态核对，未编译、运行单测、访问浏览器或 API、联网、安装依赖、读取私密配置、操作数据库、服务、容器、设备或 Git 写入。目标环境可用性未验证，仍需核对实际部署版本、页面与业务授权、启用状态和样本键占用情况。最终验收待 Human Owner。

无临时资源。

Task ID: ARCH-PW-008
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已于 2026-12-26 最终验收 ARCH-PW-008 r1 双语手册及静态核查结果
Workflow Mode: STD
Execution Mode: agent_team_same_session

# ARCH-PW-008 r1 独立验证

## QA1 · 2026-12-26 · qa_failed

独立读取 [owner_approved 规格](spec.md) 和 [developer_handoff](tasks.md)。初次交接时尚无 checklist。Verification 使用独立上下文，只写本文件。文档已整合至正式工作树，发现四组可由文档修正的问题，未遇到外部验证阻塞。

- 正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。
- spec.md SHA-256 `58d402c494c4c96df89d1d9a3f89c93ce505dd076660e54b0e5c371f025a69d0`，tasks.md SHA-256 `577fe990bc8b9952f9484608cd2cea1d2a5d25bcd18377af2cb36a011bfc4e22`。
- 按交接定义重算 22 份产品文档的路径及内容摘要，SHA-256 `1c56a179e71bcdc7088e67762289d4f4db30cc9cbff5edb32940639c266e0160`，与交接一致。
- 以下手册名省略两种语言后缀。除根 `docs/` 的观测和采集手册外，手册相对 `platform-world/docs/`。前端路径相对 PW 两个前端的 `src/app/`，Py、C# 分别相对 PW 两个后端的 `app/`，另标者除外。

### 退回 Development 的问题

1. **F01 · 独立实绩查不到预期同步结果。** 双语 `generic-plan-performance-guide` 第 258 行要求查询 B 单后看 `planSync`。Py `performance/services/async_workflow.py:14–24,79–80` 和 C# `Performance/PerformanceService.cs:17–21,50`、`Performance/PerformanceRules.cs:70,87–106` 区分提交与详情。应先在 B 的实绩 POST 响应查 `data.performance.hasPlan=false`、`data.planSync.outcome=skipped` 和 `data.planSync.reason=no_plan`，再按 B 号 GET 查 `data.hasPlan=false` 和实绩值。GET 不含同步回执。补建后重查同号计划与实绩。
2. **F02 · 观测指令要求打开不存在的开关。** `equipment-status-process-monitoring-guide` 中文 64、英文 66 要求启用两条指标。两端 `equipment/views/observations/admin.vue:144–164` 的指标表单只保存定义，开关在区域和槽位。Py `equipment_observation/services/async_metric_definitions.py:17–28`、C# `Observation/Sources.cs:54–65` 检查启用来源、区域和目标槽位。应改为保存指标、启用对应区域和目标槽位，并明确单指标分支只需发现、展示所选指标，避免同节要求两条。写入登记第 4 步如需直接调用裸 latest 路径，补上必填的 `sourceKey`、`target` 或指向第 4 节完整查询。
3. **F03 · 能耗核对入口和响应层级混淆。** 双语 `energy-management-guide` 第 5、36、155–156 行应统一注明数据管理限管理员。英文开头让 Operators 在该页核样本，两端 `energy/manifest.ts`、`manifest.js` 的 `energy.observations.data` 均为 `requiresAdmin: true`，统计查看另需页面、读取和表计范围。第 191–193 行在两种 GET 后笼统要求查 `data.hourStart`、`data.values`。这两项对应小时 POST。历史 GET 应查 `data.items[].hourStart` 和相应行的 `values.electric.price`，该小时无此项目时键可缺少。现价 GET 按 `data[]` 的 `itemKey` 定位，未有适用价时 `price` 为 null。依据 Py `energy/services/async_energy_pricing.py:62–103`、C# `Energy/Pricing.cs:98–129` 和 `energy-pricing-integration-v1/README.zh-CN.md:23–27`。保留手算口径。
4. **F04 · 实际菜单文案与导航不符。** 中文 `initial-setup-and-user-guide:21`、`system-management-guide:10` 指向“系统管理”，两前端 `system/manifest.*:13,20–22` 与 `system/locales/zh-CN.json:2` 均为“系统设置 → 用户管理”。分册主题可保留“系统管理”，操作位置和总册菜单应标出实际名称。英文 `energy-management-guide:5,37,155,172,183` 混用 Configuration Management、Energy Statistics、Energy Pricing。按两端 `energy/manifest.*` 和 `energy/locales/en-US.json:64–65,286` 统一操作入口为 Configuration、Energy Stats、Energy Price。英文总册第 26 行维保入口应与 `maintenance/manifest.*` 和语言资源的 Maintenance Management → Configuration Management 对齐。

可选提示，不单列失败。质量分册第 25–37 行和计划分册第 165 行可注明，首次按号查无记录会返回业务 404。核对错误码后再按新单分支继续，避免把路径错误当成空库。重置密码处可显式引用同段的创建密码要求。

### AC 逐项核对

| AC | 结果 | 走读与依据 |
|---|---|---|
| AC01 | 通过 | 规格所列九对手册均存在，六对原路径及原计划跳转保留。两处目录均到总册，PW 目录的八册含 plan、performance、device、process 四个分节直达入口。 |
| AC02 | 未通过 | 总册 1–4 节说明三类读者、交接、登录停止条件、十行依赖及上线前检查，计划可选，质量独立。实际菜单名见 F04。 |
| AC03 | 通过 | 核对 GUIDE-A-001、PRODUCT-A、MES-A-001、120 m、45 → 120 m、1.25 → 1.24 → 1.23 mm，状态以显式完工结束。排班选当日或未来日，采样移至过去且查询同步换日。班组、产线和设备仅供对照，排班用实际版次与班组 ID，采集用历史 ID。 |
| AC04 | 未通过 | 分册具备编号操作和查回，SPC、卡片及曲线注明上游和缺测。独立实绩、观测配置及能耗读取存在无法照做的步骤，见 F01–F03。 |
| AC05 | 未通过 | F04 影响首次找菜单。角色、列表目标范围、重新登录、构建授权数组和密码建议有依据。TS / JS 的 `system/views/user/index.vue` 分别在 358、368 / 356、366 行对新增与重置均限 6–20 位。Py `user/services/async_user.py:77,242` 调用 `backend-python/core/security.py:36–43`，C# `User/Management/UserData.cs:54` 和 `UserChanges.cs:60–67,105` 均要求至少 8 位且含 ASCII 字母和数字。 |
| AC06 | 未通过 | F01。两端 `plan/components/fieldSettings.*`、`TaskPage.vue` 和共享表单支持五字段示例。Py `performance/api/routes.py:56–57`、`performance/schemas/workflow.py`、`plan/services/async_workflow.py:38–53,69–88`，C# `Performance/Input.cs:37–41`、`PerformanceRules.cs`、`Plan/Workflow/Domain.cs` 支持快照、按字段回写、补建、显式完工后省略状态重回 running、非法状态拒绝和省略值保留。 |
| AC07 | 通过 | 核对迁移 f0a2b4c6d8e1 空定义、双前端 QualityFieldForm、QualityList、SPC 子组 5。Py `quality/api/results.py`、`services/results.py`，C# `Quality/Endpoints.cs`、`QualityService.cs` 和 `Rules.cs` 支持人工 201、同号 409、提交合并及固定目标。Py `services/async_quality.py:41–56,132–151` 的模拟填点和 C# `Quality/Spc.cs` 的只读查询已区分。 |
| AC08 | 未通过 | F02。合册两入口分别用 latest 和 history，主案例双包，单指标可去掉设定值。Py `equipment_observation/services/registered_ingest.py`、`reads.py:57–80,100,131`，C# `Observation/Ingest.cs`、`Sources.cs`、`Display.cs:17–18` 支持来源、任务、目标、时间、陈旧和查回语义。 |
| AC09 | 未通过 | F03、F04。两端 EnergyAdmin、EnergyCurveGroups、consumption，Py `equipment_observation/services/energy_registered_ingest.py`、`energy_statistics.py:74–90` 和 C# `Energy/Ingest.cs:78–130`、`Statistics.cs:57–66` 支持单表区间样本、回执和统计。15 分钟 2.5 kWh，按 0.78 手算 1.95 CNY。七表差值依次 35、23、12、4.50、8.50、3.20、11.50。 |
| AC10 | 通过 | 双前端 scheduling manifest、部署说明、Py `scheduling/config.py`、迁移 ca43e5c82ad1、`services/async_records.py:274–292`，C# `backend-csharp/Configuration/LocalBusinessInput.cs:36,124`、`Scheduling/ModuleManifest.cs`、`ConfigurationService.cs`、`RecordService.cs` 支持默认关闭、workContent、当日或未来至少一班、首日双班、快照及次日 08:00 排除。 |
| AC11 | 通过 | 迁移 b3a950e71c24、63ee9a7124d0 与六种停机、四种保养选项相符。两端 RecordsPage、Py `maintenance/api/records.py`、C# `Maintenance/Operations.cs` 与 `RecordService.cs` 区分三台账、网页和集成写入。11:30–11:55 为 25 分钟，1 月 20 日加 8 天为 28 日。对照 ARCH-MAINT-007 r1 记录，历史观察与本次教学样本分开。英文总册菜单见 F04。 |
| AC12 | 通过 | 核对双前端 acquisition-data 来源和历史入口，Py `plc_facts/api/v2.py:166–174,201–214`、`services/async_source_registry.py`，C# `Acquisition/Endpoint.cs`、`Registry.cs`、`Queries.cs` 及 plc-facts-v2/v3 合同。普通登记、DB 21、字符串序号、INT 42、原字节回执、历史详情与三类输入区分成立。 |
| AC13 | 未通过 | 独立核对两端页面和处理逻辑后，F01–F04 均有直接实现依据。未把单端、历史手测或静态推导扩大为目标实测。 |
| AC14 | 未通过 | 导航、请求方法路径及示例语法检查通过。两语正文的关键样本一致，实际语言菜单对照不通过，见 F04，英文能耗角色表述见 F03。 |
| AC15 | 通过 | 22 份产品文档、4 份治理索引的本任务改行、spec 和 tasks 符合范围。首次检查未跟踪文件逐项展开共 86 条工作树状态，扣除本任务 28 项后另有 58 项，不归入此次交付。未改其他工作。 |

### 环境、命令及限制

- 本机 Darwin arm64，系统 Python 3.9.6，静态只读。正式根目录执行 `git rev-parse HEAD`、`shasum -a 256 platform-world/plans/ARCH-PW-008*/{spec,tasks}.md`、`git status --short --untracked-files=all`、`git diff --stat -- docs platform-world/docs`、`git diff --check -- docs platform-world/docs platform-world/PLAN*.md platform-world/plans/README*.md` 均退出 0。按路径查看 diff、未跟踪正文及索引，未见本任务非文档差异或空白错误。
- `python3 -B -` 内联读取规格路径并重算摘要，检查本机路径、常见密钥模式、末尾空白及标题层级，按相对路径、显式锚点和标题核对 290 处链接。解析 36 段 JSON 或 HTTP 正文，中英对象相同，代换动态 ID 后另解析双语排班 heredoc 两段。用 Decimal 和日期运算复算 AC09、AC11。退出 0。
- 同一内联检查按章节补前缀、展开组合方法及维保资源表，84 组方法与路径在 13 份 C# Contract.json 和 49 份公开 openapi*.json 的并集中全部匹配。单看前者缺 5 组，另核 C# `Plan/Workflow/ModuleManifest.cs:7–21`、`Task/ModuleManifest.cs:7–13`。单看后者缺 20 组，另核 Py `equipment_observation/api/routes.py:165–198`、`maintenance/api/records.py`、`scheduling/api/routes.py:62–94`。仅作路径检查，响应层级按源码另判。
- `rg -n`、`sed -n`、`nl -ba` 对照手册行、双端 manifest、语言资源、页面、路由、服务、迁移、合同。早期探查推测路径未命中或 shell 展开失败，按实际目录重查。内联检查初版未补计划短路径前缀，补齐后复核。另以 `python3 -B -` 逐模块匹配两前端 titleKey 与中英文资源，退出 0，人工比对发现 F04。
- 按批准范围未运行应用、编译、单测、浏览器、API、真实空库或设备验证。未接触私密配置、联网、安装依赖、操作数据库或容器，未执行 Git 写操作。验证结果不证明目标环境可用，不授权上线或发布。

### 后续交接及 Human Owner

请 Development 在同一 r1 下逐项修订 F01–F04，保留本轮记录，更新交接摘要和自检。新一轮 Verification 复核修订及其余 AC。Human Owner 最终验收待定。

无临时资源。

## QA2 · 2026-12-26 · qa_passed

新的独立 Verification 在正式工作树复验 [r1 规格](spec.md) 和 [第二次开发交接](tasks.md)。F01–F04 已关闭，AC01–AC15 通过，无阻塞项。保留 QA1 失败历史。本轮只更新本文件的当前状态、交接及本节。

### 复验对象

- 正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`。文档已整合，未提交。
- SHA-256 核对结果为 spec.md `58d402c494c4c96df89d1d9a3f89c93ce505dd076660e54b0e5c371f025a69d0`，第二次交接 tasks.md `17d6b09c0d179b6dd430a674acdd0c3fbc1d5af82c05924aebb7ac06975c6fd4`。复验前 checklist.md 为 `a04115a0fe6c0b583bf0a54f6194ac18b415ced2633440e82aa2cb8d6bd28e20`。
- 从规格展开九对正文及两对目录，以排序后的相对 Path 和文件字节按交接算法重算，22 份集合 SHA-256 为 `9ad6892c855b30f47c33055946fc028b96144616f2204ec0d3e765fbf02a679f`，与第二次交接一致。以下沿用 QA1 的路径简写。

### QA1 问题复查

| 编号 | 结果及独立依据 |
|---|---|
| F01 | 关闭。双语 `generic-plan-performance-guide:258–267` 已把 `performance.hasPlan=false` 和 `planSync` 的 skipped/no_plan 放在 POST 回执。GET 直接查 `data.hasPlan` 和 20、0 两值，补建后再查两边。Py `performance/services/async_workflow.py:14–24,79–80`、`plan/services/async_workflow.py:69–88` 和 C# `Performance/PerformanceService.cs:17–21,50`、`PerformanceRules.cs:70,87–106` 分别支持这两个层级。 |
| F02 | 关闭。观测分册中文 13–31、43–89 行及英文对应段按目标分支，仅单路时只建实际温度、槽 1 和一项显示绑定。TS、JS `equipment/views/observations/admin.vue` 的指标表单没有启用开关。Py `equipment_observation/services/async_metric_definitions.py:16–28`、C# `Observation/Sources.cs:54–74` 过滤来源、区域与目标槽位，latest 查询含 sourceKey 和 target。 |
| F03 | 关闭。双语 `energy-management-guide:5,25–40,155–156,191–193` 区分管理员查样本及授权用户查统计。两端 `energy/manifest.*:13–40`、C# `Energy/Catalog.cs` 和 Py `equipment_observation/services/energy_reads.py` 支持页面及表计约束。Py `energy/services/async_energy_pricing.py:62–103` 及 C# `Energy/Pricing.cs:98–129` 对应小时 POST 单行、历史 GET 的 items 行、现价 GET 数组，已区分缺项目键、null 和零价。 |
| F04 | 关闭。总册第 2 节、系统第 1 节、维保起步与能耗各操作入口对齐两套 manifest 和两语 locales。复查系统设置 → 用户管理、System → User Management、Maintenance Management → Configuration Management 以及 Energy Management 下 Configuration、Data Management、Energy Stats 和 Energy Price。 |

### AC 独立复验

| AC | 结果 | 从首次使用起点核对的内容 |
|---|---|---|
| AC01 | 通过 | 九对正文齐全，六对既有路径、根计划跳转及观测登记旧锚点可达。两个目录均有总册。PW 目录可直达八分册、十菜单，包括 plan、performance、device、process。 |
| AC02 | 通过 | 总册 1–4 节覆盖三类读者、部署交接、登录停止条件、页面和业务授权、上海日期、十行前置与跳过条件、上线前待办和责任人。菜单见 F04。 |
| AC03 | 通过 | 按 GUIDE-A-001 串联 PRODUCT-A、MES-A-001、目标 120 m、实绩 45 → 120 m、厚度 1.25 → 1.24 → 1.23 mm。网页与接口建单二选一，B 另用新号。排班换今日或未来日，采样与查询同步移至已发生时段，实际班组、版次及历史 ID 来自读取或创建响应。 |
| AC04 | 通过 | 分别从目录和合册锚点进入，十菜单均有编号步骤、输入、结果、失败处理及回查。无现场数据可从管理员配置、网页录入、合成请求或空状态开始。SPC 独立核对原始点，卡片和曲线按目标取样。 |
| AC05 | 通过 | 系统第 2 节创建和重置均采用两层规则。TS `system/views/user/index.vue:358,368`、JS 同文件 356、366 限 6–20 位。Py `user/services/async_user.py:77,198,242` 与 `backend-python/core/security.py:36–43`、C# `User/Management/UserData.cs:54`、`UserChanges.cs:60–67,105` 均要求至少 8 位并含 ASCII 字母及数字。建议 16–20 位可兼容。角色可选性、本人限制、启用核对及重登与两端表单、页面授权数组和后端能力一致。 |
| AC06 | 通过 | 两端 `plan/components/fieldSettings.*`、`TaskPage.vue` 支持五项配置及补建。Py `performance/api/routes.py:56–57`、`performance/schemas/workflow.py` 和 C# `Performance/Input.cs:37–41`、`PerformanceRules.cs` 支持省略状态回到 running、显式完工、拒绝状态 null、保留省略值与按开关回写。核对快照和一次性回填，见 F01。 |
| AC07 | 通过 | 迁移 f0a2b4c6d8e1 第 90 行起始为空定义、修订 1。两端 QualityFieldForm 与 QualityList、Py `quality/services/results.py`、C# `Quality/Endpoints.cs`、`QualityService.cs` 支持人工创建、冲突、按号合并和目标约束。首次无记录须辨识 quality.not_found。Py `quality/services/async_quality.py:41–56,132` 的模拟写点与 C# `Quality/Spc.cs:41` 的查询已分别说明。 |
| AC08 | 通过 | 见 F02。双端观测管理页、Py `equipment_observation/services/registered_ingest.py:90–144`、`reads.py:100–136` 和 C# `Observation/Ingest.cs:86–129`、`Display.cs:17–31` 支持按来源、目标与任务查回、实时整包和历史追加。60 秒陈旧提示与两点 810.2 → 812.2 °C 的历史演练可分开检查。 |
| AC09 | 通过 | 见 F03。两端 `energy/views/consumption.vue` 显式时间窗取统计。Py `equipment_observation/services/energy_registered_ingest.py`、`energy_statistics.py` 和 C# `Energy/Ingest.cs`、`Statistics.cs` 支持 good 区间完整覆盖 15 分钟得 2.5 kWh。0.78 单价手算 1.95 CNY。七表边界差依次为 35、23、12、4.50、8.50、3.20、11.50。 |
| AC10 | 通过 | 双端 scheduling manifest、部署说明、Py `scheduling/config.py`、迁移 ca43e5c82ad1、`services/async_records.py:275` 及 C# `Configuration/LocalBusinessInput.cs:36,124`、`Scheduling/ModuleManifest.cs`、`ConfigurationService.cs:62` 明确默认关闭、私有业务码、workContent、当天或未来至少一班。首日两班、快照和跨日回查按 Py `scheduling/crud/async_records.py:83` 与 C# `Scheduling/RecordStore.cs:68`，次日 02:00 命中、08:00 排除。 |
| AC11 | 通过 | 迁移 b3a950e71c24 第 26–45 行的六种停机、四项保养与案例扩展已分开。双端 `maintenance/records.*`、RecordsPage、Py `maintenance/api/records.py` 和 C# `Maintenance/RecordService.cs` 支持三台账独立回查及网页与集成差别。停机 25 分钟，1 月 20 日加 8 天为 28 日。ARCH-MAINT-007 r1 历史观察与新合成输入分列。 |
| AC12 | 通过 | 两前端 `acquisition-data/views/sources/index.vue`、Py `plc_facts/api/v2.py:165–214`、`services/async_v2.py` 和 C# `Acquisition/Rules.cs:101–128`、`SampleStore.cs:69`、`Queries.cs` 支持普通来源登记、DB 21、字符串序号、INT 42、回执及历史详情。v2、v3、消费者边界与三类来源对照表可区分，观测与能耗查询参数见 Py `equipment_observation/api/routes.py:175–216`。 |
| AC13 | 通过 | 对照上述双端依据及现行 PW API 与各域合同。首次查无计划和实绩时按 task.not_found 判断，核对 Py `task/crud/async_records.py:16`、C# `Plan/Workflow/Services.cs:18` 和 `Performance/PerformanceService.cs:20`。配置采用、模拟点和返回差异有说明，未把同名示例解释成自动派工或跨域转换。 |
| AC14 | 通过 | 双语逐册比对标题层级、编号步骤、样本、菜单、结果及风险提示。链接、请求体与方法路径的独立检查见下。 |
| AC15 | 通过 | 两处 docs 中 16 项跟踪修改、6 项新增，四份治理索引仅有本任务行，另有本任务三文件。工作树 87 项扣除 29 项后有 58 项并行变化，未计入交付或改动。 |

### 核查方式与边界

- 本机 Darwin arm64，系统 Python 3.9.6，仓库根执行 `git rev-parse HEAD`、`shasum -a 256 platform-world/plans/ARCH-PW-008*/*`、`git --no-optional-locks status --short --untracked-files=all`、`git diff --stat`、`git diff -U0`（后两项限两处 docs 和四份治理索引）、`git diff --check -- docs platform-world/docs platform-world/PLAN*.md platform-world/plans/README*.md` 均退出 0。另读六份未跟踪正文。用 `rg -n`、`cat`、`sed -n` 比对正文、合同及实现。初查未找到局部 AGENTS 与推测的质量表单位置，确认适用根契约并按实际 `quality/components/QualityFieldForm.vue` 复查。
- `python3 -B -` 内联只读核查，退出 0。22 份路径与状态一致，未发现行尾空白、本机路径或所查凭据模式。290 处相对链接和锚点可定位。36 段 JSON 或 HTTP 正文按对象双语相等，另代入数字 ID 解析两份排班 heredoc，均有两班。用 Decimal、date 和 datetime 复算能耗、时长及日期。两前端十模块 manifest 的 titleKey 与中英资源逐项核对。
- 另用 `python3 -B -` 展开组合方法、维保资源及私有 CRUD、排班私有读取，补齐章节前缀并归一化路径参数，退出 0。两语各 86 组方法与路径，集合一致。13 份 C# Contract.json 及 49 份公开 openapi*.json 并集均能匹配。C# 快照缺的 4 组另查 `Plan/Workflow/ModuleManifest.cs:7–21`、`Task/ModuleManifest.cs:7–13`。公开快照未覆盖的 32 组另查 Py `equipment_observation/api/routes.py:165–198`、`maintenance/api/records.py:65–102,197–251`、`scheduling/api/routes.py:62–99,165–192`。统计仅证明路径和方法，操作与响应另按 AC 核对。
- 仅静态验证。未编译、运行单测、启动应用或容器、访问浏览器与接口、接触私密配置及数据库、操作现场设备、安装依赖、联网或执行 Git 写操作。目标部署版本、权限、开关及实际数据未验证，不能据此确认目标环境可用。

### 交接

交 Human Owner 最终验收 ARCH-PW-008 r1 双语文档及静态核查结果。最终验收待定。真实空库演练、接入、迁移、部署和上线均不在本次范围。

无临时资源。

## Human Owner 最终验收

2026-12-26（上海时间），Human Owner 在 QA2 通过后确认：“验收 ARCH-PW-008 r1。”

验收仅涵盖本次九组双语手册及静态核查结果。QA2 的 AC01–AC15 共 15 项全部通过，F01–F04 均已关闭。正式工作树中的 18 份手册和 4 份目录与 QA2 核验的 22 份文件集合摘要一致。本次仅记录验收决定，未重复执行 QA。

未执行真实空库演练、部署、上线或 Git 提交。目标环境可用性未验证。

无临时资源。

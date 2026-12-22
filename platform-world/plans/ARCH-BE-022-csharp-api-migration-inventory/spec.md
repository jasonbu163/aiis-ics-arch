Task ID: ARCH-BE-022
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-022 r2，交 Development 核对全量 API 迁移清单和联调依赖
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW Python 至 C# 公开 API 迁移清单与分批联调规划
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-018, ARCH-BE-020, ARCH-BE-023, ARCH-PLC-004

# PW 全量 API 迁移清单

## 1. 本次决策

**本次仅申请核对清单和依赖。** [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md) 确定独立后端设计。[020 r2 已终验](../ARCH-BE-020-csharp-dotenv-startup/checklist.md)，C# 采用 ASP.NET Core 原生 appsettings.json、开发期 User Secrets 和 dotnet run。默认回环地址为 http://127.0.0.1:18108。配置验收未覆盖业务兼容。本单不实施接口、不联调、不切换。

[018 r1 终验](../ARCH-BE-018-shared-api-documentation/checklist.md) 为 54 组、238 项、其中 49 项 Integration。73643694 工作树快照的 Python OpenAPI 与[共用索引](../../../contracts/pw-api-index.zh-CN.md)数量均为 54 组、240 项，其中 20 组 51 项 Integration。增加的 PW013、PW015 同属既有分组，v3 验收与部署另查 ARCH-PLC-004 r2。189 项常规操作中 152 项有 JS 封装候选，37 项未匹配。51 项 Integration 均无匹配。此处没有认定任何一项已完成兼容迁移。

## 2. 建议顺序与联调目标

> **2026-12-22 后续决定**　[ARCH-DOC-004 r1](../../../plans/ARCH-DOC-004-pw-dual-stack-shared-database/spec.md) 取代下文第 2 项的独立 C# 开发库要求及切换段的独立库身份、全面禁止共库条款。原 r2 清单与终验保留。
>
> - 同一环境共用一个 MySQL 业务库，结构变更只走 Python Alembic，C# EF Core 映射既有表。联调须核验获批目标库身份、结构兼容和授权方向的交叉读写。§3 和旧 tasks、checklist 的隔离要求按当时范围理解，临时隔离验证仍可按需安排。
> - 第 3 项的 TS 进度不阻断仅适用于存量清单排期。新功能先由 TS + Python 验证，再由 JS + C# 按同一业务规范、API 合同和验收用例独立复现。
> - R02 匿名 Plan 切片仍不得直接接入共享库。正式认证授权、防匿名绕过、实绩锁查、字段历史保护、同号与无同号回查仍是前提。每笔业务只提交一次，禁止自动回落。保留会话隔离、回退核账和 5190 单独审批要求。本决定不授权真实接入、写入或切换。

A–L 是稳定的分类编号。每类可拆单，提前实施的依赖仍按原行号计一次。总数包含 Integration，JS 列统计静态候选。

1. 020 r2 终验后先核对 022，再按 [023 r2](../ARCH-BE-023-csharp-auth-js-integration/spec.md) 走 A 的隔离认证。两单独立审批。
2. 另批独立 C# 开发库、账号与撤销记录持久化、正式入口认证和服务端授权。按实际调用从 D 提前必要的用户、项目或字典依赖，再落实 B 的任务字段（PW223–228）。
3. B 的 Plan（PW154–160）作为首个完整业务页面，先隔离证明，再单独批准切换 5190 并复测。之后推进 C 实绩，安排 ARCH-BE-021 Docker 和 ARCH-BE-017 Windows 交付，再按依赖推进 D 剩余项及 E–L。打包和 TS 进度均不阻断业务。

**长期开发配对，尚未切换。** [JS Vite](../../frontend-javascript/vite.config.js) 默认 5190，代理缺省指向 localhost:8000。后续复用现有配置，浏览器走同源 `/api/v1`，通过 `VITE_PROXY_TARGET=http://127.0.0.1:18108` 将整个 `/api` 转到 C# 正式开发入口。[TS Vite](../../frontend-typescript/vite.config.ts) 5191 继续对接 Python 8000。共用 PW 合同，前端不加语言分支。未迁能力保留在独立 Python 链路，5190 不按路径或失败状态回落 Python。

**切换条件与回退。** 先证明独立库身份、正式登录与授权、必要依赖和 Plan 列表、详情、taskNo 写入回查及越权拒绝。008 的匿名读写须退出联调入口并验证无法绕过权限。禁止共库、双写或提交结果未知时自动重试。另批切换前记录原代理、服务归属和恢复方法。切换与回退均使用隔离浏览器上下文，丢弃本次会话并重新登录，不跨后端复用 token 或 userInfo。核对代理与服务端请求，复测同一页面。目标错误、权限失守或读写不符立即停写，按获批方案恢复原代理并复测，单独核账，禁止自动回灌数据。

|批次|领域|总数|Integration|JS|后续验证重点|
|---|---|---:|---:|---:|---|
|A|认证会话|4|0|4|登录、当前用户、续期、退出与 capabilities 权限拒绝|
|B|任务字段与 Plan|13|4|8|先配置后列表、详情、taskNo 写入及回查，联验一个计划页面|
|C|Performance|6|2|3|按任务号回查计划和实绩，验证部分更新、重复提交与完成单重开风险|
|D|基础管理与服务|23|0|17|个人资料、密码、用户、项目、字典及根路径与健康响应，依赖项可先单批|
|E|排班|32|6|22|配置生效、班次跨日、日历和记录|
|F|质量|12|4|8|字段、结果和 SPC，核对启用项与 taskNo|
|G|维护|39|19|20|类型与字段先行，再核对日志、故障和停机|
|H|采集|18|3|8|来源、数据、消费者状态与租约，分别验证 v2 和 v3|
|I|设备和监视观测|43|4|32|核对发现、登记、快照与历史语义|
|J|能源|44|9|30|定价、配置、用量与区间边界|
|K|控制代理|3|0|0|隔离模拟调用方，核对作用域、授权与令牌失效，禁止触发现场动作|
|L|结构维护|3|0|0|单独评审特权操作、目标身份、备份与恢复前提|

## 3. 范围、需求与验收

- R01 以本单行号定位，以大写方法和完整路径为比较键。Development 在合成配置、隔离且禁止网络和数据库连接的环境中复核 Python 项目锁定依赖下的 create_app(testing=True).openapi()，逐项比对主 Tag、operationId、唯一性和分组，核对共享表。r2 静态对照中文索引，54 组计数、51 项 Integration 的方法、路径和 Tag 一致。常规组示例不能证明全部操作一致，实施时复核双语索引与实际导出。记录源码版本、工作树差异、命令、退出码与差集。主键变更、增删及重分组不得靠总数抵消。保留旧行号，实质变化交 PM 新版。
- R02 对照 C# Program、模块注册、控制器及模型，分别记录同路、缺失和反向独有。当前 PW213 仅进程存活，PW154、PW156 为匿名学习切片，另有 **C# 独有 POST /api/v1/plans**，不计入 240。独有创建基于 plans.coil_no，无法替代 Python plan_main.task_no 的 upsert。评估隔离保留或退役须另批，禁止直接共库或将匿名写入暴露给正式前端。
- R03 从 JS 请求基址、方法、模板变量与动态构造追到封装文件，复核匹配和未匹配两侧。区分封装、实际调用、mock 与运行证据。另列无公开匹配的旧封装，如 app/performance/api/transform.js 的 split、merge、详情及 lineage.js 的 lineage-summary、effective-weight，核查引用后再决定去留。不得据此新增端点。capabilities 是会话权限字段，PW013 是 PLC 能力发现，二者分开。
- R04 对照[共用规范](../../../contracts/pw-api-standard.zh-CN.md)与[接入指南](../../../contracts/pw-api-integration-guide.zh-CN.md)区分调用方。PW001–007 消费者与 PW019–021 控制代理等常规组含机器场景。Tag 和 JS 命中都不能决定认证。隐藏 by-task 等别名、旧机器路径和退役方法按指南逐方法另核后继及错误码，不补入公开集合，不自动恢复。例外包括免 Token 指标发现、来源登记和租约约束，不能全组放开。
- R05 验收要求为第 4 节行号无重复或遗漏，批次互斥且总计 240，54/51/152 口径可重算，C# 三处重合及一项独有、JS 反向差集和隐藏退役清单均有出处。逐项记录与本表的差异，无差异可引用行号区间。独立 Verification 重新核算集合及分类，复核每批依赖和风险。按批列清页面、调用方、联调环境、证据要求与例外理由，标清提前项和切换阻塞项。未解释差异不得通过。

**未来各批准入。** 每批锁定行号和源码版本，按 007 r2 在单 API 工程内分层，核验路由、英文 Tag、operationId、认证、legacy/actions 权限、字段缺省与 null、分页、错误和实际响应。核对上海时间 +08:00、精度、查询 %2B、默认半开和仅指定查询的 endInclusive、事件与保存时间。按模块实际表约束核对隔离读写和幂等，不依赖全库固定 revision，不自动迁移。A 与切换前的页面先用隔离端口。切换后每批有页面的操作在 5190 关闭 mock，用真实浏览器记录路由、操作结果、网络状态、C# 对应请求、权限拒绝、会话过期与业务回查。Integration、机器调用和无页面项注明原因，随域用隔离客户端及合成数据独立验证，特权维护另批。逐项留存脱敏请求响应、数据结果、差异与回退策略。

**写入边界与交接。** PM 只写本 spec。精确批准后 Development 仅写同目录 tasks.md，按 aiis、project-governance、backend-arch、interface-lineage-audit 核对，交接后 fresh-context Verification 仅写 checklist.md，最终由 Human Owner 验收。主会话另管索引。隔离临时材料限仓根 .local/ARCH-BE-022/，记录用途并在验收后定向回收。禁改实现、测试、依赖、配置、共用合同或其他任务，禁读真实配置、启动服务、访问数据库或设备、部署、发版和推送。快照漂移时暂停对应结论，保留旧证据并回到 PM 修订，无运行切换需要回滚。旧封装取舍、学习接口退出和最终流量切换留待各批决策。

## 4. 逐项清单

JS 相对 frontend-javascript/src/，短横线表示未找到静态候选。C# 列中「缺」表示未见对应公开方法路径，「异」表示同路不同合同，「活」表示同路存活探针。行号只在本清单内定位，operationId 为导出值。

|行号|批|英文 Tag|方法|路径|operationId|JS|C#|
|---|---|---|---|---|---|---|---|
|PW001|H|Acquisition - Consumers|GET|`/api/v1/acquisition-consumers/{consumerId}`|`acq_consumer_status`|-|缺|
|PW002|H|Acquisition - Consumers|GET|`/api/v1/acquisition-consumers/{consumerId}/next`|`acq_consumer_next`|-|缺|
|PW003|H|Acquisition - Consumers|POST|`/api/v1/acquisition-consumers/{consumerId}/lease`|`acq_consumer_lease`|-|缺|
|PW004|H|Acquisition - Consumers|POST|`/api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}/ack`|`acq_consumer_ack`|-|缺|
|PW005|H|Acquisition - Consumers|PUT|`/api/v1/acquisition-consumers/{consumerId}`|`acq_consumer_create`|-|缺|
|PW006|H|Acquisition - Consumers|PUT|`/api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}`|`acq_consumer_pending`|-|缺|
|PW007|H|Acquisition - Consumers|PUT|`/api/v1/acquisition-consumers/{consumerId}/run-state`|`acq_consumer_run_state`|-|缺|
|PW008|H|Acquisition - Data|GET|`/api/v1/acquisition-data/history`|`plc_facts_v2_history`|app/acquisition-data/api/index.js|缺|
|PW009|H|Acquisition - Data|GET|`/api/v1/acquisition-data/history/{id}`|`plc_facts_v2_history_detail`|app/acquisition-data/api/index.js|缺|
|PW010|H|Acquisition - Data|GET|`/api/v1/acquisition-data/latest`|`plc_facts_v2_latest`|app/acquisition-data/api/index.js|缺|
|PW011|H|Acquisition - Data|GET|`/api/v1/acquisition-data/latest/browse`|`plc_facts_v2_latest_browse`|app/acquisition-data/api/index.js|缺|
|PW012|H|Acquisition - Data|GET|`/api/v1/acquisition-data/options`|`plc_facts_v2_options`|app/acquisition-data/api/index.js|缺|
|PW013|H|Acquisition - Data - Integration|GET|`/api/v1/integration/plc-facts/v3/capabilities`|`plc_facts_v3_capabilities`|-|缺|
|PW014|H|Acquisition - Data - Integration|POST|`/api/v1/integration/plc-facts/samples`|`plc_facts_v2_sample`|-|缺|
|PW015|H|Acquisition - Data - Integration|POST|`/api/v1/integration/plc-facts/v3/samples`|`plc_facts_v3_sample`|-|缺|
|PW016|H|Acquisition - Sources|GET|`/api/v1/admin/acquisition-sources`|`sources_api_v1_admin_acquisition_sources_get`|app/acquisition-data/api/index.js|缺|
|PW017|H|Acquisition - Sources|PATCH|`/api/v1/admin/acquisition-sources`|`update_api_v1_admin_acquisition_sources_patch`|app/acquisition-data/api/index.js|缺|
|PW018|H|Acquisition - Sources|POST|`/api/v1/admin/acquisition-sources`|`register_api_v1_admin_acquisition_sources_post`|app/acquisition-data/api/index.js|缺|
|PW019|K|Control Agent|GET|`/api/v1/control-agent/action-scopes`|`list_control_agent_action_scopes_api_v1_control_agent_action_scopes_get`|-|缺|
|PW020|K|Control Agent|POST|`/api/v1/control-agent/authorization/verify`|`verify_control_agent_authorization_api_v1_control_agent_authorization_verify_post`|-|缺|
|PW021|K|Control Agent|POST|`/api/v1/control-agent/gate-tokens`|`issue_control_agent_gate_token_api_v1_control_agent_gate_tokens_post`|-|缺|
|PW022|J|Energy - Configuration|DELETE|`/api/v1/energy/write-sources/{sourceKey}`|`delete_energy_write_source_api_v1_energy_write_sources__sourceKey__delete`|app/energy/api/observations.js|缺|
|PW023|J|Energy - Configuration|GET|`/api/v1/energy/curve-configs`|`list_energy_curve_groups_api_v1_energy_curve_configs_get`|-|缺|
|PW024|J|Energy - Configuration|GET|`/api/v1/energy/curve-configs-v2`|`list_energy_curve_groups_v2_api_v1_energy_curve_configs_v2_get`|app/energy/api/observations.js|缺|
|PW025|J|Energy - Configuration|GET|`/api/v1/energy/meters`|`list_energy_meters_api_v1_energy_meters_get`|app/energy/api/observations.js|缺|
|PW026|J|Energy - Configuration|GET|`/api/v1/energy/metric-configs`|`energy_configs_api_v1_energy_metric_configs_get`|app/energy/api/observations.js|缺|
|PW027|J|Energy - Configuration|GET|`/api/v1/energy/sampling-groups`|`list_energy_sampling_groups_api_v1_energy_sampling_groups_get`|app/energy/api/observations.js|缺|
|PW028|J|Energy - Configuration|GET|`/api/v1/energy/write-sources`|`list_energy_write_sources_api_v1_energy_write_sources_get`|app/energy/api/observations.js|缺|
|PW029|J|Energy - Configuration|PATCH|`/api/v1/energy/curve-configs-v2/{curveGroupKey}`|`patch_energy_curve_group_v2_api_v1_energy_curve_configs_v2__curveGroupKey__patch`|app/energy/api/observations.js|缺|
|PW030|J|Energy - Configuration|PATCH|`/api/v1/energy/curve-configs/{curveGroupKey}`|`patch_energy_curve_group_api_v1_energy_curve_configs__curveGroupKey__patch`|-|缺|
|PW031|J|Energy - Configuration|PATCH|`/api/v1/energy/meters`|`patch_energy_meter_api_v1_energy_meters_patch`|app/energy/api/observations.js|缺|
|PW032|J|Energy - Configuration|PATCH|`/api/v1/energy/metric-configs`|`patch_energy_config_at_key_api_v1_energy_metric_configs_patch`|app/energy/api/observations.js|缺|
|PW033|J|Energy - Configuration|PATCH|`/api/v1/energy/metric-configs/{meter_id}/{group_key}/{metric_key}`|`patch_energy_config_api_v1_energy_metric_configs__meter_id___group_key___metric_key__patch`|-|缺|
|PW034|J|Energy - Configuration|PATCH|`/api/v1/energy/sampling-groups`|`patch_energy_sampling_group_api_v1_energy_sampling_groups_patch`|app/energy/api/observations.js|缺|
|PW035|J|Energy - Configuration|PATCH|`/api/v1/energy/write-sources/{sourceKey}`|`patch_energy_write_source_api_v1_energy_write_sources__sourceKey__patch`|app/energy/api/observations.js|缺|
|PW036|J|Energy - Configuration|POST|`/api/v1/energy/curve-configs`|`add_energy_curve_group_api_v1_energy_curve_configs_post`|-|缺|
|PW037|J|Energy - Configuration|POST|`/api/v1/energy/curve-configs-v2`|`add_energy_curve_group_v2_api_v1_energy_curve_configs_v2_post`|app/energy/api/observations.js|缺|
|PW038|J|Energy - Configuration|POST|`/api/v1/energy/meters`|`add_energy_meter_api_v1_energy_meters_post`|app/energy/api/observations.js|缺|
|PW039|J|Energy - Configuration|POST|`/api/v1/energy/metric-configs`|`add_energy_config_api_v1_energy_metric_configs_post`|app/energy/api/observations.js|缺|
|PW040|J|Energy - Configuration|POST|`/api/v1/energy/sampling-groups`|`add_energy_sampling_group_api_v1_energy_sampling_groups_post`|app/energy/api/observations.js|缺|
|PW041|J|Energy - Configuration|POST|`/api/v1/energy/write-sources`|`add_energy_write_source_api_v1_energy_write_sources_post`|app/energy/api/observations.js|缺|
|PW042|J|Energy - Configuration - Integration|GET|`/api/v1/integration/energy/consumption/metric-definitions`|`registered_energy_definitions_api_v1_integration_energy_consumption_metric_definitions_get`|-|缺|
|PW043|J|Energy - Consumption|GET|`/api/v1/energy/admin/consumption-samples`|`energy_admin_samples_api_v1_energy_admin_consumption_samples_get`|app/energy/api/observations.js|缺|
|PW044|J|Energy - Consumption|GET|`/api/v1/energy/consumption/curve-configs`|`energy_consumption_curve_groups_api_v1_energy_consumption_curve_configs_get`|-|缺|
|PW045|J|Energy - Consumption|GET|`/api/v1/energy/consumption/curve-configs-v2`|`energy_consumption_curve_groups_v2_api_v1_energy_consumption_curve_configs_v2_get`|app/energy/api/observations.js|缺|
|PW046|J|Energy - Consumption|GET|`/api/v1/energy/consumption/definitions`|`energy_read_definitions_api_v1_energy_consumption_definitions_get`|app/energy/api/observations.js|缺|
|PW047|J|Energy - Consumption|GET|`/api/v1/energy/consumption/latest-target`|`energy_latest_target_api_v1_energy_consumption_latest_target_get`|app/energy/api/observations.js|缺|
|PW048|J|Energy - Consumption|GET|`/api/v1/energy/consumption/options`|`energy_options_api_v1_energy_consumption_options_get`|app/energy/api/observations.js|缺|
|PW049|J|Energy - Consumption|GET|`/api/v1/energy/consumption/samples`|`energy_samples_api_v1_energy_consumption_samples_get`|app/energy/api/observations.js|缺|
|PW050|J|Energy - Consumption|GET|`/api/v1/energy/consumption/summary`|`energy_summary_api_v1_energy_consumption_summary_get`|app/energy/api/observations.js|缺|
|PW051|J|Energy - Consumption|PATCH|`/api/v1/energy/admin/consumption-samples/{identity}`|`patch_energy_sample_api_v1_energy_admin_consumption_samples__identity__patch`|app/energy/api/observations.js|缺|
|PW052|J|Energy - Consumption - Integration|GET|`/api/v1/integration/energy/consumption/latest`|`public_energy_latest_api_v1_integration_energy_latest_get`|-|缺|
|PW053|J|Energy - Consumption - Integration|GET|`/api/v1/integration/energy/consumption/samples`|`public_energy_history_api_v1_integration_energy_samples_get`|-|缺|
|PW054|J|Energy - Consumption - Integration|GET|`/api/v1/integration/energy/consumption/task-usage`|`public_energy_task_usage_api_v1_integration_energy_task_usage_get`|-|缺|
|PW055|J|Energy - Consumption - Integration|GET|`/api/v1/integration/energy/consumption/task-usage/by-taskno/{taskNo}`|`public_energy_task_usage_api_v1_integration_energy_consumption_task_usage_by_taskno__taskNo__get`|-|缺|
|PW056|J|Energy - Consumption - Integration|POST|`/api/v1/integration/energy/consumption/registered-samples`|`write_registered_energy_api_v1_integration_energy_registered_samples_post`|-|缺|
|PW057|J|Energy - Pricing|GET|`/api/v1/energy/pricing/current`|`current_api_v1_energy_pricing_current_get`|app/energy/api/pricing.js|缺|
|PW058|J|Energy - Pricing|GET|`/api/v1/energy/pricing/hours`|`hours_api_v1_energy_pricing_hours_get`|app/energy/api/pricing.js|缺|
|PW059|J|Energy - Pricing|GET|`/api/v1/energy/pricing/items`|`items_api_v1_energy_pricing_items_get`|app/energy/api/pricing.js|缺|
|PW060|J|Energy - Pricing|PATCH|`/api/v1/energy/pricing/items/{itemKey}`|`update_item_api_v1_energy_pricing_items__itemKey__patch`|app/energy/api/pricing.js|缺|
|PW061|J|Energy - Pricing|POST|`/api/v1/energy/pricing/hours`|`save_hour_api_v1_energy_pricing_hours_post`|app/energy/api/pricing.js|缺|
|PW062|J|Energy - Pricing|POST|`/api/v1/energy/pricing/items`|`create_item_api_v1_energy_pricing_items_post`|app/energy/api/pricing.js|缺|
|PW063|J|Energy - Pricing - Integration|GET|`/api/v1/integration/energy/pricing/current`|`integration_current_api_v1_integration_energy_pricing_current_get`|-|缺|
|PW064|J|Energy - Pricing - Integration|GET|`/api/v1/integration/energy/pricing/hours`|`integration_hours_api_v1_integration_energy_pricing_hours_get`|-|缺|
|PW065|J|Energy - Pricing - Integration|POST|`/api/v1/integration/energy/pricing/hours`|`integration_save_hour_api_v1_integration_energy_pricing_hours_post`|-|缺|
|PW066|I|Equipment - Observation|DELETE|`/api/v1/equipment/write-sources/{sourceKey}`|`delete_write_source_api_v1_equipment_write_sources__sourceKey__delete`|app/equipment/api/observations.js|缺|
|PW067|I|Equipment - Observation|GET|`/api/v1/equipment/admin/latest-snapshots`|`latest_list_api_v1_equipment_admin_latest_snapshots_get`|app/equipment/api/observations.js|缺|
|PW068|I|Equipment - Observation|GET|`/api/v1/equipment/admin/latest-snapshots/by-taskno/{taskNo}`|`latest_list_api_v1_equipment_admin_latest_snapshots_by_taskno__taskNo__get`|-|缺|
|PW069|I|Equipment - Observation|GET|`/api/v1/equipment/admin/latest-snapshots/{record_id}`|`latest_detail_api_v1_equipment_admin_latest_snapshots__record_id__get`|app/equipment/api/observations.js|缺|
|PW070|I|Equipment - Observation|GET|`/api/v1/equipment/card-configs`|`list_cards_api_v1_equipment_card_configs_get`|app/equipment/api/observations.js|缺|
|PW071|I|Equipment - Observation|GET|`/api/v1/equipment/latest-cards`|`latest_cards_api_v1_equipment_latest_cards_get`|app/equipment/api/observations.js|缺|
|PW072|I|Equipment - Observation|GET|`/api/v1/equipment/latest-cards/by-taskno/{taskNo}`|`latest_cards_api_v1_equipment_latest_cards_by_taskno__taskNo__get`|-|缺|
|PW073|I|Equipment - Observation|GET|`/api/v1/equipment/metric-configs`|`metric_configs_api_v1_equipment_metric_configs_get`|app/equipment/api/observations.js|缺|
|PW074|I|Equipment - Observation|GET|`/api/v1/equipment/metric-groups`|`metric_groups_api_v1_equipment_metric_groups_get`|app/equipment/api/observations.js|缺|
|PW075|I|Equipment - Observation|GET|`/api/v1/equipment/metric-slot-bindings`|`list_bindings_api_v1_equipment_metric_slot_bindings_get`|app/equipment/api/observations.js|缺|
|PW076|I|Equipment - Observation|GET|`/api/v1/equipment/observation-list-columns`|`observation_list_columns_api_v1_equipment_observation_list_columns_get`|app/equipment/api/observations.js|缺|
|PW077|I|Equipment - Observation|GET|`/api/v1/equipment/observation-options`|`equipment_options_api_v1_equipment_observation_options_get`|app/equipment/api/observations.js|缺|
|PW078|I|Equipment - Observation|GET|`/api/v1/equipment/sampled-tasks`|`sampled_tasks_api_v1_equipment_sampled_tasks_get`|app/equipment/api/observations.js|缺|
|PW079|I|Equipment - Observation|GET|`/api/v1/equipment/write-sources`|`list_write_sources_api_v1_equipment_write_sources_get`|app/equipment/api/observations.js|缺|
|PW080|I|Equipment - Observation|PATCH|`/api/v1/equipment/admin/latest-snapshots/{record_id}`|`edit_latest_api_v1_equipment_admin_latest_snapshots__record_id__patch`|app/equipment/api/observations.js|缺|
|PW081|I|Equipment - Observation|PATCH|`/api/v1/equipment/card-configs/{key}`|`patch_card_api_v1_equipment_card_configs__key__patch`|app/equipment/api/observations.js|缺|
|PW082|I|Equipment - Observation|PATCH|`/api/v1/equipment/metric-configs/{metric_key}`|`patch_metric_api_v1_equipment_metric_configs__metric_key__patch`|app/equipment/api/observations.js|缺|
|PW083|I|Equipment - Observation|PATCH|`/api/v1/equipment/metric-groups/{key}`|`patch_metric_group_api_v1_equipment_metric_groups__key__patch`|app/equipment/api/observations.js|缺|
|PW084|I|Equipment - Observation|PATCH|`/api/v1/equipment/metric-slot-bindings/{target}/{group_key}/{slot_no}`|`patch_binding_api_v1_equipment_metric_slot_bindings__target___group_key___slot_no__patch`|app/equipment/api/observations.js|缺|
|PW085|I|Equipment - Observation|PATCH|`/api/v1/equipment/write-sources/{sourceKey}`|`patch_write_source_api_v1_equipment_write_sources__sourceKey__patch`|app/equipment/api/observations.js|缺|
|PW086|I|Equipment - Observation|POST|`/api/v1/equipment/card-configs`|`add_card_api_v1_equipment_card_configs_post`|app/equipment/api/observations.js|缺|
|PW087|I|Equipment - Observation|POST|`/api/v1/equipment/metric-configs`|`add_metric_api_v1_equipment_metric_configs_post`|app/equipment/api/observations.js|缺|
|PW088|I|Equipment - Observation|POST|`/api/v1/equipment/metric-groups`|`add_metric_group_api_v1_equipment_metric_groups_post`|app/equipment/api/observations.js|缺|
|PW089|I|Equipment - Observation|POST|`/api/v1/equipment/metric-slot-bindings`|`add_binding_api_v1_equipment_metric_slot_bindings_post`|app/equipment/api/observations.js|缺|
|PW090|I|Equipment - Observation|POST|`/api/v1/equipment/write-sources`|`add_write_source_api_v1_equipment_write_sources_post`|app/equipment/api/observations.js|缺|
|PW091|G|Maintenance - Fault Logs|DELETE|`/api/v1/maintenance/fault-logs/{id}`|`delete_record_api_v1_maintenance_fault_logs__id__delete`|app/maintenance/api/records.js|缺|
|PW092|G|Maintenance - Fault Logs|GET|`/api/v1/maintenance/fault-logs`|`list_records_api_v1_maintenance_fault_logs_get`|app/maintenance/api/records.js|缺|
|PW093|G|Maintenance - Fault Logs|GET|`/api/v1/maintenance/fault-logs/{id}`|`get_record_api_v1_maintenance_fault_logs__id__get`|app/maintenance/api/records.js|缺|
|PW094|G|Maintenance - Fault Logs|POST|`/api/v1/maintenance/fault-logs`|`create_record_api_v1_maintenance_fault_logs_post`|app/maintenance/api/records.js|缺|
|PW095|G|Maintenance - Fault Logs|PUT|`/api/v1/maintenance/fault-logs/{id}`|`update_record_api_v1_maintenance_fault_logs__id__put`|app/maintenance/api/records.js|缺|
|PW096|G|Maintenance - Fault Logs - Integration|GET|`/api/v1/integration/maintenance/fault-logs`|`list_records_api_v1_integration_maintenance_fault_logs_get`|-|缺|
|PW097|G|Maintenance - Fault Logs - Integration|GET|`/api/v1/integration/maintenance/fault-logs/by-equipmentcode/{equipmentCode}`|`by_equipment_api_v1_integration_maintenance_fault_logs_by_equipmentcode__equipmentCode__get`|-|缺|
|PW098|G|Maintenance - Fault Logs - Integration|GET|`/api/v1/integration/maintenance/fault-logs/by-linecode/{lineCode}`|`by_line_api_v1_integration_maintenance_fault_logs_by_linecode__lineCode__get`|-|缺|
|PW099|G|Maintenance - Fault Logs - Integration|GET|`/api/v1/integration/maintenance/fault-logs/by-taskno/{taskNo}`|`by_task_api_v1_integration_maintenance_fault_logs_by_taskno__taskNo__get`|-|缺|
|PW100|G|Maintenance - Fault Logs - Integration|GET|`/api/v1/integration/maintenance/fault-logs/{id}`|`get_record_api_v1_integration_maintenance_fault_logs__id__get`|-|缺|
|PW101|G|Maintenance - Fault Logs - Integration|POST|`/api/v1/integration/maintenance/fault-logs`|`create_record_api_v1_integration_maintenance_fault_logs_post`|-|缺|
|PW102|G|Maintenance - Field Configs|GET|`/api/v1/maintenance/field-configs`|`field_configs_api_v1_maintenance_field_configs_get`|app/maintenance/api/records.js|缺|
|PW103|G|Maintenance - Field Configs|PUT|`/api/v1/maintenance/field-configs`|`save_field_configs_api_v1_maintenance_field_configs_put`|app/maintenance/api/records.js|缺|
|PW104|G|Maintenance - Field Configs - Integration|GET|`/api/v1/integration/maintenance/field-configs`|`public_field_configs_api_v1_integration_maintenance_field_configs_get`|-|缺|
|PW105|G|Maintenance - Logs|DELETE|`/api/v1/maintenance/logs/{id}`|`delete_record_api_v1_maintenance_logs__id__delete`|app/maintenance/api/records.js|缺|
|PW106|G|Maintenance - Logs|GET|`/api/v1/maintenance/logs`|`list_records_api_v1_maintenance_logs_get`|app/maintenance/api/records.js|缺|
|PW107|G|Maintenance - Logs|GET|`/api/v1/maintenance/logs/{id}`|`get_record_api_v1_maintenance_logs__id__get`|app/maintenance/api/records.js|缺|
|PW108|G|Maintenance - Logs|POST|`/api/v1/maintenance/logs`|`create_record_api_v1_maintenance_logs_post`|app/maintenance/api/records.js|缺|
|PW109|G|Maintenance - Logs|PUT|`/api/v1/maintenance/logs/{id}`|`update_record_api_v1_maintenance_logs__id__put`|app/maintenance/api/records.js|缺|
|PW110|G|Maintenance - Logs - Integration|GET|`/api/v1/integration/maintenance/logs`|`list_records_api_v1_integration_maintenance_logs_get`|-|缺|
|PW111|G|Maintenance - Logs - Integration|GET|`/api/v1/integration/maintenance/logs/by-equipmentcode/{equipmentCode}`|`by_equipment_api_v1_integration_maintenance_logs_by_equipmentcode__equipmentCode__get`|-|缺|
|PW112|G|Maintenance - Logs - Integration|GET|`/api/v1/integration/maintenance/logs/by-linecode/{lineCode}`|`by_line_api_v1_integration_maintenance_logs_by_linecode__lineCode__get`|-|缺|
|PW113|G|Maintenance - Logs - Integration|GET|`/api/v1/integration/maintenance/logs/by-taskno/{taskNo}`|`by_task_api_v1_integration_maintenance_logs_by_taskno__taskNo__get`|-|缺|
|PW114|G|Maintenance - Logs - Integration|GET|`/api/v1/integration/maintenance/logs/{id}`|`get_record_api_v1_integration_maintenance_logs__id__get`|-|缺|
|PW115|G|Maintenance - Logs - Integration|POST|`/api/v1/integration/maintenance/logs`|`create_record_api_v1_integration_maintenance_logs_post`|-|缺|
|PW116|G|Maintenance - Stop Records|DELETE|`/api/v1/maintenance/stop-records/{id}`|`delete_record_api_v1_maintenance_stop_records__id__delete`|app/maintenance/api/records.js|缺|
|PW117|G|Maintenance - Stop Records|GET|`/api/v1/maintenance/stop-records`|`list_records_api_v1_maintenance_stop_records_get`|app/maintenance/api/records.js|缺|
|PW118|G|Maintenance - Stop Records|GET|`/api/v1/maintenance/stop-records/{id}`|`get_record_api_v1_maintenance_stop_records__id__get`|app/maintenance/api/records.js|缺|
|PW119|G|Maintenance - Stop Records|POST|`/api/v1/maintenance/stop-records`|`create_record_api_v1_maintenance_stop_records_post`|app/maintenance/api/records.js|缺|
|PW120|G|Maintenance - Stop Records|PUT|`/api/v1/maintenance/stop-records/{id}`|`update_record_api_v1_maintenance_stop_records__id__put`|app/maintenance/api/records.js|缺|
|PW121|G|Maintenance - Stop Records - Integration|GET|`/api/v1/integration/maintenance/stop-records`|`list_records_api_v1_integration_maintenance_stop_records_get`|-|缺|
|PW122|G|Maintenance - Stop Records - Integration|GET|`/api/v1/integration/maintenance/stop-records/by-linecode/{lineCode}`|`by_line_api_v1_integration_maintenance_stop_records_by_linecode__lineCode__get`|-|缺|
|PW123|G|Maintenance - Stop Records - Integration|GET|`/api/v1/integration/maintenance/stop-records/by-taskno/{taskNo}`|`by_task_api_v1_integration_maintenance_stop_records_by_taskno__taskNo__get`|-|缺|
|PW124|G|Maintenance - Stop Records - Integration|GET|`/api/v1/integration/maintenance/stop-records/{id}`|`get_record_api_v1_integration_maintenance_stop_records__id__get`|-|缺|
|PW125|G|Maintenance - Stop Records - Integration|POST|`/api/v1/integration/maintenance/stop-records`|`create_record_api_v1_integration_maintenance_stop_records_post`|-|缺|
|PW126|G|Maintenance - Type Configs|GET|`/api/v1/maintenance/type-configs`|`type_configs_api_v1_maintenance_type_configs_get`|app/maintenance/api/records.js|缺|
|PW127|G|Maintenance - Type Configs|POST|`/api/v1/maintenance/type-configs`|`create_type_config_api_v1_maintenance_type_configs_post`|app/maintenance/api/records.js|缺|
|PW128|G|Maintenance - Type Configs|PUT|`/api/v1/maintenance/type-configs/{code}`|`update_type_config_api_v1_maintenance_type_configs__code__put`|app/maintenance/api/records.js|缺|
|PW129|G|Maintenance - Type Configs - Integration|GET|`/api/v1/integration/maintenance/type-configs`|`public_type_configs_api_v1_integration_maintenance_type_configs_get`|-|缺|
|PW130|I|Monitor - Observation|GET|`/api/v1/monitor/admin/history-samples`|`history_list_api_v1_monitor_admin_history_samples_get`|app/monitor/api/observations.js|缺|
|PW131|I|Monitor - Observation|GET|`/api/v1/monitor/admin/history-samples/by-taskno/{taskNo}`|`history_list_api_v1_monitor_admin_history_samples_by_taskno__taskNo__get`|-|缺|
|PW132|I|Monitor - Observation|GET|`/api/v1/monitor/admin/history-samples/{record_id}`|`history_detail_api_v1_monitor_admin_history_samples__record_id__get`|app/monitor/api/observations.js|缺|
|PW133|I|Monitor - Observation|GET|`/api/v1/monitor/curve-configs`|`list_curves_api_v1_monitor_curve_configs_get`|app/monitor/api/observations.js|缺|
|PW134|I|Monitor - Observation|GET|`/api/v1/monitor/history-curves`|`history_curves_api_v1_monitor_history_curves_get`|app/monitor/api/observations.js|缺|
|PW135|I|Monitor - Observation|GET|`/api/v1/monitor/history-curves/by-taskno/{taskNo}`|`history_curves_api_v1_monitor_history_curves_by_taskno__taskNo__get`|-|缺|
|PW136|I|Monitor - Observation|GET|`/api/v1/monitor/history-default-context`|`history_default_context_api_v1_monitor_history_default_context_get`|app/monitor/api/observations.js|缺|
|PW137|I|Monitor - Observation|GET|`/api/v1/monitor/history-default-context/by-taskno/{taskNo}`|`history_default_context_api_v1_monitor_history_default_context_by_taskno__taskNo__get`|-|缺|
|PW138|I|Monitor - Observation|GET|`/api/v1/monitor/history-samples`|`history_samples_api_v1_monitor_history_samples_get`|-|缺|
|PW139|I|Monitor - Observation|GET|`/api/v1/monitor/history-samples/by-taskno/{taskNo}`|`history_samples_api_v1_monitor_history_samples_by_taskno__taskNo__get`|-|缺|
|PW140|I|Monitor - Observation|GET|`/api/v1/monitor/observation-options`|`monitor_options_api_v1_monitor_observation_options_get`|app/monitor/api/observations.js|缺|
|PW141|I|Monitor - Observation|PATCH|`/api/v1/monitor/admin/history-samples/{record_id}`|`edit_history_api_v1_monitor_admin_history_samples__record_id__patch`|app/monitor/api/observations.js|缺|
|PW142|I|Monitor - Observation|PATCH|`/api/v1/monitor/curve-configs/{key}`|`patch_curve_api_v1_monitor_curve_configs__key__patch`|app/monitor/api/observations.js|缺|
|PW143|I|Monitor - Observation|POST|`/api/v1/monitor/curve-configs`|`add_curve_api_v1_monitor_curve_configs_post`|app/monitor/api/observations.js|缺|
|PW144|I|Observation - Metrics - Integration|GET|`/api/v1/integration/observations/metric-definitions`|`registered_observation_definitions_api_v1_integration_observations_metric_definitions_get`|-|缺|
|PW145|I|Observation - Samples - Integration|GET|`/api/v1/integration/observations/latest`|`read_observation_api_v1_integration_observations_latest_get`|-|缺|
|PW146|I|Observation - Samples - Integration|GET|`/api/v1/integration/observations/latest/by-taskno/{taskNo}`|`read_observation_api_v1_integration_observations_latest_by_taskno__taskNo__get`|-|缺|
|PW147|I|Observation - Samples - Integration|POST|`/api/v1/integration/observations`|`write_observation_api_v1_integration_observations_post`|-|缺|
|PW148|C|Performance|GET|`/api/v1/performances`|`performances_api_v1_performances_get`|app/performance/api/index.js|缺|
|PW149|C|Performance|GET|`/api/v1/performances/by-taskno/{taskNo}`|`performance_by_task_api_v1_performances_by_taskno__taskNo__get`|-|缺|
|PW150|C|Performance|GET|`/api/v1/performances/{id}`|`detail_api_v1_performances__id__get`|app/performance/api/index.js|缺|
|PW151|C|Performance|POST|`/api/v1/performances/upsert`|`manual_edit_api_v1_performances_upsert_post`|app/performance/api/index.js|缺|
|PW152|C|Performance - Integration|GET|`/api/v1/integration/performances/by-taskno/{taskNo}`|`integration_performance_api_v1_integration_performances_by_task__taskNo__get`|-|缺|
|PW153|C|Performance - Integration|POST|`/api/v1/integration/performances/upsert`|`integration_performance_upsert_api_v1_integration_performances_upsert_post`|-|缺|
|PW154|B|Plan|GET|`/api/v1/plans`|`plans_api_v1_plans_get`|app/plan/api/index.js|异|
|PW155|B|Plan|GET|`/api/v1/plans/by-taskno/{taskNo}`|`plan_by_task_api_v1_plans_by_taskno__taskNo__get`|-|缺|
|PW156|B|Plan|GET|`/api/v1/plans/{id}`|`plan_detail_api_v1_plans__id__get`|app/plan/api/index.js|异|
|PW157|B|Plan|POST|`/api/v1/plans/upsert`|`save_plan_api_v1_plans_upsert_post`|app/plan/api/index.js|缺|
|PW158|B|Plan - Integration|GET|`/api/v1/integration/plans`|`integration_plans_api_v1_integration_plans_get`|-|缺|
|PW159|B|Plan - Integration|GET|`/api/v1/integration/plans/by-taskno/{taskNo}`|`integration_plan_api_v1_integration_plans_by_task__taskNo__get`|-|缺|
|PW160|B|Plan - Integration|POST|`/api/v1/integration/plans/upsert`|`integration_upsert_api_v1_integration_plans_upsert_post`|-|缺|
|PW161|D|Project|GET|`/api/v1/project/list`|`list_projects_api_api_v1_project_list_get`|-|缺|
|PW162|D|Project|GET|`/api/v1/project/stats/overview`|`project_stats_overview_api_api_v1_project_stats_overview_get`|-|缺|
|PW163|D|Project|GET|`/api/v1/project/{project_id}`|`get_project_detail_api_api_v1_project__project_id__get`|-|缺|
|PW164|D|Project|POST|`/api/v1/project/create`|`create_project_api_api_v1_project_create_post`|-|缺|
|PW165|F|Quality - Fields|GET|`/api/v1/quality/field-config`|`quality_config_api_v1_quality_field_config_get`|app/quality/api/index.js|缺|
|PW166|F|Quality - Fields|PUT|`/api/v1/quality/field-config`|`quality_config_save_api_v1_quality_field_config_put`|app/quality/api/index.js|缺|
|PW167|F|Quality - Fields - Integration|GET|`/api/v1/integration/quality/field-config`|`integrated_quality_config_api_v1_integration_quality_field_config_get`|-|缺|
|PW168|F|Quality - Results|GET|`/api/v1/quality/results`|`quality_page_api_v1_quality_results_get`|app/quality/api/index.js|缺|
|PW169|F|Quality - Results|GET|`/api/v1/quality/results/by-taskno/{taskNo}`|`quality_by_task_api_v1_quality_results_by_task__taskNo__get`|app/quality/api/index.js|缺|
|PW170|F|Quality - Results|POST|`/api/v1/quality/results`|`quality_create_api_v1_quality_results_post`|app/quality/api/index.js|缺|
|PW171|F|Quality - Results|POST|`/api/v1/quality/results/upsert`|`quality_edit_api_v1_quality_results_upsert_post`|app/quality/api/index.js|缺|
|PW172|F|Quality - Results - Integration|GET|`/api/v1/integration/quality/results`|`integrated_quality_page_api_v1_integration_quality_get`|-|缺|
|PW173|F|Quality - Results - Integration|GET|`/api/v1/integration/quality/results/by-taskno/{taskNo}`|`integrated_quality_by_task_api_v1_integration_quality_by_task__taskNo__get`|-|缺|
|PW174|F|Quality - Results - Integration|POST|`/api/v1/integration/quality/results/upsert`|`integrated_quality_upsert_api_v1_integration_quality_upsert_post`|-|缺|
|PW175|F|Quality - SPC|GET|`/api/v1/quality/spc/data`|`get_spc_data_api_v1_quality_spc_data_get`|app/quality/api/index.js|缺|
|PW176|F|Quality - SPC|GET|`/api/v1/quality/spc/stats`|`get_spc_stats_api_v1_quality_spc_stats_get`|app/quality/api/index.js|缺|
|PW177|E|Scheduling - Calendar|GET|`/api/v1/scheduling/calendar`|`calendar_api_v1_scheduling_calendar_get`|app/scheduling/api/index.js|缺|
|PW178|E|Scheduling - Configuration|GET|`/api/v1/scheduling/effective-config`|`effective_api_v1_scheduling_effective_config_get`|app/scheduling/api/index.js|缺|
|PW179|E|Scheduling - Configuration - Integration|GET|`/api/v1/integration/scheduling/effective-config`|`public_effective_api_v1_integration_scheduling_effective_config_get`|-|缺|
|PW180|E|Scheduling - Fields|GET|`/api/v1/scheduling/fields`|`fields_api_v1_scheduling_fields_get`|app/scheduling/api/index.js|缺|
|PW181|E|Scheduling - Fields|PATCH|`/api/v1/scheduling/fields/{id}/enabled`|`toggle_field_api_v1_scheduling_fields__id__enabled_patch`|-|缺|
|PW182|E|Scheduling - Fields|POST|`/api/v1/scheduling/fields`|`add_field_api_v1_scheduling_fields_post`|app/scheduling/api/index.js|缺|
|PW183|E|Scheduling - Fields|PUT|`/api/v1/scheduling/fields/{id}`|`save_field_api_v1_scheduling_fields__id__put`|app/scheduling/api/index.js|缺|
|PW184|E|Scheduling - Records|GET|`/api/v1/scheduling/records`|`records_api_v1_scheduling_records_get`|app/scheduling/api/index.js|缺|
|PW185|E|Scheduling - Records|GET|`/api/v1/scheduling/records/{id}`|`record_api_v1_scheduling_records__id__get`|app/scheduling/api/index.js|缺|
|PW186|E|Scheduling - Records|PATCH|`/api/v1/scheduling/records/{id}/fields`|`patch_api_v1_scheduling_records__id__fields_patch`|app/scheduling/api/index.js|缺|
|PW187|E|Scheduling - Records|POST|`/api/v1/scheduling/records`|`create_api_v1_scheduling_records_post`|app/scheduling/api/index.js|缺|
|PW188|E|Scheduling - Records - Integration|GET|`/api/v1/integration/scheduling/records`|`public_records_api_v1_integration_scheduling_records_get`|-|缺|
|PW189|E|Scheduling - Records - Integration|GET|`/api/v1/integration/scheduling/records/{id}`|`public_record_api_v1_integration_scheduling_records__id__get`|-|缺|
|PW190|E|Scheduling - Records - Integration|POST|`/api/v1/integration/scheduling/records`|`push_api_v1_integration_scheduling_records_post`|-|缺|
|PW191|E|Scheduling - Shifts|GET|`/api/v1/scheduling/versions/{id}/shifts`|`shifts_api_v1_scheduling_versions__id__shifts_get`|app/scheduling/api/index.js|缺|
|PW192|E|Scheduling - Shifts|PATCH|`/api/v1/scheduling/shifts/{id}/enabled`|`toggle_shift_api_v1_scheduling_shifts__id__enabled_patch`|app/scheduling/api/index.js|缺|
|PW193|E|Scheduling - Shifts|POST|`/api/v1/scheduling/versions/{id}/shifts`|`add_shift_api_v1_scheduling_versions__id__shifts_post`|app/scheduling/api/index.js|缺|
|PW194|E|Scheduling - Shifts|PUT|`/api/v1/scheduling/shifts/{id}`|`save_shift_api_v1_scheduling_shifts__id__put`|app/scheduling/api/index.js|缺|
|PW195|E|Scheduling - Shifts - Integration|GET|`/api/v1/integration/scheduling/current-shift`|`current_shift_api_v1_integration_scheduling_current_shift_get`|-|缺|
|PW196|E|Scheduling - Teams|GET|`/api/v1/scheduling/teams`|`teams_api_v1_scheduling_teams_get`|app/scheduling/api/index.js|缺|
|PW197|E|Scheduling - Teams|GET|`/api/v1/scheduling/teams/{id}`|`team_api_v1_scheduling_teams__id__get`|-|缺|
|PW198|E|Scheduling - Teams|PATCH|`/api/v1/scheduling/teams/{id}/status`|`toggle_team_api_v1_scheduling_teams__id__status_patch`|-|缺|
|PW199|E|Scheduling - Teams|POST|`/api/v1/scheduling/teams`|`add_team_api_v1_scheduling_teams_post`|app/scheduling/api/index.js|缺|
|PW200|E|Scheduling - Teams|PUT|`/api/v1/scheduling/teams/{id}`|`save_team_api_v1_scheduling_teams__id__put`|app/scheduling/api/index.js|缺|
|PW201|E|Scheduling - Teams - Integration|GET|`/api/v1/integration/scheduling/teams`|`public_teams_api_v1_integration_scheduling_teams_get`|-|缺|
|PW202|E|Scheduling - Versions|GET|`/api/v1/scheduling/versions`|`versions_api_v1_scheduling_versions_get`|app/scheduling/api/index.js|缺|
|PW203|E|Scheduling - Versions|GET|`/api/v1/scheduling/versions/{id}`|`version_api_v1_scheduling_versions__id__get`|-|缺|
|PW204|E|Scheduling - Versions|POST|`/api/v1/scheduling/versions`|`new_version_api_v1_scheduling_versions_post`|app/scheduling/api/index.js|缺|
|PW205|E|Scheduling - Versions|POST|`/api/v1/scheduling/versions/{id}/activate`|`activate_api_v1_scheduling_versions__id__activate_post`|app/scheduling/api/index.js|缺|
|PW206|E|Scheduling - Versions|POST|`/api/v1/scheduling/versions/{id}/copy`|`copy_version_api_v1_scheduling_versions__id__copy_post`|app/scheduling/api/index.js|缺|
|PW207|E|Scheduling - Versions|POST|`/api/v1/scheduling/versions/{id}/disable`|`disable_api_v1_scheduling_versions__id__disable_post`|app/scheduling/api/index.js|缺|
|PW208|E|Scheduling - Versions|PUT|`/api/v1/scheduling/versions/{id}`|`save_version_api_v1_scheduling_versions__id__put`|app/scheduling/api/index.js|缺|
|PW209|L|Schema Maintenance|GET|`/api/v1/schema-maintenance/status`|`get_schema_maintenance_status_api_v1_schema_maintenance_status_get`|-|缺|
|PW210|L|Schema Maintenance|POST|`/api/v1/schema-maintenance/initialize`|`initialize_schema_maintenance_api_v1_schema_maintenance_initialize_post`|-|缺|
|PW211|L|Schema Maintenance|POST|`/api/v1/schema-maintenance/upgrade`|`upgrade_schema_maintenance_api_v1_schema_maintenance_upgrade_post`|-|缺|
|PW212|D|Service|GET|`/`|`root__get`|-|缺|
|PW213|D|Service|GET|`/health`|`health_check_health_get`|-|活|
|PW214|D|System - Dictionary|DELETE|`/api/v1/system/dictionaries/{id}`|`delete_dict_api_v1_sys_dict__id__delete`|app/system/api/dict.js|缺|
|PW215|D|System - Dictionary|GET|`/api/v1/system/dictionaries`|`list_dicts_api_v1_sys_dict_get`|app/system/api/dict.js|缺|
|PW216|D|System - Dictionary|GET|`/api/v1/system/dictionaries/type/{dict_type}`|`get_dict_by_type_api_v1_sys_dict_type__dict_type__get`|app/system/api/dict.js|缺|
|PW217|D|System - Dictionary|POST|`/api/v1/system/dictionaries`|`create_dict_api_v1_sys_dict_post`|app/system/api/dict.js|缺|
|PW218|D|System - Dictionary|PUT|`/api/v1/system/dictionaries/{id}`|`update_dict_api_v1_sys_dict__id__put`|app/system/api/dict.js|缺|
|PW219|D|System - Dictionary Items|DELETE|`/api/v1/system/dictionary-items/{id}`|`delete_dict_item_api_v1_sys_dict_items__id__delete`|app/system/api/dict.js|缺|
|PW220|D|System - Dictionary Items|GET|`/api/v1/system/dictionary-items`|`list_dict_items_api_v1_sys_dict_items_get`|app/system/api/dict.js|缺|
|PW221|D|System - Dictionary Items|POST|`/api/v1/system/dictionary-items`|`create_dict_item_api_v1_sys_dict_items_post`|app/system/api/dict.js|缺|
|PW222|D|System - Dictionary Items|PUT|`/api/v1/system/dictionary-items/{id}`|`update_dict_item_api_v1_sys_dict_items__id__put`|app/system/api/dict.js|缺|
|PW223|B|Task - Fields|GET|`/api/v1/task-field-configs`|`get_fields_api_v1_task_field_configs_get`|app/plan/api/index.js|缺|
|PW224|B|Task - Fields|POST|`/api/v1/task-field-configs/batch-delete`|`drop_shared_fields_api_v1_task_field_configs_batch_delete_post`|app/plan/api/index.js|缺|
|PW225|B|Task - Fields|POST|`/api/v1/task-field-configs/delete`|`drop_field_api_v1_task_field_configs_delete_post`|app/plan/api/index.js|缺|
|PW226|B|Task - Fields|POST|`/api/v1/task-field-configs/local/batch-delete`|`drop_local_fields_api_v1_task_field_configs_local_batch_delete_post`|app/plan/api/index.js|缺|
|PW227|B|Task - Fields|PUT|`/api/v1/task-field-configs`|`put_fields_api_v1_task_field_configs_put`|app/plan/api/index.js|缺|
|PW228|B|Task - Fields - Integration|GET|`/api/v1/integration/task-field-configs`|`integration_fields_api_v1_integration_task_field_configs_get`|-|缺|
|PW229|A|User - Authentication|GET|`/api/v1/auth/me`|`get_current_user_info_api_v1_auth_me_get`|api/auth.js|缺|
|PW230|D|User - Authentication|PATCH|`/api/v1/auth/me`|`update_current_user_profile_api_v1_auth_me_patch`|api/auth.js|缺|
|PW231|D|User - Authentication|PATCH|`/api/v1/auth/me/password`|`change_current_user_password_api_v1_auth_me_password_patch`|api/auth.js|缺|
|PW232|A|User - Authentication|POST|`/api/v1/auth/login`|`login_api_v1_auth_login_post`|api/auth.js|缺|
|PW233|A|User - Authentication|POST|`/api/v1/auth/logout`|`logout_api_v1_auth_logout_post`|api/auth.js|缺|
|PW234|A|User - Authentication|POST|`/api/v1/auth/refresh`|`refresh_token_api_v1_auth_refresh_post`|api/auth.js|缺|
|PW235|D|User - Management|DELETE|`/api/v1/users/{user_id}`|`delete_user_api_v1_users__user_id__delete`|app/system/api/user.js|缺|
|PW236|D|User - Management|GET|`/api/v1/users`|`get_user_list_api_v1_users_get`|app/system/api/user.js|缺|
|PW237|D|User - Management|GET|`/api/v1/users/{user_id}`|`get_user_api_v1_users__user_id__get`|app/system/api/user.js|缺|
|PW238|D|User - Management|PATCH|`/api/v1/users/{user_id}/password`|`reset_user_password_api_v1_users__user_id__password_patch`|app/system/api/user.js|缺|
|PW239|D|User - Management|POST|`/api/v1/users`|`create_user_api_v1_users_post`|app/system/api/user.js|缺|
|PW240|D|User - Management|PUT|`/api/v1/users/{user_id}`|`update_user_api_v1_users__user_id__put`|app/system/api/user.js|缺|

## 5. 审批历史

[r1 原稿](evidence/spec-r1-superseded.md) 未批准、未实施。r2 保留逐项清单，更新执行顺序、联调配对与切换条件。草案建议批准语为「批准 ARCH-BE-022 r2，仅核对迁移清单与联调依赖」。

### r2 范围批准

Human Owner 原话「批准 ARCH-BE-022 r2，按规格核对全量 API 迁移清单和联调依赖，完成后再推进 ARCH-BE-023 r2。」

获批草案 SHA-256 为 `688044961451a049a17df9759e6d1154ff377ec4f3dd0f35afe8f59bb1fe55b6`。本次仅批准 ARCH-BE-022 r2 的核对范围。ARCH-BE-023 r2 待本单完成后另行推进。

# PW API 操作索引

[English](pw-api-index.md) · [HTTP 规范](pw-api-standard.zh-CN.md) · [操作索引](pw-api-index.zh-CN.md) · [接入指南](pw-api-integration-guide.zh-CN.md)

**ARCH-BE-018 基线。** ARCH-BE-015 r2 与 ARCH-BE-016 r1 在 `02791c4` 对应 180 条路径、238 项操作、54 组、49 项 Integration，14 份快照匹配 100 项。基线的 Acquisition - Data - Integration 仅含 v2 的 `POST /api/v1/integration/plc-facts/samples`。下方共享表另计入并行在研的 ARCH-PLC-004 r2 的 v3 capabilities 和 samples，合计 182 条路径、240 项操作、54 组、51 项 Integration，15 份快照匹配 102 项。复核 ARCH-BE-018 时排除这两行及 v3 快照。发布与目标采用须另行核实。

## Python · Swagger

打开目标的 `/docs`，按下表英文 Tag 展开。189 项常规操作可用组内示例方法路径定位分组，再选择具体操作。总数另含 20 组 51 项 Integration，不计隐藏别名与退役路由。

| Tag | 操作数 | Swagger 定位 |
| --- | --- | --- |
| Acquisition - Consumers | 7 | `GET /api/v1/acquisition-consumers/{consumerId}` |
| Acquisition - Data | 5 | `GET /api/v1/acquisition-data/history` |
| Acquisition - Data - Integration | 3 | `POST /api/v1/integration/plc-facts/samples` |
| Acquisition - Sources | 3 | `GET /api/v1/admin/acquisition-sources` |
| Control Agent | 3 | `GET /api/v1/control-agent/action-scopes` |
| Energy - Configuration | 20 | `DELETE /api/v1/energy/write-sources/{sourceKey}` |
| Energy - Configuration - Integration | 1 | `GET /api/v1/integration/energy/consumption/metric-definitions` |
| Energy - Consumption | 9 | `GET /api/v1/energy/admin/consumption-samples` |
| Energy - Consumption - Integration | 5 | `GET /api/v1/integration/energy/consumption/latest` |
| Energy - Pricing | 6 | `GET /api/v1/energy/pricing/current` |
| Energy - Pricing - Integration | 3 | `GET /api/v1/integration/energy/pricing/current` |
| Equipment - Observation | 25 | `DELETE /api/v1/equipment/write-sources/{sourceKey}` |
| Maintenance - Fault Logs | 5 | `DELETE /api/v1/maintenance/fault-logs/{id}` |
| Maintenance - Fault Logs - Integration | 6 | `GET /api/v1/integration/maintenance/fault-logs` |
| Maintenance - Field Configs | 2 | `GET /api/v1/maintenance/field-configs` |
| Maintenance - Field Configs - Integration | 1 | `GET /api/v1/integration/maintenance/field-configs` |
| Maintenance - Logs | 5 | `DELETE /api/v1/maintenance/logs/{id}` |
| Maintenance - Logs - Integration | 6 | `GET /api/v1/integration/maintenance/logs` |
| Maintenance - Stop Records | 5 | `DELETE /api/v1/maintenance/stop-records/{id}` |
| Maintenance - Stop Records - Integration | 5 | `GET /api/v1/integration/maintenance/stop-records` |
| Maintenance - Type Configs | 3 | `GET /api/v1/maintenance/type-configs` |
| Maintenance - Type Configs - Integration | 1 | `GET /api/v1/integration/maintenance/type-configs` |
| Monitor - Observation | 14 | `GET /api/v1/monitor/admin/history-samples` |
| Observation - Metrics - Integration | 1 | `GET /api/v1/integration/observations/metric-definitions` |
| Observation - Samples - Integration | 3 | `GET /api/v1/integration/observations/latest` |
| Performance | 4 | `GET /api/v1/performances` |
| Performance - Integration | 2 | `GET /api/v1/integration/performances/by-taskno/{taskNo}` |
| Plan | 4 | `GET /api/v1/plans` |
| Plan - Integration | 3 | `GET /api/v1/integration/plans` |
| Project | 4 | `GET /api/v1/project/list` |
| Quality - Fields | 2 | `GET /api/v1/quality/field-config` |
| Quality - Fields - Integration | 1 | `GET /api/v1/integration/quality/field-config` |
| Quality - Results | 4 | `GET /api/v1/quality/results` |
| Quality - Results - Integration | 3 | `GET /api/v1/integration/quality/results` |
| Quality - SPC | 2 | `GET /api/v1/quality/spc/data` |
| Scheduling - Calendar | 1 | `GET /api/v1/scheduling/calendar` |
| Scheduling - Configuration | 1 | `GET /api/v1/scheduling/effective-config` |
| Scheduling - Configuration - Integration | 1 | `GET /api/v1/integration/scheduling/effective-config` |
| Scheduling - Fields | 4 | `GET /api/v1/scheduling/fields` |
| Scheduling - Records | 4 | `GET /api/v1/scheduling/records` |
| Scheduling - Records - Integration | 3 | `GET /api/v1/integration/scheduling/records` |
| Scheduling - Shifts | 4 | `GET /api/v1/scheduling/versions/{id}/shifts` |
| Scheduling - Shifts - Integration | 1 | `GET /api/v1/integration/scheduling/current-shift` |
| Scheduling - Teams | 5 | `GET /api/v1/scheduling/teams` |
| Scheduling - Teams - Integration | 1 | `GET /api/v1/integration/scheduling/teams` |
| Scheduling - Versions | 7 | `GET /api/v1/scheduling/versions` |
| Schema Maintenance | 3 | `GET /api/v1/schema-maintenance/status` |
| Service | 2 | `GET /api/v1/` |
| System - Dictionary | 5 | `DELETE /api/v1/system/dictionaries/{id}` |
| System - Dictionary Items | 4 | `DELETE /api/v1/system/dictionary-items/{id}` |
| Task - Fields | 5 | `GET /api/v1/task-field-configs` |
| Task - Fields - Integration | 1 | `GET /api/v1/integration/task-field-configs` |
| User - Authentication | 6 | `GET /api/v1/auth/me` |
| User - Management | 6 | `DELETE /api/v1/users/{user_id}` |

## Python · Integration

全表静态声明统计为用户 HTTPBearer 173 项、AcquisitionConsumerBearer 7 项、显式 `security: []` 16 项、缺少操作级声明 44 项。私有用户 HTTPBearer 和消费者 AcquisitionConsumerBearer 分属不同授权体系。无静态 security 的样本 POST 仍检查目标绑定。采集需启用 PLC_FACTS_V2_ENABLED 并设置有效 PLC_FACTS_V2_PROFILE_FILE，观测与用量需 OBSERVATION_ENABLED 及有效配置，能耗还需匹配能耗目标。

所有行均以目标已采用对应模块、可信内网、无需用户令牌为前提。下列附加条件须同时满足，消费者目标发送前先读[接入指南](pw-api-integration-guide.zh-CN.md)。链接指向合同系列，历史标签对照见下文。

| 方法 | 路径 | Tag | 访问 | 合同 |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/integration/plc-facts/samples` | Acquisition - Data - Integration | 登记流。绑定目标须消费者头 | [plc-facts-v2](published/http-api/plc-facts-v2/README.zh-CN.md) |
| GET | `/api/v1/integration/plc-facts/v3/capabilities` | Acquisition - Data - Integration | 只读就绪探测，不证明来源授权 | [plc-facts-v3](published/http-api/plc-facts-v3/README.zh-CN.md) |
| POST | `/api/v1/integration/plc-facts/v3/samples` | Acquisition - Data - Integration | 已登记普通来源，拒绝消费者目标写 | [plc-facts-v3](published/http-api/plc-facts-v3/README.zh-CN.md) |
| GET | `/api/v1/integration/energy/consumption/metric-definitions` | Energy - Configuration - Integration | 能耗来源启用 | [energy-registered-ingest](published/http-api/energy-registered-ingest/README.zh-CN.md) |
| GET | `/api/v1/integration/energy/consumption/latest` | Energy - Consumption - Integration | 可信内网 | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/energy/consumption/registered-samples` | Energy - Consumption - Integration | 能耗来源启用 | [energy-registered-ingest](published/http-api/energy-registered-ingest/README.zh-CN.md) |
| GET | `/api/v1/integration/energy/consumption/samples` | Energy - Consumption - Integration | 可信内网 | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/energy/consumption/task-usage` | Energy - Consumption - Integration | 可信内网 | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/energy/consumption/task-usage/by-taskno/{taskNo}` | Energy - Consumption - Integration | 可信内网 | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/energy/pricing/current` | Energy - Pricing - Integration | 可信内网 | [energy-pricing-integration-v1](published/http-api/energy-pricing-integration-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/energy/pricing/hours` | Energy - Pricing - Integration | 可信内网 | [energy-pricing-integration-v1](published/http-api/energy-pricing-integration-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/energy/pricing/hours` | Energy - Pricing - Integration | 可信内网 | [energy-pricing-integration-v1](published/http-api/energy-pricing-integration-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/fault-logs` | Maintenance - Fault Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/maintenance/fault-logs` | Maintenance - Fault Logs - Integration | 按可写字段新增 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/by-equipmentcode/{equipmentCode}` | Maintenance - Fault Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/by-linecode/{lineCode}` | Maintenance - Fault Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/by-taskno/{taskNo}` | Maintenance - Fault Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/{id}` | Maintenance - Fault Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/field-configs` | Maintenance - Field Configs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/logs` | Maintenance - Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/maintenance/logs` | Maintenance - Logs - Integration | 按可写字段新增 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/logs/by-equipmentcode/{equipmentCode}` | Maintenance - Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/logs/by-linecode/{lineCode}` | Maintenance - Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/logs/by-taskno/{taskNo}` | Maintenance - Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/logs/{id}` | Maintenance - Logs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/stop-records` | Maintenance - Stop Records - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/maintenance/stop-records` | Maintenance - Stop Records - Integration | 按可写字段新增 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/stop-records/by-linecode/{lineCode}` | Maintenance - Stop Records - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/stop-records/by-taskno/{taskNo}` | Maintenance - Stop Records - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/stop-records/{id}` | Maintenance - Stop Records - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/maintenance/type-configs` | Maintenance - Type Configs - Integration | 查询 | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/observations/metric-definitions` | Observation - Metrics - Integration | 来源启用 | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/observations` | Observation - Samples - Integration | 来源启用 | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/observations/latest` | Observation - Samples - Integration | 来源存在，可停用 | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/observations/latest/by-taskno/{taskNo}` | Observation - Samples - Integration | 来源存在，可停用 | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/performances/by-taskno/{taskNo}` | Performance - Integration | 可信内网 | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.zh-CN.md) |
| POST | `/api/v1/integration/performances/upsert` | Performance - Integration | 可信内网 | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.zh-CN.md) |
| GET | `/api/v1/integration/plans` | Plan - Integration | 可信内网 | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.zh-CN.md) |
| GET | `/api/v1/integration/plans/by-taskno/{taskNo}` | Plan - Integration | 可信内网 | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.zh-CN.md) |
| POST | `/api/v1/integration/plans/upsert` | Plan - Integration | 可信内网 | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.zh-CN.md) |
| GET | `/api/v1/integration/quality/field-config` | Quality - Fields - Integration | 可信内网 | [quality-results-v1](published/http-api/quality-results-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/quality/results` | Quality - Results - Integration | 可信内网 | [quality-results-v1](published/http-api/quality-results-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/quality/results/by-taskno/{taskNo}` | Quality - Results - Integration | 可信内网 | [quality-results-v1](published/http-api/quality-results-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/quality/results/upsert` | Quality - Results - Integration | 可信内网 | [quality-results-v1](published/http-api/quality-results-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/scheduling/effective-config` | Scheduling - Configuration - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/scheduling/records` | Scheduling - Records - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.zh-CN.md) |
| POST | `/api/v1/integration/scheduling/records` | Scheduling - Records - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/scheduling/records/{id}` | Scheduling - Records - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/scheduling/current-shift` | Scheduling - Shifts - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/scheduling/teams` | Scheduling - Teams - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.zh-CN.md) |
| GET | `/api/v1/integration/task-field-configs` | Task - Fields - Integration | 可信内网 | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.zh-CN.md) |

## C# · 隔离候选

C# 全模块隔离候选覆盖 54 组、240 项公开操作，其中 51 项 Integration。正式入口仅用 SharedDev。需要补表时 C# 拒绝执行 DDL。尚未终验，未切换前端、真实库或现场设备。

字段管理限 admin，计划写限 admin 和获权 supervisor。内部读要求用户会话及对应模块权限。计划集成接口仅在可信隔离回环免用户票据。其他 Integration 操作逐项核对采用、登记、凭据与租约。GET /health 仅存活。见[C#](../platform-world/backend-csharp/README.zh-CN.md) · [全模块开发 Swagger](http://127.0.0.1:18128/docs)

| Tag | HTTP | operationId |
| --- | --- | --- |
| Task - Fields | GET `/api/v1/task-field-configs` | `get_fields_api_v1_task_field_configs_get` |
| Task - Fields | PUT `/api/v1/task-field-configs` | `put_fields_api_v1_task_field_configs_put` |
| Task - Fields | POST `/api/v1/task-field-configs/delete` | `drop_field_api_v1_task_field_configs_delete_post` |
| Task - Fields | POST `/api/v1/task-field-configs/batch-delete` | `drop_shared_fields_api_v1_task_field_configs_batch_delete_post` |
| Task - Fields | POST `/api/v1/task-field-configs/local/batch-delete` | `drop_local_fields_api_v1_task_field_configs_local_batch_delete_post` |
| Task - Fields - Integration | GET `/api/v1/integration/task-field-configs` | `integration_fields_api_v1_integration_task_field_configs_get` |
| Plan | GET `/api/v1/plans` | `plans_api_v1_plans_get` |
| Plan | POST `/api/v1/plans/upsert` | `save_plan_api_v1_plans_upsert_post` |
| Plan | GET `/api/v1/plans/{id}` | `plan_detail_api_v1_plans__id__get` |
| Plan | GET `/api/v1/plans/by-taskno/{taskNo}` | `plan_by_task_api_v1_plans_by_taskno__taskNo__get` |
| Plan - Integration | GET `/api/v1/integration/plans` | `integration_plans_api_v1_integration_plans_get` |
| Plan - Integration | POST `/api/v1/integration/plans/upsert` | `integration_upsert_api_v1_integration_plans_upsert_post` |
| Plan - Integration | GET `/api/v1/integration/plans/by-taskno/{taskNo}` | `integration_plan_api_v1_integration_plans_by_task__taskNo__get` |

## 复核方法

在已具备项目依赖的 platform-world/backend-python 中，用独立进程导出，不启动服务或发送请求。参照[分组测试](../platform-world/backend-python/tests/test_openapi_router_tags.py)。

```sh
TESTING=True DATABASE_TYPE=mysql TEST_MYSQL_DATABASE=aiis_ics_architecture_test uv run --offline --no-sync python -B -c 'import json; from core.registrar import create_app; print(json.dumps(create_app(testing=True).openapi()))'
```

枚举 paths 下 HTTP 方法（182 路径，240 个唯一 operationId，每项一个 Tag），按完整 Tag 计数（54），再筛选 `/api/v1/integration/` 前缀。下列 15 份快照只对缺失前缀的路径补 `/api/v1`，按方法和路径连接，102 项均匹配，覆盖全部 51 项 Integration。单独比较标签，22 项变化分属消费者 7、采集数据 6、来源 3、排班 6。此检查不证明请求体、错误或响应兼容。

整样本读取使用以下新快照，路径计数不重复。[History](published/http-api/plc-facts-v2/openapi-full-sample-r1.json) · [Next](published/http-api/acquisition-consumers-v1/openapi-full-sample-r1.json)

| 快照 | 操作数 |
| --- | --- |
| [energy-curve-groups-v2/openapi-pw-api-r2.json](published/http-api/energy-curve-groups-v2/openapi-pw-api-r2.json) | 4 |
| [energy-meters-v1/openapi-pw-api-r2.json](published/http-api/energy-meters-v1/openapi-pw-api-r2.json) | 3 |
| [energy-pricing-integration-v1/openapi-pw-api-r2.json](published/http-api/energy-pricing-integration-v1/openapi-pw-api-r2.json) | 3 |
| [energy-pricing-v1/openapi-pw-api-r2.json](published/http-api/energy-pricing-v1/openapi-pw-api-r2.json) | 6 |
| [energy-public-reads-v1/openapi-pw-api-r2.json](published/http-api/energy-public-reads-v1/openapi-pw-api-r2.json) | 4 |
| [generic-task-workflow-v2/openapi-pw-api-r2.json](published/http-api/generic-task-workflow-v2/openapi-pw-api-r2.json) | 19 |
| [quality-results-v1/openapi-pw-api-r2.json](published/http-api/quality-results-v1/openapi-pw-api-r2.json) | 10 |
| [energy-registered-ingest/openapi-be016-r1.json](published/http-api/energy-registered-ingest/openapi-be016-r1.json) | 2 |
| [observation-write-sources-v1/openapi-be016-r1.json](published/http-api/observation-write-sources-v1/openapi-be016-r1.json) | 8 |
| [maintenance-records-v1/openapi.json](published/http-api/maintenance-records-v1/openapi.json) | 19 |
| [scheduling-v1/openapi.json](published/http-api/scheduling-v1/openapi.json) | 6 |
| [acquisition-consumers-v1/openapi-lreal-r1.json](published/http-api/acquisition-consumers-v1/openapi-lreal-r1.json) | 7 |
| [plc-facts-v2/openapi-acquisition-dev-r6.json](published/http-api/plc-facts-v2/openapi-acquisition-dev-r6.json) | 6 |
| [plc-facts-v3/openapi.json](published/http-api/plc-facts-v3/openapi.json) | 2 |
| [plc-facts-v2/openapi-acquisition-sources-r4.json](published/http-api/plc-facts-v2/openapi-acquisition-sources-r4.json) | 3 |

| 操作 | 快照 Tag | 当前 Tag |
| --- | --- | --- |
| `GET /api/v1/acquisition-consumers/{consumerId}` | acquisition-consumers | Acquisition - Consumers |
| `GET /api/v1/acquisition-consumers/{consumerId}/next` | acquisition-consumers | Acquisition - Consumers |
| `GET /api/v1/acquisition-data/history` | plc-facts-v2 | Acquisition - Data |
| `GET /api/v1/acquisition-data/history/{id}` | plc-facts-v2 | Acquisition - Data |
| `GET /api/v1/acquisition-data/latest` | plc-facts-v2 | Acquisition - Data |
| `GET /api/v1/acquisition-data/latest/browse` | plc-facts-v2 | Acquisition - Data |
| `GET /api/v1/acquisition-data/options` | plc-facts-v2 | Acquisition - Data |
| `GET /api/v1/admin/acquisition-sources` | acquisition-sources | Acquisition - Sources |
| `GET /api/v1/integration/scheduling/current-shift` | Integration - Scheduling | Scheduling - Shifts - Integration |
| `GET /api/v1/integration/scheduling/effective-config` | Integration - Scheduling | Scheduling - Configuration - Integration |
| `GET /api/v1/integration/scheduling/records` | Integration - Scheduling | Scheduling - Records - Integration |
| `GET /api/v1/integration/scheduling/records/{id}` | Integration - Scheduling | Scheduling - Records - Integration |
| `GET /api/v1/integration/scheduling/teams` | Integration - Scheduling | Scheduling - Teams - Integration |
| `PATCH /api/v1/admin/acquisition-sources` | acquisition-sources | Acquisition - Sources |
| `POST /api/v1/acquisition-consumers/{consumerId}/lease` | acquisition-consumers | Acquisition - Consumers |
| `POST /api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}/ack` | acquisition-consumers | Acquisition - Consumers |
| `POST /api/v1/admin/acquisition-sources` | acquisition-sources | Acquisition - Sources |
| `POST /api/v1/integration/plc-facts/samples` | plc-facts-v2 | Acquisition - Data - Integration |
| `POST /api/v1/integration/scheduling/records` | Integration - Scheduling | Scheduling - Records - Integration |
| `PUT /api/v1/acquisition-consumers/{consumerId}` | acquisition-consumers | Acquisition - Consumers |
| `PUT /api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}` | acquisition-consumers | Acquisition - Consumers |
| `PUT /api/v1/acquisition-consumers/{consumerId}/run-state` | acquisition-consumers | Acquisition - Consumers |

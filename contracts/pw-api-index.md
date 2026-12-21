# PW API operation index

[中文](pw-api-index.zh-CN.md) · [HTTP conventions](pw-api-standard.md) · [Operation index](pw-api-index.md) · [Integration guide](pw-api-integration-guide.md)

**ARCH-BE-018 baseline.** ARCH-BE-015 r2 and ARCH-BE-016 r1 at `02791c4` cover 180 paths, 238 operations, 54 groups and 49 Integration operations. The 14 snapshots match 100 operations. Acquisition - Data - Integration contains only the v2 `POST /api/v1/integration/plc-facts/samples` in this baseline. The shared tables also include work in progress from ARCH-PLC-004 r2, adding v3 capabilities and samples (182 paths, 240 operations, 54 groups, 51 Integration operations and 102 matches across 15 snapshots). Exclude those two rows and the v3 snapshot to reproduce ARCH-BE-018. Verify release and target adoption separately.

## Python · Swagger

Open the target's `/docs` and expand the exact English Tag below. For all 189 ordinary operations use the group's example method and path to locate the section, then select an operation there. Counts include 51 Integration operations in 20 groups. Hidden aliases and retired routes are excluded.

| Tag | Count | Find in Swagger |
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

Across all operations, 173 declare HTTPBearer, 7 AcquisitionConsumerBearer, 16 explicit `security: []` and 44 omit operation-level security. User HTTPBearer and service AcquisitionConsumerBearer have separate grants. The sample POST has no static security declaration but checks target binding. Acquisition needs PLC_FACTS_V2_ENABLED and a valid PLC_FACTS_V2_PROFILE_FILE. Observation and consumption require OBSERVATION_ENABLED and a valid profile, with a matching energy target for consumption.

Every row assumes adopted modules on a trusted network, with no user token. Additional requirements are shown below. Read the [guide](pw-api-integration-guide.md) before sending to a consumer target. Links point to contract families. Historical Tags are mapped below.

| Method | Path | Tag | Access | Contract |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/integration/plc-facts/samples` | Acquisition - Data - Integration | Registered stream. Bound target needs consumer headers | [plc-facts-v2](published/http-api/plc-facts-v2/README.md) |
| GET | `/api/v1/integration/plc-facts/v3/capabilities` | Acquisition - Data - Integration | Readiness only. No source grant | [plc-facts-v3](published/http-api/plc-facts-v3/README.md) |
| POST | `/api/v1/integration/plc-facts/v3/samples` | Acquisition - Data - Integration | Registered ordinary stream only. No consumer target writes | [plc-facts-v3](published/http-api/plc-facts-v3/README.md) |
| GET | `/api/v1/integration/energy/consumption/metric-definitions` | Energy - Configuration - Integration | Enabled energy source | [energy-registered-ingest](published/http-api/energy-registered-ingest/README.md) |
| GET | `/api/v1/integration/energy/consumption/latest` | Energy - Consumption - Integration | Trusted network | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.md) |
| POST | `/api/v1/integration/energy/consumption/registered-samples` | Energy - Consumption - Integration | Enabled energy source | [energy-registered-ingest](published/http-api/energy-registered-ingest/README.md) |
| GET | `/api/v1/integration/energy/consumption/samples` | Energy - Consumption - Integration | Trusted network | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.md) |
| GET | `/api/v1/integration/energy/consumption/task-usage` | Energy - Consumption - Integration | Trusted network | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.md) |
| GET | `/api/v1/integration/energy/consumption/task-usage/by-taskno/{taskNo}` | Energy - Consumption - Integration | Trusted network | [energy-public-reads-v1](published/http-api/energy-public-reads-v1/README.md) |
| GET | `/api/v1/integration/energy/pricing/current` | Energy - Pricing - Integration | Trusted network | [energy-pricing-integration-v1](published/http-api/energy-pricing-integration-v1/README.md) |
| GET | `/api/v1/integration/energy/pricing/hours` | Energy - Pricing - Integration | Trusted network | [energy-pricing-integration-v1](published/http-api/energy-pricing-integration-v1/README.md) |
| POST | `/api/v1/integration/energy/pricing/hours` | Energy - Pricing - Integration | Trusted network | [energy-pricing-integration-v1](published/http-api/energy-pricing-integration-v1/README.md) |
| GET | `/api/v1/integration/maintenance/fault-logs` | Maintenance - Fault Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| POST | `/api/v1/integration/maintenance/fault-logs` | Maintenance - Fault Logs - Integration | Create with writable fields | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/by-equipmentcode/{equipmentCode}` | Maintenance - Fault Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/by-linecode/{lineCode}` | Maintenance - Fault Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/by-taskno/{taskNo}` | Maintenance - Fault Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/fault-logs/{id}` | Maintenance - Fault Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/field-configs` | Maintenance - Field Configs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/logs` | Maintenance - Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| POST | `/api/v1/integration/maintenance/logs` | Maintenance - Logs - Integration | Create with writable fields | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/logs/by-equipmentcode/{equipmentCode}` | Maintenance - Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/logs/by-linecode/{lineCode}` | Maintenance - Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/logs/by-taskno/{taskNo}` | Maintenance - Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/logs/{id}` | Maintenance - Logs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/stop-records` | Maintenance - Stop Records - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| POST | `/api/v1/integration/maintenance/stop-records` | Maintenance - Stop Records - Integration | Create with writable fields | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/stop-records/by-linecode/{lineCode}` | Maintenance - Stop Records - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/stop-records/by-taskno/{taskNo}` | Maintenance - Stop Records - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/stop-records/{id}` | Maintenance - Stop Records - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/maintenance/type-configs` | Maintenance - Type Configs - Integration | Read only | [maintenance-records-v1](published/http-api/maintenance-records-v1/README.md) |
| GET | `/api/v1/integration/observations/metric-definitions` | Observation - Metrics - Integration | Enabled source | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.md) |
| POST | `/api/v1/integration/observations` | Observation - Samples - Integration | Enabled source | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.md) |
| GET | `/api/v1/integration/observations/latest` | Observation - Samples - Integration | Existing source, disabled OK | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.md) |
| GET | `/api/v1/integration/observations/latest/by-taskno/{taskNo}` | Observation - Samples - Integration | Existing source, disabled OK | [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.md) |
| GET | `/api/v1/integration/performances/by-taskno/{taskNo}` | Performance - Integration | Trusted network | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.md) |
| POST | `/api/v1/integration/performances/upsert` | Performance - Integration | Trusted network | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.md) |
| GET | `/api/v1/integration/plans` | Plan - Integration | Trusted network | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.md) |
| GET | `/api/v1/integration/plans/by-taskno/{taskNo}` | Plan - Integration | Trusted network | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.md) |
| POST | `/api/v1/integration/plans/upsert` | Plan - Integration | Trusted network | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.md) |
| GET | `/api/v1/integration/quality/field-config` | Quality - Fields - Integration | Trusted network | [quality-results-v1](published/http-api/quality-results-v1/README.md) |
| GET | `/api/v1/integration/quality/results` | Quality - Results - Integration | Trusted network | [quality-results-v1](published/http-api/quality-results-v1/README.md) |
| GET | `/api/v1/integration/quality/results/by-taskno/{taskNo}` | Quality - Results - Integration | Trusted network | [quality-results-v1](published/http-api/quality-results-v1/README.md) |
| POST | `/api/v1/integration/quality/results/upsert` | Quality - Results - Integration | Trusted network | [quality-results-v1](published/http-api/quality-results-v1/README.md) |
| GET | `/api/v1/integration/scheduling/effective-config` | Scheduling - Configuration - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.md) |
| GET | `/api/v1/integration/scheduling/records` | Scheduling - Records - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.md) |
| POST | `/api/v1/integration/scheduling/records` | Scheduling - Records - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.md) |
| GET | `/api/v1/integration/scheduling/records/{id}` | Scheduling - Records - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.md) |
| GET | `/api/v1/integration/scheduling/current-shift` | Scheduling - Shifts - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.md) |
| GET | `/api/v1/integration/scheduling/teams` | Scheduling - Teams - Integration | SCHEDULING_ADOPTED=true | [scheduling-v1](published/http-api/scheduling-v1/README.md) |
| GET | `/api/v1/integration/task-field-configs` | Task - Fields - Integration | Trusted network | [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.md) |

## C# · Plan

Only these three business operations exist, all anonymous. Python here means the private Plan group with user Bearer and Plan permissions. No other Python capability is offered by this C# slice. Matching paths do not imply interchangeable DTOs or shared storage.

| C# | Python | Difference |
| --- | --- | --- |
| POST `/api/v1/plans` | POST `/api/v1/plans/upsert` | Create by coilNo, duplicate 409, data = PlanOut. Python admin/supervisor merges by taskNo with items and returns outcome/configVersion/plan. |
| GET `/api/v1/plans/{id}` | GET `/api/v1/plans/{id}` | Positive Int32 to PlanOut vs integer route to PlanRecord with string id and taskNo. Python also offers by-taskno. |
| GET `/api/v1/plans` | GET `/api/v1/plans` | Both use page/pageSize 1/20, size 1–100, items/total/page/pageSize/totalPages. C# filters coilNo (LIKE), grade/materialStatus/status, fixed createdAt then id descending, Int32 offset. Python uses taskNo/targetKey/productionStatus, createdFrom/createdTo/endInclusive and sortOrder for creation time and id. |

Both use Shanghai offsets. C# returns whole seconds and fixed decimal strings, Python supports microsecond boundaries and numeric custom fields. See [conventions](pw-api-standard.md). After restart with `Modules__Plan__Enabled=false` the three routes disappear from both routing and JSON. GET `/health` reports process liveness only.

C# serves [Swagger UI](http://127.0.0.1:18108/docs) only in Development. In all environments `GET /openapi.json` and `GET /openapi/v1.json` return the same v1 document. These operations are anonymous. Disabling Plan and restarting leaves only Service.

| Tag | HTTP | operationId |
| --- | --- | --- |
| Plan | GET `/api/v1/plans` | `AIISBackendappPlanEndpointsListPlansEndpoint` |
| Plan | GET `/api/v1/plans/{id}` | `AIISBackendappPlanEndpointsGetPlanEndpoint` |
| Plan | POST `/api/v1/plans` | `AIISBackendappPlanEndpointsCreatePlanEndpoint` |
| Service | GET `/health` | `GetServiceHealth` |

[Manifest](../platform-world/backend-csharp/app/Plan/ModuleManifest.cs) · [Program](../platform-world/backend-csharp/Program.cs) · [Endpoints](../platform-world/backend-csharp/app/Plan/Endpoints/) · [Python](../platform-world/backend-python/app/plan/api/routes.py)

## Reproduce the comparison

From platform-world/backend-python with project dependencies installed, use an isolated process without startup or requests. The [tag test](../platform-world/backend-python/tests/test_openapi_router_tags.py) defines the surface.

```sh
TESTING=True DATABASE_TYPE=mysql TEST_MYSQL_DATABASE=aiis_ics_architecture_test uv run --offline --no-sync python -B -c 'import json; from core.registrar import create_app; print(json.dumps(create_app(testing=True).openapi()))'
```

Enumerate HTTP verbs under paths (182 paths, 240 unique operationIds, one Tag each). Count complete Tags (54) and filter paths starting with `/api/v1/integration/`. For the 15 snapshots below prepend `/api/v1` only where absent and join by method and path. All 102 operations match, including all 51 Integration operations. Compare tags separately. The 22 changes below affect consumers (7), data (6), sources (3) and scheduling (6). This test does not establish payload, error or response compatibility.

Use the following read snapshots for full samples. Paths count only once. [History](published/http-api/plc-facts-v2/openapi-full-sample-r1.json) · [Next](published/http-api/acquisition-consumers-v1/openapi-full-sample-r1.json)

| Snapshot | Count |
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

| Operation | Snapshot Tag | Current Tag |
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

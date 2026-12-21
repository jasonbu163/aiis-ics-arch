# PW 接入指南

[English](pw-api-integration-guide.md) · [HTTP 规范](pw-api-standard.zh-CN.md) · [操作索引](pw-api-index.zh-CN.md) · [接入指南](pw-api-integration-guide.zh-CN.md)

仅适用于 Python。先核实模块采用、数据结构、时间和可信内网限制，禁止公网开放。以下使用合成身份及 HTTP 200 响应节选，获准测试时替换时间和标识。写入使用 UTF-8 JSON 与 `Content-Type: application/json`，除特别注明外省略 Authorization。Swagger 锁图标无法表达条件准入。缺少静态 security 声明与显式 `security: []` 含义不同，两者都不能免除登记或采用条件。

## DAA

目标须已采用并启用 PLC_FACTS_V2_ENABLED。在 Swagger 的 Acquisition - Sources 用管理员用户 Bearer 登记 plcId、instanceId 和新 sourceGeneration。sourceType 留在登记行，dbNumber 随样本。Acquisition - Data - Integration 每次接收一个 PLC/DB 的完整样本（1–512 点）。普通上报和 Acquisition - Data 五个 GET 免 Bearer。

`POST /api/v1/integration/plc-facts/samples`

```json
{"contractVersion":"plc-facts/v2","instanceId":"daa-a","sampleId":"s-01","plcId":"PLC-A","dbNumber":21,"sourceGeneration":"gen-a","sourceSeq":"1","points":[{"pointId":"demo_counter","dataType":"INT","value":42,"quality":"good","observedAt":"2026-11-11T17:00:00+08:00"}]}
```

```json
{"code":200,"message":"success","data":{"contractVersion":"plc-facts/v2","instanceId":"daa-a","sampleId":"s-01","status":"committed","outcome":"created"}}
```

在 `/api/v1/acquisition-data` 下 GET /options 查 PLC/DB，用 /latest、/latest/browse 核对当前值，再用 /history 和 /history/{id} 对照样本身份与值。超时仅在登记与保留期仍有效时重发完全相同的字节。核对 committed、created/duplicate 和标识。403 接管或 409 冲突时停止。

## SMA

专属 external 目标须给服务 Bearer 授予消费者、PLC/DB 与操作权限。在 `/api/v1/acquisition-consumers/{consumerId}` 下 PUT 绑定（now 或 retained），PUT /run-state 设 running，POST /lease 取得租约。读取 next 不推进游标。

```http
GET /api/v1/acquisition-consumers/11111111-1111-4111-8111-111111111111/next
Authorization: Bearer <consumer-token>
X-Consumer-Lease-Id: 22222222-2222-4222-8222-222222222222
X-Consumer-Lease-Generation: 1
```

```json
{"code":200,"message":"success","data":{"status":"empty"}}
```

empty 时等待。有事件先 PUT /pending/{deliveryId} 固定配置及正文摘要。向上方 DAA 样本路径 POST，带齐上例三个头并加 X-Consumer-Id 和 X-Delivery-Id。令 sampleId=deliveryId、sourceSeq=eventSeq。只有匹配 committed 的 created/duplicate 回执后才带有效租约头 POST /pending/{deliveryId}/ack。503 结果不明先 GET 消费者状态，保留操作身份和字节。租约失效或 410 缺口须停止。

## MES

GET `/api/v1/integration/task-field-configs?module=plan` 和 module=performance 查启用键。先核对任务号，再通过 items 传可写值。

`POST /api/v1/integration/plans/upsert`

```json
{"taskNo":"TEST-01"}
```

```json
{"code":200,"data":{"outcome":"created","plan":{"taskNo":"TEST-01","productionStatus":"new"}}}
```

以下相对 `/api/v1/integration`。GET /plans?productionStatus=new 查计划，POST /performances/upsert 带同号 taskNo 和显式 productionStatus。省略时更新也设 running，可能重新打开已完成任务。GET /quality/field-config 后 POST /quality/results/upsert 传 taskNo 和启用的 items。分别在 /plans、/performances、/quality/results 后加 `/by-taskno/{taskNo}` 用 GET 回查三项，尤其提交未知时先核对状态与同步字段再决定是否重发。旧 GET /plans/by-task/{taskNo}、/performances/by-task/{taskNo}、/quality、/quality/by-task/{taskNo} 和 POST /quality/upsert 均为隐藏别名。私有 GET /api/v1/quality/results/by-task/{taskNo} 也隐藏。

## 第三方

先停旧投递并对账待确认回执，分别登记启用观测和能耗来源，刷新定义，按新合同组包。禁止自动转投旧机器事件。来源键标识登记，不能用于认证。下表路径相对 `/api/v1/integration`。

| 已退役 | HTTP | 后继 |
| --- | --- | --- |
| GET /metric-definitions | 404 | GET /observations/metric-definitions |
| POST /equipment/latest-snapshots | 404 | POST /observations (target=latest) |
| POST /monitor/history-samples | 404 | POST /observations (target=history) |
| GET /energy/metric-definitions | 404 | GET /energy/consumption/metric-definitions |
| POST /energy/consumption/samples | 405 | POST /energy/consumption/registered-samples |
| POST /energy/samples (隐藏) | 405 | POST /energy/consumption/registered-samples |

GET /energy/consumption/samples 仍可见，GET /energy/samples 仍隐藏。观测按 sourceKey、target 查定义。latest 更新快照，history 追加，按相同条件查 /observations/latest。用量先 GET /energy/consumption/metric-definitions?sourceKey=demo&meterId=m1&groupKey=power。下例为区间指标。

`POST /api/v1/integration/energy/consumption/registered-samples`

```json
{"sourceKey":"demo","target":"energy","observedAt":"2026-11-18T10:15:00+08:00","taskNo":"TEST-01","items":{"power":{"m1":{"values":{"kwh":2.5},"intervalStartAt":"2026-11-18T10:00:00+08:00","intervalEndAt":"2026-11-18T10:15:00+08:00"}}}}
```

```json
{"code":200,"data":{"outcome":"stored","receiptId":"1","records":[{"meterId":"m1","groupKey":"power","recordId":"1"}]}}
```

按表计、组和采集时间核对回执与历史。提交未知只重发等价批次，409 先解决冲突。单价使用 /energy/pricing/hours，无需用量登记。维保集成在可信内网免凭据查询和新增，配置仅查，变更须后台授权。重复新增前先查重。排班要求 SCHEDULING_ADOPTED=true，六项方法在 Scheduling - Configuration、Records、Shifts 和 Teams 的 “ - Integration” 后缀组。

[plc-facts-v2](published/http-api/plc-facts-v2/README.zh-CN.md) · [acquisition-consumers-v1](published/http-api/acquisition-consumers-v1/README.zh-CN.md) · [generic-task-workflow-v2](published/http-api/generic-task-workflow-v2/README.zh-CN.md) · [quality-results-v1](published/http-api/quality-results-v1/README.zh-CN.md) · [observation-write-sources-v1](published/http-api/observation-write-sources-v1/README.zh-CN.md) · [energy-registered-ingest](published/http-api/energy-registered-ingest/README.zh-CN.md) · [maintenance-records-v1](published/http-api/maintenance-records-v1/README.zh-CN.md) · [scheduling-v1](published/http-api/scheduling-v1/README.zh-CN.md)

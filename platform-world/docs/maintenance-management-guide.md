# Maintenance management guide

Trusted networks only. Integration allows credential-free reads and creates, with read-only configuration. Administration requires separate permission. [HTTP conventions](../../contracts/pw-api-standard.md) · [Operation index](../../contracts/pw-api-index.md) · [Integration guide](../../contracts/pw-api-integration-guide.md)

[中文](maintenance-management-guide.zh-CN.md) · [PW documentation](README.md)

| Goal | Start here |
| --- | --- |
| Enter, correct or find a record as an operator | [Stops](#stop) · [Faults](#fault) · [Maintenance](#log) |
| Manage options and fields as an administrator | [Setup and access](#setup) |
| Create records and compare them with the web app | [API index](#api) · [Requests](#examples) · [Data model](#data) · [Troubleshooting](#help) |

**Reading the examples**　“Observed” refers to local checks on 2026-12-18. All times are Shanghai time. The procedures and requests are teaching examples based on the current contract. Use an approved test environment and inspect existing settings and records first. Substitute fresh equipment, line and task codes consistently throughout a run. Use the IDs you receive. Choose either web or API entry for each event. Doing both creates an extra record.

Use synthetic data only in an authorized isolated environment. Shift dates and filters together in Asia/Shanghai. Use past sample times with `+08:00`. Check keys first and replace occupied ones throughout. Records may persist. Submit each event once to one backend. Reconcile uncertain results before further action. Never retry automatically or write via the other backend. Sign in again after switching.

## Start with empty registers

1. As admin check all statuses by code under Maintenance Management → Configuration Management. The standard migration seeds stop options `equipment`, `coilChange`, `material`, `scheduled`, `qualityIssue` and `other`, and maintenance options `daily`, `level1`, `level2` and `level3`. Actual lists may be empty or modified. Verify and reuse matching options. Edit disabled ones to restore after confirmation. Add missing ones per 2.1. `electrical` and `motorLubrication` are examples. Faults need neither list. Extension fields can start empty. Use 2.2 only for additional details.
2. With write permission choose Add in each register. Use `LINE-A`, `GUIDE-A-001` and 2027-01-20 throughout. Save an `equipment` stop at 11:30, confirm active, then edit the end to 11:55 and check completed, 25 minutes. For the fault enter `MOTOR-A`, “Encoder error”, occurrence 11:30, recovery 11:50 and resolved. For the same equipment record `daily` maintenance with an eight-day cycle. Look up each by line and task. Verify equipment in both logs and next maintenance on January 28. Return to step 1 for missing options. Historical examples below are separate. Avoid duplicate entry.

If both lists are empty and creation is approved, use section 2.1 with `equipment` (设备故障 / Equipment failure) and `daily` (日常保养 / Daily). Set order 0 for each, enable and save. A failed configuration read needs operations support before adding anything.

## 1 Choose a record

```mermaid
flowchart TD
  A[What happened?] --> B[Line stopped] --> C[Stop records: enter start, then end on restart]
  A --> D[Fault resolved] --> E[Fault logs: document the fix manually]
  A --> F[Maintenance performed] --> G[Maintenance Log: record work and optional interval]
```

Each record stands alone. No record creates another automatically. If a fault caused downtime, use the same line and task in both records and search each separately.

<a id="setup"></a>

## 2 Configure options and fields

Sign in and open **Maintenance Management**. Page grants control navigation. Private APIs also check role permissions. The table shows legacy keys. Teams and shifts belong to Scheduling. Private maintenance uses user Bearer. In legacy mode stops use auxiliary and faults/logs use maintenance. In actions mode use maintenance.stop_records for stops and maintenance.records for faults/logs, each with .read or .write. Swagger Tags do not grant permissions. Both setup pages require an administrator.

| Page | Route | Page grant | Private API access |
| --- | --- | --- | --- |
| Stop records | `/auxiliary/stop` | `auxiliary.stop` | `auxiliary` |
| Fault logs | `/maintenance/faults` | `maintenance.fault` | `maintenance` |
| Maintenance Log | `/maintenance/log` | `maintenance.log` | `maintenance` |
| Configuration Management | `/maintenance/types` | `maintenance.types` | Admin |
| Field management | `/maintenance/fields` | `maintenance.fields` | Admin |

### 2.1 Administrator exercise — prepare dropdowns

1. In Configuration Management, find each code under the tab below. Reuse matching definitions. For missing entries choose Add Type or Add Maintenance Project, enter the sample values, enable the entry and save.

| Tab | Code | Chinese label | English label | Sort order |
| --- | --- | --- | --- | --- |
| Stop Types | `electrical` | 电气故障 | Electrical | 10 |
| Maintenance Projects | `motorLubrication` | 主电机润滑 | Main Motor Lubrication | 4 |

2. Refresh the record page and check the new entry form. Back in setup, edit the project labels to “主传动电机润滑” and “Main Drive Motor Lubrication”. Save and verify the new labels. Entries sort by order (integer 0–65535), then code. Codes are immutable, 1–50 ASCII letters, digits, underscores or hyphens, starting with a letter. Check for reserved aliases and case-insensitive duplicates within the category.
3. After chapters 3 and 5, edit only approved test entries. Turn off Enabled and save. Refresh and filter history by the old value. It should disappear from new entry choices. Enable, save and refresh to restore it. To reproduce all three stops, also check that `equipment` and `material` are enabled.

### 2.2 Administrator exercise — add custom fields

1. In Field management select the record group. Keep existing definitions. For each missing entry select Add field, enter the key, both labels and sort order, and choose String. Start the key with a lowercase ASCII letter and use ASCII letters, digits or underscores, 1–64 characters in total. The key and type are locked on edit.

| Group | Field key | Chinese label | English label | Order |
| --- | --- | --- | --- | --- |
| stop-records | affectedEquipment | 影响设备 | Affected equipment | 10 |
| fault-logs | faultLevel | 故障等级 | Fault level | 5 |
| fault-logs | operator | 操作人 | Operator | 10 |
| fault-logs | faultCause | 故障原因 | Fault cause | 20 |
| fault-logs | correctiveAction | 处理措施 | Corrective action | 30 |
| fault-logs | handlingResult | 处理结果 | Outcome | 40 |
| maintenance-logs | lubricantModel | 润滑脂型号 | Grease Model | 0 |

2. Enable each example, show it in the list, allow web editing and integration writes, leave Required off and save. Enabled controls availability. Required applies on creation to writable fields for that channel. List visibility only controls the column. Web editing and integration writes control input independently.
3. Refresh and check the columns and entry form, then read the field definitions in chapter 6. Check group and enablement for missing keys and integration write access for rejected values. The historical site already had `faultLevel`. The [contract example](../../contracts/published/http-api/maintenance-records-v1/examples/fault-fields.json) only defines the other four. Verify all five locally.

<a id="stop"></a>

## 3 Stop records

Operators can track when a line restarts. Prepare the stop types and affected equipment field in chapter 2 first.

1. In Stop records choose Add. Enter line `TEST-LINE-003`, task `TASK-20261216-001` and date 2026-12-16. Use the first row below for start, type and equipment. Save without an end. Expect Active (`active`). The web app submits zero minutes.
2. Search by line and task. Edit the row, add the end and save. Open details to check Completed (`completed`). The web app rounds elapsed time to the nearest minute. End may equal start. Add the other two complete intervals separately.

| Observed ID | Interval | Minutes | stopType | items.affectedEquipment |
| --- | --- | --- | --- | --- |
| 3 | 11:30–11:55 | 25 | electrical | 主传动电机 |
| 5 | 11:05–11:15 | 10 | equipment | 入口辊道轴承 |
| 4 | 10:30–10:45 | 15 | material | 入口输送辊道 |

3. Search by line and then by task. Web pages default to 20 rows with sizes 10, 20, 50 and 100. Use chapter 7 for smaller pages. Observed total 3, with pages of two returning `[3,5]`, `[4]`, `[]`.
4. With `electrical` disabled, history remained readable and public creation returned 422. Re-enabling restored writes. A separate same-day 10:00 to 09:30 interval on `TEST-LINE-005` was rejected and the search returned zero rows. Correct the end date or time first.

<a id="fault"></a>

## 4 Fault logs

Operators document the repair after resolving a fault. Check that all five custom fields allow web editing.

1. In Fault logs choose Add. Use `QA006-F-20261218-2334` for both equipment and task and `QA006-L-20261218-2334` for line. Enter fault code `QA006-ENC-2334` and name “主传动电机编码器信号丢失” (main drive motor encoder signal lost).
2. Enter occurrence and recovery at 22:30 and 22:48 on 2026-12-18 and select Resolved (`resolved`). Fill the table values and save. Equipment, fault name and occurrence are required. Recovery cannot precede occurrence.

| Field key | Observed input (keep the original text for comparison) |
| --- | --- |
| faultLevel | 一般 |
| operator | 张三 |
| faultCause | 编码器信号线接头松动，导致反馈信号中断 |
| correctiveAction | 重新紧固编码器接头，检查信号线路并进行试运行 |
| handlingResult | 编码器反馈信号恢复正常，设备运行稳定 |

3. Reset between searches by equipment, line and task. Check all five values, the 18-minute interval and the status in details. Edit any errors and reopen details. The time filter uses occurrence. Creation time marks when the entry was filed. Observed #3 came from the public API (`integration`). Web entry produces `web`.

<a id="log"></a>

## 5 Maintenance Log

Operators can document lubrication and adjust the next due date. Check that the project is active and the grease field is editable.

1. In Maintenance Log choose Add. Enter required equipment `TEST-MOTOR-001` and project Main Drive Motor Lubrication (`motorLubrication`). Enter line `TEST-LINE-006`, task `TASK-20261218-006`, grease `Mobil Polyrex EM` and remark “首次网页保养日志联调测试”. Date and operator default to today in Shanghai and the signed-in username. Both can be edited. Use 2026-12-18 and an interval of 8 days for this exercise. Save.
2. Search by equipment, note the log ID and inspect details. Edit the date and interval on that row, save and read back after each change. The table uses 2026-12-18 in Shanghai. Recalculate against the current Shanghai date on later runs.

| Maintenance date | Days | Next date | Status |
| --- | --- | --- | --- |
| 2026-12-18 | 8 | 2026-12-26 | normal |
| 2026-12-18 | 7 | 2026-12-25 | warning |
| 2026-12-18 | 0 | 2026-12-18 | warning |
| 2026-12-10 | 7 | 2026-12-17 | overdue |
| 2026-12-18 | cleared | null | pending |

3. Zero means due that day. Clearing the interval hides this row’s due date and status. The API returns `nextDate=null` and `status=pending`. At least 8 days remaining means normal, 0–7 means warning and negative means overdue. Shorten the interval if the date overflows.
4. Observed web row #1 still resolved by code after renaming Main Motor Lubrication. Disabling it reduced new choices from 5 to 4 and greyed out the old selection on edit. Re-enabling restored it. For another service use a new entry as in chapter 7 and compare both IDs. Public creation permits omitting the project but requires equipment. Older missing codes display as unregistered.

<a id="api"></a>

## 6 Public API and Swagger UI

Restrict access to trusted networks. Public operations require no authentication. Anyone with access can read records including web entries and create new ones. Use the authorized web app for corrections, deletion and settings. In the backend Swagger UI (usually `/docs`), append ` - Integration` to each private group name below to find its public counterpart, e.g. `Maintenance - Logs - Integration`.

Private prefix `/api/v1/maintenance`, public prefix `/api/v1/integration/maintenance`. Each row pairs two groups. Append the path to the relevant prefix.

| Private group | Shared resource path | Private operations | Public operations |
| --- | --- | --- | --- |
| Maintenance - Field Configs | `/field-configs` | GET, PUT | GET |
| Maintenance - Type Configs | `/type-configs` | GET, POST, PUT /{code} | GET |
| Maintenance - Stop Records | `/stop-records` | CRUD | GET, POST, GET /{id} + 2 |
| Maintenance - Fault Logs | `/fault-logs` | CRUD | GET, POST, GET /{id} + 3 |
| Maintenance - Logs | `/logs` | CRUD | GET, POST, GET /{id} + 3 |

**Eight dedicated public GETs**　Including two settings paths, three collection paths for listing and creation and three detail paths gives 16 paths and 19 operations.

```text
GET /stop-records/by-linecode/{lineCode}
GET /stop-records/by-taskno/{taskNo}
GET /fault-logs/by-linecode/{lineCode}
GET /fault-logs/by-taskno/{taskNo}
GET /fault-logs/by-equipmentcode/{equipmentCode}
GET /logs/by-linecode/{lineCode}
GET /logs/by-taskno/{taskNo}
GET /logs/by-equipmentcode/{equipmentCode}
```

1. Check `data.fields` with `GET /field-configs?recordType=fault-logs`. Substitute `stop-records` or `maintenance-logs` for the other groups. Read enabled codes from `data.items` with `GET /type-configs?recordType=maintenance-logs` or `recordType=stop-records`. Faults have no type lookup.
2. Combine `lineCode` and `taskNo` on collections. Faults and maintenance also accept `equipmentCode`. Match full codes and use query parameters for codes containing slashes. Dedicated paths take one code. Both forms accept `source`, `from`, `to`, `page` and `pageSize`. Maintenance also accepts `status`. Inclusive bounds apply to stop start, fault occurrence or maintenance date. Include timestamp offsets and encode a query-string plus as `%2B`. Use YYYY-MM-DD for maintenance.
3. Results count the intersection and sort by business time then ID, both descending. Defaults are page 1 and 20 rows (1–100). No match returns 200 with `data.total=0` and `data.items=[]`. A page beyond the end is empty but keeps the matching total.

<a id="examples"></a>

## 7 Create and verify through the API

These three JSON bodies are teaching examples. Check enabled options and integration write access in chapter 6 and include any other required local fields. In Swagger UI expand the POST, choose Try it out, replace the body and select Execute. Each success returns HTTP 200. Substitute `data.id` for `{id}` on that resource. Every successful call creates a record. If the response is lost, check codes, time, source and content before deciding whether to retry.

Example success excerpt. If a maintenance creation returns 42, read the nested `data.id` and use `GET /logs/42`. The service assigns each ID dynamically.

```json
{"code": 200, "message": "success", "data": {"id": 42}}
```

### 7.1 Record downtime

1. `POST /stop-records` with elapsed minutes already calculated. The API stores the supplied duration.

```json
{
  "lineCode": "TEST-LINE-003",
  "taskNo": "TASK-20261216-001",
  "startTime": "2026-12-16T11:30:00+08:00",
  "endTime": "2026-12-16T11:55:00+08:00",
  "duration": 25,
  "stopType": "electrical",
  "items": {"affectedEquipment": "主传动电机"}
}
```

2. Check `data.duration=25` and `data.status=completed` with `GET /stop-records/{id}`. Compare in the web app by line and source `integration`. For `active`, check for a missing end.
3. Run `GET /stop-records/by-linecode/TEST-LINE-003`, then `GET /stop-records/by-taskno/TASK-20261216-001?page=1&pageSize=2` and change page to 2 and 3. The historical pagination assumes exactly the three chapter 3 rows.

### 7.2 File a fault resolution

1. `POST /fault-logs` with all five custom values under `items`.

```json
{
  "equipmentCode": "QA006-F-20261218-2334",
  "lineCode": "QA006-L-20261218-2334",
  "taskNo": "QA006-F-20261218-2334",
  "faultCode": "QA006-ENC-2334",
  "faultName": "主传动电机编码器信号丢失",
  "occurredAt": "2026-12-18T22:30:00+08:00",
  "recoveredAt": "2026-12-18T22:48:00+08:00",
  "status": "resolved",
  "items": {
    "faultLevel": "一般",
    "operator": "张三",
    "faultCause": "编码器信号线接头松动，导致反馈信号中断",
    "correctiveAction": "重新紧固编码器接头，检查信号线路并进行试运行",
    "handlingResult": "编码器反馈信号恢复正常，设备运行稳定"
  }
}
```

2. Use `GET /fault-logs/{id}` to compare `resolved`, source `integration` and the five `data.items` values with web details. On 422 compare each key with chapter 2.
3. Each query should include the new ID. If the combined filter returns nothing, remove one condition at a time.

```text
GET /fault-logs/by-equipmentcode/QA006-F-20261218-2334
GET /fault-logs/by-linecode/QA006-L-20261218-2334
GET /fault-logs/by-taskno/QA006-F-20261218-2334
GET /fault-logs?equipmentCode=QA006-F-20261218-2334&lineCode=QA006-L-20261218-2334&taskNo=QA006-F-20261218-2334&source=integration
```

### 7.3 Service the same equipment again

1. Keep the chapter 5 web entry. Change the task number and use `POST /logs`.

```json
{
  "equipmentCode": "TEST-MOTOR-001",
  "lineCode": "TEST-LINE-006",
  "taskNo": "QA006-M-20261218-2338",
  "maintenanceType": "motorLubrication",
  "lastDate": "2026-12-18",
  "cycleDays": 30,
  "operator": "李四",
  "content": "复查主传动电机轴承润滑情况，补充润滑脂，检查电机温升及运行振动。",
  "items": {"lubricantModel": "Mobil Polyrex EM"}
}
```

2. Check `data.nextDate=2027-01-17` with `GET /logs/{id}`. At the time `data.status=normal`. Search by equipment on the web and compare project, grease and source. For discrepancies check the maintenance date, interval and current Shanghai day. The server recalculates the result.
3. Request pages 1, 2 and 3 of the equipment query. Observed total 2, with `[2]`, `[1]`, `[]`. Entry #2 was `integration` and #1 remained unchanged with source `web`. Filtering on the new task excludes #1.

```text
GET /logs/by-equipmentcode/TEST-MOTOR-001?page=1&pageSize=1
GET /logs/by-linecode/TEST-LINE-006
GET /logs/by-taskno/QA006-M-20261218-2338
```

<a id="data"></a>

## 8 Data relationships

Dotted arrows show application lookups. These links have no physical foreign keys between the five tables. Each record group has its own IDs, so stop #3 and fault #3 can coexist.

```mermaid
flowchart LR
  S[stop_records] -. stopType .-> T[maintenance_type_definitions]
  M[maintenance_logs] -. maintenanceType .-> T
  S -. items .-> D[maintenance_field_definitions]
  F[fault_logs] -. items .-> D
  M -. items .-> D
```

| Table | Identity and constraints |
| --- | --- |
| `stop_records` | Primary key id. New entries require a line. Historical line_code may be null. stop_type identifies the stop type. |
| `fault_logs` | Primary key id. equipment_code is required. fault_code identifies the business fault code. |
| `maintenance_logs` | Primary key id. equipment_code has a nonunique index and may be null on old rows. maintenance_type holds the project code. |
| `maintenance_type_definitions` | Composite primary key (record_type, code) for labels and availability by category. |
| `maintenance_field_definitions` | Primary key id, unique (record_type, field_key). Each group interprets items keys separately and stores values in its own custom_values JSON. |

Lines, equipment and tasks can recur. Identify a row by resource and ID. On lists, `data.items` is an array of records. On details, `data.items` contains the custom values of one record.

<a id="help"></a>

## 9 Troubleshooting and version boundaries

| Symptom | What to check first |
| --- | --- |
| Missing page or web 403 | Check sign-in, module, page grants and private permissions in chapter 2. Both setup pages require admin access. |
| Missing choice or 503 | Refresh after checking category, enablement and exact code. Ask the maintainer to check migration readiness if the settings table is unavailable. |
| 422 | Check fields, intervals and required values. Trimmed line and maintenance equipment codes must be 1–64 characters. Task numbers allow 1–50 ASCII letters, digits, dots, underscores or hyphens and convert to uppercase. Omit unused optional codes instead of sending blanks. |
| Missing results or detail 404 | Reset source, time and page. Check Shanghai time, resource and actual ID. Use `logs` as the canonical maintenance resource and `maintenance-logs` for settings. |

The same v1 paths have had breaking changes. Under the public prefix, `/maintenance-logs` remains a hidden alias for list, create and detail. The old private routes `/api/v1/stop-records`, `/api/v1/fault-logs` and `/api/v1/maintenance-logs` remain available. Use chapter 6 paths for new clients.

Retired item CRUD at `/api/v1/maintenance/items` and `/api/v1/items` returns 404. Maintenance log requests and responses dropped top-level `maintenanceId`, `maintenanceName` and `maintenanceCode`. List and dedicated queries dropped `maintenanceId` and `equipmentName`. Sending those retired keys in the corresponding inputs returns 422, including snake_case forms. Nested `items` still follow field definitions. The old `maintenance` table, `maintenance_logs.maintenance_id` and its index were removed. Recovery requires separate approval.

[Current contract](../../contracts/published/http-api/maintenance-records-v1/README.md) · [OpenAPI](../../contracts/published/http-api/maintenance-records-v1/openapi.json) · [Migration and recovery](../backend-python/app/maintenance/README.md)

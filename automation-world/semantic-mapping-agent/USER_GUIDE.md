# SMA Operator Guide

Swagger uses `by-taskno/{taskNo}`. The previous `by-task/{taskNo}` URLs still work as hidden aliases.

[简体中文](USER_GUIDE.zh-CN.md) · [Module overview](README.md)

Use a dedicated dev environment to try a furnace-temperature report. Check the original upstream sample, send once in SMA, and read back the plan and performance. Then run scheduled acquisition and delivery and switch task numbers while both are running.

```mermaid
flowchart LR
    DS["DS online values<br/>String task number and numeric temperature"] --> DAA["DAA collection and upload<br/>Adds a sample ID and observation time"]
    DAA --> Facts["Backend acquisition data<br/>Realtime data and acquisition history"]
    Facts -->|GET /latest| SMA["SMA<br/>Reads task number, temperature and original observation time"]
    SMA -->|POST performance| Record["Backend saves performance<br/>Updates the existing plan with the same task number"]
    MES["MES or third party<br/>Creates two test plans in advance"] --> Record
```

## 1. Prepare two test tasks and find a sample

1. **Plans and performance.** Have the MES or a third party create two authorized test plans in advance. Call them A and B. Look up both by their actual task numbers. Confirm that they exist and can move to `running`, then record their current statuses and temperatures as a baseline. This example omits `productionStatus`, so the performance integration endpoint uses `running` on both create and update. This can reopen a completed task. Confirm that `qaTempActual1` is an enabled shared numeric field which accepts performance integration writes and can sync back to the plan. Ask an administrator to check **Shared Field Management**, or check the deployment's `GET /api/v1/integration/task-field-configs?module=performance` and `module=plan`. SMA writes performance. When a plan exists for the same task number, the backend syncs the production status and submitted shared fields eligible for write-back. [Plan and performance guide](../../docs/generic-plan-performance-guide.md) · [Performance API contract](../../contracts/published/http-api/generic-task-workflow-v2/README.md)
2. **DS → Online values.** Select the running test instance and verify the actually loaded revision, DB, point addresses and types. The task number must be a string that currently equals the actual task number of A. Its policy must allow an ordinary write through the app and let that value hold. The furnace point must supply a number, such as REAL or LREAL. See the DS guide for building simulator instances and points. [DS operator guide](../device-simulator/USER_GUIDE.md)
3. **DAA → Local history and Reporting records.** Follow the DAA guide to activate the acquisition configuration and prepare authorized backend reporting. Find a new sample and check A's task number, the temperature, both point qualities, the observation time and `sampleId` in the same DB. In **Reporting records → Delivery details**, check that sample and its `committed` receipt (outcome `created` or `duplicate`). Note the **reporting PLC ID** in the frozen request. [DAA user guide](../data-acquisition-agent/USER_GUIDE.md)
4. **Backend web app → Acquisition Data.** In **Realtime Data**, use the reporting PLC ID and DB number to find the two points. Note each `pointId`. In **Acquisition History**, filter by the same PLC, DB and time, find the `sampleId` from the previous step, and open the detail to confirm the original values and quality. Latest values advance as reports arrive. Use history detail to check a specific original sample. If the sample is missing, check the DAA target, source registration, sample delivery status and query filters first. Take PLC, DB, point IDs, sample IDs and task numbers from this test. [Acquisition data guide](../../docs/acquisition-data-guide.md) · [Acquisition API contract](../../contracts/published/http-api/plc-facts-v2/README.md)

## 2. Start SMA and connect to the backend

1. Run the startup commands below from the repository root. See the module overview for first-time dependencies and tools. Check the dev profile in the project's `.env`. If `.env` already exists, keep its settings and review the entries for this test. If it is missing, use `.env.example` as a starting point. These assignments illustrate a dedicated local profile. Verify that the directory belongs to this test before using it.

   ```dotenv
   SMA_PROFILE_DIR=./.local/furnace-guide-dev
   ```

   SMA reads the project `.env` by default. If the process sets `SMA_ENV_FILE`, it points to a different readable file by absolute path. Relative profile paths resolve from the directory containing the selected file. A nonblank process `SMA_PROFILE_DIR` takes precedence over the file. Both auto-start preferences default to off on new installs and upgrades. After upgrading, the legacy `SMA_HTTP_ENABLED=false` no longer disables HTTP, and you can remove the old key. For disposable tests, use a separate profile and a local loopback fixture. [Module startup instructions](README.md#development-and-ui) · [Environment file template](.env.example)

   ```bash
   cd automation-world/semantic-mapping-agent
   pnpm tauri dev
   ```

2. Go to **Workbench → Connection**. Choose the **Protocol**, enter the dev backend host in **Backend IP / host name** and its port in **Port**, and check **Backend Base URL**. Select **Test OpenAPI** and check that the deployment exposes `GET /api/v1/acquisition-data/options`, `GET /api/v1/acquisition-data/latest`, `POST /api/v1/integration/performances/upsert` and both task-number lookups. Select **Save connection** and look for **Local connection saved**. The OpenAPI test loads the API definition only. If it fails, check the address, port and deployed API.

## 3. Create the GET source and configure three points

### Create the source

1. Go to **Source facts → Fact sources → Add manually**. Enter a **Stable ID** such as `furnace-latest` and a name such as “Latest furnace temperature”. Check **Enabled**. Start with an interval of `1000` and a timeout of `5000`, both in milliseconds.
2. Select **Load PLC and DB options**, choose the PLC and DB you verified in section 1, then select **Use latest endpoint**. Check that SMA filled in the full URL ending in `/api/v1/acquisition-data/latest` from the saved connection, query parameters `plcId` and `dbNumber`, response root `/data`, and a **Response success condition** of `/code` equal to numeric `200`. Omit the optional `pointId` query parameter to get all valid latest points in that DB. If entering the source manually, enter the same values and use `200` as the expected JSON scalar.
3. Select **Save** and use **Test GET** on that row. Check for HTTP 200, expand **Response JSON**, and locate the task number and temperature in `data.items` by their actual `pointId` values. If samples, points or options are missing, first check the saved connection, PLC and DB in **Acquisition Data**, and DAA delivery results.

### Add task number, temperature and observation time

1. In **GET test result → Select points from response**, choose the task-number point and select **Add selected point**. SMA opens the source editor and expands that point. Check the first row below, then select **Save**. Back in the list, select **Test GET** again and repeat for the temperature point.
2. Edit the same source. Under **Point definitions**, select **Add point** and enter the third row below. Expand **Array selection and metadata**, check **Select an array item by ID**, and use the same selector and metadata as the temperature point. Set **Value pointer** to `/observedAt` and **Type** to **Date and time with offset**. Save and select **Test GET** again. Check all three values under **Parsed points**.

| Example SMA Stable ID | Type | Array pointer / Item ID pointer / Item ID | Value pointer |
| --- | --- | --- | --- |
| `task-no` | String | `/items` / `/pointId` / actual `pointId` of the task-number point in the response | `/value` |
| `furnace-temp` | Number | `/items` / `/pointId` / actual `pointId` of the furnace-temperature point in the response | `/value` |
| `furnace-observed-at` | Date and time with offset | `/items` / `/pointId` / the same temperature `pointId` | `/observedAt` |

In **Item ID (JSON scalar)**, enter the actual `pointId` string in double quotes. The two points added from the response already have metadata settings. Enter the same settings on the third. Use `/quality` for **Quality pointer**, `/observedAt` for **Observed time pointer**, `/sampleId` for **Sample ID pointer**, and `good` for **Allowed quality values**. Give each point a recognizable name. You can edit its SMA Stable ID in the point editor. It must be unique within the source and is used to select the point in a mapping. The upstream `pointId` locates an array item and `sampleId` identifies a sample. The time **metadata** indicates when the point was observed. The third row's date-time **value** can be bound to `observedAt` in the POST.

Check all three for good quality, the same `sampleId` and the same original observation time. Latest values in one GET snapshot can come from different upstream samples. If you see mixed samples or invalid quality, pause the affected delivery first and check the original time and sample in **Response JSON** or in the backend detail for that sample.

### Optional read-only v1 catalog

The catalog only helps select points. SMA does not parse .db or .udt files or connect to PLCs. Ordinary GET sources work without a catalog. After assigning or changing DB numbers or replacing the catalog, retest the HTTP source. A matching display name alone cannot validate an old binding.

1. Test the latest or history detail GET with response root `/data`. Choose **Read-only catalog v1** and open one complete DS or DAA JSON export. Cancel leaves the source unchanged.
2. Compare PLC, DB, path, display names and type. Select the matching point from the tested response manually. Confirm the external and HTTP IDs even when they differ. Technical name, DB and exact type must agree and quality must be good. The catalog enabled flag is informational.
3. Add and save the point. Start collection before previewing the mapping. SMA stores the ID association and tested source identity, never a copy of the PLC addresses. It does not monitor the file. If the source changes, pause delivery, retest and review the affected bindings before replacing them. A new session, failed GET, missing point or identity mismatch blocks affected delivery until a valid collection.

The separate loopback limits are 512 point IDs, 512 moves, 512 selected points and 512 KiB of encoded body. They do not limit catalog browsing or ordinary GET requests.

### Check a full DB sample and move a configuration

1. To verify 778 points from one round, enter the history ID in the source editor and choose the history detail endpoint. On a Core service verified for v3, enable **Request full sample** and test GET. Check `fullSample=true` in the request, then `ingestContract`, the `data.points` count and the first and last IDs in the response. Leave the option off for older v2 services. Latest values may span rounds.
2. Selected JSON/XLSX exports keep HTTP selectors but omit the catalog binding and history source ID. Review matching point keys before merging. After import, select history detail again, recheck catalog bindings, collect and inspect a new preview before enabling delivery. See the [development guide](DEVELOPMENT_GUIDE.md).

## 4. Configure the POST target and bind the values

1. Go to **Target interfaces → Target API configuration → Add from OpenAPI**. Select **Read saved connection**, choose `POST /api/v1/integration/performances/upsert`, then select **Use operation**. If the operation appears with a manual-configuration warning, you can continue editing the prefilled address and details. After reviewing OpenAPI you can also select **Add manually**. Leave the full URL blank and enter `/api/v1/integration/performances/upsert` in **Path** to use the saved connection. If a full URL is present, verify that it points to this dev backend. The full URL takes precedence.
2. Enter a target stable ID such as `furnace-performance` and a name such as “Furnace performance delivery”. Enable it and use a timeout such as `5000` ms. Paste the editable template below into **JSON body template**. The string, temperature and time are placeholders. The actual preview must replace them with source values.

   ```json
   {
     "taskNo": "",
     "items": {
       "qaTempActual1": 0
     },
     "observedAt": "2000-01-01T00:00:00+08:00"
   }
   ```

3. In **Parameters**, edit the generated rows or select **Add parameter** to fill in the table below. OpenAPI's `items` depends on the deployment's business field configuration. Generation can omit the needed child field or supply a generic shape. Keep the three required body parameters and remove generated parameters and template fields unused in this example. For these rows the parameter name can match the body field path. Use the dot path to address the nested temperature field. Expand **Business receipt condition**, set **Receipt path** to `/code` and **Expected JSON scalar** to numeric `200`, then select **Save**.

| Location | Parameter name | Body field path | Type | Required |
| --- | --- | --- | --- | --- |
| Body | `taskNo` | `taskNo` | String | Yes |
| Body | `items.qaTempActual1` | `items.qaTempActual1` | Number | Yes |
| Body | `observedAt` | `observedAt` | Date and time with offset | Yes |

4. Go to **Mappings and rules → Mapping configuration → Add**. Enter a mapping stable ID such as `furnace-to-performance` and a name, select the saved target, and check **Enabled**. Start with an interval of `5000` ms and **Snapshot maximum age (ms)** of `30000`. Adjust for the acquisition and review time. Snapshot age is measured from the SMA GET collection time. Under **Binding** choose **Source point** for each row. Select the same GET source and its corresponding point. Leave **Use a rule** set to **No rule**, then select **Save**.

| Body parameter | Source point (example SMA Stable ID) |
| --- | --- |
| `taskNo` | `task-no` |
| `items.qaTempActual1` | `furnace-temp` |
| `observedAt` | `furnace-observed-at` |

All three inputs are required in this example. An invalid input blocks that request. The task number follows the source. When you change the online task number in DS, a subsequent snapshot supplies the new value without changing a mapping constant.

## 5. Send once, then start scheduled delivery

### Verify a single delivery

1. In **Workbench → Mapping execution**, keep **POST delivery** at **Stopped** and select **Start acquisition**. Go to **Source facts → Fact points** and check for a snapshot version committed by the current run, three valid values and a GET collection time. Check the latest error and snapshot age. If a snapshot is still missing, check that the source is enabled, acquisition is running and runtime diagnostics are clear.
2. Go to **Mappings and rules → Mapping configuration** and select **Test mapping** on that row. Check the actual request URL and the body for A's task number, the numeric temperature and the original observation time with its offset. Expand **Fact sources** and check the snapshot version and the quality, `sampleId` and original observation time of the three points. If GET advances the snapshot before confirmation and the dialog still shows **Confirm and send once**, select **Cancel**. Return to the mapping row, select **Test mapping** again, and check the new preview. If frequent updates prevent confirmation, cancel the preview, choose **Stop acquisition** in **Mapping execution**, and let admitted GET requests finish. Reopen the preview from the mapping row and review it while the retained snapshot is within the age limit. If confirmation returns `SMA_HTTP_PREVIEW_CHANGED`, the attempt was blocked before sending the POST. Select **Generate a new preview** and check it again. Use that button also when the dialog has already invalidated the preview after a configuration change.
3. Confirm that this is authorized test task A, then select **Confirm and send once**. Review the result in the dialog and expand **Response JSON**. After closing the dialog, you can reopen it from the result button in the mapping row’s **Request result** column. Check HTTP 200, `code: 200` and **Business receipt accepted**. Check `data.outcome` (`created`, `updated` or `unchanged`) and `data.planSync` (`outcome`, `fieldsChanged`, `statusChanged`). A change to the matching plan gives `synced`. If it already matches, the result can be `unchanged`. For `skipped` with `reason=no_plan`, check the plan and task number. If the result is unknown, read back by task number before deciding what to do next.
4. In the backend's OpenAPI UI or an authorized read client, look up both records by the task number sent. You can also sign in to the web app and search by task number in **Performance Management → Performance List** and **Plan Management → Plan List**.

   | Check | Read path | Expected |
   | --- | --- | --- |
   | Performance | `GET /api/v1/integration/performances/by-taskno/{taskNo}` | Same task number, `running`, `items.qaTempActual1` and `lastObservedAt` matching the sample |
   | Matching plan | `GET /api/v1/integration/plans/by-taskno/{taskNo}` | Same task number, `running` and written-back `items.qaTempActual1` |

   Compare the temperature using the target contract's rounding rules. The plan and performance should use the same stored value.

### Verify scheduled runs and switching task numbers online

1. After verifying the single delivery, return to **Mapping execution** and check the other enabled mappings. They may send requests too. Make sure every enabled mapping in this profile is authorized to run. If you stopped GET, select **Start acquisition**. Check again that all three points in the latest snapshot are from the same sample and have good quality, then select **Start delivery**. Both sides should show **Running**.
2. In **Fact points**, watch the snapshot version advance. In **Mapping execution → Latest mapping results**, find the mapping row and select its result status to see the HTTP status and diagnostic. Read back the current temperature, status and performance `lastObservedAt` for A and compare with the input or its acquisition history sample.
3. Keep both sides running. In **DS → Online values**, choose the loaded test instance and DB. Select **Ordinary write** on the task-number point. In the DS confirmation dialog, check the old value, revision, runtime epoch and point sequence. Enter B's actual task number and confirm the write. Verify that the string holds at B in Online values. Use this action only if the point's existing policy allows an ordinary write.
4. Trace B through the same chain. Find the new DAA sample and reporting record, check the same sample in the web app's **Realtime Data** and **Acquisition History**, then verify SMA's latest snapshot and mapping result. Use both task-number GETs to check B's performance and matching plan. Verify its temperature, `running` and performance `lastObservedAt`. Read back A again and verify that it still shows the last temperature and observation time successfully delivered for A before the switch. Requests for A may still be in flight during the change. Use the sample times and readback to confirm which reading belongs to which task. If the three inputs mix samples or have bad quality, stop delivery first and check the source.
5. To finish, select **Stop delivery** and let admitted POST requests finish or settle. Check that POST shows **Stopped** and **HTTP in flight** is 0. Then select **Stop acquisition** and let admitted GET requests settle. Confirm that both sides show **Stopped** and both in-flight counts are 0. Reconcile unknown POST outcomes by reading back the affected task numbers.

### Set the next launch

Once you have checked manual and periodic reporting, you can use **Start automatically next time** in each card under **Workbench → Mapping execution**. Review all enabled mappings and their target addresses before enabling reporting auto-start. Enable GET auto-start before POST. Turning off GET auto-start also turns off POST auto-start. Saving affects the next launch, and the current profile keeps these settings across business configuration import and restore.

GET starts first. Each mapping waits for its required sources to commit valid snapshots in the current process before its first automatic POST. Retained snapshots and **Test GET** cannot satisfy that wait. Missing optional parameters are omitted, and a valid mapping with only constant inputs can enter the scheduler after GET starts. Check **Latest mapping results** for the source or input a mapping is waiting on. Use the card header to stop either side and cancel any remaining automatic starts from this launch. Reporting that has already entered its normal cycle keeps its independent controls and snapshot age checks. You can still start periodic reporting manually or follow the preview and confirmation steps for a single report.

## 6. Common problems

| Symptom | Check first |
| --- | --- |
| Test GET succeeds but there is no runtime snapshot, or the mapping reports `SMA_HTTP_SNAPSHOT_MISSING` | Start acquisition in **Mapping execution**. In **Fact points**, check snapshot version, valid values, latest error and snapshot age. Test GET inspects the response and lets you select points. Runtime acquisition must succeed and save before it commits a snapshot. |
| Confirmation reports `SMA_HTTP_PREVIEW_CHANGED` or another invalid preview diagnostic | Compare the previewed snapshot version and recent configuration changes, then select **Generate a new preview** and check again. If the dialog still shows **Confirm and send once** before confirmation, cancel and reopen it as in section 5. If you need to stop acquisition, cancel first, let admitted GET requests settle and check the retained snapshot age. If it is too old, start acquisition for a fresh snapshot. |
| Scheduled POST returns 422 | In **Latest mapping results**, select the result status on the mapping row to see the HTTP status and diagnostic. Stop delivery and preview again. Check the deployed OpenAPI, field enablement and write permission, JSON types, offset in the date-time, and numeric precision and range. The scheduled summary shows status and diagnostics. Check available backend diagnostics or an authorized single-send test for the original response body. Generic task v2 accepts up to 12 effective decimal places and rounds 6–12 to 5 on the backend. More than 12 effective decimal places or more than 10 integer digits after rounding causes the entire request to be rejected. Verify the actual deployment's contract. |
| Several scheduled requests succeed, but performance `updatedAt` stays the same | Read back by task number and check for changes to business values, status and `lastObservedAt`. Compare scheduled request results and any available receipts for `data.outcome=unchanged` and `planSync`. Identical content can succeed with the original update time. |
| Observation time, GET collection time and record update time differ | The sample's `observedAt` is the upstream observation time. This example sends it so performance returns it as `lastObservedAt`. SMA's `collectedAt` is when it successfully collected the GET response. `updatedAt` records the actual business record change. Compare in Asia/Shanghai. The UI typically displays seconds, so use the original fractional seconds in responses for an exact check. |

## 7. Archived dev observations

SMA-001 r3 Owner acceptance covered a dedicated dev single delivery, same-task plan synchronization and concurrent acquisition and delivery. Use **Use history detail** to revisit the fixed sample from the original single-delivery acceptance. The main path in this guide uses `/latest` to follow changing source values. [SMA-001 r3 acceptance](plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3)

The subsequent manual check recorded a DS string task number, scheduled delivery and switching to a second existing plan. A separate switch to a test task with no matching plan returned a performance record and HTTP 404 on the plan lookup. The archive keeps the test identifiers and samples from that run. The stop state remains pending confirmation by the operator from that run. This guide was reviewed statically against the current source, published contracts and archived evidence. [Supplemental end-to-end manual check](plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#补充手测全线联动与运行中切换任务号)

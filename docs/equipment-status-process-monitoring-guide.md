# Device Status and Process Monitoring

[中文](equipment-status-process-monitoring-guide.zh-CN.md) · [Registered observations](../contracts/published/http-api/observation-write-sources-v1/README.md) · [Registered energy](../contracts/published/http-api/energy-registered-ingest/README.md)

[PW docs](../platform-world/docs/README.md)

Use synthetic data only in an authorized isolated environment. Shift dates and filters together in Asia/Shanghai. Use past sample times with `+08:00`. Check keys first and replace occupied ones throughout. Records may persist. Submit each event once to one backend. Reconcile uncertain results before further action. Never retry automatically or write via the other backend. Sign in again after switching.

Have operations verify observation enablement, loaded private profile and target. Configuration needs an admin login. Cards and charts need their page and device or process read grants. Registered integration reads and writes require a trusted network and no token.

<a id="device"></a>

## Device Status · Current values

1. Register and enable the source below. Use section 2 for the area, actual temperature and latest slot 1. Add just that metric to the section 3 card.
2. Use `latest` for discovery, submission and readback in section 4. Omit `zone1Set` from single-metric packets. Samples older than 60 seconds appear stale. Refresh leaves sampling time intact.

<a id="process"></a>

## Process Monitoring · History

1. Register first even when used alone. Configure the area, actual temperature and history slot 1 in section 2. Add only actual temperature to the section 3 chart. No live card is required.
2. Use `history` in section 4 and omit the setpoint for one metric. Send a second history sample one minute later with actual temperature 812.2. Use past times for both. Query across both points and check 810.2 → 812.2 °C.

## Registered write sources

**Machine endpoints retired.** Stop old deliveries, reconcile outstanding receipts, register observation and energy sources separately, refresh SMA or third-party catalogs and rebuild payloads. Do not replay events across contracts. Existing data and receipts are retained.

1. Sign in as admin. Under **Device Status → Configuration → Write source registration**, add `sma-demo-1` with an optional name, and enable it. The table can be filtered by key or name. Drag ordinary column boundaries to resize them. **Reset widths** restores this table's defaults.
2. Verify active registration and configure the intended targets in sections 2–3.
3. Send a JSON sample to `POST /api/v1/integration/observations` with the actual offset-bearing `observedAt`. Use the same key for both targets. One request writes one target. The request and response examples are available in the contract vectors.
4. Select the source in the equipment or process page. Latest replaces the full snapshot for each task, so include all areas that should remain visible. History appends samples and leaves gaps for metrics absent from each sample. Query one saved item set using `GET /api/v1/integration/observations/latest?sourceKey=sma-demo-1&target=latest` (use `target=history` for history).
5. Disabling stops writes while retaining reads. Deleting hides the source from normal selection and the public API. Admin data management still shows retained rows under a label with the deleted status.

[Registered-source contract and examples](../contracts/published/http-api/observation-write-sources-v1/README.md)

## 1. Prepare the environment and access

The full example uses two metrics on both targets. Submit separate live and history packets.

## 2. Create the heating zone, metrics, and slots

As admin, open **Device Status → Configuration**. In each tab, click **Add**, enter the values, and click **Save**.

1. **Area settings**. In **Metric key**, enter the area key `heatZone1` (`groupKey`). For **Category**, select **Temp Process**. Enter **Chinese name** “加热区 1” and **English name** “Heating Zone 1”, set **Sort order** to `10`, and turn on **Enabled**.
2. **Metrics**. Add both rows for the full example or only the first for one metric. In **Sampling group**, select Heating Zone 1. **Category** comes from that area. Set **Type** to **Number**, **Unit** to `°C` (optional), and **Decimal places** to `1`.

   | Metric key | Chinese name | English name |
   | --- | --- | --- |
   | `zone1Actual` | 实际温度 | Actual temperature |
   | `zone1Set` | 设定温度 | Set temperature |

3. **Slots**. Add the rows for the selected target and metrics. Type the area key `heatZone1` into **Sampling group**, select the corresponding name from the **Metric key** dropdown, and turn on **Enabled** for each row.

   | Target | Sampling group | Slot | Metric key |
   | --- | --- | --- | --- |
   | Latest (`latest`) | `heatZone1` | 1 | `zone1Actual` |
   | Latest (`latest`) | `heatZone1` | 2 | `zone1Set` |
   | History (`history`) | `heatZone1` | 1 | `zone1Actual` |
   | History (`history`) | `heatZone1` | 2 | `zone1Set` |

Choose a configuration category in the upper card. Use **Add**, filters and the table in the lower card. Slots start with all existing bindings, including latest, history and disabled rows. Select a target, sampling group or keyword, then click **Search**. Click **Reset** to show all again. **Reset widths** only restores the current table's column widths.

Each target and area has its own slots 1–100. Once used, slot bindings and physical meaning, including type and unit, are protected. For a latest-only metric, add just the latest slot. Keep using the same keys in reports after editing display names.

Save the metric definitions. Metrics have no enable switch. Verify that the source, area and slots for the chosen target are enabled. For one metric in sections 2–4 configure, submit and view only `zone1Actual`. Bind only slot 1 on that target and add and enable just that item on the card or chart.

## 3. Configure the card and chart

1. Open **Device Status → Configuration → Cards → Add**. In **Metric key**, enter the card key `heatZone1Card` (`cardKey`). Set **Page** to **Temp Process**, enter **Chinese title** “加热区 1 温度” and **English title** “Heating Zone 1 Temperature”, set **Sort order** to `10`, and turn on **Enabled**. For the full example click **Add metric** twice, select Actual temperature and Set temperature, enable both items, and save. A card supports up to 10 enabled items.
2. Open **Process Monitoring → Configuration → Curves → Add**. In **Metric key**, enter the chart key `heatingTemperature` (`curveGroupKey`). Set **Category** to **Temp Process** (temperature), enter **Chinese title** “加热区温度” and **English title** “Heating Zone Temperatures”, set **Sort order** to `10`, and turn on **Enabled**. For the full example click **Add metric** to add and enable both `°C` numeric metrics. Set **Line style** for each, for example **Solid** for actual temperature and **Dashed** for set temperature, then save. Older configurations display as solid. Use numeric metrics of the same category and unit in one chart. Cards, curves, latest writing, and history retention are configured independently. A history plot needs enabled history slots and incoming samples.

## 4. Discover, submit, and view a sample

Query by target. Check `zone1Actual` (also `zone1Set` for two metrics) in `data.definitions` and replace the synthetic timestamp with the actual capture time. For a latest snapshot, use `latest` for both discovery and submission.

```http
GET /api/v1/integration/observations/metric-definitions?sourceKey=sma-demo-1&target=history
```

```http
POST /api/v1/integration/observations
Content-Type: application/json

{"sourceKey":"sma-demo-1","target":"history","taskNo":"GUIDE-A-001","observedAt":"2027-01-20T10:15:00+08:00","items":{"heatZone1":{"zone1Actual":810.2,"zone1Set":815.0}}}
```

Expect `stored` on a valid first write. For each receipt verify `data.outcome`, `receiptId`, `recordId` and target. The following read checks history. Send and read live samples separately.

`GET /api/v1/integration/observations/latest/by-taskno/GUIDE-A-001?sourceKey=sma-demo-1&target=history`

Open **Device Status → Temp Process**, select the test source, and choose `GUIDE-A-001` from the task dropdown or use **Follow most recent sample**. Click **Search**. The card should show `810.2` for Actual temperature (°C). With both metrics also expect `815.0` for Set temperature (°C). Click the clock in a card header to reveal individual sampling times. Missing values display “—”. Booleans retain `true` and `false` as neutral labels. The page refreshes every five seconds by default. **Refresh** repeats the applied query. **Restore defaults** returns to the initial source and follows its latest task. The other card pages are **Production Params**, **Drive Process**, and **Cleaning process**.

Open **Process Monitoring → Temperature Curve**. On first entry, the page finds the latest drawable sample in your authorized sources and loads the eight hours ending at that sample. To look up an older task, enter or select its task number, such as `GUIDE-A-001`, and click **Search**. The automatically displayed range does not constrain the lookup. Leave the source on **All authorized sources** or select a specific source. The header shows the result source. A complete Shanghai time range you enter manually takes priority. Clear the range to return to task-based time selection. **Refresh** and **Auto refresh** keep the applied source, task and time after a search. **Restore defaults** follows the latest drawable sample again within your selected source scope. The x-axis uses `observedAt`. If there are no drawable samples, the page explains why and shows no chart. The other curve pages are **Drive monitoring** and **Cleaning monitoring**.

## 5. Add a second area and inspect records

Create another temperature area `heatZone2` with `zone2Actual` (“2 区实际温度” / “Zone 2 actual temperature”) and `zone2Set` (“2 区设定温度” / “Zone 2 set temperature”). Include the zone in each name so you can distinguish the metrics in the dropdowns. Use slots 1 and 2 within that area on each target. Add a second card if needed and add both `°C` metrics to the existing `heatingTemperature` chart. When sending the next full bundle for the same source and task, include both `heatZone1` and `heatZone2` in `items` to keep the latest values you still want displayed. Search again on Temperature Curve, then use **Select areas** for one or more areas or **Select all areas**.

| Admin entry | Filters, display settings, and edits |
| --- | --- |
| **Device Status → Data management** | Filter latest snapshots by equipment, sampling group (enter `heatZone1`), and task number. Use **Metric columns** to choose display columns and order. Open **Details** to inspect the source values and save a remark. |
| **Process Monitoring → Data management → Process samples** | Filter by equipment, sampling group, task number, and optionally the sampling time range. Use **Metric columns** to choose display columns and order. Open **Details** to inspect sample values and save a remark or set **Abnormal** or **Reviewed**. |
| **Energy Management → Data Management** | Search by meter and sampling group. Set **Show column** and **Column order** in **Meter metrics**. Inspect values in the sample table and use **Details** to save a remark or set **Abnormal** or **Reviewed**. |

These controls change display settings and annotations. Raw values have no edit or delete action.

## 6. Separate energy registration

Matching numbers allow comparison. Observation packets never create meter readings. For interval readings, cumulative usage and pricing see [Energy Management](../platform-world/docs/energy-management-guide.md).

## 7. Troubleshoot and finish

- For empty cards check live slots, card entries and omissions in the last packet. For empty charts check history slots, source, time and bindings. If discovery is empty check enabled areas and target slots first.
- For 403 check registration. For 422 check target slot, type and time (at most 30 seconds ahead). On 409 compare the original packet. On 503 reconcile source, task, target and time first. Identical packets with the same identity return the original receipt. Older live packets may return `stale`.

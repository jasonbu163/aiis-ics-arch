# Device Status, Process Monitoring, and Energy User Guide

[中文](equipment-status-process-monitoring-guide.zh-CN.md) · [Registered observations](../contracts/published/http-api/observation-write-sources-v1/README.md) · [Registered energy](../contracts/published/http-api/energy-registered-ingest/README.md)

Energy statistics appear under **Energy Management** at `/monitor/consumption` with the existing page grant `monitor.energy`. Energy prices remain at `/auxiliary/price` with the existing page grant `auxiliary.price`. The old `/monitor/energy` URL is retired. A deployment still using `monitor.consumption` requires explicit owner review and grant migration. The page grant adds no API permission, meter scope or management access. Keep the configured MySQL server and schema identity. Energy reads and writes do not require changing the profile when an unrelated migration advances the schema. [Retirement specification](../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

## Registered write sources

**Machine endpoints retired.** Stop old deliveries, reconcile outstanding receipts, register observation and energy sources separately, refresh SMA or third-party catalogs and rebuild payloads. Do not replay events across contracts. Existing data and receipts are retained.

1. Follow sections 2–3 to configure areas, metrics, slots and displays.
2. Sign in as admin. Under **Device Status → Configuration → Write source registration**, add `sma-demo-1` with an optional name, and enable it. The table can be filtered by key or name. Drag ordinary column boundaries to resize them. **Reset widths** restores this table's defaults.
3. Send a JSON sample to `POST /api/v1/integration/observations` with the actual offset-bearing `observedAt`. Use the same key for both targets. One request writes one target. The request and response examples are available in the contract vectors.
4. Select the source in the equipment or process page. Latest replaces the full snapshot for each task, so include all areas that should remain visible. History appends samples and leaves gaps for metrics absent from each sample. Query one saved item set using `GET /api/v1/integration/observations/latest`.
5. Disabling stops writes while retaining reads. Deleting hides the source from normal selection and the public API. Admin data management still shows retained rows under a label with the deleted status.

[Registered-source contract and examples](../contracts/published/http-api/observation-write-sources-v1/README.md)

## 1. Prepare the environment and access

Use an isolated test environment on a controlled network. Prepare enabled observation source `sma-demo-1`, energy source `meter-demo` and meter `obs-demo-meter`. Check that the test task and global keys are available.

## 2. Create the heating zone, metrics, and slots

As admin, open **Device Status → Configuration**. In each tab, click **Add**, enter the values, and click **Save**.

1. **Area settings**. In **Metric key**, enter the area key `heatZone1` (`groupKey`). For **Category**, select **Temp Process**. Enter **Chinese name** “加热区 1” and **English name** “Heating Zone 1”, set **Sort order** to `10`, and turn on **Enabled**.
2. **Metrics**. Add both rows below. In **Sampling group**, select Heating Zone 1. **Category** comes from that area. Set **Type** to **Number**, **Unit** to `°C` (optional), and **Decimal places** to `1`.

   | Metric key | Chinese name | English name |
   | --- | --- | --- |
   | `zone1Actual` | 实际温度 | Actual temperature |
   | `zone1Set` | 设定温度 | Set temperature |

3. **Slots**. Add each row below. Type the area key `heatZone1` into **Sampling group**, select the corresponding name from the **Metric key** dropdown, and turn on **Enabled** for each row.

   | Target | Sampling group | Slot | Metric key |
   | --- | --- | --- | --- |
   | Latest (`latest`) | `heatZone1` | 1 | `zone1Actual` |
   | Latest (`latest`) | `heatZone1` | 2 | `zone1Set` |
   | History (`history`) | `heatZone1` | 1 | `zone1Actual` |
   | History (`history`) | `heatZone1` | 2 | `zone1Set` |

Choose a configuration category in the upper card. Use **Add**, filters and the table in the lower card. Slots start with all existing bindings, including latest, history and disabled rows. Select a target, sampling group or keyword, then click **Search**. Click **Reset** to show all again. **Reset widths** only restores the current table's column widths.

Each target and area has its own slots 1–100. Once used, slot bindings and physical meaning, including type and unit, are protected. For a latest-only metric, add just the latest slot. Keep using the same keys in reports after editing display names.

## 3. Configure the card and chart

1. Open **Device Status → Configuration → Cards → Add**. In **Metric key**, enter the card key `heatZone1Card` (`cardKey`). Set **Page** to **Temp Process**, enter **Chinese title** “加热区 1 温度” and **English title** “Heating Zone 1 Temperature”, set **Sort order** to `10`, and turn on **Enabled**. Click **Add metric** twice, select Actual temperature and Set temperature, enable both items, and save. A card supports up to 10 enabled items.
2. Open **Process Monitoring → Configuration → Curves → Add**. In **Metric key**, enter the chart key `heatingTemperature` (`curveGroupKey`). Set **Category** to **Temp Process** (temperature), enter **Chinese title** “加热区温度” and **English title** “Heating Zone Temperatures”, set **Sort order** to `10`, and turn on **Enabled**. Click **Add metric** to add and enable both `°C` numeric metrics. Set **Line style** for each, for example **Solid** for actual temperature and **Dashed** for set temperature, then save. Older configurations display as solid. Use numeric metrics of the same category and unit in one chart. Cards, curves, latest writing, and history retention are configured independently. A history plot needs enabled history slots and incoming samples.

## 4. Discover, submit, and view a sample

Query by target. Check both metrics in `data.definitions` and replace the synthetic timestamp with the actual capture time. For a latest snapshot, use `latest` for both discovery and submission.

```http
GET /api/v1/integration/observations/metric-definitions?sourceKey=sma-demo-1&target=history
```

```http
POST /api/v1/integration/observations
Content-Type: application/json

{"sourceKey":"sma-demo-1","target":"history","taskNo":"000042","observedAt":"2026-11-18T10:15:00+08:00","items":{"heatZone1":{"zone1Actual":810.2,"zone1Set":815.0}}}
```

`GET /api/v1/integration/observations/latest/by-taskno/000042?sourceKey=sma-demo-1&target=history`

Open **Device Status → Temp Process**, select the test source, and choose `000042` from the task dropdown or use **Follow most recent sample**. Click **Search**. The card should show `810.2` for Actual temperature (°C) and `815.0` for Set temperature (°C). Click the clock in a card header to reveal individual sampling times. Missing values display “—”. Booleans retain `true` and `false` as neutral labels. The page refreshes every five seconds by default. **Refresh** repeats the applied query. **Restore defaults** returns to the initial source and follows its latest task. The other card pages are **Production Params**, **Drive Process**, and **Cleaning process**.

Open **Process Monitoring → Temperature Curve**. On first entry, the page finds the latest drawable sample in your authorized sources and loads the eight hours ending at that sample. To look up an older task, enter or select its task number, such as `000042`, and click **Search**. The automatically displayed range does not constrain the lookup. Leave the source on **All authorized sources** or select a specific source. The header shows the result source. A complete Shanghai time range you enter manually takes priority. Clear the range to return to task-based time selection. **Refresh** and **Auto refresh** keep the applied source, task and time after a search. **Restore defaults** follows the latest drawable sample again within your selected source scope. The x-axis uses `observedAt`. If there are no drawable samples, the page explains why and shows no chart. The other curve pages are **Drive monitoring** and **Cleaning monitoring**.

## 5. Add a second area and inspect records

Create another temperature area `heatZone2` with `zone2Actual` (“2 区实际温度” / “Zone 2 actual temperature”) and `zone2Set` (“2 区设定温度” / “Zone 2 set temperature”). Include the zone in each name so you can distinguish the metrics in the dropdowns. Use slots 1 and 2 within that area on each target. Add a second card if needed and add both `°C` metrics to the existing `heatingTemperature` chart. When sending the next full bundle for the same source and task, include both `heatZone1` and `heatZone2` in `items` to keep the latest values you still want displayed. Search again on Temperature Curve, then use **Select areas** for one or more areas or **Select all areas**.

| Admin entry | Filters, display settings, and edits |
| --- | --- |
| **Device Status → Data management** | Filter latest snapshots by equipment, sampling group (enter `heatZone1`), and task number. Use **Metric columns** to choose display columns and order. Open **Details** to inspect the source values and save a remark. |
| **Process Monitoring → Data management → Process samples** | Filter by equipment, sampling group, task number, and optionally the sampling time range. Use **Metric columns** to choose display columns and order. Open **Details** to inspect sample values and save a remark or set **Abnormal** or **Reviewed**. |
| **Energy Management → Data Management** | Search by meter and sampling group. Set **Show column** and **Column order** in **Meter metrics**. Inspect values in the sample table and use **Details** to save a remark or set **Abnormal** or **Reviewed**. |

These controls change display settings and annotations. Raw values have no edit or delete action.

## Registered energy sources

Administrators enable a sender under **Energy Management → Configuration → Write registration**. Set up each meter and its group metrics, then POST one batch for the same actual capture time without a Token. Read the records and statistics from the existing signed-in pages. [Energy batch contract and sample](../contracts/published/http-api/energy-registered-ingest/README.md)

## 6. Configure and submit energy samples

1. Open **Energy Management → Configuration → Meter metrics**. The list starts with all meter metrics you can access. Choose a meter or sampling group, or enter a keyword and click **Search**. Click **Reset** to show all again. Click **Add**, select a specific test meter in the form and enter `electricity` as **Sampling group**. Enter `energyInterval` as **Metric key**, `1` as **Slot**, “时段用电量” and “Interval electricity use” as the names, and `electricityConsumption` as **Physical quantity key**. Select **Interval** (`interval`) for **Measurement mode**, enter `kWh` as **Unit** and `1` for **Decimal places**. Turn on **Enabled** and **Show column**. Set **Column order** to `10` if desired, then save. The continuity and maximum sampling interval rules apply to cumulative readings.
2. Check the meter definition for interval mode. Replace the sample time and interval with real capture times before submitting.

```http
GET /api/v1/integration/energy/consumption/metric-definitions?sourceKey=meter-demo&meterId=obs-demo-meter&groupKey=electricity
```

```http
POST /api/v1/integration/energy/consumption/registered-samples
Content-Type: application/json

{"sourceKey":"meter-demo","target":"energy","observedAt":"2026-11-18T10:15:00+08:00","items":{"electricity":{"obs-demo-meter":{"values":{"energyInterval":2.5},"intervalStartAt":"2026-11-18T10:00:00+08:00","intervalEndAt":"2026-11-18T10:15:00+08:00"}}}}
```

3. In **Energy Management → Energy Stats**, select the meter, `electricity`, and **Interval electricity use**. Set the report range to the actual full interval sent in the example and click **Search**. Complete coverage gives **Period usage 2.5 kWh**. In **Energy Management → Data Management**, check the raw record by meter and group. If an interval leaves a gap, overlaps another interval, or crosses the report boundary, review the incomplete-result reason.

**Cumulative** (`cumulative`) usage is the difference between the opening and closing boundary readings. Confirm the unit, continuity, and meter-change rules, and set a maximum sampling interval. Missing boundaries, unknown continuity, a falling counter, or bad quality leave usage incomplete without a zero substitute. **Interval** usage sums good, non-overlapping increments that cover the entire report window. **Instantaneous** (`instantaneous`) values, such as power in kW, are readings or trends and cannot be summed directly as usage. A bundle containing only cumulative or instantaneous metrics omits the interval fields. Avoid adding cumulative and interval totals for the same consumption.

## 7. Troubleshoot and finish

- **No equipment or meter options.** Check the human read permission, profile registrations and scopes, and whether the service has loaded them. If options appear but there is no data, check enabled metrics, cards or curves, the relevant slots, task, and sampling range. Inspect receipts for `stale`, `no_history_metrics`, or skipped items.
- For 403 check registration in this domain. For 422 review parameters, types and time. For 409 compare payloads at the same instant. For 503 inspect target and receipts. When the result is unknown retry the original payload with the same time. Keep source, time and record IDs and verify ownership and authorization before cleanup.

## Public energy queries

On the controlled internal network, use `GET /api/v1/integration/energy/consumption/latest` for the latest sample per meter and group, or `GET /api/v1/integration/energy/consumption/samples` for history by collection time. Neither GET uses a token. POST on the history path returns 405. [Query parameters, responses, and integration examples](../contracts/published/http-api/energy-public-reads-v1/README.md)

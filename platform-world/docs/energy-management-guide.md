# Energy management guide

[中文](energy-management-guide.zh-CN.md) · [PW documentation index](README.md)

Under **Energy Management**, only administrators can open **Configuration** to define sampling, charts and pricing items or **Data Management** to verify readings submitted through the registered write API. Users with the corresponding page and read grants can inspect charts and usage for authorized meters in **Energy Stats** and consult current and hourly prices in **Energy Price**.

```mermaid
flowchart LR
    A[Sampling groups and meters] --> B[Meter metric definitions]
    B --> C[Registered sender posts a batch]
    C --> D[Samples and write receipt]
    B --> E[Chart binds meter metrics]
    D --> F[Data Management and Energy Stats]
    E --> F
    G[Pricing items] --> H[Hourly prices]
    H --> I[Current prices and history]
```

Business times use Shanghai time. The sample timestamps below include the `+08:00` offset. The meters and readings in this guide are synthetic examples for an approved test environment.

Use synthetic data only in an authorized isolated environment. Shift dates and filters together in Asia/Shanghai. Use past sample times with `+08:00`. Check keys first and replace occupied ones throughout. Records may persist. Submit each event once to one backend. Reconcile uncertain results before further action. Never retry automatically or write via the other backend. Sign in again after switching.

## First electricity meter

1. Have operations confirm observation enablement, energy target and read scope. As admin open Energy Management → Configuration. Using section 1, add and save enabled sampling group `electricity` (电量 / Electricity, order 10), meter `meter-01` (一号表 / Meter 1, include admin and the viewing role) and enabled write source `training-collector`. Check keys and reuse verified entries first.
2. Add meter metric `energyInterval` for that meter and group, label 时段电量 / Interval electricity, free slot 2, quantity `energy`, interval, kWh, one decimal. Enable and show the column at order 10. Check the key and `interval` with section 3 discovery first. Collection requires neither price nor chart.
3. Send one packet to the supplied backend on a trusted network without Bearer. Substitute a finished interval avoiding section 3 timestamps.

```http
POST /api/v1/integration/energy/consumption/registered-samples
Content-Type: application/json

{"sourceKey":"training-collector","target":"energy","taskNo":"GUIDE-A-001","observedAt":"2027-01-20T10:15:00+08:00","items":{"electricity":{"meter-01":{"quality":"good","values":{"energyInterval":2.5},"intervalStartAt":"2027-01-20T10:00:00+08:00","intervalEndAt":"2027-01-20T10:15:00+08:00"}}}}
```

4. Check HTTP 200 and keep `receiptId` and one `recordId`. As admin verify 2.5 in Data Management by meter, group and sampling time. Check energy registration on 403 and meter and enabled metrics on empty discovery. PLC facts and device observations do not populate energy.
5. For the chart overview enable curve group `guidePower` (时段电量 / Interval electricity, order 10), choose this group and add this meter and metric as an enabled solid line. With statistics page, consumption read and meter access query Energy Stats for 10:00–10:15. Expect 2.5 kWh with complete coverage. Check gaps, boundary crossings and overlaps. Never sum instantaneous kW or count interval and cumulative usage twice.
6. Pricing follows section 5 separately. As admin enable price item `electric` (电价 / Electricity, CNY/kWh, order 10). Add `"observedAt":"2027-01-20T10:00:00+08:00"` at the price body root. Move both examples to the same free past Shanghai hour and query that date. If 0.78 applies, manually calculate 2.5 × 0.78 = 1.95 CNY. Matching names do not assign tariffs or generate bills. For missing prices check item status, hour and price read access before calculating. Never assume zero.

Signed-in users need the `monitor.energy` page and consumption read permission for statistics, or `auxiliary.price` and price read permission for pricing. An empty meter role array removes read access for every signed-in role.

## 1. Configure the module

Hover over the help icon beside a field label or focus it with Tab. Help remains available on locked fields in edit dialogs.

### Sampling Groups

| Field | Meaning |
| --- | --- |
| Sampling group key | Stable identifier such as `natural_gas`. Use it as the first key under `items` in a sample request. |
| Chinese and English names | Localized names that identify the group, such as 天然气 and Natural Gas. |
| Sort order | Lower numbers appear earlier in the catalog. |
| Enabled | Allows the group in new configurations. Existing bindings can be kept after disabling the group. |

### Meter management

| Field | Meaning |
| --- | --- |
| Meter ID | Identifies one instrument, for example `natural-gas-01`. In a sample request it goes under the sampling group. |
| Chinese and English names | Appear in meter lists, selectors, and chart legends in each language. |
| Read roles | Roles allowed to read this meter and its energy data. Grant access by job responsibility. Access to a chart requires access to all bound meters, including meters on disabled series. |

### Meter metrics

| Field | Meaning |
| --- | --- |
| Meter | Meter supplying the reading, for example `argon-01`. |
| Sampling group | Group to which this metric belongs, for example `argon`. |
| Metric key | Field name under `values` in the sample request. The meter, group, and metric key identify the definition together and must match exactly. Use `totalVolume` for the cumulative volume example. |
| Slot | Storage position from 1 to 100 within this meter and sampling group. Assign a separate slot to each metric. The slot locks after the first write. |
| Chinese and English names | Metric names in the data tables and selectors, such as 累计氩气用量 and Cumulative Argon Volume. |
| Quantity key | Identifies the measured quantity, such as `energy` for electricity or `volume` for volume. It helps determine which series can share an axis. |
| Measurement mode | Cumulative readings use differences between continuous readings. Interval quantities carry a start and end time. Instantaneous values are point-in-time readings. |
| Unit and decimals | Use the meter’s actual unit, such as `kWh`, `m³`, or `Nm³`. Decimal places control display precision. Enabled series on the same chart need matching units. |
| Enabled | Enables new sample writes for the metric. |
| Column visibility and order | Control whether Data Management shows the metric column and where it appears. Lower order values come first. |
| Continuity and meter-change rules confirmed | Confirm that cumulative readings can be compared and reset or replacement rules are established. Usage calculation checks this setting. |
| Maximum sampling interval (seconds) | Limit the time gap between consecutive samples. A setting of `3600` allows a one-hour gap. Usage is marked incomplete if the gap exceeds this limit. |

### Curve settings

Choose the chart’s sampling group before selecting **Add series**. Switching groups clears the series list.

| Field | Meaning |
| --- | --- |
| Curve group key | Unique stable chart identifier such as `natural-gas-usage`. |
| Chinese and English titles | Localized chart titles. Provide at least one. |
| Sampling group | Limits the metrics available to this chart. Create one chart per group to display separate groups. |
| Series meter and metric | Select the group’s meter and numeric metric for each series. Select the metric again after changing the meter. Enabled series share a quantity and unit. Multi-meter charts also require the same measurement mode. |
| Line style and series enabled | Distinguish series with solid or dashed lines. Enable each series you want to show. Configure at least one enabled series per chart. Move series up or down to arrange the legend. |
| Sort order and chart enabled | Lower order values appear earlier. Enable the chart to show it in the overview. |

[Curve group contract](../../contracts/published/http-api/energy-curve-groups-v2/README.md)

### Write registration

| Field | Meaning |
| --- | --- |
| Source key | Stable sender identifier used as `sourceKey` in the request, for example `training-collector`. |
| Name | Identifies the sender in the registration list, for example Training Collector. |
| Status | Enables registered batch writes from this source. An existing enabled source can be reused. |

### Pricing Items

| Field | Meaning |
| --- | --- |
| Item key | Key under `items` when writing hourly prices, for example `electric`. |
| Unit | Pricing unit, such as `CNY/kWh`. It can be blank. An item with price history cannot change to a different nonempty unit. |
| Chinese and English names | Localized names for the pricing view. Provide at least one. |
| Sort order | Lower numbers place the item earlier in current prices and historical columns. |
| Status | External hourly price writes require an enabled pricing item. |

## 2. Five charts and seven meters

Create and enable the charts and their series in this order. All metrics use cumulative readings. For this example use slot 1 for each meter and group, two decimals for display, confirmed continuity, and a maximum sampling gap of `3600` seconds.

| Order | Chart | Sampling group key | Meter IDs in legend order | Metric key | Quantity key | Unit and line style |
| ---: | --- | --- | --- | --- | --- | --- |
| 0 | Cumulative Electricity / 累计电量 | `electricity` | `meter-01`, `meter-02`, `meter-03` | `totalEnergy` | `energy` | kWh, two solid lines followed by one dashed line |
| 10 | Industrial Water / 工业用水 | `industrial_water` | `water-01` | `totalVolume` | `volume` | m³, solid |
| 20 | Hydrogen Usage / 氢气用量 | `hydrogen` | `hydrogen-01` | `totalVolume` | `volume` | Nm³, solid |
| 30 | Argon Usage / 氩气用量 | `argon` | `argon-01` | `totalVolume` | `volume` | Nm³, solid |
| 40 | Natural Gas Usage / 天然气用量 | `natural_gas` | `natural-gas-01` | `totalVolume` | `volume` | Nm³, solid |

## 3. Write and query readings

First check writable metrics on the controlled network. Use the enabled energy source below and check metric keys and measurement modes in `data.definitions` for each meter and group.

`GET /api/v1/integration/energy/consumption/metric-definitions?sourceKey=training-collector&meterId=meter-01&groupKey=electricity`

From the controlled internal network, submit JSON to `POST /api/v1/integration/energy/consumption/registered-samples`. The registered source must be enabled. This endpoint does not require a Bearer token. Sample writes require `observedAt`. Each batch carries one source’s readings at one capture time and can include several groups and meters. The optional task number enables querying usage by task.

```json
{
  "sourceKey": "training-collector",
  "target": "energy",
  "taskNo": "ENERGY-TRAINING-01",
  "observedAt": "2026-11-30T15:00:00+08:00",
  "items": {
    "electricity": {
      "meter-01": {"quality": "good", "values": {"totalEnergy": 1200}},
      "meter-02": {"quality": "good", "values": {"totalEnergy": 927}},
      "meter-03": {"quality": "good", "values": {"totalEnergy": 553}}
    },
    "industrial_water": {"water-01": {"quality": "good", "values": {"totalVolume": 240}}},
    "hydrogen": {"hydrogen-01": {"quality": "good", "values": {"totalVolume": 640}}},
    "argon": {"argon-01": {"quality": "good", "values": {"totalVolume": 750}}},
    "natural_gas": {"natural-gas-01": {"quality": "good", "values": {"totalVolume": 975}}}
  }
}
```

1. Register `training-collector` or substitute an existing enabled test source. Select a capture time that source has yet to use. Send the first batch and check HTTP 200 and the seven records in the receipt.
2. Copy the request with `observedAt` set to `2026-11-30T15:30:00+08:00`. Update the seven readings in legend order to 1235, 950, 565, 244.50, 648.50, 753.20, and 986.50. Retain the metric keys. Check that this batch also returns seven records.
3. With the statistics page, consumption read permission and access to all meters in the chart, open the chart overview in **Energy Stats**. Leave the time range blank for recent samples or explicitly query `2026-11-30 15:00:00` through `15:30:00` Shanghai time. Open each chart’s status details. Expected period use is 35, 23, and 12 kWh for the three electric meters, 4.50 m³ for water, and 8.50, 3.20, and 11.50 Nm³ for hydrogen, argon, and natural gas. The expected results assume valid boundary readings, confirmed continuity, and gaps within the limit.
4. As admin open **Data Management** to inspect samples and quality by meter, sampling group, and time. The curves plot recorded readings. Period usage follows the configured calculation rules. If an explicit time range is missing boundary readings, a sample fails the quality check, or a sampling gap exceeds the limit, open the details to inspect the incomplete reason.

Replaying the same normalized request for the same source and time returns the original receipt. A request with different contents at a time already used for a successful batch from that source returns 409. Each batch commits as one transaction. A metric validation failure rejects the whole batch. Interval metrics also require `intervalStartAt` and `intervalEndAt`. [Registered write contract](../../contracts/published/http-api/energy-registered-ingest/README.md)

Read from the controlled internal network using queries like the following.

```http
GET /api/v1/integration/energy/consumption/latest?meterId=argon-01&groupKey=argon
GET /api/v1/integration/energy/consumption/samples?meterId=argon-01&groupKey=argon&from=2026-11-30T15%3A00%3A00%2B08%3A00&to=2026-11-30T15%3A30%3A00%2B08%3A00&page=1&pageSize=20
GET /api/v1/integration/energy/consumption/task-usage?taskNo=ENERGY-TRAINING-01&meterId=argon-01&groupKey=argon&metricKey=totalVolume
```

Sample history includes both time boundaries. Task usage checks the range, continuity, and assignment of the samples. A different task or an unassigned sample within that range may yield `task_boundary`. Zero is a valid reading. Use the response contract to interpret empty arrays, missing metrics, and null values. [Public read contract](../../contracts/published/http-api/energy-public-reads-v1/README.md)

## 4. Troubleshoot a registered write with HTTP 422

For `equipment_observation.metric_scope`, open **Configuration → Meter metrics**. Check that the meter is in the current catalog and that the submitted meter ID, sampling group key, and metric key match an enabled definition.

| Stored definition | Request fragment | Result |
| --- | --- | --- |
| `(argon-01, argon, totalVolume)` | `"argon": {"argon-01": {"values": {"totalVolume": 750}}}` | Matches |
| `(argon-01, argon, totalVolume)` | `"argon": {"argon-01": {"values": {"argon-01": 750}}}` | Metric key mismatch rejects the entire batch |

In this example `argon-01` identifies the meter. A previous test saved it as the metric key too. That configuration required requests to use that saved key. If the definition changes, an authorized operator must review historical data and curve bindings, then confirm that the sender is using the current metric key. [Server validation](../backend-python/app/equipment_observation/services/energy_registered_ingest.py)

## 5. Maintain hourly prices

In **Energy Price**, each enabled item shows its own current price and record time. History is grouped by Shanghai hours and can be filtered by day. Readings and pricing items are maintained separately.

Use `POST /api/v1/integration/energy/pricing/hours` to submit only the items you intend to update.

```json
{"items":{"electric":{"price":0.78,"remark":"Synthetic electricity price"}}}
```

A missing or null `observedAt` uses server time for the price write. If supplied, the timestamp must have an offset and cannot be in the future. The last successful write controls each submitted item for that Shanghai hour. Other items in the hour retain their values and record metadata. Use `GET /api/v1/integration/energy/pricing/current` for current prices. Use `GET /api/v1/integration/energy/pricing/hours?date=2026-11-30` for one Shanghai day, or omit `date` for paginated history across all days. The external pricing endpoints require neither a Bearer token nor write registration on the controlled internal network. [Pricing integration contract](../../contracts/published/http-api/energy-pricing-integration-v1/README.md)

For the hourly POST check `data.hourStart` and `data.values.electric.price=0.78`. For the history GET substitute the Shanghai date of that hour, find the row by `data.items[].hourStart` and check its `values.electric.price`. The `electric` key may be absent for hours without that item. For the current GET find `itemKey=electric` in `data[]`. Its `price` is null without an applicable price and 0 for a zero price. Per item, `observedAt` denotes recording time and `updatedAt` saving time. Filling an earlier hour preserves newer current prices.

## 6. Data table responsibilities

| Table | Contents |
| --- | --- |
| `energy_sampling_groups`, `energy_meters` | Sampling group catalog, meter identifiers and names, and meter read roles. |
| `energy_metric_configs` | Meter, group, metric key, and storage-slot mapping with usage rules. |
| `energy_curve_group_configs` | Chart sampling group and presentation settings, with meter and metric bindings in `series`. |
| `energy_write_sources`, `energy_ingest_receipts` | Registered sources and batch write receipts. |
| `energy_consumption_main` | Capture time, quality, and values stored by slot for each sample. |
| `energy_price_items`, `energy_price_hour_meta`, `energy_price_item_hours` | Pricing item catalog, hour-level metadata, and hourly prices per item. |

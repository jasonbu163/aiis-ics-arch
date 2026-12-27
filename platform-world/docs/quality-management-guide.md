# Quality Management

[中文](quality-management-guide.zh-CN.md) · [PW docs](README.md)

Use synthetic data only in an authorized isolated environment. Shift dates and filters together in Asia/Shanghai. Use past sample times with `+08:00`. Check keys first and replace occupied ones throughout. Records may persist. Submit each event once to one backend. Reconcile uncertain results before further action. Never retry automatically or write via the other backend. Sign in again after switching.

## 1. Prepare a thickness check

1. The standard migration starts with empty definitions at revision 1. Use the actual revision returned. On 503 for missing configuration have operations verify initialization before proceeding. As admin open Quality → Local Field Management → Add Field for each row. Enter both labels. Enable each field, list display and manual editing. Turn clearing off. Save and check each row. Verify meaning, type and unit before reusing a key. Reload on conflict so the form uses the current revision. The limit is 100 including disabled fields. Saved keys, types and units are locked. Disable to hide.
2. Quality List requires page and read grants. Admins, supervisors and operators also need `quality.write` for manual writes. Only the task number is required. These fields describe the inspection.

| Order | Key | 中文 / English | Type and unit |
|---|---|---|---|
|10|`testItem`|检验项目 / Test item|string|
|20|`gaugeMm`|实测厚度 / Thickness|number · mm|
|30|`passed`|合格 / Passed|boolean|

## 2. Enter and correct a result

1. Clear creation dates in Quality List and search for `GUIDE-A-001`. If absent choose **New Quality Result**. Enter that number, leave target blank and enter `Thickness`, `1.25` and true. Save and reopen by number. Manual creation returns HTTP 201 with code 200. Duplicate creation returns 409 and preserves the row. Surrounding spaces are removed and the number is uppercased.
2. Edit the existing result to `1.24` and query again. The reporter supplies the verdict. Search Plan and Performance lists for the same number. Both remain `completed` after the worked production example. Compare by number. Quality needs neither record, changes neither status and calculates no verdict.

## 3. Simulate a report

1. Use the trusted network without Bearer. Select Try it out → Execute by path in Swagger UI or send these HTTP requests to the supplied backend. Check the three enabled keys with `GET /api/v1/integration/quality/field-config` and run the GET below before writing. Private Web routes under `/api/v1/quality` require login. For a standalone first write, confirm business error 404 with `quality.not_found` before treating the number as new. Investigate route errors and other failures first.
2. Submit once and repeat the GET.

```http
POST /api/v1/integration/quality/results/upsert
Content-Type: application/json

{"taskNo":"GUIDE-A-001","items":{"testItem":"Thickness","gaugeMm":1.23,"passed":true}}
```

`GET /api/v1/integration/quality/results/by-taskno/GUIDE-A-001`

3. Inspect `data.outcome` and `data.quality`. Expect `updated` after the manual example, `created` on a standalone first write and `unchanged` for identical values. Verify one row at 1.23 mm. Omitted keys retain values. Only nullable fields accept null. Check keys and types on 422. A set target is fixed. Check it on 409. Read back first on 503.

## 4. SPC

1. With SPC page and quality read access, open Quality → SPC Analysis. Choose thickness, subgroup size 5, all grades and dates covering measurement. Run analysis. Inspect raw points before narrowing grade and dates for the control chart.
2. An empty raw list yields a no-data conclusion. A baseline is not a measurement. A subgroup of 5 needs at least 5 points. Ask the data owner to verify the separate `quality_spc_measurements` source. Neither results nor public reporting creates these points. Confirm the environment before querying. TS + Python with `BACKEND_MOCK_ENABLED` may populate an empty table on read. JS + C# reads existing points here. Simulated points provide no evidence of field input.

[Quality API](../../contracts/published/http-api/quality-results-v1/README.md)

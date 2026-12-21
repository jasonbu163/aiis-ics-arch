# External energy pricing v1

[Current source OpenAPI](openapi-pw-api-r2.json). Earlier snapshots remain available for comparison.

[中文](README.zh-CN.md)

These operations are for SMA and third-party callers inside an existing trusted network. All three accept requests without a Bearer token or write-source registration. Restrict access to the trusted network at deployment. The catalog and stored prices are shared with the [authenticated Web pricing API](../energy-pricing-v1/README.md).

| Method and path | Successful `data` |
| --- | --- |
| `POST /api/v1/integration/energy/pricing/hours` | `hourStart`, hour-level `remark`, and `values` for the submitted items |
| `GET /api/v1/integration/energy/pricing/current` | Array of enabled items with each item's current price and metadata |
| `GET /api/v1/integration/energy/pricing/hours` | `items`, `columns`, `total`, `page`, `pageSize` |

Success is HTTP 200 with `code`, `message`, `data`, and a response `timestamp` in Unix milliseconds. `hourStart` is the Shanghai hour start, `observedAt` is the item's record time, and `updatedAt` is the item's save time. These three business times use fixed `+08:00`.

## Record an hourly price

Send `application/json` with a nonempty `items` map from configured, enabled, case-sensitive keys to `{price, remark?}`. Submit only the fields in this contract. Prices may be JSON numbers or decimal strings in the range 0–999999.9999 and may have up to four effective fractional places. Prices are returned as JSON numbers. Omitted or null `observedAt` uses one server clock reading. An explicit ISO date-time requires an offset or `Z` and may include seconds and up to six fractional digits. The server assigns each write to a natural hour in `Asia/Shanghai` and records `integration` as the operator.

A single transaction updates the submitted items in their hour. The last successful write to the same item and hour supplies its price and record metadata. Omitted items keep their values and metadata. Omitting a per-item remark (up to 500 characters) or hour remark (up to 2,000 characters) preserves that remark. Send null or an empty string to clear it. Repeating a request can advance the save time. Invalid input, including a future record time, returns HTTP 422. An unknown or disabled item also returns HTTP 422 with `energy.pricing_item_missing` or `energy.pricing_item_disabled` in `errorCode`. A rejected request leaves the whole batch unapplied.

## Read current prices and hourly history

The current operation sorts enabled items by catalog order and item key. Each row contains `itemKey`, `nameZh`, `nameEn`, `unit`, `price`, `remark`, `observedAt`, `updatedAt`, and `operator`. It picks each item's latest applicable hour as of query time. A correction to an earlier hour appears in history while a later applicable hour still supplies the current price. With no eligible price, the last five fields are null. A zero price is returned as 0. An unset unit is returned as an empty string. For example, an SMA mapping can select `itemKey=electric` in the `data` array and read its `price` and `observedAt`. The Web pricing view shows each item's own record time after loading or refreshing.

Hours are sorted newest first. The optional `date` filters one Shanghai calendar day and accepts a single strict `YYYY-MM-DD` value. An invalid or repeated `date` returns HTTP 422. Omit date for all history. Pagination starts at 1, with `page=1` and `pageSize=24` by default. `pageSize` ranges from 1 to 100. Each row contains `hourStart`, `remark`, and `values` indexed by their original item keys. Each value carries `price`, `remark`, `observedAt`, `updatedAt`, and `operator`. An absent key means the project has no stored value in that hour. The `columns` catalog includes enabled items and disabled items with values in the query range, regardless of pagination.

## Synthetic examples

With `electric` and `industrial_water` enabled and the server clock later than the observations, send the [09:05 electric and water write](examples/write-0905.json), the [09:25 electric update](examples/write-0925.json), and the [10:10 electric write](examples/write-1010.json) in order. Current prices are 0.85 from 10:10 for electricity and 3.60 from 09:05 for water. The 09:00 history row retains water and contains the new electricity price of 0.82. The 10:00 row contains only electricity.

[Previous OpenAPI](openapi.json) · [ARCH-ENERGY-011 r1](../../../../plans/ARCH-ENERGY-011-external-energy-pricing/spec.md)

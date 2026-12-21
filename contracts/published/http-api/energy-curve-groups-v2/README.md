# Energy curve groups v2

[Current source OpenAPI](openapi-pw-api-r2.json). Earlier snapshots remain available for comparison.

[中文](README.zh-CN.md) · [Previous OpenAPI](openapi.json) · [Version 1](../energy-curve-groups-v1/README.md)

Use the existing user Bearer token. Administrators list, create and update groups at `/api/v1/energy/curve-configs-v2`. Users with `energy-consumption-read` list their enabled groups at `/api/v1/energy/consumption/curve-configs-v2`. Both lists optionally filter by `meterId` and order by `sortOrder`, then `curveGroupKey`. The caller must have access to every bound meter, including bindings for disabled series.

A group stores a unique immutable `curveGroupKey`, at least one localized title (`titleZh`, `titleEn`), a sampling `groupKey`, an integer `sortOrder`, its `enabled` flag and an ordered `series` array. Each entry contains `meterId`, `metricKey`, `enabled` and `lineStyle` (`solid` or `dashed`). References within a group are unique by meter and metric. Enable at least one numeric series. Enabled series share quantity and unit. If multiple meters are bound, enabled series also share a measurement mode. A disabled sampling group still supports its existing meter bindings. New meter bindings require an enabled group.

PATCH at `/api/v1/energy/curve-configs-v2/{curveGroupKey}` keeps omitted fields and replaces the complete array when `series` is present. Encode keys as in v1, including its special dot-segment encoding. An empty patch, unknown fields and explicit nulls return 422. Responses use the existing `code`, `message` and `data` envelope, with `errorCode` on errors. The status codes are 401 for missing authentication, 403 for insufficient roles or explicit meter access, 404 for a missing or inaccessible original group, 409 for a duplicate key, 422 for invalid configuration and 503 for unavailable storage or an unknown commit result.

The existing [v1 contract](../energy-curve-groups-v1/README.md) reads and edits groups bound to one meter. All bindings, including single-meter groups, persist in the existing `series` column. Sample and summary reads retain their own endpoints and meter checks.

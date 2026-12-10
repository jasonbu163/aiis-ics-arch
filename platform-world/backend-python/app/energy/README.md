# Energy prices

[中文版本](README.zh-CN.md)

The enabled `energy` module owns price definitions and actual changes by project and hour. See the [public pricing API](../../../../contracts/published/http-api/energy-pricing-v1/README.md) and [ARCH-ENERGY-001 r2](../../../../plans/ARCH-ENERGY-001-configurable-hourly-pricing/spec.md).

[External energy pricing v1](../../../../contracts/published/http-api/energy-pricing-integration-v1/README.md) provides trusted-network hourly writes, current prices and hourly history without Bearer authentication or registration. These operations share storage and transactions with the authenticated Web API and record `integration` as the external operator.

- `energy_price_items` defines project keys, labels, units, ordering and availability. The migration adds the three built-ins. A deployment with no hourly price history starts with empty prices.
- `energy_price_item_hours` stores actual project updates, one exact `DECIMAL(10,4)` amount per project and canonical Shanghai civil hour. An omitted project stays as recorded. Writes hold locks on the submitted items and the hour, and commit once.
- `energy_price_hour_meta` keeps hour identity, shared remarks and same-hour write coordination. Each price row keeps its own timestamps and operator.

All new business timestamps are fixed `+08:00` `DATETIME(6)`. The hour is determined in IANA `Asia/Shanghai` with fold 0, then stored as the corresponding instant at fixed `+08:00`. The event, creation and modification timestamps retain their separate meanings. The date bounds use IANA local midnight before conversion. History dates filter the canonical hour.

## Adopt successor `6d2e8c4a1b70` in an approved window

1. Verify the target schema, MySQL server UUID and predecessor `7cb6e40f3d19`. Check external clients still using `GET /api/v1/energy`, `GET /api/v1/energy/current` or `POST /api/v1/energy`. Direct them to the dynamic pricing API above.
2. Obtain the target change approval, pause all price writers and protect the current data. If local dev historical rows have a separately approved cleanup, use the [001 source evidence and exact plan](../../scripts/energy_price_retirement/README.md) before the source tables are retired.
3. Verify and set `ENERGY_PRICE_RETIRE_EXPECTED_SCHEMA`, `ENERGY_PRICE_RETIRE_EXPECTED_SERVER_UUID` and `ENERGY_PRICE_RETIRE_WRITE_WINDOW=<schema>:<uuid>:7cb6e40f3d19`. Use `uv run alembic upgrade 6d2e8c4a1b70`. This removes the two old source tables, four legacy hour columns and the old index. Every current item and price row is preserved.
4. Reconcile the revision, schema and retained data. Verify pricing and sampling with the candidate service before resuming writes.

If MySQL commits only part of the DDL, keep the maintenance window active and reconcile the retained data and schema. After independent confirmation, resume the same operation with `ENERGY_PRICE_RETIRE_RECOVERY_CONFIRMED=<schema>:<uuid>:7cb6e40f3d19`. The retired data can only be recovered from approved recovery material.

## Adopting the nullable unit revision

In an approved maintenance window, verify the target database and predecessor `6d2e8c4a1b70`. Verify the backup and drain old pricing readers and writers. Apply Alembic revision `32ab7e787d26` and compare the pricing item, hour and detail rows. Activate the verified version before restoring pricing traffic because the previous service requires a non-null database value.

After interruption, confirm the actual column definition, revision and retained rows before retrying. An approved downgrade normalizes NULL units to empty strings through Alembic before restoring NOT NULL and reopening the old service.

## Historical reference for the BE004 append-to-hour conversion

The historical SQL below documents the predecessor conversion. The r2 migration imports the UTC hourly table and leaves the older append archive intact.

```sql
-- OPERATIONAL GATE ONLY. Confirm source/target DB, backups, paused writers, time source.
-- Replace only after confirming original timestamps; mixed or ambiguous sources mean STOP.
SET @legacy_offset = NULL;
SELECT COUNT(*) AS source_rows FROM energy_prices;
SELECT COUNT(*) AS target_rows_must_be_zero FROM energy_price_hours;
CHECKSUM TABLE energy_prices;
-- Any NULL/invalid conversion or target_rows > 0 means STOP / ROLLBACK.
WITH raw_times AS (
  SELECT energy_prices.*,
    CONVERT_TZ(created_at, @legacy_offset, '+00:00') AS event_utc,
    CONVERT_TZ(updated_at, @legacy_offset, '+00:00') AS modified_utc,
    DATE_FORMAT(CONVERT_TZ(created_at, @legacy_offset, 'Asia/Shanghai'),
      '%Y-%m-%d %H:00:00') AS civil_hour
  FROM energy_prices
), guessed AS (
  SELECT *, CONVERT_TZ(civil_hour, 'Asia/Shanghai', '+00:00') AS hour_guess
  FROM raw_times
), normalized AS (
  -- Shanghai's repeated DST hour has two instants. Choose the earliest (fold=0).
  SELECT *, CASE WHEN CONVERT_TZ(hour_guess - INTERVAL 1 HOUR, '+00:00', 'Asia/Shanghai') = civil_hour
    THEN hour_guess - INTERVAL 1 HOUR ELSE hour_guess END AS hour_start
  FROM guessed
)
SELECT COUNT(*) AS rows_seen, COUNT(DISTINCT hour_start) AS hour_groups,
  SUM(event_utc IS NULL OR modified_utc IS NULL OR hour_start IS NULL
      OR YEAR(event_utc) < 1000 OR YEAR(modified_utc) < 1000
      OR CONVERT_TZ(hour_start, '+00:00', 'Asia/Shanghai') <> civil_hour) AS invalid_rows
FROM normalized;
-- Verify timezone data yields fold=0: civil 1991-09-15 01:00 => UTC 1991-09-14 16:00.
-- Conflict groups and selected old ids are local audit artifacts; never commit them.
WITH raw_times AS (
  SELECT energy_prices.*,
    CONVERT_TZ(created_at, @legacy_offset, '+00:00') AS event_utc,
    CONVERT_TZ(updated_at, @legacy_offset, '+00:00') AS modified_utc,
    DATE_FORMAT(CONVERT_TZ(created_at, @legacy_offset, 'Asia/Shanghai'),
      '%Y-%m-%d %H:00:00') AS civil_hour
  FROM energy_prices
), guessed AS (
  SELECT *, CONVERT_TZ(civil_hour, 'Asia/Shanghai', '+00:00') AS hour_guess
  FROM raw_times
), normalized AS (
  -- Shanghai's repeated DST hour has two instants. Choose the earliest (fold=0).
  SELECT *, CASE WHEN CONVERT_TZ(hour_guess - INTERVAL 1 HOUR, '+00:00', 'Asia/Shanghai') = civil_hour
    THEN hour_guess - INTERVAL 1 HOUR ELSE hour_guess END AS hour_start
  FROM guessed
), ranked AS (
  SELECT *, COUNT(*) OVER (PARTITION BY hour_start) AS group_size,
    ROW_NUMBER() OVER (PARTITION BY hour_start ORDER BY created_at DESC, id DESC) AS rn
  FROM normalized
)
SELECT hour_start, id AS selected_old_id, group_size,
  SUM(group_size > 1) OVER () AS conflict_groups
FROM ranked WHERE rn=1 ORDER BY hour_start;
-- Only execute after all gates pass, with all old/new writers paused.
START TRANSACTION;
SELECT COUNT(*) AS target_rows_must_be_zero FROM energy_price_hours;
INSERT INTO energy_price_hours
  (electric_price, hydrogen_price, argon_price, electric_remark, hydrogen_remark,
   argon_remark, remark, operator, observed_at, hour_start, created_at, updated_at)
WITH raw_times AS (
  SELECT energy_prices.*,
    CONVERT_TZ(created_at, @legacy_offset, '+00:00') AS event_utc,
    CONVERT_TZ(updated_at, @legacy_offset, '+00:00') AS modified_utc,
    DATE_FORMAT(CONVERT_TZ(created_at, @legacy_offset, 'Asia/Shanghai'),
      '%Y-%m-%d %H:00:00') AS civil_hour
  FROM energy_prices
), guessed AS (
  SELECT *, CONVERT_TZ(civil_hour, 'Asia/Shanghai', '+00:00') AS hour_guess
  FROM raw_times
), normalized AS (
  -- Shanghai's repeated DST hour has two instants. Choose the earliest (fold=0).
  SELECT *, CASE WHEN CONVERT_TZ(hour_guess - INTERVAL 1 HOUR, '+00:00', 'Asia/Shanghai') = civil_hour
    THEN hour_guess - INTERVAL 1 HOUR ELSE hour_guess END AS hour_start
  FROM guessed
), ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY hour_start ORDER BY created_at DESC, id DESC) AS rn
  FROM normalized
)
SELECT electric_price, hydrogen_price, argon_price, electric_remark, hydrogen_remark,
  argon_remark, remark, operator, event_utc, hour_start, event_utc, modified_utc
FROM ranked WHERE rn=1;
SELECT COUNT(*) AS imported_hours FROM energy_price_hours;
CHECKSUM TABLE energy_prices;
-- Compare counts, whole groups and times with the selected-old-id manifest.
-- COMMIT only after review; default example explicitly rolls back.
ROLLBACK;
```

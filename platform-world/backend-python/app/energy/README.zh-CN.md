# 能源单价

[English](README.md)

启用的 `energy` 模块统一维护单价项目及每项目每小时的实际变更。[公开单价 API](../../../../contracts/published/http-api/energy-pricing-v1/README.zh-CN.md) · [ARCH-ENERGY-001 r2](../../../../plans/ARCH-ENERGY-001-configurable-hourly-pricing/spec.md)

[能源单价外部接口 v1](../../../../contracts/published/http-api/energy-pricing-integration-v1/README.zh-CN.md) 在可信内网提供免 Bearer、免登记的小时写入、现价和小时历史。外部入口与需登录的 Web 单价 API 共用存储和事务，外部操作者记为 `integration`。

- `energy_price_items` 存项目键、名称、单位、排序和启用状态。迁移初始化原三个内置项目。没有旧小时历史的环境从空价格开始。
- `energy_price_item_hours` 以项目和规范上海民用小时为唯一键，金额精度为 `DECIMAL(10,4)`。未提交项目保留原记录。写入锁定涉及的项目和小时，并在一个事务提交。
- `energy_price_hour_meta` 保存小时身份、总备注并提供同小时写入协调。逐项价格保存各自时间和操作人。

新业务时间保存为固定 `+08:00` 的 `DATETIME(6)`。按 IANA `Asia/Shanghai` 及 fold 0 确定小时身份，转换至固定 `+08:00` 后存储。记录、创建和实际修改各自保留事实语义。自然日先计算 IANA 本地零点边界，再转为固定偏移。历史按规范小时筛选。

## 在获批窗口采用后继 `6d2e8c4a1b70`

1. 核对 schema、MySQL 服务器 UUID、前驱 `7cb6e40f3d19) 和旧接口调用方。旧 `GET /api/v1/energy`、`GET /api/v1/energy/current` 与 `POST /api/v1/energy` 的调用方切换到上述动态接口。
2. 取得实际目标批准后暂停单价写入并保护现行数据。如另行批准清理本机 dev 已迁入旧价，在旧源仍可读取时使用[001 证据和精准清理清单](../../scripts/energy_price_retirement/README.zh-CN.md)。
3. 设置 `ENERGY_PRICE_RETIRE_EXPECTED_SCHEMA`、`ENERGY_PRICE_RETIRE_EXPECTED_SERVER_UUID` 和 `ENERGY_PRICE_RETIRE_WRITE_WINDOW=<schema>:<uuid>:7cb6e40f3d19`。执行 `uv run alembic upgrade 6d2e8c4a1b70`。后继只删除两张旧来源表、四个兼容列和旧索引，保留现行项目和价格的所有行。
4. 对账修订、结构和保留数据，核对候选服务的单价和采样，再恢复写入。

MySQL 中断时可能已有部分 DDL 提交。继续保持维护窗口，核对保留数据与实际结构。独立确认中断阶段后可用 `ENERGY_PRICE_RETIRE_RECOVERY_CONFIRMED=<schema>:<uuid>:7cb6e40f3d19` 原操作续行。已清退的数据只能按获批恢复材料处理。

## 在获批窗口采用可空单位

确认目标库身份和前驱 `6d2e8c4a1b70`，完成备份核验后暂停旧版价格读写。通过 Alembic 应用 `32ab7e787d26`，核对留存的项目、小时头及价格明细。现有服务要求数据库单位为非空字段，恢复单价访问前切换到已验证版本。

迁移中断后先对照实际列定义、版本和价格事实，再在同一目标上重跑。经批准降级时，Alembic 先把 NULL 单位归一为空字符串，再恢复 NOT NULL。完成对账后再开启旧版访问。

## BE004 旧追加表归并历史参考

以下 SQL 记录前驱的历史操作。r2 导入 UTC 小时表，保留更早的追加归档。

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

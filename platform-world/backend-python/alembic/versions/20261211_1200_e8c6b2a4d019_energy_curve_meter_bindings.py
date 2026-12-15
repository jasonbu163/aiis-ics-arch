"""ARCH-ENERGY-012 r2：逐条回填曲线表计，核对备份后收敛为唯一存储格式。"""
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile

from alembic import context, op
import sqlalchemy as sa

from common.integration.envelope import identifier as core_identifier

revision = "e8c6b2a4d019"
down_revision = "63ee9a7124d0"
branch_labels = None
depends_on = None

TABLE = "energy_curve_group_configs"
INDEX = "ix_energy_curve_groups_meter"
ENV = "ENERGY_CURVE_MULTI_METER_"
FIELDS = "curve_group_key, title_zh, title_en, group_key, sort_order, enabled"
ROW_FIELDS = ("curve_group_key", "title_zh", "title_en", "group_key", "sort_order", "enabled")
SERIES_FIELDS = {"metricKey", "enabled", "lineStyle"}
METER_TYPE = "VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin"
SYSTEM_SCHEMAS = {"mysql", "sys", "information_schema", "performance_schema"}
BASE_COLUMNS = {
    "curve_group_key": ("varchar(64)", "NO"),
    "title_zh": ("varchar(128)", "NO"),
    "title_en": ("varchar(128)", "NO"),
    "group_key": ("varchar(64)", "NO"),
    "sort_order": ("bigint", "NO"),
    "enabled": ("tinyint(1)", "NO"),
    "series": ("json", "NO"),
}


def _target(direction):
    if context.is_offline_mode():
        raise RuntimeError("energy curve bindings require an inspected online target")
    connection = op.get_bind()
    if connection.dialect.name != "mysql":
        raise RuntimeError("energy curve bindings require MySQL")
    schema, server = connection.execute(sa.text("SELECT DATABASE(), @@server_uuid")).one()
    if (not schema or schema.lower() in SYSTEM_SCHEMAS or not server
            or schema != os.environ.get(ENV + "EXPECTED_SCHEMA")
            or server != os.environ.get(ENV + "EXPECTED_SERVER_UUID")):
        raise RuntimeError("energy curve binding migration target mismatch")
    expected = down_revision if direction == "upgrade" else revision
    if connection.execute(sa.text("SELECT version_num FROM alembic_version")).scalars().all() != [expected]:
        raise RuntimeError("energy curve bindings require the exact source revision")
    if os.environ.get(ENV + "WINDOW_CONFIRMED") != f"{schema}:{server}:{direction}":
        raise RuntimeError("pause every curve configuration reader and writer and confirm the maintenance window")
    value = os.environ.get(ENV + "EVIDENCE_FILE")
    path = Path(value) if value else None
    if path is None or not path.is_absolute() or not path.parent.is_dir() or path.is_symlink():
        raise RuntimeError("set an absolute energy curve evidence file in an existing private directory")
    return connection, path, {"revision": revision, "schema": schema, "serverUuid": server, "direction": direction}


def _phase(connection):
    columns = {}
    meter = None
    for name, kind, nullable, charset, collation, default, extra in connection.execute(sa.text("""
        SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, CHARACTER_SET_NAME, COLLATION_NAME, COLUMN_DEFAULT, EXTRA
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table
    """), {"table": TABLE}):
        if (default is not None or extra or name in {"curve_group_key", "group_key", "meter_id"}
                and (charset, collation) != ("utf8mb4", "utf8mb4_bin")):
            raise RuntimeError(f"unexpected energy curve column definition: {name}")
        if name == "meter_id":
            meter = (kind, nullable)
        else:
            columns[name] = (kind, nullable)
    engine = connection.execute(sa.text("""
        SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table
    """), {"table": TABLE}).scalar_one_or_none()
    indexes = set(connection.execute(sa.text("""
        SELECT INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME, SUB_PART, INDEX_TYPE, COLLATION, IS_VISIBLE
        FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table
    """), {"table": TABLE}))
    primary = ("PRIMARY", 0, 1, "curve_group_key", None, "BTREE", "A", "YES")
    secondary = (INDEX, 1, 1, "meter_id", None, "BTREE", "A", "YES")
    inspector = sa.inspect(connection)
    if (engine != "InnoDB" or columns != BASE_COLUMNS or inspector.get_foreign_keys(TABLE)
            or inspector.get_check_constraints(TABLE)):
        raise RuntimeError("unexpected energy curve configuration table definition")
    phases = {
        (None, frozenset({primary})): "unified",
        (("varchar(64)", "YES"), frozenset({primary})): "restoring",
        (("varchar(64)", "NO"), frozenset({primary, secondary})): "legacy",
    }
    phase = phases.get((meter, frozenset(indexes)))
    if phase is None:
        raise RuntimeError("unexpected energy curve meter column or index state")
    return phase


def _identifier(value, key, field):
    try:
        core_identifier(value, 64)
    except (ValueError, TypeError, UnicodeError) as exc:
        raise RuntimeError(f"invalid {field} in energy curve group {key!r}") from exc


def _rows(connection, phase):
    meter_column = "" if phase == "unified" else ", meter_id"
    rows = connection.execute(sa.text(
        f"SELECT {FIELDS}, series{meter_column} FROM {TABLE} ORDER BY curve_group_key FOR UPDATE"
    )).mappings()
    projections = []
    formats = {}
    for row in rows:
        key = row["curve_group_key"]
        _identifier(key, key, "curve group key")
        _identifier(row["group_key"], key, "group key")
        meter = row.get("meter_id")
        if meter is not None:
            _identifier(meter, key, "meter_id")
        try:
            series = json.loads(row["series"])
        except (ValueError, TypeError) as exc:
            raise RuntimeError(f"invalid series JSON in energy curve group {key!r}") from exc
        if not isinstance(series, list) or not series or not all(isinstance(item, dict) for item in series):
            raise RuntimeError(f"invalid series list in energy curve group {key!r}")
        explicit = "meterId" in series[0]
        expected_fields = SERIES_FIELDS | ({"meterId"} if explicit else set())
        if (not explicit and meter is None or
            any(set(item) != expected_fields or type(item["enabled"]) is not bool
                or item["lineStyle"] not in ("solid", "dashed") for item in series)):
            raise RuntimeError(f"invalid series format in energy curve group {key!r}")
        for item in series:
            _identifier(item["metricKey"], key, "metricKey")
            if explicit:
                _identifier(item["meterId"], key, "meterId")
        names = {item["meterId"] for item in series} if explicit else {meter}
        if len(names) != 1:
            raise RuntimeError(f"energy curve group {key!r} has multiple meters; retain unified structure")
        unique_meter, = names
        if meter is not None and meter != unique_meter:
            raise RuntimeError(f"meter binding mismatch in energy curve group {key!r}")
        old_series = [{field: value for field, value in item.items() if field != "meterId"} for item in series]
        projections.append({**{field: row[field] for field in ROW_FIELDS}, "meter_id": unique_meter, "series": old_series})
        formats[key] = (explicit, meter is not None)
    return projections, formats


def _reconcile(path, identity, rows, *, may_create):
    expected = {**identity, "rowCount": len(rows), "rows": rows}
    if not path.exists():
        if not may_create:
            raise RuntimeError("energy curve retry requires the original durable reconciliation evidence")
        # Write evidence atomically, with no replacement of earlier evidence or partially written files.
        with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as candidate:
            tmp = Path(candidate.name)
            try:
                json.dump(expected, candidate, ensure_ascii=False, indent=2)
                candidate.flush()
                os.fsync(candidate.fileno())
                os.link(tmp, path)
            finally:
                tmp.unlink()
        directory = os.open(path.parent, os.O_DIRECTORY)
        try:
            os.fsync(directory)
        finally:
            os.close(directory)
    actual = json.loads(path.read_text(encoding="utf-8"))
    if actual != expected:
        actual_rows = {item["curve_group_key"]: item for item in actual.get("rows", [])}
        expected_rows = {item["curve_group_key"]: item for item in rows}
        mismatch = sorted(key for key in actual_rows.keys() | expected_rows.keys()
                          if actual_rows.get(key) != expected_rows.get(key))
        raise RuntimeError(f"energy curve evidence mismatch; group keys: {mismatch!r}")


def _verify(connection, phase, original, expected_format):
    if _phase(connection) != phase:
        raise RuntimeError("unexpected energy curve structure after operation")
    rows, formats = _rows(connection, phase)
    if rows != original or any(value != expected_format for value in formats.values()):
        raise RuntimeError("energy curve read-back does not match the preimage")


def upgrade():
    db, path, identity = _target("upgrade")
    phase = _phase(db)
    if phase not in {"legacy", "unified"}:
        raise RuntimeError("unexpected partial upgrade structure")
    original, formats = _rows(db, phase)
    _reconcile(path, identity, original, may_create=phase == "legacy" and not any(
        explicit for explicit, _ in formats.values()
    ))
    if phase == "legacy":
        for row in original:
            if formats[row["curve_group_key"]][0]:
                continue
            series = [{**item, "meterId": row["meter_id"]} for item in row["series"]]
            db.execute(sa.text(f"UPDATE {TABLE} SET series = :series WHERE curve_group_key = :key"),
                       {"series": json.dumps(series, ensure_ascii=False), "key": row["curve_group_key"]})
        _verify(db, phase, original, (True, True))
        # Alembic 提交已核对的回填，并为后续 revision 更新恢复事务。
        with context.get_context().autocommit_block():
            op.execute(f"ALTER TABLE {TABLE} DROP INDEX {INDEX}, DROP COLUMN meter_id")
    _verify(db, "unified", original, (True, False))


def downgrade():
    db, path, identity = _target("downgrade")
    phase = _phase(db)
    # This read rejects a multi-meter binding, including disabled groups/series, before any DDL or DML.
    original, formats = _rows(db, phase)
    if phase == "restoring" and (len(set(formats.values())) > 1
                                or any(explicit == has_meter for explicit, has_meter in formats.values())):
        raise RuntimeError("invalid partial energy curve rollback data")
    _reconcile(path, identity, original, may_create=phase == "unified")
    if phase == "legacy":
        _verify(db, "legacy", original, (False, True))
        return
    if phase == "unified":
        op.execute(f"ALTER TABLE {TABLE} ADD COLUMN meter_id {METER_TYPE} NULL AFTER title_en")
    for row in original:
        if not formats[row["curve_group_key"]][0]:
            continue
        db.execute(sa.text(f"UPDATE {TABLE} SET meter_id = :meter, series = :series WHERE curve_group_key = :key"),
                   {"meter": row["meter_id"], "series": json.dumps(row["series"], ensure_ascii=False),
                    "key": row["curve_group_key"]})
    _verify(db, "restoring", original, (False, True))
    with context.get_context().autocommit_block():
        op.execute(f"ALTER TABLE {TABLE} MODIFY COLUMN meter_id {METER_TYPE} NOT NULL, ADD INDEX {INDEX} (meter_id)")
    _verify(db, "legacy", original, (False, True))

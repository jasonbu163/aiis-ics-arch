"""清退旧三价来源和小时兼容字段，保留现行价格事实及项目。"""
from common.mysql_compat import mysql_supported
import hashlib
import os

from alembic import context, op
from sqlalchemy import inspect, text


revision = "6d2e8c4a1b70"
down_revision = "7cb6e40f3d19"
branch_labels = None
depends_on = None

OLD_TABLES = frozenset({"energy_price_hours", "energy_prices"})
PRICE_TABLES = frozenset({"energy_price_items", "energy_price_item_hours", "energy_price_hour_meta"})
HOUR = "energy_price_hour_meta"
HOUR_COLUMNS = frozenset({"id", "hour_start", "remark", "updated_at"})
OLD_COLUMNS = frozenset({"has_builtin", "observed_at", "operator", "created_at"})
OLD_INDEX = "ix_energy_price_hour_meta_observed_at_id"


def upgrade():
    if context.is_offline_mode():
        raise RuntimeError("energy price retirement requires the confirmed online MySQL target")
    db = op.get_bind()
    if db.dialect.name != "mysql":
        raise RuntimeError("energy price retirement requires MySQL 8 (>= 8.0.17)")
    version, server, schema = db.execute(text("SELECT VERSION(), @@server_uuid, DATABASE()")).one()
    if (not mysql_supported(version) or not schema or schema.lower() in {"mysql", "sys", "information_schema", "performance_schema"}
            or schema != os.getenv("ENERGY_PRICE_RETIRE_EXPECTED_SCHEMA")
            or server != os.getenv("ENERGY_PRICE_RETIRE_EXPECTED_SERVER_UUID")
            or os.getenv("ENERGY_PRICE_RETIRE_WRITE_WINDOW") != f"{schema}:{server}:{down_revision}"):
        raise RuntimeError("energy price retirement target or stopped-write window mismatch")
    if db.execute(text("SELECT version_num FROM alembic_version")).scalars().all() != [down_revision]:
        raise RuntimeError("energy price retirement requires the exact predecessor")
    lock = "energy_price_retire_" + hashlib.sha256(schema.encode()).hexdigest()[:40]
    if db.scalar(text("SELECT GET_LOCK(:name, 0)"), {"name": lock}) != 1:
        raise RuntimeError("energy price retirement maintenance is already running")

    inspector = inspect(db)
    tables = set(inspector.get_table_names())
    old = tables & OLD_TABLES
    columns = {row["name"] for row in inspector.get_columns(HOUR)} if HOUR in tables else set()
    has_old_index = OLD_INDEX in {row["name"] for row in inspector.get_indexes(HOUR)} if HOUR in tables else False
    before = columns == HOUR_COLUMNS | OLD_COLUMNS and has_old_index and old == OLD_TABLES
    altered = columns == HOUR_COLUMNS and not has_old_index and old == OLD_TABLES
    dropped = columns == HOUR_COLUMNS and not has_old_index and not old
    if not PRICE_TABLES <= tables or not (before or altered or dropped):
        raise RuntimeError("unexpected legacy energy price retirement schema stage")
    if any(inspector.get_table_options(name).get("mysql_engine") != "InnoDB" for name in PRICE_TABLES | old):
        raise RuntimeError("energy price retirement requires InnoDB price tables")
    if not before and os.getenv("ENERGY_PRICE_RETIRE_RECOVERY_CONFIRMED") != f"{schema}:{server}:{down_revision}":
        raise RuntimeError("review the interrupted DDL and protected rows before retrying")

    db.execute(text("SET SESSION lock_wait_timeout = 5"))
    # Keep the retained fields, unique hour key and child FKs in place. Each
    # statement is atomic MySQL DDL. A process interruption can leave either stage.
    if before:
        op.execute(
            "ALTER TABLE energy_price_hour_meta "
            "DROP INDEX ix_energy_price_hour_meta_observed_at_id, "
            "DROP COLUMN has_builtin, DROP COLUMN observed_at, "
            "DROP COLUMN operator, DROP COLUMN created_at"
        )
    if old:
        op.execute("DROP TABLE energy_price_hours, energy_prices")


def downgrade():
    raise RuntimeError("energy price retirement is irreversible; use the approved recovery material")

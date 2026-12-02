"""ARCH-ENERGY-009：建立采样组目录并回填现有精确组键。"""
import os

import sqlalchemy as sa
from alembic import context, op
from sqlalchemy.dialects.mysql import VARCHAR

from common.integration.envelope import identifier


revision = "2acfa1b798e4"
down_revision = "b5a134be681f"
branch_labels = None
depends_on = None

TABLE = "energy_sampling_groups"
SOURCES = ("energy_metric_configs", "energy_consumption_main", "energy_curve_group_configs")
KEY_LAYOUT = ("varchar(64)", "utf8mb4", "utf8mb4_bin", "NO", None, "")


def _columns(db, table):
    return {
        name: tuple(row)
        for name, *row in db.execute(sa.text("""
            SELECT COLUMN_NAME, COLUMN_TYPE, CHARACTER_SET_NAME, COLLATION_NAME,
                   IS_NULLABLE, COLUMN_DEFAULT, EXTRA
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table
        """), {"table": table})
    }


def _target():
    if context.is_offline_mode():
        raise RuntimeError("energy sampling groups require online MySQL")
    db = op.get_bind()
    if db.dialect.name != "mysql":
        raise RuntimeError("energy sampling groups require MySQL")
    schema, uuid = db.execute(sa.text("SELECT DATABASE(), @@server_uuid")).one()
    expected_uuid = os.environ.get("ENERGY_SAMPLING_GROUP_EXPECTED_SERVER_UUID")
    if (not schema or schema.lower() in {"mysql", "sys", "information_schema", "performance_schema"}
            or schema != os.environ.get("ENERGY_SAMPLING_GROUP_EXPECTED_SCHEMA")
            or not expected_uuid or str(uuid).lower() != expected_uuid.lower()):
        raise RuntimeError("energy sampling group target mismatch")
    if op.get_context().get_current_heads() != (down_revision,):
        raise RuntimeError("energy sampling group revision mismatch")
    return db


def _verified_keys(db, inspector):
    keys = set()
    for table in SOURCES:
        if (_columns(db, table).get("group_key") != KEY_LAYOUT
                or inspector.get_table_options(table).get("mysql_engine") != "InnoDB"):
            raise RuntimeError("unexpected energy sampling group predecessor layout")
        # 按字节去重，避免 PAD SPACE 排序规则掩盖末尾空白。
        query = sa.text(f"SELECT DISTINCT CAST(group_key AS BINARY) FROM {table}")
        for value in db.execute(query).scalars():
            try:
                keys.add(identifier(bytes(value).decode("utf-8"), 64))
            except (TypeError, ValueError) as exc:
                raise RuntimeError("invalid legacy energy sampling group key") from exc
    return keys


def _existing_keys(db, inspector, keys):
    options = inspector.get_table_options(TABLE)
    collation = db.execute(sa.text("""
        SELECT TABLE_COLLATION FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table AND TABLE_TYPE = 'BASE TABLE'
    """), {"table": TABLE}).scalar_one_or_none()
    expected = {
        "group_key": KEY_LAYOUT,
        "name_zh": ("varchar(128)", "utf8mb4", collation, "NO", None, ""),
        "name_en": ("varchar(128)", "utf8mb4", collation, "NO", None, ""),
        "sort_order": ("bigint", None, None, "NO", "0", ""),
        "enabled": ("tinyint(1)", None, None, "NO", "1", ""),
    }
    if (not collation or not collation.startswith("utf8mb4_")
            or _columns(db, TABLE) != expected or options.get("mysql_engine") != "InnoDB"
            or inspector.get_pk_constraint(TABLE).get("constrained_columns") != ["group_key"]
            or inspector.get_indexes(TABLE) or inspector.get_foreign_keys(TABLE)
            or inspector.get_check_constraints(TABLE)):
        raise RuntimeError("unexpected energy sampling group table layout")
    existing = set()
    for key, zh, en, order, enabled in db.execute(sa.text(
            f"SELECT group_key, name_zh, name_en, sort_order, enabled FROM {TABLE}")):
        if (key not in keys or not zh.strip() or not en.strip() or zh != zh.strip() or en != en.strip()
                or not -9007199254740991 <= order <= 9007199254740991 or enabled not in (0, 1)):
            raise RuntimeError("unexplained energy sampling group row")
        existing.add(key)
    return existing


def upgrade():
    db = _target()
    inspector = sa.inspect(db)
    keys = _verified_keys(db, inspector)
    if inspector.has_table(TABLE):
        existing = _existing_keys(db, inspector, keys)
    else:
        existing = set()
        op.create_table(
            TABLE,
            sa.Column("group_key", VARCHAR(64, charset="utf8mb4", collation="utf8mb4_bin"), primary_key=True),
            sa.Column("name_zh", sa.String(128), nullable=False),
            sa.Column("name_en", sa.String(128), nullable=False),
            sa.Column("sort_order", sa.BigInteger(), nullable=False, server_default=sa.text("0")),
            sa.Column("enabled", sa.Boolean(), nullable=False, server_default=sa.text("1")),
            mysql_engine="InnoDB", mysql_charset="utf8mb4",
        )
    to_insert = [{"key": key} for key in sorted(keys - existing)]
    if to_insert:
        db.execute(sa.text(f"INSERT INTO {TABLE} (group_key, name_zh, name_en) VALUES (:key, :key, :key)"), to_insert)


def downgrade():
    raise RuntimeError("retain energy sampling groups when rolling back application code")

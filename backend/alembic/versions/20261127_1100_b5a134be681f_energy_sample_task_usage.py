"""能耗样本增加可空任务归属与任务索引，保留历史事实和回执。"""
import os

from alembic import context, op
from sqlalchemy import text


revision = "b5a134be681f"
down_revision = "32ab7e787d26"
branch_labels = None
depends_on = None

_TABLE = "energy_consumption_main"
_INDEX = "ix_energy_sample_task_meter_time"
_COLUMNS = ("task_no", "meter_id", "group_key", "observed_at", "id")


def _layout(expected_revision):
    if context.is_offline_mode():
        raise RuntimeError("energy sample task usage requires online MySQL")
    db = op.get_bind()
    if db.dialect.name != "mysql":
        raise RuntimeError("energy sample task usage requires MySQL")
    schema = os.environ.get("ENERGY_TASK_USAGE_EXPECTED_SCHEMA")
    server = os.environ.get("ENERGY_TASK_USAGE_EXPECTED_SERVER_UUID")
    actual_schema, actual_server = db.execute(text("SELECT DATABASE(), @@server_uuid")).one()
    if not schema or not server or (schema, server.lower()) != (actual_schema, str(actual_server).lower()):
        raise RuntimeError("energy sample task usage target identity mismatch")
    if op.get_context().get_current_heads() != (expected_revision,):
        raise RuntimeError("energy sample task usage revision mismatch")

    column = db.execute(text("""
        SELECT COLUMN_TYPE, COLLATION_NAME, IS_NULLABLE, COLUMN_DEFAULT, EXTRA
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table AND COLUMN_NAME = 'task_no'
    """), {"table": _TABLE}).one_or_none()
    index = db.execute(text("""
        SELECT COLUMN_NAME, NON_UNIQUE, SUB_PART, COLLATION, IS_VISIBLE, INDEX_TYPE
        FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table AND INDEX_NAME = :index
        ORDER BY SEQ_IN_INDEX
    """), {"table": _TABLE, "index": _INDEX}).all()
    if column is not None and column != ("varchar(50)", "utf8mb4_bin", "YES", None, ""):
        raise RuntimeError("unexpected energy sample task column definition")
    if index and (column is None or index != [(key, 1, None, "A", "YES", "BTREE") for key in _COLUMNS]):
        raise RuntimeError("unexpected energy sample task index definition")
    return db, column is not None, bool(index)


def upgrade():
    _, has_column, has_index = _layout(down_revision)
    if not has_column:
        op.execute(f"ALTER TABLE {_TABLE} ADD COLUMN task_no VARCHAR(50) COLLATE utf8mb4_bin NULL")
    if not has_index:
        op.create_index(_INDEX, _TABLE, list(_COLUMNS))


def downgrade():
    db, has_column, has_index = _layout(revision)
    if not has_column:
        return
    # 持有写锁至结构切换，以免在非空检查与 DROP 之间写入任务号。
    db.execute(text(f"LOCK TABLES {_TABLE} WRITE"))
    try:
        if db.execute(text(f"SELECT 1 FROM {_TABLE} WHERE task_no IS NOT NULL LIMIT 1")).first():
            raise RuntimeError("energy sample task usage downgrade would discard assigned samples")
        drop_index = f"DROP INDEX {_INDEX}, " if has_index else ""
        db.execute(text(f"ALTER TABLE {_TABLE} {drop_index}DROP COLUMN task_no"))
    finally:
        db.execute(text("UNLOCK TABLES"))

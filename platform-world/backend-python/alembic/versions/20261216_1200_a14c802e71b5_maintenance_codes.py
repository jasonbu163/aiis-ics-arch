"""新增维保产线和任务号，历史记录保持空值。"""
from alembic import op
import sqlalchemy as sa

revision = "a14c802e71b5"
down_revision = "b3a950e71c24"
branch_labels = None
depends_on = None

TABLES = ("stop_records", "fault_logs", "maintenance_logs")


def columns(table):
    if table != "stop_records":
        yield "line_code", 64
    yield "task_no", 50


def upgrade():
    db = op.get_bind()
    definitions = sa.table("maintenance_field_definitions", sa.column("field_key"))
    keys = ("taskNo", "task_no", "lineCode", "line_code")
    if db.scalar(sa.select(definitions.c.field_key).where(definitions.c.field_key.in_(keys)).limit(1)):
        raise RuntimeError("Maintenance business code conflicts with a custom field definition")
    for name in TABLES:
        records = sa.table(name, sa.column("custom_values", sa.JSON))
        for values in db.scalars(sa.select(records.c.custom_values).where(records.c.custom_values.is_not(None))):
            if values and any(key in values for key in keys):
                raise RuntimeError(f"Conflicting custom business code in {name}")
    for name in TABLES:
        for key, length in columns(name):
            op.add_column(name, sa.Column(key, sa.String(length), nullable=True))
            op.create_index(f"ix_{name}_{key}", name, [key])


def downgrade():
    for name in reversed(TABLES):
        for key, _ in columns(name):
            op.drop_index(f"ix_{name}_{key}", table_name=name)
            op.drop_column(name, key)

"""新增维保记录扩展字段、故障日志及字段定义，保留已有记录。"""
from alembic import op
import sqlalchemy as sa


revision = "63ee9a7124d0"
down_revision = "2acfa1b798e4"
branch_labels = None
depends_on = None


def upgrade():
    for table in ("stop_records", "maintenance_logs"):
        op.add_column(table, sa.Column("source", sa.String(64), nullable=True))
        op.add_column(table, sa.Column("custom_values", sa.JSON(), nullable=True))
    op.add_column("stop_records", sa.Column("line_code", sa.String(64), nullable=True))

    sqlite = op.get_context().dialect.name == "sqlite"
    moment = sa.String(40) if sqlite else sa.DateTime()
    now = sa.text("(strftime('%Y-%m-%dT%H:%M:%f', 'now', '+8 hours') || '+08:00')") if sqlite else sa.func.current_timestamp()
    op.create_table(
        "fault_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("equipment_code", sa.String(64), nullable=False),
        sa.Column("fault_name", sa.String(255), nullable=False),
        sa.Column("fault_code", sa.String(64)),
        sa.Column("occurred_at", moment, nullable=False),
        sa.Column("recovered_at", moment),
        sa.Column("status", sa.String(20), nullable=False, server_default="open"),
        sa.Column("source", sa.String(64)),
        sa.Column("custom_values", sa.JSON()),
        sa.Column("created_at", moment, nullable=False, server_default=now),
        sa.Column("updated_at", moment, server_default=now),
    )
    op.create_index("ix_fault_logs_id", "fault_logs", ["id"])
    op.create_table(
        "maintenance_field_definitions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("record_type", sa.String(32), nullable=False),
        sa.Column("field_key", sa.String(64, collation="utf8mb4_bin") if not sqlite else sa.String(64), nullable=False),
        sa.Column("label_zh", sa.String(120), nullable=False),
        sa.Column("label_en", sa.String(120), nullable=False),
        sa.Column("value_type", sa.String(16), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False),
        sa.Column("required", sa.Boolean(), nullable=False),
        sa.Column("show_in_list", sa.Boolean(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("editable_on_web", sa.Boolean(), nullable=False),
        sa.Column("writable_via_api", sa.Boolean(), nullable=False),
        sa.UniqueConstraint("record_type", "field_key", name="uq_maintenance_field_key"),
    )
    op.create_index("ix_maintenance_field_definitions_id", "maintenance_field_definitions", ["id"])


def downgrade():
    raise RuntimeError("Maintenance records are retained during application rollback")

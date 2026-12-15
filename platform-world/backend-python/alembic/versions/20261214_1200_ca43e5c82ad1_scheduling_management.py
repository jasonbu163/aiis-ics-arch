"""新建六张排班表并初始化工作内容字段，原表保留。"""
from datetime import datetime
from zoneinfo import ZoneInfo

from alembic import op
import sqlalchemy as sa


revision = "ca43e5c82ad1"
down_revision = "e8c6b2a4d019"
branch_labels = None
depends_on = None


def upgrade():
    dialect = op.get_context().dialect.name
    moment = sa.String(40) if dialect == "sqlite" else sa.DateTime()

    def audit_date_columns():
        return sa.Column("created_at", moment), sa.Column("updated_at", moment)

    def binary_key(length):
        return sa.String(length, collation="utf8mb4_bin" if dialect == "mysql" else None)

    def create(name, *columns):
        op.create_table(name, sa.Column("id", sa.Integer(), primary_key=True), *columns)
        op.create_index(f"ix_{name}_id", name, ["id"])

    create(
        "scheduling_versions",
        sa.Column("version_code", sa.String(50), nullable=False, unique=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("effective_from", sa.Date()),
        sa.Column("disabled_from", sa.Date()),
        sa.Column("cancelled_before_effective", sa.Boolean(), nullable=False),
        sa.Column(
            "publication_day", sa.Date(),
            sa.Computed("CASE WHEN cancelled_before_effective THEN NULL ELSE effective_from END", persisted=True),
            unique=True,
        ),
        sa.Column("remark", sa.String(500)),
        *audit_date_columns(),
    )
    create(
        "scheduling_shifts",
        sa.Column("version_id", sa.Integer(), sa.ForeignKey("scheduling_versions.id"), nullable=False),
        sa.Column("shift_code", binary_key(50), nullable=False),
        sa.Column("shift_name", sa.String(100), nullable=False),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column("end_day_offset", sa.SmallInteger(), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        *audit_date_columns(),
        sa.UniqueConstraint("version_id", "shift_code", name="uq_scheduling_shift_code"),
        sa.CheckConstraint("end_day_offset IN (0, 1)", name="ck_scheduling_shift_offset"),
    )
    create(
        "scheduling_teams",
        sa.Column("team_name", sa.String(50), nullable=False, unique=True),
        sa.Column("leader", sa.String(50)),
        sa.Column("members", sa.Integer(), nullable=False),
        sa.Column("phone", sa.String(20)),
        sa.Column("status", sa.String(20), nullable=False),
        *audit_date_columns(),
    )
    create(
        "scheduling_fields",
        sa.Column("field_key", binary_key(64), nullable=False, unique=True),
        sa.Column("label_zh", sa.String(120), nullable=False),
        sa.Column("label_en", sa.String(120), nullable=False),
        sa.Column("value_type", sa.String(20), nullable=False),
        sa.Column("value_scope", sa.String(20), nullable=False),
        sa.Column("multiline", sa.Boolean(), nullable=False),
        sa.Column("required", sa.Boolean(), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False),
        sa.Column("show_in_list", sa.Boolean(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        *audit_date_columns(),
    )
    create(
        "scheduling_main",
        sa.Column("schedule_date", sa.Date(), nullable=False),
        sa.Column("version_id", sa.Integer(), sa.ForeignKey("scheduling_versions.id")),
        sa.Column("source", binary_key(64), nullable=False),
        sa.Column("external_ref", binary_key(128)),
        sa.Column("request_hash", sa.String(64)),
        sa.Column("legacy_shift_id", sa.Integer(), unique=True),
        sa.Column("items", sa.JSON(), nullable=False),
        sa.Column("remark", sa.String(500)),
        sa.Column("created_by", sa.Integer()),
        sa.Column("updated_by", sa.Integer()),
        *audit_date_columns(),
        sa.UniqueConstraint("source", "external_ref", name="uq_scheduling_external_ref"),
    )
    create(
        "scheduling_assignments",
        sa.Column("scheduling_main_id", sa.Integer(), sa.ForeignKey("scheduling_main.id"), nullable=False),
        sa.Column("shift_id", sa.Integer(), sa.ForeignKey("scheduling_shifts.id")),
        sa.Column("team_id", sa.Integer(), sa.ForeignKey("scheduling_teams.id")),
        sa.Column("shift_code", binary_key(50), nullable=False),
        sa.Column("shift_name", sa.String(100), nullable=False),
        sa.Column("team_name", sa.String(50)),
        sa.Column("leader", sa.String(50)),
        sa.Column("members", sa.Text()),
        sa.Column("starts_at", moment),
        sa.Column("ends_at", moment),
        sa.Column("items", sa.JSON(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.UniqueConstraint("scheduling_main_id", "shift_code", name="uq_scheduling_assignment_shift"),
    )
    op.create_index("ix_scheduling_main_day_id", "scheduling_main", ["schedule_date", "id"])
    op.create_index("ix_scheduling_main_version_id", "scheduling_main", ["version_id"])
    op.create_index("ix_scheduling_assignment_window", "scheduling_assignments", ["starts_at", "ends_at"])
    for field in ("scheduling_main_id", "shift_id", "team_id"):
        op.create_index(f"ix_scheduling_assignments_{field}", "scheduling_assignments", [field])

    now = datetime.now(ZoneInfo("Asia/Shanghai"))
    now = now.isoformat(timespec="microseconds") if dialect == "sqlite" else now.replace(tzinfo=None)
    fields = sa.table(
        "scheduling_fields",
        *[sa.column(key) for key in (
            "field_key", "label_zh", "label_en", "value_type", "value_scope",
            "multiline", "required", "enabled", "show_in_list", "sort_order", "created_at", "updated_at",
        )],
    )
    op.bulk_insert(fields, [{
        "field_key": "workContent", "label_zh": "工作内容", "label_en": "Work content",
        "value_type": "string", "value_scope": "shift", "multiline": True,
        "required": False, "enabled": True, "show_in_list": True, "sort_order": 0,
        "created_at": now, "updated_at": now,
    }])


def downgrade():
    raise RuntimeError("Keep Scheduling data during application rollback. See Scheduling cutover documentation.")

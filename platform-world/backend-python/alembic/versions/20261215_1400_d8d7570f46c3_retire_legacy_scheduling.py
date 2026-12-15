"""退役三张旧排班表。迁移前核对目标身份、旧数据与可见依赖。"""
import re

from alembic import context, op
import sqlalchemy as sa

revision = "d8d7570f46c3"
down_revision = "ca43e5c82ad1"
branch_labels = None
depends_on = None

LEGACY = {
    "shifts": "id team_id date day_leader night_leader day_members night_members remark created_at",
    "shift_teams": "id team_name leader members phone status created_at updated_at",
    "shift_rules": "id name shift_mode cycle_name day_shift_start day_shift_end middle_shift_start middle_shift_end night_shift_start night_shift_end status created_at updated_at",
}
TABLE_REFERENCE = re.compile(r"\b(?:shifts|shift_teams|shift_rules)\b", re.IGNORECASE)


def upgrade():
    if context.is_offline_mode():
        raise RuntimeError("Legacy Scheduling retirement requires an online MySQL preflight")
    bind = op.get_bind()
    if bind.dialect.name != "mysql":
        raise RuntimeError("Legacy Scheduling retirement requires MySQL")
    options = context.get_x_argument(as_dictionary=True)
    schema, server_uuid = bind.exec_driver_sql("SELECT DATABASE(), @@server_uuid").one()
    if options.get("scheduling_retire_target") != f"{schema}:{server_uuid}":
        raise RuntimeError("Legacy Scheduling retirement target does not match")
    if bind.exec_driver_sql("SELECT version_num FROM alembic_version").scalars().all() != [down_revision]:
        raise RuntimeError("Legacy Scheduling retirement requires the exact predecessor revision")

    inspector = sa.inspect(bind)
    if not set(LEGACY) <= set(inspector.get_table_names()):
        raise RuntimeError("Legacy Scheduling tables are missing or partially retired")
    for name, columns in LEGACY.items():
        if ({column["name"] for column in inspector.get_columns(name)} != set(columns.split())
                or inspector.get_pk_constraint(name)["constrained_columns"] != ["id"]):
            raise RuntimeError(f"Unexpected legacy Scheduling table structure: {name}")
    foreign_keys = bind.execute(sa.text("""
        SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_SCHEMA,
               REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE (REFERENCED_TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IN ('shifts', 'shift_teams', 'shift_rules'))
           OR (TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('shifts', 'shift_teams', 'shift_rules')
               AND REFERENCED_TABLE_NAME IS NOT NULL)
    """)).all()
    if foreign_keys != [(schema, "shifts", "team_id", schema, "shift_teams", "id")]:
        raise RuntimeError("Unexpected foreign key dependency for legacy Scheduling")
    definitions = bind.exec_driver_sql("""
        SELECT VIEW_DEFINITION FROM information_schema.VIEWS WHERE TABLE_SCHEMA = DATABASE()
        UNION ALL SELECT ROUTINE_DEFINITION FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE()
        UNION ALL SELECT EVENT_DEFINITION FROM information_schema.EVENTS WHERE EVENT_SCHEMA = DATABASE()
        UNION ALL SELECT CASE WHEN EVENT_OBJECT_TABLE IN ('shifts', 'shift_teams', 'shift_rules')
                              THEN EVENT_OBJECT_TABLE ELSE ACTION_STATEMENT END
                  FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = DATABASE()
    """).scalars()
    if any(definition is None or TABLE_REFERENCE.search(definition) for definition in definitions):
        raise RuntimeError("Unresolved view, routine, event, or trigger dependency for legacy Scheduling")
    counts = {name: bind.exec_driver_sql(f"SELECT COUNT(*) FROM `{name}`").scalar_one() for name in LEGACY}
    if any(counts.values()) and options.get("scheduling_retire_rows") != "delete":
        raise RuntimeError("Nonempty legacy Scheduling tables require explicit row removal")
    bind.exec_driver_sql("DROP TABLE `shifts`, `shift_teams`, `shift_rules`")


def downgrade():
    raise RuntimeError("Legacy Scheduling retirement cannot restore deleted data")

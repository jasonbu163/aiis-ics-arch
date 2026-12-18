"""保养日志按设备编码登记，保留历史 ID，解除物理外键。"""
from alembic import op
import sqlalchemy as sa

revision = "f68a51bd2390"
down_revision = "a14c802e71b5"
branch_labels = None
depends_on = None

TABLE = "maintenance_logs"
INDEX = "ix_maintenance_logs_equipment_code"


FK = "fk_maintenance_logs_maintenance_id"
NAMING = {"fk": "fk_%(table_name)s_%(column_0_name)s"}


def check_version(db, expected):
    if db.dialect.name == "sqlite" and not sa.inspect(db).has_table("alembic_version"):
        return  # 独立 SQLite Operations 测试不装配 Alembic 环境。
    if db.scalars(sa.text("SELECT version_num FROM alembic_version")).all() != [expected]:
        raise RuntimeError("Unexpected maintenance migration version")


def check_structure(db, upgraded):
    inspector = sa.inspect(db)
    columns = {c["name"]: c for c in inspector.get_columns(TABLE)}
    if not {"id", "maintenance_id", "custom_values", "line_code", "task_no"} <= columns.keys() or (
        not isinstance(columns["maintenance_id"]["type"], sa.Integer)
        or columns["maintenance_id"]["nullable"] != upgraded or ("equipment_code" in columns) != upgraded
    ):
        raise RuntimeError("Unexpected maintenance log columns")
    if upgraded:
        code = columns["equipment_code"]
        if not code["nullable"] or not isinstance(code["type"], sa.String) or code["type"].length != 64:
            raise RuntimeError("Unexpected equipment_code definition")
    fks = inspector.get_foreign_keys(TABLE)
    if upgraded and fks or not upgraded and len(fks) != 1:
        raise RuntimeError("Unexpected maintenance foreign key count")
    if not upgraded:
        fk = fks[0]
        # SQLite 对列内联外键的反射可能不带动作，直接读取引擎定义。
        if db.dialect.name == "sqlite":
            actions = db.exec_driver_sql("PRAGMA foreign_key_list(maintenance_logs)").one()
            if any(action not in ("NO ACTION", "RESTRICT") for action in actions[5:7]):
                raise RuntimeError("Unexpected maintenance foreign key definition")
        if (fk["constrained_columns"] != ["maintenance_id"] or fk["referred_table"] != "maintenance"
                or fk["referred_columns"] != ["id"] or fk.get("referred_schema") not in (None, inspector.default_schema_name)
                or any(value not in ("RESTRICT", "NO ACTION") for value in fk.get("options", {}).values())
                or not fk["name"] and db.dialect.name != "sqlite"):
            raise RuntimeError("Unexpected maintenance foreign key definition")
    indexes = inspector.get_indexes(TABLE)
    equipment_indexes = [i for i in indexes if i["name"] == INDEX or "equipment_code" in i["column_names"]]
    if len(equipment_indexes) != int(upgraded) or any(
        i["unique"] or i["name"] != INDEX or i["column_names"] != ["equipment_code"] for i in equipment_indexes
    ):
        raise RuntimeError("Unexpected maintenance equipment index")
    if db.scalar(sa.text("SELECT 1 FROM maintenance_logs l WHERE l.maintenance_id IS NOT NULL "
                         "AND NOT EXISTS (SELECT 1 FROM maintenance m WHERE m.id=l.maintenance_id) LIMIT 1")):
        raise RuntimeError("Orphan maintenance_id. Restore the verified backup before retrying.")
    return None if upgraded else fks[0]["name"] or FK


def references(db):
    return db.execute(sa.text("SELECT id, maintenance_id FROM maintenance_logs ORDER BY id")).all()


def upgrade():
    db = op.get_bind()
    check_version(db, down_revision)
    constraint = check_structure(db, False)
    before = references(db)
    keys = ("equipmentCode", "equipment_code")
    fields = sa.table("maintenance_field_definitions", sa.column("record_type"), sa.column("field_key"))
    conflict = sa.select(fields.c.field_key).where(
        fields.c.record_type == "maintenance-logs", fields.c.field_key.in_(keys)
    )
    if db.scalar(conflict.limit(1)):
        raise RuntimeError("Conflicting equipmentCode field definition")
    logs = sa.table(TABLE, sa.column("custom_values", sa.JSON))
    for values in db.scalars(sa.select(logs.c.custom_values).where(logs.c.custom_values.is_not(None))):
        if values and any(key in values for key in keys):
            raise RuntimeError("Conflicting equipmentCode in maintenance_logs.custom_values")
    with op.batch_alter_table(TABLE, naming_convention=NAMING) as batch:
        batch.drop_constraint(constraint, type_="foreignkey")
        batch.alter_column("maintenance_id", existing_type=sa.Integer(), nullable=True)
        batch.add_column(sa.Column("equipment_code", sa.String(64), nullable=True))
        batch.create_index(INDEX, ["equipment_code"], unique=False)
    check_structure(db, True)
    if references(db) != before or db.scalar(sa.text("SELECT 1 FROM maintenance_logs WHERE equipment_code IS NOT NULL LIMIT 1")):
        raise RuntimeError("Unexpected change to historical logs. Restore the verified backup.")


def downgrade():
    db = op.get_bind()
    check_version(db, revision)
    check_structure(db, True)
    before = references(db)
    if db.scalar(sa.text("SELECT 1 FROM maintenance_logs WHERE maintenance_id IS NULL OR equipment_code IS NOT NULL LIMIT 1")):
        raise RuntimeError("Unsafe maintenance rollback. Restore the verified pre-upgrade backup in a separate database.")
    with op.batch_alter_table(TABLE) as batch:
        batch.drop_index(INDEX)
        batch.drop_column("equipment_code")
        batch.alter_column("maintenance_id", existing_type=sa.Integer(), nullable=False)
        batch.create_foreign_key(FK, "maintenance", ["maintenance_id"], ["id"])
    check_structure(db, False)
    if references(db) != before:
        raise RuntimeError("Unexpected change to historical log IDs. Restore the verified backup.")

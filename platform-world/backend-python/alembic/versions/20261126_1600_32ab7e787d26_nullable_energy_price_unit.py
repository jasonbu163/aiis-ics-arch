"""允许单价项目的单位为空，并归一历史空值。"""
from alembic import context, op
from sqlalchemy import text
from sqlalchemy.dialects.mysql import VARCHAR


revision = "32ab7e787d26"
down_revision = "6d2e8c4a1b70"
branch_labels = None
depends_on = None

ITEMS = "energy_price_items"


def _unit_column():
    if context.is_offline_mode():
        raise RuntimeError("nullable energy price unit requires an online MySQL target")
    db = op.get_bind()
    if db.dialect.name != "mysql":
        raise RuntimeError("nullable energy price unit requires MySQL")
    column = db.execute(text("""
        SELECT COLUMN_TYPE, CHARACTER_SET_NAME, COLLATION_NAME, COLUMN_DEFAULT,
               COLUMN_COMMENT, IS_NULLABLE, EXTRA
        FROM information_schema.columns
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table AND COLUMN_NAME = 'unit'
    """), {"table": ITEMS}).one_or_none()
    if not column or column[0] != "varchar(128)" or not column[1] or not column[2] or column[3] is not None or column[6]:
        raise RuntimeError("unexpected energy price unit column definition")
    return VARCHAR(128, charset=column[1], collation=column[2]), column[4], column[5] == "YES"


def upgrade():
    existing_type, comment, nullable = _unit_column()
    # MySQL can commit the ALTER before the data update or revision stamp.
    if not nullable:
        op.alter_column(ITEMS, "unit", existing_type=existing_type, existing_nullable=False,
                        existing_comment=comment, nullable=True)
    op.execute("UPDATE energy_price_items SET unit = NULL WHERE OCTET_LENGTH(unit) = 0")


def downgrade():
    existing_type, comment, nullable = _unit_column()
    if nullable:
        op.execute("UPDATE energy_price_items SET unit = '' WHERE unit IS NULL")
        op.alter_column(ITEMS, "unit", existing_type=existing_type, existing_nullable=True,
                        existing_comment=comment, nullable=False)

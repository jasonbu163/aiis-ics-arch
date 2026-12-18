"""新增停机及保养类型配置并预置双语选项，保留各台账原值。"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.mysql import VARCHAR


revision = "b3a950e71c24"
down_revision = "d8d7570f46c3"
branch_labels = None
depends_on = None


def upgrade():
    types = op.create_table(
        "maintenance_type_definitions",
        sa.Column("record_type", sa.String(32), primary_key=True),
        sa.Column("code", sa.String(50).with_variant(
            VARCHAR(50, charset="ascii", collation="ascii_general_ci"), "mysql",
        ).with_variant(sa.String(50, collation="NOCASE"), "sqlite"), primary_key=True),
        sa.Column("label_zh", sa.String(100), nullable=False),
        sa.Column("label_en", sa.String(100), nullable=False),
        sa.Column("sort_order", sa.Integer, nullable=False, server_default="0"),
        sa.Column("enabled", sa.Boolean, nullable=False, server_default="1"),
        sa.Column("remark", sa.String(500)),
    )
    defaults = {
        "stop-records": [
            ("equipment", "设备故障", "Equipment failure"),
            ("coilChange", "换辊", "Roll change"),
            ("material", "待料", "Material wait"),
            ("scheduled", "计划停机", "Scheduled"),
            ("qualityIssue", "质量问题", "Quality issue"),
            ("other", "其他", "Other"),
        ],
        "maintenance-logs": [
            ("daily", "日常保养", "Daily"),
            ("level1", "一级保养", "Level 1"),
            ("level2", "二级保养", "Level 2"),
            ("level3", "三级保养", "Level 3"),
        ],
    }
    op.bulk_insert(types, [
        {"record_type": kind, "code": code, "label_zh": zh, "label_en": en, "sort_order": order}
        for kind, items in defaults.items()
        for order, (code, zh, en) in enumerate(items)
    ])


def downgrade():
    raise RuntimeError("Maintenance type definitions are retained during application rollback")

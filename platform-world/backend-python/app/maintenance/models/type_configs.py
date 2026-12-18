"""停机及保养日志采用的维保类型配置。"""
from sqlalchemy import String
from sqlalchemy.dialects.mysql import VARCHAR
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class MaintenanceTypeDefinition(Base):
    __tablename__ = "maintenance_type_definitions"

    record_type: Mapped[str] = mapped_column(String(32), primary_key=True)
    code: Mapped[str] = mapped_column(
        String(50).with_variant(VARCHAR(50, charset="ascii", collation="ascii_general_ci"), "mysql")
        .with_variant(String(50, collation="NOCASE"), "sqlite"),
        primary_key=True,
    )
    label_zh: Mapped[str] = mapped_column(String(100))
    label_en: Mapped[str] = mapped_column(String(100))
    sort_order: Mapped[int] = mapped_column(default=0, server_default="0")
    enabled: Mapped[bool] = mapped_column(default=True, server_default="1")
    remark: Mapped[str | None] = mapped_column(String(500))

"""维保模块的停机、故障与独立字段定义模型。"""
from datetime import datetime
from typing import Optional

from sqlalchemy import JSON, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base, IntPk
from .time import ShanghaiDateTime


class StopRecord(Base):
    """停机记录模型"""

    __tablename__ = "stop_records"
    task_no: Mapped[Optional[str]] = mapped_column(String(50), index=True)

    id: Mapped[IntPk]
    line_code: Mapped[Optional[str]] = mapped_column(String(64))
    start_time: Mapped[datetime] = mapped_column(ShanghaiDateTime(), nullable=False, comment="开始时间")
    end_time: Mapped[Optional[datetime]] = mapped_column(ShanghaiDateTime(), comment="结束时间")
    duration: Mapped[Optional[int]] = mapped_column(comment="持续时间(分钟)")
    shift: Mapped[Optional[str]] = mapped_column(String(50), comment="班次")
    operator: Mapped[Optional[str]] = mapped_column(String(50), comment="操作员")
    reason: Mapped[Optional[str]] = mapped_column(String(500), comment="停机原因")
    stop_type: Mapped[Optional[str]] = mapped_column(String(50), comment="停机类型")
    status: Mapped[str] = mapped_column(String(20), default="active", comment="状态")
    source: Mapped[Optional[str]] = mapped_column(String(64))
    custom_values: Mapped[Optional[dict]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(ShanghaiDateTime(), server_default=func.now())
    updated_at: Mapped[Optional[datetime]] = mapped_column(ShanghaiDateTime(), server_default=func.now())


class FaultLog(Base):
    __tablename__ = "fault_logs"
    line_code: Mapped[Optional[str]] = mapped_column(String(64), index=True)
    task_no: Mapped[Optional[str]] = mapped_column(String(50), index=True)

    id: Mapped[IntPk]
    equipment_code: Mapped[str] = mapped_column(String(64))
    fault_name: Mapped[str] = mapped_column(String(255))
    fault_code: Mapped[str | None] = mapped_column(String(64))
    occurred_at: Mapped[datetime] = mapped_column(ShanghaiDateTime())
    recovered_at: Mapped[datetime | None] = mapped_column(ShanghaiDateTime())
    status: Mapped[str] = mapped_column(String(20), default="open", server_default="open")
    source: Mapped[str | None] = mapped_column(String(64))
    custom_values: Mapped[dict | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(ShanghaiDateTime(), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(ShanghaiDateTime(), server_default=func.now())


class FieldDefinition(Base):
    __tablename__ = "maintenance_field_definitions"
    __table_args__ = (UniqueConstraint("record_type", "field_key", name="uq_maintenance_field_key"),)

    id: Mapped[IntPk]
    record_type: Mapped[str] = mapped_column(String(32))
    field_key: Mapped[str] = mapped_column(String(64).with_variant(String(64, collation="utf8mb4_bin"), "mysql"))
    label_zh: Mapped[str] = mapped_column(String(120))
    label_en: Mapped[str] = mapped_column(String(120))
    value_type: Mapped[str] = mapped_column(String(16))
    enabled: Mapped[bool]
    required: Mapped[bool]
    show_in_list: Mapped[bool]
    sort_order: Mapped[int]
    editable_on_web: Mapped[bool]
    writable_via_api: Mapped[bool]

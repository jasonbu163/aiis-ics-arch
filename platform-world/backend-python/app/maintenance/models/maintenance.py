"""
文件路径: /backend/app/maintenance/models/maintenance.py
功能描述: 维保模块数据模型定义
主要功能:
    - 定义维保日志模型
    - 使用 SQLAlchemy 2.0 现代风格
"""
import datetime
from typing import Optional

from sqlalchemy import JSON, Date, String, func
from sqlalchemy.orm import Mapped, mapped_column

from .time import ShanghaiDateTime

from database import Base, IntPk


class MaintenanceLog(Base):
    """维保日志模型"""

    __tablename__ = "maintenance_logs"
    line_code: Mapped[Optional[str]] = mapped_column(String(64), index=True)
    task_no: Mapped[Optional[str]] = mapped_column(String(50), index=True)

    id: Mapped[IntPk]
    equipment_code: Mapped[Optional[str]] = mapped_column(String(64), index=True)
    maintenance_type: Mapped[Optional[str]] = mapped_column(String(50))
    content: Mapped[Optional[str]] = mapped_column(String(500))
    last_date: Mapped[Optional[datetime.date]] = mapped_column(Date)
    next_date: Mapped[Optional[datetime.date]] = mapped_column(Date)
    cycle_days: Mapped[Optional[int]] = mapped_column()
    status: Mapped[str] = mapped_column(String(20), default="pending")
    operator: Mapped[Optional[str]] = mapped_column(String(100))
    remark: Mapped[Optional[str]] = mapped_column(String(500))

    source: Mapped[Optional[str]] = mapped_column(String(64))
    custom_values: Mapped[Optional[dict]] = mapped_column(JSON)
    created_at: Mapped[datetime.datetime] = mapped_column(ShanghaiDateTime(), server_default=func.now())
    updated_at: Mapped[Optional[datetime.datetime]] = mapped_column(ShanghaiDateTime(), server_default=func.now())

"""
文件路径: /backend/app/auxiliary/models/auxiliary.py
功能描述: 辅助管理数据库模型定义
主要功能:
    - 定义班组模型
    - 定义班次模型
    - 定义排班规则模型
"""
from datetime import datetime
from typing import List, Optional

from sqlalchemy import Date, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base, IntPk, Timestamp, UpdatedAt


class ShiftTeam(Base):
    """班组模型"""

    __tablename__ = "shift_teams"

    id: Mapped[IntPk]
    team_name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, comment="班组名称")
    leader: Mapped[Optional[str]] = mapped_column(String(50), comment="班组长")
    members: Mapped[int] = mapped_column(default=0, comment="成员数量")
    phone: Mapped[Optional[str]] = mapped_column(String(20), comment="联系电话")
    status: Mapped[str] = mapped_column(String(20), default="active", comment="状态")

    created_at: Mapped[Timestamp]
    updated_at: Mapped[UpdatedAt]

    shifts: Mapped[List["Shift"]] = relationship(back_populates="team")


class Shift(Base):
    """班次模型"""

    __tablename__ = "shifts"

    id: Mapped[IntPk]
    team_id: Mapped[int] = mapped_column(ForeignKey("shift_teams.id"), nullable=False, index=True, comment="班组ID")
    date: Mapped[datetime] = mapped_column(Date, nullable=False, comment="日期")
    day_leader: Mapped[Optional[str]] = mapped_column(String(50), comment="白班负责人")
    night_leader: Mapped[Optional[str]] = mapped_column(String(50), comment="夜班负责人")
    day_members: Mapped[Optional[str]] = mapped_column(String(500), comment="白班成员")
    night_members: Mapped[Optional[str]] = mapped_column(String(500), comment="夜班成员")
    remark: Mapped[Optional[str]] = mapped_column(String(500), comment="备注")

    created_at: Mapped[Timestamp]

    team: Mapped["ShiftTeam"] = relationship(back_populates="shifts")


class ShiftRule(Base):
    """排班规则模型"""

    __tablename__ = "shift_rules"

    id: Mapped[IntPk]
    name: Mapped[str] = mapped_column(String(50), default="default", comment="规则名称")
    shift_mode: Mapped[str] = mapped_column(String(20), default="two_shift", comment="班制类型")
    cycle_name: Mapped[str] = mapped_column(String(50), default="四班三运转", comment="轮班周期")
    day_shift_start: Mapped[str] = mapped_column(String(20), default="08:00", comment="白班开始时间")
    day_shift_end: Mapped[str] = mapped_column(String(20), default="20:00", comment="白班结束时间")
    middle_shift_start: Mapped[Optional[str]] = mapped_column(String(20), comment="中班开始时间")
    middle_shift_end: Mapped[Optional[str]] = mapped_column(String(20), comment="中班结束时间")
    night_shift_start: Mapped[str] = mapped_column(String(20), default="20:00", comment="夜班开始时间")
    night_shift_end: Mapped[str] = mapped_column(String(20), default="08:00", comment="夜班结束时间")
    status: Mapped[str] = mapped_column(String(20), default="active", comment="状态")

    created_at: Mapped[Timestamp]
    updated_at: Mapped[UpdatedAt]


# 旧报表与消费项目仍可使用旧导入路径。
from app.maintenance.models.records import StopRecord  # noqa: E402,F401

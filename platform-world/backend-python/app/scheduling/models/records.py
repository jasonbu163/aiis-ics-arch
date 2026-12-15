"""排班主记录、班次快照和版次配置。"""
from datetime import date, datetime, time

from sqlalchemy import (
    JSON, CheckConstraint, Computed, Date, DateTime, ForeignKey, Index, SmallInteger,
    String, Text, Time, TypeDecorator, UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from common.integration.envelope import BUSINESS_TIMEZONE
from database import Base, IntPk


def shanghai_now() -> datetime:
    return datetime.now(BUSINESS_TIMEZONE)


class BusinessTime(TypeDecorator):
    """MySQL 保存上海墙上时间，SQLite 保存有偏移的 RFC 3339。"""

    impl = DateTime
    cache_ok = True

    def load_dialect_impl(self, dialect):
        return dialect.type_descriptor(String(40) if dialect.name == "sqlite" else DateTime())

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        local = value.replace(tzinfo=BUSINESS_TIMEZONE) if value.tzinfo is None else value.astimezone(BUSINESS_TIMEZONE)
        return local.isoformat(timespec="microseconds") if dialect.name == "sqlite" else local.replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, str):
            return datetime.fromisoformat(value)
        return value.replace(tzinfo=BUSINESS_TIMEZONE)


def binary_key(length):
    return String(length).with_variant(String(length, collation="utf8mb4_bin"), "mysql")


class AuditDates:
    created_at: Mapped[datetime | None] = mapped_column(BusinessTime(), default=shanghai_now)
    updated_at: Mapped[datetime | None] = mapped_column(BusinessTime(), default=shanghai_now, onupdate=shanghai_now)


class SchedulingVersion(AuditDates, Base):
    __tablename__ = "scheduling_versions"

    id: Mapped[IntPk]
    version_code: Mapped[str] = mapped_column(String(50), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    effective_from: Mapped[date | None]
    disabled_from: Mapped[date | None]
    cancelled_before_effective: Mapped[bool] = mapped_column(default=False)
    publication_day: Mapped[date | None] = mapped_column(
        Date,
        Computed("CASE WHEN cancelled_before_effective THEN NULL ELSE effective_from END", persisted=True),
        unique=True,
    )
    remark: Mapped[str | None] = mapped_column(String(500))
    shifts: Mapped[list["SchedulingShift"]] = relationship(order_by="(SchedulingShift.sort_order, SchedulingShift.id)")


class SchedulingShift(AuditDates, Base):
    __tablename__ = "scheduling_shifts"
    __table_args__ = (
        UniqueConstraint("version_id", "shift_code", name="uq_scheduling_shift_code"),
        CheckConstraint("end_day_offset IN (0, 1)", name="ck_scheduling_shift_offset"),
    )

    id: Mapped[IntPk]
    version_id: Mapped[int] = mapped_column(ForeignKey("scheduling_versions.id"))
    shift_code: Mapped[str] = mapped_column(binary_key(50))
    shift_name: Mapped[str] = mapped_column(String(100))
    start_time: Mapped[time] = mapped_column(Time)
    end_time: Mapped[time] = mapped_column(Time)
    end_day_offset: Mapped[int] = mapped_column(SmallInteger)
    enabled: Mapped[bool]
    sort_order: Mapped[int]


class SchedulingTeam(AuditDates, Base):
    __tablename__ = "scheduling_teams"

    id: Mapped[IntPk]
    team_name: Mapped[str] = mapped_column(String(50), unique=True)
    leader: Mapped[str | None] = mapped_column(String(50))
    members: Mapped[int]
    phone: Mapped[str | None] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(20))


class SchedulingFieldDefinition(AuditDates, Base):
    __tablename__ = "scheduling_fields"

    id: Mapped[IntPk]
    field_key: Mapped[str] = mapped_column(binary_key(64), unique=True)
    label_zh: Mapped[str] = mapped_column(String(120))
    label_en: Mapped[str] = mapped_column(String(120))
    value_type: Mapped[str] = mapped_column(String(20))
    value_scope: Mapped[str] = mapped_column(String(20))
    multiline: Mapped[bool]
    required: Mapped[bool]
    enabled: Mapped[bool]
    show_in_list: Mapped[bool]
    sort_order: Mapped[int]


class SchedulingRecord(AuditDates, Base):
    __tablename__ = "scheduling_main"
    __table_args__ = (
        Index("ix_scheduling_main_day_id", "schedule_date", "id"),
        UniqueConstraint("source", "external_ref", name="uq_scheduling_external_ref"),
    )

    id: Mapped[IntPk]
    schedule_date: Mapped[date]
    version_id: Mapped[int | None] = mapped_column(ForeignKey("scheduling_versions.id"), index=True)
    source: Mapped[str] = mapped_column(binary_key(64))
    external_ref: Mapped[str | None] = mapped_column(binary_key(128))
    request_hash: Mapped[str | None] = mapped_column(String(64))
    legacy_shift_id: Mapped[int | None] = mapped_column(unique=True)
    items: Mapped[dict] = mapped_column(JSON, default=dict)
    remark: Mapped[str | None] = mapped_column(String(500))
    created_by: Mapped[int | None]
    updated_by: Mapped[int | None]
    shifts: Mapped[list["SchedulingAssignment"]] = relationship(order_by="(SchedulingAssignment.sort_order, SchedulingAssignment.id)", cascade="all, delete-orphan")


class SchedulingAssignment(Base):
    __tablename__ = "scheduling_assignments"
    __table_args__ = (
        UniqueConstraint("scheduling_main_id", "shift_code", name="uq_scheduling_assignment_shift"),
        Index("ix_scheduling_assignment_window", "starts_at", "ends_at"),
    )

    id: Mapped[IntPk]
    scheduling_main_id: Mapped[int] = mapped_column(ForeignKey("scheduling_main.id"), index=True)
    shift_id: Mapped[int | None] = mapped_column(ForeignKey("scheduling_shifts.id"), index=True)
    team_id: Mapped[int | None] = mapped_column(ForeignKey("scheduling_teams.id"), index=True)
    shift_code: Mapped[str] = mapped_column(binary_key(50))
    shift_name: Mapped[str] = mapped_column(String(100))
    team_name: Mapped[str | None] = mapped_column(String(50))
    leader: Mapped[str | None] = mapped_column(String(50))
    members: Mapped[str | None] = mapped_column(Text)
    starts_at: Mapped[datetime | None] = mapped_column(BusinessTime())
    ends_at: Mapped[datetime | None] = mapped_column(BusinessTime())
    items: Mapped[dict] = mapped_column(JSON, default=dict)
    sort_order: Mapped[int]

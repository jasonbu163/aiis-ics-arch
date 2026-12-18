"""维保记录 CRUD 与按类型隔离的字段查询。"""
from datetime import date, datetime

from sqlalchemy import case, false, func, or_, select

from app.maintenance.models import FaultLog, FieldDefinition, MaintenanceLog, StopRecord
from app.maintenance.models.time import shanghai_time
from common.async_crud_base import BaseService
from app.maintenance.record_domain import TYPE_FIELDS, type_storage_values


MODELS = {"stop-records": StopRecord, "fault-logs": FaultLog, "maintenance-logs": MaintenanceLog}
EVENT_TIMES = {
    "stop-records": StopRecord.start_time,
    "fault-logs": FaultLog.occurred_at,
    "maintenance-logs": MaintenanceLog.last_date,
}


class RecordCRUD(BaseService):
    def __init__(self, db, kind):
        super().__init__(db, MODELS[kind])
        self.kind = kind

    async def fields(self, lock=False):
        query = select(FieldDefinition).where(FieldDefinition.record_type == self.kind).order_by(
            FieldDefinition.sort_order, FieldDefinition.field_key
        )
        if lock:
            query = query.with_for_update()
        return list((await self.db.scalars(query)).all())

    async def locked(self, record_id):
        model = self.model_class
        return await self.db.scalar(select(model).where(model.id == record_id).with_for_update())

    async def page(self, query, today):
        model = self.model_class
        event = EVENT_TIMES[self.kind]
        selection = select(model)
        filters = query.model_dump(exclude_none=True, exclude={"page", "page_size"})
        start = filters.pop("start", filters.pop("start_time", filters.pop("start_date", None)))
        end = filters.pop("end", filters.pop("end_time", filters.pop("end_date", None)))
        if model is not MaintenanceLog and self.db.get_bind().dialect.name == "sqlite":
            # 旧 SQLite DATETIME 用空格分隔，新 RFC 3339 值带偏移。比较上海壁钟精度。
            prefix = func.replace(func.substr(event, 1, 19), "T", " ")
            fraction = case((func.substr(event, 20, 1) == ".", func.substr(event, 21, 6)), else_="")
            event = prefix.concat(".").concat(func.substr(fraction.concat("000000"), 1, 6))
            if isinstance(start, datetime):
                start = shanghai_time(start).replace(tzinfo=None).isoformat(sep=" ", timespec="microseconds")
            if isinstance(end, datetime):
                end = shanghai_time(end).replace(tzinfo=None).isoformat(sep=" ", timespec="microseconds")
        if start is not None:
            selection = selection.where(event >= start)
        if end is not None:
            selection = selection.where(event <= end)
        for key, value in filters.items():
            column = getattr(model, key)
            if key == TYPE_FIELDS.get(self.kind):
                selection = selection.where(column.in_(type_storage_values(self.kind, value)))
            elif key == "status" and model is MaintenanceLog and value:
                if self.db.get_bind().dialect.name == "sqlite":
                    elapsed = func.julianday(today) - func.julianday(event)
                else:
                    elapsed = func.datediff(today, event)
                days = model.cycle_days - elapsed
                invalid_cycle = or_(model.cycle_days < 0, days > (date.max - today).days)
                days = case((invalid_cycle, None), else_=days)
                condition = {
                    "pending": days.is_(None),
                    "overdue": days < 0,
                    "warning": days.between(0, 7),
                    "normal": days > 7,
                }
                selection = selection.where(condition.get(value, false()))
            elif key == "status" and model is StopRecord and value:
                condition = {
                    "active": model.end_time.is_(None),
                    "completed": model.end_time.is_not(None),
                }
                selection = selection.where(condition.get(value, false()))
            elif value != "":
                selection = selection.where(column == value)
        total = await self.db.scalar(select(func.count()).select_from(selection.subquery()))
        rows = await self.db.scalars(selection.order_by(event.desc(), model.id.desc()).offset(
            (query.page - 1) * query.page_size
        ).limit(query.page_size))
        return rows.all(), total

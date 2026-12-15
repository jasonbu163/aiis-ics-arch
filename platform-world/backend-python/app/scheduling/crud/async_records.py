"""排班异步查询和事务存储访问。"""
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload
from sqlalchemy.orm.attributes import set_committed_value

from app.scheduling.models import Assignment, FieldDefinition, Record, Shift, Team, Version


class SchedulingStore:
    def __init__(self, db):
        self.db = db

    async def get(self, model, identifier, *, lock=False):
        stmt = select(model).where(model.id == identifier)
        if lock:
            stmt = stmt.with_for_update().execution_options(populate_existing=True)
        elif model is Version:
            stmt = stmt.options(selectinload(Version.shifts))
        elif model is Record:
            stmt = stmt.options(selectinload(Record.shifts))
        row = await self.db.scalar(stmt)
        if lock and row is not None and model in (Version, Record):
            child, parent_id = (Shift, Shift.version_id) if model is Version else (Assignment, Assignment.scheduling_main_id)
            children = await self.db.scalars(
                select(child).where(parent_id == identifier).order_by(child.sort_order, child.id)
                .with_for_update().execution_options(populate_existing=True)
            )
            set_committed_value(row, "shifts", list(children))
        return row

    async def sources(self):
        return list(await self.db.scalars(select(Record.source).distinct().order_by(Record.source)))

    async def all(self, model, *, active_only=False, share=False):
        stmt = select(model).order_by(model.id)
        if model is FieldDefinition:
            stmt = stmt.order_by(None).order_by(model.sort_order, model.id)
            if active_only:
                stmt = stmt.where(model.enabled.is_(True))
        if model is Team and active_only:
            stmt = stmt.where(model.status == "active")
        if model is Version:
            stmt = stmt.options(selectinload(Version.shifts))
        if share:
            stmt = stmt.with_for_update(read=True)
        return list(await self.db.scalars(stmt))

    async def effective_version(self, day):
        return await self.db.scalar(
            select(Version).options(selectinload(Version.shifts))
            .where(Version.publication_day <= day)
            .order_by(Version.publication_day.desc()).limit(1)
        )

    async def by_reference(self, source, reference):
        return await self.db.scalar(
            select(Record).options(selectinload(Record.shifts))
            .where(Record.source == source, Record.external_ref == reference)
        )

    async def window(self, start, end, source=None, *, offset=None, size=None):
        terms = []
        if start is not None:
            terms.append(Record.schedule_date >= start)
        if end is not None:
            terms.append(Record.schedule_date <= end)
        if source is not None:
            terms.append(Record.source == source)
        stmt = (
            select(Record).options(selectinload(Record.shifts)).where(*terms)
            .order_by(Record.schedule_date.desc(), Record.id.desc())
        )
        total = None
        if size is not None:
            total = await self.db.scalar(select(func.count()).select_from(Record).where(*terms))
            stmt = stmt.offset(offset).limit(size)
        return list(await self.db.scalars(stmt)), total

    async def at(self, instant):
        stmt = (
            select(Record.id, Record.schedule_date, Assignment)
            .join(Assignment, Record.id == Assignment.scheduling_main_id)
            .where(Assignment.starts_at <= instant, Assignment.ends_at > instant)
            .order_by(Assignment.starts_at, Record.id, Assignment.sort_order, Assignment.id)
        )
        return (await self.db.execute(stmt)).all()

    async def field_is_used(self, field):
        model = Record if field.value_scope == "record" else Assignment
        stmt = select(model.items[field.field_key]).where(model.items[field.field_key].as_string().is_not(None)).limit(1).with_for_update(read=True)
        return (await self.db.execute(stmt)).first() is not None

    def add(self, item):
        self.db.add(item)

    async def commit(self):
        await self.db.commit()

    async def rollback(self):
        await self.db.rollback()

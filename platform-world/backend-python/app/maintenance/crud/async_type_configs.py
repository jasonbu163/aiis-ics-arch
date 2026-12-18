"""按台账类别查询并锁定维保类型配置。"""
from sqlalchemy import select

from app.maintenance.models import MaintenanceTypeDefinition


class TypeConfigCRUD:
    def __init__(self, db, kind):
        self.db = db
        self.kind = kind

    def selection(self):
        return select(MaintenanceTypeDefinition).where(MaintenanceTypeDefinition.record_type == self.kind)

    async def list(self, *, enabled_only=False):
        query = self.selection()
        if enabled_only:
            query = query.where(MaintenanceTypeDefinition.enabled.is_(True))
        return (await self.db.scalars(query.order_by(
            MaintenanceTypeDefinition.sort_order, MaintenanceTypeDefinition.code
        ))).all()

    async def lock(self, code):
        query = self.selection().where(MaintenanceTypeDefinition.code == code).with_for_update()
        return await self.db.scalar(query)

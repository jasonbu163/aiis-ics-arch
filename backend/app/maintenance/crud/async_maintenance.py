"""
文件路径: /backend/app/maintenance/crud/async_maintenance.py
功能描述: 维保管理异步 CRUD
主要功能:
    - 封装维保项数据库读写
"""
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.maintenance.models.maintenance import Maintenance
from common.async_crud_base import BaseService
from common.data_keys import maintenance_type_storage_values


class MaintenanceCRUD:
    """维保管理数据库访问层。"""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.maintenances = BaseService(db, Maintenance)

    async def list_maintenances(
        self,
        page: int,
        page_size: int,
        maintenance_type: str | None,
        status: str | None,
    ):
        query = select(Maintenance)
        if maintenance_type:
            query = query.where(Maintenance.maintenance_type.in_(maintenance_type_storage_values(maintenance_type)))
        if status:
            query = query.where(Maintenance.status == status)

        total_result = await self.db.execute(select(func.count()).select_from(query.subquery()))
        total = total_result.scalar()

        result = await self.db.execute(query.offset((page - 1) * page_size).limit(page_size))
        return result.scalars().all(), total

    async def get_maintenance(self, id: int):
        return await self.maintenances.get_by_id(id)

    async def create_maintenance(self, data: dict[str, Any]):
        return await self.maintenances.create(data)

    async def update_maintenance(self, id: int, data: dict[str, Any]):
        return await self.maintenances.update(id, data)

    async def delete_maintenance(self, id: int) -> bool:
        return await self.maintenances.delete(id)

"""
文件路径: /backend/app/maintenance/api/routes.py
功能描述: 维保管理 API 路由定义
主要功能:
    - 维保信息 CRUD 操作
    - 支持按类型和状态筛选维保项
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.maintenance.schemas.maintenance_in import (
    MaintenanceCreate,
    MaintenanceUpdate,
)
from app.maintenance.schemas.maintenance_out import MaintenanceResponse
from app.maintenance.services.async_maintenance import MaintenanceService
from app.user.schemas.user_out import UserResponse
from common.response import SuccessResponse
from core.deps import get_current_user, require_permissions
from database import get_db


router = APIRouter(
    prefix="/maintenance",
    tags=["Maintenance"],
    dependencies=[Depends(require_permissions("maintenance"))],
)

maintenance_router = APIRouter(
    prefix="/items",
    tags=["Maintenance"],
    dependencies=[Depends(require_permissions("maintenance"))],
)


@maintenance_router.get("", response_model=SuccessResponse)
async def list_maintenances(
    maintenance_type: Optional[str] = Query(None, alias="maintenanceType"),
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100, alias="pageSize"),
    db: AsyncSession = Depends(get_db),
    current_user: UserResponse = Depends(get_current_user),
):
    service = MaintenanceService(db)
    items, total = await service.list_maintenances(
        page=page,
        page_size=page_size,
        maintenance_type=maintenance_type,
        status=status,
    )
    return SuccessResponse(
        data={
            "items": [MaintenanceResponse.model_validate(i).model_dump(by_alias=True) for i in items],
            "total": total,
            "page": page,
            "pageSize": page_size,
        }
    )


@maintenance_router.get("/{id}", response_model=MaintenanceResponse)
async def get_maintenance(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: UserResponse = Depends(get_current_user),
):
    service = MaintenanceService(db)
    item = await service.get_maintenance(id)
    if not item:
        raise HTTPException(status_code=404, detail="维保项不存在")
    return MaintenanceResponse.model_validate(item)


@maintenance_router.post("", response_model=MaintenanceResponse)
async def create_maintenance(
    data: MaintenanceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: UserResponse = Depends(get_current_user),
):
    service = MaintenanceService(db)
    item = await service.create_maintenance(data)
    return MaintenanceResponse.model_validate(item)


@maintenance_router.put("/{id}", response_model=MaintenanceResponse)
async def update_maintenance(
    id: int,
    data: MaintenanceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: UserResponse = Depends(get_current_user),
):
    service = MaintenanceService(db)
    item = await service.update_maintenance(id, data)
    if not item:
        raise HTTPException(status_code=404, detail="维保项不存在")
    return MaintenanceResponse.model_validate(item)


@maintenance_router.delete("/{id}", response_model=SuccessResponse)
async def delete_maintenance(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: UserResponse = Depends(get_current_user),
):
    service = MaintenanceService(db)
    success = await service.delete_maintenance(id)
    if not success:
        raise HTTPException(status_code=404, detail="维保项不存在")
    return SuccessResponse(message="删除成功")

"""
文件路径: /backend/app/maintenance/schemas/maintenance_out.py
功能描述: 维保管理响应模型
主要功能:
    - 定义保养记录响应模型
"""
import datetime
from typing import Optional

from common.schema_base import ApiSchema


class MaintenanceLogResponse(ApiSchema):
    id: int
    equipment_code: Optional[str] = None
    maintenance_type: Optional[str] = None
    content: Optional[str] = None
    last_date: Optional[datetime.date] = None
    next_date: Optional[datetime.date] = None
    cycle_days: Optional[int] = None
    status: str = "pending"
    operator: Optional[str] = None
    remark: Optional[str] = None
    created_at: datetime.datetime
    updated_at: Optional[datetime.datetime] = None

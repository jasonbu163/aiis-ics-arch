"""
文件路径: /backend/app/maintenance/schemas/maintenance_in.py
功能描述: 维保管理创建和更新入参模型
主要功能:
    - 定义保养记录写入模型
"""
import datetime
from typing import Optional

from pydantic import model_validator

from common.schema_base import ApiSchema


class LogInput(ApiSchema):
    @model_validator(mode="before")
    @classmethod
    def reject_retired_fields(cls, data):
        retired = {"maintenanceId", "maintenanceName", "maintenanceCode",
                   "maintenance_id", "maintenance_name", "maintenance_code"}
        if isinstance(data, dict) and retired.intersection(data):
            raise ValueError("Retired maintenance item field")
        return data


class MaintenanceLogCreate(LogInput):
    maintenance_type: Optional[str] = None
    content: Optional[str] = None
    last_date: Optional[datetime.date] = None
    next_date: Optional[datetime.date] = None
    cycle_days: Optional[int] = None
    status: str = "pending"
    operator: Optional[str] = None
    remark: Optional[str] = None


class MaintenanceLogUpdate(LogInput):
    maintenance_type: Optional[str] = None
    content: Optional[str] = None
    last_date: Optional[datetime.date] = None
    next_date: Optional[datetime.date] = None
    cycle_days: Optional[int] = None
    status: Optional[str] = None
    operator: Optional[str] = None
    remark: Optional[str] = None

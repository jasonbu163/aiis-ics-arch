"""
文件路径: /backend/app/system/schemas/system_dict.py
功能描述: 系统字典数据验证模型定义
主要功能:
    - 定义字典创建、更新、响应的数据结构
    - 定义字典项创建、更新、响应的数据结构
"""
import datetime
from typing import List, Optional

from pydantic import ValidationInfo, field_validator

from common.integration.envelope import BUSINESS_TIMEZONE
from common.schema_base import ApiSchema


_TEXT_LIMITS = {
    "dict_type": 50, "dict_name": 100, "description": 500,
    "label": 100, "value": 100, "status": 20, "remark": 500,
}


def _validate_write(value, info: ValidationInfo):
    # 只检查请求中传入的值，PATCH 式更新省略的字段仍由 exclude_unset 排除。
    name = info.field_name
    if value is None:
        if name not in {"description", "remark"}:
            raise ValueError("null is not allowed")
    elif name in {"dict_id", "sort"}:
        if not -(2**31) <= value < 2**31:
            raise ValueError("outside signed INT range")
    elif len(value) > _TEXT_LIMITS[name]:
        raise ValueError("text exceeds column length")
    return value


class SysDictBase(ApiSchema):
    dict_type: str
    dict_name: str
    description: Optional[str] = None
    status: str = "active"


class SysDictCreate(SysDictBase):
    _validate_fields = field_validator("*")(_validate_write)


class SysDictUpdate(ApiSchema):
    dict_name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    _validate_fields = field_validator("*")(_validate_write)


class SysDictResponse(SysDictBase):
    id: int
    created_at: datetime.datetime
    updated_at: Optional[datetime.datetime] = None

    @field_validator("created_at", "updated_at")
    @classmethod
    def shanghai_time(cls, value):
        if value is None:
            return None
        return value.replace(tzinfo=BUSINESS_TIMEZONE) if value.tzinfo is None else value.astimezone(BUSINESS_TIMEZONE)


class SysDictItemBase(ApiSchema):
    dict_id: int
    label: str
    value: str
    sort: int = 0
    status: str = "active"
    remark: Optional[str] = None


class SysDictItemCreate(SysDictItemBase):
    _validate_fields = field_validator("*")(_validate_write)


class SysDictItemUpdate(ApiSchema):
    label: Optional[str] = None
    value: Optional[str] = None
    sort: Optional[int] = None
    status: Optional[str] = None
    remark: Optional[str] = None
    _validate_fields = field_validator("*")(_validate_write)


class SysDictItemResponse(SysDictItemBase):
    id: int
    created_at: datetime.datetime

    @field_validator("created_at")
    @classmethod
    def shanghai_time(cls, value):
        if value is None:
            return None
        return value.replace(tzinfo=BUSINESS_TIMEZONE) if value.tzinfo is None else value.astimezone(BUSINESS_TIMEZONE)

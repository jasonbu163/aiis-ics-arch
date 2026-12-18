"""维保停机类型与已发布的旧停机错误形状。"""
from enum import StrEnum
import re

from common.data_keys import (
    maintenance_type_storage_values,
    normalize_maintenance_type,
)

# 旧中文来源仍按原停机字典语义归一化。
STOP_TYPE_ALIASES = {
    "计划停机": "scheduled", "换卷时间": "coilChange", "换卷": "coilChange", "换辊": "coilChange",
    "设备故障": "equipment", "原料不足": "material", "待料": "material",
    "质量问题": "qualityIssue", "quality_issue": "qualityIssue", "其他": "other",
}


def normalize_downtime_reason(value):
    return STOP_TYPE_ALIASES.get(value, value)


TYPE_FIELDS = {"stop-records": "stop_type", "maintenance-logs": "maintenance_type"}
TYPE_CODE_PATTERN = re.compile(r"^[A-Za-z][A-Za-z0-9_-]{0,49}$")


def normalize_record_type(kind, value):
    if kind == "stop-records":
        return normalize_downtime_reason(value)
    normalized = normalize_maintenance_type(value)
    # 旧后端将日常保养写为 routine，网页使用 daily。
    return "daily" if normalized == "routine" else normalized


def type_storage_values(kind, value):
    code = normalize_record_type(kind, value)
    if kind == "stop-records":
        return (code, *(alias for alias, key in STOP_TYPE_ALIASES.items() if key == code))
    if code == "daily":
        return ("daily", *maintenance_type_storage_values("routine"))
    return maintenance_type_storage_values(code)


def is_reserved_type_alias(kind, code):
    return normalize_record_type(kind, code.lower()) != code.lower()


class TypeConfigError(StrEnum):
    DUPLICATE = "maintenance.types.duplicate"
    MISSING = "maintenance.types.missing"
    INVALID = "maintenance.types.invalid_type"
    NOT_READY = "maintenance.types.not_ready"


class LegacyStopError(Exception):
    def __init__(self, code, key):
        super().__init__(key)
        self.code = code
        self.key = key

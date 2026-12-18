"""维保模块模型注册与停机模型导出。"""
from .maintenance import MaintenanceLog
from .records import FaultLog, FieldDefinition, StopRecord
from .type_configs import MaintenanceTypeDefinition

__all__ = ["MaintenanceLog", "StopRecord", "FaultLog", "FieldDefinition", "MaintenanceTypeDefinition"]

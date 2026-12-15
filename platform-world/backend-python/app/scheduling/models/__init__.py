"""排班模型注册入口。"""
from .records import (
    SchedulingAssignment as Assignment, SchedulingFieldDefinition as FieldDefinition,
    SchedulingRecord as Record, SchedulingShift as Shift, SchedulingTeam as Team,
    SchedulingVersion as Version,
)

__all__ = ["Assignment", "FieldDefinition", "Record", "Shift", "Team", "Version"]

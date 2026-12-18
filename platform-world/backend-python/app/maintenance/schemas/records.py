"""维保记录、字段定义及分页契约。"""
from datetime import date, datetime
import re
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import AwareDatetime, BeforeValidator, ConfigDict, Field, JsonValue, StringConstraints, field_serializer, model_validator

from .maintenance_in import MaintenanceLogCreate, MaintenanceLogUpdate
from .maintenance_out import MaintenanceLogResponse
from .type_configs import TypeOption
from common.response import SuccessResponse
from common.schema_base import ApiSchema


RecordType = Literal["stop-records", "fault-logs", "maintenance-logs"]
Code = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=64)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
FieldKey = Annotated[str, StringConstraints(pattern=r"^[a-z][A-Za-z0-9_]{0,63}$")]
Label = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
FaultStatus = Literal["open", "resolved"]


def date_string(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise ValueError("Expected a YYYY-MM-DD date string")
    return value


def offset_datetime_string(value):
    if not isinstance(value, str) or not re.fullmatch(
        r"[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]+)?(?:[Zz]|[+-][0-9]{2}:[0-9]{2})",
        value,
    ):
        raise ValueError("Expected an RFC 3339 timestamp string with an offset")
    return value


StrictDate = Annotated[date, BeforeValidator(date_string)]
OffsetDateTime = Annotated[AwareDatetime, BeforeValidator(offset_datetime_string)]


def normalized_task(value):
    # 与 task_number 同规则，避免为独立维保模块引入任务模块运行依赖。
    if not isinstance(value, str) or not value.strip().isascii():
        raise ValueError("Invalid taskNo")
    return value.strip().upper()


TaskNo = Annotated[str, StringConstraints(pattern=r"^[A-Z0-9._-]{1,50}$"), BeforeValidator(normalized_task)]


class ItemsInput(ApiSchema):
    task_no: TaskNo | None = None
    line_code: Code | None = None
    items: dict[str, JsonValue] = Field(default_factory=dict)


class RecordOutput(ItemsInput):
    source: str | None = None


class StopCreate(ItemsInput):
    start_time: datetime
    end_time: datetime | None = None
    duration: int | None = None
    shift: str | None = None
    operator: str | None = None
    reason: str | None = None
    stop_type: str | None = None
    status: str = "active"


class StopUpdate(StopCreate):
    start_time: datetime | None = None
    status: str | None = None


class PublicStopCreate(StopCreate):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "lineCode": "LINE-01", "taskNo": "TASK-001", "startTime": "2026-11-30T10:00:00+08:00",
        "endTime": "2026-11-30T10:12:00+08:00", "duration": 12
    }]})
    line_code: Code
    start_time: OffsetDateTime
    end_time: OffsetDateTime | None = None
    duration: int | None = Field(None, ge=0, le=2147483647)
    shift: str | None = Field(None, max_length=50)
    operator: str | None = Field(None, max_length=50)
    reason: str | None = Field(None, max_length=500)
    stop_type: str | None = Field(None, max_length=50)
    status: str = Field(
        "active", min_length=1, max_length=20,
        description="Accepted for compatibility. The server derives the stored status from endTime.",
    )


class StopOutput(StopCreate, RecordOutput):
    line_code: str | None = None
    id: int
    created_at: datetime
    updated_at: datetime | None = None


class LogCreate(MaintenanceLogCreate, ItemsInput):
    equipment_code: Code
    cycle_days: int | None = Field(None, ge=0, le=2147483647)


class LogUpdate(MaintenanceLogUpdate, ItemsInput):
    equipment_code: Code = Field(default=None, description="Omit to preserve the stored value.")
    cycle_days: int | None = Field(None, ge=0, le=2147483647)


class PublicLogCreate(LogCreate):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "equipmentCode": "FEED-01", "maintenanceType": "daily", "lastDate": "2026-11-30", "operator": "Operator A"
    }]})
    maintenance_type: str | None = Field(None, max_length=50)
    content: str | None = Field(None, max_length=500)
    last_date: StrictDate | None = None
    next_date: StrictDate | None = None
    cycle_days: int | None = Field(None, ge=0, le=2147483647)
    status: str = Field("pending", min_length=1, max_length=20)
    operator: str | None = Field(None, max_length=100)
    remark: str | None = Field(None, max_length=500)


class LogOutput(MaintenanceLogResponse, RecordOutput):
    pass


class FaultCreate(ItemsInput):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "lineCode": "LINE-01", "taskNo": "TASK-001",
        "equipmentCode": "FEED-01", "faultCode": "ENC-04", "faultName": "Encoder signal lost",
        "occurredAt": "2026-11-30T10:01:00+08:00"
    }]})
    equipment_code: Code
    fault_name: Name
    fault_code: Code | None = None
    occurred_at: OffsetDateTime
    recovered_at: OffsetDateTime | None = None
    status: FaultStatus = "open"


class FaultUpdate(ItemsInput):
    model_config = ConfigDict(extra="forbid")
    equipment_code: Code | None = None
    fault_name: Name | None = None
    fault_code: Code | None = None
    occurred_at: OffsetDateTime | None = None
    recovered_at: OffsetDateTime | None = None
    status: FaultStatus | None = None


# 保留已发布的公有故障请求 schema 名称。
class PublicFaultCreate(FaultCreate):
    pass


class FaultOutput(RecordOutput):
    id: int
    equipment_code: str
    fault_name: str
    fault_code: str | None
    occurred_at: datetime
    recovered_at: datetime | None
    status: FaultStatus
    created_at: datetime
    updated_at: datetime | None


class FieldRead(ApiSchema):
    field_key: FieldKey
    label_zh: Label
    label_en: Label
    value_type: Literal["string", "number", "boolean"]
    required: bool = False
    writable_via_api: bool = False


class FieldWrite(FieldRead):
    model_config = ConfigDict(extra="forbid")
    enabled: bool = True
    show_in_list: bool = True
    sort_order: int = Field(0, ge=0, le=65535)
    editable_on_web: bool = True


class FieldSet(ApiSchema):
    model_config = ConfigDict(extra="forbid")
    fields: list[FieldWrite]


class PublicFieldsResult(ApiSchema):
    record_type: RecordType
    fields: list[FieldRead]


class FieldsResult(ApiSchema):
    record_type: RecordType
    fields: list[FieldWrite]


class Created(ApiSchema):
    id: int


T = TypeVar("T")


class Page(ApiSchema, Generic[T]):
    items: list[T]
    page: int
    page_size: int
    total: int


class PrivatePage(Page[T], Generic[T]):
    field_definitions: list[FieldWrite]


class TypedPrivatePage(PrivatePage[T], Generic[T]):
    type_options: list[TypeOption]


class RecordEnvelope(SuccessResponse, Generic[T]):
    data: T

    # 父类序列化器会递归转换动态字段键，已类型化的响应直接保留 Pydantic 输出。

    @field_serializer("data", mode="wrap")
    def serialize_data(self, value, handler):
        return handler(value)


class Pagination(ApiSchema):
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)
    source: str | None = None


class PageQuery(Pagination):
    task_no: TaskNo | None = None
    line_code: Code | None = None


class PrivateStopQuery(PageQuery):
    page_size: int = Field(20, ge=1)
    line_code: str | None = None
    status: str | None = None
    shift: str | None = None
    stop_type: str | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None


class PrivateFaultQuery(PageQuery):
    equipment_code: str | None = None
    status: FaultStatus | None = None
    start_time: OffsetDateTime | None = None
    end_time: OffsetDateTime | None = None


class PrivateLogQuery(PageQuery):
    equipment_code: Code | None = None
    maintenance_type: str | None = None
    status: str | None = None
    start_date: StrictDate | None = None
    end_date: StrictDate | None = None

    @model_validator(mode="before")
    @classmethod
    def reject_retired_filters(cls, data):
        if isinstance(data, dict) and {"maintenanceId", "maintenance_id", "equipmentName", "equipment_name"}.intersection(data):
            raise ValueError("Retired maintenance item filter")
        return data


class TimeFilters(Pagination):
    model_config = ConfigDict(extra="forbid")
    start: OffsetDateTime | None = Field(None, alias="from")
    end: OffsetDateTime | None = Field(None, alias="to")


class PublicTimeQuery(TimeFilters, PageQuery):
    pass


class PublicFaultQuery(PublicTimeQuery):
    equipment_code: Code | None = None


class DateFilters(Pagination):
    status: str | None = None
    model_config = ConfigDict(extra="forbid")
    start: StrictDate | None = Field(None, alias="from")
    end: StrictDate | None = Field(None, alias="to")


class PublicDateQuery(DateFilters, PageQuery):
    equipment_code: Code | None = None

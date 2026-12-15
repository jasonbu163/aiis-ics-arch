"""排班 API 输入及固定响应投影。"""
from datetime import date as Day
from datetime import datetime, time
import re
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import AfterValidator, AwareDatetime, BeforeValidator, ConfigDict, Field, StringConstraints, StrictFloat, StrictInt, StrictStr, WithJsonSchema, field_validator

from common.integration.envelope import BUSINESS_TIMEZONE
from common.schema_base import ApiSchema

T = TypeVar("T")
Code = Annotated[str, StringConstraints(pattern=r"^[A-Za-z][A-Za-z0-9_.-]{0,49}$")]
FieldKey = Annotated[str, StringConstraints(pattern=r"^[A-Za-z][A-Za-z0-9_]{0,63}$")]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Remark = Annotated[str, StringConstraints(max_length=500)]
ItemValue = StrictStr | StrictInt | StrictFloat | None
Items = dict[FieldKey, ItemValue]
TeamStatus = Literal["active", "inactive"]
Scope = Literal["record", "shift"]
FieldType = Literal["string", "number"]
VersionStatus = Literal["draft", "pending", "current", "disabling", "history", "disabled"]


_OFFSET_INSTANT = r"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$"


def require_offset_instant(value):
    if not isinstance(value, str) or not re.fullmatch(_OFFSET_INSTANT, value):
        raise ValueError("Expected an RFC 3339 date-time with an explicit offset")
    return value


def normalize_match_instant(value):
    try:
        instant = value.astimezone(BUSINESS_TIMEZONE)
    except OverflowError:
        raise ValueError("Timestamp outside the Shanghai storage range") from None
    if instant.year < 1000:
        raise ValueError("Timestamp outside the Shanghai storage range")
    return instant


MatchInstant = Annotated[
    AwareDatetime,
    BeforeValidator(require_offset_instant),
    AfterValidator(normalize_match_instant),
    WithJsonSchema({"type": "string", "format": "date-time", "pattern": _OFFSET_INSTANT}),
]


class Input(ApiSchema):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class Envelope(ApiSchema, Generic[T]):
    """只对 schema 字段用别名，保留 items 中的自定义键。"""

    code: int = 200
    message: str = "success"
    data: T
    timestamp: int = Field(default_factory=lambda: int(datetime.now().timestamp() * 1000))


class Page(ApiSchema, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int


class RecordQuery(Input):
    start_date: Day | None = None
    end_date: Day | None = None
    source: str | None = Field(default=None, max_length=64)
    page: int = Field(default=1, ge=1, le=1_000_000)
    page_size: int = Field(default=20, ge=1, le=100)


class EnabledInput(Input):
    enabled: bool


class TeamStatusInput(Input):
    status: TeamStatus


class TeamInput(TeamStatusInput):
    team_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
    leader: str | None = Field(default=None, max_length=50)
    members: int = Field(default=0, ge=0, le=2_147_483_647)
    phone: str | None = Field(default=None, max_length=20)


class PublicTeam(ApiSchema):
    id: int
    team_name: str
    leader: str | None
    members: int
    status: TeamStatus


class TeamOut(PublicTeam):
    phone: str | None


class FieldInput(EnabledInput):
    field_key: FieldKey
    label_zh: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    label_en: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    value_type: FieldType = "string"
    value_scope: Scope
    multiline: bool = False
    required: bool = False
    enabled: bool = True
    show_in_list: bool = False
    sort_order: int = Field(default=0, ge=0, le=2_147_483_647)


class FieldOut(FieldInput):
    id: int


class VersionInput(Input):
    version_code: Code
    name: Name
    remark: Remark | None = None


class ActivateInput(Input):
    effective_from: Day


class DisableInput(Input):
    disabled_from: Day


class VersionOut(ApiSchema):
    id: int
    version_code: str
    name: str
    remark: str | None
    effective_from: Day | None
    disabled_from: Day | None
    status: VersionStatus
    enabled_shifts: int
    total_shifts: int


class ShiftInput(EnabledInput):
    shift_code: Code
    shift_name: Name
    start_time: time = Field(description="Asia/Shanghai local clock without an offset.", examples=["08:00:00"])
    end_time: time = Field(description="Asia/Shanghai local clock without an offset. See endDayOffset.", examples=["20:00:00"])
    end_day_offset: Literal[0, 1] = Field(default=0, description="0 for the start date, 1 for the next Shanghai business date.")
    enabled: bool = True
    sort_order: int = Field(default=0, ge=0, le=2_147_483_647)

    @field_validator("start_time", "end_time")
    @classmethod
    def local_clock(cls, value: time):
        if value.tzinfo is not None or value.microsecond:
            raise ValueError("Expected a Shanghai local clock with at most second precision")
        return value


class ShiftOut(ShiftInput):
    id: int
    version_id: int


class EffectiveConfig(ApiSchema):
    date: Day = Field(description="Business date in Asia/Shanghai (YYYY-MM-DD).")
    version: VersionOut | None
    shifts: list[ShiftOut]
    fields: list[FieldOut]


class CreateShift(Input):
    shift_code: Code
    team_id: int = Field(gt=0)
    items: Items = Field(default_factory=dict, max_length=256)


class CreateRecord(Input):
    date: Day = Field(description="Business date in Asia/Shanghai (YYYY-MM-DD).")
    version_id: int | None = Field(default=None, gt=0)
    remark: Remark | None = None
    items: Items = Field(default_factory=dict, max_length=256)
    shifts: list[CreateShift] = Field(min_length=1)


class PushRecord(CreateRecord):
    external_ref: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=128)]

    model_config = ConfigDict(json_schema_extra={
        "examples": [{
            "externalRef": "fixture-20261203-1", "date": "2026-12-03", "versionId": 1,
            "items": {"plannedChecks": 8},
            "shifts": [
                {"shiftCode": "day", "teamId": 2, "items": {"workContent": "Inspect the feeder."}},
                {"shiftCode": "night", "teamId": 4, "items": {"workContent": "Review cooling circuit."}},
            ],
        }],
    })


class PatchShift(Input):
    shift_code: Code
    items: Items = Field(default_factory=dict, max_length=256)


class PatchRecord(Input):
    items: Items = Field(default_factory=dict, max_length=256)
    shifts: list[PatchShift] = Field(default_factory=list)


class ShiftSnapshot(ApiSchema):
    id: int
    shift_code: str
    shift_name: str
    team_id: int | None
    team_name: str | None
    leader: str | None
    members: str | None
    starts_at: AwareDatetime | None = Field(
        description="Recorded start timestamp in Asia/Shanghai with offset +08:00. Null for unverified legacy times.",
        examples=["2026-12-14T20:00:00+08:00"],
    )
    ends_at: AwareDatetime | None = Field(
        description="Recorded end timestamp in Asia/Shanghai with offset +08:00. Null for unverified legacy times.",
        examples=["2026-12-15T08:00:00+08:00"],
    )
    items: Items


class PublicRecord(ApiSchema):
    id: int
    date: Day = Field(validation_alias="schedule_date", description="Asia/Shanghai date on which the scheduled shift starts.")
    version_id: int | None
    source: str
    external_ref: str | None
    remark: str | None
    items: Items
    shifts: list[ShiftSnapshot]


class RecordOut(PublicRecord):
    legacy_shift_id: int | None
    created_at: datetime | None
    updated_at: datetime | None


class PrivatePage(Page[RecordOut]):
    can_write: bool
    sources: list[str]


class CalendarDay(ApiSchema):
    date: Day = Field(description="Business date in Asia/Shanghai (YYYY-MM-DD).")
    records: list[RecordOut]


class Created(ApiSchema):
    id: int
    date: Day = Field(validation_alias="schedule_date", description="Asia/Shanghai date on which the scheduled shift starts.")
    version_id: int | None
    source: str
    external_ref: str | None
    shift_count: int
    created: bool


class Match(ShiftSnapshot):
    record_id: int
    schedule_date: Day


class Matches(ApiSchema):
    matches: list[Match]

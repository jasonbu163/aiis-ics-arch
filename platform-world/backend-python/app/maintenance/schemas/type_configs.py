"""维保类型配置的管理输入、业务选项和公有查询合同。"""
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import ConfigDict, Field, StringConstraints

from app.maintenance.record_domain import TYPE_CODE_PATTERN
from common.schema_base import ApiSchema


TypeConfigKind = Literal["stop-records", "maintenance-logs"]
TypeCode = Annotated[str, StringConstraints(pattern=TYPE_CODE_PATTERN)]
TypeLabel = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
SortOrder = Annotated[int, Field(strict=True, ge=0, le=65535)]


class PublicTypeOption(ApiSchema):
    code: TypeCode
    label_zh: TypeLabel
    label_en: TypeLabel
    sort_order: SortOrder


class TypeOption(PublicTypeOption):
    enabled: bool


class TypeConfig(TypeOption):
    remark: str | None


class TypeConfigUpdate(ApiSchema):
    model_config = ConfigDict(extra="forbid")

    label_zh: TypeLabel
    label_en: TypeLabel
    sort_order: SortOrder = 0
    enabled: bool = True
    remark: str | None = Field(None, max_length=500)


class TypeConfigCreate(TypeConfigUpdate):
    code: TypeCode


Option = TypeVar("Option")


class TypeConfigsResult(ApiSchema, Generic[Option]):
    record_type: TypeConfigKind
    items: list[Option]

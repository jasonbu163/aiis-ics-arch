"""采样组目录管理的严格输入与 Energy Swagger 响应。"""
from typing import Annotated

from pydantic import Field, StringConstraints

from ..schemas import Input, Key


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=128)]
SortOrder = Annotated[int, Field(ge=-9007199254740991, le=9007199254740991)]


class CreateEnergySamplingGroup(Input):
    group_key: Key
    name_zh: Name
    name_en: Name
    sort_order: SortOrder = 0
    enabled: bool = True


class PatchEnergySamplingGroup(Input):
    name_zh: Name = Field(default_factory=str)
    name_en: Name = Field(default_factory=str)
    sort_order: SortOrder = Field(default_factory=int)
    enabled: bool = Field(default_factory=bool)


class EnergySamplingGroupResponse(Input):
    code: int
    message: str
    data: CreateEnergySamplingGroup


class EnergySamplingGroupListResponse(Input):
    code: int
    message: str
    data: list[CreateEnergySamplingGroup]


class EnergySamplingGroupError(Input):
    code: int
    message: str
    data: None
    error_code: str


GROUP_READ_ERRORS = {
    status: {"description": description, "model": EnergySamplingGroupError}
    for status, description in (
        (401, "User Bearer required"), (403, "Administrator permission required"),
        (503, "Energy data unavailable or commit result unknown"),
    )
}
GROUP_CHANGE_ERRORS = {
    **GROUP_READ_ERRORS,
    422: {"description": "Invalid request", "model": EnergySamplingGroupError},
}
GROUP_CREATE_ERRORS = {**GROUP_CHANGE_ERRORS, 409: {"description": "Group key already exists", "model": EnergySamplingGroupError}}
GROUP_PATCH_ERRORS = {**GROUP_CHANGE_ERRORS, 404: {"description": "Group not found", "model": EnergySamplingGroupError}}

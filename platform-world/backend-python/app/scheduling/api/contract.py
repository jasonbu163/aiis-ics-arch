"""排班 Swagger 响应和授权，分别描述平台会话与公有合同。"""
from typing import Any, Literal

from pydantic import BaseModel

from app.scheduling.errors import SchedulingError as Error
from app.scheduling.schemas.records import Envelope
from common.schema_base import ApiSchema


class AuthFailure(BaseModel):
    detail: str


class RequestIssue(BaseModel):
    loc: list[str | int]
    msg: str
    type: str
    input: Any = None
    ctx: dict[str, Any] | None = None


class RequestValidationFailure(BaseModel):
    detail: list[RequestIssue]


class DomainFailure(ApiSchema):
    code: int
    message: str
    error_code: Error
    data: None


class InvalidSchedulingInput(DomainFailure):
    code: Literal[422]
    error_code: Literal[Error.INVALID]


class SchedulingNotFound(DomainFailure):
    code: Literal[404]
    error_code: Literal[Error.NOT_FOUND]


class SchedulingConflict(DomainFailure):
    code: Literal[409]
    error_code: Literal[Error.CONFLICT, Error.NO_VERSION, Error.STALE_VERSION, Error.REPLAY_CONFLICT]


class SchedulingNotAdopted(DomainFailure):
    code: Literal[503]
    error_code: Literal[Error.NOT_ADOPTED]


AUTH_RESPONSES = {
    401: {"model": AuthFailure, "description": "Missing or invalid credentials"},
    403: {"model": AuthFailure, "description": "Required permission is absent"},
}


def user_contract(permission, output):
    return {
        "response_model": Envelope[output] | DomainFailure,
        "description": f"Requires a platform session and {permission}, or a platform administrator. "
                       "Domain failures use the platform HTTP 200 error envelope; inspect code and errorCode.",
        "openapi_extra": {"x-scheduling-permission": permission},
    }


def public_contract(*, validation=False, domain_validation=False, missing=False, conflict=False):
    responses = {}
    if validation:
        schema = RequestValidationFailure | InvalidSchedulingInput if domain_validation else RequestValidationFailure
        responses[422] = {
            "model": schema,
            "description": (
                "Request validation (detail array) or Scheduling domain validation (scheduling.invalid)."
                if domain_validation else "Request validation failed (detail array)."
            ),
        }
    if missing:
        responses[404] = {"model": SchedulingNotFound, "description": "Record not found (scheduling.not_found)."}
    if conflict:
        responses[409] = {
            "model": SchedulingConflict,
            "description": "External reference replay conflicted, no version was effective, the version was stale, "
                           "or the new record conflicted.",
        }
    return {
        "description": "No caller credentials are required. Scheduling must be adopted.",
        "openapi_extra": {"security": []},
        "responses": responses,
    }

"""登记管理、免 Token 写入与可写指标发现的 HTTP 合同。"""
from typing import Annotated, Literal

from pydantic import Field

from ..schemas import Input

SOURCE_PATTERN = r"^[A-Za-z0-9_.-]{1,64}$"
SourceKey = Annotated[str, Field(pattern=SOURCE_PATTERN, min_length=1, max_length=64)]
Name = Annotated[str, Field(min_length=1, max_length=128)]


class CreateWriteSource(Input):
    source_key: SourceKey
    name: Name | None = None
    enabled: bool = True


class PatchWriteSource(Input):
    name: Name | None = None
    enabled: bool | None = None


WRITE_REQUEST = {
    "requestBody": {"required": True, "content": {"application/json": {"schema": {
        "type": "object", "additionalProperties": False,
        "required": ["sourceKey", "target", "taskNo", "observedAt", "items"],
        "properties": {
            "sourceKey": {"type": "string", "pattern": SOURCE_PATTERN},
            "target": {"enum": ["latest", "history"]},
            "taskNo": {"type": "string"},
            "observedAt": {"type": "string", "format": "date-time"},
            "items": {"type": "object", "minProperties": 1, "additionalProperties": {
                "type": "object",
                "additionalProperties": {"type": ["number", "boolean", "string"]},
            }},
        },
    }}}},
}


_ENERGY_GROUP = {
    "type": "object", "required": ["values"], "additionalProperties": False,
    "properties": {
        "values": {"type": "object", "minProperties": 1, "additionalProperties": {"type": "number"}},
        "quality": {"enum": ["good", "bad", "unknown", None]},
        "intervalStartAt": {"type": "string", "format": "date-time"},
        "intervalEndAt": {"type": "string", "format": "date-time"},
    },
}

ENERGY_WRITE_REQUEST = {
    "security": [],
    "requestBody": {"required": True, "content": {"application/json": {"schema": {
        "type": "object", "additionalProperties": False,
        "required": ["sourceKey", "target", "observedAt", "items"],
        "properties": {
            "sourceKey": {"type": "string", "pattern": SOURCE_PATTERN},
            "target": {"const": "energy"},
            "taskNo": {"type": ["string", "null"], "description": "Optional ASCII task number. Trim and uppercase to match [A-Z0-9_.-]{1,50}."},
            "observedAt": {"type": "string", "format": "date-time"},
            "items": {"type": "object", "minProperties": 1, "description": "Sampling group key, then meter ID.",
                      "additionalProperties": {
                "type": "object", "minProperties": 1, "additionalProperties": _ENERGY_GROUP,
            }},
        },
    }}}},
}

_ENERGY_RECEIPT = {
    "type": "object", "required": ["sourceKey", "target", "observedAt", "outcome", "receiptId", "records"],
    "properties": {
        "sourceKey": {"type": "string", "pattern": SOURCE_PATTERN},
        "target": {"const": "energy"}, "observedAt": {"type": "string", "format": "date-time"},
        "outcome": {"const": "stored"}, "receiptId": {"type": "string"},
        "records": {"type": "array", "minItems": 1, "items": {
            "type": "object", "required": ["meterId", "groupKey", "recordId"],
            "properties": {key: {"type": "string"} for key in ("meterId", "groupKey", "recordId")},
        }},
    },
}

ENERGY_WRITE_REQUEST["responses"] = {
    "200": {"description": "Stored or replayed batch", "content": {"application/json": {"schema": {
        "type": "object", "required": ["code", "message", "data"],
        "properties": {"code": {"const": 200}, "message": {"type": "string"}, "data": _ENERGY_RECEIPT},
    }}}},
    **{status: {"description": description, "content": {"application/json": {"schema": {
        "type": "object", "required": ["code", "message", "data", "errorCode"],
        "properties": {"code": {"const": int(status)}, "message": {"type": "string"},
                       "data": {"type": "null"}, "errorCode": {"type": "string"}},
    }}}} for status, description in (
        ("403", "Source not enabled"), ("409", "Batch identity conflict"), ("413", "Payload too large"),
        ("415", "Unsupported media type"), ("422", "Invalid batch"), ("503", "Unavailable or commit unknown"),
    )},
}

ENERGY_WRITE_REQUEST["requestBody"]["content"]["application/json"]["example"] = {
    "sourceKey": "energy008-manual",
    "target": "energy",
    "taskNo": "ENERGY-ACCEPT-20261128",
    "observedAt": "2026-11-28T08:00:00+08:00",
    "items": {
        "electricity": {
            "meter-01": {"quality": "good", "values": {"totalEnergy": 1300}},
            "meter-02": {"quality": "good", "values": {"totalEnergy": 820}},
            "meter-03": {"quality": "good", "values": {"totalEnergy": 480}},
        },
        "industrial_water": {"water-01": {"quality": "good", "values": {"totalVolume": 217}}},
        "hydrogen": {"hydrogen-01": {"quality": "good", "values": {"totalVolume": 512}}},
        "argon": {"argon-01": {"quality": "good", "values": {"totalVolume": 705}}},
        "natural_gas": {"natural-gas-01": {"quality": "good", "values": {"totalVolume": 940}}},
    },
}
ENERGY_WRITE_REQUEST["responses"]["200"]["content"]["application/json"]["example"] = {
    "code": 200,
    "message": "success",
    "data": {
        "sourceKey": "energy008-manual",
        "target": "energy",
        "observedAt": "2026-11-28T08:00:00.000000+08:00",
        "outcome": "stored",
        "receiptId": "1",
        "records": [
            {"meterId": "argon-01", "groupKey": "argon", "recordId": "1"},
            {"meterId": "hydrogen-01", "groupKey": "hydrogen", "recordId": "2"},
            {"meterId": "meter-01", "groupKey": "electricity", "recordId": "3"},
            {"meterId": "meter-02", "groupKey": "electricity", "recordId": "4"},
            {"meterId": "meter-03", "groupKey": "electricity", "recordId": "5"},
            {"meterId": "natural-gas-01", "groupKey": "natural_gas", "recordId": "6"},
            {"meterId": "water-01", "groupKey": "industrial_water", "recordId": "7"},
        ],
    },
}


class ObservationDefinition(Input):
    group_key: str
    metric_key: str
    value_type: Literal["number", "boolean", "string"]
    unit: str | None


class EnergyDefinition(Input):
    metric_key: str
    value_type: Literal["number"]
    quantity_key: str
    measurement_mode: Literal["cumulative", "instantaneous", "interval"]
    unit: str | None


class ObservationDefinitions(Input):
    definitions: list[ObservationDefinition]


class EnergyDefinitions(Input):
    definitions: list[EnergyDefinition]


class ObservationDefinitionResponse(Input):
    code: Literal[200]
    message: Literal["success"]
    data: ObservationDefinitions


class EnergyDefinitionResponse(Input):
    code: Literal[200]
    message: Literal["success"]
    data: EnergyDefinitions


class DefinitionError(Input):
    code: int
    message: str
    data: None
    error_code: str


DEFINITION_ERRORS = {
    403: {"description": "Write source not enabled", "model": DefinitionError},
    422: {"description": "Invalid query", "model": DefinitionError},
    503: {"description": "Configuration or storage unavailable", "model": DefinitionError},
}

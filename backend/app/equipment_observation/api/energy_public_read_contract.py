"""公有能耗 GET 的 OpenAPI 回包。"""

_SAMPLE = {
    "type": "object", "additionalProperties": False,
    "required": ["meterId", "groupKey", "observedAt", "quality", "values"],
    "dependentRequired": {"intervalStartAt": ["intervalEndAt"], "intervalEndAt": ["intervalStartAt"]},
    "properties": {
        "meterId": {"type": "string"},
        "groupKey": {"type": "string"},
        "observedAt": {"type": "string", "format": "date-time"},
        "quality": {"enum": ["good", "bad", "unknown"]},
        "intervalStartAt": {"type": "string", "format": "date-time"},
        "intervalEndAt": {"type": "string", "format": "date-time"},
        "values": {"type": "object", "additionalProperties": {"type": "number"}},
    },
}


def _response(status, description, payload):
    data_key = "data" if status == 200 else "errorCode"
    fields = {"code": {"const": status}, "message": {"type": "string"}, "data": {"type": "null"}}
    fields[data_key] = payload
    return {"description": description, "content": {"application/json": {"schema": {
        "type": "object", "additionalProperties": False, "required": list(fields), "properties": fields,
    }}}}


def _contract(description, **paging):
    fields = {"items": {"type": "array", "items": _SAMPLE}, **paging}
    return {
        "200": _response(200, description, {"type": "object", "additionalProperties": False,
                                           "required": list(fields), "properties": fields}),
        "422": _response(422, "Invalid sample query", {"type": "string"}),
        "503": _response(503, "Energy data unavailable", {"const": "equipment_observation.not_ready"}),
    }


LATEST_ENERGY_READ = _contract("Latest stored sample for each matching meter and group")
ENERGY_HISTORY_READ = _contract(
    "Stored samples and pagination metadata",
    total={"type": "integer", "minimum": 0},
    page={"type": "integer", "minimum": 1},
    pageSize={"type": "integer", "minimum": 1, "maximum": 100},
    totalPages={"type": "integer", "minimum": 0},
)


_TASK = {"type": "string", "pattern": "^[A-Z0-9_.-]{1,50}$"}
_NULLABLE_TIME = {"type": ["string", "null"], "format": "date-time"}
_USAGE_FIELDS = {
    "meterId": {"type": "string"}, "groupKey": {"type": "string"}, "metricKey": {"type": "string"},
    "measurementMode": {"enum": ["cumulative", "interval", "instantaneous"]}, "unit": {"type": ["string", "null"]},
    "state": {"enum": ["observed", "incomplete", "reading"]},
    "reason": {"enum": [
        None, "instantaneous_not_usage", "unit_unknown", "insufficient_samples", "task_boundary",
        "continuity_unknown", "gap_rule_unknown", "bad_or_missing_sample", "same_time_conflict",
        "sample_gap", "counter_decreased", "interval_overlap", "interval_gap", "amount_out_of_range",
    ]},
    "amount": {"type": ["number", "null"]}, "from": _NULLABLE_TIME, "to": _NULLABLE_TIME,
    "latest": {"type": ["number", "null"]}, "latestObservedAt": _NULLABLE_TIME,
}

ENERGY_TASK_USAGE_READ = {
    "200": _response(200, "Observed energy usage by task", {
        "type": "object", "additionalProperties": False, "required": ["taskNo", "items"],
        "properties": {"taskNo": _TASK, "items": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "required": list(_USAGE_FIELDS), "properties": _USAGE_FIELDS,
        }}},
    }),
    "422": _response(422, "Invalid task usage query", {
        "enum": ["equipment_observation.invalid_request", "equipment_observation.invalid_task"],
    }),
    "503": _response(503, "Energy data unavailable", {"const": "equipment_observation.not_ready"}),
}

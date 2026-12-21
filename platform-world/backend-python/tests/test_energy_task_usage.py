"""能耗任务用量的纯规则、请求规范化和发布合同自检。"""

from common.project_paths import repository_root
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path

from types import SimpleNamespace
import json

from fastapi import FastAPI
import pytest

from app.equipment_observation.api.routes import router
from app.equipment_observation.domain import ObservationError
from app.equipment_observation.services.async_energy_task_usage import _item
from app.equipment_observation.services.energy_registered_ingest import normalize


pytestmark = pytest.mark.no_db
BASE = datetime(2026, 11, 27, 11)
CONTRACTS = repository_root(Path(__file__).resolve().parents[1]) / "contracts/published/http-api"
TASK_USAGE = "/integration/energy/consumption/task-usage"
REGISTERED = "/integration/energy/consumption/registered-samples"


def stamp(minute):
    return BASE + timedelta(minutes=minute)


def sample(minute, value, *, quality="good", span=None, record_id=0):
    left, right = span if span is not None else (None, None)
    return SimpleNamespace(id=record_id, observed_at=stamp(minute), quality=quality,
                           interval_start_at=stamp(left) if left is not None else None,
                           interval_end_at=stamp(right) if right is not None else None,
                           local_values={} if value is None else {"01": value})


def metric(mode, *, unit="kWh", rules=None):
    return SimpleNamespace(meter_id="meter-01", group_key="electricity", metric_key="totalEnergy",
                           measurement_mode=mode, slot_no=1, unit=unit,
                           rules={"continuityConfirmed": True, "maxGapSeconds": 120} if rules is None else rules)


@pytest.mark.parametrize(("rows", "others", "rules", "reason", "amount", "latest"), [
    ([sample(1, 1000), sample(3, 1010)], [], None, None, 10, 1010),
    ([sample(1, 1000), sample(2, 1000)], [], None, None, 0, 1000),
    ([sample(1, 1000)], [], None, "insufficient_samples", None, 1000),
    ([sample(1, 1000), sample(1, 1000), sample(2, 1010)], [], None, None, 10, 1010),
    ([sample(1, 1000), sample(1, 1001), sample(2, 1010)], [], None, "same_time_conflict", None, 1010),
    ([sample(1, 1000), sample(2, 1010), sample(2, 1011)], [], None, "same_time_conflict", None, None),
    ([sample(1, 1000), sample(2, 999)], [], None, "counter_decreased", None, 999),
    ([sample(1, 1000), sample(2, 1001, quality="unknown")], [], None, "bad_or_missing_sample", None, None),
    ([sample(1, 1000), sample(2, None)], [], None, "bad_or_missing_sample", None, None),
    ([sample(1, 1000), sample(2, 1001)], [], {}, "continuity_unknown", None, 1001),
    ([sample(1, 1000), sample(2, 1001)], [], {"continuityConfirmed": True}, "gap_rule_unknown", None, 1001),
    ([sample(1, 1000), sample(4, 1001)], [], None, "sample_gap", None, 1001),
    ([sample(1, 1000), sample(3, 1010)], [sample(1, None)], None, "task_boundary", None, 1010),
])
def test_cumulative(rows, others, rules, reason, amount, latest):
    item = _item(metric("cumulative", rules=rules), rows, others)
    assert (item["reason"], item["amount"], item["latest"]) == (reason, amount, latest)
    assert (item["from"] is not None, item["to"] is not None) == (amount is not None,) * 2
    assert (item["latestObservedAt"] is not None) == (latest is not None)


@pytest.mark.parametrize(("rows", "others", "reason", "amount"), [
    ([sample(2, 2.5, span=(1, 2))], [], None, 2.5),
    ([sample(2, 2.5, span=(1, 2)), sample(3, -0.5, span=(2, 3))], [], None, 2),
    ([sample(2, 2.5, span=(1, 2)), sample(4, 1, span=(3, 4))], [], "interval_gap", None),
    ([sample(3, 2.5, span=(1, 3)), sample(4, 1, span=(2, 4))], [], "interval_overlap", None),
    ([sample(3, 2.5, span=(1, 3), record_id=2), sample(4, 1, span=(1, 3), record_id=3),
      sample(5, 1, span=(1, 3), record_id=1, quality="bad")], [], "bad_or_missing_sample", None),
    ([sample(3, 2.5, span=(1, 3)), sample(4, None, span=(2, 4))], [], "bad_or_missing_sample", None),
    ([sample(2, 2.5, span=(1, 2)), sample(3, 1, span=(2, None))], [], "bad_or_missing_sample", None),
    ([sample(2, 2.5, span=(1, 2)), sample(3, 1, span=(3, 2))], [], "bad_or_missing_sample", None),
    ([sample(3, 2.5, span=(1, 3))], [sample(4, 1, span=(2, 4))], "task_boundary", None),
    ([sample(2, 2.5, span=(1, 2))], [sample(4, 1, span=(2, 4))], None, 2.5),
    ([sample(2, 1e308, span=(1, 2)), sample(3, 1e308, span=(2, 3))], [], "amount_out_of_range", None),
    ([sample(2, 1e308, span=(1, 2)), sample(3, 1e-320, span=(2, 3))], [], "amount_out_of_range", None),
])
def test_interval(rows, others, reason, amount):
    item = _item(metric("interval"), rows, others)
    assert (item["reason"], item["amount"]) == (reason, amount)
    assert (item["from"] is not None, item["to"] is not None) == (amount is not None,) * 2


def test_unit_reason_precedes_boundary_and_zero_instantaneous():
    rows = [sample(1, 0), sample(2, 0)]
    other = [sample(1, None)]
    for unit in (None, ""):
        missing = _item(metric("cumulative", unit=unit), rows, other)
        assert (missing["reason"], missing["unit"]) == ("unit_unknown", None)
    assert _item(metric("cumulative"), rows, other)["reason"] == "task_boundary"
    item = _item(metric("instantaneous"), rows, other)
    assert (item["state"], item["reason"], item["amount"], item["latest"], item["latestObservedAt"]) == (
        "reading", "instantaneous_not_usage", None, 0, "2026-11-27T11:02:00.000000+08:00")
    assert _item(metric("instantaneous"), [sample(1, None)], []) is None


def test_task_number_normalization_and_legacy_digest():
    document = {"sourceKey": "line", "target": "energy", "observedAt": "2026-11-27T11:01:00+08:00",
                "items": {"meter-01": {"electricity": {"quality": "good", "values": {"totalEnergy": 1000}}}}}
    old = normalize(document)
    assert normalize(dict(document, taskNo=None)) == old
    tagged = normalize(dict(document, taskNo=" 000a "))
    assert tagged[0]["taskNo"] == "000A"
    assert tagged[2] != old[2] and tagged[3] == old[3]
    equivalent = dict(document, taskNo="000A", observedAt="2026-11-27T03:01:00Z",
                      items={"meter-01": {"electricity": {"quality": "good", "values": {"totalEnergy": Decimal("1000.0")}}}})
    assert normalize(equivalent)[2:4] == tagged[2:4]
    for invalid in ("", " ", "a" * 51, "任务", "x?", False, 23, []):
        with pytest.raises(ObservationError, match="invalid_task"):
            normalize(dict(document, taskNo=invalid))


def test_published_runtime_contracts_and_vectors():
    app = FastAPI()
    app.include_router(router, prefix="/api/v1")
    paths = app.openapi()["paths"]
    for contract, path, method in (("energy-public-reads-v1", TASK_USAGE, "get"),
                                   ("energy-registered-ingest", REGISTERED, "post")):
        published = json.loads((CONTRACTS / contract / "openapi-pw-api-r2.json").read_text())
        operation = paths["/api/v1" + path][method]
        snapshot = published["paths"][path][method]
        assert snapshot == operation
        assert operation["tags"] == ["Energy - Consumption - Integration"]
        if method == "get":
            assert operation["security"] == []
            vectors = json.loads((CONTRACTS / contract / "examples/task-usage.json").read_text())
            for vector in vectors:
                schema = operation["responses"][str(vector["status"])]["content"]["application/json"]["schema"]
                response = vector["response"]
                assert set(response) == set(schema["required"])
                assert response["code"] == schema["properties"]["code"]["const"]
                if vector["status"] == 200:
                    data_schema = schema["properties"]["data"]
                    assert set(response["data"]) == set(data_schema["required"])
                    assert all(set(item) == set(data_schema["properties"]["items"]["items"]["required"])
                               for item in response["data"]["items"])
                else:
                    error_schema = schema["properties"]["errorCode"]
                    assert response["message"] == response["errorCode"]
                    assert response["errorCode"] in (error_schema.get("enum") or [error_schema["const"]])
        else:
            vector = json.loads((CONTRACTS / contract / "examples/batch.json").read_text())
            schema = operation["requestBody"]["content"]["application/json"]["schema"]
            assert set(vector["request"]) == set(schema["required"]) | {"taskNo"}
            assert "null" in schema["properties"]["taskNo"]["type"]
            assert operation["security"] == []
            assert vector["path"] == "/api/v1" + path
            assert vector["request"] == operation["requestBody"]["content"]["application/json"]["example"]
            assert vector["response"] == operation["responses"]["200"]["content"]["application/json"]["example"]

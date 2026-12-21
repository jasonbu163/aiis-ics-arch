"""实际排班响应与生成的公有、私有接口合同回归。"""
import json
from pathlib import Path
from types import SimpleNamespace

from fastapi.testclient import TestClient
import pytest

from app.scheduling.api.contract import (
    InvalidSchedulingInput, RequestValidationFailure, SchedulingConflict,
    SchedulingNotAdopted, SchedulingNotFound,
)
from app.scheduling.config import scheduling_settings
from app.scheduling.crud.async_records import SchedulingStore
from core.registrar import create_app
from database import get_db


pytestmark = pytest.mark.no_db
PUBLIC = "/api/v1/integration/scheduling"
PRIVATE = "/api/v1/scheduling"


@pytest.fixture
def api(monkeypatch):
    app = create_app()

    async def absent(_stmt):
        return None

    app.dependency_overrides[get_db] = lambda: SimpleNamespace(scalar=absent)
    monkeypatch.setattr(scheduling_settings, "SCHEDULING_ADOPTED", True)
    return TestClient(app)


def response_schema(doc, path, method, status):
    return doc["paths"][PUBLIC + path][method]["responses"][str(status)]["content"]["application/json"]["schema"]


def check_response(doc, response, method, path, status, model):
    assert response.status_code == status
    assert model.model_validate(response.json())
    schema = response_schema(doc, path, method, status)
    alternatives = schema.get("anyOf", [schema])
    ref = f"#/components/schemas/{model.__name__}"
    assert {"$ref": ref} in alternatives
    required = doc["components"]["schemas"][model.__name__]["required"]
    assert set(required) <= set(response.json())
    props = doc["components"]["schemas"][model.__name__]["properties"]
    if "errorCode" in props:
        key = props["errorCode"]
        assert response.json()["errorCode"] in key.get("enum", [key.get("const")])


def test_live_error_shapes_are_documented(api, monkeypatch):
    doc = api.get("/openapi.json").json()
    records = PUBLIC + "/records"

    assert api.get(PRIVATE + "/records").status_code == 401
    bad_range = api.get(records, params={"startDate": "2026-12-15", "endDate": "2026-12-14"})
    check_response(doc, bad_range, "get", "/records", 422, InvalidSchedulingInput)
    check_response(doc, api.get(records, params={"page": "bad"}), "get", "/records", 422, RequestValidationFailure)

    check_response(doc, api.get(records + "/404"), "get", "/records/{id}", 404, SchedulingNotFound)
    check_response(doc, api.get(records + "/bad"), "get", "/records/{id}", 422, RequestValidationFailure)

    current = PUBLIC + "/current-shift"
    for bad_time in ("2026-12-14T01:00:00", "1734130800", "0001-01-01T00:00:00Z", "9999-12-31T23:00:00-02:00"):
        response = api.get(current, params={"at": bad_time})
        check_response(doc, response, "get", "/current-shift", 422, RequestValidationFailure)

    async def repeated_reference(*_args):
        return SimpleNamespace(request_hash="different-request")

    monkeypatch.setattr(SchedulingStore, "by_reference", repeated_reference)
    conflict = api.post(records, json={
        "date": "2026-12-14", "externalRef": "fixture-1", "shifts": [{"shiftCode": "day", "teamId": 1}],
    })
    check_response(doc, conflict, "post", "/records", 409, SchedulingConflict)
    check_response(doc, api.post(records, json={}), "post", "/records", 422, RequestValidationFailure)

    monkeypatch.setattr(scheduling_settings, "SCHEDULING_ADOPTED", False)
    check_response(doc, api.get(records), "get", "/records", 503, SchedulingNotAdopted)


def test_published_openapi_matches_running_route_contract(api):
    doc = api.get("/openapi.json").json()
    path = Path(__file__).resolve().parents[3] / "contracts/published/http-api/scheduling-v1/openapi.json"
    artifact = json.loads(path.read_text())
    public = {key: value for key, value in doc["paths"].items() if key.startswith(PUBLIC + "/")}
    for path, methods in artifact["paths"].items():
        for operation in methods.values():
            section = {"effective-config": "Configuration", "current-shift": "Shifts",
                       "teams": "Teams", "records": "Records"}[path.removeprefix(PUBLIC + "/").split("/")[0]]
            operation["tags"] = [f"Scheduling - {section} - Integration"]
    assert artifact["paths"] == public
    def referenced_schemas(node):
        if isinstance(node, list):
            return set().union(*(referenced_schemas(child) for child in node))
        if isinstance(node, dict):
            key = node.get("$ref", "").removeprefix("#/components/schemas/")
            return ({key} if key else set()) | set().union(*(referenced_schemas(child) for child in node.values()))
        return set()

    expected = set()
    pending = referenced_schemas(public)
    while pending:
        name = pending.pop()
        expected.add(name)
        pending |= referenced_schemas(doc["components"]["schemas"][name]) - expected
    assert set(artifact["components"]["schemas"]) == expected
    for name, value in artifact["components"]["schemas"].items():
        assert value == doc["components"]["schemas"][name]
    assert "securitySchemes" not in artifact["components"]
    assert "SchedulingMachineBearer" not in doc["components"]["securitySchemes"]
    assert {(path.removeprefix(PUBLIC), method) for path, methods in public.items() for method in methods} == {
        ("/records", "post"), ("/records", "get"), ("/records/{id}", "get"),
        ("/effective-config", "get"), ("/teams", "get"), ("/current-shift", "get"),
    }
    for path, operations in public.items():
        for operation in operations.values():
            assert operation["tags"][0].endswith(" - Integration"), path
            assert operation["security"] == [], path
            assert "x-scheduling-scope" not in operation
            assert not ({"401", "403"} & operation["responses"].keys())
            assert "503" in operation["responses"]

    private = [value for key, value in doc["paths"].items() if key.startswith(PRIVATE + "/")]
    assert len([operation for value in private for operation in value]) == 26
    for path in private:
        for operation in path.values():
            assert operation["tags"][0].startswith("Scheduling - ")
            assert operation["security"] == [{"HTTPBearer": []}]
            assert {"401", "403"} <= operation["responses"].keys()
            assert operation["x-scheduling-permission"] in {"scheduling.read", "scheduling.write", "scheduling.config"}
            assert {"$ref": "#/components/schemas/DomainFailure"} in operation["responses"]["200"]["content"]["application/json"]["schema"]["anyOf"]

    schema = artifact["components"]["schemas"]
    for field in ("startTime", "endTime"):
        assert "Asia/Shanghai local clock without an offset" in schema["ShiftOut"]["properties"][field]["description"]
    for shape in ("ShiftSnapshot", "Match"):
        for field in ("startsAt", "endsAt"):
            assert "+08:00" in schema[shape]["properties"][field]["description"]
    instant = public[PUBLIC + "/current-shift"]["get"]["parameters"][0]
    assert instant["name"] == "at" and instant["schema"]["format"] == "date-time"

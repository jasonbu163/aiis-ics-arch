"""维保 r1 的隔离 SQLite 迁移、HTTP 权限与自定义字段回归。"""

from common.project_paths import repository_root
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

from types import SimpleNamespace

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from fastapi import FastAPI, HTTPException, Request
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.auxiliary.models import StopRecord as LegacyStopRecord
from app.maintenance.api.machine_auth import settings
from app.maintenance.api.records import router
from app.maintenance.models import Maintenance, StopRecord
from core.deps import get_current_user
from database import get_db


pytestmark = pytest.mark.no_db
PUBLIC = "/api/v1/integration/maintenance"
KINDS = ("stop-records", "fault-logs", "maintenance-logs")


class SQLiteSession:
    """用项目现有同步驱动执行真实 SQLite SQL，无额外数据库依赖。"""

    def __init__(self, sync):
        self.sync = sync
        self.add = sync.add
        self.get_bind = sync.get_bind

    async def get(self, *args):
        return self.sync.get(*args)

    async def scalar(self, *args):
        return self.sync.scalar(*args)

    async def scalars(self, *args):
        return self.sync.scalars(*args)

    async def delete(self, obj):
        self.sync.delete(obj)

    async def commit(self):
        self.sync.commit()

    async def rollback(self):
        self.sync.rollback()


def upgrade(connection):
    path = Path(__file__).resolve().parents[1] / "alembic/versions/20261201_1300_63ee9a7124d0_maintenance_records.py"
    spec = spec_from_file_location("maintenance_revision", path)
    migration = module_from_spec(spec)
    spec.loader.exec_module(migration)
    with Operations.context(MigrationContext.configure(connection)):
        migration.upgrade()


@pytest.fixture
def isolated(monkeypatch):
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    with engine.begin() as conn:
        conn.exec_driver_sql("PRAGMA foreign_keys=ON")
        Maintenance.__table__.create(conn)
        conn.execute(text("INSERT INTO maintenance (id, name, code, status) VALUES (18, 'Feeder', 'FEED', 'normal')"))
        conn.exec_driver_sql("""
            CREATE TABLE stop_records (id INTEGER PRIMARY KEY, start_time DATETIME NOT NULL,
              end_time DATETIME, duration INTEGER, shift TEXT, operator TEXT, reason TEXT,
              stop_type TEXT, status TEXT NOT NULL, created_at DATETIME, updated_at DATETIME)
        """)
        conn.exec_driver_sql("""
            CREATE TABLE maintenance_logs (id INTEGER PRIMARY KEY, maintenance_id INTEGER NOT NULL REFERENCES maintenance(id),
              maintenance_type TEXT, content TEXT, last_date DATE, next_date DATE,
              cycle_days INTEGER, status TEXT NOT NULL, operator TEXT, remark TEXT,
              created_at DATETIME, updated_at DATETIME)
        """)
        conn.exec_driver_sql("""
            INSERT INTO stop_records VALUES
            (10, '2026-11-30 10:00:00.000000', '2026-11-30 10:00:59.000000', 1,
             'A', 'operator', 'legacy', 'scheduled', 'active', '2026-11-30 10:00:00.000000', NULL)
        """)
        conn.exec_driver_sql("""
            INSERT INTO maintenance_logs (id, maintenance_id, last_date, status, created_at)
            VALUES (11, 18, '2026-11-30', 'normal', '2026-11-30 10:00:00.000000')
        """)
        upgrade(conn)

    app = FastAPI()
    app.include_router(router, prefix="/api/v1")

    async def session():
        with Session(engine, expire_on_commit=False, autoflush=False) as sync:
            yield SQLiteSession(sync)

    async def user(request: Request):
        if role := request.headers.get("x-test-role"):
            return SimpleNamespace(role=role)
        raise HTTPException(401)

    app.dependency_overrides[get_db] = session
    app.dependency_overrides[get_current_user] = user
    app.state.role_api_permissions = {"operator": {"maintenance"}, "supervisor": {"auxiliary"}}
    monkeypatch.setattr(settings, "MAINTENANCE_MACHINE_GRANTS", {
        sha256(b"local-all").hexdigest(): {"source": "sma", "read": KINDS, "create": KINDS},
        sha256(b"local-read").hexdigest(): {"source": "reader", "read": ["stop-records"]},
        sha256(b"local-write").hexdigest(): {"source": "mes", "create": ["fault-logs"]},
    })
    try:
        yield TestClient(app), engine
    finally:
        engine.dispose()


def auth(key="local-all"):
    return {"Authorization": "Bearer " + key}


ADMIN = {"x-test-role": "admin"}


def test_three_types_and_field_contract(isolated):
    client, engine = isolated
    assert LegacyStopRecord is StopRecord
    for kind, value_type in zip(KINDS, ("number", "boolean", "string")):
        params = {"recordType": kind}
        field = {"fieldKey": "custom_Key", "labelZh": "扩展", "labelEn": kind,
                 "valueType": value_type, "required": True, "writableViaApi": True}
        saved = client.put("/api/v1/maintenance/field-configs", params=params, json={"fields": [field]}, headers=ADMIN)
        assert saved.status_code == 200, saved.text
        assert client.get(PUBLIC + "/field-configs", params=params, headers=auth()).json()["data"]["fields"][0]["valueType"] == value_type

    assert client.put("/api/v1/maintenance/field-configs", params={"recordType": KINDS[0]},
                      json={"fields": []}, headers={"x-test-role": "operator"}).status_code == 403
    assert client.get("/api/v1/stop-records", headers={"x-test-role": "operator"}).status_code == 403
    old = client.get("/api/v1/stop-records/10", headers={"x-test-role": "supervisor"}).json()["data"]
    assert old["lineCode"] is None and old["source"] is None and old["duration"] == 1
    legacy = client.post("/api/v1/stop-records", headers=ADMIN, json={"startTime": "2026-11-30 15:00:00"})
    assert legacy.status_code == 200 and legacy.json()["data"]["source"] == "web"
    assert client.post("/api/v1/stop-records", headers=ADMIN, json={"startTime": "2026-11-30 15:00:00", "items": {}}).status_code == 422

    payloads = [
        {"lineCode": "LN01", "startTime": "2026-11-30T03:00:00Z", "endTime": "2026-11-30T11:02:00+08:00", "items": {"custom_Key": 0}},
        {"equipmentCode": "EQ01", "faultName": "Drive trip", "occurredAt": "2026-11-30T08:01:00+08:00", "items": {"custom_Key": False}},
        {"maintenanceId": 18, "lastDate": "2026-11-30", "items": {"custom_Key": "done"}},
    ]
    for kind, payload in zip(KINDS, payloads):
        path = f"{PUBLIC}/{kind}"
        assert client.post(path, json=payload).status_code == 401
        assert client.post(path, headers=auth("local-read"), json=payload).status_code == 403
        assert client.post(path, headers=auth(), json={**payload, "source": "forged"}).status_code == 422
        response = client.post(path, headers=auth(), json=payload)
        assert response.status_code == 200, response.text
        record_id = response.json()["data"]["id"]
        another_id = client.post(path, headers=auth(), json=payload).json()["data"]["id"]
        assert another_id != record_id
        public = client.get(f"{path}/{record_id}", headers=auth()).json()["data"]
        assert public["source"] == "sma" and public["items"] == payload["items"]
        updated = client.put(f"/api/v1/{kind}/{record_id}", headers=ADMIN, json={"items": payload["items"]}).json()
        assert updated.get("data", updated)["source"] == "sma"
        assert client.delete(f"{path}/{record_id}", headers=auth()).status_code == 405

    filtered = client.get(PUBLIC + "/stop-records", headers=auth(),
                          params={"from": "2026-11-30T11:00:00+08:00", "to": "2026-11-30T11:00:00+08:00"})
    assert filtered.status_code == 200 and filtered.json()["data"]["total"] == 2, filtered.text
    assert filtered.json()["data"]["items"][0]["startTime"] == "2026-11-30T11:00:00+08:00"
    assert client.get(PUBLIC + "/stop-records/9999", headers=auth()).status_code == 404
    assert client.get(PUBLIC + "/fault-logs", headers=auth("local-write")).status_code == 403
    assert client.get(PUBLIC + "/field-configs", params={"recordType": "fault-logs"}, headers=auth("local-write")).status_code == 200
    with engine.connect() as conn:
        values = conn.exec_driver_sql("SELECT start_time FROM stop_records ORDER BY id").scalars().all()
        assert values[0] == "2026-11-30 10:00:00.000000"
        assert values[2].endswith("+08:00")
        assert conn.exec_driver_sql("SELECT maintenance_id FROM maintenance_logs WHERE id=11").scalar_one() == 18


def test_short_stops_and_private_compatibility(isolated):
    client, _ = isolated
    for second, end in ((119, "01:59"), (120, "02:00"), (121, "02:01")):
        data = {"lineCode": "LINE", "startTime": "2026-11-30T10:00:00+08:00",
                "endTime": f"2026-11-30T10:{end}+08:00", "duration": round(second / 60), "items": {}}
        reply = client.post(PUBLIC + "/stop-records", headers=auth(), json=data)
        assert reply.status_code == 200, reply.text
    missing = client.get("/api/v1/stop-records/9999", headers=ADMIN)
    assert missing.status_code == 200 and missing.json()["errorCode"] == "auxiliary.not_found"
    listed = client.get("/api/v1/maintenance-logs", headers=ADMIN).json()
    assert listed["data"]["items"][0]["maintenanceName"] == "Feeder"
    assert client.get("/api/v1/maintenance-logs/11", headers=ADMIN).json()["maintenanceId"] == 18


def test_published_openapi_matches_active_integration_contract():
    import json

    from core.registrar import create_app

    root = repository_root(Path(__file__).resolve().parents[1])
    contract = json.loads((root / "contracts/published/http-api/maintenance-records-v1/openapi.json").read_text())
    schema = create_app(testing=True).openapi()
    actual = {path: definition for path, definition in schema["paths"].items()
              if path.startswith(PUBLIC + "/")}
    assert actual == contract["paths"]
    for name, definition in contract["components"]["schemas"].items():
        assert schema["components"]["schemas"][name] == definition
    expected = {"stop-records": "Maintenance - Stop Records", "fault-logs": "Maintenance - Fault Logs",
                "maintenance-logs": "Maintenance - Logs"}
    for kind, tag in expected.items():
        for prefix in (PUBLIC, "/api/v1"):
            operations = schema["paths"][f"{prefix}/{kind}"]
            assert set(operations) == {"get", "post"}
            assert all(op["tags"] == [tag] for op in operations.values())
    assert not any("Auxiliary - Stop Records" in op.get("tags", [])
                   for operations in schema["paths"].values() for op in operations.values())


def test_empty_maintenance_schema_initializes_with_one_stop_mapping():
    from sqlalchemy import inspect

    from app.maintenance.models import FaultLog, FieldDefinition, MaintenanceLog

    engine = create_engine("sqlite://")
    try:
        Maintenance.metadata.create_all(engine, tables=[
            model.__table__ for model in (Maintenance, StopRecord, MaintenanceLog, FaultLog, FieldDefinition)
        ])
        assert set(inspect(engine).get_table_names()) == {
            "maintenance", "stop_records", "maintenance_logs", "fault_logs", "maintenance_field_definitions"
        }
    finally:
        engine.dispose()


def test_public_time_inputs_reject_coercion_without_writes(isolated):
    client, engine = isolated
    date_cases = (0, "0", "2026-11-30T00:00:00Z", "2026-11-30T00:00:00+08:00", "20261130", "2026-02-29")
    datetime_cases = (0, "0", "2026-11-30", "2026-11-30T00:00:00", "2026-11-30T00:00:00+0800", "2026-11-30T00:00:00+24:00")
    cases = [
        ("maintenance-logs", "maintenance_logs", {"maintenanceId": 18, "lastDate": "2026-11-30"}, ("lastDate", "nextDate"), date_cases),
        ("fault-logs", "fault_logs", {"equipmentCode": "FEED", "faultName": "Trip", "occurredAt": "2026-11-30T00:00:00Z"},
         ("occurredAt", "recoveredAt"), datetime_cases),
        ("stop-records", "stop_records", {"lineCode": "LN", "startTime": "2026-11-30T00:00:00Z"}, ("startTime", "endTime"), datetime_cases),
    ]
    for kind, table, valid, fields, invalid_values in cases:
        path = f"{PUBLIC}/{kind}"
        with engine.connect() as connection:
            before = connection.exec_driver_sql(f"SELECT count(*) FROM {table}").scalar_one()
        for value in invalid_values:
            for field in fields:
                reply = client.post(path, headers=auth(), json={**valid, field: value})
                assert reply.status_code == 422, (kind, field, value, reply.text)
            for bound in ("from", "to"):
                reply = client.get(path, headers=auth(), params={bound: str(value)})
                assert reply.status_code == 422, (kind, bound, value, reply.text)
        with engine.connect() as connection:
            assert connection.exec_driver_sql(f"SELECT count(*) FROM {table}").scalar_one() == before

        created = client.post(path, headers=auth(), json=valid)
        assert created.status_code == 200, created.text
        record_id = created.json()["data"]["id"]
        boundary = "2026-11-30" if kind == "maintenance-logs" else "2026-11-30T08:00:00+08:00"
        readback = client.get(path, headers=auth(), params={"from": boundary, "to": boundary})
        assert readback.status_code == 200, readback.text
        assert record_id in [record["id"] for record in readback.json()["data"]["items"]]


def test_new_private_temporal_inputs_require_contract_strings(isolated):
    client, engine = isolated
    faults = "/api/v1/fault-logs"
    logs = "/api/v1/maintenance-logs"
    invalid_moments = (0, 3600, "0", "2026-11-30", "2026-11-30T08:00:00", "2026-02-29T08:00:00+08:00")
    payload = {"equipmentCode": "EQ", "faultName": "Drive trip", "occurredAt": "2026-11-30T00:00:00Z",
               "recoveredAt": "2026-11-30T08:15:00+08:00"}
    created = client.post(faults, headers=ADMIN, json=payload)
    assert created.status_code == 200, created.text
    path = f"{faults}/{created.json()['data']['id']}"
    original = client.get(path, headers=ADMIN).json()["data"]
    for value in invalid_moments:
        for field in ("occurredAt", "recoveredAt"):
            post = client.post(faults, headers=ADMIN, json={**payload, field: value})
            assert post.status_code == 422, (field, value, post.text)
            put = client.put(path, headers=ADMIN, json={field: value, "faultName": "Should not change"})
            assert put.status_code == 422, (field, value, put.text)
        for bound in ("startTime", "endTime"):
            result = client.get(faults, headers=ADMIN, params={bound: str(value)})
            assert result.status_code == 422, (bound, value, result.text)
    assert client.get(path, headers=ADMIN).json()["data"] == original
    with engine.connect() as connection:
        assert connection.exec_driver_sql("SELECT count(*) FROM fault_logs").scalar_one() == 1

    result = client.put(path, headers=ADMIN, json={"recoveredAt": "2026-11-30T09:00:00+08:00"})
    assert result.json()["data"]["recoveredAt"] == "2026-11-30T09:00:00+08:00"
    result = client.get(faults, headers=ADMIN, params={
        "startTime": "2026-11-30T00:00:00Z", "endTime": "2026-11-30T08:00:00+08:00",
    })
    assert result.status_code == 200 and result.json()["data"]["total"] == 1, result.text

    for value in ("0", "20261130", "2026-11-30T00:00:00Z", "2026-02-29"):
        for bound in ("startDate", "endDate"):
            result = client.get(logs, headers=ADMIN, params={bound: value})
            assert result.status_code == 422, (bound, value, result.text)
    result = client.get(logs, headers=ADMIN, params={"startDate": "2026-11-30", "endDate": "2026-11-30"})
    assert result.status_code == 200 and result.json()["data"]["items"][0]["id"] == 11, result.text

    # Only the added private date filter is strict; old private log mutations keep their existing input and direct response.
    legacy = client.post(logs, headers=ADMIN, json={"maintenanceId": 18, "lastDate": "2026-11-30T00:00:00Z"})
    assert legacy.status_code == 200 and legacy.json()["lastDate"] == "2026-11-30"
    legacy_put = client.put(f"{logs}/{legacy.json()['id']}", headers=ADMIN, json={"lastDate": 0})
    assert legacy_put.status_code == 200 and legacy_put.json()["lastDate"] == "1970-01-01"

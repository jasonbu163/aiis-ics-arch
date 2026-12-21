"""维保 r1 的隔离 SQLite 迁移、HTTP 权限与自定义字段回归。"""

from common.project_paths import repository_root
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

from types import SimpleNamespace

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from fastapi import FastAPI, HTTPException, Request
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.auxiliary.models import StopRecord as LegacyStopRecord
from app.maintenance.api.records import router
from app.maintenance.models import StopRecord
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

    async def flush(self):
        self.sync.flush()

    async def commit(self):
        self.sync.commit()

    async def rollback(self):
        self.sync.rollback()


def upgrade(connection, filename, *, reverse=False):
    path = Path(__file__).resolve().parents[1] / "alembic/versions" / filename
    spec = spec_from_file_location("maintenance_revision", path)
    migration = module_from_spec(spec)
    spec.loader.exec_module(migration)
    with Operations.context(MigrationContext.configure(connection)):
        if reverse:
            migration.downgrade()
        else:
            migration.upgrade()
        if filename in (LOG_MIGRATION, RETIRE) and inspect(connection).has_table("alembic_version"):
            version = migration.down_revision if reverse else migration.revision
            connection.execute(text("UPDATE alembic_version SET version_num=:version"), {"version": version})


def create_previous_items(conn):
    """历史迁移夹具独立于当前 ORM。"""
    conn.exec_driver_sql("""
        CREATE TABLE maintenance (
          id INTEGER NOT NULL PRIMARY KEY, name VARCHAR(100) NOT NULL, code VARCHAR(50),
          maintenance_type VARCHAR(50), status VARCHAR(20) NOT NULL, location VARCHAR(100),
          manufacturer VARCHAR(100), model VARCHAR(100), purchase_date DATE, remark VARCHAR(500),
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)
    """)
    conn.exec_driver_sql("CREATE INDEX ix_maintenance_id ON maintenance(id)")
    conn.exec_driver_sql("CREATE UNIQUE INDEX ix_maintenance_code ON maintenance(code)")


@pytest.fixture
def isolated(request):
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    with engine.begin() as conn:
        conn.exec_driver_sql("PRAGMA foreign_keys=ON")
        create_previous_items(conn)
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
        conn.exec_driver_sql("CREATE INDEX ix_maintenance_logs_id ON maintenance_logs(id)")
        conn.exec_driver_sql("CREATE INDEX ix_maintenance_logs_maintenance_id ON maintenance_logs(maintenance_id)")
        upgrade(conn, "20261201_1300_63ee9a7124d0_maintenance_records.py")
        upgrade(conn, "20261215_1600_b3a950e71c24_maintenance_type_definitions.py")
        upgrade(conn, "20261216_1200_a14c802e71b5_maintenance_codes.py")
        upgrade(conn, "20261217_1200_f68a51bd2390_log_equipment.py")
        if not getattr(request, "param", False):
            conn.exec_driver_sql("UPDATE maintenance_logs SET maintenance_id=NULL")
            conn.exec_driver_sql("DELETE FROM maintenance WHERE id=18")
            conn.exec_driver_sql("CREATE TABLE alembic_version (version_num VARCHAR(32) PRIMARY KEY)")
            conn.exec_driver_sql("INSERT INTO alembic_version VALUES ('f68a51bd2390')")
            upgrade(conn, RETIRE)

    app = FastAPI()
    app.include_router(router, prefix="/api/v1")

    async def session():
        with Session(engine, expire_on_commit=False, autoflush=False) as sync:
            yield SQLiteSession(sync)
            sync.commit()

    async def user(request: Request):
        if role := request.headers.get("x-test-role"):
            return SimpleNamespace(role=role)
        raise HTTPException(401)

    app.dependency_overrides[get_db] = session
    app.dependency_overrides[get_current_user] = user
    app.state.role_api_permissions = {"operator": {"maintenance"}, "supervisor": {"auxiliary"}}
    try:
        yield TestClient(app), engine
    finally:
        engine.dispose()


ADMIN = {"x-test-role": "admin"}


@pytest.fixture(params=["legacy", "actions"])
def ledger(request, isolated):
    """以等价的单域权限分别复验台账。这里注入守卫输入，子集校验由启动测试覆盖。"""
    client, _ = isolated
    client.app.state.api_permission_mode = request.param
    if request.param == "actions":
        client.app.state.role_api_permissions = {
            "operator": {"maintenance.records.read", "maintenance.records.write"},
            "supervisor": {"maintenance.stop_records.read", "maintenance.stop_records.write"},
        }
    return isolated


def test_three_types_and_field_contract(ledger):
    client, engine = ledger
    assert LegacyStopRecord is StopRecord
    for kind, value_type in zip(KINDS, ("number", "boolean", "string")):
        params = {"recordType": kind}
        field = {"fieldKey": "custom_Key", "labelZh": "扩展", "labelEn": kind,
                 "valueType": value_type, "required": True, "writableViaApi": True}
        saved = client.put("/api/v1/maintenance/field-configs", params=params, json={"fields": [field]}, headers=ADMIN)
        assert saved.status_code == 200, saved.text
        assert client.get(PUBLIC + "/field-configs", params=params).json()["data"]["fields"][0]["valueType"] == value_type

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
        {"equipmentCode": "FEED", "lastDate": "2026-11-30", "items": {"custom_Key": "done"}},
    ]
    for kind, payload in zip(KINDS, payloads):
        path = f"{PUBLIC}/{kind}"
        assert client.post(f"/api/v1/{kind}", json=payload).status_code == 401
        assert client.get(f"/api/v1/{kind}").status_code == 401
        assert client.post(path, json={**payload, "source": "forged"}).status_code == 422
        response = client.post(path, json=payload)
        assert response.status_code == 200, response.text
        record_id = response.json()["data"]["id"]
        another_id = client.post(path, json=payload).json()["data"]["id"]
        assert another_id != record_id
        public = client.get(f"{path}/{record_id}").json()["data"]
        assert public["source"] == "integration" and public["items"] == payload["items"]
        updated = client.put(f"/api/v1/{kind}/{record_id}", headers=ADMIN, json={"items": payload["items"]}).json()
        assert updated.get("data", updated)["source"] == "integration"
        assert client.delete(f"{path}/{record_id}").status_code == 405

    filtered = client.get(PUBLIC + "/stop-records",
                          params={"from": "2026-11-30T11:00:00+08:00", "to": "2026-11-30T11:00:00+08:00"})
    assert filtered.status_code == 200 and filtered.json()["data"]["total"] == 2, filtered.text
    assert filtered.json()["data"]["items"][0]["startTime"] == "2026-11-30T11:00:00+08:00"
    assert client.get(PUBLIC + "/stop-records/9999").status_code == 404
    assert client.get("/api/v1/maintenance/field-configs", params={"recordType": "fault-logs"}).status_code == 401
    assert client.get(PUBLIC + "/field-configs", params={"recordType": "fault-logs"}).status_code == 200
    with engine.connect() as conn:
        values = conn.exec_driver_sql("SELECT start_time FROM stop_records ORDER BY id").scalars().all()
        assert values[0] == "2026-11-30 10:00:00.000000"
        assert values[2].endswith("+08:00")
        assert not inspect(conn).has_table("maintenance")


def test_short_stops_and_private_compatibility(isolated):
    client, _ = isolated
    for second, end in ((119, "01:59"), (120, "02:00"), (121, "02:01")):
        data = {"lineCode": "LINE", "startTime": "2026-11-30T10:00:00+08:00",
                "endTime": f"2026-11-30T10:{end}+08:00", "duration": round(second / 60), "items": {}}
        reply = client.post(PUBLIC + "/stop-records", json=data)
        assert reply.status_code == 200, reply.text
    missing = client.get("/api/v1/stop-records/9999", headers=ADMIN)
    assert missing.status_code == 200 and missing.json()["errorCode"] == "auxiliary.not_found"
    listed = client.get("/api/v1/maintenance-logs", headers=ADMIN).json()
    assert "maintenanceName" not in listed["data"]["items"][0]
    assert "maintenanceId" not in client.get("/api/v1/maintenance-logs/11", headers=ADMIN).json()


def test_public_stop_line_filter(isolated):
    client, _ = isolated
    path = PUBLIC + "/stop-records"
    line = "TEST-LINE-002"
    ids = []
    for code, hour in [(line, 9), (line, 11), (line, 10), (line + "0", 10), (line, 12)]:
        response = client.post(path, json={"lineCode": code, "startTime": f"2026-11-30T{hour:02}:00:00+08:00"})
        assert response.status_code == 200, response.text
        ids.append(response.json()["data"]["id"])

    assert client.get(path).json()["data"]["total"] == 6  # 含未设置产线的历史记录
    assert client.get(f"{path}/{ids[1]}").json()["data"]["lineCode"] == line
    params = {"lineCode": f" {line} ", "source": "integration", "pageSize": 1,
              "from": "2026-11-30T02:00:00Z", "to": "2026-11-30T11:00:00+08:00"}
    for page, record_id in enumerate((ids[1], ids[2]), 1):
        data = client.get(path, params={**params, "page": page}).json()["data"]
        assert (data["total"], data["page"], data["pageSize"]) == (2, page, 1)
        assert [row["id"] for row in data["items"]] == [record_id]

    for override in ({"lineCode": "LINE-002"}, {"source": "web"}):
        result = client.get(path, params={**params, **override})
        assert result.status_code == 200
        data = result.json()["data"]
        assert data["items"] == [] and data["total"] == 0
    for value in ("", "   "):
        assert client.get(path, params={"lineCode": value}).status_code == 422
    for kind in ("fault-logs", "maintenance-logs"):
        assert client.get(f"{PUBLIC}/{kind}", params={"lineCode": line}).json()["data"]["total"] == 0


def test_published_openapi_matches_active_integration_contract():
    import json

    from core.registrar import create_app

    root = repository_root(Path(__file__).resolve().parents[1])
    contract = json.loads((root / "contracts/published/http-api/maintenance-records-v1/openapi.json").read_text())
    schema = create_app(testing=True).openapi()
    actual = {path: definition for path, definition in schema["paths"].items()
              if path.startswith(PUBLIC + "/")}
    assert actual == contract["paths"]
    assert sum(map(len, actual.values())) == 19
    assert len({op["tags"][0] for ops in actual.values() for op in ops.values()}) == 5
    assert len({op["operationId"] for ops in actual.values() for op in ops.values()}) == 19
    assert PUBLIC + "/maintenance-logs" not in actual
    assert len(actual) == 16 and sum("/by-" in path for path in actual) == 8
    assert "/api/v1/maintenance/items" not in schema["paths"]
    assert "equipmentCode" in schema["components"]["schemas"]["PublicLogCreate"]["required"]
    assert all(not op.get("security") for ops in actual.values() for op in ops.values())
    for name, definition in contract["components"]["schemas"].items():
        assert schema["components"]["schemas"][name] == definition
    expected = {"stop-records": "Maintenance - Stop Records", "fault-logs": "Maintenance - Fault Logs",
                "logs": "Maintenance - Logs"}
    for kind, tag in expected.items():
        for prefix in (PUBLIC, "/api/v1/maintenance"):
            operations = schema["paths"][f"{prefix}/{kind}"]
            assert set(operations) == {"get", "post"}
            assert all(op["tags"] == [tag + (" - Integration" if prefix == PUBLIC else "")] for op in operations.values())
    for prefix, methods in ((PUBLIC, {"get"}), ("/api/v1/maintenance", {"get", "post"})):
        operations = schema["paths"][f"{prefix}/type-configs"]
        assert set(operations) == methods
        assert all(op["tags"] == ["Maintenance - Type Configs" + (" - Integration" if prefix == PUBLIC else "")] for op in operations.values())
    assert not any("Auxiliary - Stop Records" in op.get("tags", [])
                   for operations in schema["paths"].values() for op in operations.values())


def test_empty_maintenance_schema_initializes_with_one_stop_mapping():
    from sqlalchemy import inspect

    from app.maintenance.models import FaultLog, FieldDefinition, MaintenanceLog, MaintenanceTypeDefinition

    engine = create_engine("sqlite://")
    try:
        MaintenanceLog.metadata.create_all(engine, tables=[
            model.__table__ for model in (
                StopRecord, MaintenanceLog, FaultLog, FieldDefinition, MaintenanceTypeDefinition
            )
        ])
        assert set(inspect(engine).get_table_names()) == {
            "stop_records", "maintenance_logs", "fault_logs", "maintenance_field_definitions",
            "maintenance_type_definitions",
        }
    finally:
        engine.dispose()


def test_stop_status_is_derived_from_effective_end_and_only_persisted_on_write(isolated):
    client, engine = isolated
    path = "/api/v1/stop-records"
    legacy = client.get(f"{path}/10", headers=ADMIN).json()["data"]
    assert legacy["status"] == "completed" and legacy["duration"] == 1
    with engine.begin() as conn:
        assert conn.exec_driver_sql("SELECT status, updated_at FROM stop_records WHERE id = 10").one() == ("active", None)
        conn.exec_driver_sql("UPDATE stop_records SET end_time = '2026-11-30 09:00:00' WHERE id = 10")
    assert client.get(PUBLIC + "/stop-records/10").json()["data"]["status"] == "completed"
    assert client.put(f"{path}/10", headers=ADMIN, json={"reason": "Invalid interval"}).status_code == 422

    start = "2026-12-15T15:00:00+08:00"
    web = client.post(path, json={"lineCode": "LINE", "startTime": start, "status": "completed"}, headers=ADMIN)
    assert web.json()["data"]["status"] == "active"
    record = f"{path}/{web.json()['data']['id']}"
    response = client.post(PUBLIC + "/stop-records", json={
        "lineCode": "LINE", "startTime": start, "endTime": start, "status": "active"
    })
    assert response.status_code == 200, response.text
    assert client.get(f"{PUBLIC}/stop-records/{response.json()['data']['id']}").json()["data"]["status"] == "completed"
    end = "2026-12-15T15:30:00+08:00"
    assert client.put(record, json={"endTime": end, "duration": 30, "status": "active"}, headers=ADMIN).json()["data"]["status"] == "completed"
    omitted = client.put(record, json={"status": "active"}, headers=ADMIN).json()["data"]
    assert (omitted["endTime"], omitted["duration"], omitted["status"]) == (end, 30, "completed")
    assert client.put(record, json={"startTime": "2026-12-15T16:00:00+08:00"}, headers=ADMIN).status_code == 422
    assert client.put(record, json={"startTime": None}, headers=ADMIN).status_code == 422
    assert client.post(PUBLIC + "/stop-records", json={"lineCode": "LINE", "startTime": end, "endTime": start}).status_code == 422
    assert client.get(record, headers=ADMIN).json()["data"] == omitted

    for page in (1, 2, 3, 4):
        result = client.get(path, params={"status": "completed", "pageSize": 1, "page": page}, headers=ADMIN).json()["data"]
        assert result["total"] == 3 and len(result["items"]) == (page <= 3)
        assert all(row["status"] == "completed" for row in result["items"])
    cleared = client.put(record, json={"endTime": None, "status": "completed"}, headers=ADMIN).json()["data"]
    assert cleared["status"] == "active" and cleared["endTime"] is None
    assert client.get(path, params={"status": "active"}, headers=ADMIN).json()["data"]["total"] == 1


def test_type_config_permissions_defaults_and_lifecycle(ledger):
    client, _ = ledger
    types = "/api/v1/maintenance/type-configs"
    log = {"recordType": "maintenance-logs"}
    stop = {"recordType": "stop-records"}
    data = {"code": "PartnerType", "labelZh": " 合作 ", "labelEn": "Partner", "sortOrder": 0, "remark": "Internal"}
    defaults = client.get(PUBLIC + "/type-configs", params=stop).json()["data"]["items"]
    assert [item["code"] for item in defaults] == ["equipment", "coilChange", "material", "scheduled", "qualityIssue", "other"]
    assert defaults[1] == {"code": "coilChange", "labelZh": "换辊", "labelEn": "Roll change", "sortOrder": 1}
    assert [item["code"] for item in client.get(PUBLIC + "/type-configs", params=log).json()["data"]["items"]] == [
        "daily", "level1", "level2", "level3"
    ]
    assert client.get(types, params=stop).status_code == 401
    operator = {"x-test-role": "operator"}
    assert client.get(types, params=stop, headers=operator).status_code == 403
    assert client.post(types, params=stop, headers=operator, json=data).status_code == 403
    assert client.put(types + "/equipment", params=stop, headers=operator, json=data).status_code == 403
    assert client.get(PUBLIC + "/type-configs", params={"recordType": "fault-logs"}).status_code == 422
    for kind in (stop, log):
        assert client.post(types, params=kind, json=data, headers=ADMIN).json()["data"]["labelZh"] == "合作"
    for code in ("partnertype", "QUALITY_ISSUE"):
        assert client.post(types, params=stop, json={**data, "code": code}, headers=ADMIN).status_code == 409
    for invalid_data in ({"code": "x.y"}, {"code": "类型"}, {"labelEn": " "}, {"sortOrder": False}, {"sortOrder": 65536}):
        assert client.post(types, params=stop, json={**data, **invalid_data}, headers=ADMIN).status_code == 422
    edit = {"labelZh": "改名", "labelEn": "Renamed", "sortOrder": 5, "enabled": False}
    path = types + "/PartnerType"
    assert client.put(path, params=stop, json={**edit, "code": "newCode"}, headers=ADMIN).status_code == 422
    assert client.put(types + "/missing", params=stop, json=edit, headers=ADMIN).status_code == 404
    assert client.put(path, params=stop, json=edit, headers=ADMIN).json()["data"]["enabled"] is False
    assert "PartnerType" not in [item["code"] for item in client.get(PUBLIC + "/type-configs", params=stop).json()["data"]["items"]]
    typed_page = client.get("/api/v1/stop-records", headers={"x-test-role": "supervisor"}).json()["data"]
    assert next(item for item in typed_page["typeOptions"] if item["code"] == "PartnerType") == {
        "code": "PartnerType", "labelZh": "改名", "labelEn": "Renamed", "sortOrder": 5, "enabled": False
    }
    assert client.put(path, params=stop, json={**edit, "enabled": True, "sortOrder": 0}, headers=ADMIN).status_code == 200
    options = client.get(PUBLIC + "/type-configs", params=stop).json()["data"]["items"]
    assert [item["code"] for item in options[:2]] == ["equipment", "PartnerType"]


def test_configured_and_historical_record_types(ledger):
    client, engine = ledger
    configs = "/api/v1/maintenance/type-configs"
    stop_path = "/api/v1/stop-records"
    log_path = "/api/v1/maintenance-logs"
    with engine.begin() as conn:
        conn.execute(text("UPDATE stop_records SET stop_type = '换卷' WHERE id = 10"))
        conn.execute(text("UPDATE maintenance_logs SET maintenance_type = 'routine' WHERE id = 11"))
    stop_old = client.get(stop_path, params={"stopType": "coilChange"}, headers=ADMIN).json()["data"]
    assert stop_old["total"] == 1 and stop_old["items"][0]["stopType"] == "coilChange"
    assert client.get(log_path, params={"maintenanceType": "daily"}, headers=ADMIN).json()["data"]["total"] == 1
    assert client.get(f"{log_path}/11", headers=ADMIN).json()["maintenanceType"] == "daily"

    create_config = {"code": "VendorLog", "labelZh": "供应商", "labelEn": "Vendor"}
    assert client.post(configs, params={"recordType": "maintenance-logs"}, json=create_config, headers=ADMIN).status_code == 200
    payload = {"lineCode": "QA", "startTime": "2026-12-15T15:00:00+08:00"}
    for code in ("VendorLog", "otherCase", "EQUIPMENT", "新类型"):
        assert client.post(PUBLIC + "/stop-records", json={**payload, "stopType": code}).status_code == 422
    compatible = client.post(PUBLIC + "/stop-records", json={**payload, "stopType": "换辊"})
    assert compatible.status_code == 200, compatible.text
    record_id = compatible.json()["data"]["id"]
    public_stop = f"{PUBLIC}/stop-records"
    assert client.get(f"{public_stop}/{record_id}").json()["data"]["stopType"] == "coilChange"
    assert client.put(configs + "/coilChange", params={"recordType": "stop-records"},
                      json={"labelZh": "换辊", "labelEn": "Roll change", "enabled": False}, headers=ADMIN).status_code == 200
    assert client.post(public_stop, json={**payload, "stopType": "coilChange"}).status_code == 422
    assert client.put(f"{stop_path}/{record_id}", json={"stopType": "换卷", "reason": "edited"}, headers=ADMIN).status_code == 200
    assert client.get(stop_path, params={"stopType": "coilChange"}, headers=ADMIN).json()["data"]["total"] == 2
    response = client.post(PUBLIC + "/maintenance-logs", json={"equipmentCode": "FEED", "maintenanceType": "VendorLog"})
    public_log = client.get(f"{PUBLIC}/maintenance-logs/{response.json()['data']['id']}").json()["data"]
    assert "maintenanceId" not in public_log and public_log["source"] == "integration" and public_log["maintenanceType"] == "VendorLog"
    assert client.put(configs + "/VendorLog", params={"recordType": "maintenance-logs"}, headers=ADMIN,
                      json={"labelZh": "供应商", "labelEn": "Vendor", "enabled": False}).status_code == 200
    for code in ("VendorLog", "UnknownLog"):
        for path, headers in ((PUBLIC + "/logs", {}), (log_path, ADMIN)):
            assert client.post(path, headers=headers, json={"equipmentCode": "EQ", "maintenanceType": code}).status_code == 422
    with engine.begin() as conn:
        conn.execute(text("UPDATE maintenance_logs SET maintenance_type = 'FormerLocalValue' WHERE id = 11"))
    assert client.put(f"{log_path}/11", headers=ADMIN, json={
        "maintenanceType": "FormerLocalValue", "remark": "retained"
    }).json()["maintenanceType"] == "FormerLocalValue"


def test_prior_schema_keeps_record_reads_available(isolated):
    client, engine = isolated
    with engine.begin() as conn:
        conn.exec_driver_sql("DROP TABLE maintenance_type_definitions")
    result = client.get("/api/v1/stop-records", headers=ADMIN).json()["data"]
    assert result["items"][0]["status"] == "completed" and result["typeOptions"] == []
    assert client.get(PUBLIC + "/type-configs", params={"recordType": "stop-records"}).status_code == 503
    payload = {"lineCode": "FIXTURE", "startTime": "2026-12-15T15:00:00+08:00"}
    assert client.post(PUBLIC + "/stop-records", json={**payload, "stopType": "equipment"}).status_code == 503
    assert client.post(PUBLIC + "/stop-records", json=payload).status_code == 200


def test_public_time_inputs_reject_coercion_without_writes(isolated):
    client, engine = isolated
    date_cases = (0, "0", "2026-11-30T00:00:00Z", "2026-11-30T00:00:00+08:00", "20261130", "2026-02-29")
    datetime_cases = (0, "0", "2026-11-30", "2026-11-30T00:00:00", "2026-11-30T00:00:00+0800", "2026-11-30T00:00:00+24:00")
    cases = [
        ("maintenance-logs", "maintenance_logs", {"equipmentCode": "FEED", "lastDate": "2026-11-30"}, ("lastDate", "nextDate"), date_cases),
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
                reply = client.post(path, json={**valid, field: value})
                assert reply.status_code == 422, (kind, field, value, reply.text)
            for bound in ("from", "to"):
                reply = client.get(path, params={bound: str(value)})
                assert reply.status_code == 422, (kind, bound, value, reply.text)
        with engine.connect() as connection:
            assert connection.exec_driver_sql(f"SELECT count(*) FROM {table}").scalar_one() == before

        created = client.post(path, json=valid)
        assert created.status_code == 200, created.text
        record_id = created.json()["data"]["id"]
        boundary = "2026-11-30" if kind == "maintenance-logs" else "2026-11-30T08:00:00+08:00"
        readback = client.get(path, params={"from": boundary, "to": boundary})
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
    legacy = client.post(logs, headers=ADMIN, json={"equipmentCode": "FEED", "lastDate": "2026-11-30T00:00:00Z"})
    assert legacy.status_code == 200 and legacy.json()["lastDate"] == "2026-11-30"
    legacy_put = client.put(f"{logs}/{legacy.json()['id']}", headers=ADMIN, json={"lastDate": 0})
    assert legacy_put.status_code == 200 and legacy_put.json()["lastDate"] == "1970-01-01"


@pytest.mark.parametrize("kind,payload", [
    ("stop-records", {"startTime": "2026-12-16T08:00:00+08:00"}),
    ("fault-logs", {"equipmentCode": "12", "faultName": "Test", "occurredAt": "2026-12-16T08:00:00+08:00"}),
    ("logs", {"equipmentCode": "FEED", "lastDate": "2026-12-16"}),
])
def test_business_codes(ledger, kind, payload):
    client, _ = ledger
    public = f"{PUBLIC}/{kind}"
    private = f"/api/v1/maintenance/{kind}"
    legacy = "/api/v1/" + ("maintenance-logs" if kind == "logs" else kind)
    body = dict(payload, lineCode=" 12 ", taskNo=" a-b.c_1 ")
    ids = [client.post(public, json=body).json()["data"]["id"] for _ in range(2)]
    assert ids[0] != ids[1]
    for code in [" ", "a" * 51, "ß", "a/b", 123]:
        assert client.post(public, json=dict(body, taskNo=code)).status_code == 422
    end = payload.get("lastDate", "2026-12-16T00:00:00Z")
    filters = {"source": "integration", "from": end, "to": end, "pageSize": 1}
    paths = ["by-taskno/a-B.c_1", "by-linecode/12"]
    if kind == "fault-logs":
        paths.append("by-equipmentcode/12")
    for path in paths:
        result = client.get(f"{public}/{path}", params=filters).json()["data"]
        assert result["total"] == 2 and result["items"][0]["id"] == ids[1]
        assert result["items"][0]["taskNo"] == "A-B.C_1"
        assert client.get(f"{public}/{path}", params=dict(filters, page=2)).json()["data"]["items"][0]["id"] == ids[0]
        assert client.get(f"{public}/{path}", params=dict(filters, page=3)).json()["data"]["items"] == []
    assert client.get(public + "/by-linecode/12?lineCode=13").status_code == 422
    assert client.get(public + "?lineCode=1&taskNo=a-b.c_1").json()["data"]["total"] == 0
    assert client.get(public + "?lineCode=12&taskNo=a-b.c_1").json()["data"]["total"] == 2
    for base in (private, legacy):
        assert client.get(base).status_code == 401
        operator = kind != "stop-records"
        for role, allowed in [("operator", operator), ("supervisor", not operator)]:
            assert client.get(base, headers={"x-test-role": role}).status_code == (200 if allowed else 403)
        assert client.get(base + "?taskNo=a-b.c_1", headers=ADMIN).json()["data"]["total"] == 2
    detail = f"{public}/{ids[0]}"
    update = f"{private}/{ids[0]}"
    assert client.put(update, headers=ADMIN, json={"operator": "A"} if kind != "fault-logs" else {"faultName": "B"}).status_code == 200
    assert client.get(detail).json()["data"]["taskNo"] == "A-B.C_1"
    assert client.put(update, headers=ADMIN, json={"taskNo": None}).status_code == 200
    assert client.get(detail).json()["data"]["taskNo"] is None
    if kind == "logs":
        assert client.get(detail).json()["data"] == client.get(f"{PUBLIC}/maintenance-logs/{ids[0]}").json()["data"]


def test_maintenance_task_number_matches_task_rules():
    from pydantic import TypeAdapter, ValidationError
    from app.task.domain import task_number
    from app.task.errors import TaskError
    from app.maintenance.schemas.records import TaskNo

    validate = TypeAdapter(TaskNo).validate_python
    for code in ("a" * 50, "  t.01_2-a ", "0"):
        assert validate(code) == task_number(code)
    for code in ("a" * 51, "ß", "ſ", "中", " ", "foo bar", 12):
        with pytest.raises(TaskError):
            task_number(code)
        with pytest.raises(ValidationError):
            validate(code)


def test_legacy_stop_report_after_code_upgrade(isolated):
    import asyncio
    from datetime import datetime
    from app.reports.crud.async_efficiency import EfficiencyCRUD

    class ReportSession:
        async def execute(self, query):
            return session.execute(query)

    _, engine = isolated
    with Session(engine) as session:
        report = EfficiencyCRUD(ReportSession())
        # 历史 SQLite 空格分隔的时间早于同日 T 分隔边界，跨日读取核对旧记录映射。
        rows = asyncio.run(report.list_stop_records(datetime(2026, 11, 29), datetime(2026, 12, 1)))
        assert [(row.id, row.duration, row.task_no) for row in rows] == [(10, 1, None)]


def test_business_code_migration_rejects_custom_key_before_ddl(isolated):
    from sqlalchemy import inspect

    _, engine = isolated
    with engine.begin() as conn:
        conn.exec_driver_sql("UPDATE stop_records SET custom_values = '{\"taskNo\": \"legacy\"}'")
        filename = "20261216_1200_a14c802e71b5_maintenance_codes.py"
        path = Path(__file__).resolve().parents[1] / "alembic/versions" / filename
        spec = spec_from_file_location("codes_revision", path)
        migration = module_from_spec(spec)
        spec.loader.exec_module(migration)
        with Operations.context(MigrationContext.configure(conn)):
            migration.downgrade()
            with pytest.raises(RuntimeError, match="Conflicting"):
                migration.upgrade()
            assert "task_no" not in {col["name"] for col in inspect(conn).get_columns("stop_records")}


def test_integration_examples_match_ledger_contract(isolated):
    import json

    client, _ = isolated
    schema = client.app.openapi()
    examples = repository_root(Path(__file__).resolve().parents[1]) / "contracts/published/http-api/maintenance-records-v1/examples"
    def check_required(definition, value):
        if "$ref" in definition:
            definition = schema["components"]["schemas"][definition["$ref"].split("/")[-1]]
        if isinstance(value, dict):
            assert set(definition.get("required", ())) <= value.keys()
            for key, child in definition.get("properties", {}).items():
                if key in value:
                    check_required(child, value[key])
        elif isinstance(value, list):
            for item in value:
                check_required(definition["items"], item)

    response_models = {
        route.unique_id: route.response_model for route in client.app.routes if hasattr(route, "unique_id")
    }
    count = 0
    for path, methods in schema["paths"].items():
        if not path.startswith(PUBLIC + "/"):
            continue
        for method, operation in methods.items():
            count += 1
            response_json = operation["responses"]["200"]["content"]["application/json"]
            check_required(response_json["schema"], response_json["example"])
            response_models[operation["operationId"]].model_validate(response_json["example"])
            data = response_json["example"]["data"]
            if method == "post":
                name = operation["requestBody"]["content"]["application/json"]["schema"]["$ref"].split("/")[-1]
                body = schema["components"]["schemas"][name]["examples"][0]
                filename = {"PublicStopCreate": "stop", "PublicFaultCreate": "fault", "PublicLogCreate": "maintenance"}[name]
                assert body == json.loads((examples / f"{filename}.json").read_text())
                response = client.post(path, json=body)
                assert response.status_code == 200 and response.json()["data"]["id"] > 0
                assert data["id"] > 0
            elif path.endswith("-configs"):
                assert data["recordType"] in KINDS
            else:
                if not path.endswith("/{id}"):
                    assert (data["page"], data["pageSize"], data["total"], len(data["items"])) == (1, 20, 1, 1)
                    data = data["items"][0]
                assert data["createdAt"].endswith("+08:00")
                if "startTime" in data:
                    assert data["endTime"].endswith("+08:00") and data["status"] == "completed"
                if "occurredAt" in data:
                    assert data["occurredAt"].endswith("+08:00") and data["status"] == "resolved"
                    assert data["recoveredAt"].endswith("+08:00")
                    assert data["occurredAt"] <= data["recoveredAt"] <= data["updatedAt"]
                if "lastDate" in data:
                    assert data["lastDate"] == "2026-11-30"
    assert count == 19


def test_log_equipment_inputs_and_legacy(ledger):
    client, engine = ledger
    private = "/api/v1/maintenance/logs"
    public = PUBLIC + "/logs"
    for path, headers in ((private, ADMIN), (public, {})):
        for payload in ({}, {"maintenanceId": 19}, {"equipmentCode": "E", "maintenanceId": 19},
                        {"equipmentCode": "E", "cycleDays": -1},
                        {"equipmentCode": "E", "lastDate": "9999-12-31", "cycleDays": 1}):
            assert client.post(path, headers=headers, json=payload).status_code == 422
        for bad in (None, "", "  ", "E" * 65):
            assert client.post(path, headers=headers, json={"equipmentCode": bad}).status_code == 422
        assert client.post(path, headers=headers, json={"equipmentCode": " " + "E" * 64 + " "}).status_code == 200
        assert client.post(path, headers=headers, json={"maintenanceId": 18}).status_code == 422
        for params in ({"page": 0}, {"pageSize": 101}):
            assert client.get(path, headers=headers, params=params).status_code == 422
    old = client.put(private + "/11", headers=ADMIN, json={"cycleDays": 0}).json()
    assert old["equipmentCode"] is None and "maintenanceId" not in old and old["nextDate"] == old["lastDate"]
    cleared = client.put(private + "/11", headers=ADMIN, json={"lastDate": None}).json()
    assert cleared["status"] == "pending" and cleared["nextDate"] is None
    assert client.put(private + "/11", headers=ADMIN, json={"equipmentCode": None}).status_code == 422
    with engine.begin() as conn:
        conn.exec_driver_sql("UPDATE maintenance_logs SET cycle_days=2147483647,last_date='2025-01-01' WHERE id=11")
    assert client.get(public + "/11").json()["data"]["status"] == "pending"
    field = {"labelZh": "扩展", "labelEn": "Extra", "valueType": "string", "required": True}
    for key, expected in (("equipment_code", 422), ("equipmentCode", 422), ("extra", 200)):
        assert client.put("/api/v1/maintenance/field-configs?recordType=maintenance-logs", headers=ADMIN,
                          json={"fields": [dict(field, fieldKey=key)]}).status_code == expected
    assert client.post(private, headers=ADMIN, json={"equipmentCode": "E"}).status_code == 422


def test_log_shanghai_midnight(isolated, monkeypatch):
    from datetime import datetime, timezone
    from app.maintenance.services import records

    class Clock(datetime):
        @classmethod
        def now(cls, tz=None):
            return instant.astimezone(tz)

    instant = datetime(2026, 12, 1, 15, 59, 59, tzinfo=timezone.utc)
    monkeypatch.setattr(records, "datetime", Clock)
    client, engine = isolated
    private = "/api/v1/maintenance/logs"
    public = PUBLIC + "/logs"
    ids = []
    for days, status in ((-1, "overdue"), (0, "warning"), (7, "warning"), (8, "normal")):
        payload = {"equipmentCode": " DEV ", "taskNo": "T", "lineCode": "L", "lastDate": "2026-11-30",
                   "cycleDays": days + 1, "nextDate": "2000-01-01", "status": "pending"}
        record_id = client.post(public, json=payload).json()["data"]["id"]
        ids.append(record_id)
        detail = client.get(f"{public}/{record_id}").json()["data"]
        assert detail["equipmentCode"] == "DEV" and detail["status"] == status
        assert detail["nextDate"] != payload["nextDate"] and "maintenanceId" not in detail
    updated = detail["updatedAt"]
    for day, expected in [(1, [ids[2], ids[1]]), (2, [ids[3], ids[2]])]:
        if day == 2:
            instant = datetime(2026, 12, 1, 16, tzinfo=timezone.utc)
        for path in (private, "/api/v1/maintenance-logs", public, PUBLIC + "/maintenance-logs",
                     public + "/by-equipmentcode/DEV", public + "/by-linecode/L", public + "/by-taskno/T"):
            params = {"status": "warning", "pageSize": 1}
            if "/by-" not in path:
                params["equipmentCode"] = "DEV"
            for page in (1, 2, 3):
                data = client.get(path, headers=ADMIN, params=dict(params, page=page)).json()["data"]
                assert data["total"] == 2
                assert [row["id"] for row in data["items"]] == expected[page - 1:page]
                assert all(row["status"] == "warning" for row in data["items"])
    for path in (private, "/api/v1/maintenance-logs", public, PUBLIC + "/maintenance-logs"):
        body = client.get(f"{path}/{ids[-1]}", headers=ADMIN).json()
        result = body.get("data", body)
        assert result["updatedAt"] == updated and result["status"] == "warning"
    assert client.get(public + "/by-equipmentcode/DE").json()["data"]["total"] == 0
    with engine.connect() as conn:
        assert conn.scalar(text("SELECT status FROM maintenance_logs WHERE id=:id"), {"id": ids[-1]}) == "normal"


RETIRE = "20261218_1200_c716ab3d90ef_retire_maintenance_items.py"
LOG_MIGRATION = "20261217_1200_f68a51bd2390_log_equipment.py"


def exercise_log_migration(conn):
    """从前序维保结构起步，在两种隔离数据库复用冲突、升级和回退断言。"""
    sql = conn.exec_driver_sql
    sql("INSERT INTO maintenance_field_definitions VALUES "
        "(88,'maintenance-logs','equipmentCode','Test','Test','string',0,0,0,0,0,0)")
    with pytest.raises(RuntimeError, match="field definition"):
        upgrade(conn, LOG_MIGRATION)
    sql("DELETE FROM maintenance_field_definitions WHERE id=88")
    sql("""UPDATE maintenance_logs SET custom_values='{"equipment_code":null}' WHERE id=11""")
    with pytest.raises(RuntimeError, match="custom_values"):
        upgrade(conn, LOG_MIGRATION)
    sql("UPDATE maintenance_logs SET custom_values=NULL WHERE id=11")
    upgrade(conn, LOG_MIGRATION)
    assert sql("SELECT maintenance_id, equipment_code FROM maintenance_logs WHERE id=11").one() == (18, None)
    upgrade(conn, LOG_MIGRATION, reverse=True)
    columns = {c["name"]: c for c in inspect(conn).get_columns("maintenance_logs")}
    assert not columns["maintenance_id"]["nullable"] and "equipment_code" not in columns
    assert inspect(conn).get_foreign_keys("maintenance_logs")[0]["referred_table"] == "maintenance"
    upgrade(conn, LOG_MIGRATION)
    columns = {c["name"]: c for c in inspect(conn).get_columns("maintenance_logs")}
    assert columns["maintenance_id"]["nullable"] and columns["equipment_code"]["nullable"]
    assert columns["equipment_code"]["type"].length == 64
    assert any(i["column_names"] == ["equipment_code"] and not i["unique"]
               for i in inspect(conn).get_indexes("maintenance_logs"))
    assert not inspect(conn).get_foreign_keys("maintenance_logs")
    sql("UPDATE maintenance_logs SET maintenance_id=999 WHERE id=11")
    with pytest.raises(RuntimeError, match="Orphan"):
        upgrade(conn, LOG_MIGRATION, reverse=True)
    sql("UPDATE maintenance_logs SET maintenance_id=18 WHERE id=11")
    sql("INSERT INTO maintenance_logs (id,maintenance_id,status) VALUES (12,18,'pending')")
    sql("UPDATE maintenance_logs SET equipment_code='D' WHERE id=12")
    with pytest.raises(RuntimeError, match="Unsafe"):
        upgrade(conn, LOG_MIGRATION, reverse=True)
    sql("UPDATE maintenance_logs SET equipment_code=NULL, maintenance_id=NULL WHERE id=12")
    with pytest.raises(RuntimeError, match="Unsafe"):
        upgrade(conn, LOG_MIGRATION, reverse=True)
    sql("UPDATE maintenance_logs SET equipment_code='D' WHERE id=12")
    sql("INSERT INTO maintenance_logs (id,equipment_code,status) VALUES (13,'D','pending')")
    assert sql("SELECT COUNT(*) FROM maintenance_logs WHERE equipment_code='D'").scalar_one() == 2
    assert sql("SELECT maintenance_id FROM maintenance_logs WHERE id=11").scalar_one() == 18


@pytest.mark.parametrize("isolated", [True], indirect=True)
def test_log_equipment_migration(isolated):
    _, engine = isolated
    with engine.begin() as conn:
        upgrade(conn, LOG_MIGRATION, reverse=True)
        exercise_log_migration(conn)


def test_reference_guard_and_device_only_sql(isolated):
    from sqlalchemy import event
    from app.maintenance.models import MaintenanceLog

    client, engine = isolated
    assert not MaintenanceLog.__table__.foreign_keys
    assert not inspect(MaintenanceLog).relationships and "maintenance" not in MaintenanceLog.metadata.tables
    queries = []
    event.listen(engine, "before_cursor_execute", lambda _, __, stmt, *args: queries.append(" ".join(stmt.lower().split())))
    public = PUBLIC + "/logs"
    new_id = client.post(public, json={"equipmentCode": "FREE"}).json()["data"]["id"]
    record = client.get(public + "/by-equipmentcode/FREE").json()["data"]["items"][0]
    assert record["id"] == new_id and "maintenanceId" not in record and record["maintenanceType"] is None
    assert client.get(f"{public}/{new_id}").status_code == 200
    assert not any(" from maintenance " in stmt or " join maintenance " in stmt for stmt in queries)


@pytest.mark.parametrize("action,expected", [("CASCADE", "foreign key definition"), ("NO ACTION", "Orphan")])
def test_unsafe_original_reference(action, expected):
    with create_engine("sqlite://").begin() as conn:
        sql = conn.exec_driver_sql
        sql("CREATE TABLE maintenance (id INTEGER PRIMARY KEY)")
        sql("CREATE TABLE maintenance_logs (id INTEGER PRIMARY KEY, custom_values JSON, line_code TEXT, task_no TEXT, "
            f"maintenance_id INTEGER NOT NULL REFERENCES maintenance(id) ON DELETE {action})")
        sql("INSERT INTO maintenance_logs (id,maintenance_id) VALUES (11,18)")
        with pytest.raises(RuntimeError, match=expected):
            upgrade(conn, LOG_MIGRATION)
        assert "equipment_code" not in {c["name"] for c in inspect(conn).get_columns("maintenance_logs")}


def test_quick_log_and_manual_fault_examples(ledger):
    import json

    client, _ = ledger
    examples = repository_root(Path(__file__).resolve().parents[1]) / "contracts/published/http-api/maintenance-records-v1/examples"
    quick = json.loads((examples / "maintenance.json").read_text())
    assert set(quick) == {"equipmentCode", "maintenanceType", "lastDate", "operator"}
    assert quick["maintenanceType"] in {item["code"] for item in client.get(
        PUBLIC + "/type-configs?recordType=maintenance-logs").json()["data"]["items"]}
    ids = [client.post(PUBLIC + "/logs", json=quick).json()["data"]["id"] for _ in range(2)]
    assert ids[0] != ids[1]
    print("quick", ids)
    for record_id in ids:
        row = client.get(f"{PUBLIC}/logs/{record_id}").json()["data"]
        assert all(row[key] == value for key, value in quick.items())
        assert row["nextDate"] is None and row["status"] == "pending"
    path = f"/api/v1/maintenance/logs/{ids[1]}"
    assert client.put(path, json={"cycleDays": 0}, headers=ADMIN).json()["nextDate"] == quick["lastDate"]
    cleared = client.put(path, json={"cycleDays": None}, headers=ADMIN).json()
    assert cleared["nextDate"] is None and cleared["cycleDays"] is None and cleared["status"] == "pending"
    fields = json.loads((examples / "fault-fields.json").read_text())
    archive = json.loads((examples / "fault-archive.json").read_text())
    assert set(archive["items"]) == {"operator", "faultCause", "correctiveAction", "handlingResult"}
    assert client.put("/api/v1/maintenance/field-configs?recordType=fault-logs", json=fields, headers=ADMIN).status_code == 200
    private = "/api/v1/maintenance/fault-logs"
    operator = {"x-test-role": "operator"}
    for path, headers in ((PUBLIC + "/fault-logs", {}), (private, operator)):
        record_id = client.post(path, headers=headers, json=archive).json()["data"]["id"]
        for target, auth in ((PUBLIC + "/fault-logs", {}), (private, operator)):
            row = client.get(f"{target}/{record_id}", headers=auth).json()["data"]
            assert row["items"] == archive["items"] and row["status"] == "resolved"
    assert client.get(PUBLIC + "/fault-logs").json()["data"]["total"] == 2
    assert client.get(PUBLIC + "/stop-records").json()["data"]["total"] == 1


@pytest.mark.parametrize("mode", ["legacy", "actions"])
def test_retired_items_and_manifest(monkeypatch, mode):
    from settings import settings
    monkeypatch.setattr(settings, "API_PERMISSION_MODE", mode)
    from dataclasses import replace
    from app.maintenance.manifest import manifest
    from app.module_registry import include_module_routers
    from core.registrar import create_app

    disabled = FastAPI()
    assert include_module_routers(disabled.router, [replace(manifest, enabled=False)]) == []
    assert not any("maintenance" in r.path for r in disabled.routes)
    app = create_app(testing=True)
    app.dependency_overrides[get_db] = lambda: pytest.fail("Unexpected database access")
    client = TestClient(app, follow_redirects=False)
    for prefix in ("/api/v1/items", "/api/v1/maintenance/items"):
        for method in ("GET", "POST", "PUT", "DELETE"):
            path = prefix if method in ("GET", "POST") else prefix + "/18"
            assert client.request(method, path, json={"name": "No write"}).status_code == 404
        assert client.get(prefix + "/18").status_code == 404


def test_retired_log_keys(ledger):
    client, _ = ledger
    for path in ("/api/v1/maintenance/logs", "/api/v1/maintenance-logs", PUBLIC + "/logs", PUBLIC + "/maintenance-logs"):
        private = not path.startswith(PUBLIC)
        headers = ADMIN if private else {}
        if private:
            assert client.get(path, headers={"x-test-role": "supervisor"}).status_code == 403
        before = client.get(path + "/11", headers=headers).json()
        for key in ("maintenanceId", "maintenanceName", "maintenanceCode", "maintenance_id", "maintenance_name", "maintenance_code"):
            for value in (None, 18):
                body = {"equipmentCode": "Rejected", key: value}
                assert client.post(path, headers=headers, json=body).status_code == 422
                if private:
                    assert client.put(path + "/11", headers=headers, json=body).status_code == 422
        for key in ("maintenanceId", "maintenance_id", "equipmentName", "equipment_name"):
            assert client.get(path, headers=headers, params={key: ""}).status_code == 422
            if path == PUBLIC + "/logs":
                for by in ("equipmentcode", "linecode", "taskno"):
                    assert client.get(f"{path}/by-{by}/X", params={key: "18"}).status_code == 422
        after = client.get(path + "/11", headers=headers).json()
        assert after.get("data", after) == before.get("data", before)
        page = client.get(path, headers=headers).json()["data"]
        assert page["total"] == 1
        for row in (page["items"][0], before.get("data", before)):
            assert {"maintenanceId", "maintenanceName", "maintenanceCode"}.isdisjoint(row)


@pytest.mark.parametrize("kind", ["logs", "fault-logs"])
def test_public_ledger_pages_and_web_readback(ledger, kind):
    import json

    client, _ = ledger
    examples = repository_root(Path(__file__).resolve().parents[1]) / "contracts/published/http-api/maintenance-records-v1/examples"
    logs = kind == "logs"
    public = PUBLIC + "/" + kind
    private = "/api/v1/maintenance/" + kind
    if logs:
        body = json.loads((examples / "maintenance.json").read_text())
        body.update(lineCode="LINE-01", taskNo="TASK-001", items={"maintenanceId": "custom"})
        fields = {"fields": [{"fieldKey": "maintenanceId", "labelZh": "扩展", "labelEn": "Extra",
                              "valueType": "string", "writableViaApi": True}]}
    else:
        body = json.loads((examples / "fault-archive.json").read_text())
        fields = json.loads((examples / "fault-fields.json").read_text())
    config = "/api/v1/maintenance/field-configs?recordType=" + ("maintenance-logs" if logs else kind)
    assert client.put(config, headers=ADMIN, json=fields).status_code == 200
    for invalid in ({"items": {"unknown": 1}}, {"equipmentCode": " "}, {"taskNo": "bad/name"},
                    {"lastDate": "2026-02-30"} if logs else {"occurredAt": "2026-02-30"}):
        assert client.post(public, json=body | invalid).status_code == 422
    keys = {key: body[key] for key in ("equipmentCode", "lineCode", "taskNo")}
    ids = []
    for _ in range(2):
        record_id = client.post(public, json=body).json()["data"]["id"]
        ids.append(record_id)
    web = client.post(private, headers=ADMIN, json=body).json()
    ids.append(web.get("data", web)["id"])
    assert len(set(ids)) == 3
    print("readback", kind, ids)
    for record_id in ids:
        row = client.get(f"{public}/{record_id}").json()["data"]
        assert row["items"] == body["items"] and row["source"] == ("web" if record_id == ids[-1] else "integration")
        assert all(row[key] == val for key, val in keys.items())
        assert {"maintenanceId", "maintenanceName", "maintenanceCode"}.isdisjoint(row)
    assert client.get(public + "/99999").status_code == 404
    paths = [(public, keys)] + [(f"{public}/by-{k.lower()}/{v}", {}) for k, v in keys.items()]
    for path, params in paths:
        for page in range(1, 5):
            result = client.get(path, params=dict(params, pageSize=1, page=page)).json()["data"]
            assert result["total"] == 3 and [row["id"] for row in result["items"]] == ids[::-1][page - 1:page]
    for key, value in keys.items():
        assert client.get(public, params={**keys, key: value[:-1]}).json()["data"]["total"] == 0
        assert client.get(f"{public}/by-{key.lower()}/{value[:-1]}").json()["data"]["total"] == 0


def assert_retirement_blocked(conn):
    """比较整组维保表原始建表 SQL（含索引）、全量行和依赖视图的列与行。"""
    from sqlalchemy import event

    sql = conn.exec_driver_sql

    def snapshot():
        tables = ("alembic_version", "maintenance", "maintenance_logs", "maintenance_field_definitions",
                  "maintenance_type_definitions", "fault_logs", "stop_records")
        if conn.dialect.name == "sqlite":
            schema = {scope: sql(f"SELECT * FROM {scope}.sqlite_schema ORDER BY type,name").all()
                      for scope in ("main", "temp")}
            tables = [f'{scope}."{name}"' for scope, rows in schema.items()
                      for kind, name, *_ in rows if kind == "table"]
        else:
            schema = [sql(f"SHOW CREATE TABLE {table}").one() for table in tables]
        data = {table: sql(f"SELECT * FROM {table} ORDER BY 1").all() for table in tables}
        if "fixture_dependency" in inspect(conn).get_view_names():
            view = sql("SELECT * FROM fixture_dependency")
            data["view"] = (list(view.keys()), view.all())
        return schema, data

    before = snapshot()
    ddl = []

    def capture(_, __, statement, *args):
        if statement.strip().split()[0].upper() in {"CREATE", "ALTER", "DROP", "RENAME", "TRUNCATE"}:
            ddl.append(statement)

    event.listen(conn, "before_cursor_execute", capture)
    try:
        with pytest.raises(RuntimeError):
            upgrade(conn, RETIRE)
    finally:
        event.remove(conn, "before_cursor_execute", capture)
    assert not ddl
    assert snapshot() == before  # 包含 main 与 temp 各自的版本、结构和行。
    if conn.dialect.name == "mysql":
        print("Blocked before DDL, unchanged snapshot", flush=True)


def exercise_retirement(conn):
    """分别阻断有数据、孤立引用、有效引用、视图、外键与索引漂移，并核对无部分 DDL。"""
    sql = conn.exec_driver_sql
    for table, column, changed in (("maintenance_type_definitions", "code", "legacy_code"),
                                   ("maintenance_field_definitions", "field_key", "legacy_key")):
        sql(f"ALTER TABLE {table} RENAME COLUMN {column} TO {changed}")
        assert_retirement_blocked(conn)
        sql(f"ALTER TABLE {table} RENAME COLUMN {changed} TO {column}")
    if conn.dialect.name == "mysql":
        for setup, undo in (
            ("ALTER TABLE maintenance_logs ALTER COLUMN cycle_days SET DEFAULT -1",
             "ALTER TABLE maintenance_logs ALTER COLUMN cycle_days SET DEFAULT NULL"),
            ("ALTER TABLE maintenance_logs ALTER COLUMN cycle_days DROP DEFAULT",
             "ALTER TABLE maintenance_logs ALTER COLUMN cycle_days SET DEFAULT NULL"),
            ("CREATE INDEX extra_expr ON maintenance_logs ((ABS(maintenance_id)))",
             "DROP INDEX extra_expr ON maintenance_logs"),
            ("CREATE TEMPORARY TABLE maintenance_logs (id INT PRIMARY KEY)",
             "DROP TEMPORARY TABLE maintenance_logs"),
        ):
            original = sql("SHOW CREATE TABLE maintenance_logs").one()[1]
            sql(setup)
            assert_retirement_blocked(conn)
            sql(undo)
            assert sql("SHOW CREATE TABLE maintenance_logs").one()[1] == original
    for setup, undo in [
        ("CREATE VIEW fixture_dependency AS SELECT * FROM `maintenance_logs`", "DROP VIEW fixture_dependency"),
        ("INSERT INTO maintenance(id,name,status) VALUES (18,'fixture','normal')", "DELETE FROM maintenance WHERE id=18"),
        ("UPDATE maintenance_logs SET maintenance_id=999 WHERE id=11", "UPDATE maintenance_logs SET maintenance_id=NULL"),
        ("CREATE VIEW fixture_dependency AS SELECT maintenance_id FROM maintenance_logs", "DROP VIEW fixture_dependency"),
        ("CREATE TABLE fixture_dep (item INTEGER, FOREIGN KEY(item) REFERENCES maintenance(id))", "DROP TABLE fixture_dep"),
        ("CREATE INDEX unexpected ON maintenance_logs(maintenance_id,id)", "DROP INDEX unexpected" +
         (" ON maintenance_logs" if conn.dialect.name == "mysql" else "")),
    ]:
        sql(setup)
        if setup.startswith("INSERT"):
            sql("UPDATE maintenance_logs SET maintenance_id=18 WHERE id=11")
            assert_retirement_blocked(conn)
            sql("UPDATE maintenance_logs SET maintenance_id=NULL WHERE id=11")
        assert_retirement_blocked(conn)
        sql(undo)
    before = sql("SELECT id,equipment_code,last_date,custom_values,created_at FROM maintenance_logs").all()
    for reverse in (False, True, False):
        upgrade(conn, RETIRE, reverse=reverse)
        if conn.dialect.name == "mysql":
            print("Round trip revision", sql("SELECT version_num FROM alembic_version").scalar_one(), flush=True)
        assert inspect(conn).has_table("maintenance") == reverse
        assert not inspect(conn).get_foreign_keys("maintenance_logs")
        assert sql("SELECT id,equipment_code,last_date,custom_values,created_at FROM maintenance_logs").all() == before
        if reverse:
            assert sql("SELECT count(*) FROM maintenance").scalar_one() == 0
            assert sql("SELECT count(maintenance_id) FROM maintenance_logs").scalar_one() == 0


def test_retirement_guards_and_roundtrip(isolated):
    _, engine = isolated
    with engine.begin() as conn:
        upgrade(conn, RETIRE, reverse=True)
        exercise_retirement(conn)


@pytest.mark.parametrize("query", [
    'SELECT * FROM "maintenance_logs"',
    'SELECT l.* FROM "main"."maintenance_logs" AS l',
    'SELECT l.* FROM [main].[maintenance_logs] l',
    'SELECT l.* FROM stop_records s JOIN main.maintenance_logs l ON s.id=l.id',
    'WITH x AS (SELECT * FROM main.`maintenance_logs`) SELECT * FROM x',
    'SELECT id FROM "main"."maintenance"',
])
def test_dependency_prevents_first_ddl(isolated, query):
    _, engine = isolated
    with engine.begin() as conn:
        upgrade(conn, RETIRE, reverse=True)
        conn.exec_driver_sql("CREATE VIEW fixture_dependency AS " + query)
        assert_retirement_blocked(conn)


@pytest.mark.parametrize("ddl", [
    "DROP INDEX ix_maintenance_field_definitions_id",
    "CREATE INDEX unexpected ON maintenance_type_definitions(label_zh)",
    "ALTER TABLE maintenance_type_definitions ADD COLUMN extra TEXT",
    "CREATE TRIGGER legacy_delete AFTER DELETE ON maintenance BEGIN SELECT 1; END",
])
def test_definition_and_trigger_guard(isolated, ddl):
    _, engine = isolated
    with engine.begin() as conn:
        upgrade(conn, RETIRE, reverse=True)
        conn.exec_driver_sql(ddl)
        assert_retirement_blocked(conn)


@pytest.mark.parametrize("statements", [
    "CREATE TABLE extra(ref INTEGER REFERENCES MAINTENANCE(id))",
    "CREATE TABLE extra(ref INTEGER REFERENCES Maintenance)",
    "CREATE TABLE extra(ref INTEGER REFERENCES MAINTENANCE_LOGS(MAINTENANCE_ID))",
    "CREATE INDEX extra ON maintenance_logs(abs(maintenance_id))",
    "CREATE UNIQUE INDEX extra ON maintenance_logs(lower(operator))",
    "CREATE INDEX extra ON maintenance_type_definitions(lower(label_en))",
    "CREATE INDEX extra ON maintenance_field_definitions(lower(label_en))",
    "CREATE INDEX extra ON maintenance(lower(name))",
    "DROP INDEX ix_maintenance_logs_equipment_code;"
    "CREATE INDEX ix_maintenance_logs_equipment_code ON maintenance_logs(equipment_code) WHERE equipment_code IS NULL",
    "DROP INDEX ix_maintenance_logs_maintenance_id;"
    "CREATE INDEX ix_maintenance_logs_maintenance_id ON maintenance_logs(maintenance_id DESC)",
    "DROP INDEX ix_maintenance_code;CREATE UNIQUE INDEX ix_maintenance_code ON maintenance(code COLLATE NOCASE)",
    "INSERT INTO main.maintenance(id,name,status) VALUES(7,'x','normal');"
    "CREATE TEMP TABLE maintenance AS SELECT * FROM main.maintenance WHERE 0",
    "UPDATE main.maintenance_logs SET maintenance_id=42;"
    "CREATE TEMP TABLE maintenance_logs AS SELECT * FROM main.maintenance_logs WHERE 0",
    "UPDATE main.alembic_version SET version_num='drift';"
    "CREATE TEMP TABLE alembic_version AS SELECT 'f68a51bd2390' AS version_num",
    "CREATE TEMP TABLE MAINTENANCE_TYPE_DEFINITIONS AS SELECT * FROM main.maintenance_type_definitions",
    "CREATE TEMP TABLE maintenance_field_definitions AS SELECT 7 AS id",
    "CREATE TEMP VIEW MAINTENANCE_LOGS AS SELECT 1 AS id",
    "CREATE TEMP TABLE extra(id INTEGER);CREATE INDEX temp.ix_maintenance_logs_maintenance_id ON extra(id)",
])
def test_native_sqlite_dependencies_and_shadowing(isolated, statements):
    _, engine = isolated
    with engine.begin() as conn:
        upgrade(conn, RETIRE, reverse=True)
        for statement in statements.split(";"):
            conn.exec_driver_sql(statement)
        assert_retirement_blocked(conn)


@pytest.mark.parametrize("original,replacement", [
    ("PRIMARY KEY (id)", "PRIMARY KEY (id), UNIQUE(equipment_code)"),
    ("cycle_days INTEGER", "cycle_days BLOB"),
    ("cycle_days INTEGER", "cycle_days INTEGER DEFAULT -1"),
    ("cycle_days INTEGER", "cycle_days INTEGER CHECK(cycle_days >= 0)"),
    ("status TEXT NOT NULL", "status TEXT"),
    ("source VARCHAR(64)", "source VARCHAR(63)"),
    ("source VARCHAR(64)", "source VARCHAR(64) COLLATE NOCASE"),
    ("updated_at DATETIME", "updated_at DATETIME DEFAULT CURRENT_TIMESTAMP"),
])
def test_native_sqlite_log_definition_drift(isolated, original, replacement):
    _, engine = isolated
    with engine.begin() as conn:
        upgrade(conn, RETIRE, reverse=True)
        sql = conn.exec_driver_sql
        definition = sql("SELECT sql FROM main.sqlite_schema WHERE name='maintenance_logs'").scalar_one()
        indexes = sql("SELECT sql FROM main.sqlite_schema WHERE tbl_name='maintenance_logs' AND type='index'").scalars().all()
        assert original in definition
        sql("ALTER TABLE main.maintenance_logs RENAME TO old_logs")
        sql(definition.replace(original, replacement))
        sql("INSERT INTO main.maintenance_logs SELECT * FROM old_logs")
        sql("DROP TABLE old_logs")
        for index in indexes:
            sql(index)
        assert_retirement_blocked(conn)


def test_positional_trigger_survives_blocked_retirement(isolated):
    _, engine = isolated
    with engine.begin() as conn:
        sql = conn.exec_driver_sql
        upgrade(conn, RETIRE, reverse=True)
        sql("CREATE TABLE ingress(id INTEGER)")
        sql("""CREATE TRIGGER archive AFTER INSERT ON ingress BEGIN
               INSERT INTO maintenance_logs VALUES(
                   NEW.id,NULL,NULL,'2026-11-30',NULL,NULL,'normal',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL
               );
               END""")
        sql("INSERT INTO ingress VALUES(12)")
        assert sql("SELECT COUNT(*) FROM maintenance").scalar_one() == 0
        assert sql("SELECT COUNT(maintenance_id) FROM maintenance_logs").scalar_one() == 0
        assert_retirement_blocked(conn)
        assert sql("SELECT version_num FROM main.alembic_version").scalar_one() == "f68a51bd2390"
        sql("INSERT INTO ingress VALUES(13)")
        assert sql("SELECT id,status,maintenance_id FROM maintenance_logs ORDER BY id").all() == [
            (11, "normal", None), (12, "normal", None), (13, "normal", None),
        ]


def test_dependency_scope_for_stored_sql():
    """离线检查存储对象定义，包括位置写入、跨库限定与无关库同名对象。"""
    path = Path(__file__).resolve().parents[1] / "alembic/versions" / RETIRE
    spec = spec_from_file_location("retirement", path)
    migration = module_from_spec(spec)
    spec.loader.exec_module(migration)
    for body in (
        "INSERT INTO maintenance_logs VALUES (1, NULL)",
        "BEGIN REPLACE INTO `Maintenance_Logs` SELECT id FROM ingress; END",
        "SELECT id FROM maintenance_logs",
        "SELECT maintenance_id FROM history",
        "DELETE FROM maintenance",
        None,
    ):
        assert migration.possible_dependency(body, "target", "target")
    for body in (
        "INSERT INTO `target`.`maintenance_logs` VALUES (1, NULL)",
        "SELECT id FROM TARGET /* comment */ . `Maintenance`",
        'BEGIN DELETE FROM "target" . "MAINTENANCE_LOGS"; END',
        "UPDATE target. -- source\n maintenance_logs SET status='normal'",
    ):
        assert migration.possible_dependency(body, "other", "target")
    for body in ("SELECT id FROM maintenance_logs", "DELETE FROM other.maintenance",
                 "UPDATE non_target.maintenance_logs SET status='normal'", "SELECT id FROM target.maintenance_logstash"):
        assert not migration.possible_dependency(body, "other", "target")
    assert not migration.possible_dependency("SELECT code FROM maintenance_type_definitions", "target", "target")


def test_ledger_method_matrix_and_aliases(ledger):
    """逐个入口检查授权及别名的单次写入。"""
    client, _ = ledger
    routes = [r for r in client.app.routes if r.path.startswith("/api/v1/")]
    visible = [r for r in routes if r.include_in_schema]
    assert len(routes) == 57 and len(visible) == 39
    assert len({r.tags[0] for r in visible}) == 10
    assert sum("/by-" in r.path for r in visible) == 8
    for route in routes:
        path = route.path
        for param in route.param_convertors:
            path = path.replace("{" + param + "}", "1")
        method, = route.methods
        public = path.startswith(PUBLIC)
        result = client.request(method, path, json={})
        if public:
            assert result.status_code in (200, 404, 422), (method, path, result.text)
        else:
            assert result.status_code == 401
            denied = "operator" if "stop-records" in path else "supervisor"
            assert client.request(method, path, headers={"x-test-role": denied}, json={}).status_code == 403
    if client.app.state.api_permission_mode == "actions":
        client.app.state.role_api_permissions = {"operator": {"maintenance.records.read", "maintenance.stop_records.read"}}
    for group, old, payload in [
        ("logs", "maintenance-logs", {"equipmentCode": "TEST", "maintenanceType": "daily"}),
        ("fault-logs", "fault-logs", {"equipmentCode": "TEST", "faultName": "Trip", "occurredAt": "2026-12-01T08:00:00+08:00"}),
        ("stop-records", "stop-records", {"lineCode": "L1", "startTime": "2026-12-01T08:00:00+08:00"}),
    ]:
        listing = PUBLIC + "/" + group
        paths = ["/api/v1/" + old, "/api/v1/maintenance/" + group, listing]
        if group == "logs":
            paths.append(PUBLIC + "/maintenance-logs")
        for path in paths:
            public = path.startswith(PUBLIC)
            before = client.get(listing).json()["data"]["total"]
            if not public and client.app.state.api_permission_mode == "actions":
                reader = {"x-test-role": "operator"}
                assert client.get(path, headers=reader).status_code == 200
                assert client.post(path, headers=reader, json=payload).status_code == 403
                for method in ("PUT", "DELETE"):
                    assert client.request(method, path + "/1", headers=reader, json={}).status_code == 403
            created = client.post(path, headers={} if public else ADMIN, json=payload)
            assert created.status_code == 200, created.text
            assert client.get(listing).json()["data"]["total"] == before + 1

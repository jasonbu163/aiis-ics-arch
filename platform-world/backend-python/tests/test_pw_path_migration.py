"""核对 PW 布局下配置读取范围以及冻结布局兼容性。"""

from dataclasses import replace
from datetime import datetime, timedelta
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError, OperationalError

import pytest

from app.equipment_observation import profile as observation
from app.plc_facts import consumption_config, v2_config
from app.task import eligibility
from common.project_paths import frontend_root, repository_root


pytestmark = pytest.mark.no_db


@lru_cache(maxsize=1)
def maintenance_profile():
    return v2_config.load_profile(v2_config.V2Settings())


def test_workspace_paths(tmp_path):
    backend = tmp_path / "platform-world/backend-python"
    assert repository_root(backend) == tmp_path
    assert frontend_root(backend) == tmp_path / "platform-world/frontend-javascript"
    for name in ("backend", "isolated-profile", "app"):
        assert repository_root(tmp_path / name) == tmp_path
        assert frontend_root(tmp_path / name) == tmp_path / "frontend-js"


@pytest.mark.parametrize(
    ("module", "env_name", "load", "exception"),
    [
        (observation, "OBSERVATION_PROFILE_FILE", observation.get_profile, observation.ObservationError),
        (eligibility, "TASK_INTEGRATION_PROFILE_FILE", eligibility.get_project_profile, eligibility.TaskError),
        (consumption_config, "ACQ_CONSUMPTION_CREDENTIALS_FILE", consumption_config.get_grants, consumption_config.ConsumerError),
        (v2_config, "PLC_FACTS_V2_PROFILE_FILE", maintenance_profile, v2_config.V2Error),
    ],
)
def test_profile_loaders_reject_files_and_symlink_targets_in_other_world(
    module, env_name, load, exception, tmp_path, monkeypatch
):
    workspace = tmp_path / "workspace"
    nested = workspace / "automation-world/private.json"
    nested.parent.mkdir(parents=True)
    outside = tmp_path / "outside.json"
    for path in (nested, outside):
        path.write_text("{}", encoding="utf-8")
        path.chmod(0o600)
    alias = tmp_path / "outside-link.json"
    alias.symlink_to(nested)
    monkeypatch.setattr(module, "__file__", str(workspace / "platform-world/backend-python/app/owner/module.py"))
    reads = []
    read_text = Path.read_text

    def record_read(path, *args, **kwargs):
        if path in (nested, outside):
            reads.append(path)
        return read_text(path, *args, **kwargs)

    monkeypatch.setattr(Path, "read_text", record_read)
    try:
        for path in (nested, alias):
            load.cache_clear()
            monkeypatch.setenv(env_name, str(path))
            with pytest.raises(exception):
                load()
        assert reads == []
        load.cache_clear()
        monkeypatch.setenv(env_name, str(outside))
        with pytest.raises(exception):
            load()
        assert reads == [outside]
    finally:
        load.cache_clear()


def test_runtime_settings_and_engines(monkeypatch):
    import database
    import run
    from settings import Settings

    config = Path(__file__).resolve().parents[1] / ".env.example"
    assert len([line for line in config.read_text().splitlines() if line and not line.startswith("#")]) == 18
    active = Settings(_env_file=config, TESTING=False)
    assert active.API_PERMISSION_MODE is None
    assert not active.MYSQL_ROOT_USER and not active.MYSQL_ROOT_PASSWORD
    assert database.root_engine is None
    assert database.async_engine.url.database == database.sync_engine.url.database == run.settings.TEST_MYSQL_DATABASE
    for host in ("127.0.0.1", "0.0.0.0"):
        start = Mock()
        monkeypatch.setattr(run.uvicorn, "run", start)
        monkeypatch.setattr(run.settings, "BACKEND_HOST", host)
        run.main()
        assert start.call_args.args == ("main:app",) and start.call_args.kwargs["host"] == host
    for kind, options in (("postgresql", dict(POSTGRES_ENABLED=True, POSTGRES_HOST="fixture", POSTGRES_PORT=5432,
                                              POSTGRES_USER="user", POSTGRES_DATABASE="db")),
                          ("sqlite", dict(SQLITE_ENABLED=True)), ("mssql", dict(MSSQL_ENABLED=True))):
        other = Settings(_env_file=config, PRIMARY_DATABASE=kind, **options)
        assert other.DATABASE_URL.startswith(kind) and other.SYNC_DATABASE_URL.startswith(kind)
    for mode in ("legacy", "invalid", ""):
        with pytest.raises(ValueError, match="migrate"):
            Settings(_env_file=config, API_PERMISSION_MODE=mode)


def test_manifest_and_anonymous_surface(monkeypatch):
    from app.module_registry import get_module_manifests, include_module_routers
    from core import registrar
    from core.role_permissions import build_capabilities

    modules = {"scheduling", "plc_facts", "equipment_observation"}
    manifests = get_module_manifests()
    disabled = [replace(m, enabled=False) if m.name in modules else m for m in manifests]
    router = APIRouter()
    include_module_routers(router, disabled)
    assert not any(r.endpoint.__module__.split(".")[1] in modules for r in router.routes)
    actions = {a for m in manifests if m.name in modules for a in m.action_permissions}
    assert not actions.intersection(build_capabilities({}, disabled)["admin"])
    captured = Mock()
    monkeypatch.setattr(registrar, "logger", captured)
    app = registrar.create_app(testing=True)
    with TestClient(app) as client:
        assert client.get("/health").json()["status"] == "healthy"
    routes = set(captured.warning.call_args.args[1].replace("/api/v1", "").split(", "))
    assert len(routes) == 28
    for name, title in (("README.md", "Anonymous routes"), ("README.zh-CN.md", "免凭据路径")):
        text = (Path(__file__).resolve().parents[1] / name).read_text()
        listing = text.split("## " + title)[1].split("```text\n")[1].split("```")[0]
        assert routes == {" ".join(row.split()) for row in listing.splitlines()}


def test_scope_precedence_and_invalid_input(tmp_path, monkeypatch):
    scopes = dict(devices=[], readScopes={}, producers=[], historyRules=[], groupSettings=[],
                  meters=[dict(meterId="M", nameZh="表", nameEn="Meter")], meterReadScopes={"operator": ["M"]})
    monkeypatch.setenv("PW_TARGET_JSON", "invalid")
    monkeypatch.setenv("OBSERVATION_ENABLED", "false")
    monkeypatch.setenv("OBSERVATION_PROFILE_FILE", "")
    for empty in ("", "  "):
        monkeypatch.setenv("OBSERVATION_SCOPES_JSON", empty)
        profile = observation._load_profile()
        assert not any(profile.values())
    monkeypatch.setenv("OBSERVATION_SCOPES_JSON", json.dumps(scopes))
    assert observation._load_profile()["meterReadScopes"] == {"operator": ["M"]}
    for bad in ("{}", '{"devices":[],"devices":[]}', "null", "invalid"):
        monkeypatch.setenv("OBSERVATION_SCOPES_JSON", bad)
        with pytest.raises(observation.ObservationError):
            observation._load_profile()
    path = tmp_path / "private.json"
    monkeypatch.setenv("OBSERVATION_PROFILE_FILE", str(path))
    path.write_text(json.dumps(dict(scopes, target={"schema": "stale"})))
    assert observation._load_profile() == observation.parse_profile(scopes)
    monkeypatch.setenv("OBSERVATION_SCOPES_JSON", json.dumps(scopes))
    for invalid in ("{}", "invalid", None):
        path.write_text(invalid) if invalid else path.unlink()
        with pytest.raises(observation.ObservationError):
            observation._load_profile()


def test_read_sql_failures_and_sanitized_logs(monkeypatch):
    from app.plc_facts.api import v2
    from database import engine

    monkeypatch.setenv("PLC_FACTS_V2_PROFILE_FILE", "/absent")
    monkeypatch.setenv("PLC_FACTS_V2_ENABLED", "false")
    monkeypatch.setenv("PW_TARGET_JSON", "invalid")
    sql, events = [], []
    failure = None

    async def execute(statement):
        sql.append(str(statement))
        if "CURRENT_TIMESTAMP" in str(statement):
            return SimpleNamespace(one=lambda: (datetime(2026, 12, 1), 28800))
        if failure:
            engine.log_database_failure(SimpleNamespace(is_disconnect=False, sqlalchemy_exception=failure))
            raise failure
        return SimpleNamespace(all=lambda: [], scalar_one_or_none=lambda: None)

    db = SimpleNamespace(execute=execute, close=AsyncMock())
    monkeypatch.setattr(v2, "get_db_session", AsyncMock(return_value=db))
    for module in (engine, v2):
        monkeypatch.setattr(module, "log_event", lambda *args, **kw: events.append((args, kw)))
    app = FastAPI()
    app.include_router(v2.router)
    with TestClient(app) as client:
        for _ in range(2):
            assert client.get("/acquisition-data/options").json()["data"] == {"items": []}
        assert len(sql) == 4
        assert not any(x in " ".join(sql).lower() for x in ("server_uuid", "database()", "alembic_version", "information_schema"))
        assert client.get("/acquisition-data/history/1").status_code == 404
        for code, reason in [(2013, "connection"), (1146, "missing_table"), (1054, "missing_column"),
                             (1142, "database_access_denied"), (1045, "database_access_denied"),
                             (1130, "database_access_denied"), (0, "unknown")]:
            events.clear()
            failure = OperationalError("fixture-secret", {}, Exception(code, "fixture-secret")) if code else RuntimeError("fixture-secret")
            result = client.get("/acquisition-data/options")
            assert result.status_code == 503 and result.json()["errorCode"] == "plc_facts_v2.not_ready"
            assert [entry for entry in events if entry[0][1] == "backend.database_failed"] == [
                (("WARNING", "backend.database_failed"), {"reason": reason})
            ]
            assert "fixture-secret" not in repr(events) + result.text


@pytest.mark.asyncio
@pytest.mark.parametrize("asynchronous", [False, True])
async def test_mysql_source_denial_event(monkeypatch, asynchronous):
    from database import engine

    target = engine.async_engine.sync_engine if asynchronous else engine.sync_engine
    if target.dialect.name != "mysql":
        pytest.skip("MySQL driver error")
    events = []

    def denied(*args, **kwargs):
        raise target.dialect.dbapi.OperationalError(1130, "fixture-secret")

    monkeypatch.setattr(target.dialect, "connect", denied)
    monkeypatch.setattr(engine, "log_event", lambda *args, **kw: events.append((args, kw)))
    with pytest.raises(OperationalError) as caught:
        if asynchronous:
            async with engine.async_engine.connect():
                pytest.fail("unexpected connection")
        else:
            with target.connect():
                pytest.fail("unexpected connection")
    assert caught.value.orig.args[0] == 1130 and not caught.value.connection_invalidated
    assert events == [(("WARNING", "backend.database_failed"), {"reason": "database_access_denied"})]


@pytest.mark.asyncio
async def test_manual_transactions(monkeypatch):
    from app.equipment_observation.schemas import Metric
    from app.equipment_observation.services import configuration, energy_meters
    from app.scheduling.models import Team
    from app.scheduling.schemas.records import TeamInput
    from app.scheduling.services.async_records import SchedulingService
    from common.exceptions import BusinessException

    monkeypatch.setattr(energy_meters, "current_clock", AsyncMock(return_value=datetime(2026, 12, 1)))
    metric = Metric(metricKey="test", sourceGroupKey="test", category="drive", nameZh="测试", nameEn="Test", valueType="number")
    for failure in (False, True):
        for operation in ("metric", "meter", "team"):
            db = SimpleNamespace(commit=AsyncMock(), rollback=AsyncMock(), add=Mock(), flush=AsyncMock(),
                                 get=AsyncMock(return_value=SimpleNamespace(category="drive")))
            if failure:
                db.commit.side_effect = IntegrityError("", {}, Exception())
            try:
                if operation == "team":
                    await SchedulingService(db).save_config(Team, TeamInput(teamName="T", status="active"))
                elif operation == "metric":
                    await configuration.create_metric(db, metric)
                else:
                    await energy_meters.create(db, {"meters": {}}, "M", dict(name_zh="表", name_en="M", read_roles=["admin"]))
            except (BusinessException, observation.ObservationError):
                assert failure
            else:
                assert not failure
            db.commit.assert_awaited_once()
            assert db.rollback.await_count == int(failure)


@pytest.mark.asyncio
async def test_unbound_task_evidence_and_authenticated_delivery(monkeypatch):
    from httpx import ASGITransport, AsyncClient
    from app.plc_facts.api import consumption
    from app.plc_facts.consumption_domain import delivery_id
    from app.plc_facts.services import async_consumption as service, observation_evidence
    from tests.test_acquisition_schema_compatibility import LayoutProbe

    now = datetime(2026, 12, 1, 8)
    consumer_id = "10000000-0000-4000-8000-000000000001"
    lease = "20000000-0000-4000-8000-000000000002"
    token = "a" * 40
    item = SimpleNamespace(consumer_id=consumer_id, lease_id=lease, lease_generation=2,
                           lease_expires_at=now + timedelta(seconds=30), desired_state="running",
                           target_plc=b"B", target_instance=b"device", target_db=22, target_generation=b"gen")
    grant = consumption_config.parse_grants({"grants": [
        dict(sha256=sha256(token.encode()).hexdigest(), consumerId=consumer_id, plcId="A",
             dbNumber=21, permissions=["pending", "read"])]})
    monkeypatch.setattr(consumption_config, "get_grants", lambda: grant)
    monkeypatch.setenv("PLC_FACTS_V2_PROFILE_FILE", "/does-not-exist")
    monkeypatch.setenv("PW_TARGET_JSON", "invalid")
    db = SimpleNamespace(run_sync=LayoutProbe().run_sync, commit=AsyncMock(), close=AsyncMock(), add=Mock())
    monkeypatch.setattr(consumption, "get_db_session", AsyncMock(return_value=db))
    monkeypatch.setattr(service.crud, "scoped_consumer", AsyncMock(return_value=item))
    monkeypatch.setattr(service.crud, "clock", AsyncMock(return_value=now))
    monkeypatch.setattr(service.crud, "pending", AsyncMock(return_value=None))
    monkeypatch.setattr(service.crud, "target_is_active", AsyncMock(return_value=True))
    monkeypatch.setattr(service.crud, "delivery", AsyncMock(side_effect=lambda *_: db.add.call_args.args[0] if db.add.called else None))
    monkeypatch.setattr(service, "first_event", AsyncMock(return_value=(SimpleNamespace(event_seq=3), None)))
    event = delivery_id(consumer_id, 3)
    path = f"/acquisition-consumers/{consumer_id}/pending/{event}"
    body = dict(eventSeq="3", configVersion="r1", configHash="1" * 64, serializerVersion="v1",
                bodySha256="2" * 64, target=service.delivery_target(item, 3))
    headers = {"Authorization": "Bearer " + token, "X-Consumer-Lease-Id": lease, "X-Consumer-Lease-Generation": "2"}
    app = FastAPI()
    app.include_router(consumption.router)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://fixture") as http:
        assert (await http.put(path, json=body)).status_code == 401
        stale = await http.put(path, headers={**headers, "X-Consumer-Lease-Generation": "1"}, json=body)
        assert stale.status_code == 409 and stale.json()["errorCode"].endswith(".lease_stale")
        wrong = {**body, "target": {**body["target"], "sourceGeneration": "wrong"}}
        denied = await http.put(path, headers=headers, json=wrong)
        assert denied.status_code == 409 and denied.json()["errorCode"].endswith(".delivery_mismatch")
        db.add.assert_not_called()
        for _ in range(2):
            response = await http.put(path, headers=headers, json=body)
            assert response.status_code == 200 and response.json()["data"] == {**body, "deliveryId": event}
        db.add.assert_called_once()

    source = SimpleNamespace(instance_id=b"device", source_generation=b"gen")
    db.execute = AsyncMock(side_effect=[SimpleNamespace(one=lambda: (now, 28800)),
                                       SimpleNamespace(scalar_one_or_none=lambda: source)])
    point = SimpleNamespace(observed_at=now, value_json="JOB", quality="good", data_type="STRING[16]")
    monkeypatch.setattr(observation_evidence.crud, "latest", AsyncMock(return_value=[point]))
    evidence = await observation_evidence.current_task(db, dict(plcId="A", dbNumber=21, taskPointId="task",
                                                               maxTaskAgeSeconds=10, idleValue=""))
    assert evidence["taskNo"] == "JOB" and evidence["state"] == "active"

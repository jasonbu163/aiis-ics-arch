"""在经指纹核验的专属 MySQL 上验证任务用量真实路由与迁移恢复。"""
import asyncio
from copy import deepcopy
from datetime import datetime
import os
import shutil
import subprocess
import sys
from uuid import UUID, uuid4

from fastapi import FastAPI
import httpx
import pytest
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import URL
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import Session

from app.equipment_observation.api import routes
from app.equipment_observation.models import EnergyMeter, EnergyMetric, EnergyReceipt, EnergySample, EnergyWriteSource
from app.equipment_observation.services.energy_write_sources import storage_identity
from database import Base, get_db
from tests_mysql.test_energy_registered_ingest_mysql import ROOT, fixture_profile, query


PREDECESSOR = "32ab7e787d26"
REVISION = "b5a134be681f"
SUCCESSOR = "energy008_unrelated"
USAGE = "/integration/energy/task-usage"
WRITE = "/integration/energy/registered-samples"
SOURCE = "obs008-source"
STAMP = datetime(2026, 11, 27, 11)
CONFIGS = (
    ("meter1", "power", "energy", 1, "cumulative", "kWh"),
    ("meter1", "power", "unitless", 2, "cumulative", ""),
    ("meter1", "power", "instant", 3, "instantaneous", "kW"),
    ("meter1", "other", "energy", 1, "cumulative", "MJ"),
    ("meter2", "water", "increment", 1, "interval", "m³"),
    ("meter2", "water", "other", 2, "interval", "m³"),
    ("电表-01", "电量", "累计电量", 1, "cumulative", "kWh"),
)


@pytest.fixture
def fixture_mysql(tmp_path):
    port, server, password, ack = (os.getenv(f"OBS010_TEST_{key}") for key in ("PORT", "UUID", "PASSWORD", "ACK"))
    if not all((port, server, password, ack)):
        pytest.skip("requires an explicitly confirmed isolated OBS-010 MySQL instance")
    assert port.isdecimal() and 20000 <= int(port) <= 65535 and str(UUID(server)) == server
    assert ack == f"ARCH-OBS-010-r1:127.0.0.1:{port}:{server}"
    schema = "energy008_" + uuid4().hex
    url = URL.create("mysql+pymysql", "root", password, "127.0.0.1", int(port))
    root = create_engine(url)
    with root.begin() as db:
        assert db.execute(text("SELECT @@server_uuid")).scalar_one() == server
        db.execute(text(f"CREATE DATABASE `{schema}` DEFAULT CHARACTER SET utf8mb4"))
    url = url.set(database=schema)
    engine = create_engine(url)
    profile = fixture_profile({"serverUuid": server, "schema": schema, "schemaRevision": "e9f3b5d7c021"})
    profile["meters"]["电表-01"] = {"meterId": "电表-01", "nameZh": "电表", "nameEn": "Electrical meter"}
    shutil.copytree(ROOT / "alembic", tmp_path / "alembic", ignore=shutil.ignore_patterns("__pycache__"))
    shutil.copyfile(ROOT / "alembic.ini", tmp_path / "alembic.ini")
    (tmp_path / "alembic/versions/energy008_unrelated.py").write_text(
        "from alembic import op\nimport sqlalchemy as sa\n"
        f"revision = '{SUCCESSOR}'\ndown_revision = '{REVISION}'\n"
        "def upgrade():\n    op.create_table('energy008_unrelated', sa.Column('id', sa.Integer, primary_key=True))\n"
        "def downgrade():\n    op.drop_table('energy008_unrelated')\n"
    )
    env = {
        **os.environ, "PYTHONPATH": str(ROOT), "PRIMARY_DATABASE": "mysql", "MYSQL_ENABLED": "true",
        "MYSQL_HOST": "127.0.0.1", "MYSQL_PORT": port, "MYSQL_USER": "root", "MYSQL_PASSWORD": password,
        "MYSQL_DATABASE": schema, "TEST_MYSQL_DATABASE": schema, "TESTING": "true",
        "MYSQL_ROOT_USER": "root", "MYSQL_ROOT_PASSWORD": password,
        "ENERGY_TASK_USAGE_EXPECTED_SCHEMA": schema, "ENERGY_TASK_USAGE_EXPECTED_SERVER_UUID": server,
        "JWT_SECRET_KEY": "isolated-energy-008-fixture", "ADMIN_BOOTSTRAP_ENABLED": "false",
    }

    def migrate(operation, revision, *, expected_server=server):
        result = subprocess.run(
            [sys.executable, "-m", "alembic", operation, revision], cwd=tmp_path,
            env={**env, "ENERGY_TASK_USAGE_EXPECTED_SERVER_UUID": expected_server},
            capture_output=True, text=True, timeout=30,
        )
        return result.returncode, (result.stdout + result.stderr).replace(password, "[redacted]")

    try:
        models = (EnergyMeter, EnergyMetric, EnergyReceipt, EnergySample, EnergyWriteSource)
        Base.metadata.create_all(engine, tables=[model.__table__ for model in models])
        query(engine, "ALTER TABLE energy_consumption_main DROP INDEX ix_energy_sample_task_meter_time, DROP COLUMN task_no")
        query(engine, "CREATE TABLE alembic_version (version_num VARCHAR(32) PRIMARY KEY)")
        query(engine, "INSERT INTO alembic_version VALUES (:rev)", rev=PREDECESSOR)
        yield engine, url.set(drivername="mysql+aiomysql"), profile, migrate
    finally:
        engine.dispose()
        with root.begin() as db:
            db.execute(text(f"DROP DATABASE `{schema}`"))
        root.dispose()


def test_partial_upgrade_recovery_and_safe_downgrade(fixture_mysql):
    engine, _, _, migrate = fixture_mysql
    query(engine, "ALTER TABLE energy_consumption_main ADD COLUMN task_no VARCHAR(50) COLLATE utf8mb4_bin NULL")
    code, log = migrate("upgrade", REVISION, expected_server=str(uuid4()))
    assert code != 0 and "target identity mismatch" in log
    assert query(engine, "SELECT version_num FROM alembic_version") == [(PREDECESSOR,)]
    assert query(engine, "SHOW INDEX FROM energy_consumption_main WHERE Key_name='ix_energy_sample_task_meter_time'") == []
    for action, version in (("upgrade", REVISION), ("upgrade", REVISION), ("downgrade", PREDECESSOR)):
        code, log = migrate(action, version)
        assert code == 0, log
    assert query(engine, "SHOW COLUMNS FROM energy_consumption_main LIKE 'task_no'") == []
    assert query(engine, "SHOW INDEX FROM energy_consumption_main WHERE Key_name='ix_energy_sample_meter_time'")


def body(minute, task, items):
    grouped = {}
    for meter, groups in items.items():
        for group, sample in groups.items():
            grouped.setdefault(group, {})[meter] = sample
    return {"sourceKey": SOURCE, "target": "energy", "taskNo": task,
            "observedAt": f"2026-11-27T11:{minute:02}:00+08:00", "items": grouped}


def readings(energy, **other):
    return {"meter1": {"power": {"quality": "good", "values": {"energy": energy, **other}}}}


def interval(left, right, increment, *, key="increment"):
    return {"meter2": {"water": {"quality": "good", "values": {key: increment},
             "intervalStartAt": f"2026-11-27T11:{left:02}:00+08:00",
             "intervalEndAt": f"2026-11-27T11:{right:02}:00+08:00"}}}


@pytest.mark.asyncio
async def test_task_usage_http_snapshot_and_registered_atomicity(fixture_mysql, monkeypatch):
    engine, async_url, profile, migrate = fixture_mysql
    code, log = migrate("upgrade", SUCCESSOR)
    assert code == 0, log
    monkeypatch.setattr(routes, "get_profile", lambda: profile)
    with Session(engine) as db:
        for name in (SOURCE, "other-source"):
            db.add(EnergyWriteSource(source_key=name, storage_identity=storage_identity(name), enabled=True,
                                     created_at=STAMP, updated_at=STAMP))
        for meter, group, key, slot, mode, unit in CONFIGS:
            db.add(EnergyMetric(meter_id=meter, group_key=group, metric_key=key, slot_no=slot, name_zh=key,
                                name_en=key, value_type="number", quantity_key="energy", measurement_mode=mode,
                                unit=unit, enabled=True, rules={"continuityConfirmed": True, "maxGapSeconds": 180}))
        db.commit()

    async_engine = create_async_engine(async_url, isolation_level="READ COMMITTED")
    commit_unknown = False

    class FixtureSession(AsyncSession):
        async def commit(self):
            nonlocal commit_unknown
            await super().commit()
            if commit_unknown and any(isinstance(obj, EnergyReceipt) for obj in self.identity_map.values()):
                commit_unknown = False
                raise RuntimeError("synthetic lost commit acknowledgment")

    sessions = async_sessionmaker(async_engine, class_=FixtureSession, expire_on_commit=False, autoflush=False)

    async def database():
        async with sessions() as db:
            yield db

    app = FastAPI()
    app.include_router(routes.router, prefix="/api/v1")
    app.dependency_overrides[get_db] = database

    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://fixture/api/v1") as client:
            async def post(document):
                result = await client.post(WRITE, json=document)
                assert result.status_code == 200, result.text
                return result.json()

            async def usage(task, **filters):
                reply = await client.get(USAGE, params={"taskNo": task, **filters})
                assert reply.status_code == 200, reply.text
                return reply.json()["data"]

            first = body(1, " 000a ", readings(1000, unitless=5))
            second = body(3, "000A", {**readings(1010, unitless=6, instant=0), **interval(1, 3, 2.5)})
            concurrent = await asyncio.gather(post(second), post(second))
            assert concurrent[0] == concurrent[1] and len(concurrent[0]["data"]["records"]) == 2
            await post(first)
            equivalent = deepcopy(second)
            equivalent.update(taskNo=" 000a ", observedAt="2026-11-27T03:03:00Z")
            equivalent["items"] = dict(reversed(list(equivalent["items"].items())))
            equivalent["items"]["power"]["meter1"]["values"]["energy"] = 1010.0
            assert await post(equivalent) == concurrent[0]
            for modification in (dict(second, taskNo="000B"), {k: v for k, v in second.items() if k != "taskNo"}):
                response = await client.post(WRITE, json=modification)
                assert response.status_code == 409 and response.json()["errorCode"].endswith("event_conflict")
            assert query(engine, "SELECT COUNT(*),COUNT(DISTINCT ingest_receipt_id) FROM energy_consumption_main WHERE task_no='000A'") == [(3, 2)]
            checks = await usage(" 000a ")
            by_key = {r["metricKey"]: r for r in checks["items"]}
            assert (by_key["energy"]["amount"], by_key["energy"]["latest"], by_key["increment"]["amount"]) == (10, 1010, 2.5)
            assert (by_key["instant"]["amount"], by_key["instant"]["latest"]) == (None, 0)
            assert checks["taskNo"] == "000A"
            assert await usage(".") == {"taskNo": ".", "items": []}
            assert await usage("..") == {"taskNo": "..", "items": []}
            for params, reason in (({}, "invalid_request"), ({"taskNo":"中"}, "invalid_task"),
                                   ({"taskNo":"a" * 51}, "invalid_task"),
                                   ({"taskNo":"000A","metricKey":" bad"}, "invalid_request"),
                                   ({"taskNo":"000A","meterId":"bad\u200d"}, "invalid_request")):
                response = await client.get(USAGE, params=params)
                assert response.status_code == 422 and response.json()["errorCode"] == "equipment_observation." + reason
            for bad in (50, True, "x" * 51, "?", ""):
                response = await client.post(WRITE, json=body(4, bad, readings(1011)))
                assert response.status_code == 422 and response.json()["errorCode"].endswith("invalid_task")

            for minute in (4, 5):
                await post(body(minute, "UTF8", {"电表-01": {"电量": {"quality": "good", "values": {"累计电量": 100 + minute}}},
                                                 "meter1": {"other": {"quality": "good", "values": {"energy": 100 + minute}}}}))
            keys = {"taskNo":"UTF8", "meterId":"电表-01", "groupKey":"电量", "metricKey":"累计电量"}
            encoded = await client.get(USAGE, params=keys)
            assert "%E7%94%B5" in str(encoded.request.url)
            assert encoded.json()["data"]["items"][0]["amount"] == 1
            assert (await client.get(USAGE, params=keys, headers={"Authorization":"Bearer invalid"})).json() == encoded.json()
            assert await usage("UTF8", meterId="电表-01", groupKey="电量", metricKey="累计电量X") == {"taskNo":"UTF8","items":[]}
            assert (await usage("UTF8"))["items"][0]["unit"] == "MJ"
            assert (await usage("UTF8", meterId="Meter1"))["items"] == []
            query(engine, "UPDATE energy_metric_configs SET enabled=0 WHERE metric_key='累计电量'")
            assert (await client.get(USAGE, params=keys)).json() == encoded.json()

            attributed_conflict = body(5, "OTHER", {"电表-01": {
                "电量": {"quality": "good", "values": {"累计电量": 105}}
            }})
            # 停用项仍可读，先恢复配置以验证其他发送方可写。
            query(engine, "UPDATE energy_metric_configs SET enabled=1 WHERE metric_key='累计电量'")
            attributed_conflict["sourceKey"] = "other-source"
            await post(attributed_conflict)
            response = (await client.get(USAGE, params=keys)).json()["data"]["items"][0]
            assert (response["reason"], response["latest"]) == ("task_boundary", 105)

            await post(body(6, "UNKNOWN", interval(3, 4, 7)))
            assert (await usage("000A", metricKey="increment"))["items"][0]["amount"] == 2.5
            await post(body(7, None, interval(2, 4, 7)))
            assert (await usage("000A", metricKey="increment"))["items"][0]["reason"] == "task_boundary"

            for minute, left, right in ((12, 10, 11), (13, 11, 12)):
                document = body(minute, "OVERFLOW", interval(left, right, 1e308))
                document["items"]["water"]["meter2"]["values"]["other"] = 2
                await post(document)
            overflows = {row["metricKey"]: row for row in (await usage("OVERFLOW"))["items"]}
            assert overflows["increment"]["reason"] == "amount_out_of_range"
            assert overflows["other"]["amount"] == 4

            query(engine, """CREATE TRIGGER obs008_fail_second BEFORE INSERT ON energy_consumption_main
                FOR EACH ROW BEGIN IF NEW.meter_id = 'meter2' THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'energy008 isolated second insert failure'; END IF; END""")
            failed = body(8, "ATOMIC", {**readings(1030), **interval(7, 8, 3)})
            before = query(engine, "SELECT COUNT(*) FROM energy_ingest_receipts")
            assert (await client.post(WRITE, json=failed)).status_code == 503
            assert query(engine, "SELECT COUNT(*) FROM energy_ingest_receipts") == before
            query(engine, "DROP TRIGGER obs008_fail_second")
            commit_unknown = True
            uncertain = await client.post(WRITE, json=failed)
            assert uncertain.status_code == 503 and uncertain.json()["errorCode"].endswith("commit_unknown")
            retry = await post(failed)
            assert await post(failed) == retry and len(retry["data"]["records"]) == 2

            # 并发提交在唯一事实读取开始前可见；无后续单独的边界或配置读。
            statements = []
            injected = False

            @event.listens_for(async_engine.sync_engine, "before_cursor_execute")
            def concurrent_writer(_conn, _cursor, statement, _params, _context, _executemany):
                nonlocal injected
                statements.append(statement)
                if "WITH task_bounds AS" not in statement or injected:
                    return
                injected = True
                query(engine, """INSERT INTO energy_consumption_main
                    (meter_id,group_key,task_no,observed_at,quality,local_values,ingest_receipt_id)
                    SELECT 'meter1','power',NULL,'2026-11-27 11:02:00','good',JSON_OBJECT('01',1005),id
                    FROM energy_ingest_receipts ORDER BY id LIMIT 1""")

            try:
                crossed = await usage("000A", meterId="meter1", groupKey="power")
            finally:
                event.remove(async_engine.sync_engine, "before_cursor_execute", concurrent_writer)
            by_key = {r["metricKey"]: r for r in crossed["items"]}
            assert injected and len(statements) == 2 and "WITH task_bounds AS" in statements[1]
            assert (by_key["energy"]["reason"], by_key["energy"]["latest"]) == ("task_boundary", 1010)
            assert (by_key["unitless"]["reason"], by_key["unitless"]["unit"]) == ("unit_unknown", None)
            assert (await usage("UTF8", meterId="meter1", groupKey="other"))["items"][0]["amount"] == 1

            before = query(engine, "SELECT id,task_no,local_values FROM energy_consumption_main ORDER BY id")
            await usage("000A")
            assert query(engine, "SELECT id,task_no,local_values FROM energy_consumption_main ORDER BY id") == before
            monkeypatch.setattr(routes, "get_profile", lambda: {**profile, "target": {**profile["target"], "serverUuid": str(uuid4())}})
            assert (await client.get(USAGE, params={"taskNo":"000A"})).status_code == 503
            monkeypatch.setattr(routes, "get_profile", lambda: profile)
            with monkeypatch.context() as closed:
                from app.equipment_observation.domain import reject

                def unavailable():
                    reject("not_ready", 503)

                closed.setattr(routes, "get_profile", unavailable)
                assert (await client.get(USAGE, params={"taskNo":"000A"})).status_code == 503
            query(engine, "RENAME TABLE energy_metric_configs TO energy008_hidden_metrics")
            assert (await client.get(USAGE, params={"taskNo":"000A"})).json()["errorCode"].endswith("not_ready")
            query(engine, "RENAME TABLE energy008_hidden_metrics TO energy_metric_configs")
            code, log = migrate("downgrade", PREDECESSOR)
            assert code != 0 and "would discard assigned samples" in log
            assert query(engine, "SELECT version_num FROM alembic_version") == [(REVISION,)]
            assert query(engine, "SELECT id,task_no,local_values FROM energy_consumption_main ORDER BY id") == before
            assert await post(failed) == retry
    finally:
        await async_engine.dispose()

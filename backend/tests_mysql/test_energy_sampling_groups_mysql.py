"""在指纹限定的 MySQL 上验证采样组回填、事务锁及跨版本收包。"""
import asyncio
from copy import deepcopy
from datetime import datetime
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys
from uuid import UUID, uuid4

from fastapi import FastAPI
import httpx
import pytest
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import URL
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import Session

from app.equipment_observation.api import routes
from app.equipment_observation.models import (
    EnergyCurveGroup, EnergyMeter, EnergyMetric, EnergyReceipt, EnergySample, EnergySamplingGroup, EnergyWriteSource,
)
from app.equipment_observation.services.energy_write_sources import storage_identity
from database import Base, get_db
from tests.test_energy_curve_groups import assert_error
from tests.test_energy_registered_ingest import ADMIN, MANAGE, WRITE, install_auth
from tests.test_energy_sampling_groups import GROUP_FIRST, GROUPS, METRICS
from tests_mysql.test_energy_registered_ingest_mysql import ROOT, fixture_profile, query


PREDECESSOR = "b5a134be681f"
REVISION = "2acfa1b798e4"
SUCCESSOR = "energy009_unrelated"
STAMP = datetime(2026, 11, 28, 8)
EXAMPLE = Path(__file__).resolve().parents[2] / "contracts/published/http-api/energy-registered-ingest-v2/examples/batch.json"


@pytest.fixture
def migration_target(tmp_path):
    port, server, password, ack = (os.getenv(f"OBS010_TEST_{key}") for key in ("PORT", "UUID", "PASSWORD", "ACK"))
    if not all((port, server, password, ack)):
        pytest.skip("requires an explicitly confirmed isolated MySQL instance")
    assert port.isdecimal() and 20000 <= int(port) <= 65535 and str(UUID(server)) == server
    assert ack == f"ARCH-OBS-010-r1:127.0.0.1:{port}:{server}"
    schema = "energy009_" + uuid4().hex
    url = URL.create("mysql+pymysql", "root", password, "127.0.0.1", int(port))
    root = create_engine(url)
    with root.begin() as db:
        assert db.execute(text("SELECT @@server_uuid")).scalar_one() == server
        db.execute(text(f"CREATE DATABASE `{schema}` DEFAULT CHARACTER SET utf8mb4"))
    url = url.set(database=schema)
    engine = create_engine(url)
    profile = fixture_profile({"serverUuid": server, "schema": schema, "schemaRevision": PREDECESSOR})
    shutil.copytree(ROOT / "alembic", tmp_path / "alembic", ignore=shutil.ignore_patterns("__pycache__"))
    shutil.copyfile(ROOT / "alembic.ini", tmp_path / "alembic.ini")
    (tmp_path / "alembic/versions/energy009_unrelated.py").write_text(
        "from alembic import op\nimport sqlalchemy as sa\n"
        f"revision = '{SUCCESSOR}'\ndown_revision = '{REVISION}'\n"
        "def upgrade():\n    op.create_table('energy009_unrelated', sa.Column('id', sa.Integer, primary_key=True))\n"
    )
    env = {
        **os.environ, "PYTHONPATH": str(ROOT), "PRIMARY_DATABASE": "mysql", "MYSQL_ENABLED": "true",
        "MYSQL_HOST": "127.0.0.1", "MYSQL_PORT": port, "MYSQL_USER": "root", "MYSQL_PASSWORD": password,
        "MYSQL_DATABASE": schema, "TEST_MYSQL_DATABASE": schema, "TESTING": "true",
        "MYSQL_ROOT_USER": "root", "MYSQL_ROOT_PASSWORD": password,
        "ENERGY_SAMPLING_GROUP_EXPECTED_SCHEMA": schema, "ENERGY_SAMPLING_GROUP_EXPECTED_SERVER_UUID": server,
        "JWT_SECRET_KEY": "isolated-energy-009-fixture", "ADMIN_BOOTSTRAP_ENABLED": "false",
    }

    def migrate(revision, operation="upgrade", *, expected_server=server):
        result = subprocess.run(
            [sys.executable, "-m", "alembic", operation, revision], cwd=tmp_path,
            env={**env, "ENERGY_SAMPLING_GROUP_EXPECTED_SERVER_UUID": expected_server},
            capture_output=True, text=True, timeout=35,
        )
        return result.returncode, (result.stdout + result.stderr).replace(password, "[redacted]")

    try:
        models = (EnergyMeter, EnergyMetric, EnergyReceipt, EnergySample, EnergyWriteSource, EnergyCurveGroup)
        Base.metadata.create_all(engine, tables=[model.__table__ for model in models])
        query(engine, "CREATE TABLE alembic_version (version_num VARCHAR(32) PRIMARY KEY)")
        query(engine, "INSERT INTO alembic_version VALUES (:rev)", rev=PREDECESSOR)
        yield engine, url.set(drivername="mysql+aiomysql"), profile, migrate
    finally:
        engine.dispose()
        with root.begin() as db:
            db.execute(text(f"DROP DATABASE `{schema}`"))
        root.dispose()


def test_empty_recovery_validation_and_downgrade(migration_target):
    engine, _, _, migrate = migration_target
    result, log = migrate(REVISION, expected_server=str(uuid4()))
    assert result and "target mismatch" in log
    assert not inspect(engine).has_table("energy_sampling_groups")
    EnergySamplingGroup.__table__.create(engine)
    code, log = migrate(REVISION)
    assert code == 0, log
    assert query(engine, "SELECT * FROM energy_sampling_groups") == []
    code, log = migrate(PREDECESSOR, "downgrade")
    assert code and "retain energy sampling groups" in log
    assert query(engine, "SELECT version_num FROM alembic_version") == [(REVISION,)]


def meter_first(document):
    items = {}
    for group, meters in document["items"].items():
        for meter, sample in meters.items():
            items.setdefault(meter, {})[group] = sample
    return {**document, "items": items}


def before_image(engine):
    return {table: query(engine, f"SELECT * FROM {table} ORDER BY {order}")
            for table, order in (("energy_consumption_main", "id"), ("energy_ingest_receipts", "id"),
                                 ("energy_metric_configs", "meter_id, group_key, metric_key"),
                                 ("energy_curve_group_configs", "curve_group_key"))}


def prepare(engine, profile, document):
    with Session(engine) as db:
        source = document["sourceKey"]
        db.add(EnergyWriteSource(source_key=source, storage_identity=storage_identity(source),
                                 enabled=True, created_at=STAMP, updated_at=STAMP))
        for group, meters in document["items"].items():
            for meter, sample in meters.items():
                profile["meters"][meter] = {"meterId": meter, "nameZh": meter, "nameEn": meter}
                profile["meterReadScopes"]["admin"].append(meter)
                for key in sample["values"]:
                    db.add(EnergyMetric(meter_id=meter, group_key=group, metric_key=key, slot_no=1,
                                        name_zh=key, name_en=key, value_type="number", quantity_key=group,
                                        measurement_mode="cumulative", enabled=True,
                                        unit="kWh" if group == "electricity" else "m³",
                                        rules={"continuityConfirmed": True, "maxGapSeconds": 300}))
        db.add(EnergyCurveGroup(curve_group_key="curve-only", title_zh="保留", title_en="", meter_id="meter-01",
                                group_key="CurveOnly", enabled=True, sort_order=0, series=[]))
        # 仅曲线引用且仅大小写不同，不可在回填中归并。
        db.add(EnergyCurveGroup(curve_group_key="case", title_zh="保留", title_en="", meter_id="meter-01",
                                group_key="curveonly", enabled=True, sort_order=0, series=[]))
        db.add(EnergyCurveGroup(curve_group_key="bad", title_zh="异常", title_en="", meter_id="meter-01",
                                group_key="CurveOnly ", enabled=True, sort_order=0, series=[]))
        db.commit()


@pytest.mark.asyncio
async def test_real_backfill_shared_receipts_and_configuration_lock(migration_target, monkeypatch):
    engine, async_url, profile, migrate = migration_target
    document = json.loads(EXAMPLE.read_text())["request"]
    prepare(engine, profile, document)
    monkeypatch.setattr(routes, "get_profile", lambda: profile)
    async_engine = create_async_engine(async_url, isolation_level="READ COMMITTED")
    lost_ack = False

    class FixtureSession(AsyncSession):
        async def commit(self):
            nonlocal lost_ack
            await super().commit()
            if lost_ack and any(isinstance(row, EnergyReceipt) for row in self.identity_map.values()):
                lost_ack = False
                raise RuntimeError("synthetic lost commit acknowledgment")

    sessions = async_sessionmaker(async_engine, class_=FixtureSession, expire_on_commit=False, autoflush=False)

    async def db():
        async with sessions() as session:
            yield session

    app = FastAPI()
    app.include_router(routes.router, prefix="/api/v1")
    app.dependency_overrides[get_db] = db
    install_auth(app)
    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://fixture/api/v1") as client:
            async def send(path, data):
                response = await client.post(path, json=data)
                assert response.status_code == 200, response.text
                assert len(response.json()["data"]["records"]) == 7
                return response.json()

            first = meter_first(document)
            await send(WRITE, {k: v for k, v in first.items() if k != "taskNo"} | {"observedAt": "2026-11-28T07:59:00+08:00"})
            old_receipt = await send(WRITE, first)
            query(engine, "UPDATE energy_consumption_main SET group_key='sample-only' WHERE task_no IS NULL AND meter_id='water-01'")
            code, log = migrate(REVISION)
            assert code and "invalid legacy energy sampling group key" in log
            assert not inspect(engine).has_table("energy_sampling_groups")
            query(engine, "DELETE FROM energy_curve_group_configs WHERE curve_group_key='bad'")
            before = before_image(engine)
            EnergySamplingGroup.__table__.create(engine)
            query(engine, "INSERT INTO energy_sampling_groups VALUES ('electricity','电力','Electricity',5,1)")
            code, log = migrate(SUCCESSOR)
            assert code == 0, log
            assert before_image(engine) == before
            catalog = (await client.get(GROUPS, headers=ADMIN)).json()["data"]
            assert {row["groupKey"] for row in catalog} == set(document["items"]) | {"CurveOnly", "curveonly", "sample-only"}
            assert catalog[-1] == {"groupKey": "electricity", "nameZh": "电力", "nameEn": "Electricity",
                                   "sortOrder": 5, "enabled": True}
            assert await send(GROUP_FIRST, document) == old_receipt

            second = deepcopy(document)
            second["observedAt"] = "2026-11-28T08:01:00+08:00"
            for meters in second["items"].values():
                for sample in meters.values():
                    key, value = next(iter(sample["values"].items()))
                    sample["values"][key] = value + 10
            results = await asyncio.gather(send(GROUP_FIRST, second), send(WRITE, meter_first(second)))
            assert results[0] == results[1]
            assert query(engine, "SELECT COUNT(*), COUNT(DISTINCT ingest_receipt_id) FROM energy_consumption_main") == [(21, 3)]
            assert query(engine, "SELECT DISTINCT contract_version, result_version FROM energy_ingest_receipts") == [
                ("aiis.energy-registered/v1", "r1")
            ]
            latest = await client.get("/integration/energy/latest", params={"meterId": "meter-01", "groupKey": "electricity"})
            assert latest.status_code == 200 and latest.json()["data"]["items"][0]["values"]["totalEnergy"] == 1310
            history = await client.get("/integration/energy/samples", params={"meterId": "meter-01", "groupKey": "electricity",
                                       "from": document["observedAt"], "to": "2026-11-28T08:02:00+08:00"})
            assert history.status_code == 200 and len(history.json()["data"]["items"]) == 2
            usage = await client.get("/integration/energy/task-usage", params={"taskNo": document["taskNo"]})
            assert usage.status_code == 200, usage.text
            assert [row["amount"] for row in usage.json()["data"]["items"]] == [10] * 7

            metric = {"meterId": "meter-01", "groupKey": "electricity", "metricKey": "test", "slotNo": 2,
                      "nameZh": "指标", "nameEn": "Metric", "valueType": "number", "quantityKey": "electricity",
                      "enabled": True, "measurementMode": "instantaneous"}
            # 先在真实事务持有目录行锁并停用，HTTP 新引用应等提交后读取最新状态。
            async with sessions() as lock:
                row = await lock.get(EnergySamplingGroup, "electricity", with_for_update=True)
                row.enabled = False
                await lock.flush()
                creation = asyncio.create_task(client.post(METRICS, headers=ADMIN, json=metric))
                await asyncio.sleep(0.05)
                assert not creation.done()
                await lock.commit()
            assert_error(await creation, 422, "sampling_group_unavailable")
            assert await send(GROUP_FIRST, document) == old_receipt

            third = {**second, "observedAt": "2026-11-28T08:02:00+08:00"}
            lost_ack = True
            assert_error(await client.post(GROUP_FIRST, json=third), 503, "commit_unknown")
            assert await send(WRITE, meter_first(third)) == await send(GROUP_FIRST, third)
            assert query(engine, "SELECT COUNT(*), COUNT(DISTINCT ingest_receipt_id) FROM energy_consumption_main") == [(28, 4)]
    finally:
        await async_engine.dispose()

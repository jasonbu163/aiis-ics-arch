"""在专用 MySQL 验证能耗曲线迁移保护、历史数据与并发部分更新。"""
import asyncio
from datetime import datetime
import json
import os
from pathlib import Path
import subprocess
import sys
from uuid import uuid4

from fastapi import FastAPI
import httpx
import pytest
from sqlalchemy import inspect, text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import Session

from app.equipment_observation.api import routes
from app.equipment_observation.models import EnergySamplingGroup
from app.equipment_observation.models import EnergyMetric, EnergyReceipt, EnergySample, HistorySample, LatestSnapshot, Receipt
from database import get_db
from tests.test_energy_curve_groups import (
    CONSUMPTION, CONSUMPTION_V2, MANAGEMENT, MANAGEMENT_V2, TABLE, assert_error, bound, payload, seed_curve_metrics, series,
)
from tests.test_energy_public_reads import HISTORY, LATEST
from tests.test_energy_registered_ingest import ADMIN, MANAGE, OPERATOR, WRITE, install_auth
from tests.test_equipment_observation_r10_flow import document
from tests_mysql.test_energy_registered_ingest_mysql import (
    LEGACY_ROUTE, MACHINE, METER_REVISION, SUCCESSOR, fixture_profile, query, snapshot, target,  # noqa: F401
)

REVISION = "af6d8b2c4e90"
PREDECESSOR = "63ee9a7124d0"
BINDINGS = "e8c6b2a4d019"
INDEX = "ix_energy_curve_groups_meter"
PREFIX = "ENERGY_CURVE_MULTI_METER_"
STAMP = datetime(2026, 11, 24, 12)


def seed_curve_samples(session):
    total = session.get(EnergyMetric, ("meter1", "electricity", "total"))
    total.rules = {"continuityConfirmed": True, "maxGapSeconds": 60}
    receipt = EnergyReceipt(target="energy", producer_id="curve-fixture", event_id="retained",
                            request_digest=bytes(32), outcome="stored", processed_at=STAMP)
    session.add(receipt)
    session.flush()
    for sec, values, quality, interval in (
        (0, {"01": 0, "02": 4, "04": 12}, "good", None),
        (20, {"02": 5, "04": 14}, "good", None),
        (20, {"01": 5, "04": 14}, "bad", None),
        (40, {"01": 0, "02": 7, "04": 17, "05": 5}, "good", (0, 40)),
        (50, {"01": 0, "02": 7, "04": 18}, "good", None),
    ):
        session.add(EnergySample(meter_id="meter1", group_key="electricity", observed_at=STAMP.replace(second=sec),
            quality=quality, interval_start_at=STAMP.replace(second=interval[0]) if interval else None,
            interval_end_at=STAMP.replace(second=interval[1]) if interval else None,
            local_values=values, ingest_receipt_id=receipt.id, created_at=STAMP, updated_at=STAMP))
    session.add(EnergySample(meter_id="meter2", group_key="electricity", observed_at=STAMP,
                            quality="good", local_values={"03": 23}, ingest_receipt_id=receipt.id))
    for kind, model in (("latest", LatestSnapshot), ("history", HistorySample)):
        retained = Receipt(target=kind, producer_id="curve-fixture", event_id="retained",
                           request_digest=bytes(32), outcome="stored", processed_at=STAMP)
        session.add(retained)
        session.flush()
        session.add(model(equipment_id="line", task_no="000042", observed_at=STAMP, quality="good",
                          source_sample_key=bytes(32), ingest_receipt_id=retained.id,
                          local_values={}, created_at=STAMP, updated_at=STAMP))
    session.commit()


@pytest.mark.asyncio
@pytest.mark.parametrize("target", [BINDINGS], indirect=True)
async def test_curve_migration_guarded_successor_and_http(target, monkeypatch, tmp_path):
    engine, async_url, migrate, identity = target
    monkeypatch.setattr(routes, "get_profile", lambda: fixture_profile(identity))
    code, log = migrate(METER_REVISION)
    assert code == 0, log
    with Session(engine) as session:
        seed_curve_metrics(session)
        seed_curve_samples(session)
    before = snapshot(engine)
    tables = set(inspect(engine).get_table_names())
    code, log = migrate(REVISION, expected_server=str(uuid4()))
    assert code != 0 and "migration target mismatch" in log
    assert set(inspect(engine).get_table_names()) == tables

    # 模拟 DDL 后版本尚未推进的中断。目标出现时必须停住，保留内容供维护审查。
    query(engine, f"CREATE TABLE {TABLE} (marker INT NOT NULL)")
    query(engine, f"INSERT INTO {TABLE} VALUES (71)")
    code, log = migrate(REVISION)
    assert code != 0 and "curve group table already exists" in log
    assert query(engine, f"SELECT marker FROM {TABLE}") == [(71,)]
    assert query(engine, "SELECT version_num FROM alembic_version") == [(METER_REVISION,)]
    query(engine, f"DROP TABLE {TABLE}")
    code, log = migrate(REVISION)
    assert code == 0, log
    assert set(inspect(engine).get_table_names()) == tables | {TABLE}
    assert inspect(engine).get_foreign_keys(TABLE) == []
    assert snapshot(engine) == before

    # 旧迁移的独立验收完成，补齐当前 API 创建指标/曲线所需的目录表。
    EnergySamplingGroup.__table__.create(engine)
    with engine.begin() as db:
        db.execute(text("INSERT INTO energy_sampling_groups (group_key, name_zh, name_en) VALUES ('electricity', '电力', 'Electricity')"))

    # 旧曲线迁移已经验证，用真实旧表和专用库建立新版迁移的前驱夹具。
    query(engine, "UPDATE alembic_version SET version_num = :revision", revision=PREDECESSOR)
    legacy = [
        payload("retained", series=[series("standby", style="dashed"), series("primary")]),
        payload("disabled", enabled=False, sortOrder=-1),
    ]
    for row in legacy:
        query(engine, f"""
            INSERT INTO {TABLE} (curve_group_key, title_zh, title_en, meter_id, group_key, sort_order, enabled, series)
            VALUES (:curveGroupKey, :titleZh, '', :meterId, :groupKey, :sortOrder, :enabled, :series)
        """, **{**row, "series": json.dumps(row["series"])})

    evidence = tmp_path / "upgrade-1.json"
    versions = tmp_path / "alembic/versions"
    binding_script, = versions.glob(f"*{BINDINGS}*.py")
    original_script = binding_script.read_text()

    def unified(revision=BINDINGS, *, direction="upgrade", path=evidence, **overrides):
        from settings import settings
        target_identity = f"{identity['schema']}:{identity['serverUuid']}:{direction}"
        cfg = {**os.environ, "PRIMARY_DATABASE": "mysql", "MYSQL_ENABLED": "true", "MYSQL_HOST": "127.0.0.1",
               "MYSQL_PORT": str(engine.url.port), "MYSQL_USER": "root", "MYSQL_PASSWORD": engine.url.password,
               "MYSQL_DATABASE": identity["schema"], "TEST_MYSQL_DATABASE": identity["schema"], "TESTING": "true",
               "JWT_SECRET_KEY": settings.JWT_SECRET_KEY, "PYTHONPATH": str(Path(__file__).resolve().parents[1]),
               PREFIX + "EXPECTED_SCHEMA": identity["schema"], PREFIX + "EXPECTED_SERVER_UUID": identity["serverUuid"],
               PREFIX + "WINDOW_CONFIRMED": target_identity, PREFIX + "EVIDENCE_FILE": str(path), **overrides}
        result = subprocess.run([sys.executable, "-m", "alembic", direction, revision], cwd=tmp_path, env=cfg,
                                capture_output=True, text=True, timeout=40)
        return result.returncode, (result.stdout + result.stderr).replace(engine.url.password, "[redacted]")

    def must(result, error=None):
        status, log = result
        assert bool(status) == bool(error), log
        if error:
            assert error in log, log

    def pause_after(marker):
        # 仅在隔离迁移源码中插入故障点，真实 DDL 与回填逻辑仍执行。
        assert marker in original_script
        binding_script.write_text(original_script.replace(marker, marker + '\n        raise RuntimeError("fixture pause")', 1))

    def legacy_shape():
        inspector = inspect(engine)
        meter = next(column for column in inspector.get_columns(TABLE) if column["name"] == "meter_id")
        assert meter["type"].length == 64 and meter["type"].collation == "utf8mb4_bin"
        return meter["nullable"], [index["name"] for index in inspector.get_indexes(TABLE)]

    def decoded():
        return [(key, json.loads(values)) for key, values in query(engine, f"SELECT curve_group_key, series FROM {TABLE} ORDER BY curve_group_key")]

    must(unified(**{PREFIX + "EXPECTED_SERVER_UUID": str(uuid4())}), "target mismatch")
    must(unified(**{PREFIX + "EXPECTED_SCHEMA": "mysql"}), "target mismatch")
    must(unified(**{PREFIX + "WINDOW_CONFIRMED": ""}), "confirm the maintenance window")
    assert not evidence.exists()
    query(engine, f"ALTER TABLE {TABLE} DROP INDEX {INDEX}")
    must(unified(), "unexpected energy curve meter column or index state")
    query(engine, f"ALTER TABLE {TABLE} ADD INDEX {INDEX} (meter_id)")
    query(engine, f"UPDATE {TABLE} SET series = '[1]' WHERE curve_group_key = 'disabled'")
    must(unified(), "invalid series list")
    assert not evidence.exists()
    query(engine, f"UPDATE {TABLE} SET series = :value WHERE curve_group_key = 'disabled'",
          value=json.dumps(legacy[1]["series"]))

    # 元数据共享读锁允许回填与读回，阻止 ALTER 在仍持有读锁时完成。
    with engine.connect() as held:
        held.execute(text(f"SELECT COUNT(*) FROM {TABLE}"))
        migration = asyncio.create_task(asyncio.to_thread(unified))
        for _ in range(100):
            waiting = query(engine, "SELECT STATE FROM information_schema.PROCESSLIST WHERE STATE = 'Waiting for table metadata lock'")
            if waiting:
                break
            if migration.done():
                must(await migration)
                pytest.fail("DDL completed while the predecessor table metadata lock was held")
            await asyncio.sleep(0.025)
        assert waiting
        assert evidence.exists()
        # DDL 还在等待，回填已提交并可读。释放专用锁后让迁移正常完成。
        held.rollback()
        must(await migration)
    assert "meter_id" not in {column["name"] for column in inspect(engine).get_columns(TABLE)}
    assert inspect(engine).get_indexes(TABLE) == []
    assert [(key, [item["meterId"] for item in items]) for key, items in decoded()] == [
        ("disabled", ["meter1"]), ("retained", ["meter1", "meter1"])]
    assert snapshot(engine) == before
    assert query(engine, "SELECT version_num FROM alembic_version") == [(BINDINGS,)]
    # 模拟 DDL 已提交但 revision 未更新，必须使用此前证据。
    query(engine, "UPDATE alembic_version SET version_num = :revision", revision=PREDECESSOR)
    must(unified(path=tmp_path / "missing.json"), "original durable reconciliation evidence")
    must(unified())

    async_engine = create_async_engine(async_url)
    sessions = async_sessionmaker(async_engine, expire_on_commit=False, autoflush=False)

    async def db():
        async with sessions() as session:
            yield session

    app = FastAPI()
    app.include_router(routes.router, prefix="/api/v1")
    app.dependency_overrides[get_db] = db
    install_auth(app)
    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://fixture/api/v1") as client:
            for row in legacy:
                expected = {**row, "titleEn": ""}
                configuration = (await client.get(MANAGEMENT, headers=ADMIN)).json()["data"]
                assert expected in configuration
            await check_curves(client, engine, unified, before)

            rollback = tmp_path / "downgrade-1.json"
            before_multimeter = decoded()
            must(unified(PREDECESSOR, direction="downgrade", path=rollback), "multiple meters")
            assert decoded() == before_multimeter and not rollback.exists()
            restore = await client.patch(MANAGEMENT_V2 + "/curves", headers=ADMIN, json={
                "series": [bound("meter1"), bound("meter1", "standby", style="dashed")]})
            assert restore.status_code == 200, restore.text
            # ADD COLUMN 已提交，回填尚未开始。
            marker = '        op.execute(f"ALTER TABLE {TABLE} ADD COLUMN meter_id {METER_TYPE} NULL AFTER title_en")'
            pause_after(marker)
            must(unified(PREDECESSOR, direction="downgrade", path=rollback), "fixture pause")
            assert legacy_shape() == (True, [])
            assert all(row[0] is None for row in query(engine, f"SELECT meter_id FROM {TABLE}"))
            # 事务回填完成，最终 DDL 与 revision 尚未完成。
            marker = '        op.execute(f"ALTER TABLE {TABLE} MODIFY COLUMN'
            binding_script.write_text(original_script.replace(marker,
                '        raise RuntimeError("fixture pause")\n' + marker, 1))
            must(unified(PREDECESSOR, direction="downgrade", path=rollback), "fixture pause")
            assert all("meterId" not in item for _, items in decoded() for item in items)
            assert legacy_shape() == (True, [])
            binding_script.write_text(original_script)
            must(unified(PREDECESSOR, direction="downgrade", path=rollback))
            assert legacy_shape() == (False, [INDEX])
            assert query(engine, "SELECT version_num FROM alembic_version") == [(PREDECESSOR,)]
            old = query(engine, f"SELECT meter_id FROM {TABLE}")
            assert old == [("meter1",)] * len(old)
            # 最终 DDL 已恢复，尚未更新 revision，可按同一证据完成。
            query(engine, "UPDATE alembic_version SET version_num = :revision", revision=BINDINGS)
            must(unified(PREDECESSOR, direction="downgrade", path=rollback))

            # 正常回填提交后终止，仍持有旧列索引。缺失证据、前像冲突都须拒绝。
            repeat = tmp_path / "upgrade-2.json"
            marker = '            op.execute(f"ALTER TABLE {TABLE} DROP INDEX'
            binding_script.write_text(original_script.replace(marker,
                '            raise RuntimeError("fixture pause")\n' + marker, 1))
            must(unified(path=repeat), "fixture pause")
            assert legacy_shape() == (False, [INDEX])
            binding_script.write_text(original_script)
            must(unified(path=tmp_path / "no-preimage.json"), "original durable reconciliation evidence")
            query(engine, f"UPDATE {TABLE} SET sort_order = 19 WHERE curve_group_key = 'disabled'")
            must(unified(path=repeat), "evidence mismatch")
            query(engine, f"UPDATE {TABLE} SET sort_order = -1 WHERE curve_group_key = 'disabled'")
            must(unified(path=repeat))
            must(unified(PREDECESSOR, direction="downgrade", path=tmp_path / "downgrade-2.json"))
            query(engine, f"DELETE FROM {TABLE}")
            must(unified(path=tmp_path / "upgrade-empty.json"))
            assert query(engine, f"SELECT COUNT(*) FROM {TABLE}") == [(0,)]
            assert json.loads((tmp_path / "upgrade-empty.json").read_text())["rowCount"] == 0
            assert query(engine, "SELECT version_num FROM alembic_version") == [(BINDINGS,)]
    finally:
        await async_engine.dispose()


async def check_curves(client, engine, migrate, before):
    parameters = {"meterId": "meter1", "groupKey": "electricity", "from": "2026-11-24T12:00:00+08:00",
                  "to": "2026-11-24T12:00:40+08:00"}
    base = "/energy/consumption"
    result = await client.get(base + "/samples", params={**parameters, "pageSize": 2}, headers=OPERATOR)
    assert result.status_code == 200 and result.json()["data"]["totalPages"] == 2, result.text
    seed = payload("curves", series=[series("standby", style="dashed"), series("primary")])
    responses = await asyncio.gather(*(client.post(MANAGEMENT, headers=ADMIN, json=seed) for _ in range(2)))
    assert sorted(result.status_code for result in responses) == [200, 409]
    changes = ({"titleEn": "Concurrent"}, {"sortOrder": 8}, {"series": [series("primary"), series("standby", style="dashed")]})
    responses = await asyncio.gather(*(client.patch(MANAGEMENT + "/curves", headers=ADMIN, json=change) for change in changes))
    assert [response.status_code for response in responses] == [200, 200, 200], [response.text for response in responses]
    expected = {**seed, **changes[0], **changes[1], **changes[2]}
    assert expected in (await client.get(CONSUMPTION, headers=OPERATOR)).json()["data"]
    assert_error(await client.get(CONSUMPTION, headers=OPERATOR, params={"meterId": "meter2"}), 403, "forbidden")

    for key, fields in (
        ("primary", {"state": "reading", "latest": 0, "amount": None, "reason": "instantaneous_not_usage"}),
        ("standby", {"state": "reading", "latest": 7, "amount": None, "reason": "instantaneous_not_usage"}),
        ("total", {"state": "incomplete", "latest": 17, "amount": None, "reason": "bad_or_missing_sample"}),
        ("increment", {"state": "complete", "latest": 5, "amount": 5, "reason": None}),
    ):
        result = await client.get(base + "/summary", params={**parameters, "metricKey": key}, headers=OPERATOR)
        data = result.json()["data"]
        assert {key: data[key] for key in fields} == fields, result.text
    assert snapshot(engine) == before
    public_before = (await client.get(HISTORY, params=parameters)).json()
    assert len(public_before["data"]["items"]) == 4
    code, log = migrate(SUCCESSOR)
    assert code == 0, log
    assert expected in (await client.get(CONSUMPTION, headers=OPERATOR)).json()["data"]
    assert (await client.patch(MANAGEMENT + "/curves", headers=ADMIN, json={"enabled": False})).status_code == 200
    assert expected not in (await client.get(CONSUMPTION, headers=OPERATOR)).json()["data"]
    assert (await client.get(HISTORY, params=parameters)).json() == public_before
    assert (await client.get(LATEST)).status_code == 200

    assert (await client.post(MANAGE, headers=ADMIN, json={"sourceKey": "Line.A"})).status_code == 200
    batch = {"sourceKey": "Line.A", "target": "energy", "observedAt": "2026-11-24T12:00:30+08:00",
             "items": {"electricity": {"meter1": {"values": {"primary": 0}}}}}
    stored = await client.post(WRITE, json=batch)
    assert stored.status_code == 200, stored.text
    assert (await client.post(WRITE, json=batch)).json() == stored.json()
    # 旧同路径 POST 继续要求机器 Bearer 和既有 grant。
    assert (await client.post(LEGACY_ROUTE, json=document())).status_code == 401
    assert (await client.post(LEGACY_ROUTE, headers=MACHINE, json=document())).status_code == 422
    code, log = migrate(BINDINGS, direction="downgrade")
    assert code == 0, log
    combined = [bound("meter1"), bound("meter2", style="dashed", enabled=False)]
    result = await client.patch(MANAGEMENT_V2 + "/curves", headers=ADMIN, json={"series": combined})
    assert result.status_code == 200 and result.json()["data"]["series"] == combined, result.text
    assert (await client.get(CONSUMPTION_V2, headers=OPERATOR)).status_code == 200
    assert_error(await client.patch(MANAGEMENT + "/curves", headers=ADMIN, json={"enabled": True}), 404, "not_found")
    for table in ("equipment_main", "monitor_main", "observation_ingest_receipts"):
        assert snapshot(engine)[table] == before[table]

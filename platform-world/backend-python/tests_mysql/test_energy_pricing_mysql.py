"""在显式确认的 MySQL 夹具验证动态单价、001 历史导入、006 清退和竞争。"""
import asyncio
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

import httpx
import pytest
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import NullPool

from app.energy.api import energy_price
from app.equipment_observation.api import routes
from app.user.models.user import User
from core.registrar import create_app
from database import get_db
from tests.test_core_migration_baseline import MigrationRecorder, VERSIONS_DIR
from tests.test_energy_price_migration import load_price
from tests.test_energy_public_reads import HISTORY as PUBLIC_SAMPLES
from scripts.energy_price_retirement.main import (
    ADOPTED_REVISION, SOURCE_REVISION, apply_plan, assert_target, database_anchor, make_plan, price_basis,
)
from tests_mysql.test_energy_curve_groups_mysql import seed_curve_metrics, seed_curve_samples
from tests_mysql.test_energy_registered_ingest_mysql import (  # noqa: F401
    SUCCESSOR, fixture_profile, jwt_header, query, snapshot, target,
)

PREDECESSOR = "af6d8b2c4e90"
REVISION = ADOPTED_REVISION
RETIREMENT = "6d2e8c4a1b70"
PRICING = "/energy/pricing"
LATEST = "/equipment/latest-cards"
PROCESS = "/monitor/history-curves"
SAMPLES = "/energy/consumption/samples"
PRICE_TABLES = load_price(VERSIONS_DIR / "20261125_1800_7cb6e40f3d19_configurable_energy_pricing.py").target_tables()
FIXED_NOW = datetime(2026, 11, 25, 5, tzinfo=timezone.utc)


def run_migration(migrate, destination, operation="upgrade"):
    code, log = migrate(destination, operation)
    assert code == 0, log


def seed_legacy_prices(engine, full):
    recorder = MigrationRecorder()
    for revision in ("a6c8e0f2b4d6", "b8d0f2a4c6e8"):
        module = load_price(next(VERSIONS_DIR.glob(f"*_{revision}_*.py")))
        module.op = recorder
        module.upgrade()
    recorder.metadata.create_all(engine)
    archive = recorder.metadata.tables["energy_prices"]
    source = recorder.metadata.tables["energy_price_hours"]
    with Session(engine) as db, db.begin():
        db.execute(archive.insert().values(id=9, electric_price=4, hydrogen_price=5, argon_price=6,
                                           operator="append-archive"))
        for username, role in (("test_admin", "admin"), ("test_read", "operator"), ("test_manage", "supervisor")):
            db.add(User(username=username, password="unused-isolated-hash", name=username, role=role, is_active=True))
        if full:
            for id_, hour, observed in (
                (22, datetime(1991, 9, 14, 16), datetime(1991, 9, 14, 17, 30)),
                (72, datetime(2026, 11, 23, 15), datetime(2026, 11, 23, 15, 59, 59, 123456)),
                (85, datetime(2026, 11, 23, 16), datetime(2026, 11, 23, 16, 0, 0, 654321)),
            ):
                db.execute(source.insert().values(
                    id=id_, hour_start=hour, observed_at=observed, created_at=observed,
                    updated_at=observed, operator="archive-fixture",
                    electric_price=Decimal("0.8000"), hydrogen_price=Decimal("3.0123"),
                    argon_price=Decimal("999999.9999"), electric_remark="原始 电价 ", hydrogen_remark="",
                    argon_remark=None, remark=" 原始总备注 ",
                ))
        return db.scalar(text("SELECT COUNT(*) FROM energy_price_hours"))


@pytest.mark.asyncio
@pytest.mark.parametrize("target", [RETIREMENT], indirect=True)
async def test_staged_hour_meta_requires_auto_increment_and_no_extra_uniqueness(target, monkeypatch):
    engine, async_url, migrate, _ = target
    monkeypatch.setattr(energy_price, "utc_now", lambda: FIXED_NOW)
    run_migration(migrate, PREDECESSOR)
    seed_legacy_prices(engine, full=True)
    raw_before = {
        name: query(engine, f"SELECT * FROM {name} ORDER BY id")
        for name in ("energy_price_hours", "energy_prices")
    }
    PRICE_TABLES[1].create(engine)
    staged_tables = set(inspect(engine).get_table_names())

    def assert_conflict_preserved():
        staged_ddl = query(engine, "SHOW CREATE TABLE energy_price_hour_meta")
        code, log = migrate(REVISION)
        assert code != 0 and "staged table differs from migration layout: energy_price_hour_meta" in log, log
        assert query(engine, "SELECT version_num FROM alembic_version") == [(PREDECESSOR,)]
        assert set(inspect(engine).get_table_names()) == staged_tables
        assert query(engine, "SHOW CREATE TABLE energy_price_hour_meta") == staged_ddl
        assert query(engine, "SELECT * FROM energy_price_hour_meta") == []
        assert all(query(engine, f"SELECT * FROM {name} ORDER BY id") == rows for name, rows in raw_before.items())

    query(engine, "ALTER TABLE energy_price_hour_meta MODIFY id BIGINT NOT NULL")
    assert_conflict_preserved()
    query(engine, "ALTER TABLE energy_price_hour_meta MODIFY id BIGINT NOT NULL AUTO_INCREMENT")
    query(engine, "ALTER TABLE energy_price_hour_meta ADD UNIQUE INDEX qa1_unique_actor (operator)")
    assert_conflict_preserved()
    query(engine, "ALTER TABLE energy_price_hour_meta DROP INDEX qa1_unique_actor")

    run_migration(migrate, REVISION)
    assert query(engine, "SELECT version_num FROM alembic_version") == [(REVISION,)]
    assert query(engine, "SELECT id FROM energy_price_hour_meta ORDER BY id") == [(22,), (72,), (85,)]
    assert query(engine, "SELECT COUNT(*) FROM energy_price_item_hours") == [(9,)]
    protected = query(engine, "SELECT * FROM energy_price_item_hours ORDER BY item_key, hour_start")
    assert all(query(engine, f"SELECT * FROM {name} ORDER BY id") == rows for name, rows in raw_before.items())
    run_migration(migrate, RETIREMENT)
    assert query(engine, "SELECT * FROM energy_price_item_hours ORDER BY item_key, hour_start") == protected

    async_engine = create_async_engine(async_url)
    sessions = async_sessionmaker(async_engine, expire_on_commit=False, autoflush=False)

    async def db():
        async with sessions() as session:
            yield session

    app = create_app(testing=True)
    app.dependency_overrides[get_db] = db
    headers = jwt_header("test_admin")
    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app, raise_app_exceptions=False),
                                    base_url="http://fixture/api/v1") as client:
            response = await client.post(PRICING + "/hours", headers=headers, json={
                "observedAt": "2026-11-25T11:15:00+08:00",
                "items": {"electric": {"price": "0.9123"}},
            })
            assert response.status_code == 200, response.text
            assert response.json()["data"]["values"]["electric"]["price"] == 0.9123
            assert (await client.get("/energy/current", headers=headers)).status_code == 404
            all_ids = [row[0] for row in query(engine, "SELECT id FROM energy_price_hour_meta ORDER BY id")]
            assert all_ids[:3] == [22, 72, 85] and all_ids[3] > 85
    finally:
        await async_engine.dispose()


@pytest.mark.asyncio
@pytest.mark.parametrize("target", [RETIREMENT], indirect=True)
@pytest.mark.parametrize("full", [False, True])
async def test_explicit_migration_recovery_rollback_and_routed_api(target, monkeypatch, full):
    engine, async_url, migrate, identity = target
    monkeypatch.setattr(routes, "get_profile", lambda: fixture_profile(identity))
    monkeypatch.setattr(energy_price, "utc_now", lambda: FIXED_NOW)
    run_migration(migrate, PREDECESSOR)
    old_count = seed_legacy_prices(engine, full)
    with Session(engine) as session:
        seed_curve_metrics(session)
        seed_curve_samples(session)
    observation_before = snapshot(engine)
    raw_before = {name: query(engine, f"SELECT * FROM {name} ORDER BY id") for name in ("energy_price_hours", "energy_prices")}
    code, log = migrate(REVISION, expected_server=str(uuid4()))
    assert code != 0 and "target or write window mismatch" in log
    assert not set(table.name for table in PRICE_TABLES).intersection(inspect(engine).get_table_names())

    # 模拟 DDL 已提交，回填发生 SQL 错误。目标 revision 与三个业务表行保持未采用状态。
    if full:
        query(engine, "CREATE TABLE energy_price_items (marker INT NOT NULL) ENGINE=InnoDB")
        query(engine, "INSERT INTO energy_price_items VALUES (91)")
        code, log = migrate(REVISION)
        assert code != 0 and "staged table differs" in log
        assert query(engine, "SELECT marker FROM energy_price_items") == [(91,)]
        query(engine, "DROP TABLE energy_price_items")
    for table in PRICE_TABLES:
        table.create(engine)
    if full:
        query(engine, """CREATE TRIGGER pricing_fail_import BEFORE INSERT ON energy_price_item_hours
            FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'isolated price import interruption'""")
        code, log = migrate(REVISION)
        assert code != 0 and "isolated price import interruption" in log, log
        assert query(engine, "SELECT version_num FROM alembic_version") == [(PREDECESSOR,)]
        for table in PRICE_TABLES:
            assert query(engine, f"SELECT count(*) FROM {table.name}") == [(0,)]
        query(engine, "DROP TRIGGER pricing_fail_import")

    run_migration(migrate, REVISION)
    run_migration(migrate, REVISION)
    assert query(engine, "SELECT COUNT(*) FROM energy_price_item_hours") == [(old_count * 3,)]
    run_migration(migrate, PREDECESSOR, "downgrade")
    assert not set(table.name for table in PRICE_TABLES).intersection(inspect(engine).get_table_names())
    assert all(query(engine, f"SELECT * FROM {name} ORDER BY id") == rows for name, rows in raw_before.items())
    run_migration(migrate, REVISION)
    protected = {
        table: query(engine, f"SELECT * FROM {table} ORDER BY {ordering}")
        for table, ordering in (("energy_price_items", "item_key"), ("energy_price_item_hours", "item_key,hour_start"))
    }
    code, log = migrate(RETIREMENT, expected_server=str(uuid4()))
    assert code != 0 and "target or stopped-write window mismatch" in log
    run_migration(migrate, RETIREMENT)
    assert set(inspect(engine).get_table_names()).isdisjoint(raw_before)
    for table, ordering in (("energy_price_items", "item_key"), ("energy_price_item_hours", "item_key,hour_start")):
        assert query(engine, f"SELECT * FROM {table} ORDER BY {ordering}") == protected[table]
    assert {column["name"] for column in inspect(engine).get_columns("energy_price_hour_meta")} == {
        "id", "hour_start", "remark", "updated_at",
    }

    async_engine = create_async_engine(async_url)
    sessions = async_sessionmaker(async_engine, expire_on_commit=False, autoflush=False)

    async def db():
        async with sessions() as session:
            yield session

    app = create_app(testing=True)
    app.dependency_overrides[get_db] = db
    app.state.role_api_permissions = {
        "operator": {"energy-price-read"},
        "supervisor": {"energy-price-manage"},
    }
    admin, reader, writer = (jwt_header("test_" + role) for role in ("admin", "read", "manage"))
    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app, raise_app_exceptions=False), base_url="http://fixture/api/v1") as client:
            async def data(method, path, headers=admin, expected=200, **arguments):
                result = await client.request(method, path, headers=headers, **arguments)
                assert result.status_code == expected, result.text
                return result.json().get("data")

            for method, path in (("GET", "/energy"), ("GET", "/energy/current"), ("POST", "/energy")):
                await data(method, path, expected=404)
            historical = await data("GET", PRICING + "/hours?date=1991-09-15")
            if full:
                assert historical["items"][0]["hourStart"] == "1991-09-15T00:00:00+08:00"
                assert historical["items"][0]["values"]["electric"]["observedAt"] == "1991-09-15T01:30:00+08:00"
                assert historical["items"][0]["values"]["hydrogen"]["remark"] == ""
                assert (await data("GET", PRICING + "/hours?date=2026-11-24"))["total"] == 1
            else:
                assert historical["items"] == []

            assert (await client.get(PRICING + "/items")).status_code == 401
            assert (await client.get(PRICING + "/items", headers=writer)).status_code == 403
            assert [item["itemKey"] for item in await data("GET", PRICING + "/items", reader)] == ["electric", "hydrogen", "argon"]
            water = {"itemKey": " water_feed ", "nameZh": "工业用水", "unit": "元/m³", "sortOrder": 15}
            for actor in (reader, writer):
                assert (await client.post(PRICING + "/items", headers=actor, json=water)).status_code == 403
            assert (await data("POST", PRICING + "/items", json=water))["itemKey"] == "water_feed"
            assert (await client.post(PRICING + "/items", headers=admin, json=water)).status_code == 409
            water_path = PRICING + "/items/water_feed"
            assert (await data("PATCH", water_path, json={"nameEn": "Water", "sortOrder": 5}))["nameEn"] == "Water"
            assert (await client.patch(water_path, headers=admin, json={"itemKey": "other"})).status_code == 422
            current = await data("GET", PRICING + "/current", reader)
            assert current[0] == dict(itemKey="water_feed", nameZh="工业用水", nameEn="Water", unit="元/m³",
                                      price=None, remark=None, observedAt=None, updatedAt=None, operator=None)
            blank = await data("GET", PRICING + "/hours?date=2026-11-20&page=9&pageSize=1")
            assert blank["items"] == [] and blank["total"] == 0
            assert [item["itemKey"] for item in blank["columns"]] == ["water_feed", "electric", "hydrogen", "argon"]

            record_hour = "2026-11-25T11:15:00+08:00"

            async def write(items, when=record_hour, **extras):
                return await data("POST", PRICING + "/hours", writer, json={"observedAt": when, "items": items, **extras})

            first = await write({"electric": {"price": "0.9", "remark": "e"}})
            assert set(first["values"]) == {"electric"}
            await write({"hydrogen": {"price": "3.4321"}}, "2026-11-25T10:04:00+08:00")
            await write({"water_feed": {"price": 0, "remark": "water"}})
            await write({"water_feed": {"price": 0.0001}})
            actual = await data("GET", PRICING + "/hours?date=2026-11-25&pageSize=1")
            assert set(actual["items"][0]["values"]) == {"electric", "water_feed"}
            assert actual["items"][0]["values"]["water_feed"]["remark"] == "water"
            await write({"water_feed": {"price": 0, "remark": ""}}, remark="group")
            actual = await data("GET", PRICING + "/hours?date=2026-11-25&pageSize=1")
            assert actual["items"][0]["remark"] == "group"
            assert actual["items"][0]["values"]["water_feed"]["remark"] is None
            assert actual["items"][0]["values"]["electric"]["price"] == 0.9
            await write({"water_feed": {"price": 0}}, remark=None)
            assert (await data("GET", PRICING + "/hours?date=2026-11-25&pageSize=1"))["items"][0]["remark"] is None
            assert (await client.patch(water_path, headers=admin, json={"unit": "元/L"})).status_code == 422
            await data("PATCH", water_path, json={"enabled": False})
            assert [item["itemKey"] for item in await data("GET", PRICING + "/current")] == ["electric", "hydrogen", "argon"]
            for page in (1, 2, 999):
                historical = await data("GET", PRICING + f"/hours?date=2026-11-25&pageSize=1&page={page}")
                assert historical["columns"][0]["itemKey"] == "water_feed"
                assert historical["total"] == 2
            assert all(item["itemKey"] != "water_feed" for item in (await data("GET", PRICING + "/hours?date=2026-11-20"))["columns"])
            assert (await client.post(PRICING + "/hours", headers=writer, json={"items": {"water_feed": {"price": 1}}})).status_code == 422
            await data("PATCH", water_path, json={"enabled": True})

            before = await data("GET", PRICING + "/hours")
            for literal in ('1.234500000000000001', 'NaN', '-0.0001', '1000000', 'true'):
                bad = await client.post(PRICING + "/hours", headers={**writer, "Content-Type": "application/json"},
                                        content='{"items":{"electric":{"price":' + literal + '},"water_feed":{"price":1}}}')
                assert bad.status_code == 422, bad.text
            assert (await client.post(PRICING + "/hours", headers=writer,
                                      json={"items": {"water_feed": {"price": 8}, "missing": {"price": 9}}})).status_code == 422
            assert (await client.post(PRICING + "/hours", headers=writer,
                                      json={"observedAt": "2999-01-01T01:00:00+08:00", "items": {"water_feed": {"price": 0}}})).status_code == 422
            query(engine, """CREATE TRIGGER pricing_fail_write BEFORE INSERT ON energy_price_item_hours
                FOR EACH ROW BEGIN IF NEW.item_key = 'hydrogen' THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'synthetic second price failure'; END IF; END""")
            await data("POST", PRICING + "/hours", writer, json={
                "items": {"water_feed": {"price": 9}, "hydrogen": {"price": 8}},
                "observedAt": "2026-11-25T09:15:00+08:00",
            }, expected=500)
            query(engine, "DROP TRIGGER pricing_fail_write")
            assert await data("GET", PRICING + "/hours") == before
            assert (await client.post(PRICING + "/hours", headers=reader, json={"items": {"water_feed": {"price": 1}}})).status_code == 403

            await check_competing_writes(data, write)
            assert snapshot(engine) == observation_before
            parameters = {"meterId": "meter1", "groupKey": "electricity", "from": "2026-11-24T12:00:00+08:00",
                          "to": "2026-11-24T12:00:40+08:00"}
            observed_paths = ((LATEST, {"equipmentId": "line", "pageKey": "temperature"}), (PROCESS, {"equipmentId": "line", "category": "temperature",
                                                     "from": parameters["from"], "to": parameters["to"]}),
                              (SAMPLES, parameters), (PUBLIC_SAMPLES, parameters))
            baseline = [await data("GET", path, params=params) for path, params in observed_paths]
            run_migration(migrate, SUCCESSOR)
            same_price = await write({"water_feed": {"price": 0}})
            assert same_price["values"]["water_feed"]["price"] == 0
            assert (await data("GET", PRICING + "/current"))[0]["price"] == 0
            assert [await data("GET", path, params=params) for path, params in observed_paths] == baseline
            run_migration(migrate, RETIREMENT, "downgrade")
            code, log = migrate(REVISION, "downgrade")
            assert code != 0 and "irreversible" in log
            assert (await data("GET", PRICING + "/current"))[0]["price"] == 0
    finally:
        await async_engine.dispose()



async def check_competing_writes(data, write):
    hour = "2026-11-25T12:00:00+08:00"
    await asyncio.gather(write({"electric": {"price": 2}}, hour), write({"hydrogen": {"price": 5}}, hour))
    result = await data("GET", PRICING + "/hours?date=2026-11-25&pageSize=1")
    assert {key: value["price"] for key, value in result["items"][0]["values"].items()} == {
        "electric": 2, "hydrogen": 5,
    }
    await asyncio.gather(write({"electric": {"price": 6}}, hour), write({"electric": {"price": 7}}, hour))
    current = {item["itemKey"]: item["price"] for item in await data("GET", PRICING + "/current")}
    assert current["electric"] in {6, 7} and current["hydrogen"] == 5
    imported = await write({"electric": {"price": 33}}, "2026-11-23T13:00:00+08:00")
    latest = {item["itemKey"]: item["price"] for item in await data("GET", PRICING + "/current")}
    assert latest == current and imported["values"]["electric"]["price"] == 33


@pytest.mark.parametrize("target", [RETIREMENT], indirect=True)
def test_evidence_bound_cleanup_retains_edits_and_rolls_back_on_failure(target):
    engine, _, migrate, identity = target
    run_migration(migrate, PREDECESSOR)
    seed_legacy_prices(engine, full=True)
    db_name = identity["schema"]
    source_db = db_name + "_source"
    restoration = create_engine(engine.url.set(database=source_db), poolclass=NullPool)
    cleanup = create_engine(engine.url, poolclass=NullPool)
    query(engine, f"CREATE DATABASE `{source_db}`")
    try:
        query(engine, f"CREATE TABLE `{source_db}`.energy_price_hours LIKE energy_price_hours")
        # The third archive row is absent from the independent basis.
        query(engine, f"INSERT INTO `{source_db}`.energy_price_hours SELECT * FROM energy_price_hours WHERE id IN (22,72)")
        query(restoration, "CREATE TABLE alembic_version (version_num VARCHAR(32) PRIMARY KEY)")
        query(restoration, f"INSERT INTO alembic_version VALUES ('{SOURCE_REVISION}')")
        with restoration.connect() as db:
            source = assert_target(db, source_db, identity["serverUuid"], SOURCE_REVISION)
            basis = price_basis(db, source, database_anchor(db_name, identity["serverUuid"]), "a" * 64)
        run_migration(migrate, REVISION)
        query(engine, "UPDATE energy_price_item_hours SET price=7, updated_at='2026-11-25 12:00:00' WHERE hour_start='2026-11-23 23:00:00' AND item_key='electric'")
        query(engine, "INSERT INTO energy_price_items (item_key,name_en,unit,sort_order,enabled) VALUES ('water','Water','CNY/m3',40,1)")
        query(engine, """INSERT INTO energy_price_item_hours (item_key,hour_start,price,observed_at,operator,created_at,updated_at)
                         VALUES ('water','2026-11-23 23:00:00',3.6,'2026-11-23 23:50:00','new','2026-11-25 12:00:00','2026-11-25 12:00:00')""")
        with engine.connect() as db:
            actual_target = assert_target(db, db_name, identity["serverUuid"], REVISION)
            reviewed = make_plan(db, actual_target, basis, "2026-11-25T12:00:00.000000+08:00")
        assert reviewed["candidateCount"] == 5
        assert reviewed["affectedHours"][1]["retainedItemKeys"] == ["electric", "water"]
        assert reviewed["target"]["port"] == engine.url.port
        assert {"sourceId": 85, "reason": "source-not-proven"} in reviewed["preserved"]
        original = query(engine, "SELECT * FROM energy_price_item_hours ORDER BY hour_start,item_key")
        with pytest.raises(RuntimeError, match="isolated rollback"):
            with cleanup.begin() as db:
                assert apply_plan(db, actual_target, basis, reviewed) == {"deletedPrices": 5, "deletedHours": 1}
                raise RuntimeError("isolated rollback")
        assert query(engine, "SELECT * FROM energy_price_item_hours ORDER BY hour_start,item_key") == original
        with cleanup.begin() as db:
            assert apply_plan(db, actual_target, basis, reviewed) == {"deletedPrices": 5, "deletedHours": 1}
        with pytest.raises(ValueError, match="approved plan is stale"):
            with cleanup.begin() as db:
                apply_plan(db, actual_target, basis, reviewed)
        assert query(engine, "SELECT id FROM energy_price_hour_meta ORDER BY id") == [(72,), (85,)]
        assert query(engine, "SELECT remark FROM energy_price_hour_meta WHERE id=72") == [(" 原始总备注 ",)]
        assert query(engine, "SELECT item_key,price FROM energy_price_item_hours WHERE hour_start='2026-11-23 23:00:00' ORDER BY item_key") == [
            ("electric", Decimal("7.0000")), ("water", Decimal("3.6000")),
        ]
        retained = query(engine, "SELECT * FROM energy_price_item_hours ORDER BY hour_start,item_key")
        run_migration(migrate, RETIREMENT)
        assert query(engine, "SELECT * FROM energy_price_item_hours ORDER BY hour_start,item_key") == retained
    finally:
        cleanup.dispose()
        restoration.dispose()
        query(engine, f"DROP DATABASE `{source_db}`")


@pytest.mark.asyncio
@pytest.mark.parametrize("target", [RETIREMENT], indirect=True)
async def test_nullable_unit_migration_recovery_and_live_contract(target, monkeypatch):
    engine, async_url, migrate, _ = target
    nullable = "32ab7e787d26"
    run_migration(migrate, PREDECESSOR)
    seed_legacy_prices(engine, full=False)
    run_migration(migrate, REVISION)
    run_migration(migrate, RETIREMENT)
    for key, unit in (("industrial_water", "CNY/m³"), ("empty", ""), ("spaces", "  ")):
        with engine.begin() as conn:
            conn.execute(text("""INSERT INTO energy_price_items (item_key, name_zh, unit, sort_order, enabled)
                VALUES (:key, '工业用水', :unit, 0, 1)"""), {"key": key, "unit": unit})
    monkeypatch.setattr(energy_price, "utc_now", lambda: FIXED_NOW)

    def price_facts():
        return (query(engine, "SELECT * FROM energy_price_hour_meta ORDER BY id"),
                query(engine, "SELECT * FROM energy_price_item_hours ORDER BY item_key,hour_start"))

    def projects():
        return query(engine, """SELECT item_key, name_zh, name_en, sort_order, enabled
            FROM energy_price_items ORDER BY item_key""")

    def unit_attributes():
        return query(engine, """SELECT COLUMN_TYPE, CHARACTER_SET_NAME, COLLATION_NAME,
            COLUMN_DEFAULT, COLUMN_COMMENT, IS_NULLABLE FROM information_schema.columns
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'energy_price_items' AND COLUMN_NAME = 'unit'""")[0]

    async_engine = create_async_engine(async_url)
    sessions = async_sessionmaker(async_engine, expire_on_commit=False, autoflush=False)

    async def db():
        async with sessions() as session:
            yield session

    app = create_app(testing=True)
    app.dependency_overrides[get_db] = db
    admin = jwt_header("test_admin")

    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                    base_url="http://fixture/api/v1", headers=admin) as client:
            async def write(when, amount, key="industrial_water"):
                result = await client.post(PRICING + "/hours", json={
                    "observedAt": when, "remark": "hour-note",
                    "items": {key: {"price": amount, "remark": "water-note"}},
                })
                assert result.status_code == 200, result.text

            await write("2026-11-24T08:00:00+08:00", "1.4321")
            before = price_facts()
            project_rows = projects()
            columns = unit_attributes()
            # 触发器故意拦住归一化，模拟列变更已提交、Alembic 仍在前驱。
            query(engine, """CREATE TRIGGER unit_fail_update BEFORE UPDATE ON energy_price_items
                FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'synthetic unit interruption'""")
            code, log = migrate(nullable)
            assert code != 0 and "synthetic unit interruption" in log
            assert query(engine, "SELECT version_num FROM alembic_version") == [(RETIREMENT,)]
            assert unit_attributes() == (*columns[:-1], "YES")
            assert price_facts() == before
            query(engine, "DROP TRIGGER unit_fail_update")
            run_migration(migrate, nullable)
            assert projects() == project_rows
            assert query(engine, "SELECT item_key, unit FROM energy_price_items ORDER BY item_key") == [
                ("argon", "CNY/Nm³"), ("electric", "CNY/kWh"), ("empty", None), ("hydrogen", "CNY/Nm³"),
                ("industrial_water", "CNY/m³"), ("spaces", "  "),
            ]
            assert price_facts() == before
            item = PRICING + "/items/industrial_water"
            clear = await client.patch(item, json={
                "nameZh": "工业用水（元/m³）", "nameEn": "Industrial Water (CNY/m³)", "unit": None,
            })
            assert clear.status_code == 200, clear.text
            assert clear.json()["data"]["unit"] == ""
            assert price_facts() == before
            assert (await client.patch(item, json={"unit": "CNY/m³"})).status_code == 422

            await write("2026-11-24T08:00:00+08:00", "0.8100", "electric")
            electric = PRICING + "/items/electric"
            cleared, _ = await asyncio.gather(
                client.patch(electric, json={"unit": ""}),
                write("2026-11-24T09:00:00+08:00", "2.4321", "electric"),
            )
            assert cleared.status_code == 200, cleared.text
            for path in ("/items", "/current", "/hours"):
                response = await client.get(PRICING + path)
                assert response.status_code == 200, response.text
                result = response.json()["data"]
                if path == "/hours":
                    result = result["columns"]
                assert next(row for row in result if row["itemKey"] == "industrial_water")["unit"] == ""
            after = price_facts()
            assert len(after[1]) == len(before[1]) + 2
            assert query(engine, "SELECT unit FROM energy_price_items WHERE item_key='electric'") == [(None,)]
            assert query(engine, "SELECT unit FROM energy_price_items WHERE item_key='industrial_water'") == [(None,)]
            run_migration(migrate, RETIREMENT, "downgrade")
            assert price_facts() == after
            assert unit_attributes() == columns
            assert query(engine, "SELECT unit FROM energy_price_items WHERE item_key='industrial_water'") == [("",)]
    finally:
        await async_engine.dispose()


@pytest.mark.asyncio
@pytest.mark.parametrize("target", [RETIREMENT], indirect=True)
async def test_public_pricing_shares_web_transactions_and_shanghai_history(target, monkeypatch):
    engine, async_url, migrate, _ = target
    run_migration(migrate, PREDECESSOR)
    seed_legacy_prices(engine, full=False)
    run_migration(migrate, REVISION)
    run_migration(migrate, RETIREMENT)
    run_migration(migrate, "32ab7e787d26")
    monkeypatch.setattr(energy_price, "utc_now", lambda: datetime(2026, 12, 1, 5, tzinfo=timezone.utc))
    public = "/integration/energy/pricing"
    async_engine = create_async_engine(async_url)
    sessions = async_sessionmaker(async_engine, expire_on_commit=False, autoflush=False)

    async def db():
        async with sessions() as session:
            yield session

    def stored_prices():
        return (
            query(engine, "SELECT * FROM energy_price_hour_meta ORDER BY hour_start"),
            query(engine, "SELECT * FROM energy_price_item_hours ORDER BY hour_start,item_key"),
        )

    app = create_app(testing=True)
    app.dependency_overrides[get_db] = db
    app.state.role_api_permissions = {"operator": {"energy-price-read"}, "supervisor": {"energy-price-manage"}}
    admin, reader, writer = (jwt_header("test_" + role) for role in ("admin", "read", "manage"))
    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://fixture/api/v1") as client:
            async def data(method, path, **kwargs):
                response = await client.request(method, path, **kwargs)
                assert response.status_code == 200, response.text
                envelope = response.json()
                assert envelope["code"] == 200 and isinstance(envelope["timestamp"], int)
                return envelope["data"]

            async def write(when, items, **fields):
                return await data("POST", public + "/hours", json={"observedAt": when, "items": items, **fields})

            async def current():
                return {row["itemKey"]: row for row in await data("GET", public + "/current")}

            async def history(day="2026-11-30", **pagination):
                return await data("GET", public + "/hours", params={"date": day, **pagination})

            water_definition = {"itemKey": "industrial_water", "nameZh": "工业用水", "nameEn": "Industrial water"}
            assert (await client.post(PRICING + "/items", headers=writer, json=water_definition)).status_code == 403
            assert (await data("POST", PRICING + "/items", headers=admin, json=water_definition))["unit"] == ""
            for path in ("/items", "/current", "/hours"):
                assert (await client.get(PRICING + path)).status_code == 401
                assert (await client.get(PRICING + path, headers=writer)).status_code == 403
                await data("GET", PRICING + path, headers=reader)
            write_body = {"items": {"electric": {"price": 0.78}}}
            assert (await client.post(PRICING + "/hours", json=write_body)).status_code == 401
            assert (await client.post(PRICING + "/hours", headers=reader, json=write_body)).status_code == 403

            initial = await write("2026-11-30T09:05:00+08:00", {
                "electric": {"price": 0.78},
                "industrial_water": {"price": "3.60", "remark": "水价首录"},
            })
            water = initial["values"]["industrial_water"]
            assert {key: water[key] for key in ("price", "remark", "observedAt", "operator")} == {
                "price": 3.6, "remark": "水价首录", "observedAt": "2026-11-30T09:05:00+08:00", "operator": "integration",
            }
            assert water["updatedAt"].endswith("+08:00")
            second = await write("2026-11-30T09:25:00+08:00", {"electric": {"price": 0.82}})
            assert second["hourStart"] == "2026-11-30T09:00:00+08:00"
            assert list(second["values"]) == ["electric"]
            assert second["values"]["electric"]["price"] == 0.82
            assert second["values"]["electric"]["observedAt"] == "2026-11-30T09:25:00+08:00"
            third = await write("2026-11-30T10:10:00+08:00", {"electric": {"price": 0.85}})
            rows = (await history())["items"]
            assert rows == [
                third,
                {**second, "values": {**second["values"], "industrial_water": water}},
            ]
            prices = await current()
            assert list(prices) == ["industrial_water", "electric", "hydrogen", "argon"]
            assert {key: prices["electric"][key] for key in third["values"]["electric"]} == third["values"]["electric"]
            assert {key: prices["industrial_water"][key] for key in water} == water
            assert prices["industrial_water"]["unit"] == ""
            assert all(prices["hydrogen"][key] is None for key in water)
            web = await data("GET", PRICING + "/current", headers=reader)
            assert web == list(prices.values())
            assert (await data("GET", PRICING + "/hours?date=2026-11-30", headers=reader))["items"] == rows

            before_invalid_offset = stored_prices()
            for offset in ("+08:60", "+08:99", "-08:60", "-08:99"):
                response = await client.post(public + "/hours", json={
                    "observedAt": "2026-11-30T09:05:00" + offset, "items": {"electric": {"price": 0.85}},
                })
                assert response.status_code == 422, response.text
                assert response.json()["detail"][0]["loc"] == ["body", "observedAt"]
                assert stored_prices() == before_invalid_offset
                assert (await current()) == prices
                assert (await history())["items"] == rows

            await write("2026-11-30T08:10:00+08:00", {"electric": {"price": 0.66}})
            assert (await current())["electric"] == prices["electric"]
            assert (await history())["items"][-1]["values"]["electric"]["price"] == 0.66

            await data("PATCH", PRICING + "/items/argon", headers=admin, json={"enabled": False})
            before = stored_prices()
            current_before, history_before = await current(), await history()
            for key, error in (("Electric", "missing"), ("argon", "disabled")):
                response = await client.post(public + "/hours", json={
                    "observedAt": "2026-11-30T10:25:00+08:00", "remark": "rollback",
                    "items": {"electric": {"price": 1}, key: {"price": 0}},
                })
                assert response.status_code == 422, response.text
                assert response.json()["errorCode"] == "energy.pricing_item_" + error
                assert stored_prices() == before
                assert (await current()) == current_before and (await history()) == history_before

            recorded, web_recorded = await asyncio.gather(
                write("2026-11-30T11:05:00+08:00", {"electric": {"price": 0, "remark": "electric"}}, remark="hour"),
                data("POST", PRICING + "/hours", headers=writer, json={
                    "observedAt": "2026-11-30T11:15:00+08:00", "items": {"hydrogen": {"price": "2.1825"}},
                }),
            )
            combined = (await history())["items"][0]
            assert combined["values"] == {**recorded["values"], **web_recorded["values"]}
            assert (await current())["electric"]["price"] == 0
            assert (await current())["hydrogen"]["operator"] == "test_manage"
            assert combined["remark"] == "hour"

            for cleared in (None, ""):
                kept = await write("2026-11-30T11:20:00+08:00", {"electric": {"price": 0}})
                assert kept["remark"] == "hour" and kept["values"]["electric"]["remark"] == "electric"
                cleared_item = await write("2026-11-30T11:25:00+08:00", {
                    "electric": {"price": 0, "remark": cleared},
                })
                assert cleared_item["remark"] == "hour" and cleared_item["values"]["electric"]["remark"] is None
                cleared_hour = await write("2026-11-30T11:30:00+08:00", {
                    "electric": {"price": 0, "remark": "electric"},
                }, remark=cleared)
                assert cleared_hour["remark"] is None and cleared_hour["values"]["electric"]["remark"] == "electric"
                await write("2026-11-30T11:35:00+08:00", {"electric": {"price": 0}}, remark="hour")

            await write("2026-11-30T15:59:59.123456Z", {"electric": {"price": 0.90}})
            await data("PATCH", PRICING + "/items/argon", headers=admin, json={"enabled": True})
            at_midnight = await write("2026-11-30T16:00:00Z", {"argon": {"price": 0.91}})
            assert at_midnight["hourStart"] == "2026-12-01T00:00:00+08:00"
            await data("PATCH", PRICING + "/items/argon", headers=admin, json={"enabled": False})
            assert "argon" not in await current()
            nov = await history(page=1, pageSize=1)
            dec = await history("2026-12-01", page=2, pageSize=1)
            assert nov["total"] == 5 and nov["page"] == nov["pageSize"] == 1
            assert len(nov["items"]) == 1 and nov["items"][0]["hourStart"] == "2026-11-30T23:00:00+08:00"
            assert nov["items"][0]["values"]["electric"]["observedAt"] == "2026-11-30T23:59:59.123456+08:00"
            assert dec["total"] == 1 and dec["items"] == []
            assert [col["itemKey"] for col in dec["columns"] if not col["enabled"]] == ["argon"]
            assert all(col["enabled"] for col in nov["columns"])
            all_days = await data("GET", public + "/hours")
            assert all_days["page"] == 1 and all_days["pageSize"] == 24 and all_days["total"] == 6
            assert all_days["items"][0] == at_midnight
    finally:
        await async_engine.dispose()

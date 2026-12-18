"""在核对过实例 UUID 的可丢弃 MySQL 中验证维保后继 DDL 与旧数据。"""
import hashlib
import subprocess
import sys
import os
from pathlib import Path
from uuid import UUID, uuid4

import pytest
from sqlalchemy import URL, create_engine, inspect

from tests.test_maintenance_records import create_previous_items, exercise_retirement, upgrade


def test_maintenance_additive_mysql():
    env_path = os.getenv("ARCH_MAINT_MYSQL_ENV_FILE")
    if not env_path:
        pytest.skip("Requires an explicitly selected disposable MySQL fixture")
    port = int(os.environ["ARCH_MAINT_MYSQL_PORT"])
    assert port > 0
    instance = str(UUID(os.environ["ARCH_MAINT_MYSQL_SERVER_UUID"]))
    fixture = dict(line.strip().split("=", 1) for line in Path(env_path).read_text().splitlines() if "=" in line)
    url = URL.create("mysql+pymysql", "root", fixture["MYSQL_ROOT_PASSWORD"], "127.0.0.1", port)
    admin = create_engine(url, isolation_level="AUTOCOMMIT")
    name = "arch_maint_" + uuid4().hex
    created = False
    try:
        with admin.connect() as conn:
            found, zone = conn.exec_driver_sql("SELECT @@server_uuid, @@session.time_zone").one()
            assert found == instance and zone == "+08:00"
            conn.exec_driver_sql(f"CREATE DATABASE `{name}` CHARACTER SET utf8mb4")
            created = True
        engine = create_engine(url.set(database=name))
        try:
            with engine.begin() as conn:
                create_previous_items(conn)
                conn.exec_driver_sql("INSERT INTO maintenance (id, name, code, status) VALUES (18, 'Fixture', 'FX', 'normal')")
                conn.exec_driver_sql("CREATE TABLE stop_records (id INTEGER PRIMARY KEY, start_time DATETIME(6), reason VARCHAR(40))")
                conn.exec_driver_sql("CREATE TABLE maintenance_logs (id INTEGER PRIMARY KEY, maintenance_id INTEGER NOT NULL, "
                                     "last_date DATE, FOREIGN KEY (maintenance_id) REFERENCES maintenance(id))")
                conn.exec_driver_sql("INSERT INTO stop_records VALUES (10, '2026-11-30 10:00:00.123456', 'fixture')")
                conn.exec_driver_sql("INSERT INTO maintenance_logs VALUES (11, 18, '2026-11-30')")
                upgrade(conn)
                assert inspect(conn).get_foreign_keys("maintenance_logs")[0]["referred_table"] == "maintenance"
                stop = conn.exec_driver_sql("SELECT id, start_time, reason, source FROM stop_records").one()
                assert (stop[0], stop[1].microsecond, stop[2], stop[3]) == (10, 123456, "fixture", None)
                assert conn.exec_driver_sql("SELECT id, maintenance_id FROM maintenance_logs").one() == (11, 18)
                conn.exec_driver_sql("INSERT INTO fault_logs (equipment_code, fault_name, occurred_at) VALUES "
                                     "('FX', 'Fixture', '2026-11-30 10:00:00')")
                status, delta = conn.exec_driver_sql(
                    "SELECT status, ABS(TIMESTAMPDIFF(SECOND, created_at, NOW())) FROM fault_logs"
                ).one()
                assert status == "open" and delta <= 5
        finally:
            engine.dispose()
    finally:
        try:
            if created:
                with admin.connect() as conn:
                    assert conn.exec_driver_sql("SELECT @@server_uuid").scalar_one() == instance
                    conn.exec_driver_sql(f"DROP DATABASE `{name}`")
        finally:
            admin.dispose()


def test_log_equipment_mysql():
    """仅接受本任务显式提供并核对过的空库，保留结果供复查。"""
    from tests.test_maintenance_records import exercise_log_migration

    env_path = os.getenv("ARCH_MAINT_MYSQL_ENV_FILE")
    if not env_path or not os.getenv("ARCH_MAINT_MYSQL_DATABASE"):
        pytest.skip("Requires an authorized empty ARCH-MAINT-005 database")
    name = os.environ["ARCH_MAINT_MYSQL_DATABASE"]
    assert name in {"arch_maint005_dev", "arch_maint005_qa"}
    instance = str(UUID(os.environ["ARCH_MAINT_MYSQL_SERVER_UUID"]))
    port = int(os.environ["ARCH_MAINT_MYSQL_PORT"])
    fixture = dict(line.strip().split("=", 1) for line in Path(env_path).read_text().splitlines() if "=" in line)
    engine = create_engine(URL.create("mysql+pymysql", "root", fixture["MYSQL_ROOT_PASSWORD"], "127.0.0.1", port, name))
    try:
        with engine.begin() as conn:
            sql = conn.exec_driver_sql
            assert sql("SELECT @@server_uuid, DATABASE(), @@session.time_zone").one() == (instance, name, "+08:00")
            assert not inspect(conn).get_table_names()
            create_previous_items(conn)
            sql("INSERT INTO maintenance (id,name,status) VALUES (18,'Fixture','normal')")
            sql("CREATE TABLE stop_records (id INTEGER PRIMARY KEY)")
            sql("CREATE TABLE maintenance_logs (id INTEGER PRIMARY KEY AUTO_INCREMENT, maintenance_id INTEGER NOT NULL, "
                "status VARCHAR(20) NOT NULL, last_date DATE, next_date DATE, cycle_days INT, maintenance_type VARCHAR(50), "
                "operator VARCHAR(100), remark VARCHAR(500), content VARCHAR(500), created_at DATETIME DEFAULT NOW(), "
                "updated_at DATETIME DEFAULT NOW(), INDEX ix_maintenance_logs_maintenance_id (maintenance_id), "
                "CONSTRAINT fixture_fk FOREIGN KEY (maintenance_id) REFERENCES maintenance(id) ON DELETE CASCADE)")
            sql("INSERT INTO maintenance_logs (id,maintenance_id,status) VALUES (11,18,'pending')")
            upgrade(conn, "20261201_1300_63ee9a7124d0_maintenance_records.py")
            upgrade(conn, "20261215_1600_b3a950e71c24_maintenance_type_definitions.py")
            upgrade(conn, "20261216_1200_a14c802e71b5_maintenance_codes.py")
            from tests.test_maintenance_records import LOG_MIGRATION

            sql("CREATE TABLE alembic_version (version_num VARCHAR(32) PRIMARY KEY)")
            sql("INSERT INTO alembic_version VALUES ('a14c802e71b5')")
            with pytest.raises(RuntimeError, match="foreign key definition"):
                upgrade(conn, LOG_MIGRATION)
            sql("ALTER TABLE maintenance_logs DROP FOREIGN KEY fixture_fk")
            sql("UPDATE maintenance_logs SET maintenance_id=999 WHERE id=11")
            sql("SET SESSION FOREIGN_KEY_CHECKS=0")
            try:
                sql("ALTER TABLE maintenance_logs ADD CONSTRAINT fixture_fk FOREIGN KEY (maintenance_id) REFERENCES maintenance(id)")
            finally:
                sql("SET SESSION FOREIGN_KEY_CHECKS=1")
            with pytest.raises(RuntimeError, match="Orphan"):
                upgrade(conn, LOG_MIGRATION)
            sql("UPDATE maintenance_logs SET maintenance_id=18 WHERE id=11")
            exercise_log_migration(conn)
    finally:
        engine.dispose()


def test_retirement_mysql(monkeypatch):
    """显式授权的三个专属空库分别验证空链、带数据升级和备份恢复，保留现场。"""
    prefix = os.getenv("ARCH_MAINT006_MYSQL_PREFIX")
    if not prefix:
        pytest.skip("Requires dedicated ARCH-MAINT-006 databases")
    assert os.environ["ARCH_MAINT006_EXCLUSIVE_WINDOW"] == prefix
    assert prefix in {"arch_maint006_dev", "arch_maint006_qa"}
    instance = str(UUID(os.environ["ARCH_MAINT006_MYSQL_SERVER_UUID"]))
    port = int(os.environ["ARCH_MAINT006_MYSQL_PORT"])
    assert 0 < port < 65536
    password = os.environ["ARCH_MAINT006_MYSQL_PASSWORD"]
    backup = Path(os.environ["ARCH_MAINT006_BACKUP_DIR"]) / f"{prefix}.sql"
    assert not backup.exists()
    names = []
    for role in ("empty", "upgrade", "restore"):
        suffix = os.getenv(f"ARCH_MAINT006_{role.upper()}_ATTEMPT", "")
        assert not suffix or (len(suffix) == 2 and suffix.isascii() and suffix.isdigit())
        names.append(f"{prefix}_{role}" + (f"_{suffix}" if suffix else ""))
    engines = [create_engine(URL.create("mysql+pymysql", "root", password, "127.0.0.1", port, name)) for name in names]
    empty, previous, restored = engines
    client_args = ["--no-defaults", "-h", "127.0.0.1", "-P", str(port), "-u", "root"]
    env = dict(os.environ, MYSQL_PWD=password, MYSQL_HOST="127.0.0.1", MYSQL_PORT=str(port),
               MYSQL_USER="root", MYSQL_PASSWORD=password, TESTING="True", MYSQL_ENABLED="True", PRIMARY_DATABASE="mysql")

    def check_target(conn):
        assert conn.exec_driver_sql("SELECT @@server_uuid, DATABASE(), @@session.time_zone").one() == (
            instance, conn.engine.url.database, "+08:00")

    def migrate(engine, version):
        with engine.connect() as conn:
            check_target(conn)
        database = engine.url.database
        # 各前序迁移均只接收上面核实过的专属空库或试恢复库身份，禁用恢复捷径。
        target_env = {k: v for k, v in env.items() if "_RECOVERY_" not in k}
        for key in ("ACQ_RETIREMENT", "ACQ_FACTS", "ACQ_REGISTRY", "ACQ_TABLE_NAMES", "ACQ_CONSUMPTION",
                    "OBS_RETIREMENT", "OBS_RECEIPT", "OBS_WRITE", "QUALITY", "ENERGY_METER", "ENERGY_CURVE",
                    "ENERGY_PRICING", "ENERGY_PRICE_RETIRE", "ENERGY_WRITE", "ENERGY_TASK_USAGE",
                    "ENERGY_SAMPLING_GROUP", "ENERGY_CURVE_MULTI_METER", "MAINT_RETIRE"):
            target_env[key + "_EXPECTED_SCHEMA"] = database
            target_env[key + "_EXPECTED_SERVER_UUID"] = instance
        for key in ("TASK_CUTOVER", "TASK_R2"):
            target_env[key + "_SCHEMA"] = database
            target_env[key + "_SERVER_UUID"] = instance
            target_env[key + "_OPERATION_ID"] = database
        window = f"{database}:{instance}"
        target_env.update(
            TEST_MYSQL_DATABASE=database, MYSQL_DATABASE=database, TASK_R2_HISTORY_TIME_VERIFIED="Asia/Shanghai",
            ACQ_FACTS_OPERATION_ID=database, ACQ_REGISTRY_R3_EMPTY_CONFIRMED="1",
            ACQ_TABLE_NAMES_WINDOW_CONFIRMED=window + ":f0a2b4c6d8e1", ACQ_CONSUMPTION_WINDOW_CONFIRMED=window,
            OBS_RETIREMENT_WINDOW_CONFIRMED=window, OBS_RECEIPT_WINDOW_CONFIRMED=window,
            ENERGY_PRICING_WRITE_WINDOW=window + ":UTC", ENERGY_PRICE_RETIRE_WRITE_WINDOW=window + ":7cb6e40f3d19",
            ENERGY_CURVE_MULTI_METER_WINDOW_CONFIRMED=window + ":upgrade",
            ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE=str(backup.with_name(database + ".json")),
        )
        print("Migrating", database, version, flush=True)
        subprocess.run([sys.executable, "-m", "alembic", "-x", "obs_r10_writers_quiesced=yes",
                        "-x", f"scheduling_retire_target={window}", "upgrade", version],
                       check=True, cwd=Path(__file__).resolve().parents[1], env=target_env)

    def snapshot(conn):
        check_target(conn)
        return {table: conn.exec_driver_sql(f"SELECT * FROM {table} ORDER BY {order}").mappings().all()
                for table, order in (("maintenance_logs", "id"), ("maintenance_field_definitions", "id"),
                                     ("maintenance_type_definitions", "record_type,code"), ("fault_logs", "id"),
                                     ("stop_records", "id"))}

    def other_rows(conn):
        # 专属全新夹具仅含空表和少量种子数据。核对备份恢复和迁移均未改变其他表。
        check_target(conn)
        contents = {}
        for name in inspect(conn).get_table_names():
            if name in {"alembic_version", "maintenance", "maintenance_logs"}:
                continue
            table = conn.dialect.identifier_preparer.quote_identifier(name)
            rows = conn.exec_driver_sql(f"SELECT * FROM {table}")
            contents[name] = sorted(hashlib.sha256(repr(tuple(row)).encode()).hexdigest() for row in rows)
        return contents

    def structure(conn):
        check_target(conn)
        assert conn.exec_driver_sql("SELECT version_num FROM alembic_version").scalar_one() == "c716ab3d90ef"
        inspector = inspect(conn)
        assert not inspector.has_table("maintenance")
        assert not inspector.get_foreign_keys("maintenance_logs")
        columns = inspector.get_columns("maintenance_logs")
        assert "maintenance_id" not in {c["name"] for c in columns}
        indexes = inspector.get_indexes("maintenance_logs")
        assert any(i["column_names"] == ["equipment_code"] and not i["unique"] for i in indexes)
        return [(c["name"], str(c["type"]), c["nullable"]) for c in columns], indexes

    try:
        for engine in engines:
            with engine.connect() as conn:
                check_target(conn)
                assert not inspect(conn).get_table_names() and not inspect(conn).get_view_names()
                assert conn.exec_driver_sql("SELECT COUNT(*) FROM information_schema.PROCESSLIST "
                                            "WHERE DB=DATABASE() AND ID<>CONNECTION_ID()").scalar_one() == 0
        migrate(empty, "c716ab3d90ef")
        migrate(previous, "f68a51bd2390")
        with empty.connect() as conn:
            expected = structure(conn)
        with previous.begin() as conn:
            check_target(conn)
            conn.exec_driver_sql("INSERT INTO maintenance_field_definitions VALUES "
                                 "(88,'maintenance-logs','note','Test','Test','string',1,0,1,0,1,1)")
            conn.exec_driver_sql("INSERT INTO maintenance_logs (id,status,equipment_code,maintenance_type,last_date,"
                                 "source,line_code,task_no,custom_values) VALUES (11,'pending','EQ','daily','2026-12-01',"
                                 "'web','L','T',JSON_OBJECT('note','keep'))")
            before = snapshot(conn)
            retained = other_rows(conn)
            print("Predecessor snapshot", {name: len(rows) for name, rows in before.items()}, flush=True)
        with backup.open("xb") as output:
            subprocess.run(["mysqldump", *client_args, "--single-transaction", "--set-gtid-purged=OFF",
                            "--routines", "--events", "--triggers", names[1]], env=env, stdout=output, check=True)
        digest = hashlib.sha256(backup.read_bytes()).hexdigest()
        print("Backup SHA256", digest)
        with backup.open("rb") as source:
            assert hashlib.sha256(source.read()).hexdigest() == digest
            source.seek(0)
            subprocess.run(["mysql", *client_args, names[2]], env=env, stdin=source, check=True)
        with restored.connect() as conn:
            assert snapshot(conn) == before and other_rows(conn) == retained
            print("Restored predecessor matched", names[2], "other tables", len(retained), flush=True)
        migrate(restored, "c716ab3d90ef")
        with previous.begin() as conn:
            check_target(conn)
            monkeypatch.setenv("MAINT_RETIRE_EXPECTED_SCHEMA", names[1])
            monkeypatch.setenv("MAINT_RETIRE_EXPECTED_SERVER_UUID", instance)
            exercise_retirement(conn)
            print("DDL guard cases and upgrade/downgrade/upgrade matched", names[1], flush=True)
        for row in before["maintenance_logs"]:
            assert row["maintenance_id"] is None
        before["maintenance_logs"] = [{k: v for k, v in row.items() if k != "maintenance_id"}
                                      for row in before["maintenance_logs"]]
        for engine in (restored, previous):
            with engine.begin() as conn:
                assert structure(conn) == expected and snapshot(conn) == before
                assert other_rows(conn) == retained
                conn.exec_driver_sql("INSERT INTO maintenance_logs (status,equipment_code) VALUES ('pending','EQ')")
                assert conn.exec_driver_sql("SELECT COUNT(*) FROM maintenance_logs WHERE equipment_code='EQ'").scalar() == 2
                print("Preserved snapshot, structure and duplicate equipment readback", engine.url.database, flush=True)
    finally:
        for engine in engines:
            engine.dispose()

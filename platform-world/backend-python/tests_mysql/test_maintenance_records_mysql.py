"""在核对过实例 UUID 的可丢弃 MySQL 中验证维保后继 DDL 与旧数据。"""
import os
from pathlib import Path
from uuid import UUID, uuid4

import pytest
from sqlalchemy import URL, create_engine, inspect

from app.maintenance.models import Maintenance
from tests.test_maintenance_records import upgrade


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
                Maintenance.__table__.create(conn)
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

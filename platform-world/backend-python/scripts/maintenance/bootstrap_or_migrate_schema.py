"""仅为已独立核对、停写的 MySQL 新库运行完整迁移链。"""
from __future__ import annotations

from argparse import Namespace
import json
import os
import re
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile

from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import text

BACKEND_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BACKEND_ROOT))

from common.mysql_compat import mysql_bootstrap_supported


def _require(valid, reason):
    if not valid:
        raise ValueError(reason)


def _migration_inputs(database, server, operation, graph):
    for prefix in (
        "ACQ_RETIREMENT", "ACQ_FACTS", "ACQ_REGISTRY", "ACQ_CONSUMPTION",
        "ACQ_TABLE_NAMES", "OBS_RETIREMENT", "OBS_RECEIPT", "OBS_WRITE", "QUALITY",
        "ENERGY_WRITE", "ENERGY_METER", "ENERGY_CURVE", "ENERGY_PRICING",
        "ENERGY_PRICE_RETIRE", "ENERGY_TASK_USAGE", "ENERGY_SAMPLING_GROUP",
        "ENERGY_CURVE_MULTI_METER", "MAINT_RETIRE",
    ):
        os.environ[prefix + "_EXPECTED_SCHEMA"] = database
        os.environ[prefix + "_EXPECTED_SERVER_UUID"] = server
    for prefix in ("TASK_CUTOVER", "TASK_R2"):
        os.environ[prefix + "_SCHEMA"] = database
        os.environ[prefix + "_SERVER_UUID"] = server
        os.environ[prefix + "_OPERATION_ID"] = operation
    os.environ["TASK_R2_HISTORY_TIME_VERIFIED"] = "Asia/Shanghai"
    os.environ["ACQ_FACTS_OPERATION_ID"] = operation
    os.environ.pop("ACQ_REGISTRY_R3_EMPTY_CONFIRMED", None)
    identity = f"{database}:{server}"
    for prefix in ("OBS_RETIREMENT", "ACQ_CONSUMPTION", "OBS_RECEIPT"):
        os.environ[prefix + "_WINDOW_CONFIRMED"] = identity
    os.environ["ACQ_TABLE_NAMES_WINDOW_CONFIRMED"] = (
        f"{identity}:{graph.get_revision('a1c307f8d2e4').down_revision}"
    )
    # UTC 指历史价格键的单位，新库无历史行，不改变上海会话时区。
    os.environ["ENERGY_PRICING_WRITE_WINDOW"] = identity + ":UTC"
    os.environ["ENERGY_PRICE_RETIRE_WRITE_WINDOW"] = (
        f"{identity}:{graph.get_revision('6d2e8c4a1b70').down_revision}"
    )
    os.environ["ENERGY_CURVE_MULTI_METER_WINDOW_CONFIRMED"] = identity + ":upgrade"


def _check_empty(conn, database, server, account, port):
    actual = conn.exec_driver_sql(
        "SELECT DATABASE(), @@server_uuid, CURRENT_USER(), @@port, VERSION(), "
        "TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()), CURRENT_ROLE(), "
        "(@@log_bin=0 OR @@log_bin_trust_function_creators=1), @@partial_revokes"
    ).one()
    _require(tuple(actual[:4]) == (database, server, account, port)
             and tuple(actual[5:]) == (28800, "NONE", 1, 0),
             "identity_version_timezone_trigger_policy_or_partial_revokes")
    _require(mysql_bootstrap_supported(actual[4]), "full_chain_requires_mysql_8_0_29_trigger_if_not_exists")
    grants = {}
    for grant in conn.exec_driver_sql("SHOW GRANTS").scalars():
        match = re.fullmatch(r"GRANT ([A-Z ,]+) ON (.+) TO `[^`]+`@`[^`]+`", grant)
        _require(match and match[2] not in grants, "unexpected_grant")
        grants[match[2]] = set(match[1].split(", "))
    _require(grants == {
        "*.*": {"USAGE"},
        "`" + database.replace("_", r"\_") + "`.*": {"SELECT", "SHOW VIEW", "TRIGGER", "EVENT",
                           "CREATE", "DROP", "ALTER", "INDEX", "REFERENCES",
                           "LOCK TABLES", "INSERT", "UPDATE", "DELETE"},
    }, "migration_grants")
    for table, column in (("tables", "table_schema"), ("routines", "routine_schema"),
                          ("triggers", "trigger_schema"), ("events", "event_schema")):
        _require(not conn.scalar(text(
            f"SELECT COUNT(*) FROM information_schema.{table} WHERE {column}=DATABASE()"
        )), "nonempty_database")


def _run_revisions(conn, config, revisions, database, server, progress):
    config.attributes["connection"] = conn
    config.attributes["plc_facts_maintenance"] = {
        "database": database, "server_uuid": server, "writes_paused": True,
    }
    for revision in revisions:
        stage = revision.revision
        progress["stage"] = stage
        if stage == "7b9d1f3a5c7e":
            for name in revision.module.OLD_TABLES:
                _require(not conn.exec_driver_sql(f"SELECT COUNT(*) FROM {name}").scalar_one(),
                         "registry_not_empty")
            conn.commit()
            os.environ["ACQ_REGISTRY_R3_EMPTY_CONFIRMED"] = "1"
        command.upgrade(config, stage)
        _require(conn.exec_driver_sql("SELECT version_num FROM alembic_version")
                 .scalars().all() == [stage], "revision_mismatch")
        conn.commit()
        progress["last"] = stage
        print(json.dumps({"revision": stage, "status": "completed"}))


def bootstrap_or_migrate_schema() -> int:
    from database import sync_engine

    progress = {}
    stage = "preflight"
    try:
        env = os.environ
        required = ("PW_EXPECTED_DATABASE", "PW_EXPECTED_SERVER_UUID", "PW_EXPECTED_ACCOUNT",
                    "PW_OPERATION_ID", "PW_EXPECTED_PORT", "PW_EXPECTED_HOST",
                    "PW_WRITES_PAUSED", "ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE")
        missing = [key for key in required if not env.get(key)]
        if missing:
            print(json.dumps({"stage": stage, "status": "failed", "reason": "missing_environment",
                              "missing": missing, "hint": "Use deployment/windows/pw.ps1 install for a new site"}))
            return 2
        _require(hasattr(os, "geteuid"), "use_linux_maintenance_container")
        database = env["PW_EXPECTED_DATABASE"]
        server = env["PW_EXPECTED_SERVER_UUID"]
        account = env["PW_EXPECTED_ACCOUNT"]
        operation = env["PW_OPERATION_ID"]
        port = int(env["PW_EXPECTED_PORT"])
        url = sync_engine.url
        _require(env["PW_WRITES_PAUSED"] == "1" and re.fullmatch("[A-Za-z0-9_]{1,48}", database)
                 and database.lower() not in {"mysql", "sys", "information_schema", "performance_schema"}
                 and re.fullmatch("[A-Za-z0-9][A-Za-z0-9._-]{0,63}", operation)
                 and url.get_backend_name() == "mysql" and url.host == env["PW_EXPECTED_HOST"]
                 and url.port == port and url.database == database and url.username.lower() != "root"
                 and account.split("@")[0] == url.username
                 and re.fullmatch(r"[A-Za-z0-9_]+@[A-Za-z0-9./:-]+", account), "target_or_window")
        path = Path(env["ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE"])
        _require(path.is_absolute() and path.resolve() == path and not path.exists()
                 and path.parent.stat().st_uid == os.geteuid()
                 and not path.parent.stat().st_mode & 0o077, "evidence_path")
        with NamedTemporaryFile(dir=path.parent) as probe:
            probe.write(b"probe")
            probe.flush()
            os.fsync(probe.fileno())
            os.link(probe.name, probe.name + ".link")
            os.unlink(probe.name + ".link")
        config = Config(str(BACKEND_ROOT / "alembic.ini"), cmd_opts=Namespace(x=[
            "obs_r10_writers_quiesced=yes", f"scheduling_retire_target={database}:{server}",
        ]))
        config.set_main_option("script_location", str(BACKEND_ROOT / "alembic"))
        graph = ScriptDirectory.from_config(config)
        revisions = list(reversed(list(graph.walk_revisions())))
        _require(len(revisions) == 40 and graph.get_bases() == ["d4e6f8a0b2c4"]
                 and graph.get_heads() == ["e4122104c101"], "migration_graph")
        _migration_inputs(database, server, operation, graph)
        with sync_engine.connect() as conn:
            lock = {"name": "pw-init:" + database.lower()}
            _require(conn.scalar(text("SELECT GET_LOCK(:name,0)"), lock) == 1, "busy")
            try:
                _check_empty(conn, database, server, account, int(env.get("PW_EXPECTED_SERVER_PORT", port)))
                conn.info["pw_empty_bootstrap"] = (database, server)
                conn.exec_driver_sql("SET SESSION time_zone = '+08:00'")
                conn.commit()
                _run_revisions(conn, config, revisions, database, server, progress)
            finally:
                conn.info.pop("pw_empty_bootstrap", None)
                conn.rollback()
                conn.scalar(text("SELECT RELEASE_LOCK(:name)"), lock)
    except Exception as exc:
        stage = progress.get("stage", stage)
        reason = str(exc) if type(exc) is ValueError and re.fullmatch("[a-z0-9_]+", str(exc)) else type(exc).__name__
        frame = exc.__traceback__
        while frame.tb_next:
            frame = frame.tb_next
        print(json.dumps({"stage": stage, "status": "failed", "reason": reason,
                          "file": Path(frame.tb_frame.f_code.co_filename).name, "line": frame.tb_lineno}))
        return 2
    return 0


if __name__ == "__main__":
    print("Use python main.py --maintenance schema with an approved empty database.")

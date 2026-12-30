"""独立 MySQL 维护入口。裸调用仅显示帮助，应用启动不执行维护。"""
from argparse import ArgumentParser, Namespace
from contextlib import contextmanager
from dataclasses import replace
from getpass import getpass, GetPassWarning
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
import uuid
import warnings

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import text
from sqlalchemy.orm import Session

from common.mysql_compat import mysql_bootstrap_supported
from scripts.maintenance import db_connection as connection
from scripts.maintenance.bootstrap_or_migrate_schema import _migration_inputs, _run_revisions
from scripts.maintenance.db_connection import (
    Blocked, ROOT, engine_for, identity, load_target, permissions, require,
)

CHAIN = """d4e6f8a0b2c4 a6c8e0f2b4d6 b8d0f2a4c6e8 d2f4a6b8c0e2 e4f6a8b0c2d4
f6a8c0e2b4d6 0a2c4e6f8b10 1b3d5f7a9c20 2c4e6a8b0d12 3d5f7a9c1e23
4e6a8b0d2f14 5f7a9c1e3b25 6a8c0e2b4d16 7b9d1f3a5c7e 8c0e2a4d6f18
9d1f3a5c7e20 ae20b4d6f831 c9e1a3b5d720 da6c32f8a701 d8f2a4c6b915
e9f3b5d7c021 f0a2b4c6d8e1 a1c307f8d2e4 b52e9c416a07 9e0c5d41b7a2
af6d8b2c4e90 7cb6e40f3d19 6d2e8c4a1b70 32ab7e787d26 b5a134be681f
2acfa1b798e4 63ee9a7124d0 e8c6b2a4d019 ca43e5c82ad1 d8d7570f46c3
b3a950e71c24 a14c802e71b5 f68a51bd2390 c716ab3d90ef e4122104c101""".split()
PREVIOUS, HEAD = CHAIN[-2:]
REVOKE = ("DBA pending: lock temporary account, end sessions and revoke DDL. "
          "Verify 3 triggers, source and DEFINER. Retain locked definer with SELECT/TRIGGER "
          "on acq_plc_facts_history, SELECT on acq_consumption_activation and "
          "acq_consumption_streams, INSERT on acq_consumption_events. Keep writes stopped.")


def emit(**record):
    print(json.dumps(record), flush=True)


def secret(prompt):
    with warnings.catch_warnings():
        warnings.simplefilter("error", GetPassWarning)
        return getpass(prompt)


def graph_plan():
    config = Config(str(ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(ROOT / "alembic"))
    graph = ScriptDirectory.from_config(config)
    revisions = list(reversed(list(graph.walk_revisions())))
    require([(r.revision, r.down_revision, r.dependencies) for r in revisions] ==
            list(zip(CHAIN, [None, *CHAIN[:-1]], [None] * len(CHAIN))), "migration graph changed")
    return config, graph, revisions


def inventory(conn, row):
    tables = set(conn.exec_driver_sql(
        "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()"
    ).scalars())
    if not tables:
        for kind in ("routine", "trigger", "event"):
            count = conn.exec_driver_sql(
                f"SELECT COUNT(*) FROM information_schema.{kind}s WHERE {kind}_schema=DATABASE()"
            ).scalar_one()
            require(count == 0, "nonempty schema without visible revision")
        return "unconfirmed"
    if "alembic_version" not in tables:
        if schema_visibility(conn, row, {"SELECT"}):
            return "missing-version-table"
        return "missing-or-invisible"
    return current_revision(conn)


def current_revision(conn):
    versions = conn.exec_driver_sql("SELECT version_num FROM alembic_version").scalars().all()
    if len(versions) != 1:
        return "ambiguous:" + ",".join(versions)
    return versions[0] if versions[0] in CHAIN else "unknown:" + str(versions[0])


def schema_visibility(conn, row, required):
    # 缺表只需证明表可见，证明整个库为空还需视图、例程、事件和触发器可见。
    if row[8] or row[6] != "NONE":
        return False
    expected = "`" + row[0].replace("_", r"\_") + "`.*"
    grants = set()
    for grant in conn.exec_driver_sql("SHOW GRANTS").scalars():
        if grant.startswith("REVOKE "):
            return False
        match = re.fullmatch(r"GRANT\s+([A-Z,\s]+?)\s+ON\s+(\S+)\s+TO\s+`([^`]+)`@`([^`]+)`", grant)
        if match and match[2] == expected and f"{match[3]}@{match[4]}" == row[1]:
            grants.update(" ".join(item.split()) for item in match[1].split(","))
    return "ALL PRIVILEGES" in grants or required <= grants


def extension(conn, current, *, status_row=None):
    columns = conn.exec_driver_sql(
        "SELECT COLUMN_TYPE, IS_NULLABLE, COLLATION_NAME, COLUMN_DEFAULT, EXTRA "
        "FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() "
        "AND TABLE_NAME='acq_plc_facts_history' AND COLUMN_NAME='ingest_contract'"
    ).all()
    if not columns and status_row is not None and not schema_visibility(conn, status_row, {"SELECT"}):
        return False
    require([tuple(item) for item in columns] == (
        [("varchar(16)", "YES", "ascii_bin", None, "")] if current == HEAD else []
    ), "ingest_contract incompatible, invisible or interrupted; inspect plc_facts_maintenance")
    return True


def snapshot(conn):
    # 逐行摘要只驻留在内存，不记录行值。投影排除即将新增的列。
    digest = hashlib.sha256()
    count = 0
    sql = ("SELECT id, instance_id, sample_id, content_hash FROM acq_plc_facts_history ORDER BY id")
    with conn.exec_driver_sql(sql, execution_options={"stream_results": True}) as rows:
        for row in rows:
            digest.update(repr(tuple(row)).encode())
            count += 1
    return count, digest.digest()


def evidence(operation, init):
    directory = Path(tempfile.mkdtemp(prefix=f"pw-{operation}-")).resolve()
    if not init:
        emit(operation=operation, evidence=str(directory))
        return directory
    require(directory.stat().st_uid == os.geteuid() and not directory.stat().st_mode & 0o077,
            "private evidence directory required")
    path = directory / "energy.json"
    emit(operation=operation, evidence=str(path))
    with tempfile.NamedTemporaryFile(dir=directory) as probe:
        probe.write(b"probe")
        probe.flush()
        os.fsync(probe.fileno())
        link = directory / "probe.link"
        os.link(probe.name, link)
        try:
            descriptor = os.open(directory, os.O_RDONLY | os.O_DIRECTORY)
            try:
                os.fsync(descriptor)
            finally:
                os.close(descriptor)
            require(link.read_bytes() == b"probe" and not path.exists(), "evidence readback")
        finally:
            link.unlink()
    return str(path)


@contextmanager
def maintenance_lock(conn, database):
    lock = {"name": "pw-init:" + database.lower()}
    require(conn.scalar(text("SELECT GET_LOCK(:name,0)"), lock) == 1, "busy")
    try:
        yield
    finally:
        conn.info.pop("pw_empty_bootstrap", None)
        conn.rollback()
        require(conn.scalar(text("SELECT RELEASE_LOCK(:name)"), lock) == 1, "lock release failed")


def confirm(action, target, row):
    conditions = {
        "init": "DBA confirms new empty schema, no routines/external dependencies, isolated, writes drained",
        "upgrade": "verified recoverable predecessor backup, ingestion/consumers/cleanup/direct writes stopped and drained",
        "bootstrap-users": "DDL revoked, first administrator approved, other writers stopped",
        "status": "read-only target",
        "noop": "no changes",
    }
    expected = f"{target.host}:{target.port}/{target.database} {row[1]}:{row[2]}"
    writing = action in ("init", "upgrade")
    suffix = " and append existing identity.txt absolute path or NO-REGISTRATION" if writing else ""
    answer = input(f"Check {expected} against independent records including source and port mapping. "
                   f"Confirm {conditions[action]}. Type YES{suffix}: ").split(maxsplit=1)
    require(answer[:1] == ["YES"] and len(answer) == (2 if writing else 1), "confirmation missing or mismatched")
    if writing and answer[1] != "NO-REGISTRATION":
        path = Path(answer[1])
        require(path.is_absolute() and path.name == "identity.txt" and path.is_file()
                and not path.is_symlink() and path.stat().st_size <= 1024, "invalid registration file")
        database, server, source, runner = path.read_text(encoding="utf-8").split()
        require(database == target.database and source and re.fullmatch(r"sha256:[a-f0-9]{64}", runner),
                "registration does not match target")
        return str(uuid.UUID(server))
    return None


def migrate(conn, target, row, action, start, plan, progress):
    config, graph, revisions = plan
    permissions(conn, row, action)
    registered = confirm(action, target, row)
    conn.rollback()
    with maintenance_lock(conn, target.database):
        require(identity(conn, target) == row and inventory(conn, row) == start, "target or revision changed")
        permissions(conn, row, action)
        if action == "upgrade":
            extension(conn, start)
            revisions = revisions[-1:]
        server = str(uuid.UUID(conn.exec_driver_sql("SELECT @@server_uuid").scalar_one()))
        require(not registered or registered == server, "registered instance mismatch")
        if action == "upgrade":
            before = snapshot(conn)
        operation = uuid.uuid4().hex
        path = evidence(operation, action == "init")
        previous = set(os.environ)
        try:
            if action == "init":
                os.environ["ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE"] = path
                _migration_inputs(target.database, server, operation, graph)
                config.cmd_opts = Namespace(x=["obs_r10_writers_quiesced=yes",
                                              f"scheduling_retire_target={target.database}:{server}"])
                conn.info["pw_empty_bootstrap"] = (target.database, server)
            conn.commit()
            _run_revisions(conn, config, revisions, target.database, server, progress)
            extension(conn, HEAD)
            if action == "upgrade":
                require(snapshot(conn) == before and conn.exec_driver_sql(
                    "SELECT COUNT(*) FROM acq_plc_facts_history WHERE ingest_contract IS NOT NULL"
                ).scalar_one() == 0, "history verification failed")
                emit(status="verified", history_rows=before[0])
                progress["verified"] = True
        finally:
            if action == "upgrade":
                with (path / "revision.json").open("x", encoding="utf-8") as receipt:
                    json.dump(dict(progress, operation=operation, start=start), receipt)
            for key in set(os.environ) - previous:
                if key.startswith(("ENERGY_", "ACQ_", "OBS_", "TASK_", "MAINT_", "QUALITY_")):
                    del os.environ[key]


def bootstrap(conn, target, row):
    from scripts.maintenance.ensure_admin_user import User, add_user
    from sqlalchemy import select

    confirm("bootstrap-users", target, row)
    name = input("Initial Web administrator: ")
    require(re.fullmatch(r"[A-Za-z0-9_.-]{3,20}", name), "invalid administrator name")
    conn.rollback()
    with maintenance_lock(conn, target.database):
        require(identity(conn, target) == row, "target changed")
        permissions(conn, row, "bootstrap-users")
        require(current_revision(conn) == HEAD, "schema revision changed")
        with Session(bind=conn, join_transaction_mode="rollback_only") as db:
            existing = db.scalar(select(User).where(User.username == name))
            if existing is not None:
                require(existing.username == name and existing.is_active and existing.role == "admin",
                        "existing user is not the requested active administrator")
                emit(status="active_admin_exists")
                return
            require(db.scalar(select(User.id).where(User.role == "admin").limit(1)) is None,
                    "administrator already provisioned")
            password = secret("New Web password: ")
            try:
                require(12 <= len(password) and len(password.encode("utf-16-le")) <= 40
                        and len(password.encode()) <= 72 and re.search("[a-zA-Z]", password)
                        and re.search("[0-9]", password) and password.isprintable()
                        and not re.search(r"""[\s'"`\\\ufffd]""", password), "invalid initial password")
                add_user(db, name, password, "Administrator", "admin")
                db.flush()
                conn.commit()
                emit(status="created")
            finally:
                del password


def run(action, progress):
    target, overrides = load_target()
    emit(action=action, host=target.host, port=target.port, database=target.database,
         process_keys=overrides, target_revision=HEAD)
    if action == "init":
        require(sys.platform != "win32" and os.name == "posix" and hasattr(os, "geteuid") and hasattr(os, "O_DIRECTORY"),
                "full init needs approved Mac/Linux maintenance host; Windows native deferred")
    if action in ("init", "upgrade"):
        user = input("Temporary MySQL user (blank uses configured credentials): ")
        if user:
            target = replace(target, user=user, password=secret("Temporary MySQL password: "))
    connection.loading_models = True
    try:
        plan = graph_plan()
        with engine_for(target).connect() as conn:
            row = identity(conn, target)
            emit(account=row[1], server_port=row[2], mysql=row[3], source=row[9])
            if action == "bootstrap-users":
                permissions(conn, row, action)
                current = current_revision(conn)
            else:
                current = inventory(conn, row)
            progress["last"] = current
            emit(current=current, target_revision=HEAD, steps=(
                CHAIN if current == "unconfirmed" and action == "init" else
                [HEAD] if current == PREVIOUS else []))
            if action in ("init", "upgrade") and current in (HEAD, PREVIOUS):
                extension(conn, current)
            if action == "status":
                confirm(action, target, row)
                result, hint = "unknown", "see scripts/plc_facts_maintenance/README.md"
                if current in (HEAD, PREVIOUS) and not extension(conn, current, status_row=row):
                    hint = "DBA verify ingest_contract visibility and completion at the reported revision"
                elif current == "unconfirmed":
                    hint = "DBA verify visibility and fresh empty schema before init"
                    if schema_visibility(conn, row, {"SELECT", "SHOW VIEW", "EVENT", "TRIGGER", "EXECUTE"}):
                        result, hint = "empty", "request DBA approval for init"
                elif current == HEAD:
                    result, hint = "at_target", "no upgrade required"
                elif current == PREVIOUS and row[3].startswith("8.4."):
                    result, hint = "upgrade_candidate", "prepare recoverable backup before upgrade"
                elif current == "missing-or-invisible":
                    hint = "DBA verify alembic_version visibility before deciding the migration path"
                elif current == "missing-version-table":
                    result, hint = "unsupported", "nonempty schema without alembic_version; review recovery with DBA"
                else:
                    result = "unsupported"
                emit(status=result, next_step=hint)
            elif action == "bootstrap-users":
                require(current == HEAD, "finish schema first")
                bootstrap(conn, target, row)
            elif action == "upgrade" and current == HEAD:
                confirm("noop", target, row)
                emit(status="no_change")
            else:
                if action == "init":
                    require(current == "unconfirmed" and mysql_bootstrap_supported(row[3]),
                            "new empty MySQL 8.0.29+ schema required")
                else:
                    require(current == PREVIOUS and row[3].startswith("8.4."),
                            "unsupported path; see scripts/plc_facts_maintenance/README.md")
                migrate(conn, target, row, action, current, plan, progress)
    finally:
        connection.loading_models = False


def main(args=None, *, aliases=False):
    commands = {key: key for key in ("status", "init", "upgrade", "bootstrap-users")}
    if aliases:
        commands.update({"init-db": "init", "upgrade-db": "upgrade"})
    parser = ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("action", choices=commands, nargs="?")
    args = sys.argv[1:] if args is None else args
    if not args or args in (["help"], ["--help"], ["-h"]):
        parser.print_help()
        return 0
    if len(args) != 1 or args[0] not in commands:
        parser.print_usage()
        return 2
    progress = {"stage": "preflight", "last": None}
    started = time.monotonic()
    action = commands[args[0]]
    try:
        run(action, progress)
    except (Exception, KeyboardInterrupt) as exc:
        emit(status="failed", reason=str(exc) if isinstance(exc, Blocked) else type(exc).__name__,
             **progress, next_step="Keep writes stopped. Review evidence and grants before recovery.")
        return 2
    finally:
        if action in ("init", "upgrade") and (progress["last"] != HEAD or progress["stage"] != "preflight"):
            emit(next_step=REVOKE)
    emit(status="completed", seconds=round(time.monotonic() - started, 3))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

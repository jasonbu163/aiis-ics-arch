"""以独立 001 来源证据和获批清单，核对并清理目标 dev 的旧逐项单价。"""
import argparse
from datetime import datetime, timedelta
from decimal import Decimal
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import sys
from time import monotonic
from uuid import UUID

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.pool import NullPool


SOURCE_REVISION = "af6d8b2c4e90"
ADOPTED_REVISION = "7cb6e40f3d19"
ITEMS = ("electric", "hydrogen", "argon")
TIMES = ("hour_start", "observed_at", "created_at", "updated_at")
SOURCE_COLUMNS = (
    "id", *TIMES, "operator", "remark",
    *(f"{key}_{field}" for key in ITEMS for field in ("price", "remark")),
)
VALUE_COLUMNS = ("item_key", *TIMES, "operator", "price", "remark")
SYSTEM_SCHEMAS = {"mysql", "sys", "information_schema", "performance_schema"}


def json_value(value):
    if isinstance(value, datetime):
        return value.isoformat(timespec="microseconds")
    if isinstance(value, Decimal):
        return str(value)
    raise TypeError(f"unsupported evidence type: {type(value).__name__}")


def encoded(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, default=json_value).encode()


def digest(value):
    return sha256(encoded(value)).hexdigest()


def valid_sha(value):
    return isinstance(value, str) and re.fullmatch(r"[0-9a-f]{64}", value) is not None


def database_anchor(schema, server):
    if not schema or schema.lower() in SYSTEM_SCHEMAS or str(UUID(server)) != server:
        raise ValueError("invalid explicit database identity")
    return {"schema": schema, "serverUuid": server}


def assert_target(db, schema, server, expected_revision):
    target = database_anchor(schema, server)
    version, actual_uuid, actual_schema = db.execute(text("SELECT VERSION(), @@server_uuid, DATABASE()")).one()
    revisions = db.execute(text("SELECT version_num FROM alembic_version")).scalars().all()
    if (not version.startswith("8.4.") or actual_uuid != server or actual_schema != schema
            or revisions != [expected_revision]):
        raise ValueError("MySQL target identity or revision changed")
    return {**target, "revision": expected_revision,
            "host": db.engine.url.host, "port": db.engine.url.port or 3306}


def source_rows(db, lock=False):
    inspector = inspect(db)
    columns = {column["name"]: column for column in inspector.get_columns("energy_price_hours")}
    if (set(columns) != set(SOURCE_COLUMNS)
            or any(getattr(columns[key]["type"], "fsp", None) != 6 for key in TIMES)
            or inspector.get_table_options("energy_price_hours").get("mysql_engine") != "InnoDB"):
        raise ValueError("legacy source does not match the 001 UTC hourly layout")
    sql = f"SELECT {', '.join(SOURCE_COLUMNS)} FROM energy_price_hours ORDER BY hour_start, id"
    return db.execute(text(sql + (" FOR UPDATE" if lock else ""))).mappings().all()


def price_basis(db, source, adopted, backup_sha):
    """从已独立确认的 001 原来源备份恢复副本读取原始行摘要。"""
    if not valid_sha(backup_sha) or source["revision"] != SOURCE_REVISION:
        raise ValueError("a verified 001 backup SHA and predecessor source are required")
    if {key: source[key] for key in adopted} == adopted:
        raise ValueError("the restored backup source must be separate from the adopted target")
    return {
        "contract": "energy-legacy-price-basis/v1",
        "source": source,
        "adoptedTarget": adopted,
        "backupSha256": backup_sha,
        "sourceTime": "UTC",
        "rows": {str(row["id"]): digest(dict(row)) for row in source_rows(db)},
    }


def expected_value(source, item):
    return {
        "item_key": item,
        **{field: source[field] + timedelta(hours=8) for field in TIMES},
        "operator": source["operator"],
        "price": source[item + "_price"],
        "remark": source[item + "_remark"],
    }


def hour_rows(db, hour, lock):
    suffix = " FOR UPDATE" if lock else ""
    args = {"hour": hour}
    meta = db.execute(text(
        "SELECT id, hour_start, remark, updated_at FROM energy_price_hour_meta WHERE hour_start = :hour" + suffix
    ), args).mappings().one_or_none()
    prices = db.execute(text(
        f"SELECT {', '.join(VALUE_COLUMNS)} FROM energy_price_item_hours WHERE hour_start = :hour "
        "ORDER BY item_key" + suffix
    ), args).mappings().all()
    # Digests bind all retained items and the header without exposing price data.
    return meta, {row["item_key"]: dict(row) for row in prices}


def make_plan(db, target, basis, generated_at, lock=False):
    expected_target = {key: target[key] for key in ("schema", "serverUuid")}
    if (basis["contract"] != "energy-legacy-price-basis/v1" or basis["sourceTime"] != "UTC"
            or basis["adoptedTarget"] != expected_target or basis["source"]["revision"] != SOURCE_REVISION
            or not valid_sha(basis["backupSha256"])
            or not isinstance(basis["rows"], dict)
            or not all(valid_sha(item) for item in basis["rows"].values())):
        raise ValueError("the 001 evidence must match the adopted target and UTC basis")

    candidates, preserved, headers = [], [], []
    seen = set()
    for source in source_rows(db, lock=lock):
        source_id = str(source["id"])
        seen.add(source_id)
        if basis["rows"].get(source_id) != digest(dict(source)):
            preserved.append({"sourceId": source["id"], "reason": "source-not-proven"})
            continue
        hour = source["hour_start"] + timedelta(hours=8)
        meta, current = hour_rows(db, hour, lock)
        affected = []
        for item in ITEMS:
            key = {"sourceId": source["id"], "itemKey": item, "hourStart": json_value(hour)}
            if meta is None or meta["id"] != source["id"] or current.get(item) != expected_value(source, item):
                preserved.append({**key, "reason": "price-or-hour-changed-or-missing"})
                continue
            candidates.append(key)
            affected.append(item)
        if affected:
            headers.append({
                "hourStart": json_value(hour),
                "snapshotSha256": digest({"header": dict(meta), "prices": current}),
                "retainedItemKeys": sorted(set(current) - set(affected)),
            })
    for source_id in sorted(set(basis["rows"]) - seen):
        preserved.append({"sourceId": int(source_id), "reason": "source-missing"})
    return {
        "contract": "energy-legacy-price-plan/v1",
        "target": target,
        "generatedAt": generated_at,
        "basisSha256": digest(basis),
        "candidates": candidates,
        "candidateCount": len(candidates),
        "affectedHours": headers,
        "preserved": preserved,
    }


def apply_plan(db, target, basis, reviewed):
    """在调用方事务中锁定并重新核对全部受影响小时后，按精确键删除。"""
    lock = "energy_price_retire_" + sha256(target["schema"].encode()).hexdigest()[:40]
    if db.scalar(text("SELECT GET_LOCK(:name, 0)"), {"name": lock}) != 1:
        raise ValueError("another pricing maintenance operation is running")
    # Leave the advisory lock held through commit/rollback and session closing.
    for table in ("energy_price_hour_meta", "energy_price_item_hours"):
        if inspect(db).get_table_options(table).get("mysql_engine") != "InnoDB":
            raise ValueError("price deletions require transactional InnoDB tables")
    if make_plan(db, target, basis, reviewed["generatedAt"], lock=True) != reviewed:
        raise ValueError("the approved plan is stale; inspect and approve a new plan")

    for row in reviewed["candidates"]:
        args = {"item": row["itemKey"], "hour": datetime.fromisoformat(row["hourStart"])}
        result = db.execute(text(
            "DELETE FROM energy_price_item_hours WHERE item_key = :item AND hour_start = :hour"
        ), args)
        if result.rowcount != 1:
            raise ValueError("a confirmed price no longer matched the approved plan")
    removed_hours = 0
    for header in reviewed["affectedHours"]:
        if header["retainedItemKeys"]:
            continue
        result = db.execute(text("""
            DELETE FROM energy_price_hour_meta WHERE hour_start = :hour
            AND NOT EXISTS (SELECT 1 FROM energy_price_item_hours WHERE hour_start = :hour)
        """), {"hour": datetime.fromisoformat(header["hourStart"])})
        if result.rowcount != 1:
            raise ValueError("a confirmed empty hour no longer matched the approved plan")
        removed_hours += 1
    return {"deletedPrices": len(reviewed["candidates"]), "deletedHours": removed_hours}


def arguments(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command")
    for name in ("basis", "plan", "apply"):
        command = commands.add_parser(name)
        command.add_argument("--schema", required=True)
        command.add_argument("--server-uuid", required=True)
        if name in {"basis", "plan"}:
            command.add_argument("--output", required=True, type=Path)
        if name == "basis":
            command.add_argument("--adopted-schema", required=True)
            command.add_argument("--adopted-server-uuid", required=True)
            command.add_argument("--backup-sha256", required=True)
        else:
            command.add_argument("--basis", required=True, type=Path)
        if name == "apply":
            command.add_argument("--plan", required=True, type=Path)
            command.add_argument("--approved-plan-sha256", required=True)
            command.add_argument("--write-window", required=True)
    args = parser.parse_args(argv)
    if args.command is None:
        parser.print_help()
    return args


def run(args):
    url = make_url(os.environ["ENERGY_PRICE_RETIRE_DB_URL"])
    if url.drivername != "mysql+pymysql" or url.host not in {"127.0.0.1", "localhost", "::1"} or url.database != args.schema:
        raise ValueError("an explicit local MySQL URL for the selected schema is required")
    revision = SOURCE_REVISION if args.command == "basis" else ADOPTED_REVISION
    if args.command in {"plan", "apply"}:
        basis = json.loads(args.basis.read_bytes())
    if args.command == "apply":
        raw = args.plan.read_bytes()
        if (sha256(raw).hexdigest() != args.approved_plan_sha256
                or args.write_window != f"{args.schema}:{args.server_uuid}:{revision}"):
            raise ValueError("the reviewed plan SHA or stopped-write window does not match")
        reviewed = json.loads(raw)

    engine = create_engine(url, connect_args={"connect_timeout": 5}, poolclass=NullPool)
    try:
        with engine.begin() as db:
            if args.command != "apply":
                db.exec_driver_sql("START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY")
            target = assert_target(db, args.schema, args.server_uuid, revision)
            if args.command == "basis":
                result = price_basis(db, target, database_anchor(args.adopted_schema, args.adopted_server_uuid), args.backup_sha256)
            elif args.command == "plan":
                stamp = db.scalar(text("SELECT TIMESTAMPADD(HOUR, 8, UTC_TIMESTAMP(6))"))
                result = make_plan(db, target, basis, json_value(stamp) + "+08:00")
            else:
                result = apply_plan(db, target, basis, reviewed)
    finally:
        engine.dispose()
    if args.command != "apply":
        with args.output.open("xb") as output:
            output.write(encoded(result) + b"\n")
    return result


def main(argv=None):
    args = arguments(argv)
    if args.command is None:
        return 0
    started = monotonic()
    target = {"schema": args.schema, "serverUuid": args.server_uuid}
    print(json.dumps({"event": "energy_price_retirement_started", "operation": args.command, "target": target}))
    try:
        result = run(args)
    except (KeyError, OSError, TypeError, ValueError, ArithmeticError, SQLAlchemyError) as exc:
        # Driver and OS failures can contain connection details or paths.
        message = str(exc) if isinstance(exc, ValueError) and not isinstance(exc, json.JSONDecodeError) else type(exc).__name__
        print(json.dumps({"event": "energy_price_retirement_failed", "operation": args.command,
                          "elapsedSeconds": round(monotonic() - started, 3), "reason": message}), file=sys.stderr)
        return 1
    notice = {"event": "energy_price_retirement_completed", "operation": args.command,
              "target": target, "elapsedSeconds": round(monotonic() - started, 3)}
    if args.command == "basis":
        notice["sourceRows"] = len(result["rows"])
    elif args.command == "plan":
        notice["candidateCount"] = result["candidateCount"]
    else:
        notice.update(result)
    print(json.dumps(notice))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

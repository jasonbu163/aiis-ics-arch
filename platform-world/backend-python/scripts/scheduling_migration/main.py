"""显式回填辅助排班，迁移报告保留源 ID 与不确定信息。"""
import argparse
from collections import Counter
from datetime import datetime, time, timezone
import json
from pathlib import Path
import sys
from time import monotonic

from sqlalchemy import MetaData, Table, create_engine, insert, inspect, select, text

from app.scheduling.models import Assignment, Record, Shift, Team, Version
from common.integration.envelope import BUSINESS_TIMEZONE
from settings import settings

LOCK = "aiis_scheduling_legacy_backfill"


def log(event, **fields):
    print(json.dumps({"event": event, **fields}, default=str, ensure_ascii=False), flush=True)


def historical_time(value, basis):
    if value is None or basis is None:
        return None
    zone = BUSINESS_TIMEZONE if basis == "Asia/Shanghai" else timezone.utc
    return value.replace(tzinfo=zone).astimezone(BUSINESS_TIMEZONE)


def legacy_clock(value):
    return time.fromisoformat(value) if value else None


def the_table(model):
    return model.__table__


def write_row(conn, table, data, *, apply):
    if not apply:
        return None
    # Explicit NULL keeps an unverified historical clock from taking ORM defaults.
    return conn.execute(insert(table).values(**data)).inserted_primary_key[0]


def require_same(existing, expected, *, ignore=()):
    differences = [key for key, value in expected.items() if key not in ignore and existing[key] != value]
    if differences:
        raise ValueError(f"Previously imported row differs in {', '.join(differences)}; reconcile before proceeding")


def import_legacy(conn, *, apply, basis):
    legacy_tables = {"shift_teams", "shift_rules", "shifts"}
    if not legacy_tables <= set(inspect(conn).get_table_names()):
        raise ValueError("Legacy Scheduling tables are absent or already retired")
    source = MetaData()
    teams = Table("shift_teams", source, autoload_with=conn)
    rules = Table("shift_rules", source, autoload_with=conn)
    shifts = Table("shifts", source, autoload_with=conn)
    report = {"teams": Counter(), "rules": Counter(), "records": Counter(), "detail": [], "warnings": []}
    team_table, version_table, shift_table, record_table, assignment_table = map(
        the_table, (Team, Version, Shift, Record, Assignment),
    )

    for row in conn.execute(select(teams).order_by(teams.c.id)).mappings().all():
        report["teams"]["input"] += 1
        data = {key: row[key] for key in ("id", "team_name", "leader", "members", "phone", "status")}
        if data["status"] not in ("active", "inactive"):
            report["warnings"].append({"kind": "team_status", "id": row["id"], "legacyStatus": data["status"]})
            data["status"] = "inactive"
        data.update(created_at=historical_time(row["created_at"], basis), updated_at=historical_time(row["updated_at"], basis))
        old = conn.execute(select(team_table).where(team_table.c.id == row["id"])).mappings().one_or_none()
        if old is not None:
            require_same(old, data)
            report["teams"]["already_imported"] += 1
        else:
            write_row(conn, team_table, data, apply=apply)
            report["teams"]["mapped"] += 1

    active_rules = []
    for row in conn.execute(select(rules).order_by(rules.c.id)).mappings().all():
        report["rules"]["input"] += 1
        if row["status"] == "active":
            active_rules.append(row["id"])
        code = f"legacy-rule-{row['id']}"
        entry = {
            "kind": "rule", "legacyId": row["id"], "versionCode": code, "legacyName": row["name"],
            "legacyMode": row["shift_mode"], "legacyCycle": row["cycle_name"], "legacyStatus": row["status"],
        }
        report["detail"].append(entry)
        data = {
            "version_code": code, "name": row["name"], "cancelled_before_effective": False,
            "remark": f"Legacy #{row['id']} · {row['shift_mode']} · {row['cycle_name']}",
            "created_at": historical_time(row["created_at"], basis), "updated_at": historical_time(row["updated_at"], basis),
        }
        old = conn.execute(select(version_table).where(version_table.c.version_code == code)).mappings().one_or_none()
        if old is not None:
            require_same(old, data)
        version_id = old["id"] if old is not None else write_row(conn, version_table, data, apply=apply)
        report["rules"]["already_imported" if old is not None else "mapped"] += 1
        for order, (key, label) in enumerate((("day", "白班"), ("middle", "中班"), ("night", "夜班"))):
            raw_start, raw_end = row[f"{key}_shift_start"], row[f"{key}_shift_end"]
            if key == "middle" and not raw_start and not raw_end:
                continue
            try:
                start, end = legacy_clock(raw_start), legacy_clock(raw_end)
                if not start or not end or start.tzinfo or end.tzinfo or start == end or start.microsecond or end.microsecond:
                    raise ValueError("Ambiguous legacy shift window")
            except ValueError:
                report["warnings"].append({"kind": "invalid_rule_time", "id": row["id"], "shift": key, "start": raw_start, "end": raw_end})
                continue
            slot = {
                "version_id": version_id, "shift_code": key, "shift_name": label, "start_time": start, "end_time": end,
                "end_day_offset": int(end < start), "enabled": True, "sort_order": order,
                "created_at": data["created_at"], "updated_at": data["updated_at"],
            }
            if old is not None:
                prior = conn.execute(select(shift_table).where(
                    shift_table.c.version_id == version_id, shift_table.c.shift_code == key,
                )).mappings().one()
                require_same(prior, slot)
            else:
                write_row(conn, shift_table, slot, apply=apply)
    if len(active_rules) > 1:
        report["warnings"].append({"kind": "multiple_active_legacy_rules", "ids": active_rules})

    for row in conn.execute(select(shifts).order_by(shifts.c.id)).mappings().all():
        report["records"]["input"] += 1
        data = {
            "legacy_shift_id": row["id"], "schedule_date": row["date"], "source": "legacy",
            "remark": row["remark"], "items": {}, "created_at": historical_time(row["created_at"], basis),
            "updated_at": None, "version_id": None,
        }
        old = conn.execute(select(record_table).where(record_table.c.legacy_shift_id == row["id"])).mappings().one_or_none()
        if old is not None:
            require_same(old, data)
        identifier = old["id"] if old is not None else write_row(conn, record_table, data, apply=apply)
        report["records"]["already_imported" if old is not None else "mapped"] += 1
        report["detail"].append({
            "kind": "record", "legacyId": row["id"], "recordId": identifier,
            "legacyTeamId": row["team_id"], "shiftTeams": "unproven",
            "shiftWindows": "unproven", "auditClockBasis": basis or "unproven",
        })
        for order, (key, label) in enumerate((("day", "白班"), ("night", "夜班"))):
            detail = {
                "scheduling_main_id": identifier, "shift_code": key, "shift_name": label,
                "leader": row[f"{key}_leader"], "members": row[f"{key}_members"], "sort_order": order,
                "team_id": None, "shift_id": None, "team_name": None, "starts_at": None, "ends_at": None, "items": {},
            }
            if old is not None:
                prior = conn.execute(select(assignment_table).where(
                    assignment_table.c.scheduling_main_id == identifier, assignment_table.c.shift_code == key,
                )).mappings().one()
                require_same(prior, detail)
            else:
                write_row(conn, assignment_table, detail, apply=apply)
            report["records"]["details_verified"] += 1
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--schema", required=True)
    parser.add_argument("--server-uuid", required=True)
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--apply", action="store_true", help="Default is a read-only rehearsal")
    parser.add_argument("--backup-reference", help="Reference to the verified backup when applying")
    parser.add_argument("--confirm", help="For apply, exact schema:server-uuid after draining legacy writers")
    parser.add_argument("--old-clock-basis", choices=("Asia/Shanghai", "UTC"), help="Leave absent if not proven")
    if len(sys.argv) == 1:
        parser.print_help()
        return 0
    args = parser.parse_args()
    if args.apply and (args.confirm != f"{args.schema}:{args.server_uuid}" or not args.backup_reference or args.report.exists()):
        parser.error("Apply requires exact target confirmation, verified backup reference and a new report path")
    if not args.report.parent.is_dir():
        parser.error("Report parent must already exist")
    if settings.primary_database != "mysql" or settings.TESTING:
        parser.error("Use an explicit non-TESTING MySQL connection")

    engine = create_engine(settings.SYNC_DATABASE_URL)
    start = monotonic()
    try:
        with engine.begin() as conn:
            server, schema = conn.execute(text("SELECT @@server_uuid, DATABASE()")).one()
            if server != args.server_uuid or schema != args.schema or schema.lower() in {"mysql", "sys", "information_schema", "performance_schema"}:
                raise ValueError("Connected database identity does not match")
            if args.apply and conn.scalar(text("SELECT GET_LOCK(:lock, 0)"), {"lock": LOCK}) != 1:
                raise ValueError("Another Scheduling backfill is running")
            log("scheduling_migration.started", mode="apply" if args.apply else "read_only", schema=schema)
            report = import_legacy(conn, apply=args.apply, basis=args.old_clock_basis)
            report.update(schema=schema, serverUuid=server, applied=args.apply, backupReference=args.backup_reference)
            with args.report.open("x", encoding="utf-8") as output:
                json.dump(report, output, default=str, ensure_ascii=False, indent=2)
        log("scheduling_migration.complete", schema=schema, duration_seconds=round(monotonic() - start, 3),
            teams=report["teams"], rules=report["rules"], records=report["records"], warnings=len(report["warnings"]))
        return 0
    except (ValueError, OSError) as exc:
        log("scheduling_migration.failed", error_type=type(exc).__name__, detail=str(exc))
        return 1
    except Exception as exc:
        log("scheduling_migration.failed", error_type=type(exc).__name__)
        return 1
    finally:
        engine.dispose()


if __name__ == "__main__":
    raise SystemExit(main())

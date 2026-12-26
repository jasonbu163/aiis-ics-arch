"""停写并核实备份后，移除空维保表及保养日志的空引用。

真实升级目标为 MySQL 8。SQLite 分支只服务历史 Operations 隔离夹具。
"""
import os
import re

from alembic import op
import sqlalchemy as sa

revision = "c716ab3d90ef"
down_revision = "f68a51bd2390"
branch_labels = None
depends_on = None

TYPES = "maintenance_type_definitions"
FIELDS = "maintenance_field_definitions"
ITEM = "maintenance"
LOG = "maintenance_logs"
REF = "maintenance_id"
INDEX = "ix_maintenance_logs_maintenance_id"
DEPENDENCY = re.compile(r"\b(?:maintenance|maintenance_logs|maintenance_id)\b", re.I)


def possible_dependency(definition, owner, schema):
    """保守拦截静态引用，包括按列位置写入。动态拼接和外部 SQL 仍须人工排查。"""
    if not definition:
        return True
    if owner.casefold() == schema.casefold():
        return bool(DEPENDENCY.search(definition))
    # 外库同名表不构成本库依赖。限定符与句点之间允许注释、换行和标识符引号。
    gap = r"(?:\s|/\*.*?\*/|(?:--[ \t]|#)[^\n]*\n)*"
    database = re.escape(schema)
    quoted = re.escape(schema.replace("`", "``"))
    qualifier = rf'(?:(?<!\w){database}|`{quoted}`|"{database}")'
    return bool(re.search(rf'{qualifier}{gap}\.{gap}[`"]?{DEPENDENCY.pattern}', definition, re.I | re.S))


def item_columns():
    now = sa.text("now()") if op.get_bind().dialect.name == "mysql" else sa.func.now()
    return [
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("code", sa.String(50)),
        sa.Column("maintenance_type", sa.String(50)),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("location", sa.String(100)),
        sa.Column("manufacturer", sa.String(100)),
        sa.Column("model", sa.String(100)),
        sa.Column("purchase_date", sa.Date),
        sa.Column("remark", sa.String(500)),
        sa.Column("created_at", sa.DateTime, nullable=False, server_default=now),
        sa.Column("updated_at", sa.DateTime, nullable=False, server_default=now),
    ]


def dependencies(db):
    if db.dialect.name == "sqlite":
        for table in db.exec_driver_sql("SELECT name FROM main.sqlite_schema WHERE type='table'").scalars():
            identifier = db.dialect.identifier_preparer.quote_identifier(table)
            for _, _, parent, _, target, *_ in db.exec_driver_sql(f"PRAGMA main.foreign_key_list({identifier})"):
                if (table in {ITEM, LOG, TYPES, FIELDS} or parent.lower() == ITEM
                        or parent.lower() == LOG and (target or "").lower() == REF):
                    raise RuntimeError(f"Unexpected foreign key in {table}")
        objects = db.exec_driver_sql(
            "SELECT name, sql FROM main.sqlite_schema WHERE type IN ('view','trigger') "
            "UNION ALL SELECT name, sql FROM temp.sqlite_schema WHERE type IN ('view','trigger')"
        )
    elif db.dialect.name == "mysql":
        # 元数据会按账号权限裁剪。无法完整查看跨库依赖时禁止破坏性操作。
        schema, server = db.exec_driver_sql("SELECT DATABASE(), @@server_uuid").one()
        if (not schema or schema.lower() in {"mysql", "sys", "information_schema", "performance_schema"}
                or schema != os.getenv("MAINT_RETIRE_EXPECTED_SCHEMA")
                or not server or server != os.getenv("MAINT_RETIRE_EXPECTED_SERVER_UUID")):
            raise RuntimeError("Maintenance migration target mismatch")
        global_rights, local_rights = set(), set()
        for grant in db.exec_driver_sql("SHOW GRANTS").scalars():
            if grant.startswith("REVOKE "):
                raise RuntimeError("Partial privilege restrictions require manual review")
            if not grant.startswith("GRANT ") or " ON " not in grant:
                continue
            privileges, target = grant.removeprefix("GRANT ").split(" ON ", 1)
            scope = target.split(" TO ", 1)[0].replace("`", "").replace(r"\_", "_")
            if scope == "*.*":
                global_rights.update(privileges.split(", "))
            elif scope == f"{schema}.*":
                local_rights.update(privileges.split(", "))
        if "ALL PRIVILEGES" not in global_rights:
            # 仅在核验过的同连接空库首装中使用单库权限。
            audit_rights = local_rights if getattr(db, "info", {}).get("pw_empty_bootstrap") == (schema, server) else global_rights
            if not {"SELECT", "SHOW VIEW", "TRIGGER", "EVENT"} <= audit_rights:
                raise RuntimeError("Insufficient privileges for cross-schema dependency audit")
            if "ALL PRIVILEGES" not in local_rights and not {
                "ALTER", "DROP", "INDEX", "CREATE", "INSERT", "UPDATE"
            } <= local_rights | global_rights:
                raise RuntimeError("Insufficient target schema privileges")
        if db.exec_driver_sql("SELECT @@session.time_zone").scalar() != "+08:00":
            raise RuntimeError("Unexpected session time zone")
        fk = db.exec_driver_sql(
            "SELECT TABLE_NAME, CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE "
            "WHERE REFERENCED_TABLE_SCHEMA=DATABASE() AND (REFERENCED_TABLE_NAME='maintenance' OR "
            "(REFERENCED_TABLE_NAME='maintenance_logs' AND REFERENCED_COLUMN_NAME='maintenance_id')) LIMIT 1"
        ).first()
        if fk:
            raise RuntimeError(f"Unexpected foreign key {fk}")
        # 分开读取，避免不同系统视图的字符集、排序规则冲突。
        for query in (
            "SELECT TABLE_SCHEMA, TABLE_NAME, VIEW_DEFINITION FROM information_schema.VIEWS",
            "SELECT TRIGGER_SCHEMA, TRIGGER_NAME, CONCAT(EVENT_OBJECT_TABLE,' ',ACTION_STATEMENT) "
            "FROM information_schema.TRIGGERS",
            "SELECT ROUTINE_SCHEMA, ROUTINE_NAME, ROUTINE_DEFINITION FROM information_schema.ROUTINES",
            "SELECT EVENT_SCHEMA, EVENT_NAME, EVENT_DEFINITION FROM information_schema.EVENTS",
        ):
            for owner, name, definition in db.exec_driver_sql(query):
                if possible_dependency(definition, owner, schema):
                    raise RuntimeError(f"Unverified dependency {owner}.{name}")
        return
    else:
        raise RuntimeError("Unsupported maintenance migration dialect")
    for name, definition in objects:
        if not definition or DEPENDENCY.search(definition):
            raise RuntimeError(f"Unverified dependency {name}")


def check_sqlite(db, table, expected, indexes):
    """读取原生元数据，覆盖反射会跳过的表达式、隐式唯一键和部分索引。"""
    sql = db.exec_driver_sql
    columns = {name: (kind.lower(), not required, default, pk, hidden)
               for _, name, kind, required, default, pk, hidden in sql(f"PRAGMA main.table_xinfo({table})")}
    if columns != expected:
        raise RuntimeError(f"Unexpected columns in {table}")
    ddl = sql("SELECT sql FROM main.sqlite_schema WHERE type='table' AND name=?", (table,)).scalar_one()
    # 列上额外的 COLLATE 即使不参与索引也会改变筛选语义。
    if (len(re.findall(r"\bCOLLATE\b", ddl, re.I)) != int(table == TYPES)
            or re.search(r"\b(CHECK|AUTOINCREMENT|WITHOUT|STRICT|CONFLICT)\b", ddl, re.I)):
        raise RuntimeError(f"Unexpected constraints in {table}")
    actual = {}
    for _, name, unique, origin, partial in sql(f"PRAGMA main.index_list({table})"):
        if partial or name not in indexes:
            raise RuntimeError(f"Unexpected index {name} on {table}")
        # 索引名已由固定清单核对。仅 key=1 的行属于键，后缀 rowid 不参与比较。
        keys = [(key, desc, coll) for _, _, key, desc, coll, used in sql(
            f"PRAGMA main.index_xinfo('{name}')") if used]
        actual[name] = (bool(unique), origin, keys)
    if actual != indexes:
        raise RuntimeError(f"Unexpected indexes in {table}")


def check_mysql(db, table, expected, indexes):
    """按 MySQL 8.4 存储定义比对，保留隐式默认值与显式默认值的差异。"""
    rows = db.execute(sa.text(
        "SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLLATION_NAME, EXTRA "
        "FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=:table"
    ), {"table": table})
    actual = {}
    for name, kind, nullable, default, collation, extra in rows:
        if name in ("created_at", "updated_at") and default in ("CURRENT_TIMESTAMP()", "now()"):
            default = "CURRENT_TIMESTAMP"
        actual[name] = (kind.lower(), nullable == "YES", default, extra.lower())
        if (name == "code" and table == TYPES and collation != "ascii_general_ci"
                or name == "field_key" and collation != "utf8mb4_bin"):
            raise RuntimeError(f"Unexpected collation in {table}.{name}")
    if actual != expected:
        raise RuntimeError(f"Unexpected columns in {table}")
    # 8.4 中 DROP DEFAULT 与 DEFAULT NULL 的 COLUMN_DEFAULT 都为 None，
    # 但前者省略字段写入会报 1364。按原表 DDL 逐列核对显式 NULL。
    ddl = db.exec_driver_sql(f"SHOW CREATE TABLE `{table}`").one()[1]
    null_defaults = set(re.findall(r'(?im)^\s*[`"]?(\w+)[`"]?\s+[^\n,]+?\bDEFAULT NULL\b', ddl))
    if null_defaults != {key for key, (_, nullable, _, _) in expected.items() if nullable}:
        raise RuntimeError(f"Unexpected NULL defaults in {table}")
    rows = db.execute(sa.text(
        "SELECT INDEX_NAME, NON_UNIQUE, COLUMN_NAME, COLLATION, EXPRESSION, SUB_PART, IS_VISIBLE, INDEX_TYPE "
        "FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=:table "
        "ORDER BY INDEX_NAME, SEQ_IN_INDEX"
    ), {"table": table})
    actual = {}
    for name, non_unique, key, order, expr, prefix, visible, kind in rows:
        if expr is not None or prefix is not None or visible != "YES" or kind != "BTREE" or order != "A":
            raise RuntimeError(f"Unexpected index definition in {table}.{name}")
        actual.setdefault(name, (not non_unique, []))[1].append(key)
    if actual != indexes:
        raise RuntimeError(f"Unexpected indexes in {table}")
    if db.execute(sa.text(
        "SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA=DATABASE() "
        "AND TABLE_NAME=:table AND CONSTRAINT_TYPE IN ('FOREIGN KEY','CHECK')"
    ), {"table": table}).first():
        raise RuntimeError(f"Unexpected constraint in {table}")


def check_layout(db, previous):
    """冻结 005 前序定义。SQLite 原日志来自历史测试夹具，MySQL 来自 d2f4a6b8c0e2。"""
    sqlite = db.dialect.name == "sqlite"
    number, flag = ("integer", "boolean") if sqlite else ("int", "tinyint(1)")
    layouts = {
        TYPES: {
            "record_type": "varchar(32)", "code": "varchar(50)", "label_zh": "varchar(100)",
            "label_en": "varchar(100)", "sort_order": number, "enabled": flag, "remark": "varchar(500)",
        },
        FIELDS: {
            "id": number, "record_type": "varchar(32)", "field_key": "varchar(64)", "label_zh": "varchar(120)",
            "label_en": "varchar(120)", "value_type": "varchar(16)", "enabled": flag, "required": flag,
            "show_in_list": flag, "sort_order": number, "editable_on_web": flag, "writable_via_api": flag,
        },
        LOG: {
            "id": number, "last_date": "date", "next_date": "date", "cycle_days": number,
            "created_at": "datetime", "updated_at": "datetime", "source": "varchar(64)", "custom_values": "json",
            "line_code": "varchar(64)", "task_no": "varchar(50)", "equipment_code": "varchar(64)",
            **{key: "text" if sqlite else f"varchar({size})" for key, size in (
                ("maintenance_type", 50), ("content", 500), ("status", 20), ("operator", 100), ("remark", 500))},
        },
    }
    if previous:
        layouts[LOG][REF] = number
        layouts[ITEM] = {c.name: str(c.type).lower() if c.name != "id" else number for c in item_columns()}
    for table, layout in layouts.items():
        pk = ["record_type", "code"] if table == TYPES else ["id"]
        if table in (TYPES, FIELDS):
            required = set(layout) - {"remark"}
        elif table == LOG and sqlite:
            required = {"status"}
        else:
            required = {"id", "status", "created_at", "updated_at"}
            if table == ITEM:
                required.add("name")
        defaults = {}
        if table == TYPES:
            defaults = {"sort_order": "'0'", "enabled": "'1'"} if sqlite else {"sort_order": "0", "enabled": "1"}
        elif table == ITEM or table == LOG and not sqlite:
            defaults = {"created_at": "CURRENT_TIMESTAMP", "updated_at": "CURRENT_TIMESTAMP"}
        keys = {ITEM: ["id", "code"], LOG: ["id", "equipment_code", "line_code", "task_no"],
                FIELDS: ["id"], TYPES: []}[table]
        if table == LOG and previous:
            keys.append(REF)
        indexes = {f"ix_{table}_{key}": (key == "code", [key]) for key in keys}
        if sqlite:
            expected = {k: (kind, k not in required, defaults.get(k), pk.index(k) + 1 if k in pk else 0, 0)
                        for k, kind in layout.items()}
            native = {name: (unique, "c", [(cols[0], 0, "BINARY")]) for name, (unique, cols) in indexes.items()}
            if table in (TYPES, FIELDS):
                second = ("code", 0, "NOCASE") if table == TYPES else ("field_key", 0, "BINARY")
                native[f"sqlite_autoindex_{table}_1"] = (
                    True, "pk" if table == TYPES else "u", [("record_type", 0, "BINARY"), second])
            check_sqlite(db, table, expected, native)
        else:
            expected = {k: (kind, k not in required, defaults.get(k),
                            "auto_increment" if k == "id" else "default_generated" if kind == "datetime" else "")
                        for k, kind in layout.items()}
            indexes["PRIMARY"] = (True, pk)
            if table == FIELDS:
                indexes["uq_maintenance_field_key"] = (True, ["record_type", "field_key"])
            check_mysql(db, table, expected, indexes)


def check(db, previous):
    sql = db.exec_driver_sql
    targets = {ITEM, LOG, TYPES, FIELDS, "alembic_version"}
    if db.dialect.name == "sqlite":
        schema = "main"
        shadow = {name.lower() for name in sql("SELECT name FROM temp.sqlite_schema").scalars()}
        if shadow & (targets | {INDEX, "ix_maintenance_id", "ix_maintenance_code"}):
            raise RuntimeError("Temporary objects shadow maintenance targets")
        if bool(sql("SELECT 1 FROM main.sqlite_schema WHERE lower(name)='maintenance'").first()) != previous:
            raise RuntimeError("Unexpected maintenance table")
    elif db.dialect.name == "mysql":
        schema = sql("SELECT DATABASE()").scalar_one()
        # MySQL 临时表即使显式限定库名也会遮蔽正式表，information_schema 不会显示临时表。
        for table in targets:
            try:
                ddl = sql(f"SHOW CREATE TABLE `{table}`").one()[1]
            except sa.exc.DBAPIError as exc:
                if table == ITEM and not previous and exc.orig.args[0] == 1146:
                    continue
                raise
            if not ddl.startswith("CREATE TABLE ") or table == ITEM and not previous:
                raise RuntimeError(f"Unexpected target {table}")
    else:
        raise RuntimeError("Unsupported maintenance migration dialect")
    prefix = db.dialect.identifier_preparer.quote(schema) + "."
    expected = down_revision if previous else revision
    versions = sql(f"SELECT version_num FROM {prefix}alembic_version").scalars().all()
    if versions != [expected]:
        raise RuntimeError(f"Unexpected revision {versions}, expected {expected}")
    check_layout(db, previous)
    dependencies(db)
    return schema


def upgrade():
    db = op.get_bind()
    schema = check(db, True)
    prefix = db.dialect.identifier_preparer.quote(schema) + "."
    items, refs = (db.exec_driver_sql(f"SELECT COUNT(*), MIN(id) FROM {prefix}{source}").one() for source in
                   ("maintenance", "maintenance_logs WHERE maintenance_id IS NOT NULL"))
    if items[0] or refs[0]:
        raise RuntimeError(f"{down_revision} count/sample ID: maintenance={items}, referenced logs={refs}")
    op.drop_index(INDEX, table_name=LOG, schema=schema)
    op.drop_column(LOG, REF, schema=schema)
    op.drop_table(ITEM, schema=schema)


def downgrade():
    db = op.get_bind()
    schema = check(db, False)
    op.create_table(ITEM, *item_columns(), schema=schema)
    op.create_index("ix_maintenance_code", ITEM, ["code"], unique=True, schema=schema)
    op.create_index("ix_maintenance_id", ITEM, ["id"], schema=schema)
    op.add_column(LOG, sa.Column(REF, sa.Integer, nullable=True), schema=schema)
    op.create_index(INDEX, LOG, [REF], schema=schema)

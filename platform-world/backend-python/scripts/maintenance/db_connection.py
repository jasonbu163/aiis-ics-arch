"""仅供显式维护进程的目标、握手与直接授权检查。"""
from dataclasses import dataclass, field
from importlib.metadata import version
from ipaddress import ip_address
import os
from pathlib import Path
import re
import ssl

from dotenv import dotenv_values
from pymysql import Connection
from pymysql.constants import CLIENT
from sqlalchemy import create_engine
from sqlalchemy.pool import NullPool

from common.mysql_compat import mysql_supported

loading_models = False
ROOT = Path(__file__).resolve().parents[2]
KEYS = ("MYSQL_HOST", "MYSQL_PORT", "MYSQL_DATABASE", "MYSQL_USER", "MYSQL_PASSWORD")
INIT = set("SELECT TRIGGER EVENT CREATE DROP ALTER INDEX REFERENCES INSERT UPDATE DELETE".split()) | {
    "SHOW VIEW", "LOCK TABLES",
}
UPGRADE = {"SELECT", "CREATE", "INSERT", "ALTER", "TRIGGER"}


class Blocked(Exception):
    """仅接受可公开的原因，驱动异常另行脱敏。"""


def require(condition, message):
    if not condition:
        raise Blocked(message)


@dataclass(frozen=True)
class Target:
    host: str
    port: int
    database: str
    user: str
    password: str = field(repr=False)

    def __post_init__(self):
        require(re.fullmatch(r"[A-Za-z0-9.:-]+", self.host) and 0 < self.port <= 65535
                and re.fullmatch(r"[A-Za-z0-9_]{1,48}", self.database)
                and self.database.lower() not in {"mysql", "sys", "information_schema", "performance_schema"}
                and re.fullmatch(r"[A-Za-z0-9_.-]{1,32}", self.user)
                and self.user.lower() != "root" and self.password.strip(), "invalid MySQL target/account")

    @property
    def remote(self):
        try:
            return not ip_address(self.host).is_loopback
        except ValueError:
            return self.host.lower() != "localhost"


def load_target():
    overrides = [key for key in KEYS if key in os.environ]
    values = {} if len(overrides) == 5 else dotenv_values(ROOT / ".env", interpolate=False)
    for source in (values, os.environ):
        require(str(source.get("TESTING", "false")).lower() in {"false", "0", "no", "off"}
                and str(source.get("MYSQL_ENABLED", "true")).lower() in {"true", "1", "yes", "on"}
                and all(str(source.get(key, "mysql")).lower() == "mysql"
                        for key in ("PRIMARY_DATABASE", "DATABASE_TYPE")), "testing/non-MySQL disabled")
        for key, value in source.items():
            if key.startswith(("ADMIN_BOOTSTRAP_", "OPERATOR_BOOTSTRAP_", "SUPERVISOR_BOOTSTRAP_")):
                require(not value or (key.endswith(("_ENABLED", "_RESET_PASSWORD"))
                        and value.lower() in {"0", "false", "off", "no"}), "remove inherited bootstrap settings")
            if (key.startswith(("PW_EXPECTED_", "TASK_CUTOVER_", "TASK_R2_"))
                    or key in {"PW_OPERATION_ID", "PW_WRITES_PAUSED", "ACQ_FACTS_OPERATION_ID",
                               "ACQ_REGISTRY_R3_EMPTY_CONFIRMED", "ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE"}
                    or (key.startswith(("ACQ_", "OBS_", "MAINT_RETIRE_", "QUALITY_", "ENERGY_"))
                        and ("_RECOVERY_" in key or "_EXPECTED_" in key
                             or key.endswith(("_WINDOW_CONFIRMED", "_WRITE_WINDOW"))))):
                raise Blocked("remove legacy migration inputs")
    require(all(os.environ[key] for key in overrides), "empty process input")
    if len(overrides) < 5:
        changed = [key for key in KEYS[:3] if key in overrides and os.environ[key] != values.get(key)]
        if changed:
            require(input("Before connecting, verify the same site and account for overrides "
                          + ", ".join(changed) + ". Type SAME-SITE: ") == "SAME-SITE",
                    "cross-site configuration")
        if "MYSQL_USER" in overrides and os.environ["MYSQL_USER"] != values.get("MYSQL_USER"):
            require("MYSQL_PASSWORD" in overrides, "provide both account and password")
    values.update({key: os.environ[key] for key in overrides})
    require(all(values.get(key) for key in KEYS), "missing or empty MYSQL input")
    require(values["MYSQL_DATABASE"] != os.environ.get("TEST_MYSQL_DATABASE",
            values.get("TEST_MYSQL_DATABASE", "aiis_ics_architecture_test")), "test database")
    require(values["MYSQL_PORT"].isascii() and values["MYSQL_PORT"].isdigit(), "invalid port")
    return Target(values["MYSQL_HOST"], int(values["MYSQL_PORT"]), values["MYSQL_DATABASE"],
                  values["MYSQL_USER"], values["MYSQL_PASSWORD"]), overrides


class VerifiedConnection(Connection):
    """锁定 PyMySQL 1.1.2 会在没有 CLIENT.SSL 时跳过 TLS，须先拒绝。"""
    def _request_authentication(self):
        require(self.ssl and self.server_capabilities & CLIENT.SSL, "TLS unavailable before authentication")
        super()._request_authentication()


def connect(target):
    driver = Connection
    context = None
    if target.remote:
        require(version("pymysql") == "1.1.2", "verify locked PyMySQL version")
        require(not os.environ.get("SSLKEYLOGFILE"), "disable TLS key logging")
        context = ssl.create_default_context()
        context.hostname_checks_common_name = False
        driver = VerifiedConnection
    raw = driver(host=target.host, port=target.port, database=target.database,
                 user=target.user, password=target.password.encode(), charset="utf8mb4",
                 ssl=context, init_command="SET SESSION time_zone = '+08:00'")
    try:
        if target.remote:
            with raw.cursor() as cursor:
                cursor.execute("SHOW SESSION STATUS LIKE 'Ssl_cipher'")
                require(cursor.fetchone()[1], "unencrypted session")
        return raw
    except BaseException:
        raw.close()
        raise


def engine_for(target):
    # NullPool 每次 checkout 只允许一次握手，连接失效后禁止自动重连。
    opened = False

    def once():
        nonlocal opened
        require(not opened, "connection lost; do not retry")
        opened = True
        return connect(target)

    return create_engine("mysql+pymysql://", creator=once, poolclass=NullPool, hide_parameters=True)


def identity(conn, target):
    row = tuple(conn.exec_driver_sql(
        "SELECT DATABASE(), CURRENT_USER(), @@port, VERSION(), CONNECTION_ID(), "
        "TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()), CURRENT_ROLE(), "
        "(@@log_bin=0 OR @@log_bin_trust_function_creators=1), @@partial_revokes, USER()"
    ).one())
    require(row[0] == target.database and row[1].split("@")[0] == target.user
            and row[9].split("@")[0] == target.user and mysql_supported(row[3])
            and 0 < row[2] <= 65535 and row[5] == 28800, "identity/version/timezone mismatch")
    return row


def permissions(conn, row, action):
    database, account = row[:2]
    require(row[6] == "NONE" and not row[8], "use direct grants without partial revokes")
    user, host = account.split("@")
    require(re.fullmatch(r"[A-Za-z0-9.:-]+", host) and host not in {"0.0.0.0", "::"},
            "use a source-restricted account")
    local = set()
    historical = set()
    tables = {}
    for grant in conn.exec_driver_sql("SHOW GRANTS").scalars():
        match = re.fullmatch(r"GRANT\s+([A-Z,\s]+?)\s+ON\s+(\S+)\s+TO\s+`([^`]+)`@`([^`]+)`", grant)
        require(match and match.groups()[2:] == (user, host), "ambiguous grants, role or grant option")
        rights = {" ".join(item.split()) for item in match[1].split(",")}
        if match[2] == "*.*":
            require(rights == {"USAGE"}, "global rights")
            continue
        if match[2] == "`" + database.replace("_", r"\_") + "`.*":
            local.update(rights)
            # c716 直接拆原文。规范化后的授权可用，不代表历史脚本能读到同一作用域。
            if grant.startswith("GRANT ") and " ON " in grant:
                privileges, target = grant.removeprefix("GRANT ").split(" ON ", 1)
                scope = target.split(" TO ", 1)[0].replace("`", "").replace(r"\_", "_")
                if scope == f"{database}.*":
                    historical.update(privileges.split(", "))
        else:
            table = re.fullmatch(r"`([a-zA-Z0-9_]+)`\.`([a-zA-Z0-9_]+)`", match[2])
            require(table and table[1] == database, "cross-schema or wildcard grant")
            tables.setdefault(table[2], set()).update(rights)
    if action == "bootstrap-users":
        require(all(group <= {"SELECT", "INSERT", "UPDATE", "DELETE"} for group in [local, *tables.values()]),
                "use a non-DDL application or bootstrap account")
        require({"SELECT", "INSERT"} <= local | tables.get("users", set()), "users needs SELECT, INSERT")
        require("SELECT" in local | tables.get("alembic_version", set()),
                "alembic_version needs SELECT to verify completed schema")
        return
    if "ALL PRIVILEGES" in local:
        local.update(INIT)
    if action == "init":
        require(row[7], "check binlog trigger policy")
        require(INIT <= local, "schema missing " + ", ".join(sorted(INIT - local)))
        require({"SELECT", "SHOW VIEW", "TRIGGER", "EVENT"} <= historical
                and ("ALL PRIVILEGES" in historical or
                     {"ALTER", "DROP", "INDEX", "CREATE", "INSERT", "UPDATE"} <= historical),
                "c716ab3d90ef needs explicit historical grants; ask DBA")
    else:
        from app.plc_facts.crud.sync_v2_maintenance import _LAYOUT

        required = {name: {"SELECT"} for name in _LAYOUT}
        required["acq_plc_facts_history"] = UPGRADE
        required["alembic_version"] = {"SELECT", "UPDATE"}
        for table, needed in required.items():
            missing = needed - local - tables.get(table, set())
            require(not missing, table + " missing " + ", ".join(sorted(missing)))

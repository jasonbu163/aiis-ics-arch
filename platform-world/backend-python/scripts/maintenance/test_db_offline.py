"""定向模拟维护及注册调用链。独立 unittest，不导入 tests/conftest 或真实配置。"""
import asyncio
from contextlib import redirect_stdout
from datetime import datetime
from io import StringIO
import os
from pathlib import Path
import runpy
import ssl
import sys
from tempfile import TemporaryDirectory
from types import SimpleNamespace as NS
import unittest
from unittest.mock import AsyncMock, MagicMock, Mock, patch

from scripts.maintenance import db, db_connection as wire, bootstrap_or_migrate_schema as legacy

ENV = dict(zip(wire.KEYS, ("db.example", "3307", "pw_ics", "maint", "not-a-real-secret")))
USER = "`maint`@`localhost`"
SCOPE = r"`pw\_ics`.*"
UUID = "12345678-1234-1234-1234-123456789abc"
CONFIRM = "YES"
DIRECT = ", ".join(sorted(wire.INIT, reverse=True))
LOCAL = db.ROOT.parents[1] / ".local/ARCH-PW-036/dev"


class Rows(list):
    def scalars(self):
        return self

    def all(self):
        return list(self)

    def scalar_one(self):
        value, = self
        return value

    one = scalar_one

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass


class Database:
    def __init__(self, revision, rights=DIRECT):
        self.revision = revision
        self.rights = rights
        self.sql, self.done, self.info = [], [], {}
        self.version, self.lock = "8.4.6", 1
        self.extension = revision == db.HEAD
        self.extra, self.fail = [], ""
        self.scope = SCOPE
        self.tables = ["alembic_version"] if revision else []
        self.commit, self.rollback = Mock(), Mock()

    def scalar(self, stmt, params):
        self.sql.append(str(stmt))
        assert params["name"] == "pw-init:pw_ics"
        return self.lock if "GET_LOCK" in str(stmt) else 1

    def exec_driver_sql(self, sql, **kwargs):
        self.sql.append(sql)
        if sql.startswith("SELECT DATABASE()"):
            return Rows([("pw_ics", "maint@localhost", 3306, self.version, 100, 28800, "NONE", 1, 0,
                          "maint@source")])
        if sql == "SHOW GRANTS":
            return Rows([f"GRANT {self.rights} ON {self.scope} TO {USER}", f"GRANT USAGE ON *.* TO {USER}",
                         *self.extra])
        if "information_schema.TABLES" in sql:
            return Rows(self.tables)
        if "information_schema.COLUMNS" in sql:
            return Rows([("varchar(16)", "YES", "ascii_bin", None, "")] if self.extension else [])
        if "version_num" in sql:
            return Rows([self.revision])
        if "COUNT(*)" in sql:
            return Rows([0])
        if "server_uuid" in sql:
            return Rows([UUID])
        if "content_hash" in sql:
            return Rows([(2, b"source", b"sample", b"hash")])
        raise AssertionError(sql)

    def apply(self, config, step):
        assert config.attributes["connection"] is self
        assert config.attributes["plc_facts_maintenance"] == dict(
            database="pw_ics", server_uuid=UUID, writes_paused=True)
        if self.info:
            assert config.cmd_opts.x[-1].endswith(UUID)
            assert os.environ["TASK_R2_HISTORY_TIME_VERIFIED"] == "Asia/Shanghai"
            assert self.info["pw_empty_bootstrap"] == ("pw_ics", UUID)
        else:
            assert "TASK_R2_HISTORY_TIME_VERIFIED" not in os.environ and config.cmd_opts is None
        if self.fail == step:
            raise ValueError(ENV["MYSQL_PASSWORD"])
        self.done.append(step)
        self.revision, self.extension = step, step == db.HEAD


class Maintenance(unittest.TestCase):
    def setUp(self):
        LOCAL.mkdir(parents=True, exist_ok=True)
        self.temp = self.enterContext(TemporaryDirectory(dir=LOCAL))
        self.enterContext(patch("tempfile.tempdir", self.temp))
        self.enterContext(patch.dict(os.environ, ENV, clear=True))
        self.enterContext(patch.object(wire, "dotenv_values", side_effect=AssertionError("unexpected .env")))
        self.enterContext(patch("socket.create_connection", side_effect=AssertionError("network")))
        self.enterContext(patch("pydantic_settings.sources.DotEnvSettingsSource._read_env_files",
                                side_effect=AssertionError("runtime dotenv")))

    def registration(self, server=UUID):
        path = Path(self.temp) / "identity.txt"
        path.write_text(f"pw_ics {server} source sha256:" + "0" * 64)
        return str(path)

    def invoke(self, action, fake, answers=(), code=0, password=UUID):
        engine = MagicMock()
        engine.connect.return_value.__enter__.return_value = fake
        with patch.object(db, "engine_for", return_value=engine), patch("builtins.input", side_effect=answers), \
             patch.object(legacy.command, "upgrade", side_effect=fake.apply), \
             patch.object(db, "secret", return_value=password), redirect_stdout(StringIO()) as output:
            result = db.main([action])
        summary = output.getvalue()
        self.assertNotIn(ENV["MYSQL_PASSWORD"], summary)
        self.assertEqual(result, code, summary)
        self.assertFalse(fake.info)
        self.assertNotIn("TASK_R2_HISTORY_TIME_VERIFIED", os.environ)
        if action != "init" and not fake.done and not fake.fail and "instance mismatch" not in summary:
            self.assertNotIn("server_uuid", str(fake.sql))
        return summary

    def test_entry_and_inputs(self):
        with patch.object(db, "load_target", side_effect=AssertionError), redirect_stdout(StringIO()):
            for args, code in [([], 0), (["help"], 0), (["bad"], 2)]:
                self.assertEqual(db.main(args), code)
        for key, value in [("TESTING", "1"), ("MYSQL_HOST", ""), ("DATABASE_TYPE", "sqlite"),
                           ("ADMIN_BOOTSTRAP_RESET_PASSWORD", "true"), ("MYSQL_USER", "root"),
                           ("ACQ_FACTS_RECOVERY_STAGE", "x"), ("MYSQL_DATABASE", "sys")]:
            with patch.dict(os.environ, {key: value}), self.assertRaises(wire.Blocked):
                wire.load_target()
        with patch.dict(os.environ, {"MYSQL_HOST": "other"}, clear=True), \
             patch.object(wire, "dotenv_values", return_value=dict(ENV)), patch("builtins.input", return_value=""):
            with self.assertRaises(wire.Blocked):
                wire.load_target()
        for label, name in [("status", "status"), ("init-db", "init"), ("upgrade-db", "upgrade")]:
            with patch.object(sys, "argv", ["main.py", "--maintenance", label]), \
                 patch.object(db, "run") as run, redirect_stdout(StringIO()), self.assertRaises(SystemExit):
                runpy.run_path("main.py", run_name="__main__")
            self.assertEqual(run.call_args.args[0], name)

    def test_status_and_noop(self):
        for current, rights, expected in [(None, DIRECT, "unknown"), (None, DIRECT + ", EXECUTE", "empty"),
                                          (db.HEAD, "SELECT", "at_target"),
                                          (db.PREVIOUS, "SELECT", "upgrade_candidate")]:
            fake = Database(current, rights)
            self.assertIn(expected, self.invoke("status", fake, [CONFIRM]))
            self.assertNotIn("GET_LOCK", str(fake.sql))
        fake = Database(None)
        fake.tables = ["users"]
        self.assertIn('"status": "unsupported"', self.invoke("status", fake, [CONFIRM]))
        fake.scope, fake.rights = "`pw_ics`.`users`", "SELECT"
        self.assertIn('"status": "unknown"', self.invoke("status", fake, [CONFIRM]))
        self.assertNotIn("GET_LOCK", str(fake.sql))
        fake = Database(db.HEAD, "SELECT")
        fake.version = "8.0.45"
        self.assertIn("no_change", self.invoke("upgrade", fake, ["", CONFIRM]))
        self.assertFalse(fake.done)
        self.invoke("status", fake, [CONFIRM[:-1] + "7"], 2)
        fake.extension = False
        self.invoke("upgrade", fake, [""], 2)

    def test_init_and_stop(self):
        fake = Database(None, DIRECT + ", EXECUTE")
        answers = ["", CONFIRM + " " + self.registration()]
        output = self.invoke("init", fake, answers)
        self.assertEqual(fake.done, db.CHAIN)
        self.assertIn("DEFINER", output)
        fake = Database(None)
        fake.fail = db.CHAIN[1]
        self.assertIn(db.CHAIN[0], self.invoke("init", fake, answers, 2))
        self.assertEqual(fake.done, db.CHAIN[:1])
        self.assertIn("RELEASE_LOCK", str(fake.sql))
        self.invoke("init", Database(db.PREVIOUS), [""], 2)
        self.invoke("init", Database("unconfirmed"), [""], 2)
        fake = Database(None)
        fake.lock = 0
        self.invoke("init", fake, answers, 2)
        self.assertNotIn("server_uuid", str(fake.sql))
        with patch.object(db, "evidence", side_effect=OSError):
            fake = Database(None)
            self.invoke("init", fake, answers, 2)
            self.assertFalse(fake.done)

    def test_upgrade(self):
        answers = ["", CONFIRM + " " + self.registration()]
        fake = Database(db.PREVIOUS)
        self.invoke("upgrade", fake, answers)
        self.assertEqual(fake.done, [db.HEAD])
        for wrong in ("other", db.CHAIN[0], None, "ambiguous", "unconfirmed"):
            self.invoke("upgrade", Database(wrong), [""], 2)
        fake = Database(db.PREVIOUS)
        self.invoke("upgrade", fake, ["", ""], 2)
        self.invoke("upgrade", fake, ["", CONFIRM + " " + self.registration(UUID[:-1] + "d")], 2)
        self.assertNotIn("content_hash", str(fake.sql))
        self.assertFalse(fake.done)
        fake.extension = True
        self.invoke("upgrade", Database(db.PREVIOUS, "SELECT"), [""], 2)
        fake = Database(db.PREVIOUS)
        fake.extension = True
        self.invoke("upgrade", fake, [""], 2)
        fake.extension, fake.version = False, "8.0.45"
        self.invoke("upgrade", fake, [""], 2)

    def test_platform_boundary(self):
        with patch.object(sys, "platform", "win32"):
            self.assertIn("Mac/Linux", self.invoke("init", Database(None), [], 2))
            self.invoke("status", Database(db.HEAD), [CONFIRM])
            self.invoke("upgrade", Database(db.PREVIOUS), ["", CONFIRM + " NO-REGISTRATION"])

    def test_grants(self):
        fake = Database(None)
        row = wire.identity(fake, wire.load_target()[0])
        for grant in [f"GRANT ALL PRIVILEGES ON *.* TO {USER}", f"GRANT SELECT ON `pw_ics`.* TO {USER}",
                      f"GRANT SELECT ON {SCOPE} TO {USER} WITH GRANT OPTION",
                      f"GRANT SELECT ON `other`.* TO {USER}", f"GRANT `role` TO {USER}",
                      f"GRANT SELECT ON {SCOPE} TO `other`@`localhost`"]:
            fake.extra = [grant]
            with self.assertRaises(wire.Blocked):
                wire.permissions(fake, row, "init")
        fake = Database(None)
        fake.scope = " " + SCOPE
        self.assertIn("c716ab3d90ef", self.invoke("init", fake, [""], 2))
        self.assertFalse(fake.done)
        self.assertNotIn("server_uuid", str(fake.sql))
        fake.dialect = NS(name="mysql")
        fake.info["pw_empty_bootstrap"] = ("pw_ics", UUID)
        execute = fake.exec_driver_sql
        with patch.dict(os.environ, MAINT_RETIRE_EXPECTED_SCHEMA="pw_ics",
                        MAINT_RETIRE_EXPECTED_SERVER_UUID=UUID), patch.object(fake, "exec_driver_sql",
                        side_effect=lambda sql: Rows([("pw_ics", UUID)]) if sql ==
                        "SELECT DATABASE(), @@server_uuid" else execute(sql)):
            with self.assertRaisesRegex(RuntimeError, "Insufficient privileges for cross-schema"):
                db.graph_plan()[2][-2].module.dependencies(fake)
        fake = Database(None, "ALL PRIVILEGES")
        with self.assertRaisesRegex(wire.Blocked, "c716"):
            wire.permissions(fake, row, "init")
        with patch.object(wire, "loading_models", True):
            wire.permissions(fake, row, "upgrade")
        with self.assertRaises(wire.Blocked):
            wire.permissions(fake, row, "bootstrap-users")

    def test_admin(self):
        fake = Database(db.HEAD, "SELECT, INSERT")
        fake.scope = "`pw_ics`.`users`"
        fake.tables = ["users"]
        self.assertIn("alembic_version needs SELECT", self.invoke("bootstrap-users", fake, [], 2))
        fake.extra.append(f"GRANT SELECT ON `pw_ics`.`alembic_version` TO {USER}")
        fake.tables.append("alembic_version")
        fake.extension = False
        summary = self.invoke("status", fake, [CONFIRM])
        self.assertIn('"status": "unknown"', summary)
        self.assertIn("DBA verify ingest_contract", summary)
        self.assertIn(db.HEAD, summary)
        self.invoke("upgrade", fake, [""], 2)
        fake.sql.clear()
        for found, code in [(NS(username="first", role="admin", is_active=True), 0),
                            (NS(username="first", role="operator", is_active=True), 2),
                            (NS(username="first", role="admin", is_active=False), 2), (None, 0)]:
            with patch.object(db, "Session") as session:
                orm = session.return_value.__enter__.return_value
                orm.scalar.return_value = found
                self.invoke("bootstrap-users", fake, [CONFIRM, "first"], code, "SamplePass123")
                self.assertNotIn("acq_plc_facts_history", str(fake.sql))
                self.assertEqual(orm.add.call_count, int(found is None))
                if found is None:
                    self.assertEqual(orm.add.call_args.args[0].role, "admin")

    def test_handshake(self):
        for host in ("db.example", "192.0.2.10"):
            for failure in ("no_tls", "unknown CA", "name mismatch", None):
                target = wire.Target(host, 3307, "pw_ics", "maint", "dummy")
                with patch.object(wire.VerifiedConnection, "connect"), \
                     patch.object(wire.VerifiedConnection, "cursor") as cursor:
                    cursor.return_value.__enter__.return_value.fetchone.return_value = ("Ssl_cipher", "TLS")
                    raw = wire.connect(target)
                self.assertTrue(raw.ctx.check_hostname)
                self.assertFalse(raw.ctx.hostname_checks_common_name)
                self.assertEqual(raw.ctx.verify_mode, ssl.CERT_REQUIRED)
                raw.server_capabilities = 0 if failure == "no_tls" else wire.CLIENT.SSL
                raw.server_version, raw.salt = "8.4.6", b"0" * 20
                raw._auth_plugin_name, raw._sock = "mysql_native_password", Mock()
                raw.write_packet, raw._read_packet = Mock(), Mock()
                raw._read_packet.return_value.is_auth_switch_request.return_value = False
                raw._read_packet.return_value.is_extra_auth_data.return_value = False
                with patch.object(raw.ctx, "wrap_socket") as wrap:
                    if failure:
                        wrap.side_effect = ssl.SSLCertVerificationError(failure)
                        with self.assertRaises((wire.Blocked, ssl.SSLCertVerificationError)):
                            raw._request_authentication()
                        self.assertEqual(raw.write_packet.call_count, int(failure != "no_tls"))
                        self.assertNotIn("maint", str(raw.write_packet.call_args_list))
                    else:
                        raw._request_authentication()
                        self.assertTrue(raw._secure)
                        self.assertEqual(wrap.call_args.kwargs["server_hostname"], host)
                        self.assertEqual(raw.write_packet.call_count, 2)

    def test_legacy_and_alembic_imports(self):
        with patch.object(wire, "loading_models", True):
            from database import sync_engine
            import settings
            self.assertIn("unused.invalid", settings.settings.DATABASE_URL)
            config = db.Config()
            with patch.object(sync_engine, "connect", side_effect=AssertionError("reconnected")), \
                 patch("alembic.context.config", config, create=True), \
                 patch("alembic.context.is_offline_mode", return_value=False), \
                 patch("alembic.context.configure") as configure, \
                 patch("alembic.context.begin_transaction"), patch("alembic.context.run_migrations"):
                supplied = object()
                config.attributes["connection"] = supplied
                runpy.run_path("alembic/env.py")
                self.assertIs(configure.call_args.kwargs["connection"], supplied)
            with redirect_stdout(StringIO()) as output:
                self.assertEqual(legacy.bootstrap_or_migrate_schema(), 2)
            self.assertIn("missing_environment", output.getvalue())
            fake = Database(None)
            original = fake.exec_driver_sql

            def query(sql):
                if sql.startswith("SELECT DATABASE()"):
                    return Rows([("pw_ics", UUID, "maint@localhost", 3306, "8.4.6", 28800, "NONE", 1, 0)])
                return original(sql)

            fake.exec_driver_sql = query
            fake.scalar = Mock(return_value=0)
            legacy._check_empty(fake, "pw_ics", UUID, "maint@localhost", 3306)
            fake.rights += ", EXECUTE"
            with self.assertRaises(ValueError):
                legacy._check_empty(fake, "pw_ics", UUID, "maint@localhost", 3306)

    def test_app_and_old_image(self):
        import subprocess
        script = """
import sys
from pathlib import Path
from unittest.mock import patch
def guard(event, args):
    if event == 'open' and str(args[0]).endswith('.env') or event == 'socket.connect':
        raise AssertionError('real env/network forbidden')
sys.addaudithook(guard)
assert 'scripts.maintenance.db_connection' not in sys.modules
from pydantic_settings.sources import DotEnvSettingsSource
with patch.object(DotEnvSettingsSource, '_read_env_files', return_value={}):
    import settings
    import os
    del os.environ['JWT_SECRET_KEY']
    try:
        settings.Settings()
    except ValueError:
        pass
    else:
        raise AssertionError('JWT became optional')
    with patch('common.log.setup_logger'):
        import main
    assert main.app.title == 'fixture' and settings.settings.MYSQL_HOST == 'mysql'
    assert 'scripts.maintenance.db_connection' not in sys.modules
"""
        env = dict(os.environ, MYSQL_HOST="mysql", MYSQL_PORT="3306", APP_NAME="fixture",
                   APP_VERSION="1", JWT_SECRET_KEY="synthetic-key", JWT_ALGORITHM="HS256",
                   DEBUG="False", API_V1_PREFIX="/api/v1", ACCESS_TOKEN_EXPIRE_MINUTES="1",
                   REFRESH_TOKEN_EXPIRE_DAYS="1")
        result = subprocess.run([sys.executable, "-B", "-c", script], env=env, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr.decode()[-1000:])

    def test_registered_sql(self):
        with patch.object(wire, "loading_models", True):
            asyncio.run(self.registered_paths())

    async def registered_paths(self):
        from app.user.api.v1.auth import login, LoginRequest
        from app.user.crud.async_user import create, get_by_id
        from app.user.models.user import User
        from core.security import hash_password
        from core.registrar import create_app
        from app.performance.api.routes import integration_performance_upsert, PerformanceUpsert
        from app.plc_facts.crud import sync_v2_maintenance as sync
        from app.plc_facts.services import async_v2 as plc, async_consumption
        from app.plc_facts.api import v2
        probe_storage = runpy.run_path("app/performance/crud/sync_integration.py")["probe_storage"]

        app = create_app()
        routes = {route.path: route.endpoint for route in app.routes}
        self.assertIs(routes["/api/v1/auth/login"], login)
        self.assertIs(routes["/api/v1/integration/performances/upsert"], integration_performance_upsert)
        self.assertIs(routes["/api/v1/integration/plc-facts/samples"], v2.create_sample)
        sql, stored = [], []
        user = User(id=1, username="fixture", password=hash_password("dummy"), role="admin", is_active=True)
        now = datetime.now()

        async def execute(statement, *args):
            sql.append(str(statement))
            result = MagicMock()
            result.scalar_one_or_none.return_value = None
            if "FROM users" in str(statement):
                result.scalar_one_or_none.return_value = user
            elif "config_state" in str(statement):
                result.scalar_one_or_none.return_value = NS(active_version=1)
            result.scalars.return_value.all.return_value = []
            result.one.return_value = (now, 28800)
            result.lastrowid = 1
            return result

        session = NS(execute=execute, add=stored.append, flush=AsyncMock(), refresh=AsyncMock(),
                     commit=AsyncMock(), get=AsyncMock(return_value=None))
        async with app.router.lifespan_context(app):
            await login(NS(app=app), LoginRequest(username="fixture", password="dummy"), session)
            self.assertIs(await get_by_id(session, 1), user)
            await create(session, user)
            await integration_performance_upsert(PerformanceUpsert(taskNo="fixture"), session)
            self.assertTrue(any(hasattr(row, "production_status") for row in stored))

            def read(query, *args):
                sql.append(str(query))
                return NS(one=lambda: (now, 28800))

            async def run_sync(callback):
                return callback(NS(get_bind=lambda: NS(dialect=NS(name="mysql")), execute=read))

            session.run_sync = run_sync
            sample = NS(instance_id="fixture", sample_id="one", plc_id="plc", group_id=None,
                        source_generation="one", config_revision=None, db_number=1, source_seq=1,
                        contract_version="plc-facts/v2", points=[
                            NS(point_id="x", name="x", data_type="bool", quality="good", reason=None, value=True)])
            with patch.object(sync, "check_layout"), patch.object(plc.registry, "admit", return_value="fixture"), \
                 patch.object(async_consumption, "reserve_sample_event", return_value=1), \
                 patch.object(plc, "verify_sample_event"), patch.object(plc, "validate_times",
                    return_value=([now], [now])):
                await plc.write_sample(session, sample, {"points": [{"dataType": "bool", "value": True}]}, b"hash", {})
        self.assertTrue(any("INSERT INTO acq_plc_facts_history" in query for query in sql))
        self.assertNotRegex(" ".join(sql).lower(), r"server_uuid|show.*variables")
        adoption = MagicMock()
        adoption.execute.return_value.mappings.return_value.one.return_value = dict(
            schema="pw", serverUuid=UUID, utcNow=now)
        probe_storage(adoption)
        self.assertIn("server_uuid", str(adoption.execute.call_args_list[0].args[0]))

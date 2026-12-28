"""离线故障注入。所有 Docker 调用均被替换，断言拒绝时没有后续写入步骤。"""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import subprocess
import sys
import shutil
from unittest.mock import patch
import json
from functools import lru_cache

import rehearse_storage as tool

steps = lru_cache(maxsize=1)(tool.expected_steps)


class RecoveryGuards(unittest.TestCase):
    def setUp(self):
        root = Path(__file__).resolve().parents[3] / ".local/ARCH-PW-023/dev"
        root.mkdir(exist_ok=True, parents=True)
        directory = TemporaryDirectory(dir=root)
        self.addCleanup(directory.cleanup)
        self.base = Path(directory.name).resolve()
        self.settings = self.base / "settings"
        self.settings.mkdir()
        self.backend = tool.ROOT / "platform-world/backend-python"
        shutil.copyfile(self.backend / "settings.py", self.settings / "settings.py")
        self.source = "archpw009-dev-0123456789"
        self.target = self.source + "-bind"
        self.path = self.base / "case" / self.target
        self.path.parent.mkdir()
        self.folder = self.base / "dev" / self.source
        self.folder.mkdir(mode=0o700, parents=True)
        self.database = "pw" + "0"*16
        self.uuid = "00000000-0000-4000-8000-000000000001"
        (self.folder / "identity").write_text(self.database + " " + self.uuid + " 10.246.95.0/24")
        (self.folder / "resources.json").write_text(json.dumps({
            "sample": self.source, "layout": "database-only", "container": "source-id", "network": "private",
            "config": {"name": self.source}, "scenario": "success", "mysql": "image", "image": "runner"}))
        (self.folder / "steps.jsonl").write_text("\n".join(map(json.dumps, steps())))
        (self.folder / "db.env").write_text(f"COMPOSE_PROJECT_NAME={self.source}\nMYSQL_DATABASE={self.database}\n"
                                            "MYSQL_ROOT_PASSWORD="+"a"*64)
        (self.folder / "app.env").write_text(f"MYSQL_DATABASE={self.database}\nMYSQL_HOST=mysql\n"
                                             "API_V1_PREFIX=/api/v1\nAPP_NAME=test\nAPP_VERSION=1\nDEBUG=False\nTESTING=False\nTZ=Asia/Shanghai\n"
                                             "PRIMARY_DATABASE=mysql\nDATABASE_TYPE=mysql\n"
                                             "ACCESS_TOKEN_EXPIRE_MINUTES=120\nREFRESH_TOKEN_EXPIRE_DAYS=7\nJWT_ALGORITHM=HS256\n"
                                             "MYSQL_ENABLED=True\n"
                                             "ADMIN_BOOTSTRAP_ENABLED=False\nJWT_SECRET_KEY="+"d"*64+"\n"
                                             "MYSQL_USER=pwapp\nMYSQL_PORT=3306\nMYSQL_PASSWORD="+"b"*48)
        (self.folder / "initial-admin.txt").write_text("synthetic")
        self.labels = {"com.docker.compose.project": self.source}
        self.node = dict(State={"Status": "exited", "ExitCode": 0, "OOMKilled": False},
                         Name="/"+self.source+"-mysql", Id="source-id", Image="image", Config={"Labels": self.labels, "Image": "mysql:8.4.6",
                         "Env": ["MYSQL_DATABASE="+self.database, "MYSQL_ROOT_PASSWORD="+"a"*64,
                                 "TZ=Asia/Shanghai", "MYSQL_ROOT_HOST=localhost"], "Entrypoint": ["docker-entrypoint.sh"],
                         "Cmd": ["--log-bin-trust-function-creators=ON"]}, HostConfig={"PortBindings": {}, "NetworkMode": self.source+"_default"},
                         Mounts=[{"Driver": "local", "RW": True, "Destination": "/var/lib/mysql", "Type": "volume",
                                  "Name": self.source+"_mysql_data"}],
                         NetworkSettings={"Networks": {self.source+"_default": {"NetworkID": "private"}}})
        self.calls = []
        for key, value in {"BASE": self.base, "inspect": self.inspect, "docker": self.docker,
                           "expected_steps": steps, "application_probe": lambda *args: "login"}.items():
            mock = patch.object(tool, key, value)
            mock.start()
            self.addCleanup(mock.stop)

    def inspect(self, kind, name):
        return {"container": self.node, "volume": {"Labels": self.labels, "Driver": "local", "Options": None},
                "image": {"Id": "runner" if name == "runner" else "image", "Architecture": "arm64",
                          "Config": {"Entrypoint": ["docker-entrypoint.sh"]}},
                "network": {"Internal": True, "Containers": {}, "Id": "private",
                            "IPAM": {"Config": [{"Subnet": "10.246.95.0/24"}]}}}[kind]

    def docker(self, *args, **kwargs):
        self.calls.append(args)
        if args[-1] == "--settings":
            return self.local_settings(args[-2], kwargs["stdin"])
        if args[0] == "context":
            return "unix://" + str(Path.home() / ".docker/run/docker.sock")
        if args[-1].endswith("cat /data/auto.cnf"):
            return "[auto]\nserver-uuid=" + self.uuid
        if "du -sk /data | cut -f1" in args:
            return "1"
        if args[0] == "run" and "-d" in args:
            return "candidate-id"
        return ""

    def local_settings(self, script, payload):
        shutil.copyfile(self.folder / "app.env", self.settings / ".env")
        result = subprocess.run([sys.executable, "-B", "-c", script, "--settings"], cwd=self.settings,
                                input=payload, text=True, capture_output=True, check=True, env={})
        return result.stdout.strip()

    def test_actual_settings_template_and_overrides(self):
        app = self.folder / "app.env"
        doc = Path(__file__).with_name("app.env.example").read_text()
        values = dict(MYSQL_DATABASE=self.database, MYSQL_PASSWORD="b"*48, JWT_SECRET_KEY="d"*64)
        app.write_text("\n".join(k+"="+values[k] if k in values else line for line in doc.splitlines()
                                  for k in [line.partition("=")[0]]))
        self.assertNotIn("API_PERMISSION_MODE", app.read_text())
        tool.rehearse(self.source, self.target, True)
        self.assertFalse(self.path.exists())
        script = Path(__file__).with_name("validate_settings.py").read_text()

        def validate(overrides):
            payload = dict(database=self.database, password="b"*48, overrides=overrides)
            return self.local_settings(script, json.dumps(payload))

        self.assertEqual(validate(dict(DEBUG="True", BACKEND_PORT="8000")), "ok")
        self.assertEqual(validate(dict(API_PERMISSION_MODE="actions")), "ok")
        # 初始化程序仅临时覆盖自举凭据，日常模板继续使用安全的账号与日志默认值。
        self.local_settings("""
from settings import Settings, settings
assert settings.BACKEND_WORKERS == 4 and not settings.TESTING and not settings.BACKEND_MOCK_ENABLED
assert settings.LOG_DIR == "logs" and settings.LOG_LEVEL == "INFO"
assert settings.ADMIN_BOOTSTRAP_ENABLED is False and not settings.ADMIN_BOOTSTRAP_PASSWORD
boot = Settings(ADMIN_BOOTSTRAP_ENABLED=True, ADMIN_BOOTSTRAP_PASSWORD="synthetic")
assert boot.ADMIN_BOOTSTRAP_USERNAME == boot.ADMIN_BOOTSTRAP_ROLE == "admin"
assert boot.ADMIN_BOOTSTRAP_ENABLED and boot.ADMIN_BOOTSTRAP_PASSWORD == "synthetic"
assert not (boot.ADMIN_BOOTSTRAP_RESET_PASSWORD or boot.SUPERVISOR_BOOTSTRAP_ENABLED or boot.OPERATOR_BOOTSTRAP_ENABLED)
""", "")
        for overrides in (dict(API_PERMISSION_MODE="legacy"), dict(MYSQL_ROOT_USER="root"),
                          dict(API_V1_PREFIX="/other"), dict(BACKEND_WORKERS=0), dict(LOG_MAX_BYTES="bad")):
            self.assertNotEqual(validate(overrides), "ok")

    def test_database_only_and_manual_production_env_paths(self):
        import yaml
        deploy = Path(__file__).resolve().parents[1]
        def services(name):
            return yaml.safe_load((deploy / name).read_text())["services"]

        mysql = services("docker-compose.database-only.yml")["mysql"]
        self.assertEqual(mysql["env_file"], ["${PW_DB_ENV_FILE:-../backend-python/.env}"])
        for pair in ("python-typescript", "python-javascript"):
            prod = services(f"{pair}/docker-compose.prod.yml")
            self.assertEqual(set(prod), {"backend", "frontend"})
            mount, = [v for v in prod["backend"]["volumes"] if v["target"] == "/app/.env"]
            self.assertTrue(mount["read_only"] and mount["source"].startswith("${PW_ENV_FILE:?"))

        standalone = services("standalone/python-javascript/compose.yml")
        self.assertEqual(set(standalone), {"backend", "frontend"})
        mount, = [v for v in standalone["backend"]["volumes"] if v["target"] == "/app/.env"]
        self.assertTrue(mount["read_only"])
        self.assertEqual(mount["source"], "./backend/.env")

    def test_all_required_and_invalid_settings(self):
        app = self.folder / "app.env"
        original = app.read_text()
        shutil.copyfile(app, self.settings / ".env")
        fields = subprocess.check_output([sys.executable, "-B", "-c",
            "from settings import Settings;print(' '.join(k for k,v in Settings.model_fields.items() if v.is_required()))"],
            cwd=self.settings, env={}, text=True).split()
        self.assertIn("API_V1_PREFIX", fields)
        for field in fields:
            with self.subTest(field=field):
                app.write_text("\n".join(line for line in original.splitlines() if not line.startswith(field+"=")))
                self.early_refusal()
        for line in ("API_V1_PREFIX=/other", "BACKEND_WORKERS=bad", "BACKEND_WORKERS=0", "LOG_MAX_BYTES=bad"):
            with self.subTest(line=line):
                app.write_text(original+"\n"+line)
                self.early_refusal()

    def refuse(self):
        with self.assertRaises((RuntimeError, OSError)):
            tool.rehearse(self.source, self.target, False)

    def early_refusal(self):
        for preflight in (True, False):
            with self.assertRaises((RuntimeError, OSError)):
                tool.rehearse(self.source, self.target, preflight)
            self.assertFalse(self.path.exists())
            self.assertFalse(any(args[0] == "start" or "tar -cf" in str(args) for args in self.calls))

    def test_missing_jwt(self):
        app = self.folder / "app.env"
        app.write_text(app.read_text().replace("JWT_SECRET_KEY=", "MISSING="))
        self.early_refusal()

    def test_dev_private_failure_never_starts_or_copies(self):
        db = "pw"+tool.hashlib.sha256(self.source.encode()).hexdigest()[:12]
        project = db+"db"
        subnet = "10.246.95.0/24"
        for name in ("identity", "app.env", "db.env"):
            file = self.folder / name
            file.write_text(file.read_text().replace(self.database, db).replace(self.source, project))
        registry = self.folder / "resources.json"
        data = json.loads(registry.read_text())
        data.update(layout="dev", config={"name": project})
        registry.write_text(json.dumps(data))
        (self.folder / "identity.txt").write_text(f"{db} {self.uuid} {subnet} runner")
        (self.folder / "migration.jsonl").write_bytes((self.folder / "steps.jsonl").read_bytes())
        (self.folder / "pair").write_text("python-ts")
        (self.folder / "ready").write_text(self.uuid)
        self.labels.update({"com.docker.compose.project": project, "pw.site": project})
        self.node["Name"] = "/"+project+"-mysql"
        self.node["Config"]["Cmd"] = ["--skip-log-bin", "--ssl-ca=/run/mysql-tls/ca.pem",
                                      "--ssl-cert=/run/mysql-tls/server.pem", "--ssl-key=/run/mysql-tls/server.key"]
        self.node["Config"]["Env"][0] = "MYSQL_DATABASE="+db
        self.node["Mounts"][0]["Name"] = project+"_mysql_data"
        self.node["Mounts"].append(dict(Type="volume", Driver="local", RW=False, Destination="/run/mysql-tls", Name=db+"-tls"))
        self.node["HostConfig"]["NetworkMode"] = project+"_default"
        self.node["NetworkSettings"]["Networks"] = {project+"_default": {"NetworkID": "private"}}
        doc = dict(ServerUuid=self.uuid, Database=db, Account="pwapp@"+subnet, AccessMode="Daily",
                   SigningKeyBase64="A"*43+"=", BindingKeyBase64="B"*42+"A=",
                   ConnectionString=f"Server=mysql;Port=3306;Database={db};User ID=pwapp;Password="+"b"*48)

        def run(*args, **kwargs):
            if "sha256sum ca.pem" in args[-1]:
                return tool.hashlib.sha256(b"anchor").hexdigest()+" ca.pem\n2\n3\n4\n"+json.dumps({"Runtime": doc})
            return self.docker(*args, **kwargs)

        with patch.object(tool, "docker", run):
            self.early_refusal()
            ca = self.folder / "ca.pem"
            ca.write_text("wrong")
            self.early_refusal()
            ca.write_text("anchor")
            tool.rehearse(self.source, self.target, True)
            for key in doc:
                old = doc[key]
                doc[key] = "x"
                self.early_refusal()
                doc[key] = old
            doc["BindingKeyBase64"] = doc["SigningKeyBase64"]
            self.early_refusal()

    def test_unknown_startup(self):
        self.node["Config"]["Cmd"] = ["--unexpected"]
        self.early_refusal()

    def test_unregistered_entrypoint(self):
        self.node["Config"]["Entrypoint"] = ["unregistered"]
        self.early_refusal()

    def test_wrong_source(self):
        self.node["Id"] = "changed"
        self.early_refusal()

    def test_failed_or_duplicate_steps(self):
        for altered in ([{**step, "status": "failed"} for step in steps()], [steps()[0]]*40):
            (self.folder / "steps.jsonl").write_text("\n".join(map(json.dumps, altered)))
            self.early_refusal()

    def test_missing_target_parent(self):
        self.path.parent.rmdir()
        self.early_refusal()

    def test_preflight_does_not_start(self):
        tool.rehearse(self.source, self.target, True)
        self.assertFalse(self.path.exists())
        self.assertFalse(any(args[0] == "start" or "tar -cf" in str(args) for args in self.calls))

    def test_wrong_target(self):
        self.target = "../outside"
        self.refuse()
        self.assertFalse(self.calls)

    def test_occupied_target(self):
        self.path.mkdir()
        self.refuse()
        self.assertFalse(self.calls)

    def test_missing_registration(self):
        (self.folder / "identity").unlink()
        self.refuse()
        self.assertFalse(self.calls)

    def test_permissions(self):
        self.folder.chmod(0o755)
        self.refuse()
        self.assertFalse(self.calls)

    def test_link(self):
        self.path.symlink_to(self.folder)
        self.refuse()
        self.assertFalse(self.calls)

    def test_writer(self):
        self.node["State"]["Status"] = "running"
        self.refuse()
        self.assertFalse(self.path.exists())

    def test_space(self):
        with patch.object(tool.shutil, "disk_usage") as disk:
            disk.return_value.free = 0
            self.refuse()
        self.assertFalse(self.path.exists())

    def test_interrupted_copy(self):
        def fail(*args, **kwargs):
            if "tar -cf" in args[-1]:
                raise RuntimeError("interrupted")
            return self.docker(*args, **kwargs)
        with patch.object(tool, "fingerprint", return_value="old"), patch.object(tool, "docker", fail):
            self.refuse()
        self.assertFalse((self.path / "restore").exists())
        self.assertTrue((self.path / "private").exists())

    def test_restore_failed_or_new_writes(self):
        for failure in (["old", "corrupt"], ["old", "old", "old", "old", "changed"]):
            self.target += "2"
            self.calls.clear()
            with patch.object(tool, "fingerprint", side_effect=failure):
                self.refuse()
            self.assertEqual(self.calls.count(("start", "source-id")), 1)
            self.assertIn(("stop", "-t", "120", "candidate-id"), self.calls)


if __name__ == "__main__":
    unittest.main()

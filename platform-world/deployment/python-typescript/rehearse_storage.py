"""仅对 verify_empty_mysql.py 登记的 Mac 合成实例执行只读切换和回退演练。"""
import argparse
import ast
import base64
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
import shutil
import sys
import time

from verify_empty_mysql import ROOT, POLICY, application_probe, docker, require

BASE = ROOT / ".local" / "ARCH-PW-009"


def expected_steps():
    """只读解析授权的单线 Alembic 图，不加载业务配置或执行迁移。"""
    chain = {}
    for path in (ROOT / "platform-world/backend-python/alembic/versions").glob("*.py"):
        values = {}
        for stmt in ast.parse(path.read_bytes()).body:
            if isinstance(stmt, (ast.Assign, ast.AnnAssign)):
                key = stmt.targets[0] if isinstance(stmt, ast.Assign) else stmt.target
                if isinstance(key, ast.Name) and key.id in {"revision", "down_revision"}:
                    values[key.id] = ast.literal_eval(stmt.value)
        if values:
            require(values["down_revision"] not in chain, "branched graph")
            chain[values["down_revision"]] = values["revision"]
    revision = None
    steps = []
    while revision in chain:
        revision = chain.pop(revision)
        steps.append({"revision": revision, "status": "completed"})
    require(not chain and len(steps) == 40 and revision == "e4122104c101", "unreviewed graph")
    return steps


def inspect(kind, name):
    return json.loads(docker(kind, "inspect", name))[0]


def directory(path):
    require(path.resolve(strict=True) == path and path.is_dir() and path.stat().st_uid == os.getuid()
            and not path.stat().st_mode & 0o077 and "," not in str(path), "unsafe directory")


def cold(node):
    state = node["State"]
    require(state["Status"] == "exited" and state["ExitCode"] == 0 and not state["OOMKilled"],
            "clean shutdown required")


def fingerprint(node, database, uuid, readonly):
    def query(sql):
        return docker("exec", "-i", node, "sh", "-ec",
                      'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -NB "$MYSQL_DATABASE"',
                      stdin=sql)

    for _ in range(90):
        try:
            result = query("SELECT DATABASE(),@@server_uuid,@@version,@@lower_case_table_names,"
                           "TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()),@@super_read_only")
            break
        except RuntimeError:
            time.sleep(1)
    else:
        raise RuntimeError("server unavailable")
    require(result.split("\t") == [database, uuid, POLICY["managed"], "0", "28800", str(int(readonly))],
            "identity, case, clock or read-only mismatch")
    require(query("SELECT version_num FROM alembic_version") == "e4122104c101", "revision mismatch")
    tables = query("SHOW TABLES").splitlines()
    require(tables and all(re.fullmatch("[a-zA-Z0-9_]+", t) for t in tables), "invalid table list")
    sql = ["SELECT user,host,account_locked FROM mysql.user ORDER BY user,host",
           "SELECT * FROM mysql.tables_priv ORDER BY Host,Db,User,Table_name",
           "SELECT * FROM mysql.db ORDER BY Host,Db,User",
           "SELECT trigger_name,definer,action_statement FROM information_schema.triggers "
           "WHERE trigger_schema=database() ORDER BY trigger_name"]
    for table in tables:
        sql.extend([f"SHOW CREATE TABLE `{table}`", f"SELECT COUNT(*) FROM `{table}`", f"CHECKSUM TABLE `{table}`"])
    return docker("exec", "-i", node, "bash", "-eo", "pipefail", "-c",
                  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=socket -uroot -NB "$MYSQL_DATABASE" | sha256sum',
                  stdin=";".join(sql)).split()[0]


def private_snapshot(folder):
    directory(folder)
    result = {}
    for item in folder.iterdir():
        require(item.is_file() and not item.is_symlink() and item.stat().st_nlink == 1, "linked private state")
        result[item.name] = hashlib.sha256(item.read_bytes()).digest()
    return result


def dev_private(helper, mounts, folder, database, uuid, subnet, password):
    """在离线只读挂载上核对实际证书、服务端私钥与旧版运行配置，不输出秘密。"""
    content = helper("""
        for f in /cs/runtime.json /cs/ca.pem /tls/ca.pem /tls/server.pem /tls/server.key; do
          test -s "$f"; test ! -L "$f"
        done
        cd /tls
        openssl verify -CAfile ca.pem -verify_hostname mysql server.pem >/dev/null
        pub=$(openssl x509 -in server.pem -pubkey -noout)
        key=$(openssl pkey -in server.key -pubout)
        test "$pub" = "$key"
        test "$(cat ca.pem)" = "$(cat /cs/ca.pem)"
        sha256sum ca.pem server.pem server.key /cs/runtime.json
        cat /cs/runtime.json
    """, *mounts)
    checks = content.split("\n", 4)
    require(len(checks) == 5 and checks[0].split()[0] == hashlib.sha256((folder / "ca.pem").read_bytes()).hexdigest(),
            "wrong Dev CA")
    runtime = json.loads(checks[-1])["Runtime"]
    keys = [runtime.get(name, "") for name in ("SigningKeyBase64", "BindingKeyBase64")]
    require(all(isinstance(k, str) and re.fullmatch("[a-zA-Z0-9+/]{43}=", k)
                and base64.b64encode(base64.b64decode(k)).decode() == k for k in keys) and keys[0] != keys[1] and
            runtime.get("ServerUuid") == uuid and runtime.get("Database") == database and
            runtime.get("Account") == "pwapp@" + str(ipaddress.ip_network(subnet)) and
            runtime.get("AccessMode") == "Daily" and runtime.get("ConnectionString") ==
            f"Server=mysql;Port=3306;Database={database};User ID=pwapp;Password={password}", "C# private state mismatch")
    return checks[:4]


def rehearse(source, target, preflight):
    os.umask(0o077)
    match = re.fullmatch(r"archpw009-(dev|qa)-[a-f0-9]{10}", source)
    require(match and re.fullmatch(source + r"-bind[0-9]{0,2}", target), "explicit registered source and matching fresh target required")
    folder = BASE / match[1] / source
    directory(folder)
    destination = BASE / "case" / target
    require(destination.parent.resolve(strict=True) == destination.parent and not destination.exists()
            and not destination.is_symlink(), "new target required")
    snapshot = private_snapshot(folder)
    for name in ("resources.json", "identity", "db.env", "app.env", "steps.jsonl", "initial-admin.txt"):
        require((folder / name).is_file(), "missing private state")
    reg = json.loads((folder / "resources.json").read_text())
    require(reg.get("sample") == source and reg.get("layout") in ("dev", "database-only")
            and reg["scenario"] == "success", "unregistered sample")
    dev = reg["layout"] == "dev"
    database, uuid, subnet = (folder / "identity").read_text().split()
    project = database + "db" if dev else source
    require((database == "pw"+hashlib.sha256(source.encode()).hexdigest()[:12] if dev else
             re.fullmatch("pw[a-f0-9]{16}", database)) and re.fullmatch("[0-9a-f-]{36}", uuid)
            and reg["config"]["name"] == project, "source registration mismatch")
    raw = (folder / "steps.jsonl").read_text()
    require([json.loads(line) for line in raw.splitlines()] == expected_steps(), "incomplete migration evidence")
    db_env = dict(line.split("=", 1) for line in (folder / "db.env").read_text().splitlines())
    from dotenv import dotenv_values
    app_env = dotenv_values(folder / "app.env", interpolate=False)
    require(app_env.get("API_V1_PREFIX") == "/api/v1" and
            (folder / "initial-admin.txt").read_text().strip() and
            db_env["MYSQL_DATABASE"] == app_env.get("MYSQL_DATABASE") == database and
            db_env["COMPOSE_PROJECT_NAME"] == project and app_env.get("MYSQL_HOST") == "mysql" and
            app_env.get("MYSQL_USER") == "pwapp" and app_env.get("MYSQL_PORT") == "3306" and
            re.fullmatch("[a-f0-9]{64}", db_env["MYSQL_ROOT_PASSWORD"]) and
            re.fullmatch("[a-f0-9]{48}", app_env.get("MYSQL_PASSWORD", "")), "wrong private configuration")
    if dev:
        require("ca.pem" in snapshot and (folder / "identity.txt").read_text().split() ==
                [database, uuid, str(ipaddress.ip_network(subnet)), reg["image"]] and
                (folder / "migration.jsonl").read_text() == raw and
                (folder / "pair").read_text() in ("python-ts", "csharp-js"), "incomplete Dev state")
    require(docker("context", "inspect", "desktop-linux", "--format", "{{.Endpoints.docker.Host}}")
            == "unix://" + str(Path.home() / ".docker/run/docker.sock"), "local Mac Desktop only")
    name, volume = project + "-mysql", project + "_mysql_data"
    node = inspect("container", name)
    image = inspect("image", "mysql:" + POLICY["managed"])
    require(image["Id"] == reg["mysql"] == node["Image"] and node["Config"]["Labels"]["com.docker.compose.project"] == project
            and not node["HostConfig"]["PortBindings"] and inspect("volume", volume)["Labels"]["com.docker.compose.project"] == project,
            "source identity mismatch")
    require(node["Name"] == "/" + name and node["Config"]["Image"] == "mysql:" + POLICY["managed"] and
            node["HostConfig"]["NetworkMode"] == project + "_default" and
            {"MYSQL_DATABASE=" + database, "MYSQL_ROOT_PASSWORD=" + db_env["MYSQL_ROOT_PASSWORD"],
             "TZ=Asia/Shanghai", "MYSQL_ROOT_HOST=localhost"} <= set(node["Config"]["Env"]), "wrong server identity")
    flags = node["Config"]["Cmd"]
    require(flags == (["--skip-log-bin", "--ssl-ca=/run/mysql-tls/ca.pem", "--ssl-cert=/run/mysql-tls/server.pem",
                       "--ssl-key=/run/mysql-tls/server.key"] if dev else ["--log-bin-trust-function-creators=ON"]),
            "unknown server settings")
    require(node["Id"] == reg["container"] and node["Config"]["Entrypoint"] == image["Config"]["Entrypoint"]
            and inspect("image", reg["image"])["Id"] == reg["image"], "unregistered container or entrypoint")
    verdict = docker("run", "--rm", "-i", "--pull=never", "--read-only", "--network", "none",
                     "--mount", f"type=bind,src={folder}/app.env,dst=/app/.env,readonly",
                     "--entrypoint", "python", reg["image"], "-B", "-c",
                     Path(__file__).with_name("validate_settings.py").read_text(), "--settings",
                     stdin=json.dumps(dict(database=database, password=app_env["MYSQL_PASSWORD"], overrides={})))
    require(verdict == "ok", verdict if re.fullmatch("[A-Z0-9_]+ [a-z_]+", verdict) else "invalid application settings")
    mounts = {m["Destination"]: m["Name"] for m in node["Mounts"] if m["Type"] == "volume"}
    expected = {"/var/lib/mysql": volume}
    if dev:
        expected["/run/mysql-tls"] = database + "-tls"
        require(inspect("volume", database + "-tls")["Labels"]["pw.site"] == project and
                (folder / "ready").read_text() == uuid, "Dev private state mismatch")
    require(mounts == expected and len(mounts) == len(node["Mounts"]) and
            all(m["Driver"] == "local" and m["RW"] == (m["Destination"] == "/var/lib/mysql")
                for m in node["Mounts"]), "unexpected source mounts")
    for owned in mounts.values():
        details = inspect("volume", owned)
        require(details["Driver"] == "local" and not details["Options"], "unexpected volume driver or options")
    cold(node)
    source_id = node["Id"]
    net = project + "_default"
    network = inspect("network", net)
    require(network["Id"] == reg["network"] == node["NetworkSettings"]["Networks"][net]["NetworkID"] and
            len(network["IPAM"]["Config"]) == 1 and
            ipaddress.ip_network(network["IPAM"]["Config"][0]["Subnet"]) == ipaddress.ip_network(subnet),
            "wrong network")
    require(network["Internal"] and not network["Containers"] and list(node["NetworkSettings"]["Networks"]) ==
            [net], "isolate writers first")
    ident = image["Id"]
    data = "type=volume,src=" + volume + ",dst=/data,readonly"
    private = ["--mount", "type=volume,src=" + database + "-tls,dst=/tls,readonly"] if dev else []

    def helper(script, *args):
        return docker("run", "--rm", "--network", "none", *args, "--entrypoint", "sh", ident, "-ec", script)

    def idle():
        require(not inspect("network", net)["Containers"], "active network clients")
        cold(inspect("container", source_id))
        require(not docker("ps", "-q", "--filter", "volume=" + volume), "volume in use")

    idle()
    require(helper("test -s /data/mysql.ibd; cat /data/auto.cnf", "--mount", data).splitlines()
            == ["[auto]", "server-uuid=" + uuid], "wrong cold UUID")
    if dev:
        volume_cs = project + "_cs_private"
        cs_state = inspect("volume", volume_cs)
        require(cs_state["Driver"] == "local" and not cs_state["Options"] and
                cs_state["Labels"]["com.docker.compose.project"] == project and
                not docker("ps", "-q", "--filter", "volume=" + volume_cs), "private volume in use or missing")
        private.extend(["--mount", "type=volume,src=" + volume_cs + ",dst=/cs,readonly"])
        require(not docker("ps", "-q", "--filter", "volume=" + database + "-tls"), "TLS in use")
        config = dev_private(helper, private, folder, database, uuid, subnet, app_env["MYSQL_PASSWORD"])

    def verify_private(path, mounts):
        require(private_snapshot(path) == snapshot, "private files changed")
        if dev:
            require(dev_private(helper, mounts, path, database, uuid, subnet, app_env["MYSQL_PASSWORD"]) == config,
                    "private volumes changed")

    size = int(helper("du -sk /data | cut -f1", "--mount", data)) * 1024
    free = shutil.disk_usage(destination.parent).free
    require(free > 3 * size + 1024**3, "insufficient space")
    info = dict(source=volume, container=source_id, version=POLICY["managed"], platform=image["Architecture"],
                image=ident, target=str(destination), expectedUUID=uuid, bytes=size, available=free,
                filesystem=docker("run", "--rm", "--network", "none", "--mount",
                                  f"type=bind,src={destination.parent},dst=/out,readonly", "--entrypoint",
                                  "stat", ident, "-f", "-c", "%T", "/out"), writers=0, layout="dev" if dev else "database-only")
    print(json.dumps(info), flush=True)
    if preflight:
        return
    destination.mkdir(mode=0o700)
    directory(destination)
    info["containers"] = [target + "-restore", target + "-candidate"]
    (destination / "registration.json").write_text(json.dumps(info))
    out = f"type=bind,src={destination},dst=/out"
    helper("cd /out; touch caseProbe; test ! -e caseprobe; rm caseProbe", "--mount", out)

    def original():
        idle()
        verify_private(folder, private)
        docker("start", source_id)
        try:
            result = fingerprint(source_id, database, uuid, False)
            login = application_probe(folder, net, reg["image"], uuid)
            return result, login
        finally:
            docker("stop", "-t", "120", source_id)
            idle()

    baseline, login = original()
    print("source verified", baseline, flush=True)
    verify_private(folder, private)
    shutil.copytree(folder, destination / "private")
    verify_private(destination / "private", private)
    idle()
    helper("umask 077; cd /; tar -cf /out/cold.tar data" + (" tls cs" if dev else "") +
           "; cd /out; sha256sum cold.tar > cold.sha256", "--mount", data, "--mount", out, *private)
    for phase in ("restore", "candidate"):
        idle()
        path = destination / phase
        path.mkdir(mode=0o700)
        helper(f"cd /out; sha256sum -c cold.sha256; test -z \"$(ls -A {phase})\"; "
               f"tar -xf cold.tar -C {phase}; test -s {phase}/data/mysql.ibd; "
               f"grep -Fxq 'server-uuid={uuid}' {phase}/data/auto.cnf", "--mount", out)
        tls = ["--mount", f"type=bind,src={path}/tls,dst=/run/mysql-tls,readonly"] if dev else []
        restored = [arg for part in ("tls", "cs") for arg in
                    ("--mount", f"type=bind,src={path}/{part},dst=/{part},readonly")] if dev else []
        verify_private(destination / "private", restored)
        require(not inspect("network", net)["Containers"], "active network clients")
        candidate = docker("run", "-d", "--network", net, "--network-alias", "mysql", "--name", target + "-" + phase,
                           "--env-file", str(destination / "private/db.env"), "-e", "TZ=Asia/Shanghai",
                           "--mount", f"type=bind,src={path}/data,dst=/var/lib/mysql", *tls,
                           ident, *flags, "--super-read-only")
        try:
            require(fingerprint(candidate, database, uuid, True) == baseline, "restore mismatch")
            require(application_probe(destination / "private", net, reg["image"], uuid) == login,
                    "restored login or sample differs")
            require(fingerprint(candidate, database, uuid, True) == baseline, "new writes: isolate both sides")
        finally:
            docker("stop", "-t", "120", candidate)
        cold(inspect("container", candidate))
        verify_private(destination / "private", restored)
        print(phase, "verified and stopped", flush=True)
    require(original() == (baseline, login), "rollback mismatch")
    print("read-only cutover and rollback verified")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["preflight", "rehearse"])
    parser.add_argument("source")
    parser.add_argument("target")
    if len(sys.argv) == 1:
        parser.print_help()
    else:
        options = parser.parse_args()
        rehearse(options.source, options.target, options.action == "preflight")

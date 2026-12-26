"""在全新隔离实例验证生产镜像的迁移和撤权。仅供已批准的 Mac 验证，默认只显示帮助。"""
import argparse
import ipaddress
import json
import os
from pathlib import Path
import re
import secrets
import signal
import subprocess
import sys
import time

DEPLOY = Path(__file__).resolve().parents[1]
ROOT = DEPLOY.parents[1]
SYSTEM = {"mysql", "information_schema", "performance_schema", "sys"}


def require(condition, reason):
    if not condition:
        raise RuntimeError(reason)


def docker(*args, stdin=None, timeout=300):
    result = subprocess.run(["docker", "--context", "desktop-linux", *args],
                            input=stdin, capture_output=True, text=True, timeout=timeout)
    if result.returncode:
        raise RuntimeError(f"Docker operation {args[0]} failed ({result.returncode})")
    return result.stdout.strip()


def validate(args):
    os.umask(0o077)
    project = "pw005-" + args.role + "-" + secrets.token_hex(5)
    folder = ROOT / ".local" / "ARCH-PW-005" / args.role / project
    folder.mkdir(parents=True, mode=0o700)
    database = "pw" + secrets.token_hex(8)
    name = project + "-mysql"
    runner = project + "-migration"
    network = project + "_default"
    data = project + "_mysql_data"
    evidence = project + "-evidence"
    print(folder, flush=True)
    require(docker("context", "inspect", "desktop-linux", "--format", "{{.Endpoints.docker.Host}}")
            .startswith("unix://"), "local desktop context required")
    require(re.fullmatch(r"sha256:[0-9a-f]{64}", args.image), "pass the reviewed image ID")
    mysql = docker("image", "inspect", "mysql:8.4.6", "--format", "{{.Id}}")
    require(docker("image", "inspect", args.image, "--format", "{{.Id}}") == args.image,
            "unexpected application image")
    for kind, identifiers in [("network", [network]), ("volume", [data, evidence]),
                              ("container", [name, runner, runner + "-lock"])]:
        for ident in identifiers:
            check = subprocess.run(["docker", "--context", "desktop-linux", kind, "inspect", ident],
                                   capture_output=True, text=True)
            require(check.returncode and re.search("not found|no such", check.stderr, re.I), "resource collision")
    (folder / "db.env").write_text(
        f"MYSQL_DATABASE={database}\nMYSQL_ROOT_PASSWORD={secrets.token_hex(32)}\n"
        "MYSQL_PORT=3306\nMYSQL_HOST_PORT=3306\nMYSQL_USER=unused\nMYSQL_PASSWORD=unused\n"
    )
    (folder / "override.yml").write_text("""services:
  mysql:
    ports: !reset []
    environment:
      MYSQL_ROOT_HOST: localhost
      MYSQL_USER: !reset null
      MYSQL_PASSWORD: !reset null
    command: ["--log-bin-trust-function-creators=ON"]
networks:
  default:
    internal: true
""")
    compose = ["compose", "-p", project, "--env-file", str(folder / "db.env"),
               "-f", str(DEPLOY / "docker-compose.database-only.yml"),
               "-f", str(DEPLOY / "docker-compose.database-only.prod.yml"),
               "-f", str(folder / "override.yml")]
    config = json.loads(docker(*compose, "config", "--format", "json"))
    service = config["services"]["mysql"]
    variables = service.pop("environment")
    require(set(config["services"]) == {"mysql"} and service["container_name"] == name
            and service["image"] == "mysql:8.4.6" and not service.get("ports") and not service.get("extra_hosts")
            and set(service["networks"]) == {"default"} and config["networks"]["default"]["internal"]
            and len(service["volumes"]) == 1 and service["volumes"][0]["source"] == "mysql_data"
            and config["volumes"]["mysql_data"]["name"] == data
            and variables["MYSQL_DATABASE"] == database and variables["MYSQL_ROOT_HOST"] == "localhost"
            and not variables.get("MYSQL_USER") and not variables.get("MYSQL_PASSWORD")
            and variables["MYSQL_ROOT_PASSWORD"] in (folder / "db.env").read_text(), "unsafe compose output")
    (folder / "resources.json").write_text(json.dumps(
        dict(config=config, runner=runner, lock=runner + "-lock", mysql=mysql, image=args.image, evidence=evidence, scenario=args.scenario),
        indent=2))
    docker(*compose, "up", "--pull", "never", "-d", "--wait", "mysql")

    def sql(query):
        return docker("exec", "-i", name, "sh", "-c",
                      'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot -NB', stdin=query)

    try:
        verify(args, sql, folder, database, name, network, mysql, data, runner, evidence)
    finally:
        docker(*compose, "stop", "mysql")


def verify(args, sql, folder, database, name, network, mysql, data, runner, evidence):
    node = json.loads(docker("inspect", name))[0]
    net = json.loads(docker("network", "inspect", network))[0]
    require(node["Image"] == mysql and not node["HostConfig"]["PortBindings"]
            and [v["Name"] for v in node["Mounts"]] == [data]
            and net["Internal"] and set(net["Containers"]) == {node["Id"]}, "isolation mismatch")
    subnet = ipaddress.ip_network(net["IPAM"]["Config"][0]["Subnet"]).with_netmask
    account = f"'migrator'@'{subnet}'"
    uuid = sql("SELECT @@server_uuid")
    require(re.fullmatch("[a-f0-9-]{36}", uuid) and sql("SELECT @@version") == "8.4.6", "identity")
    (folder / "identity").write_text(f"{database} {uuid} {subnet}\n")
    if args.scenario == "extra":
        sql("CREATE DATABASE pwextra")
    schemas = set(sql("SHOW DATABASES").splitlines())
    if args.scenario == "extra" and schemas == SYSTEM | {database, "pwextra"}:
        print("extra schema detected before authorization")
        return
    require(schemas == SYSTEM | {database} and args.scenario != "extra", "unexpected schema")
    require(set(sql("SELECT CONCAT(user,'@',host,account_locked) FROM mysql.user").splitlines()) ==
            {"root@localhostN", "mysql.session@localhostY", "mysql.sys@localhostY", "mysql.infoschema@localhostY"},
            "unexpected account")
    require(sql("SELECT COUNT(*) FROM information_schema.processlist WHERE id<>connection_id() "
                "AND NOT (user='event_scheduler' AND command='Daemon')") == "0", "other sessions")
    require(sql(f"USE {database}; SELECT (SELECT COUNT(*) FROM information_schema.tables "
                "WHERE table_schema=DATABASE())+(SELECT COUNT(*) FROM information_schema.routines "
                "WHERE routine_schema=DATABASE())+(SELECT COUNT(*) FROM information_schema.events "
                "WHERE event_schema=DATABASE())") == "0", "not an empty database")
    secret = secrets.token_hex(24)
    expected = "00000000-0000-0000-0000-000000000000" if args.scenario == "wrong" else uuid
    source = (DEPLOY.parent / "backend-python/.env.docker.prod.example").read_text()
    env = {k: v.strip('"').strip("'") for k, v in (line.split("=", 1) for line in source.splitlines()
                                                   if line and not line.startswith("#") and "=" in line)}
    env.update(MYSQL_HOST="mysql", MYSQL_PASSWORD=secret, MYSQL_USER="migrator", MYSQL_DATABASE=database,
               JWT_SECRET_KEY=secrets.token_hex(32), PW_EXPECTED_DATABASE=database, PW_EXPECTED_PORT="3306",
               PW_EXPECTED_HOST="mysql", PW_EXPECTED_ACCOUNT=f"migrator@{subnet}", PW_EXPECTED_SERVER_UUID=expected,
               PW_WRITES_PAUSED="1", PW_OPERATION_ID=runner,
               ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE="/evidence/energy.json")
    if args.scenario == "missing":
        del env["ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE"]
    path = folder / "migration.env"
    path.write_text("".join(f"{key}={value}\n" for key, value in env.items()))
    docker("run", "--rm", "--network", "none", "-v", evidence + ":/evidence", args.image,
           "chmod", "700", "/evidence")
    sql(f"CREATE USER {account} IDENTIFIED BY '{secret}' ACCOUNT LOCK")
    print("before", sql(f"SHOW GRANTS FOR {account}"), flush=True)

    def interrupt(*_):
        raise InterruptedError

    signal.signal(signal.SIGTERM, interrupt)
    try:
        sql(f"GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE ON {database}.* TO {account}")
        if args.scenario != "denied":
            sql(f"GRANT SELECT,SHOW VIEW,TRIGGER,EVENT ON {database}.* TO {account}")
        sql(f"ALTER USER {account} ACCOUNT UNLOCK")
        print("during", sql(f"SHOW GRANTS FOR {account}"), flush=True)
        if args.scenario == "busy":
            docker("run", "-d", "--name", runner + "-lock", "--network", network,
                   "--env-file", str(path), args.image, "python", "-c", """
import time
from sqlalchemy import text
from database import sync_engine
with sync_engine.connect() as c:
    assert c.scalar(text("SELECT GET_LOCK(CONCAT('pw-init:',DATABASE()),0)")) == 1
    time.sleep(90)
""")
            for _ in range(30):
                if sql(f"SELECT IS_USED_LOCK('pw-init:{database}')") != "NULL":
                    break
                time.sleep(1)
            else:
                raise TimeoutError
        docker("run", "-d", "--name", runner, "--network", network, "--env-file", str(path),
               "-v", evidence + ":/evidence", args.image, "python", "main.py", "--maintenance", "schema")
        for _ in range(180):
            if docker("inspect", "-f", "{{.State.Running}}", runner) != "true":
                break
            if args.scenario == "interrupt" and '"status": "completed"' in docker("logs", runner):
                docker("stop", "-t", "1", runner)
                break
            time.sleep(1)
        else:
            raise TimeoutError
    finally:
        signal.signal(signal.SIGINT, signal.SIG_IGN)
        signal.signal(signal.SIGTERM, signal.SIG_IGN)
        require(sql("SELECT @@server_uuid") == uuid, "isolate and recover admin access")
        sql(f"ALTER USER {account} ACCOUNT LOCK")
        if args.scenario == "busy":
            try:
                docker("stop", "-t", "1", runner + "-lock")
            except RuntimeError:
                pass
        for connection in sql("SELECT ID FROM information_schema.processlist WHERE user='migrator'").splitlines():
            try:
                sql(f"KILL CONNECTION {int(connection)}")
            except RuntimeError:
                pass
        sql(f"REVOKE ALL PRIVILEGES, GRANT OPTION FROM {account}")
        require(sql("SELECT account_locked FROM mysql.user WHERE user='migrator'") == "Y"
                and not sql("SELECT ID FROM information_schema.processlist WHERE user='migrator'")
                and sql(f"SHOW GRANTS FOR {account}").split(" TO ")[0] == "GRANT USAGE ON *.*", "revocation")
        triggers = sql(f"SELECT DISTINCT event_object_table,definer FROM information_schema.triggers "
                       f"WHERE trigger_schema='{database}'")
        if triggers:
            table, definer = triggers.split("\t")
            require(table in {"plc_facts_history", "acq_plc_facts_history"}
                    and definer == env["PW_EXPECTED_ACCOUNT"], "unknown definer")
            for rights, target in [("SELECT,TRIGGER", table), ("SELECT", "acq_consumption_activation"),
                                   ("SELECT", "acq_consumption_streams"), ("INSERT", "acq_consumption_events")]:
                sql(f"GRANT {rights} ON {database}.{target} TO {account}")
        print("after", sql(f"SHOW GRANTS FOR {account}"), flush=True)
    docker("run", "--rm", "--network", network, "--env-file", str(path), args.image, "python", "-c", """
from database import sync_engine
from sqlalchemy.exc import SQLAlchemyError
try:
    sync_engine.connect()
except SQLAlchemyError as exc:
    if exc.orig.args[0] == 3118:
        raise SystemExit(0)
raise SystemExit(1)
""")
    logs = docker("logs", runner)
    exit_code = docker("inspect", "-f", "{{.State.ExitCode}}", runner)
    versions = [line for line in logs.splitlines() if line.startswith(('{"revision":', '{"stage":'))]
    (folder / "steps.jsonl").write_text("\n".join(versions) + "\n")
    print("exit", exit_code, "last", versions[-1:] or "none")
    if args.scenario == "success":
        require(exit_code == "0" and len(versions) == 40 and
                sql(f"SELECT version_num FROM {database}.alembic_version") == "e4122104c101", "head")
    elif args.scenario == "interrupt":
        require(exit_code != "0" and 0 < len(versions) < 40, "interruption")
    else:
        if args.scenario == "busy":
            require(json.loads(versions[-1])["reason"] == "busy", "wrong rejection")
        require(exit_code == "2" and not sql(f"USE {database}; SHOW TABLES"), "expected zero DDL")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", required=True, help="reviewed local sha256 image ID")
    parser.add_argument("--role", choices=("dev", "qa"), required=True)
    parser.add_argument("--scenario", choices=("success", "interrupt", "wrong", "denied", "missing", "extra", "busy"),
                        required=True)
    if len(sys.argv) == 1:
        parser.print_help()
    else:
        validate(parser.parse_args())

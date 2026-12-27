"""在全新隔离实例验证生产镜像的迁移和撤权。仅供已批准的 Mac 验证，默认只显示帮助。"""
import argparse
import hashlib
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
POLICY = json.loads((DEPLOY / "mysql-policy.json").read_text())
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


def application_probe(folder, network, image, uuid, seed=False):
    """在登记的独占内网验证真实应用账号、登录和同一业务样本。"""
    code = """
import asyncio, httpx, json, os, sys
from main import app
from database import sync_engine
password, uuid, seed = json.load(sys.stdin)
with sync_engine.connect() as db:
    assert db.exec_driver_sql('SELECT @@server_uuid').scalar() == uuid
    assert db.exec_driver_sql('SELECT CURRENT_USER()').scalar().startswith('pwapp@')
async def run():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url='http://localhost/api/v1/') as c:
        assert (await c.get('auth/me')).status_code == 401
        token=(await c.post('auth/login',json={'username':'admin','password':password})).raise_for_status().json()['data']['accessToken']
        c.headers['Authorization']='Bearer '+token
        assert (await c.get('auth/me')).raise_for_status().json()['data']['role']=='admin'
        sample={'taskNo':'PW009-COLD','remark':'synthetic','priority':4}
        if seed:
            (await c.post('plans/upsert',json=sample)).raise_for_status()
        row=(await c.get('plans/by-taskno/'+sample['taskNo'])).raise_for_status().json()['data']
        assert all(row[k]==v for k,v in sample.items()) and row['productionStatus']=='new'
        assert row['createdAt'].endswith('+08:00')
        os.write(1, ('\\nlogin and sample verified '+row['createdAt']+'\\n').encode())
asyncio.run(run())
"""
    output = docker("run", "--rm", "-i", "--network", network,
                    "--mount", f"type=bind,src={folder}/app.env,dst=/app/.env,readonly",
                    image, "python", "-c", code,
                    stdin=json.dumps([(folder / "initial-admin.txt").read_text().strip(), uuid, seed]))
    result = next((line for line in output.splitlines() if line.startswith("login and sample verified ")), "")
    require(result, "application login or sample mismatch")
    print(result, flush=True)
    return result


def validate(args):
    os.umask(0o077)
    sample = "archpw009-" + args.role + "-" + secrets.token_hex(5)
    folder = ROOT / ".local" / "ARCH-PW-009" / args.role / sample
    folder.mkdir(parents=True, mode=0o700)
    dev = args.layout == "dev"
    database = "pw" + (hashlib.sha256(sample.encode()).hexdigest()[:12] if dev else secrets.token_hex(8))
    project = database + "db" if dev else sample
    if args.subnet:
        require(ipaddress.ip_network(args.subnet).is_private and
                re.fullmatch(r"10\.246\.9[45]\.0/24", args.subnet), "expected dedicated rehearsal subnet")
    name = project + "-mysql"
    runner = project + "-migration"
    network = project + "_default"
    data = project + "_mysql_data"
    evidence = project + "-evidence"
    print(folder, flush=True)
    require(docker("context", "inspect", "desktop-linux", "--format", "{{.Endpoints.docker.Host}}")
            .startswith("unix://"), "local desktop context required")
    require(re.fullmatch(r"sha256:[0-9a-f]{64}", args.image), "pass the reviewed image ID")
    mysql = docker("image", "inspect", "mysql:" + args.version, "--format", "{{.Id}}")
    require(docker("image", "inspect", args.image, "--format", "{{.Id}}") == args.image,
            "unexpected application image")
    for kind, identifiers in [("network", [network]), ("volume", [data, evidence]),
                              ("container", [name, runner, runner + "-lock"])]:
        for ident in identifiers:
            check = subprocess.run(["docker", "--context", "desktop-linux", kind, "inspect", ident],
                                   capture_output=True, text=True)
            require(check.returncode and re.search("not found|no such", check.stderr, re.I), "resource collision")
    (folder / "db.env").write_text(
        f"COMPOSE_PROJECT_NAME={project}\nMYSQL_DATABASE={database}\nMYSQL_ROOT_PASSWORD={secrets.token_hex(32)}\n"
        "MYSQL_PORT=3306\nMYSQL_HOST_PORT=3306\nMYSQL_USER=unused\nMYSQL_PASSWORD=unused\n"
    )
    (folder / "override.yml").write_text("""services:
  mysql:
    image: mysql:VERSION
    ports: !reset []
    environment:
      MYSQL_ROOT_HOST: localhost
      MYSQL_USER: !reset null
      MYSQL_PASSWORD: !reset null
    command: ["--log-bin-trust-function-creators=ON"]
networks:
  default:
    internal: true
""".replace("VERSION", args.version))
    compose = ["compose", "-p", project, "--env-file", str(folder / "db.env"),
               "-f", str(DEPLOY / "docker-compose.database-only.yml"),
               "-f", str(DEPLOY / "docker-compose.database-only.prod.yml"),
               "-f", str(folder / "override.yml")]
    if args.layout == "dev":
        require(args.version == POLICY["managed"], "Dev uses the managed version")
        compose = compose[:5] + ["-f", str(DEPLOY / "docker-compose.dev.yml")]
    if args.subnet:
        overlay = folder / "ipam.yml"
        overlay.write_text(json.dumps({"networks": {"default": {"ipam": {"config": [{"subnet": args.subnet}]}},
                                                   **({"web": {"ipam": {"config": [{"subnet": "10.246.103.0/24"}]}}} if dev else {})}}))
        compose.extend(["-f", str(overlay)])
    config = json.loads(docker(*compose, "config", "--format", "json"))
    service = config["services"]["mysql"]
    variables = service.pop("environment")
    require(set(config["services"]) == {"mysql"} and service["container_name"] == name
            and service["image"] == "mysql:" + args.version and not service.get("ports") and not service.get("extra_hosts")
            and set(service["networks"]) == {"default"} and config["networks"]["default"]["internal"]
            and len(service["volumes"]) == (2 if args.layout == "dev" else 1) and service["volumes"][0]["source"] == "mysql_data"
            and config["volumes"]["mysql_data"]["name"] == data
            and variables["MYSQL_DATABASE"] == database and variables["MYSQL_ROOT_HOST"] == "localhost"
            and not variables.get("MYSQL_USER") and not variables.get("MYSQL_PASSWORD")
            and variables["MYSQL_ROOT_PASSWORD"] in (folder / "db.env").read_text(), "unsafe compose output")
    (folder / "resources.json").write_text(json.dumps(
        dict(config=config, sample=sample, layout=args.layout, runner=runner, lock=runner + "-lock", mysql=mysql, image=args.image, evidence=evidence, scenario=args.scenario),
        indent=2))
    if args.layout == "dev":
        subprocess.run(["node", "--input-type=module", "-e", """
import {certificates} from './windows/csharp.mjs'
certificates(JSON.parse(process.argv[1]))
""", json.dumps(dict(site=str(folder), project=project, tls=database+"-tls", mysql=mysql,
                    maintenance=args.image))], cwd=DEPLOY, check=True)
    docker(*compose, "up", "--pull", "never", "-d", "--wait", "mysql")
    registration = folder / "resources.json"
    registration.write_text(json.dumps({**json.loads(registration.read_text()),
        "container": docker("inspect", "-f", "{{.Id}}", name),
        "network": docker("network", "inspect", "-f", "{{.Id}}", network)}, indent=2))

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
            and {v["Name"] for v in node["Mounts"]} ==
            ({data, database + "-tls"} if args.layout == "dev" else {data})
            and net["Internal"] and set(net["Containers"]) == {node["Id"]}, "isolation mismatch")
    subnet = ipaddress.ip_network(net["IPAM"]["Config"][0]["Subnet"]).with_netmask
    account = f"'migrator'@'{subnet}'"
    uuid = sql("SELECT @@server_uuid")
    require(re.fullmatch("[a-f0-9-]{36}", uuid) and sql("SELECT @@version") == args.version, "identity")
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
        for _ in range(900):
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
        source = str(ipaddress.ip_network(subnet)) if args.layout == "dev" else subnet
        user = f"'pwapp'@'{source}'"
        password = secrets.token_hex(24)
        sql(f"CREATE USER {user} IDENTIFIED BY '{password}'; "
            f"GRANT SELECT,INSERT,UPDATE,DELETE ON {database}.* TO {user}")
        env.update(MYSQL_USER="pwapp", MYSQL_PASSWORD=password, ADMIN_BOOTSTRAP_ENABLED="True",
                   ADMIN_BOOTSTRAP_PASSWORD="Aa1!" + secrets.token_hex(8))
        app = folder / "app.env"
        app.write_text("".join(f"{key}={value}\n" for key, value in env.items()))
        result = docker("run", "--rm", "--network", network, "--env-file", str(app), args.image,
                        "python", "main.py", "--maintenance", "bootstrap-users")
        require("status=created username=admin" in result, "admin bootstrap")
        (folder / "initial-admin.txt").write_text(env["ADMIN_BOOTSTRAP_PASSWORD"])
        env.update(ADMIN_BOOTSTRAP_ENABLED="False", ADMIN_BOOTSTRAP_PASSWORD="", API_PERMISSION_MODE="actions")
        app.write_text("".join(f"{key}={value}\n" for key, value in env.items()
                               if not key.startswith(("PW_", "ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE"))))
        if args.layout == "dev":
            (folder / "identity.txt").write_text(f"{database} {uuid} {source} {args.image}\n")
            (folder / "migration.jsonl").write_bytes((folder / "steps.jsonl").read_bytes())
            subprocess.run(["node", "--input-type=module", "-e", """
import {runtime} from './windows/csharp.mjs'
import {docker,read,vacant} from './windows/common.mjs'
import {parseEnv} from 'node:util'
const [id,uuid,source,site,image]=process.argv.slice(1)
const project=id+'db',volume=project+'_cs_private'
const doc=runtime({id,uuid,source,mode:'Daily'},parseEnv(read(site+'/app.env')).MYSQL_PASSWORD,{})
vacant('volume',volume)
docker(['volume','create','--label','com.docker.compose.project='+project,'--label','com.docker.compose.volume=cs_private',volume])
docker(['run','--rm','-i','--network','none','-v',volume+':/private',image,'sh','-ec',
 'umask 077; IFS= read -r config; printf %s "$config" > /private/runtime.json; cat > /private/ca.pem; chmod 400 /private/*; chmod 700 /private'],
 {input:JSON.stringify(doc)+'\\n'+read(site+'/ca.pem')})
""", database, uuid, source, str(folder), args.image], cwd=DEPLOY, check=True)
            (folder / "ready").write_text(uuid)
            (folder / "pair").write_text("python-ts")
        print("admin created")
        if args.version == POLICY["managed"]:
            application_probe(folder, network, args.image, uuid, seed=True)
    elif args.scenario == "interrupt":
        require(exit_code != "0" and 0 < len(versions) < 40, "interruption")
    else:
        if args.scenario == "minimum":
            require(json.loads(versions[-1])["reason"] == "full_chain_requires_mysql_8_0_29_trigger_if_not_exists",
                    "unexpected refusal")
        if args.scenario == "busy":
            require(json.loads(versions[-1])["reason"] == "busy", "wrong rejection")
        require(exit_code == "2" and not sql(f"USE {database}; SHOW TABLES"), "expected zero DDL")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--subnet", help="registered private rehearsal IPv4 /24")
    parser.add_argument("--layout", choices=("dev", "database-only"), default="database-only")
    parser.add_argument("--version", default=POLICY["managed"], choices=(
        POLICY["managed"], POLICY["externalBaseline"], POLICY["fullChainMinimum"],
        POLICY["runtimeMinimum"], "8.0.28", "8.0.16"))
    parser.add_argument("--image", required=True, help="reviewed local sha256 image ID")
    parser.add_argument("--role", choices=("dev", "qa"), required=True)
    parser.add_argument("--scenario", choices=("success", "minimum", "interrupt", "wrong", "denied", "missing", "extra", "busy"),
                        required=True)
    if len(sys.argv) == 1:
        parser.print_help()
    else:
        validate(parser.parse_args())

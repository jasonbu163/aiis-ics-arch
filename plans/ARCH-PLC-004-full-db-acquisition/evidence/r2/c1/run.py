"""ARCH-PLC-004 r2 专属本机 MySQL + 真实 HTTP 演练。仅接受新建的任务库。"""

import argparse
import hashlib
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import httpx
import pymysql

ROOT = Path(__file__).resolve().parents[5]
BASE = "02791c400e42283d85a4cc9cba2d37a1e203aaa0"
PRE = "c716ab3d90ef"
REV = "e4122104c101"
H = "acq_plc_facts_history"
L = "acq_plc_facts_latest"
E = "acq_consumption_events"
S = "acq_consumption_streams"
API = "/integration/plc-facts/"
CAP = API + "v3/capabilities"
DETAIL = "/acquisition-data/history/"
LATEST = "/acquisition-data/latest?plcId=PLC-A&dbNumber=21"
ADMIN = "/admin/acquisition-sources"
CID = str(uuid.uuid4())
CON = "/acquisition-consumers/" + CID
TOKEN = uuid.uuid4().hex
AUTH = {"Authorization": "Bearer " + TOKEN}
SH = ZoneInfo("Asia/Shanghai")
REPORT = []


def record(**item):
    REPORT.append(item)
    print(json.dumps(item), flush=True)


def snapshot(old):
    target = work / "source" / ("old" if old else "new")
    target.mkdir(parents=True)
    backend = ROOT / "platform-world/backend-python"
    if old:
        data = subprocess.check_output(
            ["git", "archive", BASE + ":platform-world/backend-python"], cwd=ROOT
        )
        subprocess.run(["tar", "-xf", "-"], cwd=target, input=data, check=True)
    else:
        for raw in subprocess.check_output(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
            cwd=backend,
        ).split(b"\0"):
            name = os.fsdecode(raw)
            if name.endswith(".py") or name in ("alembic.ini", "pyproject.toml"):
                if (backend / name).is_file():
                    (target / name).parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(backend / name, target / name)
    assert not (target / ".env").exists()
    shutil.copyfile(backend / ".env.example", target / ".env")
    return target


def environment(db):
    sid = cfg["server_uuid"]
    window = f"{db}:{sid}"
    (work / "profile.json").write_text(
        json.dumps(
            {
                "target": dict(
                    alias="isolated", serverUuid=sid, schema=db, schemaRevision=PRE
                )
            }
        )
    )
    (work / "grant.json").write_text(
        json.dumps(
            {
                "grants": [
                    dict(
                        sha256=hashlib.sha256(TOKEN.encode()).hexdigest(),
                        consumerId=CID,
                        plcId="PLC-A",
                        dbNumber=21,
                        permissions=["create", "run", "lease", "read"],
                    )
                ]
            }
        )
    )
    (work / "grant.json").chmod(0o600)
    env = dict(
        PATH=os.environ["PATH"],
        HOME=str(work),
        TMPDIR=str(work),
        TZ="Asia/Shanghai",
        MYSQL_USER=cfg["user"],
        MYSQL_PASSWORD=cfg["password"],
        MYSQL_DATABASE=db,
        MYSQL_HOST=cfg["host"],
        MYSQL_PORT=str(cfg["port"]),
        PLC_FACTS_V2_ENABLED="true",
        PLC_FACTS_V2_PROFILE_FILE=str(work / "profile.json"),
        ACQ_CONSUMPTION_CREDENTIALS_FILE=str(work / "grant.json"),
        ACQ_REGISTRY_R3_EMPTY_CONFIRMED="1",
        TASK_R2_HISTORY_TIME_VERIFIED="Asia/Shanghai",
        ACQ_TABLE_NAMES_WINDOW_CONFIRMED=window + ":f0a2b4c6d8e1",
        ENERGY_PRICING_WRITE_WINDOW=window + ":UTC",
        ENERGY_PRICE_RETIRE_WRITE_WINDOW=window + ":7cb6e40f3d19",
        ISOLATED_UUID=sid,
    )
    for prefix in "ACQ_FACTS ACQ_RETIREMENT ACQ_CONSUMPTION ACQ_REGISTRY ACQ_TABLE_NAMES ENERGY_CURVE ENERGY_CURVE_MULTI_METER ENERGY_METER ENERGY_PRICING ENERGY_SAMPLING_GROUP ENERGY_TASK_USAGE ENERGY_WRITE ENERGY_PRICE_RETIRE MAINT_RETIRE OBS_RECEIPT OBS_RETIREMENT OBS_WRITE QUALITY".split():
        env[prefix + "_EXPECTED_SCHEMA"] = db
        env[prefix + "_EXPECTED_SERVER_UUID"] = sid
    for prefix in ("TASK_CUTOVER", "TASK_R2"):
        env[prefix + "_SCHEMA"] = db
        env[prefix + "_SERVER_UUID"] = sid
    for prefix in ("TASK_CUTOVER", "TASK_R2", "ACQ_FACTS"):
        env[prefix + "_OPERATION_ID"] = "ARCH-PLC-004-" + db
    for prefix in ("ACQ_CONSUMPTION", "OBS_RETIREMENT", "OBS_RECEIPT"):
        env[prefix + "_WINDOW_CONFIRMED"] = window
    env["ENERGY_CURVE_MULTI_METER_WINDOW_CONFIRMED"] = window + ":upgrade"
    env["ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE"] = str(work / (db + ".json"))
    return env


def sql(query, args=None):
    with conn.cursor() as cur:
        cur.execute(query, args)
        return cur.fetchall()


def scalar(query, args=None):
    return sql(query, args)[0][0]


def run(mode, *args, old=False, background=False):
    folder = legacy if old else current
    command = [
        sys.executable,
        "-B",
        str(Path(__file__).with_name("service.py")),
        mode,
        *args,
    ]
    opts = dict(cwd=folder, env=env, stdout=log, stderr=log)
    if background:
        return subprocess.Popen(command, **opts)
    subprocess.run(command, check=True, **opts)


@contextmanager
def server(old=False):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    proc = run("serve", str(port), old=old, background=True)
    try:
        with httpx.Client(
            base_url=f"http://127.0.0.1:{port}/api/v1", trust_env=False, timeout=20
        ) as client:
            for _ in range(200):
                if proc.poll() is not None:
                    raise RuntimeError("server startup failed")
                try:
                    if client.get("/ready").status_code == 200:
                        break
                except httpx.ConnectError:
                    pass
                time.sleep(0.1)
            else:
                raise TimeoutError("startup")
            record(service="old" if old else "new", pid=proc.pid, port=port)
            yield client
    finally:
        if proc.poll() is None:
            proc.terminate()
        proc.wait(timeout=15)
        record(stopped=proc.pid)


def request(client, path, status=200, method="GET", **kwargs):
    r = client.request(method, path, **kwargs)
    record(
        path=path.replace(CID, "{id}"),
        method=method,
        status=r.status_code,
        responseBytes=len(r.content),
        ms=round(r.elapsed.total_seconds() * 1000, 2),
        error=r.json().get("errorCode"),
    )
    assert r.status_code == status, (path, r.status_code, r.text[:400])
    return r.json().get("data")


def sample(seq, n=1, v=3, start=0, gen="gen-a", db=21, types=None):
    now = datetime.now(SH).isoformat(timespec="milliseconds")
    points = []
    for i in range(n):
        t = types[i] if types else "INT"
        value = (
            "A" * int(t[7:-1])
            if t.startswith("STRING")
            else {"BOOL": True, "INT": -32768, "REAL": -123.25}[t]
        )
        points.append(
            dict(
                pointId=f"P{i + start:04}",
                name="",
                dataType=t,
                value=value,
                quality="good",
                observedAt=now,
            )
        )
    return dict(
        contractVersion=f"plc-facts/v{v}",
        instanceId="daa-a",
        sampleId=f"s-{seq}",
        plcId="PLC-A",
        dbNumber=db,
        groupId="g",
        configRevision="r",
        sourceGeneration=gen,
        sourceSeq=str(seq),
        points=points,
    )


def encode(body):
    return json.dumps(body, separators=(",", ":")).encode()


def post(c, body, status=200, *, v=None, size=None, chunk=False, headers=None):
    v = v or int(body["contractVersion"][-1])
    raw = encode(body)
    if size:
        assert size >= len(raw)
        raw = raw.ljust(size)
    record(
        version=v,
        points=len(body["points"]),
        bytes=len(raw),
        chunked=chunk,
        seq=body["sourceSeq"],
    )
    return request(
        c,
        API + ("v3/" if v == 3 else "") + "samples",
        status,
        "POST",
        headers={"Content-Type": "application/json", **(headers or {})},
        content=(iter([raw[:1024], raw[1024:]]) if chunk else raw),
    )


def setup():
    global env
    for kind in ("fresh", "upgrade"):
        db = f"arch_plc004_{args.role}_{kind}_{args.tag}"
        sql(f"CREATE DATABASE `{db}` CHARACTER SET utf8mb4")
        conn.select_db(db)
        env = environment(db)
        record(database=db)
        run("upgrade", REV if kind == "fresh" else PRE)
        assert scalar("select version_num from alembic_version") == (
            REV if kind == "fresh" else PRE
        )
        if kind == "fresh":
            with server() as c:
                request(c, CAP)


def state():
    return tuple(sql(f"select * from {table} order by 1,2,3") for table in (H, L, E, S))


def migration():
    first = sample(1, 512, 2)
    with server(old=True) as c:
        before = state()
        request(c, CAP, 404)
        assert state() == before
        source = request(
            c,
            ADMIN,
            200,
            "POST",
            json=dict(
                instanceId="daa-a",
                sourceType="daa",
                plcId="PLC-A",
                sourceGeneration="gen-a",
            ),
        )["source"]
        post(c, first)
        post(c, sample(2, 513, 2), 422)
    identity = sql(f"select * from {H}")
    assert (
        scalar(f"select hex(content_hash) from {H}").lower()
        == hashlib.sha256(encode(first)).hexdigest()
    )
    run("guard", REV)
    for defect in ("missing", "wrong", "interrupted"):
        if defect != "missing":
            kind = (
                "INT"
                if defect == "wrong"
                else "VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin"
            )
            sql(f"alter table {H} add column ingest_contract {kind} NULL DEFAULT NULL")
            run(defect, REV)
        assert scalar("select version_num from alembic_version") == PRE
        if defect != "interrupted":
            before = state()
            with server() as c:
                request(c, CAP, 503)
                request(c, LATEST, 503)
                post(c, sample(2), 503)
                post(c, sample(2, v=2), 503)
            assert state() == before
        if defect != "missing":
            assert not scalar(f"select count(ingest_contract) from {H}")
            sql(f"alter table {H} drop column ingest_contract")
        record(rehearsal=defect, revision=PRE)
    run("upgrade", REV)
    assert sql(f"select * from {H}") == tuple(row + (None,) for row in identity)
    with server(old=True) as c:
        post(c, sample(2, 2, 2, 512))
        assert len(request(c, LATEST)["items"]) == 514
    assert sql(f"select ingest_contract from {H}") == ((None,), (None,))
    (current / "alembic/versions/fixture_successor.py").write_text(
        f"revision='a00000000001'\ndown_revision='{REV}'\ndef upgrade(): pass\ndef downgrade(): pass\n"
    )
    run("upgrade", "a00000000001")
    assert scalar("select version_num from alembic_version") == "a00000000001"
    with server() as c:
        assert post(c, first)["outcome"] == "duplicate"
        assert request(c, DETAIL + "1?fullSample=true")["ingestContract"] is None
        assert "ingestContract" not in request(c, DETAIL + "1")
        post(c, sample(3, 1, 2, 514))
        assert len(request(c, LATEST)["items"]) == 515
        assert (
            scalar(f"select ingest_contract from {H} where source_seq=3")
            == "plc-facts/v2"
        )
        try:
            sql(f"update {H} set ingest_contract='future' where source_seq=3")
        except pymysql.err.OperationalError as exc:
            assert exc.args == (1644, "acq006 immutable history")
            record(immutableHistory=True)
        else:
            raise AssertionError("unguarded history")
    return source


def read_protection(c):
    target = dict(instanceId="sma-a", plcId="PLC-B", sourceGeneration="gen-b")
    request(c, ADMIN, 200, "POST", json=dict(target, sourceType="external"))
    request(
        c,
        CON,
        200,
        "PUT",
        headers=AUTH,
        json=dict(
            plcId="PLC-A",
            dbNumber=21,
            startMode="now",
            target=dict(target, dbNumber=22, kind="plc-facts-v2"),
        ),
    )
    request(
        c,
        CON + "/run-state",
        200,
        "PUT",
        headers=AUTH,
        json=dict(operationId=str(uuid.uuid4()), desiredState="running"),
    )
    lease = request(
        c,
        CON + "/lease",
        200,
        "POST",
        headers=AUTH,
        json=dict(operationId=str(uuid.uuid4()), workerId="test", action="acquire"),
    )
    headers = {
        **AUTH,
        "X-Consumer-Lease-Id": lease["leaseId"],
        "X-Consumer-Lease-Generation": lease["leaseGeneration"],
    }
    body = sample(4, 513)
    body["points"][-1].update(dataType="STRING[10]", value="TASK1")
    post(c, body)
    path = DETAIL + str(scalar(f"select id from {H} where source_seq=4"))
    cursor = scalar("select last_confirmed_seq from acq_consumers")
    request(c, path, 409)
    request(c, CON + "/next", 409, headers=headers)
    detail = request(c, path + "?fullSample=true")
    nxt = request(c, CON + "/next?fullSample=true", headers=headers)
    assert detail == nxt["sample"] and detail["ingestContract"] == "plc-facts/v3"
    assert detail["points"] == body["points"]
    assert cursor == scalar("select last_confirmed_seq from acq_consumers")
    run("observation", body["sampleId"])
    post(c, dict(sample(5), **target, dbNumber=22), 403)
    post(c, sample(5), 422, headers={"X-Consumer-Id": CID})
    latest = request(c, LATEST)["items"]
    assert len(latest) == 515 and {x["sourceSeq"] for x in latest} == {"2", "3", "4"}


def boundaries(c):
    data = request(c, CAP)
    assert (
        data["maxBodyBytes"] == 1048576
        and data["maxPoints"] == 1024
        and data["contractVersion"] == "plc-facts/v3"
        and data["samplePath"] == "/api/v1" + API + "v3/samples"
    )
    before = state()
    for v in (2, 3):
        for count in (0, 1025):
            post(c, sample(5, count, v), 422)
        post(c, sample(5, v=v), 422, v=5 - v)
        post(c, sample(5, v=v), 415, headers={"Content-Type": "text/plain"})
    invalid = sample(5, 2)
    invalid["points"][1]["pointId"] = "P0000"
    post(c, invalid, 422)
    invalid = sample(5)
    invalid["points"][0]["value"] = 32768
    post(c, invalid, 422)
    invalid["points"][0].update(value=1, observedAt="2020-01-01T01:00:00.000+08:00")
    post(c, invalid, 410)
    assert state() == before
    for v, max_bytes in ((2, 524288), (3, 1048576)):
        for n in (1, 512, 513, 1024):
            post(c, sample(v * 10000 + n, n, v), 422 if v == 2 and n > 512 else 200)
        for delta in (-1, 0, 1):
            for chunk in (False, True):
                seq = v * 10000 + 2000 + delta * 2 + int(chunk)
                body = sample(seq, v=v)
                post(
                    c,
                    body,
                    413 if delta > 0 else 200,
                    size=max_bytes + delta,
                    chunk=chunk,
                )
                digest = sql(
                    f"select content_hash from {H} where source_seq=%s", (seq,)
                )
                assert bool(digest) == (delta <= 0)
                if digest:
                    assert (
                        digest[0][0]
                        == hashlib.sha256(
                            encode(body).ljust(max_bytes + delta)
                        ).digest()
                    )
    fixture = (
        ROOT / "automation-world/shared/tia-import-core/fixtures/synthetic778.tsv"
    ).read_text()
    for seq, types in [
        (40000, [line.split("\t")[1] for line in fixture.splitlines()]),
        (40001, ["BOOL"] * 34 + ["INT"] * 481 + ["REAL"] * 251 + ["STRING[254]"] * 12),
    ]:
        assert len(types) == 778
        body = sample(seq, 778, types=types)
        post(c, body)
        key = scalar(f"select id from {H} where source_seq=%s", (seq,))
        assert (
            request(c, DETAIL + str(key) + "?fullSample=true")["points"]
            == body["points"]
        )
    post(c, sample(39999))
    assert request(c, LATEST + "&pointId=P0000")["items"][0]["sourceSeq"] == "40001"


def atomic(c):
    body = sample(50000, 1024)
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda _: post(c, body), range(2)))
    assert sorted(r["outcome"] for r in results) == ["created", "duplicate"]
    assert scalar(f"select count(*) from {H} where source_seq=50000") == 1
    assert scalar(f"select count(*) from {E} where sample_id='s-50000'") == 1
    post(c, dict(body, groupId="different"), 409)
    post(c, dict(body, sampleId="new"), 409)
    post(c, sample(50000, 1, 2), 409)
    post(c, dict(sample(50001), sampleId="s-50000"), 409)
    # 无需客户端读取回执即可凭相同原文重试。
    lost = sample(50002)
    with c.stream(
        "POST",
        API + "v3/samples",
        content=encode(lost),
        headers={"Content-Type": "application/json"},
    ) as response:
        assert response.status_code == 200
    assert post(c, lost)["outcome"] == "duplicate"
    for table in (E, L):
        before = state()
        sql(
            f"CREATE TRIGGER fail_write BEFORE INSERT ON {table} FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='synthetic failure'"
        )
        try:
            post(c, sample(50003, 1024), 503)
            assert state() == before
            record(rolledBack=table)
        finally:
            sql("DROP TRIGGER fail_write")
    # 在最后一个点人为持有排他锁，验证未提交的前序批次不可见。
    previous = request(c, LATEST)["items"]
    sql("start transaction")
    sql(
        f"select point_id from {L} where plc_id='PLC-A' and db_number=21 and point_id='P1023' for update"
    )
    with ThreadPoolExecutor(1) as pool:
        future = pool.submit(post, c, sample(50004, 1024))
        try:
            for _ in range(200):
                if int(
                    sql("SHOW GLOBAL STATUS LIKE 'Innodb_row_lock_current_waits'")[0][1]
                ):
                    break
                time.sleep(0.01)
            else:
                raise AssertionError("writer did not wait")
            assert not future.done()
            assert request(c, LATEST)["items"] == previous
        finally:
            conn.commit()
        future.result()
    latest = request(c, LATEST)["items"]
    assert len(latest) == 1024 and all(p["sourceSeq"] == "50004" for p in latest)
    record(
        visiblePointsAfterCommit=len(latest),
        lockWaits=int(sql("SHOW GLOBAL STATUS LIKE 'Innodb_row_lock_waits'")[0][1]),
        rowLockMs=int(sql("SHOW GLOBAL STATUS LIKE 'Innodb_row_lock_time'")[0][1]),
    )


def takeover(c, source):
    expected = {
        k: source[k] for k in ("instanceId", "sourceGeneration", "registrationRevision")
    }
    request(
        c,
        ADMIN,
        200,
        "PATCH",
        json=dict(
            plcId="PLC-A",
            action="takeover",
            expected=expected,
            confirmTakeover=True,
            replacement=dict(
                sourceType="daa", instanceId="daa-a", sourceGeneration="gen-c"
            ),
        ),
    )
    post(c, sample(50005), 403)
    post(c, sample(50006, 1, gen="gen-c"))
    items = request(c, LATEST)["items"]
    assert len(items) == 1 and items[0]["sourceGeneration"] == "gen-c"
    # 用独立 DB 流，令首点先过期，避免其他样本挡住清理水位。
    mixed = sample(50007, 2, gen="gen-c", db=33)
    when = scalar(
        "select date_sub(date_add(now(3),interval 86405 second),interval 3 month)"
    )
    mixed["points"][0]["observedAt"] = (
        when.isoformat(timespec="milliseconds") + "+08:00"
    )
    post(c, mixed)
    wait = (
        scalar(
            f"select timestampdiff(microsecond,now(6),expires_at) from {H} where sample_id='s-50007'"
        )
        / 1e6
    )
    assert 0 < wait < 10
    time.sleep(wait + 0.1)
    run("cleanup", "apply")
    assert not scalar(f"select count(*) from {H} where sample_id='s-50007'")
    items = request(c, LATEST.replace("=21", "=33"))["items"]
    assert [p["pointId"] for p in items] == ["P0001"]


def main():
    global cfg, work, current, legacy, args, conn, log
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--role", required=True, choices=["dev", "qa"])
    parser.add_argument("--tag", required=True)
    if len(sys.argv) == 1:
        parser.print_help()
        return
    args = parser.parse_args()
    if not __debug__ or not re.fullmatch("[a-z0-9]{1,12}", args.tag):
        raise ValueError("strict assertions and unique tag required")
    home = ROOT / ".local/ARCH-PLC-004/r2" / args.role
    cfg = json.loads((home / "mysql.json").read_text())
    assert (
        cfg["host"] == "127.0.0.1"
        and cfg["port"] == dict(dev=35441, qa=35442)[args.role]
        and cfg["user"] == "plc004"
    )
    work = home / "integration" / args.tag
    work.mkdir(parents=True)
    current = snapshot(False)
    legacy = snapshot(True)
    with (
        (work / "run.log").open("w") as log,
        pymysql.connect(
            **{k: cfg[k] for k in ("host", "port", "user", "password")}, autocommit=True
        ) as conn,
    ):
        version, sid, offset = sql(
            "select version(),@@server_uuid,timestampdiff(second,utc_timestamp(),now())"
        )[0]
        assert (
            version.split("-")[0] == "8.4.6"
            and sid == cfg["server_uuid"]
            and offset == 28800
        )
        record(
            version=version,
            offset=offset,
            uuidVerified=True,
            legacy=BASE,
            maxAllowedPacket=scalar("select @@max_allowed_packet"),
        )
        setup()
        source = migration()
        with server() as c:
            read_protection(c)
            boundaries(c)
            atomic(c)
            takeover(c, source)
        run("downgrade", PRE)
        assert scalar("select version_num from alembic_version") == REV
        record(downgradeBlocked=True)
        metrics = [
            json.loads(x) for x in (work / "metrics.jsonl").read_text().splitlines()
        ]
        for key in ("queryPacketBytes", "commitMs"):
            values = sorted(m[key] for m in metrics if key in m)
            record(
                metric=key,
                count=len(values),
                max=values[-1],
                median=values[len(values) // 2],
            )
        (work / "report.json").write_text(json.dumps(REPORT, indent=2) + "\n")


if __name__ == "__main__":
    main()

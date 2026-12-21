"""AC07 · 仅在已授权的任务专属隔离 MySQL 和本机回环上运行。"""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import uuid
import pymysql

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "c1"))
import run as r  # noqa: E402

KINDS = "original pressure compact precision legacy".split()


def launch(role, tag):
    home = r.ROOT / ".local/ARCH-PLC-004/r2" / role
    cfg = r.cfg = json.loads((home / "mysql.json").read_text())
    assert (
        cfg["host"] == "127.0.0.1"
        and cfg["port"] == dict(dev=35441, qa=35442)[role]
        and cfg["user"] == "plc004"
    )
    assert re.fullmatch("a([7-9]|1[0-9]|2[0-4])", tag)
    work = r.work = home / "c3chain" / tag
    work.mkdir(parents=True)
    db = f"arch_plc004_{role}_fresh_{tag}"
    with (
        pymysql.connect(
            **{k: cfg[k] for k in ("host", "port", "user", "password")}, autocommit=True
        ) as conn,
        (work / "run.log").open("w") as log,
    ):
        r.conn = conn
        r.log = log
        version, sid, off = r.sql(
            "select version(),@@server_uuid,timestampdiff(second,utc_timestamp(),now())"
        )[0]
        assert (
            version.split("-")[0] == "8.4.6"
            and sid == cfg["server_uuid"]
            and off == 28800
        )
        r.current = r.snapshot(False)
        r.sql(f"create database `{db}` character set utf8mb4")
        conn.select_db(db)
        r.env = r.environment(db)
        r.run("upgrade", r.REV)
        clients = {
            k: dict(token=uuid.uuid4().hex, cid=str(uuid.uuid4())) for k in KINDS
        }
        grants = [
            dict(
                sha256=hashlib.sha256(v["token"].encode()).hexdigest(),
                consumerId=v["cid"],
                plcId="plc-" + k,
                dbNumber=1,
                permissions="create read run lease pending ack target".split(),
            )
            for k, v in clients.items()
        ]
        (work / "grant.json").write_text(json.dumps(dict(grants=grants)))
        with (work / "clients.json").open("x") as f:
            os.fchmod(f.fileno(), 0o600)
            json.dump(clients, f)
        with r.server() as c:
            samples = []
            for k in KINDS:
                source = dict(
                    instanceId="instance-" + k,
                    plcId="plc-" + k,
                    sourceGeneration="generation-" + k,
                )
                r.request(c, r.ADMIN, 200, "POST", json=dict(source, sourceType="daa"))
                if k == "legacy":
                    r.post(c, dict(r.sample(1, 2, 2, db=1), **source))
                    continue
                env = dict(
                    os.environ,
                    TMPDIR=str(work),
                    CARGO_TARGET_DIR=str(home / "daa-target"),
                    DAA_C2_PORT=str(c.base_url.port),
                    DAA_C2_KIND=k,
                    DAA_C2_RUN="SYNTHETIC_LOOPBACK",
                )
                subprocess.run(
                    "cargo test --locked --offline --lib ac06_worker_external_loopback -- --ignored --nocapture".split(),
                    cwd=r.ROOT / "automation-world/data-acquisition-agent/src-tauri",
                    env=env,
                    check=True,
                    stdout=log,
                    stderr=log,
                )
                folder = work / (k + "-worker")
                raw = (folder / "sample.json").read_bytes()
                sample = json.loads(raw)
                ident, digest = r.sql(
                    f"select id,hex(content_hash) from {r.H} where sample_id=%s",
                    (sample["sampleId"],),
                )[0]
                assert digest.lower() == hashlib.sha256(raw).hexdigest()
                samples.append(
                    dict(
                        kind=k,
                        historyId=str(ident),
                        sampleId=sample["sampleId"],
                        plcId=source["plcId"],
                        dbNumber=1,
                        dir=str(folder),
                        sha256=digest.lower(),
                    )
                )
            live = work.parent / "live.json"
            report = dict(baseUrl=str(c.base_url).rstrip("/"), samples=samples, tag=tag)
            live.write_text(json.dumps(report, indent=2))
            print("Ready", live, flush=True)
            while not (work / "stop").exists():
                time.sleep(1)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--role", choices=("dev", "qa"), required=True)
    p.add_argument("--tag", required=True)
    if len(sys.argv) == 1:
        p.print_help()
    elif __debug__:
        launch(**vars(p.parse_args()))
    else:
        raise RuntimeError("assertions required")

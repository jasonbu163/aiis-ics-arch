"""在任务快照内执行迁移或挂载正式 manifest，输出匿名 SQL 测量。"""

import asyncio
import json
import os
import sys
import time
from importlib import import_module
from pathlib import Path
from types import SimpleNamespace


def main():
    if len(sys.argv) == 1:
        print("Internal helper: run via run.py --role dev|qa --tag TAG")
        return
    if not __debug__:
        raise RuntimeError("assertions required")
    cwd = Path.cwd()
    root = Path(__file__).resolve().parents[5] / ".local/ARCH-PLC-004/r2"
    if (
        not cwd.is_relative_to(root)
        or cwd.name not in ("old", "new")
        or os.environ.get("MYSQL_HOST") != "127.0.0.1"
    ):
        raise RuntimeError("isolated snapshot required")
    sys.path.insert(0, str(cwd))
    mode, arg = sys.argv[1:]
    if mode in ("upgrade", "downgrade", "interrupted", "wrong", "guard"):
        from alembic import command
        from alembic.config import Config

        config = Config("alembic.ini")
        config.cmd_opts = SimpleNamespace(
            x=[
                "obs_r10_writers_quiesced=yes",
                "scheduling_retire_target="
                + os.environ["MYSQL_DATABASE"]
                + ":"
                + os.environ["ISOLATED_UUID"],
            ]
        )
        config.attributes["plc_facts_maintenance"] = dict(
            database=os.environ["MYSQL_DATABASE"],
            server_uuid=os.environ["ISOLATED_UUID"],
            writes_paused=mode != "guard",
        )
        try:
            (command.downgrade if mode == "downgrade" else command.upgrade)(config, arg)
        except Exception as exc:
            expected = {
                "interrupted": "extension already present",
                "guard": "missing explicit maintenance",
                "downgrade": "prohibit downgrade",
                "wrong": "not_ready",
            }
            if mode not in expected or expected[mode] not in str(exc):
                raise
            print("expected", mode, str(exc))
        else:
            assert mode == "upgrade"
        return

    from database import get_db_session

    if mode == "observation":
        from app.plc_facts.services.observation_evidence import confirm_task
        from sqlalchemy import text

        async def check():
            async with await get_db_session() as db:
                when = await db.scalar(
                    text(
                        "select sampled_at from acq_plc_facts_history where sample_id=:sample"
                    ),
                    dict(sample=arg),
                )
                binding = dict(
                    plcId="PLC-A",
                    dbNumber=21,
                    taskPointId="P0512",
                    idleValue="",
                    maxTaskAgeSeconds=60,
                )
                refs = [
                    dict(
                        kind="plc_fact",
                        instanceId="daa-a",
                        sampleId=arg,
                        plcId="PLC-A",
                        pointId="P0512",
                    )
                ]
                assert await confirm_task(db, binding, "TASK1", when, refs, "sma")

        asyncio.run(check())
        return
    if mode == "cleanup":
        from sqlalchemy import create_engine
        from sqlalchemy.orm import Session
        from app.plc_facts.services.sync_v2_maintenance import run
        from settings import settings

        target = json.loads(Path(os.environ["PLC_FACTS_V2_PROFILE_FILE"]).read_text())[
            "target"
        ]
        target["schemaRevision"] = "a00000000001"
        with Session(
            create_engine(settings.DATABASE_URL.replace("+aiomysql", "+pymysql"))
        ) as db:
            for apply in (False, True):
                result = run(db, target, apply)
                print(result)
                assert result["rows"] and result["bytes"]
        return

    import uvicorn
    from fastapi import FastAPI
    from app.plc_facts.api.source_registry import authenticated_request
    from app.plc_facts.manifest import manifest
    from aiomysql.connection import Connection
    from sqlalchemy import event
    from sqlalchemy.orm import Session

    metrics = (cwd.parent.parent / "metrics.jsonl").open("a", buffering=1)

    def emit(**kw):
        print(json.dumps(kw), file=metrics)

    write = Connection._write_bytes

    def measured(self, data):
        if data[3:5] == b"\x00\x03":
            emit(queryPacketBytes=len(data))
        return write(self, data)

    Connection._write_bytes = measured

    @event.listens_for(Session, "after_begin")
    def started(session, *_):
        session.info["begin"] = time.perf_counter()

    @event.listens_for(Session, "after_commit")
    def committed(session):
        if "begin" in session.info:
            emit(commitMs=(time.perf_counter() - session.info["begin"]) * 1000)

    app = FastAPI()
    app.dependency_overrides[authenticated_request] = lambda: SimpleNamespace(id=1)
    for ref in manifest.routers:
        module, attr = ref.split(":")
        app.include_router(getattr(import_module(module), attr), prefix="/api/v1")

    @app.get("/api/v1/ready")
    def ready():
        return True

    uvicorn.run(app, host="127.0.0.1", port=int(arg), log_level="warning")


if __name__ == "__main__":
    main()

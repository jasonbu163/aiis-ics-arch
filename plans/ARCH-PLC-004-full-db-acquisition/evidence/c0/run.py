"""以独立区间并集和 JSON 模型校准 DAA 探针。"""

import json, hashlib, sys, pathlib, subprocess, math, collections

import argparse

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("role", choices=("dev", "qa"), help="隔离输出目录")
if len(sys.argv) == 1:
    parser.print_help()
    sys.exit(0)
role = parser.parse_args().role
if sys.flags.optimize:
    parser.error("测量需要启用断言，请关闭 Python 优化模式")

here = pathlib.Path(__file__).resolve().parent


def dump(x):
    return json.dumps(x, ensure_ascii=False, separators=(",", ":"))


def size(x):
    return len(dump(x).encode())


def sha(x):
    return hashlib.sha256(x.encode()).hexdigest()


def width(t):
    return (
        int(t[7:-1]) + 2
        if t.startswith("STRING")
        else dict(INT=2, BOOL=1, REAL=4, LREAL=8, BYTE=1)[t]
    )


def compact(n, t="INT", start=0):
    return [(t, start + i * width(t), None) for i in range(n)]


fixture = []
for line in (
    (
        here.parents[3]
        / "automation-world/shared/tia-import-core/fixtures/synthetic778.tsv"
    )
    .read_text()
    .splitlines()
):
    _, t, a, b, w = line.split("\t")
    assert width(t) == int(w)
    fixture.append((t, int(a), None if b == "-" else int(b)))
pressure = (
    [("BOOL", i // 8, i % 8) for i in range(34)]
    + compact(481, "INT", 6)
    + compact(251, "REAL", 968)
    + compact(12, "STRING[254]", 1980)
)
cases = {str(n): [compact(n)] for n in (0, 1, 512, 513, 1024, 1025)}
cases.update(
    regression=[fixture],
    pressure=[pressure],
    multi=[fixture, compact(128)],
    long=[compact(1024)],
    long1021=[compact(1021)],
    long1022=[compact(1022)],
    comment=[compact(1024)],
    bad=[compact(1024)],
    escape=[pressure],
    lreal=[compact(5, "LREAL")],
    strings=[compact(256, "STRING[254]")],
)
for n in (32, 33, 40, 41, 48, 49):
    cases["s" + str(n)] = [[("BYTE", 2 * i, None) for i in range(n)]]
for n in (200, 201, 6400, 6401):
    cases["b" + str(n)] = [
        compact(n // 200, "STRING[198]") + compact(n % 200, "BYTE", n - 1)
    ]


def rows(label, db, k):
    for i, (t, a, b) in enumerate(db):
        name = f"P{k}{i:04}"
        v = {"BOOL": True, "INT": -32768, "REAL": -123.25, "BYTE": 255}.get(t)
        if t == "LREAL":
            v = [
                -sys.float_info.max,
                sys.float_info.max,
                5e-324,
                -0.0,
                1.0000000000000002,
            ][i]
        if t.startswith("STRING"):
            v = ("\x01" if label in ("escape", "strings") else "A") * (width(t) - 2)
        yield [
            name.ljust(100, "Z") if label.startswith("long") else name,
            t,
            a,
            b,
            None if label == "bad" else v,
            "X" * 128 if label == "bad" else None,
            "C" * 500 if label == "comment" else "",
        ]


def plan(db):
    covered = sorted({j for t, a, b in db for j in range(a, a + width(t))})
    runs = []
    for j in covered:
        if not runs or runs[-1][1] != j:
            runs.append([j, j])
        runs[-1][1] += 1
    parts = [[i, min(200, e - i)] for s, e in runs for i in range(s, e, 200)]
    cross = [
        i
        for i, (t, a, b) in enumerate(db)
        if any(a < x < a + width(t) for x, _ in parts)
    ]
    return dict(
        types=dict(collections.Counter(t for t, _, _ in db)),
        runs=runs,
        parts=parts,
        cross=cross,
        bytes=len(covered),
        span=max(covered, default=-1) + 1,
    )


def wrap(data):
    return dict(code=200, message="success", data=data)


def layers(w):
    p = w["points"]
    at = p[0]["observedAt"].replace(".123+", ".123000+") if p else ""

    def take(*keys):
        return {k: w[k] for k in keys}

    receipt = wrap(
        dict(
            **take("contractVersion", "instanceId", "sampleId"),
            status="committed",
            outcome="duplicate",
        )
    )
    hist = [
        (
            dict(x, value=str(x["value"]))
            if x["dataType"] in ("REAL", "LREAL") and x["quality"] == "good"
            else x
        )
        for x in p
    ]
    latest = [
        dict(
            x,
            **take("instanceId", "sourceGeneration", "sourceSeq", "sampleId"),
            sourceType="daa",
            observedAt=at,
        )
        for x in p
    ]
    browse = [dict(x, **take("plcId", "dbNumber")) for x in latest[:100]]
    detail = dict(
        w, id="1", sampledAt=at, storedAt=at, pointCount=len(p), sourceType="daa"
    )
    del detail["contractVersion"]
    target = dict(
        kind="plc-facts-v2",
        **take("instanceId", "plcId", "dbNumber", "sourceGeneration"),
        sampleId="00000000-0000-5000-8000-000000000001",
        sourceSeq="1",
    )
    nxt = wrap(
        dict(
            status="ready",
            eventSeq="1",
            deliveryId="00000000-0000-5000-8000-000000000001",
            target=target,
            sample=detail,
        )
    )
    batch = [
        dict(
            x,
            **take("plcId", "dbNumber"),
            expiresAt="2027-02-09T10:00:02.123000+08:00",
            sourceSeq=int(x["sourceSeq"]),
            value=h["value"],
        )
        for x, h in zip(latest, hist)
    ]
    return dict(
        latestBatch=size(batch),
        request=size(w),
        receipt=size(receipt),
        history=size(hist),
        latest=size(wrap(dict(items=latest))),
        browse=size(
            wrap(
                dict(
                    items=browse,
                    total=len(p),
                    page=1,
                    pageSize=100,
                    totalPages=math.ceil(len(p) / 100),
                )
            )
        ),
        detail=size(wrap(detail)),
        next=size(nxt),
        smaFree=4194304 - size(nxt),
    )


proc = subprocess.Popen(
    [sys.executable, str(here / "probe.py"), role],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    text=True,
)


def probe(x):
    print(dump(x), file=proc.stdin, flush=True)
    return json.loads(proc.stdout.readline())


out = {}
wire = {}
for label, dbs in cases.items():
    data = [list(rows(label, d, k)) for k, d in enumerate(dbs)]
    issues, bodies, raw, manifest, context = probe(data)
    m = json.loads(manifest)
    plans = list(map(plan, dbs))
    parts = [[k + 1, x, y] for k, p in enumerate(plans) for x, y in p["parts"]]
    assert parts == [[r["dbNumber"], r["start"], r["size"]] for r in m["reads"]]
    assert context.isascii() and manifest.isascii()
    stats = []
    for k, (body, r) in enumerate(zip(bodies, raw)):
        sample = json.loads(r)
        points = []
        estimate = 8192
        for key, f in sample["points"].items():
            d = f["definition"]
            estimate += 2 * size(d) + 1024 + 1524 * d["dataType"].startswith("STRING")
            points.append(
                dict(
                    pointId=key,
                    name=d["name"],
                    dataType=d["dataType"],
                    value=f["value"],
                    quality="bad" if f["reason"] else "good",
                    observedAt=f["observedAt"],
                    reason=f["reason"],
                )
            )
        w = dict(
            contractVersion="plc-facts/v2",
            instanceId=sample["instanceId"],
            sampleId=sample["sampleId"],
            plcId=sample["plcId"],
            dbNumber=k + 1,
            groupId=sample["groupId"],
            configRevision=sample["revision"],
            sourceGeneration=sample["sourceGeneration"],
            sourceSeq=sample["sourceSeq"],
            points=points,
        )
        if label in ("512", "1024"):
            wire[len(points)] = w
        if "Ok" in body:
            assert dump(w) == body["Ok"], label
        else:
            assert not 1 <= len(points) <= 512 or size(w) > 524288, (label, body)
        ipc = []
        offset = 0
        while offset < len(context):
            chunk = context[offset : offset + 65536]
            obj = dict(
                schemaVersion=1,
                payload=r,
                sha256=sha(r),
                manifest=manifest,
                manifestSha256=sha(manifest),
                context=chunk,
                contextOffset=offset,
                contextNextOffset=(
                    offset + len(chunk) if offset + len(chunk) < len(context) else None
                ),
                contextBytes=len(context),
                contextSha256=sha(context),
                deliveryState="pending",
                deliveries=[],
                sampleUpload=None,
            )
            display = {
                x["pointId"]: str(x["value"])
                for x in points
                if x["dataType"] in ("REAL", "LREAL")
            }
            if display and not offset:
                obj["realDisplayValues"] = display
            ipc.append(size(obj))
            offset += len(chunk)
        stats.append(
            dict(
                n=len(points),
                build=body.get("Err", "ok"),
                estimate=estimate,
                local=len(r.encode()),
                ipc=ipc,
                **layers(w),
            )
        )
    count = len(parts)
    read = sum(x["bytes"] for x in plans)
    cycle = sum(x["local"] for x in stats) + len(manifest)
    est = sum(x["estimate"] - 8192 for x in stats) + 8192
    logical = cycle + sum(x["request"] for x in stats)
    growth = math.ceil(logical * 2 / 4096) * 4096

    def buffer(sector):
        pages = (1073741824 * 90 // 100 - 335544320 - sector - 1) // (8200 + sector)
        return max(0, (pages * 4096 - 16777216) // growth)

    allowed = (
        not set(issues) - {"read_budget", "db_point_limits"}
        and all(
            1 <= x["n"] <= 1024 and x["request"] <= 1048576 and x["local"] <= 2097152
            for x in stats
        )
        and cycle <= 4194304
        and read <= 6400
        and count * 100 + 500 < 5000
    )
    out[label] = dict(
        input=sha(dump(data)),
        issues=issues,
        plans=plans,
        db=stats,
        segments=count,
        read=read,
        maxSize=max([z for _, _, z in parts], default=0),
        manifest=len(manifest),
        cycle=cycle,
        context=len(context),
        estimate=est,
        avgMs=round(4500 / count, 3) if count else None,
        ms100=500 + 100 * count,
        ms140=500 + 140 * count,
        slots40=count <= 40,
        slots48=count <= 48,
        ms90=500 + 90 * count,
        fit40=allowed and count <= 40,
        fit48=allowed and count <= 48,
        bytesHour=growth * 3600,
        seconds4k=buffer(4096),
        seconds64k=buffer(65536),
    )
assert not out["512"]["issues"] and out["512"]["db"][0]["build"] == "ok"
assert [
    (out[l]["plans"][0]["span"], out[l]["db"][0]["n"])
    for l in ("regression", "pressure")
] == [(4564, 778), (5052, 778)]

# 只测正文函数，独立构造满足字段长度的合同样本，不假定可从同一 DB 读出。
bounds = {}
extreme = {}
for n, w in wire.items():
    cap = 1024 * n
    for p in w["points"]:
        p.update(dataType="STRING[254]", name="测" * 33 + "A", value="")
    if n == 1024:
        w["contractVersion"] = "plc-facts/v3"
    for goal in (cap - 1, cap, cap + 1):
        for p in w["points"]:
            p["value"] = ""
        left = goal - size(w)
        for p in w["points"]:
            q = min(254, left // 6)
            r = min(254 - q, left - 6 * q)
            p["value"] = "\x01" * q + "A" * r
            left -= 6 * q + r
        assert left == 0 and size(w) == goal
        bounds[str(goal)] = dict(
            n=n,
            sha=sha(dump(w)),
            oldBytes=probe(dump(w)),
            candidateBytes=goal <= 1048576,
        )
    for p in w["points"]:
        p.update(
            value="\x01" * 254,
            name="\x01" * 100,
            observedAt="2026-11-10T10:00:02.123456+08:00",
            pointId=p["pointId"].ljust(128, '"'),
        )
    for field in (
        "instanceId",
        "plcId",
        "sampleId",
        "sourceGeneration",
        "groupId",
        "configRevision",
    ):
        w[field] = '"' * 128
    w.update(sourceSeq="9223372036854775806", dbNumber=65535)
    extreme[str(n) + "good"] = layers(w)
    for p in w["points"]:
        p.update(value=None, quality="bad", reason="\x01" * 128)
    extreme[str(n) + "bad"] = layers(w)
proc.stdin.close()
assert proc.wait() == 0
print(
    json.dumps(
        dict(cases=out, body=bounds, wireOnly=extreme),
        ensure_ascii=False,
        sort_keys=True,
    )
)

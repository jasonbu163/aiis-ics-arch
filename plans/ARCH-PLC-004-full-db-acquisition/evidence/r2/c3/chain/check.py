"""AC07 · 仅消费同目录 chain.py 正在运行的独立本机样本。"""

import argparse
import hashlib
import json
import re
import sys
import uuid
from pathlib import Path
import httpx
from chain import r, KINDS


def uid():
    return str(uuid.uuid4())


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def verify(c, row):
    folder = Path(row["dir"])
    raw = (folder / "sample.json").read_bytes()
    assert sha(raw) == row["sha256"]
    body = json.loads(raw)
    expected = read(folder / "expected.json")
    receipt = read(folder / "receipt.json")["data"]
    assert receipt["sampleId"] == body["sampleId"] and receipt["outcome"] == "created"
    points = {p["pointId"]: p for p in body["points"]}
    n = len(points)
    assert (
        n
        == len(body["points"])
        == len(expected)
        == dict(original=778, pressure=778, compact=1024, precision=6)[row["kind"]]
    )
    for i, p in points.items():
        assert (
            r.encode(expected[i]) == r.encode(p["value"])
            and p["quality"] == "good"
            and p["observedAt"].endswith("+08:00")
        )
    path = r.DETAIL + row["historyId"]
    r.request(c, path, 409)
    assert r.REPORT[-1]["error"] == "plc_facts_v2.full_sample_required"
    detail = r.request(c, path + "?fullSample=true")
    assert (
        detail["id"] == row["historyId"]
        and detail["ingestContract"] == "plc-facts/v3"
        and detail["sourceType"] == "daa"
    )
    assert all(detail[k] == v for k, v in body.items() if k != "contractVersion")
    query = "?plcId=" + row["plcId"] + "&dbNumber=1"
    latest = "/acquisition-data/latest"
    items = r.request(c, latest + query)["items"]
    pages = []
    for page in range(1, (n + 99) // 100 + 1):
        data = r.request(c, latest + "/browse" + query + f"&pageSize=100&page={page}")
        assert data["total"] == n and len(data["items"]) <= 100
        pages.extend(data["items"])
    for group in (items, pages, detail["points"]):
        assert len(group) == n and {p["pointId"] for p in group} == points.keys()
        for p in group:
            src = points[p["pointId"]]
            assert p["observedAt"].endswith("+08:00") and r.datetime.fromisoformat(
                p["observedAt"]
            ) == r.datetime.fromisoformat(src["observedAt"])
            assert all(
                p[k] == v for k, v in src.items() if k != "observedAt"
            ) and r.encode(p["value"]) == r.encode(src["value"])
            if group is not detail["points"]:
                assert p["sourceType"] == "daa" and all(
                    p[k] == body[k]
                    for k in ("instanceId", "sourceGeneration", "sourceSeq", "sampleId")
                )
    probes = list(points.values())
    if n > 6:
        probes = [probes[i] for i in (0, n // 2, n - 1)]
    r.record(
        **{k: v for k, v in row.items() if k != "dir"},
        count=n,
        probes=[
            dict(
                p,
                valueSha256=sha(r.encode(p["value"])),
                value="<string>" if isinstance(p["value"], str) else p["value"],
            )
            for p in probes
        ],
    )
    return detail


def consume(c, k, clients, detail):
    cid = clients[k]["cid"]
    path = "/acquisition-consumers/" + cid
    auth = {"Authorization": "Bearer " + clients[k]["token"]}
    target = dict(
        instanceId="sink-" + k, plcId="target-" + k, sourceGeneration="sink-gen"
    )
    if c.get(path, headers=auth).status_code == 404:
        r.request(c, r.ADMIN, 200, "POST", json=dict(target, sourceType="external"))
        r.request(
            c,
            path,
            200,
            "PUT",
            headers=auth,
            json=dict(
                plcId="plc-" + k,
                dbNumber=1,
                startMode="retained",
                target=dict(target, dbNumber=22, kind="plc-facts-v2"),
            ),
        )
        r.request(
            c,
            path + "/run-state",
            200,
            "PUT",
            headers=auth,
            json=dict(operationId=uid(), desiredState="running"),
        )
    lease = r.request(
        c,
        path + "/lease",
        200,
        "POST",
        headers=auth,
        json=dict(operationId=uid(), workerId="ac07", action="acquire"),
    )
    headers = {
        **auth,
        "X-Consumer-Lease-Id": lease["leaseId"],
        "X-Consumer-Lease-Generation": lease["leaseGeneration"],
    }
    before = r.request(c, path, headers=auth)
    next_path = path + "/next"
    r.request(c, next_path, 401)
    other = clients["legacy" if k != "legacy" else "original"]
    r.request(c, next_path, 403, headers={"Authorization": "Bearer " + other["token"]})
    if detail:
        r.request(c, next_path, 409, headers=headers)
        assert r.REPORT[-1]["error"] == "acquisition_consumer.full_sample_required"
        next_path += "?fullSample=true"
    event = r.request(c, next_path, headers=headers)
    source = event["sample"]
    if detail:
        assert r.encode(source) == r.encode(detail)
    else:
        assert "ingestContract" not in source and source == r.request(
            c, r.DETAIL + source["id"]
        )
    dest = event["target"]
    points = source["points"]
    body = dict(
        contractVersion="plc-facts/v2",
        **{key: v for key, v in dest.items() if key != "kind"},
        points=points,
    )
    raw = r.encode(body)
    assert dest["kind"] == "plc-facts-v2" and len(
        {p["pointId"] for p in points}
    ) == len(points)
    if len(points) > 512 or len(raw) > 524288:
        after = r.request(c, path, headers=auth)
        assert (
            before["pending"] is after["pending"] is None
            and before["lastConfirmedSeq"] == after["lastConfirmedSeq"]
        )
        assert event == r.request(c, next_path, headers=headers)
        r.record(
            blocked=k,
            points=len(points),
            bodyBytes=len(raw),
            before=before["lastConfirmedSeq"],
            after=after["lastConfirmedSeq"],
            pending=None,
            replayed=event["deliveryId"],
        )
    elif not detail:
        delivery = event["deliveryId"]
        pending = path + "/pending/" + delivery
        r.request(
            c,
            pending,
            200,
            "PUT",
            headers=headers,
            json=dict(
                eventSeq=event["eventSeq"],
                configVersion="one",
                configHash=sha(b"identity"),
                serializerVersion="python",
                bodySha256=sha(raw),
                target=dest,
            ),
        )
        assert event == r.request(c, next_path, headers=headers)
        receipt = r.post(
            c,
            body,
            headers={**headers, "X-Consumer-Id": cid, "X-Delivery-Id": delivery},
        )
        ack = r.request(
            c,
            pending + "/ack",
            200,
            "POST",
            headers=headers,
            json=dict(operationId=uid(), httpStatus=200, code=200, **receipt),
        )
        assert (
            ack["lastConfirmedSeq"] == event["eventSeq"]
            and r.request(c, next_path, headers=headers)["status"] == "empty"
        )
        r.record(v2=receipt, confirmed=ack["lastConfirmedSeq"])
    else:
        assert k == "precision"
    r.request(
        c,
        path + "/lease",
        200,
        "POST",
        headers=headers,
        json=dict(operationId=uid(), workerId="ac07", action="release"),
    )


def main(role):
    base = r.ROOT / ".local/ARCH-PLC-004/r2" / role / "c3chain"
    live = read(base / "live.json")
    assert re.fullmatch(
        r"http://127\.0\.0\.1:[0-9]+/api/v1", live["baseUrl"]
    ) and re.fullmatch("a[0-9]+", live["tag"])
    work = base / live["tag"]
    assert [row["kind"] for row in live["samples"]] == KINDS[:-1]
    assert all(
        Path(row["dir"]) == work / (row["kind"] + "-worker") for row in live["samples"]
    )
    assert not (work / "stop").exists()
    clients = read(work / "clients.json")
    with httpx.Client(base_url=live["baseUrl"], trust_env=False, timeout=30) as c:
        details = {row["kind"]: verify(c, row) for row in live["samples"]}
        for k in KINDS:
            consume(c, k, clients, None if k == "legacy" else details[k])
    (work / "report.json").write_text(json.dumps(r.REPORT, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--role", required=True, choices=["dev", "qa"])
    if len(sys.argv) == 1:
        parser.print_help()
    elif __debug__:
        main(parser.parse_args().role)
    else:
        raise RuntimeError("assertions required")

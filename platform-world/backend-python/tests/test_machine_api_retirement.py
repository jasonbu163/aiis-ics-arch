"""验证机器合同退役与两类登记来源的指标发现、写入和回查。"""
from copy import deepcopy
from hashlib import sha256

import pytest
from sqlalchemy import event, text
from sqlalchemy.exc import DBAPIError

from app.equipment_observation.models import (
    EnergyMetric, EnergyReceipt, EnergySample, HistorySample, LatestSnapshot, MetricGroup, Receipt, SlotBinding,
)
from app.equipment_observation.services import async_metric_definitions, energy_public_reads, write_sources
from tests.test_energy_registered_ingest import ADMIN, batch, client_for, install_auth, metrics
from tests.test_equipment_observation_r10_flow import AsyncSQLite, app_and_db, document

pytestmark = [pytest.mark.no_db, pytest.mark.asyncio]
OBS = "/integration/observations"
ENERGY = "/integration/energy/consumption"
SOURCE = "Line.A"
OBS_QUERY = {"sourceKey": SOURCE, "target": "latest"}
ENERGY_QUERY = {"sourceKey": SOURCE, "meterId": "meter2", "groupKey": "electricity"}
MACHINE = {"Authorization": "Bearer fixture"}


async def definitions(client, base, query, **kwargs):
    response = await client.get(base + "/metric-definitions", params=query, **kwargs)
    assert response.status_code == 200, response.text
    rows = response.json()["data"]["definitions"]
    assert response.json() == {"code": 200, "message": "success", "data": {"definitions": rows}}
    return rows


async def register(client, base, key=SOURCE):
    path = "/equipment/write-sources" if base == OBS else "/energy/write-sources"
    result = await client.post(path, headers=ADMIN, json={"sourceKey": key})
    assert result.status_code == 200, result.text
    return path + "/" + key


async def test_retired_http_routes_and_machine_scheme(app_and_db):
    app, session, _, producer = app_and_db
    install_auth(app)
    producer.update(enabled=True, tokenSha256=sha256(b"fixture").hexdigest())
    schema = app.openapi()
    assert "ObservationMachineBearer" not in schema["components"]["securitySchemes"]
    for base, query in ((OBS, OBS_QUERY), (ENERGY, ENERGY_QUERY)):
        op = schema["paths"]["/api/v1" + base + "/metric-definitions"]["get"]
        assert op["security"] == []
        assert {p["name"] for p in op["parameters"] if p["required"]} == set(query)
    sample = {"eventId": "energy1", "data": {"meterId": "meter2", "groupKey": "electricity",
              "observedAt": "2026-11-17T12:00:00+08:00", "values": {"reading": 1}}}
    routes = (
        ("GET", "/integration/metric-definitions", {"params": {"equipmentId": "line"}}, 404),
        ("GET", "/integration/energy/metric-definitions", {"params": {"meterId": "meter2", "groupKey": "electricity"}}, 404),
        ("POST", "/integration/equipment/latest-snapshots", {"json": document()}, 404),
        ("POST", "/integration/monitor/history-samples", {"json": document()}, 404),
        ("POST", ENERGY + "/samples", {"json": sample}, 405),
        ("POST", "/integration/energy/samples", {"json": sample}, 405),
    )
    async with client_for(app) as client:
        for method, path, options, status in routes:
            assert method.lower() not in schema["paths"].get("/api/v1" + path, {})
            for headers in ({}, MACHINE, ADMIN):
                for _ in range(2):
                    response = await client.request(method, path, headers=headers, **options)
                    assert response.status_code == status and not response.is_redirect
                if method == "POST":
                    assert (await client.post(path, content=b"{", headers=headers)).status_code == status
        assert (await client.get("/equipment/write-sources", headers=MACHINE)).status_code == 401
    for model in (Receipt, EnergyReceipt, LatestSnapshot, HistorySample, EnergySample):
        assert session.query(model).count() == 0


@pytest.mark.parametrize("base,query", [(OBS, OBS_QUERY), (ENERGY, ENERGY_QUERY)])
async def test_registration_boundaries(app_and_db, base, query, monkeypatch):
    app, session, profile, _ = app_and_db
    profile["producers"].clear()
    install_auth(app)
    path = base + "/metric-definitions"
    metrics(session)
    async with client_for(app) as client:
        await register(client, ENERGY if base == OBS else OBS)
        for param in query:
            for invalid in ({k: v for k, v in query.items() if k != param},
                            [*query.items(), (param, query[param])], {**query, param: " "}):
                response = await client.get(path, params=invalid)
                assert response.status_code == 422
                assert response.json()["errorCode"] == "equipment_observation.invalid_request"
        assert (await client.get(path, params={**query, "extra": "x"})).status_code == 422
        for headers in ({}, MACHINE, ADMIN):
            response = await client.get(path, params=query, headers=headers)
            assert response.status_code == 403 and response.json()["errorCode"] == "equipment_observation.source_not_enabled"
        manage = await register(client, base)
        assert (await client.get(path, params={**query, "sourceKey": SOURCE.lower()})).status_code == 403
        expected = await definitions(client, base, query)
        assert expected
        await register(client, base, "other")
        for headers in (MACHINE, ADMIN, {"Authorization": "invalid"}):
            assert await definitions(client, base, {**query, "sourceKey": "other"}, headers=headers) == expected
        for enabled in (False, True):
            assert (await client.patch(manage, headers=ADMIN, json={"enabled": enabled})).status_code == 200
            assert (await client.get(path, params=query)).status_code == (200 if enabled else 403)
        assert (await client.delete(manage, headers=ADMIN)).status_code == 200
        assert (await client.get(path, params=query)).status_code == 403

        async def unavailable(*args):
            raise DBAPIError("fixture", (), Exception("unavailable"))

        monkeypatch.setattr(AsyncSQLite, "execute", unavailable)
        failure = await client.get(path, params=query)
        assert failure.status_code == 503 and failure.json()["errorCode"] == "equipment_observation.not_ready"


async def test_discovery_never_requests_locks_or_mutates(app_and_db):
    app, session, _, _ = app_and_db
    metrics(session)
    async with client_for(app) as client:
        await register(client, OBS)
        await register(client, ENERGY)
        statements = []
        event.listen(session.get_bind(), "before_execute", lambda conn, clauseelement, *args: statements.append(clauseelement))
        await definitions(client, OBS, OBS_QUERY)
        await definitions(client, ENERGY, ENERGY_QUERY)
        assert statements and all(q.is_select and q._for_update_arg is None for q in statements)
        assert not (session.dirty or session.new or session.deleted)
        assert all(r.first_used_at is None for model in (SlotBinding, EnergyMetric) for r in session.query(model))


async def test_observation_discovery_to_write_and_read(app_and_db):
    app, session, profile, _ = app_and_db
    profile["producers"].clear()
    profile["devices"].clear()
    session.add(SlotBinding(target="latest", group_key="production", slot_no=9, metric_key="actual", enabled=True))
    session.commit()
    async with client_for(app) as client:
        await register(client, OBS)
        for target in ("latest", "history"):
            params = {**OBS_QUERY, "target": target}
            rows = await definitions(client, OBS, params)
            expected = [{"groupKey": "heatZone1", "metricKey": "actual", "valueType": "number", "unit": "°C"}]
            if target == "latest":
                expected.insert(0, {"groupKey": "driveRoll1", "metricKey": "ready", "valueType": "boolean", "unit": None})
                expected.append({"groupKey": "production", "metricKey": "coil", "valueType": "string", "unit": None})
            assert rows == expected
            values = {"boolean": False, "number": 0, "string": ""}
            items = {r["groupKey"]: {r["metricKey"]: values[r["valueType"]]} for r in rows}
            body = {**params, "taskNo": "Demo", "observedAt": "2026-11-17T12:00:00+08:00", "items": items}
            first = await client.post(OBS, json=body)
            assert first.status_code == 200, first.text
            result = await client.get(OBS + "/latest/by-taskno/DEMO", params=params)
            assert result.json()["data"]["items"] == items
            slot = session.query(SlotBinding).filter_by(target=target, group_key="heatZone1").one()
            slot.enabled = False
            session.commit()
            assert await definitions(client, OBS, params) == [r for r in rows if r["metricKey"] != "actual"]
            assert (await client.post(OBS, json={**body, "taskNo": "another"})).status_code == 422
            assert (await client.post(OBS, json=body)).json() == first.json()
            changed = {**body, "items": {"heatZone1": {"actual": 2}}}
            assert (await client.post(OBS, json=changed)).status_code == 409
        session.get(MetricGroup, "driveRoll1").enabled = False
        session.commit()
        assert await definitions(client, OBS, OBS_QUERY) == [
            {"groupKey": "production", "metricKey": "coil", "valueType": "string", "unit": None}]
        profile["devices"][write_sources.storage_identity(SOURCE)] = {}
        assert (await client.get(OBS + "/metric-definitions", params=OBS_QUERY)).status_code == 503


async def test_energy_definitions_and_multi_meter_batch(app_and_db, monkeypatch):
    app, session, profile, _ = app_and_db
    profile["producers"].clear()
    metrics(session)
    monkeypatch.setattr(energy_public_reads, "verify_energy_target", async_metric_definitions.verify_energy_target)
    session.execute(text("UPDATE energy_sampling_groups SET enabled=0"))
    session.commit()
    async with client_for(app) as client:
        await register(client, ENERGY)
        profile["meters"].pop("meter2")
        assert await definitions(client, ENERGY, ENERGY_QUERY) == []
        session.execute(text("INSERT INTO energy_meters VALUES ('meter2','表','Meter','[]',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)"))
        session.commit()
        for changes in ({"meterId": "METER2"}, {"groupKey": "Electricity"}, {"meterId": "external"}):
            assert await definitions(client, ENERGY, {**ENERGY_QUERY, **changes}) == []
        payload = batch()
        for meter, modes in (("meter1", [("intervalEnergy", "interval")]),
                             ("meter2", [("activePower", "instantaneous"), ("totalEnergy", "cumulative")])):
            rows = await definitions(client, ENERGY, {**ENERGY_QUERY, "meterId": meter})
            assert rows == [{"metricKey": key, "valueType": "number", "unit": "kWh",
                             "quantityKey": "energy", "measurementMode": mode} for key, mode in modes]
            sample = payload["items"]["electricity"][meter]
            sample["values"] = {row["metricKey"]: i + 1 for i, row in enumerate(rows)}
            assert any(row["measurementMode"] == "interval" for row in rows) == ("intervalStartAt" in sample)
        path = ENERGY + "/registered-samples"
        first = await client.post(path, json=payload)
        assert first.status_code == 200, first.text
        for meter, item in payload["items"]["electricity"].items():
            result = await client.get(ENERGY + "/latest", params={"meterId": meter})
            assert result.json()["data"]["items"][0]["values"] == item["values"]
        session.get(EnergyMetric, ("meter2", "electricity", "activePower")).enabled = False
        session.commit()
        assert [r["metricKey"] for r in await definitions(client, ENERGY, ENERGY_QUERY)] == ["totalEnergy"]
        assert (await client.post(path, json={**payload, "observedAt": "2026-11-24T12:01:00+08:00"})).status_code == 422
        assert (await client.post(path, json=payload)).json() == first.json()
        changed = deepcopy(payload)
        changed["items"]["electricity"]["meter2"]["values"]["activePower"] = 5
        assert (await client.post(path, json=changed)).status_code == 409


async def test_registered_latest_stale_replace_and_replay_scope(app_and_db):
    app, session, _, _ = app_and_db
    async with client_for(app) as client:
        path = await register(client, OBS)
        payload = {**OBS_QUERY, "taskNo": "TASK", "observedAt": "2026-11-17T12:00:00+08:00",
                   "items": {"heatZone1": {"actual": 0}, "driveRoll1": {"ready": False}}}
        first = await client.post(OBS, json=payload)
        assert first.status_code == 200
        stale = await client.post(OBS, json={**payload, "observedAt": "2026-11-17T11:59:59+08:00"})
        assert stale.json()["data"]["outcome"] == "stale"
        assert (await client.patch(path, json={"enabled": False})).status_code == 200
        assert (await client.post(OBS, headers=MACHINE, json=payload)).status_code == 403
        assert (await client.patch(path, json={"enabled": True})).status_code == 200
        assert (await client.post(OBS, json=payload)).json() == first.json()
        later = {**payload, "observedAt": "2026-11-17T12:00:01+08:00", "items": {"heatZone1": {"actual": 2}}}
        assert (await client.post(OBS, json=later)).status_code == 200
        assert session.query(LatestSnapshot).one().local_values == {"heatZone1": {"01": 2}}
        assert session.query(Receipt).count() == 3

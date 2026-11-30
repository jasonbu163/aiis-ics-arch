"""验证采样组 API、配置引用与同一批次的双入口合同。"""
from copy import deepcopy
import json

import pytest
from sqlalchemy import text

from tests.test_energy_curve_groups import assert_error, curve_app, payload  # noqa: F401
from tests.test_energy_registered_ingest import ADMIN, MANAGE, OPERATOR, WRITE, batch, client_for, install_auth, metrics
from tests.test_equipment_observation_r10_flow import app_and_db  # noqa: F401


pytestmark = pytest.mark.no_db
GROUPS = "/energy/sampling-groups"
GROUP_FIRST = WRITE + "/v2"
CURVES = "/energy/curve-configs"
METRICS = "/energy/metric-configs"


def body(key, **changes):
    return {"groupKey": key, "nameZh": " 采样组 ", "nameEn": " Group ", **changes}


def group_first(document):
    items = {}
    for meter, groups in document["items"].items():
        for group, sample in groups.items():
            items.setdefault(group, {})[meter] = sample
    return {**document, "items": items}


@pytest.mark.asyncio
async def test_catalog_permissions_exact_key_and_order(app_and_db):
    app, _, _, _ = app_and_db
    install_auth(app)
    async with client_for(app) as client:
        for method in ("GET", "POST", "PATCH"):
            assert_error(await client.request(method, GROUPS, json={}), 401, "unauthenticated")
            assert_error(await client.request(method, GROUPS, headers=OPERATOR, json={}), 403, "forbidden")
        keys = [".", "..", "%2e", "水/一", "Power", "power"]
        for index, key in enumerate(keys):
            created = await client.post(GROUPS, headers=ADMIN, json=body(key, sortOrder=-1))
            assert created.status_code == 200, created.text
            assert created.json()["data"] == {"groupKey": key, "nameZh": "采样组", "nameEn": "Group",
                                              "sortOrder": -1, "enabled": True}
            changed = await client.patch(GROUPS, headers=ADMIN, params={"groupKey": key},
                                         json={"nameEn": f"Group {index}", "enabled": False})
            assert changed.status_code == 200, changed.text
            assert changed.json()["data"]["groupKey"] == key
        listed = (await client.get(GROUPS, headers=ADMIN)).json()["data"]
        assert [row["groupKey"] for row in listed] == sorted(keys) + ["electricity"]
        assert {row["groupKey"]: row["nameEn"] for row in listed[:-1]} == {
            key: f"Group {index}" for index, key in enumerate(keys)
        }
        assert all(not row["enabled"] for row in listed[:-1])
        for bad in (body("bad "), body("bad\x01"), body("x", nameEn="  "), body("x", enabled=1),
                    body("x", sortOrder=9007199254740992), {"groupKey": "x"}):
            assert_error(await client.post(GROUPS, headers=ADMIN, json=bad), 422, "invalid_request")
        assert_error(await client.post(GROUPS, headers=ADMIN, json=body(".")), 409, "configuration_conflict")
        for bad in ({}, {"groupKey": "new"}, {"enabled": None}, {"sortOrder": True}, {"nameZh": None}):
            assert_error(await client.patch(GROUPS, headers=ADMIN, params={"groupKey": "."}, json=bad),
                         422, "invalid_request")
        assert_error(await client.patch(GROUPS, headers=ADMIN, params={"groupKey": "missing"}, json={"enabled": True}),
                     404, "not_found")
        schema = app.openapi()["paths"]["/api/v1" + GROUPS]
        assert {op["tags"][0] for op in schema.values()} == {"Energy"}
        assert all(op["security"] == [{"HTTPBearer": []}] for op in schema.values())
        assert schema["patch"]["parameters"][0]["in"] == "query"


@pytest.mark.asyncio
async def test_disabled_group_only_blocks_new_configuration(curve_app):
    app, _, _ = curve_app
    async with client_for(app) as client:
        metric = {"meterId": "meter1", "groupKey": "electricity", "metricKey": "test", "slotNo": 8,
                  "nameZh": "指标", "nameEn": "Metric", "valueType": "number", "quantityKey": "power",
                  "enabled": True, "measurementMode": "instantaneous", "unit": "kW"}
        assert (await client.post(METRICS, headers=ADMIN, json=metric)).status_code == 200
        curve = await client.post(CURVES, headers=ADMIN, json=payload())
        assert curve.status_code == 200, curve.text
        assert (await client.patch(GROUPS, headers=ADMIN, params={"groupKey": "electricity"},
                                   json={"enabled": False})).status_code == 200
        assert_error(await client.post(METRICS, headers=ADMIN, json={**metric, "slotNo": 9, "metricKey": "new"}),
                     422, "sampling_group_unavailable")
        assert_error(await client.post(CURVES, headers=ADMIN, json=payload("new")), 422, "sampling_group_unavailable")
        assert_error(await client.patch(CURVES + "/power", headers=ADMIN, json={"meterId": "meter2"}),
                     422, "sampling_group_unavailable")
        for patch in ({"titleEn": "Power"}, {"meterId": "meter1", "groupKey": "electricity", "sortOrder": 2}):
            assert (await client.patch(CURVES + "/power", headers=ADMIN, json=patch)).status_code == 200
        assert (await client.patch(METRICS + "/meter1/electricity/test", headers=ADMIN,
                                   json={"nameEn": "Updated"})).status_code == 200


@pytest.mark.asyncio
async def test_v2_strict_request_and_shared_receipts_without_catalog(app_and_db):
    app, session, _, _ = app_and_db
    install_auth(app)
    metrics(session)
    session.execute(text("DROP TABLE energy_sampling_groups"))
    session.commit()
    async with client_for(app) as client:
        assert (await client.post(MANAGE, headers=ADMIN, json={"sourceKey": "Line.A"})).status_code == 200
        first = batch()
        old = await client.post(WRITE, json=first)
        assert old.status_code == 200, old.text
        equivalent = group_first(first)
        equivalent.update(taskNo=None, observedAt="2026-11-24T04:00:00Z")
        equivalent["items"]["electricity"]["meter2"]["values"]["activePower"] = 0.0
        equivalent["items"]["electricity"]["meter2"]["quality"] = "unknown"
        assert (await client.post(GROUP_FIRST, json=equivalent)).json() == old.json()

        second = {**first, "observedAt": "2026-11-24T12:01:00+08:00", "taskNo": " abc "}
        new = await client.post(GROUP_FIRST, json=group_first(second))
        assert new.status_code == 200, new.text
        assert (await client.post(WRITE, json={**second, "taskNo": "ABC"})).json() == new.json()
        for changed in (
            {**equivalent, "taskNo": "changed"},
            {**equivalent, "items": {"electricity": {"meter2": equivalent["items"]["electricity"]["meter2"]}}},
        ):
            assert_error(await client.post(GROUP_FIRST, json=changed), 409, "event_conflict")
        for items in ({}, {"electricity": {}}, {"electricity": []}):
            assert_error(await client.post(GROUP_FIRST, json={**equivalent, "items": items}), 422, "values")
        assert_error(await client.post(GROUP_FIRST, content='{"items":{},"items":{}}',
                                       headers={"content-type": "application/json"}), 422, "invalid_request")
        assert_error(await client.post(GROUP_FIRST, content=" " * 65537,
                                       headers={"content-type": "application/json"}), 413, "payload_too_large")
        assert_error(await client.post(GROUP_FIRST, content=json.dumps(equivalent)), 415, "media_type")
        uncertain = deepcopy(second)
        uncertain["observedAt"] = "2026-11-24T12:02:00+08:00"
        uncertain["items"]["meter3"] = uncertain["items"]["meter2"]
        assert_error(await client.post(GROUP_FIRST, json=group_first(uncertain)), 422, "metric_scope")
    assert session.execute(text("SELECT COUNT(*) FROM energy_ingest_receipts")).scalar_one() == 2
    assert session.execute(text("SELECT COUNT(*) FROM energy_consumption_main")).scalar_one() == 4


@pytest.mark.asyncio
async def test_metric_patch_query_preserves_disabled_group_keys(app_and_db):
    app, _, _, _ = app_and_db
    install_auth(app)
    keys = [".", "..", "%2e", "QA/电力"]
    async with client_for(app) as client:
        for group in keys:
            assert (await client.post(GROUPS, headers=ADMIN, json=body(group))).status_code == 200
            metric = {"meterId": "meter1", "groupKey": group, "metricKey": "qa009", "slotNo": 1,
                      "nameZh": "指标", "nameEn": "Original", "valueType": "number",
                      "quantityKey": "power", "measurementMode": "instantaneous", "enabled": True}
            assert (await client.post(METRICS, headers=ADMIN, json=metric)).status_code == 200
            assert (await client.patch(GROUPS, headers=ADMIN, params={"groupKey": group},
                                       json={"enabled": False})).status_code == 200
            params = {key: metric[key] for key in ("meterId", "groupKey", "metricKey")}
            assert (await client.patch(METRICS, params=params, json={"nameEn": "Denied"})).status_code == 401
            assert (await client.patch(METRICS, headers=OPERATOR, params=params, json={"nameEn": "Denied"})).status_code == 403
            changed = await client.patch(METRICS, headers=ADMIN, params=params, json={"nameEn": "Updated " + group})
            assert changed.status_code == 200, changed.text
            assert changed.json()["data"]["groupKey"] == group
        listed = (await client.get(METRICS, headers=ADMIN, params={"meterId": "meter1"})).json()["data"]
        assert {row["groupKey"]: row["nameEn"] for row in listed} == {group: "Updated " + group for group in keys}
        schema = app.openapi()["paths"]
        legacy = schema["/api/v1" + METRICS + "/{meter_id}/{group_key}/{metric_key}"]["patch"]
        exact = schema["/api/v1" + METRICS]["patch"]
        assert {param["in"] for param in legacy["parameters"]} == {"path"}
        assert {(param["name"], param["in"]) for param in exact["parameters"]} == {
            ("meterId", "query"), ("groupKey", "query"), ("metricKey", "query"),
        }
        assert exact["security"] == legacy["security"] == [{"HTTPBearer": []}]

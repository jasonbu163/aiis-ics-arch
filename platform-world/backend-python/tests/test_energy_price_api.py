"""隔离验证能源动态单价 HTTP 合同和旧三价路由退役。"""

from common.project_paths import repository_root
from datetime import date, datetime, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

import pytest
from httpx import ASGITransport, AsyncClient

from app.energy.crud import async_energy_price as crud
from app.energy.schemas.energy_price import OUTPUT_ZONE
from app.energy.schemas.energy_pricing import PricingPage
from app.energy.services import async_energy_pricing as service
from core.deps import get_current_user
from core.registrar import create_app
from database import get_db


pytestmark = pytest.mark.no_db
PRICING = "/api/v1/energy/pricing"
OLD_ROUTES = (("GET", "/api/v1/energy"), ("GET", "/api/v1/energy/current"), ("POST", "/api/v1/energy"))


def app_for():
    app = create_app(testing=True)
    session = SimpleNamespace(commit=AsyncMock(), rollback=AsyncMock())
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(role="admin", username="fixture")
    app.dependency_overrides[get_db] = lambda: session
    return app, session


async def test_exact_old_routes_absent_from_app_and_openapi():
    app = create_app(testing=True)
    assert all(path not in app.openapi()["paths"] for _, path in OLD_ROUTES)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        for method, path in OLD_ROUTES:
            assert (await client.request(method, path)).status_code == 404


@pytest.mark.parametrize("fields,unit", [
    ({}, None), ({"unit": None}, None), ({"unit": ""}, None),
    ({"unit": "  "}, None), ({"unit": " CNY/m³ "}, "CNY/m³"),
])
async def test_item_creation_accepts_a_blank_unit(fields, unit):
    app, session = app_for()
    session.add = Mock()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(PRICING + "/items", json={"itemKey": "water", "nameZh": "工业用水", **fields})
    assert response.status_code == 200, response.text
    assert response.json()["data"]["unit"] == (unit or "")
    assert session.add.call_args.args[0].unit == unit
    session.commit.assert_awaited_once()


@pytest.mark.parametrize("blank", [None, "", "  "])
async def test_clearing_item_unit_preserves_the_existing_price_lock(monkeypatch, blank):
    app, session = app_for()
    item = SimpleNamespace(item_key="water", name_zh="工业用水", name_en=None,
                           unit="CNY/m³", sort_order=0, enabled=True)
    lookup = AsyncMock(return_value=True)
    monkeypatch.setattr(crud, "items_for_update", AsyncMock(return_value={"water": item}))
    monkeypatch.setattr(crud, "item_has_price", lookup)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        path = PRICING + "/items/water"
        renamed = await client.patch(path, json={"nameEn": "Industrial Water"})
        assert renamed.status_code == 200
        assert renamed.json()["data"]["unit"] == "CNY/m³"
        lookup.assert_not_awaited()

        equivalent = await client.patch(path, json={"unit": " CNY/m³ "})
        assert equivalent.status_code == 200
        lookup.assert_not_awaited()

        locked = await client.patch(path, json={"unit": "CNY/L"})
        assert locked.status_code == 422
        assert locked.json()["errorCode"] == "energy.pricing_unit_in_use"
        assert item.unit == "CNY/m³"

        cleared = await client.patch(path, json={"unit": blank})
        assert cleared.status_code == 200
        assert cleared.json()["data"]["unit"] == ""
        assert item.unit is None

        restored = await client.patch(path, json={"unit": "CNY/m³"})
        assert restored.status_code == 422
        assert restored.json()["errorCode"] == "energy.pricing_unit_in_use"
        assert item.unit is None

        lookup.return_value = False
        restored = await client.patch(path, json={"unit": "CNY/m³"})
        assert restored.status_code == 200
        assert restored.json()["data"]["unit"] == item.unit == "CNY/m³"


async def test_dates_are_validated_before_pricing_history(monkeypatch):
    app, session = app_for()
    history = AsyncMock(return_value=PricingPage(items=[], columns=[], total=0, page=2, page_size=24))
    monkeypatch.setattr(service, "price_history", history)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        for value in ("2024-02-29", "0001-01-01", "9999-12-31", "2099-01-01"):
            response = await client.get(PRICING + "/hours", params={"date": value, "page": 2, "pageSize": 24})
            assert response.status_code == 200, response.text
            history.assert_awaited_with(session, 2, 24, date.fromisoformat(value))
        for query in ("date=", "date=2026-2-01", "date=2026-02-29", "date=2026-10-13&date=2026-10-12", "date=no"):
            history.reset_mock()
            assert (await client.get(PRICING + "/hours?" + query)).status_code == 422
            history.assert_not_awaited()


@pytest.mark.parametrize("literal", ["1.23450000000000001", "999999.99990000001", "0.00001",
                                    "1e-5", "1e999", "-0.0001", "NaN", "Infinity", "true"])
async def test_raw_precision_and_invalid_numbers_are_rejected_before_writing(monkeypatch, literal):
    app, session = app_for()
    write = AsyncMock()
    monkeypatch.setattr(service, "save_hour", write)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(PRICING + "/hours", content='{"items":{"water":{"price":' + literal + '}}}',
                                     headers={"Content-Type": "application/json"})
    assert response.status_code == 422, response.text
    write.assert_not_awaited()
    session.commit.assert_not_awaited()


@pytest.mark.parametrize("observed_at,expected_status", [
    ("1000-01-01T00:00:00Z", 422),
    ("1000-01-01T08:00:00+08:00", 422),
    ("1000-01-01T00:54:16.999999Z", 422),
    ("1000-01-01T00:54:17Z", 200),
    ("1000-01-01T00:54:18Z", 200),
])
async def test_dynamic_write_checks_and_serializes_mysql_hour_boundary(monkeypatch, observed_at, expected_status):
    app, session = app_for()
    hour = datetime(1000, 1, 1, 8, 54, 17)
    monkeypatch.setattr(crud, "items_for_update", AsyncMock(return_value={"water": SimpleNamespace(enabled=True)}))
    write = AsyncMock(return_value=[(None, SimpleNamespace(item_key="water", price=Decimal("1.2345"),
                                                          observed_at=hour, updated_at=hour))])
    monkeypatch.setattr(crud, "upsert_hour", write)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(PRICING + "/hours", json={"observedAt": observed_at,
                                                              "items": {"water": {"price": "1.2345"}}})
    assert response.status_code == expected_status, response.text
    if expected_status == 422:
        write.assert_not_awaited()
        session.commit.assert_not_awaited()
    else:
        write.assert_awaited_once()
        session.commit.assert_awaited_once()
        _, saved_hour, prices, actor, observed, _ = write.call_args.args
        assert observed == datetime.fromisoformat(observed_at).astimezone(OUTPUT_ZONE).replace(tzinfo=None)
        assert (saved_hour, actor, prices["water"]["price"]) == (hour, "fixture", Decimal("1.2345"))
        assert response.json()["data"]["hourStart"] == "1000-01-01T08:54:17+08:00"
        assert response.json()["data"]["values"]["water"]["price"] == 1.2345


def test_published_pricing_openapi_matches_live_routes_and_bearer():
    import json
    from pathlib import Path


    published = repository_root(Path(__file__).resolve().parents[1]) / "contracts/published/http-api/energy-pricing-v1/openapi.json"
    contract = json.loads(published.read_text())
    runtime = create_app(testing=True).openapi()
    paths = {path: ops for path, ops in runtime["paths"].items() if path.startswith("/api/v1/energy/pricing/")}
    assert contract["paths"] == paths
    operations = [operation for methods in paths.values() for operation in methods.values()]
    assert len(operations) == 6
    assert all(operation["tags"] == ["Energy"] and operation["security"] for operation in operations)
    for kind, components in contract["components"].items():
        assert components == {name: runtime["components"][kind][name] for name in components}

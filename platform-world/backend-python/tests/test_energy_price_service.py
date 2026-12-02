"""能源动态单价精确金额、时间边界及事务单测。"""
from datetime import date, datetime, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import AsyncMock

from pydantic import ValidationError
import pytest

from app.energy.crud import async_energy_price as crud
from app.energy.schemas.energy_price import history_bounds
from app.energy.schemas.energy_pricing import PriceValueIn, PricingHourWrite
from app.energy.services import async_energy_pricing as service


pytestmark = pytest.mark.no_db


@pytest.mark.parametrize("value", [0, "0.000000", "1.2345", "999999.9999", "1.2345000000000000000000000000000000", "1e-4"])
def test_valid_precise_prices(value):
    result = PriceValueIn(price=value)
    assert result.price == Decimal(str(value))
    assert isinstance(result.price, Decimal)


@pytest.mark.parametrize("value", [True, False, None, "", " ", "abc", "NaN", "Infinity", float("inf"), float("nan"), -1,
                                   "999999.99991", "1000000", "0.00001", "1.2345000000000000000000000000000001", "1_000", [], {}])
def test_invalid_prices(value):
    with pytest.raises(ValidationError):
        PriceValueIn(price=value)


@pytest.mark.parametrize("field", ["id", "operator", "createdAt", "updatedAt", "remarks"])
def test_server_metadata_cannot_be_forged(field):
    with pytest.raises(ValidationError):
        PricingHourWrite(items={"water": {"price": 0, field: "forged"}})


@pytest.mark.parametrize("failure", ["write", "snapshot", "commit"])
async def test_service_failure_rolls_back_without_partial_write(failure, monkeypatch):
    db = SimpleNamespace(commit=AsyncMock(), rollback=AsyncMock())
    if failure == "commit":
        db.commit.side_effect = RuntimeError("failed commit")
    row = SimpleNamespace(item_key="water", price=None if failure == "snapshot" else Decimal(0),
                          observed_at="invalid time" if failure == "snapshot" else None)
    write = AsyncMock(return_value=[(None, row)], side_effect=RuntimeError("failed write") if failure == "write" else None)
    monkeypatch.setattr(crud, "items_for_update", AsyncMock(return_value={"water": SimpleNamespace(enabled=True)}))
    monkeypatch.setattr(crud, "upsert_hour", write)
    with pytest.raises((RuntimeError, ValidationError)):
        await service.save_hour(db, PricingHourWrite(items={"water": {"price": 0}}),
                                "actor", datetime(2026, 10, 13, tzinfo=timezone.utc))
    db.rollback.assert_awaited_once()
    if failure != "commit":
        db.commit.assert_not_awaited()


def test_extreme_history_dates_keep_open_bounds():
    assert history_bounds(date.min)[0] == datetime.min
    assert history_bounds(date.max)[1] is None


def test_shanghai_repeated_hour_has_one_canonical_bucket_and_retains_actual_event():
    from datetime import timedelta
    from app.energy.pricing import storage_bounds, storage_hour, storage_time

    first = datetime.fromisoformat("1991-09-15T01:30:00+09:00")
    second = datetime.fromisoformat("1991-09-15T01:30:00+08:00")
    assert storage_hour(first) == storage_hour(second) == datetime(1991, 9, 15, 0)
    assert storage_time(first) == datetime(1991, 9, 15, 0, 30)
    assert storage_time(second) == datetime(1991, 9, 15, 1, 30)
    start, end = storage_bounds(date(1991, 9, 15))
    assert (end - start) == timedelta(hours=25)
    start, end = history_bounds(date(1991, 9, 15))
    buckets = {storage_hour((start + timedelta(hours=hour, minutes=30)).replace(tzinfo=timezone.utc))
               for hour in range(int((end - start).total_seconds() / 3600))}
    assert len(buckets) == 24

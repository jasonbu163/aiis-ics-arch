"""能源价格输入校验与局部 JSON number 输出合同。"""
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from decimal import Decimal, InvalidOperation
import re
import math
from pydantic import ConfigDict, field_validator
from common.schema_base import ApiSchema


class PriceInput(ApiSchema):
    model_config = ConfigDict(extra="forbid")
    observed_at: datetime | None = None

    @field_validator("observed_at", mode="before")
    @classmethod
    def validate_observed_at(cls, value):
        if value is None:
            return None
        if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:\d{2})", value):
            raise ValueError("invalid_observed_at")
        try:
            instant = datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)
            canonical_hour_start(instant)
            return instant
        except (ValueError, OverflowError) as exc:
            raise ValueError("invalid_observed_at") from exc


BUSINESS_ZONE = ZoneInfo("Asia/Shanghai")
# Stable minute-offset ISO output remains browser parseable for historical LMT too.
OUTPUT_ZONE = timezone(timedelta(hours=8))


def parse_history_date(value: str) -> date:
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise ValueError("invalid_date")
    return date.fromisoformat(value)


def history_bounds(day: date):
    # Clamp only the unrepresentable edge of year 1; persisted times start at 1000.
    def utc_midnight(value):
        try:
            return datetime.combine(value, datetime.min.time(), BUSINESS_ZONE).astimezone(timezone.utc).replace(tzinfo=None)
        except OverflowError:
            return datetime.min
    start = utc_midnight(day)
    end = utc_midnight(day + timedelta(days=1)) if day < date.max else None
    return start, end


def canonical_hour_start(observed_at: datetime) -> datetime:
    """规范民用小时并校验事件/派生桶均可写入 MySQL DATETIME。"""
    instant = observed_at.astimezone(timezone.utc)
    hour_start = instant.astimezone(BUSINESS_ZONE).replace(
        minute=0, second=0, microsecond=0, fold=0,
    ).astimezone(timezone.utc)
    if instant.year < 1000 or hour_start.year < 1000:
        raise ValueError("unpersistable_observed_at")
    return hour_start


def json_safe_validation_input(value):
    if isinstance(value, Decimal):
        return {"decimal": str(value)}
    if isinstance(value, float) and not math.isfinite(value):
        return {"nonfinite": str(value)}
    if isinstance(value, dict):
        return {key: json_safe_validation_input(item) for key, item in value.items()}
    if isinstance(value, list):
        return [json_safe_validation_input(item) for item in value]
    return value


def exact_price(value):
    if isinstance(value, bool) or not isinstance(value, (int, float, str, Decimal)):
        raise ValueError("invalid_price")
    if isinstance(value, str) and not re.fullmatch(r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?", value):
        raise ValueError("invalid_price")
    try:
        number = Decimal(str(value))
    except InvalidOperation as exc:
        raise ValueError("invalid_price") from exc
    if not number.is_finite() or not 0 <= number <= Decimal("999999.9999"):
        raise ValueError("invalid_price")
    # Decimal tuple examination avoids context rounding, including long trailing zeros.
    digits = number.as_tuple().digits
    exponent = number.as_tuple().exponent
    trailing = 0
    for digit in reversed(digits):
        if digit != 0:
            break
        trailing += 1
    if number != 0 and exponent + trailing < -4:
        raise ValueError("invalid_price_precision")
    return number

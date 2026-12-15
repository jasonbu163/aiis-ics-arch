"""能耗曲线组的逐条表计绑定、v1 投影及事务合并。"""
from collections import defaultdict

from sqlalchemy.exc import IntegrityError

from ..crud import async_energy_curve_groups as crud
from ..domain import identifier, reject
from ..models import EnergyCurveGroup
from ..profile import allowed_meter
from .energy_meters import effective_profile
from .energy_sampling_groups import require_enabled
from .write_sources import commit


_FIELDS = ("title_zh", "title_en", "group_key", "sort_order", "enabled", "series")


def _meters(series):
    return {item["meterId"] for item in series}


def _bind(series, meter):
    return [{**item, "meterId": meter} for item in series]


def _data(row, *, v2):
    data = {
        "curveGroupKey": row.curve_group_key, "titleZh": row.title_zh, "titleEn": row.title_en,
        "groupKey": row.group_key, "sortOrder": row.sort_order,
        "enabled": row.enabled, "series": row.series,
    }
    if not v2:
        data["meterId"], = _meters(row.series)
        data["series"] = [{field: value for field, value in item.items() if field != "meterId"}
                          for item in row.series]
    return data


async def list_groups(db, profile, user, meter, *, enabled_only, v2=False):
    profile = await effective_profile(db, profile)
    if meter is not None:
        allowed_meter(profile, user, meter)
    scope = set(profile["meterReadScopes"].get(user.role, ()))
    if not scope:
        return []
    result = []
    for row in await crud.list_groups(db, enabled_only):
        bound = _meters(row.series)
        if bound and bound <= scope and (meter is None or meter in bound) and (v2 or len(bound) == 1):
            result.append(_data(row, v2=v2))
    return result


async def _validate(db, profile, user, values, *, previous_refs):
    group = identifier(values["group_key"])
    for field in ("title_zh", "title_en"):
        values[field] = values[field].strip()
    if not values["title_zh"] and not values["title_en"]:
        reject()

    series = values["series"]
    keys = [(identifier(item["meterId"]), identifier(item["metricKey"])) for item in series]
    enabled = [key for item, key in zip(series, keys) if item["enabled"]]
    by_meter = defaultdict(list)
    for meter, key in keys:
        by_meter[meter].append(key)
    for meter in sorted(by_meter):
        allowed_meter(profile, user, meter)
    if not enabled or len(keys) != len(set(keys)):
        reject("curve_items")
    if {(meter, group) for meter in by_meter} - previous_refs:
        await require_enabled(db, group)

    metrics = {}
    for meter, metric_keys in sorted(by_meter.items()):
        for row in await crud.lock_metrics(db, meter, group, sorted(metric_keys)):
            metrics[meter, row.metric_key] = row
    # 指标停用只影响写入，现有序列仍可用于历史展示。
    if set(metrics) != set(keys) or any(row.value_type != "number" for row in metrics.values()):
        reject("curve_items")
    units = {(metrics[key].quantity_key, metrics[key].unit or "") for key in enabled}
    if len(units) != 1:
        reject("curve_units")
    if len(by_meter) > 1 and len({metrics[key].measurement_mode for key in enabled}) != 1:
        reject("curve_measurement_modes")


async def create(db, profile, user, item, *, v2=False):
    profile = await effective_profile(db, profile)
    key = identifier(item.curve_group_key)
    values = item.model_dump(exclude={"curve_group_key", "meter_id"})
    series = [entry.model_dump(by_alias=True) for entry in item.series]
    values["series"] = series if v2 else _bind(series, identifier(item.meter_id))
    await _validate(db, profile, user, values, previous_refs=set())
    row = EnergyCurveGroup(curve_group_key=key, **values)
    db.add(row)
    try:
        await db.flush()
    except IntegrityError as exc:
        duplicate = (exc.orig.args[:1] == (1062,)
                     or getattr(exc.orig, "sqlite_errorname", "") == "SQLITE_CONSTRAINT_PRIMARYKEY")
        if not duplicate:
            raise
        await db.rollback()
        reject("configuration_conflict", 409)
    result = _data(row, v2=v2)
    await commit(db)
    return result


async def patch(db, profile, user, key, item, *, v2=False):
    identifier(key)
    profile = await effective_profile(db, profile)
    changes = item.model_dump(exclude_unset=True)
    if not changes:
        reject()
    row = await crud.lock_group(db, key)
    if row is None:
        reject("not_found", 404)
    old_meters = _meters(row.series)
    if v2:
        scope = set(profile["meterReadScopes"].get(user.role, ()))
        if not old_meters <= scope:
            reject("not_found", 404)
    else:
        if len(old_meters) != 1:
            reject("not_found", 404)
        previous_meter, = old_meters
        allowed_meter(profile, user, previous_meter)
    if "series" in changes:
        changes["series"] = [entry.model_dump(by_alias=True) for entry in item.series]
    values = {field: getattr(row, field) for field in _FIELDS}
    if not v2:
        meter = identifier(changes.pop("meter_id", previous_meter))
        changes["series"] = _bind(changes.get("series", row.series), meter)
    values.update(changes)
    await _validate(db, profile, user, values, previous_refs={(meter, row.group_key) for meter in old_meters})
    for field, value in values.items():
        setattr(row, field, value)
    result = _data(row, v2=v2)
    await commit(db)
    return result

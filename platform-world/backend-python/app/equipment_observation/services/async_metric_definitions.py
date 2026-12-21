"""按登记写入的当前准入条件只读投影指标，来源启用不代表机器身份。"""
from sqlalchemy import select

from ..domain import reject
from ..models import EnergyMetric, MetricConfig, MetricGroup, SlotBinding
from . import energy_write_sources, write_sources
from .energy_meters import catalog
from .guard import verify_energy_target


def _require_enabled(source):
    if source is None or source.deleted_at is not None or not source.enabled:
        reject("source_not_enabled", 403)


async def observation(db, profile, source, target):
    await write_sources.check_profile(db, profile)
    _require_enabled(await write_sources.source_row(db, source))
    query = (
        select(MetricConfig.source_group_key, MetricConfig.metric_key, MetricConfig.value_type, MetricConfig.unit)
        .join(MetricGroup, MetricGroup.group_key == MetricConfig.source_group_key)
        .join(SlotBinding, SlotBinding.metric_key == MetricConfig.metric_key)
        .where(MetricGroup.enabled.is_(True), SlotBinding.group_key == MetricGroup.group_key,
               SlotBinding.target == target, SlotBinding.enabled.is_(True))
    )
    rows = await db.execute(query)
    return {"definitions": [
        {"groupKey": group, "metricKey": key, "valueType": kind, "unit": unit}
        for group, key, kind, unit in sorted(rows, key=lambda row: (row[0], row[1]))
    ]}


async def energy(db, profile, source, meter, group):
    await verify_energy_target(db, profile["target"])
    _require_enabled(await energy_write_sources.source_row(db, source, lock=False))
    if meter not in await catalog(db, profile):
        return {"definitions": []}
    # 已有指标所属采样组停用后仍可写入。
    query = select(EnergyMetric).where(
        EnergyMetric.meter_id == meter, EnergyMetric.group_key == group, EnergyMetric.enabled.is_(True)
    )
    rows = (await db.execute(query)).scalars()
    return {"definitions": [
        {"metricKey": row.metric_key, "valueType": row.value_type, "quantityKey": row.quantity_key,
         "measurementMode": row.measurement_mode, "unit": row.unit}
        for row in sorted(rows, key=lambda row: row.metric_key)
    ]}

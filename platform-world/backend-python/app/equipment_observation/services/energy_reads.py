"""受表计范围约束的原始能耗样本、只读统计与管理标注。"""
from sqlalchemy import func, select
from sqlalchemy.orm import aliased

from .configuration import energy_metric_data
from .energy_meters import effective_profile
from ..domain import reject, wire_time
from ..models import EnergyMetric, EnergySample
from ..profile import allowed_meter
from .energy_statistics import summarize
from .v2_domain import observed_time, scalar


def _readable_meters(profile, user, meter):
    if meter is not None:
        allowed_meter(profile, user, meter)
        return [meter]
    return profile.get("meterReadScopes", {}).get(user.role, [])


async def definitions(db, profile, user, meter):
    profile = await effective_profile(db, profile)
    meters = _readable_meters(profile, user, meter)
    rows = (await db.execute(
        select(EnergyMetric).where(EnergyMetric.meter_id.in_(meters))
        .order_by(EnergyMetric.meter_id, EnergyMetric.group_key, EnergyMetric.slot_no)
    )).scalars().all()
    return [energy_metric_data(row) for row in rows]


async def latest_target(db, profile, user, meter, group, metric_key, start, end):
    profile = await effective_profile(db, profile)
    meters = _readable_meters(profile, user, meter)
    filters = [EnergyMetric.meter_id.in_(meters)]
    if group is not None:
        filters.append(EnergyMetric.group_key == group)
    if metric_key is not None:
        filters.append(EnergyMetric.metric_key == metric_key)
    targets = select(EnergyMetric.meter_id, EnergyMetric.group_key).where(*filters).distinct().subquery()
    beginning = observed_time(start) if start is not None else None
    ending = observed_time(end) if end is not None else None
    if beginning is not None and ending is not None and beginning >= ending:
        reject("invalid_time_range")
    sample_filters = [EnergySample.meter_id == targets.c.meter_id, EnergySample.group_key == targets.c.group_key]
    if beginning is not None:
        sample_filters.append(EnergySample.observed_at >= beginning)
    if ending is not None:
        sample_filters.append(EnergySample.observed_at <= ending)
    # 每个候选组用现有表计／采样组／采集时间索引取一个候选，再按真实采集时刻比较。
    latest_id = (select(EnergySample.id).where(*sample_filters)
                 .order_by(EnergySample.observed_at.desc(), EnergySample.id.desc()).limit(1)
                 .correlate(targets).scalar_subquery())
    sample = aliased(EnergySample)
    target = (await db.execute(
        select(sample.meter_id, sample.group_key, sample.observed_at).select_from(targets)
        .join(sample, sample.id == latest_id)
        .order_by(sample.observed_at.desc(), sample.id.desc()).limit(1)
    )).one_or_none()
    if target is None:
        return None
    return {"meterId": target.meter_id, "groupKey": target.group_key, "observedAt": wire_time(target.observed_at)}


async def sample_data(db, row, metrics=None):
    if metrics is None:
        metrics = (await db.execute(select(EnergyMetric).where(EnergyMetric.meter_id == row.meter_id,
                   EnergyMetric.group_key == row.group_key))).scalars().all()
    slots = {f'{metric.slot_no:02d}': metric for metric in metrics}
    values = [{'metricKey': slots[key].metric_key, 'value': value, 'nameZh': slots[key].name_zh,
               'nameEn': slots[key].name_en, 'unit': slots[key].unit, 'measurementMode': slots[key].measurement_mode}
              for key, value in row.local_values.items() if key in slots]
    return {'id': str(row.id), 'meterId': row.meter_id, 'groupKey': row.group_key,
            'observedAt': wire_time(row.observed_at), 'quality': row.quality,
            'intervalStartAt': wire_time(row.interval_start_at), 'intervalEndAt': wire_time(row.interval_end_at),
            'values': values, 'remark': row.remark, 'reviewMark': row.review_mark,
            'createdAt': wire_time(row.created_at), 'updatedAt': wire_time(row.updated_at)}


async def samples(db, profile, user, meter, group, start, end, page, size):
    profile = await effective_profile(db, profile)
    conditions = [EnergySample.meter_id.in_(_readable_meters(profile, user, meter))]
    if group:
        conditions.append(EnergySample.group_key == group)
    if start:
        conditions.append(EnergySample.observed_at >= observed_time(start))
    if end:
        conditions.append(EnergySample.observed_at <= observed_time(end))
    if start and end and observed_time(start) > observed_time(end):
        reject('invalid_time_range')
    count = (await db.execute(select(func.count()).select_from(EnergySample).where(*conditions))).scalar_one()
    rows = (await db.execute(select(EnergySample).where(*conditions)
            .order_by(EnergySample.observed_at.desc(), EnergySample.id.desc()).offset((page-1)*size).limit(size))).scalars().all()
    return {'items': [await sample_data(db, row) for row in rows], 'total': count, 'page': page,
            'pageSize': size, 'totalPages': (count+size-1)//size}


async def summary(db, profile, user, meter, group, metric_key, start, end):
    profile = await effective_profile(db, profile)
    allowed_meter(profile, user, meter)
    beginning, ending = observed_time(start), observed_time(end)
    if beginning >= ending:
        reject('invalid_time_range')
    config = await db.get(EnergyMetric, (meter, group, metric_key))
    if config is None:
        reject('not_found', 404)
    conditions = [EnergySample.meter_id == meter, EnergySample.group_key == group]
    if config.measurement_mode == 'interval':
        conditions.extend([EnergySample.interval_start_at < ending, EnergySample.interval_end_at > beginning])
    else:
        conditions.extend([EnergySample.observed_at >= beginning, EnergySample.observed_at <= ending])
    rows = (await db.execute(select(EnergySample).where(*conditions)
                             .order_by(EnergySample.observed_at, EnergySample.id))).scalars().all()
    slot = f'{config.slot_no:02d}'
    decoded = [{'observedAt': row.observed_at, 'quality': row.quality, 'value': row.local_values.get(slot),
                'intervalStartAt': row.interval_start_at, 'intervalEndAt': row.interval_end_at} for row in rows]
    result = summarize(config.measurement_mode, config.unit, decoded, beginning, ending, config.rules or {})
    for key in ('amount', 'latest'):
        if result[key] is not None:
            result[key] = scalar(result[key], 'number')
    return {'meterId': meter, 'groupKey': group, 'metricKey': metric_key, 'measurementMode': config.measurement_mode,
            'quantityKey': config.quantity_key, 'unit': config.unit, 'from': wire_time(beginning), 'to': wire_time(ending),
            'latestObservedAt': wire_time(rows[-1].observed_at) if rows else None, **result}


async def detail(db, profile, user, identity):
    profile = await effective_profile(db, profile)
    row = await db.get(EnergySample, identity)
    if row is None or row.meter_id not in profile.get('meterReadScopes', {}).get(user.role, []):
        reject('not_found', 404)
    return row

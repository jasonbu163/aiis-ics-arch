"""按任务汇总表计指标，在一条语句内读取计量配置与边界事实。"""
from collections import defaultdict
from decimal import localcontext

from sqlalchemy import and_, case, func, literal, or_, select

from ..domain import ObservationError, identifier, task_no, wire_time
from ..models import EnergyMetric, EnergySample
from . import energy_statistics, v2_domain
from .guard import verify_energy_target


def _snapshot_query(task, meter, group, metric):
    sample, config = EnergySample, EnergyMetric
    scope = [sample.task_no == task]
    for column, value in ((sample.meter_id, meter), (sample.group_key, group)):
        if value is not None:
            scope.extend((column == value, func.length(column) == len(value.encode("utf-8"))))
    bounds = select(
        sample.meter_id, sample.group_key,
        func.min(sample.observed_at).label("first_at"), func.max(sample.observed_at).label("last_at"),
        func.min(case((sample.interval_start_at < sample.interval_end_at, sample.interval_start_at))).label("left_at"),
        func.max(case((sample.interval_start_at < sample.interval_end_at, sample.interval_end_at))).label("right_at"),
    ).where(*scope).group_by(sample.meter_id, sample.group_key).cte("task_bounds")

    def same_group(model):
        return and_(model.meter_id == bounds.c.meter_id, model.group_key == bounds.c.group_key)

    # 任务号索引读取本任务事实，表计时间索引定位可能的外部冲突。
    windows = or_(sample.observed_at.between(bounds.c.first_at, bounds.c.last_at),
                  and_(sample.interval_start_at < bounds.c.right_at,
                       sample.interval_end_at > bounds.c.left_at))
    sample_fields = (
        sample.id, sample.task_no, sample.observed_at, sample.quality,
        sample.interval_start_at, sample.interval_end_at, sample.local_values,
    )
    config_fields = (config.metric_key, config.slot_no, config.measurement_mode, config.unit, config.rules)
    samples = select(
        sample.meter_id, sample.group_key, *sample_fields,
        *(literal(None, type_=column.type).label(column.key) for column in config_fields),
    )
    relevant_samples = samples.where(*scope)
    other_samples = samples.join(bounds, same_group(sample)).where(
        or_(sample.task_no.is_(None), sample.task_no != task), windows,
    )
    # UNION ALL 使配置与样本共享 MySQL 的语句快照，同时避免指标和历史行的笛卡尔积。
    configs = select(config.meter_id, config.group_key, *(literal(None) for _ in sample_fields),
                     *config_fields).join(bounds, same_group(config))
    if metric is not None:
        configs = configs.where(config.metric_key == metric, func.length(config.metric_key) == len(metric.encode("utf-8")))
    return relevant_samples.union_all(other_samples, configs)


def _series(samples, slot):
    rows = []
    for sample in samples:
        value = sample.local_values.get(slot)
        rows.append({"observedAt": sample.observed_at, "recordId": sample.id, "quality": sample.quality,
                     "intervalStartAt": sample.interval_start_at, "intervalEndAt": sample.interval_end_at,
                     "value": value if type(value) in (int, float) else None})
    return rows


def _has_interval(row):
    start, end = row["intervalStartAt"], row["intervalEndAt"]
    return start is not None and end is not None and start < end


def _overlaps(row, start, end):
    return _has_interval(row) and row["intervalStartAt"] < end and row["intervalEndAt"] > start


def _usage(config, rows, others):
    mode, unit = config.measurement_mode, config.unit
    if mode == "instantaneous":
        return "instantaneous_not_usage", None, None, None
    if not unit:
        return "unit_unknown", None, None, None
    if mode == "cumulative":
        start, end = rows[0]["observedAt"], rows[-1]["observedAt"]
        if start == end:
            return "insufficient_samples", None, None, None
        if any(start <= row.observed_at <= end for row in others):
            return "task_boundary", None, None, None
    else:
        valued = [row for row in rows if row["value"] is not None]
        intervals = [row for row in valued if _has_interval(row)]
        if not intervals:
            return "bad_or_missing_sample", None, None, None
        start = min(row["intervalStartAt"] for row in intervals)
        end = max(row["intervalEndAt"] for row in intervals)
        slot = f"{config.slot_no:02d}"
        if any(type(row.local_values.get(slot)) in (int, float)
               and row.interval_start_at is not None and row.interval_end_at is not None
               and row.interval_start_at < row.interval_end_at
               and row.interval_start_at < end and row.interval_end_at > start for row in others):
            return "task_boundary", None, None, None
        if len(valued) != len(intervals) or any(row["value"] is None and _overlaps(row, start, end) for row in rows):
            return "bad_or_missing_sample", None, None, None
    # binary64 的十进制表示覆盖约 633 个数量级，保留求和及相减的有效尾数。
    with localcontext() as ctx:
        ctx.prec = 700
        summary = energy_statistics.summarize(mode, unit, rows, start, end, config.rules or {})
    if summary["reason"] is not None:
        return summary["reason"], None, None, None
    try:
        amount = v2_domain.scalar(summary["amount"], "number")
    except ObservationError:
        return "amount_out_of_range", None, None, None
    return None, amount, start, end


def _item(config, samples, others):
    rows = _series(samples, f"{config.slot_no:02d}")
    if not any(row["value"] is not None for row in rows):
        return None
    latest, _ = energy_statistics.latest_reading(rows)
    reason, amount, start, end = _usage(config, rows, others)
    state = "incomplete" if reason else "observed"
    if config.measurement_mode == "instantaneous":
        state = "reading"
    return {
        "meterId": config.meter_id, "groupKey": config.group_key, "metricKey": config.metric_key,
        "measurementMode": config.measurement_mode, "unit": config.unit or None, "state": state, "reason": reason,
        "amount": amount, "from": wire_time(start), "to": wire_time(end),
        "latest": v2_domain.scalar(latest, "number") if latest is not None else None,
        "latestObservedAt": wire_time(rows[-1]["observedAt"]) if latest is not None else None,
    }


async def summarize(db, profile, task, meter, group, metric):
    task = task_no(task)
    meter, group, metric = (identifier(value) if value is not None else None for value in (meter, group, metric))
    await verify_energy_target(db, profile["target"])
    rows = (await db.execute(_snapshot_query(task, meter, group, metric))).all()
    own, other, configs = defaultdict(list), defaultdict(list), []
    for row in rows:
        key = row.meter_id, row.group_key
        if row.id is None:
            configs.append(row)
        else:
            (own if row.task_no == task else other)[key].append(row)
    for samples in own.values():
        samples.sort(key=lambda row: (row.observed_at, row.id))
    items = []
    for config in sorted(configs, key=lambda row: tuple(
        value.encode("utf-8") for value in (row.meter_id, row.group_key, row.metric_key)
    )):
        key = config.meter_id, config.group_key
        item = _item(config, own[key], other[key])
        if item is not None:
            items.append(item)
    return {"taskNo": task, "items": items}

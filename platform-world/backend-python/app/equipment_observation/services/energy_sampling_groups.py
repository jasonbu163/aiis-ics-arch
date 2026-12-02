"""采样组目录管理和配置引用事务锁。"""
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from ..domain import identifier, reject
from ..models import EnergySamplingGroup
from .write_sources import commit


def _data(row):
    return {"groupKey": row.group_key, "nameZh": row.name_zh, "nameEn": row.name_en,
            "sortOrder": row.sort_order, "enabled": row.enabled}


async def list_groups(db):
    rows = (await db.execute(select(EnergySamplingGroup)
                              .order_by(EnergySamplingGroup.sort_order, EnergySamplingGroup.group_key))).scalars()
    return [_data(row) for row in rows]


async def require_enabled(db, key):
    row = await db.get(EnergySamplingGroup, key, with_for_update=True)
    if row is None or not row.enabled:
        reject("sampling_group_unavailable")


async def create(db, item):
    identifier(item.group_key)
    row = EnergySamplingGroup(**item.model_dump())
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
    result = _data(row)
    await commit(db)
    return result


async def patch(db, key, item):
    identifier(key)
    changes = item.model_dump(exclude_unset=True)
    if not changes:
        reject()
    row = await db.get(EnergySamplingGroup, key, with_for_update=True)
    if row is None:
        reject("not_found", 404)
    for field, value in changes.items():
        setattr(row, field, value)
    result = _data(row)
    await commit(db)
    return result

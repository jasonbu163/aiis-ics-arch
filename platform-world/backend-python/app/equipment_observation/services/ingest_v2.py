"""观测与能耗登记写入共用的事务内回执查询。"""
from sqlalchemy import select


async def _previous(db, model, target, producer_id, event_id):
    query = select(model).where(model.target == target, model.producer_id == producer_id,
                                model.event_id == event_id).with_for_update()
    return (await db.execute(query)).scalar_one_or_none()

"""读取主库时钟，按业务时区转换。"""
from common.integration.storage import to_storage_time
from sqlalchemy import text


async def current_clock(db):
    utc_now = (await db.execute(text("SELECT UTC_TIMESTAMP(6)"))).scalar_one()
    return to_storage_time(utc_now)

"""排班采用开关。"""
from app.scheduling.config import scheduling_settings
from app.scheduling.errors import SchedulingError
from common.exceptions import BusinessException


async def adopted():
    if not scheduling_settings.SCHEDULING_ADOPTED:
        raise BusinessException(SchedulingError.NOT_ADOPTED, 503)

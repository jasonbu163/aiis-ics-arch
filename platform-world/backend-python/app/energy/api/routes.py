"""在能源模块公开逐项目价格 API。"""
from fastapi import APIRouter

from . import energy_pricing

router = APIRouter()
router.include_router(energy_pricing.router)

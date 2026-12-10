"""注册能源单价的 Web 和可信内网集成路由。"""
from fastapi import APIRouter

from . import energy_pricing

router = APIRouter()
router.include_router(energy_pricing.router)
router.include_router(energy_pricing.integration_router)

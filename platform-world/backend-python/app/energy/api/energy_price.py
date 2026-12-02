"""能源单价 API 的精确 JSON 数字解析与时间参数工具。"""
import json
from decimal import Decimal
from datetime import datetime, timezone
from fastapi.exceptions import RequestValidationError
from fastapi import Request, Response
from fastapi.routing import APIRoute
from app.energy.schemas.energy_price import parse_history_date


class PriceJSONRequest(Request):
    """价格模块保留原始 JSON number 精度，避免 float 先行舍入。"""

    async def json(self):
        return json.loads(await self.body(), parse_float=Decimal)


class PriceRoute(APIRoute):
    """只替换本模块请求解析；校验与异常继续由 FastAPI 处理。"""

    def get_route_handler(self):
        handler = super().get_route_handler()

        async def exact_price_request(request: Request) -> Response:
            return await handler(PriceJSONRequest(request.scope, request.receive))

        return exact_price_request


def utc_now():
    """每次请求由 API 捕获一次，便于固定钟验证。"""
    return datetime.now(timezone.utc)


def history_day(request, date):
    if "date" not in request.query_params:
        return None
    try:
        if len(request.query_params.getlist("date")) != 1:
            raise ValueError("duplicate_date")
        return parse_history_date(date)
    except ValueError as exc:
        raise RequestValidationError([
            {"type": "value_error", "loc": ("query", "date"), "msg": "invalid_date", "input": date},
        ]) from exc


def observed_time(observed_at, now):
    if observed_at is None:
        return now
    if observed_at > now:
        raise RequestValidationError([
            {"type": "value_error", "loc": ("body", "observedAt"), "msg": "future_observed_at",
             "input": observed_at.isoformat()},
        ])
    return observed_at

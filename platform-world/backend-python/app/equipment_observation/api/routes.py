"""指标发现、双路写入、配置和查询 HTTP 入口。"""
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, Path, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from starlette.exceptions import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

from ..services.guard import EvidenceUnavailable, current_clock, verify_energy_target
from common.log import log_event
from common.integration.http import IntegrationPayloadError, strict_json
from core.deps import get_current_active_admin, require_permissions
from database import get_db
from ..domain import ObservationError, identifier, reject, response
from ..models import CardConfig, CurveGroup, MetricGroup
from ..profile import allowed_meter, display_profile, get_profile, require_energy_target
from ..schemas import (Card, CardPatch, Curve, CurvePatch, EnergyMetric as EnergyMetricInput,
                       EnergyMetricPatch, Group, GroupPatch, HistoryReview, Metric, MetricPatch, Remark, Slot, SlotPatch)
from ..services import (async_energy_curve_groups, async_energy_task_usage, configuration, energy_meters, energy_public_reads, energy_reads, energy_registered_ingest, energy_sampling_groups, energy_write_sources,
                        async_metric_definitions, reads, registered_ingest, write_sources)
from .energy_curve_contract import (CURVE_ERRORS, EnergyCurveCreate, EnergyCurveError, EnergyCurveListResponse,
                                    EnergyCurvePatch, EnergyCurveResponse, EnergyCurveCreateV2, EnergyCurvePatchV2,
                                    EnergyCurveListResponseV2, EnergyCurveResponseV2)
from .energy_meter_contract import (CreateEnergyMeter, EnergyMeterError, EnergyMeterListResponse,
                                    EnergyMeterResponse, METER_CHANGE_ERRORS, METER_READ_ERRORS, PatchEnergyMeter)
from .energy_public_read_contract import ENERGY_HISTORY_READ, ENERGY_TASK_USAGE_READ, LATEST_ENERGY_READ
from .energy_sampling_group_contract import (
    GROUP_CREATE_ERRORS, GROUP_PATCH_ERRORS, GROUP_READ_ERRORS, CreateEnergySamplingGroup,
    EnergySamplingGroupListResponse, EnergySamplingGroupResponse, PatchEnergySamplingGroup,
)
from .write_source_contract import (
    CreateWriteSource, DEFINITION_ERRORS, ENERGY_WRITE_REQUEST, EnergyDefinitionResponse,
    ObservationDefinitionResponse, PatchWriteSource, SOURCE_PATTERN, WRITE_REQUEST,
)


class ObservationRoute(APIRoute):
    def get_route_handler(self):
        handler = super().get_route_handler()
        by_task = self.path.endswith("/by-taskno/{taskNo}")
        # 新旧入口使用同一鉴权、严格 JSON 和错误响应策略。
        path = self.path.removesuffix("/by-taskno/{taskNo}").replace(
            "/integration/energy/consumption/", "/integration/energy/"
        )
        is_energy = "/energy/" in path
        is_task_usage = path.endswith("/integration/energy/task-usage")
        async def protected(request):
            public_energy_read = request.method == "GET" and (is_task_usage or path.endswith(
                ("/integration/energy/latest", "/integration/energy/samples")
            ))
            curve_route = is_energy and "/curve-configs" in path
            sampling_group_route = path.endswith("/energy/sampling-groups")
            stable_validation = (public_energy_read or curve_route or sampling_group_route
                                 or path.endswith(("/integration/observations", "/integration/observations/latest"))
                                 or path.endswith("/integration/energy/registered-samples")
                                 or path.endswith(("/energy/meters", "/metric-definitions"))
                                 or "/equipment/write-sources" in path or "/energy/write-sources" in path)
            try:
                if by_task and "taskNo" in request.query_params:
                    reject()
                try:
                    return await handler(request)
                except HTTPException as exc:
                    if not (curve_route or sampling_group_route) or exc.status_code not in (401, 403):
                        raise
                    reject("unauthenticated" if exc.status_code == 401 else "forbidden", exc.status_code)
                except RequestValidationError:
                    if not stable_validation:
                        raise
                    reject()
                except DBAPIError:
                    reject("not_ready", 503)
            except EvidenceUnavailable:
                return JSONResponse(status_code=503, content={"code": 503, "message": "equipment_observation.not_ready",
                                    "data": None, "errorCode": "equipment_observation.not_ready"})
            except ObservationError as exc:
                code = f"equipment_observation.{exc.reason}"
                try:
                    log_event("WARNING", "observation.request_rejected", status=exc.status,
                              reason=exc.reason, method=request.method)
                except Exception:
                    pass
                return JSONResponse(status_code=exc.status, content={"code": exc.status, "message": code,
                                    "data": None, "errorCode": code},
                                    headers={"WWW-Authenticate": "Bearer"} if exc.status == 401 else None)
            finally:
                if is_task_usage:
                    # Uvicorn 在 ASGI 响应开始时从 scope 生成访问日志。
                    request.scope["query_string"] = b""
                    if by_task:
                        request.scope["path"] = self.path
                        request.scope["raw_path"] = self.path.encode()
        return protected


router = APIRouter(route_class=ObservationRoute)
equipment_reader = require_permissions("equipment-observation-read")
monitor_reader = require_permissions("monitor-observation-read")
energy_reader = require_permissions("energy-consumption-read")


def energy_profile():
    return require_energy_target(get_profile())


def browse_profile(request, *, energy=False):
    schema = getattr(request.state, "local_mysql_schema", None)
    if schema is not None:
        return display_profile(schema)
    return energy_profile() if energy else get_profile()


def admin_scope(_user):
    # Global configuration needs admin, while record queries separately filter devices.
    return get_profile()


def language(request):
    return "en-US" if request.headers.get("accept-language", "").lower().startswith("en") else "zh-CN"


async def strict_body(request):
    if request.headers.get("content-type", "").split(";", 1)[0].strip().lower() != "application/json":
        raise ObservationError(415, "media_type")
    parameters = request.headers.get("content-type", "").split(";")[1:]
    if (request.headers.get("content-encoding", "identity").strip().lower() != "identity"
            or any(key.strip().lower() == "charset" and value.strip().strip('"').lower() != "utf-8"
                   for key, _, value in (parameter.partition("=") for parameter in parameters))):
        reject("media_type", 415)
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > 65536:
            raise ObservationError(413, "payload_too_large")
        body.extend(chunk)
    try:
        return strict_json(bytes(body))
    except (IntegrationPayloadError, ValueError, UnicodeError, RecursionError):
        reject()


@router.get("/integration/observations/metric-definitions", tags=["Observation - Metrics - Integration"],
            summary="Public — Get writable observation metric definitions",
            response_model=ObservationDefinitionResponse, responses=DEFINITION_ERRORS, openapi_extra={"security": []})
async def registered_observation_definitions(
    request: Request, source: str = Query(alias="sourceKey", pattern=SOURCE_PATTERN),
    target: Literal["latest", "history"] = Query(), db: AsyncSession = Depends(get_db),
):
    if len(request.query_params.multi_items()) != 2:
        reject()
    profile = require_energy_target(get_profile())
    await verify_energy_target(db, profile["target"])
    return response(await async_metric_definitions.observation(db, profile, source, target))


@router.get("/integration/energy/consumption/metric-definitions", tags=["Energy - Configuration - Integration"],
            summary="Public — Get writable energy metric definitions",
            response_model=EnergyDefinitionResponse, responses=DEFINITION_ERRORS, openapi_extra={"security": []})
async def registered_energy_definitions(
    request: Request, source: str = Query(alias="sourceKey", pattern=SOURCE_PATTERN),
    meter: str = Query(alias="meterId", min_length=1, max_length=64),
    group: str = Query(alias="groupKey", min_length=1, max_length=64), db: AsyncSession = Depends(get_db),
):
    if len(request.query_params.multi_items()) != 3:
        reject()
    identifier(meter)
    identifier(group)
    return response(await async_metric_definitions.energy(db, energy_profile(), source, meter, group))


@router.get("/integration/energy/latest", include_in_schema=False, responses=LATEST_ENERGY_READ, openapi_extra={"security": []},
            summary="Public — Get latest energy samples")
@router.get("/integration/energy/consumption/latest", tags=["Energy - Consumption - Integration"],
             operation_id="public_energy_latest_api_v1_integration_energy_latest_get", responses=LATEST_ENERGY_READ, openapi_extra={"security": []},
            summary="Public — Get latest energy samples")
async def public_energy_latest(meter: str | None = Query(None, alias="meterId", min_length=1, max_length=64),
                               group: str | None = Query(None, alias="groupKey", min_length=1, max_length=64),
                               db: AsyncSession = Depends(get_db)):
    return response(await energy_public_reads.latest(db, energy_profile(), meter, group))


@router.get("/integration/energy/samples", include_in_schema=False, responses=ENERGY_HISTORY_READ, openapi_extra={"security": []},
            summary="Public — Get historical energy samples")
@router.get("/integration/energy/consumption/samples", tags=["Energy - Consumption - Integration"],
             operation_id="public_energy_history_api_v1_integration_energy_samples_get", responses=ENERGY_HISTORY_READ, openapi_extra={"security": []},
            summary="Public — Get historical energy samples")
async def public_energy_history(meter: str = Query(alias="meterId", min_length=1, max_length=64),
                                group: str | None = Query(None, alias="groupKey", min_length=1, max_length=64),
                                start: str = Query(alias="from"), end: str = Query(alias="to"),
                                page: int = Query(1, ge=1), size: int = Query(20, ge=1, le=100, alias="pageSize"),
                                db: AsyncSession = Depends(get_db)):
    return response(await energy_public_reads.history(db, energy_profile(), meter, group, start, end, page, size))


@router.get("/integration/energy/task-usage", include_in_schema=False, responses=ENERGY_TASK_USAGE_READ, openapi_extra={"security": []},
            summary="Public — Get observed energy usage by task")
@router.get("/integration/energy/consumption/task-usage", tags=["Energy - Consumption - Integration"],
             operation_id="public_energy_task_usage_api_v1_integration_energy_task_usage_get", responses=ENERGY_TASK_USAGE_READ, openapi_extra={"security": []},
            summary="Public — Get observed energy usage by task")
@router.get("/integration/energy/consumption/task-usage/by-taskno/{taskNo}", tags=["Energy - Consumption - Integration"], responses=ENERGY_TASK_USAGE_READ, openapi_extra={"security": []},
            summary="Public — Get observed energy usage by task")
async def public_energy_task_usage(taskNo: str,
                                   meter: str | None = Query(None, alias="meterId", min_length=1, max_length=64),
                                   group: str | None = Query(None, alias="groupKey", min_length=1, max_length=64),
                                   metric: str | None = Query(None, alias="metricKey", min_length=1, max_length=64),
                                   db: AsyncSession = Depends(get_db)):
    return response(await async_energy_task_usage.summarize(db, energy_profile(), taskNo, meter, group, metric))


@router.post("/integration/observations", tags=["Observation - Samples - Integration"], openapi_extra=WRITE_REQUEST)
async def write_observation(request: Request, db: AsyncSession = Depends(get_db)):
    document = await strict_body(request)
    result = await registered_ingest.submit(db, get_profile(), document)
    try:
        log_event("INFO", "observation.registered_ingest", target=result["target"],
                  source_key=result["sourceKey"], outcome=result["outcome"])
    except Exception:
        pass
    return response(result)


@router.get("/integration/observations/latest", tags=["Observation - Samples - Integration"])
@router.get("/integration/observations/latest/by-taskno/{taskNo}", tags=["Observation - Samples - Integration"])
async def read_observation(source_key: str = Query(alias="sourceKey"), target: Literal["latest", "history"] = Query(),
                           taskNo: str | None = None, db: AsyncSession = Depends(get_db)):
    return response(await reads.public_latest(db, get_profile(), source_key, target, taskNo))


@router.get("/equipment/write-sources", tags=["Equipment - Observation"])
async def list_write_sources(user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return response(await write_sources.list_sources(db, admin_scope(user)))


@router.post("/equipment/write-sources", tags=["Equipment - Observation"])
async def add_write_source(item: CreateWriteSource, user=Depends(get_current_active_admin),
                           db: AsyncSession = Depends(get_db)):
    return response(await write_sources.create(db, admin_scope(user), item.source_key, item.name, item.enabled))


def _source_path_key(key):
    # 浏览器会消去点路径段；只恢复这两个已知的、双层百分号编码段。
    return {"%2E": ".", "%2E%2E": ".."}.get(key, key)


@router.patch("/equipment/write-sources/{sourceKey}", tags=["Equipment - Observation"])
async def patch_write_source(source_key: Annotated[str, Path(alias="sourceKey")], item: PatchWriteSource, user=Depends(get_current_active_admin),
                             db: AsyncSession = Depends(get_db)):
    changes = item.model_dump(exclude_unset=True)
    if not changes or ("enabled" in changes and changes["enabled"] is None):
        reject()
    return response(await write_sources.change(db, admin_scope(user), _source_path_key(source_key), changes))


@router.delete("/equipment/write-sources/{sourceKey}", tags=["Equipment - Observation"])
async def delete_write_source(source_key: Annotated[str, Path(alias="sourceKey")], user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return response(await write_sources.change(db, admin_scope(user), _source_path_key(source_key), {}, delete=True))


@router.get("/equipment/observation-options", tags=["Equipment - Observation"])
async def equipment_options(request: Request, include_deleted: bool = Query(False, alias="includeDeleted"), user=Depends(equipment_reader),
                            db: AsyncSession = Depends(get_db)):
    return response(await reads.options(db, browse_profile(request), user, include_deleted))


@router.get("/monitor/observation-options", tags=["Monitor - Observation"])
async def monitor_options(request: Request, include_deleted: bool = Query(False, alias="includeDeleted"), user=Depends(monitor_reader),
                          db: AsyncSession = Depends(get_db)):
    return response(await reads.options(db, browse_profile(request), user, include_deleted))


@router.get("/equipment/latest-cards", tags=["Equipment - Observation"])
@router.get("/equipment/latest-cards/by-taskno/{taskNo}", tags=["Equipment - Observation"])
async def latest_cards(request: Request, equipment_id: str = Query(alias="equipmentId"),
                       page_key: str = Query(alias="pageKey"), taskNo: str | None = None, user=Depends(equipment_reader),
                       db: AsyncSession = Depends(get_db)):
    return response(await reads.latest_cards(db, browse_profile(request), user, equipment_id, page_key, language(request), taskNo))


@router.get("/equipment/sampled-tasks", tags=["Equipment - Observation"])
async def sampled_tasks(request: Request, equipment_id: str = Query(alias="equipmentId"), user=Depends(equipment_reader), db: AsyncSession = Depends(get_db)):
    return response(await reads.task_candidates(db, browse_profile(request), user, equipment_id))


@router.get("/equipment/metric-groups", tags=["Equipment - Observation"])
async def metric_groups(user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    rows = (await db.execute(select(MetricGroup).order_by(MetricGroup.sort_order, MetricGroup.group_key))).scalars().all()
    return response([configuration.group_data(row) for row in rows])


@router.post("/equipment/metric-groups", tags=["Equipment - Observation"])
async def add_metric_group(item: Group, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.save_group(db, item))


@router.patch("/equipment/metric-groups/{key}", tags=["Equipment - Observation"])
async def patch_metric_group(key: str, item: GroupPatch, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.save_group(db, item, key))


@router.post("/integration/energy/registered-samples", include_in_schema=False, openapi_extra=ENERGY_WRITE_REQUEST,
             summary="Public — Write registered energy samples by group")
@router.post("/integration/energy/consumption/registered-samples", tags=["Energy - Consumption - Integration"],
             operation_id="write_registered_energy_api_v1_integration_energy_registered_samples_post", openapi_extra=ENERGY_WRITE_REQUEST,
             summary="Public — Write registered energy samples by group")
async def write_registered_energy(request: Request, db: AsyncSession = Depends(get_db)):
    document = await strict_body(request)
    result = await energy_registered_ingest.submit(db, energy_profile(), document, group_first=True)
    try:
        log_event("INFO", "energy.registered_ingest", source_key=result["sourceKey"],
                  outcome=result["outcome"], sample_count=len(result["records"]))
    except Exception:
        pass
    return response(result)


@router.get("/energy/sampling-groups", tags=["Energy - Configuration"], summary="Management — List energy sampling groups",
            response_model=EnergySamplingGroupListResponse, responses=GROUP_READ_ERRORS)
async def list_energy_sampling_groups(user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    await verify_energy_target(db, energy_profile()["target"])
    return response(await energy_sampling_groups.list_groups(db))


@router.post("/energy/sampling-groups", tags=["Energy - Configuration"], summary="Management — Add energy sampling group",
             response_model=EnergySamplingGroupResponse, responses=GROUP_CREATE_ERRORS)
async def add_energy_sampling_group(item: CreateEnergySamplingGroup, user=Depends(get_current_active_admin),
                                    db: AsyncSession = Depends(get_db)):
    await verify_energy_target(db, energy_profile()["target"])
    return response(await energy_sampling_groups.create(db, item))


@router.patch("/energy/sampling-groups", tags=["Energy - Configuration"], summary="Management — Update energy sampling group",
              response_model=EnergySamplingGroupResponse, responses=GROUP_PATCH_ERRORS)
async def patch_energy_sampling_group(item: PatchEnergySamplingGroup,
                                      group_key: str = Query(alias="groupKey", min_length=1, max_length=64),
                                      user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    await verify_energy_target(db, energy_profile()["target"])
    return response(await energy_sampling_groups.patch(db, group_key, item))


@router.get("/energy/write-sources", tags=["Energy - Configuration"], summary="Management — List energy write sources")
async def list_energy_write_sources(user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    await verify_energy_target(db, energy_profile()["target"])
    return response(await energy_write_sources.list_sources(db))


@router.post("/energy/write-sources", tags=["Energy - Configuration"], summary="Management — Add energy write source")
async def add_energy_write_source(item: CreateWriteSource, user=Depends(get_current_active_admin),
                                  db: AsyncSession = Depends(get_db)):
    await verify_energy_target(db, energy_profile()["target"])
    return response(await energy_write_sources.create(db, item.source_key, item.name, item.enabled))


@router.patch("/energy/write-sources/{sourceKey}", tags=["Energy - Configuration"], summary="Management — Update energy write source")
async def patch_energy_write_source(source_key: Annotated[str, Path(alias="sourceKey")], item: PatchWriteSource,
                                    user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    changes = item.model_dump(exclude_unset=True)
    if not changes or ("enabled" in changes and changes["enabled"] is None):
        reject()
    await verify_energy_target(db, energy_profile()["target"])
    return response(await energy_write_sources.change(db, _source_path_key(source_key), changes))


@router.delete("/energy/write-sources/{sourceKey}", tags=["Energy - Configuration"], summary="Management — Delete energy write source")
async def delete_energy_write_source(source_key: Annotated[str, Path(alias="sourceKey")],
                                     user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    await verify_energy_target(db, energy_profile()["target"])
    return response(await energy_write_sources.change(db, _source_path_key(source_key), {}, delete=True))


@router.get("/energy/meters", tags=["Energy - Configuration"], summary="Management — List energy meters",
            response_model=EnergyMeterListResponse, responses=METER_READ_ERRORS)
async def list_energy_meters(user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    profile = energy_profile()
    await verify_energy_target(db, profile["target"])
    meters = await energy_meters.catalog(db, profile)
    return response([meters[key] for key in sorted(meters)])


@router.post("/energy/meters", tags=["Energy - Configuration"], summary="Management — Add energy meter",
             response_model=EnergyMeterResponse, responses={**METER_CHANGE_ERRORS,
                 409: {"description": "Duplicate meter ID", "model": EnergyMeterError}})
async def add_energy_meter(item: CreateEnergyMeter, user=Depends(get_current_active_admin),
                           db: AsyncSession = Depends(get_db)):
    profile = energy_profile()
    await verify_energy_target(db, profile["target"])
    return response(await energy_meters.create(db, profile, item.meter_id, item.model_dump(exclude={"meter_id"})))


@router.patch("/energy/meters", tags=["Energy - Configuration"], summary="Management — Update energy meter",
              response_model=EnergyMeterResponse, responses={**METER_CHANGE_ERRORS,
                  404: {"description": "Meter not found", "model": EnergyMeterError}})
async def patch_energy_meter(item: PatchEnergyMeter, user=Depends(get_current_active_admin),
                             db: AsyncSession = Depends(get_db)):
    profile = energy_profile()
    await verify_energy_target(db, profile["target"])
    changes = item.model_dump(exclude={"meter_id"}, exclude_unset=True)
    return response(await energy_meters.change(db, profile, item.meter_id, changes))


@router.get("/energy/curve-configs", tags=["Energy - Configuration"], summary="Management — List energy curve groups",
            response_model=EnergyCurveListResponse, responses=CURVE_ERRORS)
async def list_energy_curve_groups(meter_id: str | None = Query(None, alias="meterId"),
                                   user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return response(await async_energy_curve_groups.list_groups(
        db, energy_profile(), user, meter_id, enabled_only=False))


@router.post("/energy/curve-configs", tags=["Energy - Configuration"], summary="Management — Add energy curve group",
             response_model=EnergyCurveResponse, responses={**CURVE_ERRORS,
                 409: {"description": "Duplicate curve group key", "model": EnergyCurveError}})
async def add_energy_curve_group(item: EnergyCurveCreate, user=Depends(get_current_active_admin),
                                 db: AsyncSession = Depends(get_db)):
    return response(await async_energy_curve_groups.create(db, energy_profile(), user, item))


@router.patch("/energy/curve-configs/{curveGroupKey:path}", tags=["Energy - Configuration"], summary="Management — Update energy curve group",
              response_model=EnergyCurveResponse, responses={**CURVE_ERRORS,
                  404: {"description": "Curve group not found", "model": EnergyCurveError}})
async def patch_energy_curve_group(request: Request, curve_group_key: Annotated[str, Path(alias="curveGroupKey")],
                                   item: EnergyCurvePatch, user=Depends(get_current_active_admin),
                                   db: AsyncSession = Depends(get_db)):
    key = decoded_curve_key(request, curve_group_key)
    return response(await async_energy_curve_groups.patch(db, energy_profile(), user, key, item))


def decoded_curve_key(request, key):
    # 单独的点段用额外编码保留，字面百分号仍使用框架已解码的标识。
    dots = {"%2e": ".", "%2e%2e": ".."}.get(key)
    if dots and request.scope.get("raw_path", b"").endswith(dots.replace(".", "%252e").encode()):
        return dots
    return key


@router.get("/energy/consumption/curve-configs", tags=["Energy - Consumption"], summary="List enabled energy curve groups",
            response_model=EnergyCurveListResponse, responses=CURVE_ERRORS)
async def energy_consumption_curve_groups(request: Request, meter_id: str | None = Query(None, alias="meterId"),
                                          user=Depends(energy_reader), db: AsyncSession = Depends(get_db)):
    return response(await async_energy_curve_groups.list_groups(
        db, browse_profile(request, energy=True), user, meter_id, enabled_only=True))


@router.get("/energy/curve-configs-v2", tags=["Energy - Configuration"], summary="Management — List energy curve groups with meter bindings",
            response_model=EnergyCurveListResponseV2, responses=CURVE_ERRORS)
async def list_energy_curve_groups_v2(meter_id: str | None = Query(None, alias="meterId"),
                                      user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return response(await async_energy_curve_groups.list_groups(
        db, energy_profile(), user, meter_id, enabled_only=False, v2=True))


@router.post("/energy/curve-configs-v2", tags=["Energy - Configuration"], summary="Management — Add energy curve group with meter bindings",
             response_model=EnergyCurveResponseV2, responses={**CURVE_ERRORS,
                 409: {"description": "Duplicate curve group key", "model": EnergyCurveError}})
async def add_energy_curve_group_v2(item: EnergyCurveCreateV2, user=Depends(get_current_active_admin),
                                    db: AsyncSession = Depends(get_db)):
    return response(await async_energy_curve_groups.create(db, energy_profile(), user, item, v2=True))


@router.patch("/energy/curve-configs-v2/{curveGroupKey:path}", tags=["Energy - Configuration"], summary="Management — Update energy curve group with meter bindings",
              response_model=EnergyCurveResponseV2, responses={**CURVE_ERRORS,
                  404: {"description": "Curve group not found in the caller's scope", "model": EnergyCurveError}})
async def patch_energy_curve_group_v2(request: Request, curve_group_key: Annotated[str, Path(alias="curveGroupKey")],
                                      item: EnergyCurvePatchV2, user=Depends(get_current_active_admin),
                                      db: AsyncSession = Depends(get_db)):
    key = decoded_curve_key(request, curve_group_key)
    return response(await async_energy_curve_groups.patch(db, energy_profile(), user, key, item, v2=True))


@router.get("/energy/consumption/curve-configs-v2", tags=["Energy - Consumption"], summary="List enabled energy curve groups with meter bindings",
            response_model=EnergyCurveListResponseV2, responses=CURVE_ERRORS)
async def energy_consumption_curve_groups_v2(request: Request, meter_id: str | None = Query(None, alias="meterId"),
                                             user=Depends(energy_reader), db: AsyncSession = Depends(get_db)):
    return response(await async_energy_curve_groups.list_groups(
        db, browse_profile(request, energy=True), user, meter_id, enabled_only=True, v2=True))


@router.get("/energy/consumption/options", tags=["Energy - Consumption"])
async def energy_options(request: Request, user=Depends(energy_reader), db: AsyncSession = Depends(get_db)):
    profile = await energy_meters.effective_profile(db, browse_profile(request, energy=True))
    return response([profile["meters"][key] for key in sorted(profile["meterReadScopes"].get(user.role, []))])


@router.get("/energy/consumption/definitions", tags=["Energy - Consumption"])
async def energy_read_definitions(request: Request, meter_id: str | None = Query(None, alias="meterId"), user=Depends(energy_reader),
                                  db: AsyncSession = Depends(get_db)):
    return response(await energy_reads.definitions(db, browse_profile(request, energy=True), user, meter_id))


@router.get("/energy/metric-configs", tags=["Energy - Configuration"], summary="Management — List energy metric configurations")
async def energy_configs(meter_id: str | None = Query(None, alias="meterId"),
                         group_key: str | None = Query(None, alias="groupKey"),
                         user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    profile = await energy_meters.effective_profile(db, energy_profile())
    if meter_id is not None:
        allowed_meter(profile, user, meter_id)
        meter_ids = (meter_id,)
    else:
        meter_ids = profile["meterReadScopes"].get(user.role, ())
    return response(await configuration.energy_metric_configs(db, meter_ids, group_key))


@router.post("/energy/metric-configs", tags=["Energy - Configuration"], summary="Management — Add energy metric configuration")
async def add_energy_config(item: EnergyMetricInput, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    profile = await energy_meters.effective_profile(db, energy_profile())
    allowed_meter(profile, user, item.meter_id)
    return response(await configuration.save_energy_metric(db, item))


@router.patch("/energy/metric-configs/{meter_id}/{group_key}/{metric_key}", tags=["Energy - Configuration"],
              summary="Management — Update energy metric configuration")
async def patch_energy_config(meter_id: str, group_key: str, metric_key: str, item: EnergyMetricPatch,
                              user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    profile = await energy_meters.effective_profile(db, energy_profile())
    allowed_meter(profile, user, meter_id)
    return response(await configuration.save_energy_metric(db, item, (meter_id, group_key, metric_key)))


@router.patch("/energy/metric-configs", tags=["Energy - Configuration"], summary="Management — Update energy metric configuration by key")
async def patch_energy_config_at_key(
    item: EnergyMetricPatch,
    meter_id: str = Query(alias="meterId", min_length=1, max_length=64),
    group_key: str = Query(alias="groupKey", min_length=1, max_length=64),
    metric_key: str = Query(alias="metricKey", min_length=1, max_length=64),
    user=Depends(get_current_active_admin),
    db: AsyncSession = Depends(get_db),
):
    # 查询参数保留有斜杠、点段或百分号的业务键。
    return await patch_energy_config(identifier(meter_id), identifier(group_key), identifier(metric_key), item, user, db)


@router.get("/energy/consumption/samples", tags=["Energy - Consumption"])
async def energy_samples(request: Request, meter_id: str = Query(alias="meterId"), group_key: str | None = Query(None, alias="groupKey"),
                         start: str | None = Query(None, alias="from"), end: str | None = Query(None, alias="to"),
                         page: int = Query(1, ge=1), size: int = Query(20, ge=1, le=100, alias="pageSize"),
                         user=Depends(energy_reader), db: AsyncSession = Depends(get_db)):
    return response(await energy_reads.samples(db, browse_profile(request, energy=True), user, meter_id, group_key, start, end, page, size))


@router.get("/energy/consumption/latest-target", tags=["Energy - Consumption"], summary="Resolve the latest readable energy sampling group")
async def energy_latest_target(request: Request, meter_id: str | None = Query(None, alias="meterId", min_length=1, max_length=64),
                               group_key: str | None = Query(None, alias="groupKey", min_length=1, max_length=64),
                               metric_key: str | None = Query(None, alias="metricKey", min_length=1, max_length=64),
                               start: str | None = Query(None, alias="from"), end: str | None = Query(None, alias="to"),
                               user=Depends(energy_reader), db: AsyncSession = Depends(get_db)):
    return response(await energy_reads.latest_target(db, browse_profile(request, energy=True), user, meter_id, group_key, metric_key, start, end))


@router.get("/energy/consumption/summary", tags=["Energy - Consumption"])
async def energy_summary(request: Request, meter_id: str = Query(alias="meterId"), group_key: str = Query(alias="groupKey"),
                         metric_key: str = Query(alias="metricKey"), start: str = Query(alias="from"),
                         end: str = Query(alias="to"), user=Depends(energy_reader), db: AsyncSession = Depends(get_db)):
    return response(await energy_reads.summary(db, browse_profile(request, energy=True), user, meter_id, group_key, metric_key, start, end))


@router.get("/energy/admin/consumption-samples", tags=["Energy - Consumption"], summary="Management — List energy consumption samples")
async def energy_admin_samples(
    meter_id: str | None = Query(None, alias="meterId", description="Omit to list samples from all readable meters."),
    group_key: str | None = Query(None, alias="groupKey"),
    start: str | None = Query(None, alias="from"), end: str | None = Query(None, alias="to"),
    page: int = Query(1, ge=1), size: int = Query(20, ge=1, le=100, alias="pageSize"),
    user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db),
):
    return response(await energy_reads.samples(db, energy_profile(), user, meter_id or None, group_key, start, end, page, size))


@router.patch("/energy/admin/consumption-samples/{identity}", tags=["Energy - Consumption"], summary="Management — Update energy sample review")
async def patch_energy_sample(identity: int, item: HistoryReview, user=Depends(get_current_active_admin),
                              db: AsyncSession = Depends(get_db)):
    row = await energy_reads.detail(db, energy_profile(), user, identity)
    changes = item.model_dump(exclude_unset=True)
    if any(getattr(row, key) != value for key, value in changes.items()):
        for key, value in changes.items():
            setattr(row, key, value)
        row.updated_at = await current_clock(db)
    await db.commit()
    await db.refresh(row)
    return response(await energy_reads.sample_data(db, row))


@router.get("/equipment/metric-configs", tags=["Equipment - Observation"])
async def metric_configs(user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.metrics(db))


@router.post("/equipment/metric-configs", tags=["Equipment - Observation"])
async def add_metric(item: Metric, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.create_metric(db, item))


@router.patch("/equipment/metric-configs/{metric_key}", tags=["Equipment - Observation"])
async def patch_metric(metric_key: str, item: MetricPatch, user=Depends(get_current_active_admin),
                       db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.update_metric(db, metric_key, item))


@router.get("/equipment/metric-slot-bindings", tags=["Equipment - Observation"])
async def list_bindings(target: str | None = None, group_key: str | None = Query(None, alias="groupKey"),
                        user=Depends(get_current_active_admin),
                        db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.bindings(db, target, group_key))


@router.post("/equipment/metric-slot-bindings", tags=["Equipment - Observation"])
async def add_binding(item: Slot, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.create_binding(db, item))


@router.patch("/equipment/metric-slot-bindings/{target}/{group_key}/{slot_no}", tags=["Equipment - Observation"])
async def patch_binding(target: str, group_key: str, slot_no: int, item: SlotPatch,
                        user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.update_binding(db, target, group_key, slot_no, item))


@router.get("/equipment/observation-list-columns", tags=["Equipment - Observation"])
async def observation_list_columns(target: Literal["latest", "history"], user=Depends(get_current_active_admin),
                                   db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.list_columns(db, target))


@router.get("/equipment/card-configs", tags=["Equipment - Observation"])
async def list_cards(page_key: str | None = Query(None, alias="pageKey"), user=Depends(get_current_active_admin),
                     db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    query = select(CardConfig).order_by(CardConfig.sort_order, CardConfig.card_key)
    if page_key:
        query = query.where(CardConfig.page_key == page_key)
    return response([configuration.card_data(row) for row in (await db.execute(query)).scalars()])


def display_fields(item, collection):
    data = item.model_dump(exclude_unset=True)
    if any(value is None for value in data.values()):
        reject()
    if collection in data:
        data[collection] = [entry.model_dump(by_alias=True, exclude_unset=True) for entry in getattr(item, collection)]
    return data


@router.post("/equipment/card-configs", tags=["Equipment - Observation"])
async def add_card(item: Card, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.save_display(db, CardConfig, item.card_key, display_fields(item, "items")))


@router.patch("/equipment/card-configs/{key}", tags=["Equipment - Observation"])
async def patch_card(key: str, item: CardPatch, user=Depends(get_current_active_admin),
                     db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.save_display(db, CardConfig, key, display_fields(item, "items"), existing=True))


@router.get("/monitor/curve-configs", tags=["Monitor - Observation"])
async def list_curves(category: str | None = None, user=Depends(get_current_active_admin),
                      db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    query = select(CurveGroup).order_by(CurveGroup.sort_order, CurveGroup.curve_group_key)
    if category:
        query = query.where(CurveGroup.category == category)
    return response([configuration.curve_data(row) for row in (await db.execute(query)).scalars()])


@router.post("/monitor/curve-configs", tags=["Monitor - Observation"])
async def add_curve(item: Curve, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.save_display(db, CurveGroup, item.curve_group_key, display_fields(item, "series")))


@router.patch("/monitor/curve-configs/{key}", tags=["Monitor - Observation"])
async def patch_curve(key: str, item: CurvePatch, user=Depends(get_current_active_admin),
                      db: AsyncSession = Depends(get_db)):
    admin_scope(user)
    return response(await configuration.save_display(db, CurveGroup, key, display_fields(item, "series"), existing=True))


@router.get("/monitor/history-samples", tags=["Monitor - Observation"])
@router.get("/monitor/history-samples/by-taskno/{taskNo}", tags=["Monitor - Observation"])
async def history_samples(request: Request, equipment_id: str | None = Query(None, alias="equipmentId"),
                          group_key: str | None = Query(None, alias="groupKey"), taskNo: str | None = None,
                          start: str | None = Query(None, alias="from"), end: str | None = Query(None, alias="to"),
                          category: str | None = None, metric_key: str | None = Query(None, alias="metricKey"),
                          page: int = Query(1, ge=1), size: int = Query(20, ge=1, le=100, alias="pageSize"),
                          user=Depends(monitor_reader), db: AsyncSession = Depends(get_db)):
    filters = dict(equipment=equipment_id, group=group_key, task=taskNo, start=start, end=end,
                   category=category, metric_key=metric_key)
    return response(await reads.samples(db, browse_profile(request), user, "history", filters, page, size))


@router.get("/monitor/history-default-context", tags=["Monitor - Observation"])
@router.get("/monitor/history-default-context/by-taskno/{taskNo}", tags=["Monitor - Observation"])
async def history_default_context(request: Request, category: Literal["temperature", "drive", "cleaning"],
                                  equipment_id: str | None = Query(None, alias="equipmentId", min_length=1),
                                  taskNo: str | None = None,
                                  user=Depends(monitor_reader), db: AsyncSession = Depends(get_db)):
    return response(await reads.history_default_context(db, browse_profile(request), user, category, equipment_id, taskNo))


@router.get("/monitor/history-curves", tags=["Monitor - Observation"])
@router.get("/monitor/history-curves/by-taskno/{taskNo}", tags=["Monitor - Observation"])
async def history_curves(request: Request, equipment_id: str = Query(alias="equipmentId"),
                         category: str = Query(), start: str = Query(alias="from"), end: str = Query(alias="to"),
                         taskNo: str | None = None, user=Depends(monitor_reader),
                         db: AsyncSession = Depends(get_db)):
    return response(await reads.curves(db, browse_profile(request), user, equipment_id, category, taskNo, start, end, language(request)))


async def admin_list(target, equipment_id, group_key, task, start, end, page, size, user, db):
    profile = admin_scope(user)
    return response(await reads.samples(db, profile, user, target,
        dict(equipment=equipment_id, group=group_key, task=task, start=start, end=end), page, size, admin=True))


@router.get("/equipment/admin/latest-snapshots", tags=["Equipment - Observation"])
@router.get("/equipment/admin/latest-snapshots/by-taskno/{taskNo}", tags=["Equipment - Observation"])
async def latest_list(equipment_id: str | None = Query(None, alias="equipmentId"),
                      group_key: str | None = Query(None, alias="groupKey"), taskNo: str | None = None,
                      page: int = Query(1, ge=1), size: int = Query(20, ge=1, le=100, alias="pageSize"),
                      user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return await admin_list("latest", equipment_id, group_key, taskNo, None, None, page, size, user, db)


@router.get("/monitor/admin/history-samples", tags=["Monitor - Observation"])
@router.get("/monitor/admin/history-samples/by-taskno/{taskNo}", tags=["Monitor - Observation"])
async def history_list(equipment_id: str | None = Query(None, alias="equipmentId"),
                       group_key: str | None = Query(None, alias="groupKey"), taskNo: str | None = None,
                       start: str | None = Query(None, alias="from"), end: str | None = Query(None, alias="to"),
                       page: int = Query(1, ge=1), size: int = Query(20, ge=1, le=100, alias="pageSize"),
                       user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return await admin_list("history", equipment_id, group_key, taskNo, start, end, page, size, user, db)


@router.get("/equipment/admin/latest-snapshots/{record_id}", tags=["Equipment - Observation"])
async def latest_detail(record_id: int, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return response((await reads.detail(db, get_profile(), user, "latest", record_id))[1])


@router.get("/monitor/admin/history-samples/{record_id}", tags=["Monitor - Observation"])
async def history_detail(record_id: int, user=Depends(get_current_active_admin), db: AsyncSession = Depends(get_db)):
    return response((await reads.detail(db, get_profile(), user, "history", record_id))[1])


async def save_observation_edits(db, row, item):
    changes = {name: value for name, value in item.model_dump(exclude_unset=True).items()
               if getattr(row, name) != value}
    if changes:
        row.updated_at = await current_clock(db)
        for name, value in changes.items():
            setattr(row, name, value)
    await db.commit()


@router.patch("/equipment/admin/latest-snapshots/{record_id}", tags=["Equipment - Observation"])
async def edit_latest(record_id: int, item: Remark, user=Depends(get_current_active_admin),
                      db: AsyncSession = Depends(get_db)):
    row, _ = await reads.detail(db, get_profile(), user, "latest", record_id)
    await save_observation_edits(db, row, item)
    return response((await reads.detail(db, get_profile(), user, "latest", record_id))[1])


@router.patch("/monitor/admin/history-samples/{record_id}", tags=["Monitor - Observation"])
async def edit_history(record_id: int, item: HistoryReview, user=Depends(get_current_active_admin),
                       db: AsyncSession = Depends(get_db)):
    row, _ = await reads.detail(db, get_profile(), user, "history", record_id)
    await save_observation_edits(db, row, item)
    return response((await reads.detail(db, get_profile(), user, "history", record_id))[1])

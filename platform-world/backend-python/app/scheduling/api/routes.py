"""排班用户接口和免凭据公有接口。"""
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from sqlalchemy.ext.asyncio import AsyncSession

from app.scheduling.api.contract import AUTH_RESPONSES, SchedulingNotAdopted, public_contract, user_contract
from app.scheduling.api.security import adopted
from app.scheduling.models import FieldDefinition, Record, Shift, Team, Version
from app.scheduling.schemas.records import (
    ActivateInput, CalendarDay, MatchInstant, Created, CreateRecord, DisableInput, EffectiveConfig, EnabledInput,
    Envelope, FieldInput, FieldOut, Matches, Page, PatchRecord, PrivatePage, PublicRecord, PublicTeam, PushRecord,
    RecordOut, RecordQuery, ShiftInput, ShiftOut, TeamInput, TeamOut, TeamStatusInput, VersionInput, VersionOut,
)
from app.scheduling.services.async_records import SchedulingService
from app.user.models.user import User
from common.exceptions import BusinessException
from core.deps import require_permissions
from database import get_db


class IntegrationRoute(APIRoute):
    def get_route_handler(self):
        original = super().get_route_handler()

        async def handle(request):
            try:
                return await original(request)
            except BusinessException as exc:
                return JSONResponse(
                    status_code=exc.code,
                    content={"code": exc.code, "message": exc.message, "errorCode": exc.error_code.value, "data": None},
                )

        return handle


router = APIRouter()
private = APIRouter(
    prefix="/scheduling",
    dependencies=[Depends(adopted)], responses=AUTH_RESPONSES,
)
public = APIRouter(
    prefix="/integration/scheduling",
    route_class=IntegrationRoute, dependencies=[Depends(adopted)],
    responses={
        503: {"model": SchedulingNotAdopted, "description": "Scheduling has not been adopted."},
    },
)
read = Depends(require_permissions("scheduling.read"))
config = Depends(require_permissions("scheduling.config"))
may_write = require_permissions("scheduling.write")
Writer = Annotated[User, Depends(may_write)]
Reader = Annotated[User, read]
Db = Annotated[AsyncSession, Depends(get_db)]
Filters = Annotated[RecordQuery, Query()]


@private.get("/calendar", tags=["Scheduling - Calendar"], dependencies=[read], summary="查询完整月历", **user_contract("scheduling.read", list[CalendarDay]))
async def calendar(db: Db, month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")) -> Envelope[list[CalendarDay]]:
    return Envelope(data=await SchedulingService(db).calendar(month))


@private.get("/records", tags=["Scheduling - Records"], summary="分页查询排班", **user_contract("scheduling.read", PrivatePage))
async def records(db: Db, query: Filters, request: Request, user: Reader) -> Envelope[PrivatePage]:
    try:
        await may_write(request, user)
        can_write = True
    except HTTPException as exc:
        if exc.status_code != 403:
            raise
        can_write = False
    service = SchedulingService(db)
    page = await service.records(query, public=False)
    return Envelope(data=PrivatePage(
        items=page.items, total=page.total, page=page.page, page_size=page.page_size,
        can_write=can_write, sources=await service.store.sources(),
    ))


@private.get("/records/{id}", tags=["Scheduling - Records"], dependencies=[read], summary="排班详情", **user_contract("scheduling.read", RecordOut))
async def record(id: int, db: Db) -> Envelope[RecordOut]:
    return Envelope(data=RecordOut.model_validate(await SchedulingService(db).get(Record, id)))


@private.post("/records", tags=["Scheduling - Records"], summary="手动新增排班", **user_contract("scheduling.write", Created))
async def create(data: CreateRecord, db: Db, user: Writer) -> Envelope[Created]:
    return Envelope(data=await SchedulingService(db).create(data, user_id=user.id))


@private.patch("/records/{id}/fields", tags=["Scheduling - Records"], summary="合并可编辑的整单与班次字段", **user_contract("scheduling.write", RecordOut))
async def patch(id: int, data: PatchRecord, db: Db, user: Writer) -> Envelope[RecordOut]:
    return Envelope(data=await SchedulingService(db).patch_fields(id, data, user.id))


@private.get("/effective-config", tags=["Scheduling - Configuration"], dependencies=[read], summary="查询指定上海业务日的配置", **user_contract("scheduling.read", EffectiveConfig))
async def effective(day: Annotated[date, Query(alias="date")], db: Db) -> Envelope[EffectiveConfig]:
    return Envelope(data=await SchedulingService(db).effective_config(day))


@private.get("/versions", tags=["Scheduling - Versions"], dependencies=[config], summary="排班版次列表", **user_contract("scheduling.config", list[VersionOut]))
async def versions(db: Db) -> Envelope[list[VersionOut]]:
    return Envelope(data=await SchedulingService(db).versions())


@private.get("/versions/{id}", tags=["Scheduling - Versions"], dependencies=[config], summary="排班版次详情", **user_contract("scheduling.config", VersionOut))
async def version(id: int, db: Db) -> Envelope[VersionOut]:
    return Envelope(data=await SchedulingService(db).version(id))


@private.post("/versions", tags=["Scheduling - Versions"], dependencies=[config], summary="新增草稿版次", **user_contract("scheduling.config", VersionOut))
async def new_version(data: VersionInput, db: Db) -> Envelope[VersionOut]:
    return Envelope(data=await SchedulingService(db).save_version(data))


@private.put("/versions/{id}", tags=["Scheduling - Versions"], dependencies=[config], summary="编辑草稿版次", **user_contract("scheduling.config", VersionOut))
async def save_version(id: int, data: VersionInput, db: Db) -> Envelope[VersionOut]:
    return Envelope(data=await SchedulingService(db).save_version(data, identifier=id))


@private.post("/versions/{id}/copy", tags=["Scheduling - Versions"], dependencies=[config], summary="复制为新草稿", **user_contract("scheduling.config", VersionOut))
async def copy_version(id: int, data: VersionInput, db: Db) -> Envelope[VersionOut]:
    return Envelope(data=await SchedulingService(db).save_version(data, copy=id))


@private.post("/versions/{id}/activate", tags=["Scheduling - Versions"], dependencies=[config], summary="发布指定业务日生效的版次", **user_contract("scheduling.config", VersionOut))
async def activate(id: int, data: ActivateInput, db: Db) -> Envelope[VersionOut]:
    return Envelope(data=await SchedulingService(db).activate(id, data.effective_from))


@private.post("/versions/{id}/disable", tags=["Scheduling - Versions"], dependencies=[config], summary="停用当前版次或取消待生效版次", **user_contract("scheduling.config", VersionOut))
async def disable(id: int, data: DisableInput, db: Db) -> Envelope[VersionOut]:
    return Envelope(data=await SchedulingService(db).disable(id, data.disabled_from))


@private.get("/versions/{id}/shifts", tags=["Scheduling - Shifts"], dependencies=[config], summary="版次班次配置", **user_contract("scheduling.config", list[ShiftOut]))
async def shifts(id: int, db: Db) -> Envelope[list[ShiftOut]]:
    version_row = await SchedulingService(db).get(Version, id)
    return Envelope(data=[ShiftOut.model_validate(row) for row in version_row.shifts])


@private.post("/versions/{id}/shifts", tags=["Scheduling - Shifts"], dependencies=[config], summary="新增草稿班次", **user_contract("scheduling.config", ShiftOut))
async def add_shift(id: int, data: ShiftInput, db: Db) -> Envelope[ShiftOut]:
    row = await SchedulingService(db).save_shift(data, id)
    return Envelope(data=ShiftOut.model_validate(row))


@private.put("/shifts/{id}", tags=["Scheduling - Shifts"], dependencies=[config], summary="编辑草稿班次", **user_contract("scheduling.config", ShiftOut))
async def save_shift(id: int, data: ShiftInput, db: Db) -> Envelope[ShiftOut]:
    service = SchedulingService(db)
    origin = await service.get(Shift, id)
    row = await service.save_shift(data, origin.version_id, identifier=id)
    return Envelope(data=ShiftOut.model_validate(row))


@private.patch("/shifts/{id}/enabled", tags=["Scheduling - Shifts"], dependencies=[config], summary="启用或停用草稿内班次", **user_contract("scheduling.config", ShiftOut))
async def toggle_shift(id: int, data: EnabledInput, db: Db) -> Envelope[ShiftOut]:
    row = await SchedulingService(db).toggle_shift(id, data.enabled)
    return Envelope(data=ShiftOut.model_validate(row))


@private.get("/teams", tags=["Scheduling - Teams"], dependencies=[read], summary="平台班组列表", **user_contract("scheduling.read", list[TeamOut]))
async def teams(db: Db) -> Envelope[list[TeamOut]]:
    rows = await SchedulingService(db).store.all(Team)
    return Envelope(data=[TeamOut.model_validate(row) for row in rows])


@private.get("/teams/{id}", tags=["Scheduling - Teams"], dependencies=[read], summary="班组详情", **user_contract("scheduling.read", TeamOut))
async def team(id: int, db: Db) -> Envelope[TeamOut]:
    return Envelope(data=TeamOut.model_validate(await SchedulingService(db).get(Team, id)))


@private.post("/teams", tags=["Scheduling - Teams"], dependencies=[config], summary="新增班组", **user_contract("scheduling.config", TeamOut))
async def add_team(data: TeamInput, db: Db) -> Envelope[TeamOut]:
    return Envelope(data=TeamOut.model_validate(await SchedulingService(db).save_config(Team, data)))


@private.put("/teams/{id}", tags=["Scheduling - Teams"], dependencies=[config], summary="编辑班组", **user_contract("scheduling.config", TeamOut))
async def save_team(id: int, data: TeamInput, db: Db) -> Envelope[TeamOut]:
    return Envelope(data=TeamOut.model_validate(await SchedulingService(db).save_config(Team, data, identifier=id)))


@private.patch("/teams/{id}/status", tags=["Scheduling - Teams"], dependencies=[config], summary="启用或停用班组", **user_contract("scheduling.config", TeamOut))
async def toggle_team(id: int, data: TeamStatusInput, db: Db) -> Envelope[TeamOut]:
    return Envelope(data=TeamOut.model_validate(await SchedulingService(db).save_config(Team, data, identifier=id)))


@private.get("/fields", tags=["Scheduling - Fields"], dependencies=[read], summary="自定义字段定义（含已停用）", **user_contract("scheduling.read", list[FieldOut]))
async def fields(db: Db) -> Envelope[list[FieldOut]]:
    rows = await SchedulingService(db).store.all(FieldDefinition)
    return Envelope(data=[FieldOut.model_validate(row) for row in rows])


@private.post("/fields", tags=["Scheduling - Fields"], dependencies=[config], summary="新增字段", **user_contract("scheduling.config", FieldOut))
async def add_field(data: FieldInput, db: Db) -> Envelope[FieldOut]:
    return Envelope(data=FieldOut.model_validate(await SchedulingService(db).save_config(FieldDefinition, data)))


@private.put("/fields/{id}", tags=["Scheduling - Fields"], dependencies=[config], summary="编辑字段", **user_contract("scheduling.config", FieldOut))
async def save_field(id: int, data: FieldInput, db: Db) -> Envelope[FieldOut]:
    row = await SchedulingService(db).save_config(FieldDefinition, data, identifier=id)
    return Envelope(data=FieldOut.model_validate(row))


@private.patch("/fields/{id}/enabled", tags=["Scheduling - Fields"], dependencies=[config], summary="启用或停用字段", **user_contract("scheduling.config", FieldOut))
async def toggle_field(id: int, data: EnabledInput, db: Db) -> Envelope[FieldOut]:
    row = await SchedulingService(db).save_config(FieldDefinition, data, identifier=id)
    return Envelope(data=FieldOut.model_validate(row))


@public.post("/records", tags=["Scheduling - Records - Integration"], summary="推送排班并按来源及外部编号幂等",
    **public_contract(validation=True, domain_validation=True, conflict=True),
)
async def push(data: PushRecord, db: Db) -> Envelope[Created]:
    return Envelope(data=await SchedulingService(db).create(data, source="integration", reference=data.external_ref))


@public.get("/records", tags=["Scheduling - Records - Integration"], summary="按上海业务日期分页查询", **public_contract(validation=True, domain_validation=True))
async def public_records(query: Filters, db: Db) -> Envelope[Page[PublicRecord]]:
    return Envelope(data=await SchedulingService(db).records(query, public=True))


@public.get("/records/{id}", tags=["Scheduling - Records - Integration"], summary="查询排班与班次快照", **public_contract(validation=True, missing=True))
async def public_record(id: int, db: Db) -> Envelope[PublicRecord]:
    return Envelope(data=PublicRecord.model_validate(await SchedulingService(db).get(Record, id)))


@public.get("/effective-config", tags=["Scheduling - Configuration - Integration"], summary="查询业务日的班次与可写字段", **public_contract(validation=True))
async def public_effective(day: Annotated[date, Query(alias="date")], db: Db) -> Envelope[EffectiveConfig]:
    return Envelope(data=await SchedulingService(db).effective_config(day))


@public.get("/teams", tags=["Scheduling - Teams - Integration"], summary="查询可用班组（不含联系方式）", **public_contract())
async def public_teams(db: Db) -> Envelope[list[PublicTeam]]:
    rows = await SchedulingService(db).store.all(Team, active_only=True)
    return Envelope(data=[PublicTeam.model_validate(row) for row in rows])


@public.get("/current-shift", tags=["Scheduling - Shifts - Integration"], summary="查询指定时点的全部匹配班次（含跨日）", **public_contract(validation=True))
async def current_shift(
    db: Db,
    at: Annotated[MatchInstant, Query(description="RFC 3339 instant with an explicit offset. Matches use start <= at < end.", examples=["2026-12-15T02:30:00+08:00"])],
) -> Envelope[Matches]:
    return Envelope(data=await SchedulingService(db).at(at))


router.include_router(private)
router.include_router(public)

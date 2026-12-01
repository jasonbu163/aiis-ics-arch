"""维保私有与公有记录接口及同域 Swagger 分组。"""
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from sqlalchemy.ext.asyncio import AsyncSession

from app.maintenance.api.machine_auth import MachineGrant, authorize, machine_grant
from app.maintenance.schemas.records import (
    Created, FaultCreate, FaultOutput, FaultUpdate, FieldSet, FieldsResult,
    LogCreate, LogOutput, LogUpdate, Page, PrivatePage, PrivateFaultQuery, PrivateLogQuery,
    PrivateStopQuery, PublicDateQuery, PublicFaultCreate, PublicFieldsResult, PublicLogCreate,
    PublicStopCreate, PublicTimeQuery, RecordEnvelope, RecordType, StopCreate,
    StopOutput, StopUpdate,
)
from app.maintenance.services.records import RecordService
from app.maintenance.record_domain import LegacyStopError
from common.response import SuccessResponse
from core.deps import get_current_active_admin, require_permissions
from database import get_db


router = APIRouter()
PUBLIC = "/integration/maintenance"
FIELDS_TAG = ["Maintenance - Field Configs"]
MACHINE_ERRORS = {
    401: {"description": "Invalid or missing machine credential"},
    403: {"description": "Record type or operation not granted"},
}


class LegacyStopRoute(APIRoute):
    def get_route_handler(self):
        original = super().get_route_handler()

        async def handle(request):
            try:
                return await original(request)
            except LegacyStopError as exc:
                return JSONResponse({"code": exc.code, "message": exc.key, "data": None, "errorCode": exc.key})

        return handle


def include_private(kind, tag, permission, create_type, update_type, output_type, query_type, direct=False):
    """共享三类 CRUD 的事务和验证，保留旧保养写入与详情响应。"""
    local = APIRouter(prefix=f"/{kind}", tags=[tag], dependencies=[Depends(require_permissions(permission))],
                      route_class=LegacyStopRoute if kind == "stop-records" else APIRoute)
    envelope = RecordEnvelope[output_type]
    detail_type = output_type if direct else envelope
    page_type = PrivatePage[output_type]
    page_response = RecordEnvelope[page_type]

    @local.get("", response_model=page_response, summary=f"网页 · {tag} 列表")
    async def list_records(query: Annotated[query_type, Query()], db: AsyncSession = Depends(get_db)):
        service = RecordService(db, kind)
        rows, total = await service.list(query, False)
        definitions = [field for field in await service.definitions(False) if field.enabled]
        return page_response(data=page_type(
            items=rows, total=total, page=query.page, page_size=query.page_size, field_definitions=definitions
        ))

    @local.get("/{id}", response_model=detail_type, summary=f"网页 · {tag} 详情")
    async def get_record(id: int, db: AsyncSession = Depends(get_db)):
        data = await RecordService(db, kind).get(id, False)
        return data if direct else envelope(data=data)

    @local.post("", response_model=detail_type, summary=f"网页 · {tag} 新增")
    async def create_record(data: create_type, db: AsyncSession = Depends(get_db)):
        service = RecordService(db, kind)
        row = await service.store(data)
        result = service.output(kind, row, None)
        return result if direct else envelope(data=result)

    @local.put("/{id}", response_model=detail_type, summary=f"网页 · {tag} 更新")
    async def update_record(id: int, data: update_type, db: AsyncSession = Depends(get_db)):
        service = RecordService(db, kind)
        row = await service.store(data, id)
        result = service.output(kind, row, None)
        return result if direct else envelope(data=result)

    @local.delete("/{id}", response_model=SuccessResponse, summary=f"网页 · {tag} 删除")
    async def delete_record(id: int, db: AsyncSession = Depends(get_db)):
        await RecordService(db, kind).delete(id)
        return SuccessResponse()

    router.include_router(local)


def include_public(kind, tag, create_type, output_type, query_type):
    local = APIRouter(prefix=f"{PUBLIC}/{kind}", tags=[tag], responses=MACHINE_ERRORS)
    envelope = RecordEnvelope[output_type]
    page_type = Page[output_type]
    page_response = RecordEnvelope[page_type]
    create_response = RecordEnvelope[Created]

    @local.get("", response_model=page_response, summary=f"集成 · {tag} 列表")
    async def list_records(
        query: Annotated[query_type, Query()], db: AsyncSession = Depends(get_db),
        grant: MachineGrant = Depends(machine_grant),
    ):
        authorize(grant, kind, "read")
        rows, total = await RecordService(db, kind).list(query, True)
        return page_response(data=page_type(items=rows, total=total, page=query.page, page_size=query.page_size))

    @local.get("/{id}", response_model=envelope, summary=f"集成 · {tag} 详情", responses={404: {"description": "Not found"}})
    async def get_record(id: int, db: AsyncSession = Depends(get_db), grant: MachineGrant = Depends(machine_grant)):
        authorize(grant, kind, "read")
        return envelope(data=await RecordService(db, kind).get(id, True))

    @local.post("", response_model=create_response, summary=f"集成 · {tag} 新增")
    async def create_record(
        data: create_type, db: AsyncSession = Depends(get_db), grant: MachineGrant = Depends(machine_grant),
    ):
        authorize(grant, kind, "create")
        row = await RecordService(db, kind).store(data, source=grant.source, public=True)
        return create_response(data=Created(id=row.id))

    router.include_router(local)


include_private("stop-records", "Maintenance - Stop Records", "auxiliary", StopCreate, StopUpdate, StopOutput, PrivateStopQuery)
include_private("fault-logs", "Maintenance - Fault Logs", "maintenance", FaultCreate, FaultUpdate, FaultOutput, PrivateFaultQuery)
include_private("maintenance-logs", "Maintenance - Logs", "maintenance", LogCreate, LogUpdate, LogOutput, PrivateLogQuery, direct=True)
include_public("stop-records", "Maintenance - Stop Records", PublicStopCreate, StopOutput, PublicTimeQuery)
include_public("fault-logs", "Maintenance - Fault Logs", PublicFaultCreate, FaultOutput, PublicTimeQuery)
include_public("maintenance-logs", "Maintenance - Logs", PublicLogCreate, LogOutput, PublicDateQuery)


@router.get("/maintenance/field-configs", tags=FIELDS_TAG, summary="网页 · 字段定义", dependencies=[Depends(get_current_active_admin)])
async def field_configs(kind: RecordType = Query(alias="recordType"), db: AsyncSession = Depends(get_db)) -> RecordEnvelope[FieldsResult]:
    return RecordEnvelope[FieldsResult](data=FieldsResult(record_type=kind, fields=await RecordService(db, kind).definitions(False)))


@router.put("/maintenance/field-configs", tags=FIELDS_TAG, summary="网页 · 保存字段定义", dependencies=[Depends(get_current_active_admin)])
async def save_field_configs(data: FieldSet, kind: RecordType = Query(alias="recordType"), db: AsyncSession = Depends(get_db)) -> RecordEnvelope[FieldsResult]:
    return RecordEnvelope[FieldsResult](data=FieldsResult(record_type=kind, fields=await RecordService(db, kind).save_definitions(data.fields)))


@router.get(f"{PUBLIC}/field-configs", tags=FIELDS_TAG, summary="集成 · 字段定义", responses=MACHINE_ERRORS)
async def public_field_configs(
    kind: RecordType = Query(alias="recordType"), db: AsyncSession = Depends(get_db),
    grant: MachineGrant = Depends(machine_grant),
) -> RecordEnvelope[PublicFieldsResult]:
    authorize(grant, kind, "config")
    return RecordEnvelope[PublicFieldsResult](data=PublicFieldsResult(record_type=kind, fields=await RecordService(db, kind).definitions(True)))

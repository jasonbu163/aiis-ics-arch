"""维保私有与公有记录接口及同域 Swagger 分组。"""
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from sqlalchemy.ext.asyncio import AsyncSession

from app.maintenance.schemas.records import (
    Created, DateFilters, TimeFilters, FaultCreate, FaultOutput, FaultUpdate, FieldSet, FieldsResult,
    LogCreate, LogOutput, LogUpdate, Page, PrivatePage, PrivateFaultQuery, PrivateLogQuery,
    PrivateStopQuery, PublicDateQuery, PublicFaultCreate, PublicFieldsResult, PublicLogCreate,
    PublicStopCreate, Code, PublicFaultQuery, PublicTimeQuery, TaskNo, RecordEnvelope, RecordType, StopCreate,
    StopOutput, StopUpdate, TypedPrivatePage,
)
from app.maintenance.schemas.type_configs import (
    PublicTypeOption, TypeCode, TypeConfig, TypeConfigCreate, TypeConfigKind, TypeConfigsResult, TypeConfigUpdate,
)
from app.maintenance.services.async_type_configs import TypeConfigService
from app.maintenance.services.records import RecordService
from app.maintenance.record_domain import TYPE_FIELDS, LegacyStopError, TypeConfigError
from common.exceptions import BusinessException
from common.response import SuccessResponse
from core.deps import get_current_active_admin, require_permissions
from database import get_db


PUBLIC = "/integration/maintenance"
FIELDS_TAG = ["Maintenance - Field Configs"]
TYPES_TAG = ["Maintenance - Type Configs"]


class MaintenanceRecordRoute(APIRoute):
    def get_route_handler(self):
        original = super().get_route_handler()

        async def handle(request):
            try:
                return await original(request)
            except LegacyStopError as exc:
                return JSONResponse({"code": exc.code, "message": exc.key, "data": None, "errorCode": exc.key})
            except BusinessException as exc:
                if not isinstance(exc.error_code, TypeConfigError):
                    raise
                return JSONResponse(
                    {"code": exc.code, "message": exc.message, "data": None, "errorCode": exc.error_code.value},
                    status_code=exc.code,
                )

        return handle


router = APIRouter(route_class=MaintenanceRecordRoute)


def include_private(kind, tag, permission, create_type, update_type, output_type, query_type, direct=False):
    """共享三类 CRUD 的事务和验证，保留旧保养写入与详情响应。"""
    local = APIRouter(tags=[tag], dependencies=[Depends(require_permissions(permission))],
                      route_class=MaintenanceRecordRoute)
    envelope = RecordEnvelope[output_type]
    detail_type = output_type if direct else envelope
    has_type_configs = kind in TYPE_FIELDS
    page_type = TypedPrivatePage[output_type] if has_type_configs else PrivatePage[output_type]
    page_response = RecordEnvelope[page_type]

    @local.get("", response_model=page_response, summary=f"网页 · {tag} 列表")
    async def list_records(query: Annotated[query_type, Query()], db: AsyncSession = Depends(get_db)):
        service = RecordService(db, kind)
        rows, total = await service.list(query, False)
        definitions = [field for field in await service.definitions(False) if field.enabled]
        options = {"type_options": await TypeConfigService(db, kind).list(tolerate_unmigrated=True)} if has_type_configs else {}
        return page_response(data=page_type(
            items=rows, total=total, page=query.page, page_size=query.page_size, field_definitions=definitions, **options,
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

    path = "logs" if kind == "maintenance-logs" else kind
    router.include_router(local, prefix=f"/maintenance/{path}")
    router.include_router(local, prefix=f"/{kind}", include_in_schema=False)


def success_example(data):
    """显式示例保留分页、上海时间和派生状态的一致性。"""
    return {200: {"content": {"application/json": {"example": {
        "code": 200, "message": "success", "data": data, "timestamp": 1796005200000,
    }}}}}


def include_public(kind, tag, create_type, output_type, query_type):
    local = APIRouter(tags=[tag + " - Integration"], route_class=MaintenanceRecordRoute)
    envelope = RecordEnvelope[output_type]
    page_type = Page[output_type]
    page_response = RecordEnvelope[page_type]
    create_response = RecordEnvelope[Created]
    example = {
        **create_type.model_config["json_schema_extra"]["examples"][0],
        "id": 1, "items": {}, "source": "integration",
        "createdAt": "2026-11-30T10:15:00+08:00", "updatedAt": "2026-11-30T10:15:00+08:00",
        "status": {"stop-records": "completed", "fault-logs": "resolved", "maintenance-logs": "pending"}[kind],
    }
    if kind == "fault-logs":
        example["recoveredAt"] = "2026-11-30T10:10:00+08:00"
    if kind == "maintenance-logs":
        example.update(nextDate=None, cycleDays=None)
    page_examples = success_example({"page": 1, "pageSize": 20, "total": 1, "items": [example]})
    prerequisites = (
        f"Use GET field-configs?recordType={kind} to check required items and API write access. "
        "The example assumes no required custom fields."
    )
    if kind == "maintenance-logs":
        prerequisites += (
            " Supply equipmentCode (trimmed 1–64 characters, repeats allowed). Use data.id to distinguish repeated entries."
            " Each POST creates one log. Read it via GET /api/v1/integration/maintenance/logs/{id} using data.id."
            " nextDate and status inputs are ignored. nextDate = lastDate + cycleDays (including zero)."
            " Days from Shanghai today: <0 overdue, 0–7 warning, >7 normal. Missing basis: null and pending."
        )
    if kind in TYPE_FIELDS:
        prerequisites += f" Optional type codes must be enabled in GET type-configs?recordType={kind}."

    @local.get("", response_model=page_response, responses=page_examples, summary=f"集成 · {tag} 列表")
    async def list_records(
        query: Annotated[query_type, Query()], db: AsyncSession = Depends(get_db),
    ):
        rows, total = await RecordService(db, kind).list(query, True)
        return page_response(data=page_type(items=rows, total=total, page=query.page, page_size=query.page_size))

    @local.get("/{id}", response_model=envelope, summary=f"集成 · {tag} 详情", responses={**success_example(example), 404: {"description": "Not found"}})
    async def get_record(id: int, db: AsyncSession = Depends(get_db)):
        return envelope(data=await RecordService(db, kind).get(id, True))

    @local.post("", response_model=create_response, description=prerequisites,
                responses=success_example({"id": 1}), summary=f"集成 · {tag} 新增")
    async def create_record(
        data: create_type, db: AsyncSession = Depends(get_db),
    ):
        row = await RecordService(db, kind).store(data, source="integration", public=True)
        return create_response(data=Created(id=row.id))

    path = "logs" if kind == "maintenance-logs" else kind
    if path != kind:
        router.include_router(local, prefix=f"{PUBLIC}/{kind}", include_in_schema=False)

    filters = DateFilters if kind == "maintenance-logs" else TimeFilters

    @local.get("/by-linecode/{lineCode}", response_model=page_response, responses=page_examples, summary="按产线编码查询")
    async def by_line(lineCode: Code, query: Annotated[filters, Query()], db: AsyncSession = Depends(get_db)):
        query = query_type(**query.model_dump(by_alias=True, mode="json"), lineCode=lineCode)
        return await list_records(query, db)

    @local.get("/by-taskno/{taskNo}", response_model=page_response, responses=page_examples, summary="按任务号查询")
    async def by_task(taskNo: TaskNo, query: Annotated[filters, Query()], db: AsyncSession = Depends(get_db)):
        query = query_type(**query.model_dump(by_alias=True, mode="json"), taskNo=taskNo)
        return await list_records(query, db)

    if kind in ("fault-logs", "maintenance-logs"):
        @local.get("/by-equipmentcode/{equipmentCode}", response_model=page_response, responses=page_examples, summary="按设备编码查询")
        async def by_equipment(
            equipmentCode: Code, query: Annotated[filters, Query()], db: AsyncSession = Depends(get_db),
        ):
            query = query_type(**query.model_dump(by_alias=True, mode="json"), equipmentCode=equipmentCode)
            return await list_records(query, db)

    router.include_router(local, prefix=f"{PUBLIC}/{path}")


include_private("stop-records", "Maintenance - Stop Records", "auxiliary", StopCreate, StopUpdate, StopOutput, PrivateStopQuery)
include_private("fault-logs", "Maintenance - Fault Logs", "maintenance", FaultCreate, FaultUpdate, FaultOutput, PrivateFaultQuery)
include_private("maintenance-logs", "Maintenance - Logs", "maintenance", LogCreate, LogUpdate, LogOutput, PrivateLogQuery, direct=True)
include_public("stop-records", "Maintenance - Stop Records", PublicStopCreate, StopOutput, PublicTimeQuery)
include_public("fault-logs", "Maintenance - Fault Logs", PublicFaultCreate, FaultOutput, PublicFaultQuery)
include_public("maintenance-logs", "Maintenance - Logs", PublicLogCreate, LogOutput, PublicDateQuery)


@router.get("/maintenance/field-configs", tags=FIELDS_TAG, summary="网页 · 字段定义", dependencies=[Depends(get_current_active_admin)])
async def field_configs(kind: RecordType = Query(alias="recordType"), db: AsyncSession = Depends(get_db)) -> RecordEnvelope[FieldsResult]:
    return RecordEnvelope[FieldsResult](data=FieldsResult(record_type=kind, fields=await RecordService(db, kind).definitions(False)))


@router.put("/maintenance/field-configs", tags=FIELDS_TAG, summary="网页 · 保存字段定义", dependencies=[Depends(get_current_active_admin)])
async def save_field_configs(data: FieldSet, kind: RecordType = Query(alias="recordType"), db: AsyncSession = Depends(get_db)) -> RecordEnvelope[FieldsResult]:
    return RecordEnvelope[FieldsResult](data=FieldsResult(record_type=kind, fields=await RecordService(db, kind).save_definitions(data.fields)))


@router.get(f"{PUBLIC}/field-configs", tags=[FIELDS_TAG[0] + " - Integration"], summary="集成 · 字段定义",
            responses=success_example({"recordType": "fault-logs", "fields": [{
                "fieldKey": "faultLevel", "labelZh": "故障等级", "labelEn": "Fault level",
                "valueType": "string", "required": False, "writableViaApi": True,
            }]}))
async def public_field_configs(
    kind: RecordType = Query(alias="recordType"), db: AsyncSession = Depends(get_db),
) -> RecordEnvelope[PublicFieldsResult]:
    return RecordEnvelope[PublicFieldsResult](data=PublicFieldsResult(record_type=kind, fields=await RecordService(db, kind).definitions(True)))


AdminTypeConfigs = TypeConfigsResult[TypeConfig]
PublicTypeConfigs = TypeConfigsResult[PublicTypeOption]
TypeCategory = Annotated[TypeConfigKind, Query(alias="recordType")]
AdminDependency = [Depends(get_current_active_admin)]


@router.get("/maintenance/type-configs", tags=TYPES_TAG, summary="网页 · 查询类型配置", dependencies=AdminDependency)
async def type_configs(kind: TypeCategory, db: AsyncSession = Depends(get_db)) -> RecordEnvelope[AdminTypeConfigs]:
    return RecordEnvelope[AdminTypeConfigs](data=AdminTypeConfigs(
        record_type=kind, items=await TypeConfigService(db, kind).list(),
    ))


@router.post(
    "/maintenance/type-configs", tags=TYPES_TAG, summary="网页 · 新增类型配置", dependencies=AdminDependency,
    responses={409: {"description": "Duplicate code or reserved legacy alias"}},
)
async def create_type_config(
    data: TypeConfigCreate, kind: TypeCategory, db: AsyncSession = Depends(get_db),
) -> RecordEnvelope[TypeConfig]:
    return RecordEnvelope[TypeConfig](data=TypeConfig.model_validate(await TypeConfigService(db, kind).create(data)))


@router.put(
    "/maintenance/type-configs/{code}", tags=TYPES_TAG, summary="网页 · 修改类型配置", dependencies=AdminDependency,
    responses={404: {"description": "Type not found"}},
)
async def update_type_config(
    code: TypeCode, data: TypeConfigUpdate, kind: TypeCategory, db: AsyncSession = Depends(get_db),
) -> RecordEnvelope[TypeConfig]:
    return RecordEnvelope[TypeConfig](data=TypeConfig.model_validate(await TypeConfigService(db, kind).update(code, data)))


@router.get(f"{PUBLIC}/type-configs", tags=[TYPES_TAG[0] + " - Integration"], summary="集成 · 查询启用的类型",
            responses=success_example({"recordType": "stop-records", "items": [{
                "code": "equipment", "labelZh": "设备故障", "labelEn": "Equipment failure", "sortOrder": 0,
            }]}))
async def public_type_configs(kind: TypeCategory, db: AsyncSession = Depends(get_db)) -> RecordEnvelope[PublicTypeConfigs]:
    return RecordEnvelope[PublicTypeConfigs](data=PublicTypeConfigs(
        record_type=kind, items=await TypeConfigService(db, kind).list(enabled_only=True),
    ))

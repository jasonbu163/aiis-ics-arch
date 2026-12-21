"""通用计划的登录和集成 HTTP 入口。"""
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request
from fastapi.exceptions import RequestValidationError
from pydantic import Field
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from app.plan.schemas.workflow import PlanRecord, PlanResult, PlanUpsert
from app.plan.services.async_workflow import find_plan, list_plans, upsert_plan
from app.task.http import TaskRoute, actor, audit_event, authorize, commit, response, retired
from app.task.schemas.fields import Envelope, ErrorEnvelope
from app.task.schemas.workflow import Page, QueryFilters

router = APIRouter(route_class=TaskRoute,
                   responses={code: {'model': ErrorEnvelope} for code in (401, 403, 404, 409, 422, 503)})


class PWQueryFilters(QueryFilters):
    endInclusive: bool = Field(False, description='Include the exact createdTo instant in the time filter.')


@router.get("/plans", tags=["Plan"], response_model=Envelope[Page[PlanRecord]])
async def plans(request: Request, filters: Annotated[PWQueryFilters, Query()], db: AsyncSession = Depends(get_db), user=Depends(actor)):
    authorize(request, user, 'plan')
    return response(await list_plans(db, filters, end_inclusive=filters.endInclusive))


@router.post("/plans/upsert", tags=["Plan"], response_model=Envelope[PlanResult])
async def save_plan(request: Request, body: PlanUpsert, db: AsyncSession = Depends(get_db), user=Depends(actor)):
    authorize(request, user, 'plan', roles=('admin', 'supervisor'))
    result = await upsert_plan(db, body.model_dump(exclude_unset=True), human=True)
    await commit(db)
    audit_event('generic_task_plan_upsert', source='human', actor_id=str(user.id),
                task_no=result['plan']['taskNo'], outcome=result['outcome'])
    return response(result)


@router.get("/plans/{id}", tags=["Plan"], response_model=Envelope[PlanRecord])
async def plan_detail(request: Request, id: int, db: AsyncSession = Depends(get_db), user=Depends(actor)):
    authorize(request, user, 'plan')
    return response(await find_plan(db, id))


@router.get("/plans/by-taskno/{taskNo}", tags=["Plan"], response_model=Envelope[PlanRecord])
async def plan_by_task(request: Request, taskNo: str, db: AsyncSession = Depends(get_db), user=Depends(actor)):
    authorize(request, user, 'plan')
    if 'taskNo' in request.query_params:
        raise RequestValidationError([{'loc': ('query', 'taskNo'), 'type': 'extra_forbidden'}])
    return response(await find_plan(db, taskNo, by_task=True))


@router.get("/integration/plans", tags=["Plan - Integration"], response_model=Envelope[Page[PlanRecord]])
async def integration_plans(filters: Annotated[QueryFilters, Query()], db: AsyncSession = Depends(get_db)):
    return response(await list_plans(db, filters))


@router.post("/integration/plans/upsert", tags=["Plan - Integration"], response_model=Envelope[PlanResult])
async def integration_upsert(body: PlanUpsert, db: AsyncSession = Depends(get_db)):
    result = await upsert_plan(db, body.model_dump(exclude_unset=True), human=False)
    await commit(db)
    audit_event('generic_task_plan_upsert', source='integration', task_no=result['plan']['taskNo'],
                producer_id=body.producerId, outcome=result['outcome'])
    return response(result)


@router.get("/integration/plans/by-task/{taskNo}", include_in_schema=False, response_model=Envelope[PlanRecord])
@router.get("/integration/plans/by-taskno/{taskNo}", tags=["Plan - Integration"],
             operation_id="integration_plan_api_v1_integration_plans_by_task__taskNo__get", response_model=Envelope[PlanRecord])
async def integration_plan(taskNo: str, db: AsyncSession = Depends(get_db)):
    return response(await find_plan(db, taskNo, by_task=True))


router.add_api_route('/integration/plans/dispatch/claim', retired, methods=['POST'], include_in_schema=False)
router.add_api_route('/integration/plans/dispatch/report', retired, methods=['POST'], include_in_schema=False)
router.add_api_route('/plans/{id}/actions/{action}', retired, methods=['POST'], include_in_schema=False)

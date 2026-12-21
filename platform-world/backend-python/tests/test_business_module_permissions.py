"""已挂载业务入口401/403、disabled404与所有method/path guard所有权审计。"""
import inspect
from types import SimpleNamespace
import pytest
from httpx import ASGITransport, AsyncClient
from core.registrar import create_app
from core.deps import get_current_active_admin, get_current_user
from database import get_db

pytestmark=pytest.mark.no_db
PATHS=('/energy/pricing/current','/maintenance/logs','/performances','/plans','/task-field-configs?module=plan','/project/list','/quality/results')


@pytest.mark.asyncio
async def test_all_business_owners_require_auth_then_explicit_grants():
    app=create_app(testing=True)
    app.dependency_overrides[get_db]=lambda:None
    async with AsyncClient(transport=ASGITransport(app=app),base_url='http://fixture') as client:
        for path in PATHS:
            assert (await client.get('/api/v1'+path)).status_code==401,path
        app.dependency_overrides[get_current_user]=lambda:SimpleNamespace(role='operator',username='fixture')
        for path in PATHS:
            assert (await client.get('/api/v1'+path,headers={'Authorization':'Bearer synthetic'})).status_code==403,path
        assert (await client.get('/api/v1/hr/health')).status_code==404
        assert (await client.get('/api/v1/aiis-demo/ping')).status_code==404


def test_each_other_registered_business_method_has_declared_owner_guard():
    # Task, Plan and Performance use shared TaskRoute/authorize and are exercised by test_generic_task_source.
    from app.module_registry import get_module_manifests
    from app.quality.api.results import admin as quality_config_admin
    manifests={m.name:m for m in get_module_manifests()}
    app=create_app(testing=True)
    for route in app.routes:
        endpoint=getattr(route,'endpoint',None)
        if route.path.startswith('/api/v1/integration/'):
            continue  # Anonymous source admission is exercised by the integration API tests.
        module=getattr(endpoint,'__module__','')
        parts=module.split('.')
        if len(parts)<3 or parts[0]!='app' or parts[1] not in manifests or parts[1] in {'system','schema_maintenance','task','plan','performance','equipment_observation','plc_facts'}:continue
        if route.path == '/api/v1/quality/field-config':
            # 质量字段配置单独校验登录态和管理员身份，由质量 HTTP 测试核验权限。
            assert any(dep.call is quality_config_admin and any(child.call is get_current_user
                       for child in dep.dependencies) for dep in route.dependant.dependencies)
            continue
        if route.path.startswith(('/api/v1/maintenance/type-configs', '/api/v1/maintenance/field-configs')):
            assert any(dep.call is get_current_active_admin for dep in route.dependant.dependencies)
            continue
        owner = 'auxiliary' if '/stop-records' in route.path else parts[1]
        keys = set()
        def visit(dep):
            call=dep.call
            for cell in getattr(call,'__closure__',()) or ():
                value=cell.cell_contents
                if isinstance(value,(tuple,list)) and all(isinstance(x,str) for x in value):keys.update(value)
            for child in dep.dependencies:visit(child)
        visit(route.dependant)
        assert keys and keys.issubset(manifests[owner].permissions),(route.path,owner,keys)

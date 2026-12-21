"""No-DB 回归：原始等级、有效策略与现有 permission guard。"""
from types import SimpleNamespace

import pytest
from fastapi import FastAPI, HTTPException
from starlette.requests import Request

from core.deps import get_role_permissions, require_permissions
from core.role_permissions import build_role_api_permissions, parse_permission_array
from app.module_registry import ModuleManifest

pytestmark = pytest.mark.no_db


def request_with_policy(policy=None):
    app = FastAPI()
    if policy is not None:
        app.state.role_api_permissions = policy
    return Request({"type": "http", "app": app})


@pytest.mark.parametrize("raw", ['not-json', '', '{}', 'null', '"monitor"', '[1]', '[null]', '[""]', '["  "]'])
def test_invalid_array_fails_without_echoing_raw(raw):
    with pytest.raises(ValueError, match="SUPERVISOR_API_PERMISSIONS_JSON"):
        parse_permission_array(raw, "SUPERVISOR_API_PERMISSIONS_JSON")


def test_exact_keys_and_duplicates():
    assert parse_permission_array('["monitor","monitor","Monitor"," monitor"]', 'KEY') == {
        'monitor', 'Monitor', ' monitor',
    }


@pytest.mark.parametrize('key', ['monitor', 'unknown', 'aiis_demo'])
def test_original_operator_subset_checked_before_filter(key):
    warnings = []
    with pytest.raises(ValueError, match='OPERATOR_API_PERMISSIONS_JSON.*absent from SUPERVISOR'):
        build_role_api_permissions('[]', f'["{key}"]', [], warn=lambda **w: warnings.append(w))
    assert warnings == []


def test_shared_owners_explicit_boundaries_and_filtered_grants():
    manifests = [
        ModuleManifest(name='disabled', enabled=False, permissions=('shared', 'off')),
        ModuleManifest(name='enabled', permissions=('shared',)),
    ]
    warnings = []
    policy = build_role_api_permissions(
        '["shared","off","missing","*","system","control-agent","control-agent-read"]',
        '["shared","off"]', manifests, warn=lambda **w: warnings.append(w),
    )
    assert policy['supervisor'] == {'shared', 'system', 'control-agent', 'control-agent-read'}
    assert policy['operator'] == {'shared'}
    assert {w['reason'] for w in warnings} == {'unknown_permission', 'disabled_module'}
    assert next(w for w in warnings if w['permission'] == 'off')['modules'] == ['disabled']
    assert len(warnings) == 4
    with pytest.raises(TypeError):
        policy['operator'] = frozenset({'off'})
    request = request_with_policy(policy)
    for _ in range(3):
        assert get_role_permissions('operator', request) == ['shared']
        assert get_role_permissions('unknown', request) == []
    assert len(warnings) == 4


@pytest.mark.asyncio
async def test_permission_guard_admin_bypass_and_nonadmin_fail_closed():
    policy = build_role_api_permissions('["system"]', '[]', [], warn=lambda **w: None)
    request = request_with_policy(policy)
    guard = require_permissions('system')
    for role in ['admin', 'supervisor']:
        actor = SimpleNamespace(role=role)
        assert await guard(request=request, current_user=actor) is actor
    for role in ['operator', 'unknown']:
        with pytest.raises(HTTPException) as exc:
            await guard(request=request, current_user=SimpleNamespace(role=role))
        assert exc.value.status_code == 403
    assert get_role_permissions('supervisor') == []
    assert get_role_permissions('supervisor', request_with_policy()) == []
    with pytest.raises(HTTPException):
        await guard(request=request_with_policy(), current_user=SimpleNamespace(role='supervisor'))
    admin = SimpleNamespace(role='admin')
    assert await guard(request=request_with_policy(), current_user=admin) is admin


@pytest.mark.asyncio
async def test_guard_grants_do_not_bypass_independent_business_constraints():
    from app.user.services.async_user import UserService
    from app.control_agent.services.async_authorization import ControlAgentAuthorizationService
    from common.exceptions import BusinessException

    policy = build_role_api_permissions('["system","control-agent"]', '[]', [], warn=lambda **w: None)
    request = request_with_policy(policy)
    admin = SimpleNamespace(role='admin')
    supervisor = SimpleNamespace(role='supervisor')
    assert await require_permissions('system')(request=request, current_user=admin) is admin
    with pytest.raises(BusinessException):
        UserService._ensure_can_manage_target(admin, admin)
    assert await require_permissions('control-agent')(request=request, current_user=supervisor) is supervisor
    with pytest.raises(PermissionError, match='requires_admin'):
        ControlAgentAuthorizationService()._ensure_highest_privilege_user(supervisor)


@pytest.mark.parametrize("mode,key", [
    ("invalid", "plan.read"), ("actions", "plan"), ("actions", "PLAN.read"),
    ("actions", "*"), ("actions", "energy-consumption-manage"), ("actions", "scheduling.admin"),
])
def test_bad_mode_or_mixed_keys(mode, key):
    from app.plan.manifest import manifest
    with pytest.raises(ValueError):
        build_role_api_permissions(f'["plan.read","{key}"]', "[]", [manifest], mode=mode, warn=pytest.fail)


def test_action_expansion_precedes_filtering_and_respects_operator_ceiling():
    from dataclasses import replace
    from app.plan.manifest import manifest as plan
    from app.scheduling.manifest import manifest as scheduling
    from core.role_permissions import build_capabilities

    def resolve(supervisor, operator, manifests):
        return build_role_api_permissions(supervisor, operator, manifests, mode="actions", warn=lambda **kw: None)

    disabled = replace(plan, enabled=False)
    with pytest.raises(ValueError, match="absent"):
        resolve("[]", '["plan.read"]', [disabled])
    partial = resolve('["plan.write"]', '["plan.read"]', [disabled])
    assert not partial["operator"] and not partial["supervisor"]
    assert "plan.read" not in build_capabilities(partial, [disabled], "actions")["admin"]
    for single, other in (("config", "write"), ("write", "config")):
        raw = f'["scheduling.{single}","plan.write","user.write"]'
        effective = resolve(raw, raw, [scheduling, plan])
        assert effective["operator"] == {"scheduling.read", f"scheduling.{single}", "plan.read", "user.read"}
        assert effective["supervisor"] == effective["operator"] | {"plan.write", "user.write"}
        with pytest.raises(ValueError, match="absent"):
            resolve(raw, f'["scheduling.{other}"]', [scheduling, plan])
        assert resolve(raw, '["scheduling.read"]', [scheduling, plan])["operator"] == {"scheduling.read"}


def test_legacy_capabilities_never_infer_reads():
    from app.energy.manifest import manifest as pricing
    from app.scheduling.manifest import manifest as scheduling
    from app.equipment_observation.manifest import manifest as observation
    from core.role_permissions import build_capabilities
    manifests = [pricing, scheduling, observation]
    keys = '["energy-price-manage","scheduling.config","scheduling.write","control-agent","energy-consumption-manage"]'
    policy = build_role_api_permissions(keys, "[]", manifests, warn=pytest.fail)
    caps = build_capabilities(policy, manifests, "legacy")
    assert caps["supervisor"] == ("energy.pricing.write", "scheduling.config", "scheduling.write")
    assert caps["operator"] == ()


@pytest.mark.asyncio
@pytest.mark.parametrize("legacy,action", [
    ("quality", "quality"), ("project", "project"), ("system-dict", "system.dictionary"),
    ("system", "user"), ("maintenance", "maintenance.records"), ("auxiliary", "maintenance.stop_records"),
])
async def test_http_actions_separate_reads_and_writes(legacy, action):
    actor = SimpleNamespace(role="supervisor")
    request = request_with_policy({"supervisor": {action + ".read"}})
    request.app.state.api_permission_mode = "actions"
    guard = require_permissions(legacy)
    request.scope["method"] = "GET"
    assert await guard(request, actor) is actor
    for method in ["POST", "PUT", "DELETE", "PATCH"]:
        request.scope["method"] = method
        with pytest.raises(HTTPException) as exc:
            await guard(request, actor)
        assert exc.value.status_code == 403
    request.app.state.role_api_permissions = {"supervisor": {action + ".write"}}
    assert await guard(request, actor) is actor

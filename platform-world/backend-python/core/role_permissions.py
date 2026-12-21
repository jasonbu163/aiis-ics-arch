"""
文件路径: /backend/core/role_permissions.py
功能描述: 纯角色授权解析、原始等级校验与模块权限过滤
主要功能:
    - 严格检查两项 JSON 数组和退役配置
    - 汇总普通模块与显式安全边界的权限 owner
    - 返回应用专属的只读授权策略，不依赖 FastAPI 或数据库
"""
import json
from types import MappingProxyType


SUPERVISOR_VARIABLE = "SUPERVISOR_API_PERMISSIONS_JSON"
OPERATOR_VARIABLE = "OPERATOR_API_PERMISSIONS_JSON"


def parse_permission_array(raw: str, variable: str) -> frozenset[str]:
    """解析稳定 key，精确匹配且不把配置全文带入异常。"""
    try:
        values = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        raise ValueError(f"{variable}: invalid JSON; expected an array of strings") from None
    if not isinstance(values, list):
        raise ValueError(f"{variable}: expected an array of strings")
    for index, value in enumerate(values):
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{variable}[{index}]: expected a non-blank string")
    return frozenset(values)


def build_role_api_permissions(
    supervisor_raw, operator_raw, manifests, *, mode="legacy", legacy_present=False, warn,
):
    """先校验原始子集，再按所有 owner 状态过滤；诊断由组合根注入。"""
    if legacy_present:
        raise ValueError(
            "ROLE_API_PERMISSIONS_JSON is retired; remove it and migrate to "
            f"{SUPERVISOR_VARIABLE} and {OPERATOR_VARIABLE}"
        )
    supervisor = parse_permission_array(supervisor_raw, SUPERVISOR_VARIABLE)
    operator = parse_permission_array(operator_raw, OPERATOR_VARIABLE)
    if mode not in {"legacy", "actions"}:
        raise ValueError("API_PERMISSION_MODE: expected legacy or actions")
    if mode == "actions":
        supervisor = expand_actions(supervisor)
        operator = expand_actions(operator)
    missing = operator - supervisor
    if missing:
        raise ValueError(
            f"{OPERATOR_VARIABLE}: permissions {sorted(missing)!r} "
            f"are absent from {SUPERVISOR_VARIABLE}"
        )

    owners = {
        "system": [("user", True)],
        "control-agent-read": [("control_agent", True)],
        "control-agent": [("control_agent", True)],
    }
    if mode == "actions":
        owners = {key: [(module, True)] for key, module in EXPLICIT_ACTIONS.items()}
    for manifest in manifests:
        keys = manifest.action_permissions if mode == "actions" else manifest.permissions
        for permission in keys:
            owners.setdefault(permission, []).append((manifest.name, manifest.enabled))

    effective = {}
    for role, variable, configured in (
        ("supervisor", SUPERVISOR_VARIABLE, supervisor),
        ("operator", OPERATOR_VARIABLE, operator),
    ):
        granted = set()
        for permission in sorted(configured):
            declarations = owners.get(permission, [])
            if not declarations and mode == "actions":
                raise ValueError(f"{variable}: unknown action {permission!r}")
            if any(enabled for _, enabled in declarations):
                granted.add(permission)
            else:
                warn(
                    variable=variable,
                    permission=permission,
                    reason="disabled_module" if declarations else "unknown_permission",
                    modules=sorted({name for name, _ in declarations}),
                )
        if mode == "actions" and role == "operator":
            granted.difference_update(OPERATOR_EXCLUDED)
        effective[role] = frozenset(granted)
    return MappingProxyType(effective)


OPERATOR_EXCLUDED = {"user.write", "plan.write"}
EXPLICIT_ACTIONS = {
    "user.read": "user",
    "user.write": "user",
    "control_agent.scopes.read": "control_agent",
}
# 这些旧键同时保护 GET 和业务写入。其他旧键指向一个确定动作，与 HTTP 方法无关。
DOMAINS = {
    "plan": "plan",
    "performance": "performance",
    "quality": "quality",
    "project": "project",
    "system": "user",
    "system-dict": "system.dictionary",
    "auxiliary": "maintenance.stop_records",
    "maintenance": "maintenance.records",
}
SINGLE_ACTIONS = {
    "equipment-observation-read": "equipment.read",
    "monitor-observation-read": "monitor.read",
    "energy-consumption-read": "energy.consumption.read",
    "energy-price-read": "energy.pricing.read",
    "energy-price-manage": "energy.pricing.write",
    "control-agent-read": "control_agent.scopes.read",
    "scheduling.read": "scheduling.read",
    "scheduling.write": "scheduling.write",
    "scheduling.config": "scheduling.config",
}


def action_for(permission: str, method: str) -> str | None:
    """旧门禁映射到对应动作，未纳入的普通角色入口默认拒绝。"""
    if permission in DOMAINS:
        operation = "read" if method == "GET" else "write"
        return f"{DOMAINS[permission]}.{operation}"
    return SINGLE_ACTIONS.get(permission)


def expand_actions(keys):
    return keys | {key.rsplit(".", 1)[0] + ".read" for key in keys if key.endswith((".write", ".config"))}


def build_capabilities(policy, manifests, mode):
    """按实际挂载域和角色上限返回只读会话能力。旧模式不继承读权限。"""
    enabled = set(EXPLICIT_ACTIONS)
    for manifest in manifests:
        if manifest.enabled:
            enabled.update(manifest.action_permissions)
    result = {"admin": tuple(sorted(enabled))}
    for role, keys in policy.items():
        granted = keys if mode == "actions" else {
            action_for(key, method) for key in keys for method in ("GET", "POST")
        }
        available = enabled.intersection(granted)
        if role == "operator":
            available.difference_update(OPERATOR_EXCLUDED)
        result[role] = tuple(sorted(available))
    return MappingProxyType(result)

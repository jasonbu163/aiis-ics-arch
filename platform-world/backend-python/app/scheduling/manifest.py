"""排班模块路由、模型和权限声明。"""
from app.module_registry import ModuleManifest

manifest = ModuleManifest(
    action_permissions=('scheduling.read', 'scheduling.write', 'scheduling.config'),
    name="scheduling",
    core_contract="aiis.backend-module/v1",
    order=65,
    routers=("app.scheduling.api.routes:router",),
    models_package="app.scheduling.models",
    permissions=("scheduling.read", "scheduling.write", "scheduling.config"),
    error_codes=(
        "scheduling.not_found", "scheduling.conflict", "scheduling.invalid",
        "scheduling.no_version", "scheduling.stale_version", "scheduling.frozen_version",
        "scheduling.replay_conflict", "scheduling.not_adopted",
    ),
)

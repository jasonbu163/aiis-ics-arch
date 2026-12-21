"""
文件路径: /backend/app/maintenance/manifest.py
功能描述: 维保模块注册元数据
主要功能:
    - 声明维保记录路由入口
    - 声明维保模块模型包入口
    - 支持后端模块 registry 统一加载
"""
from app.module_registry import ModuleManifest


manifest = ModuleManifest(
    action_permissions=('maintenance.stop_records.read', 'maintenance.stop_records.write', 'maintenance.records.read', 'maintenance.records.write'),
    core_contract="aiis.backend-module/v1",
    requires=(),
    model_requires=(),
    exports=("app.maintenance.models:StopRecord", "app.maintenance.models.records:StopRecord",),
    error_codes=(
        "maintenance.types.duplicate",
        "maintenance.types.missing",
        "maintenance.types.invalid_type",
        "maintenance.types.not_ready",
    ),
    name="maintenance",
    enabled=True,
    order=60,
    routers=(
        "app.maintenance.api.records:router",
    ),
    models_package="app.maintenance.models",
    permissions=("maintenance",),
)

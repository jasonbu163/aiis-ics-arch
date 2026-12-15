"""辅助模块保留维保兼容声明。"""
from app.module_registry import ModuleManifest

manifest = ModuleManifest(
    core_contract="aiis.backend-module/v1",
    requires=(),
    model_requires=('maintenance',),
    exports=(),
    error_codes=("auxiliary.not_found", "auxiliary.conflict"),
    name="auxiliary", enabled=True, order=60,
    models_package="app.auxiliary.models",
    permissions=("auxiliary",),
)

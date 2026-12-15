"""完整F来源/表owner、错误闭包与8个本地Projection descriptor静态回归。"""
import ast
from pathlib import Path
import pytest
from app.module_registry import get_module_manifests
from database import Base
from common.error_codes import ErrorCode

pytestmark=pytest.mark.no_db


def test_f_has_exact_58_tables_and_price_has_one_owner():
    from tests.test_business_module_migration import load, VERSIONS_DIR
    from tests.test_core_migration_baseline import MigrationRecorder
    recorder=MigrationRecorder()
    for path in sorted(VERSIONS_DIR.glob("*.py")):
        if not any(revision in path.name for revision in ("d4e6f8a0b2c4", "a6c8e0f2b4d6", "b8d0f2a4c6e8", "d2f4a6b8c0e2")):
            continue
        module=load(path);module.op=recorder;module.upgrade()
    assert len(recorder.metadata.tables)==58
    from tests.test_observation_retirement import RETIRED_TABLES
    retired=RETIRED_TABLES | {"plc_db_block_raw_snapshots", "plc_db_block_latest_snapshots",
                              "energy_prices", "energy_price_hours", "shifts", "shift_teams", "shift_rules"}
    assert (set(recorder.metadata.tables)-retired).issubset(Base.metadata.tables)
    assert retired.isdisjoint(Base.metadata.tables)
    from app.energy.models import EnergyPriceItem, EnergyPriceItemHour
    assert EnergyPriceItemHour.__module__ == EnergyPriceItem.__module__ == "app.energy.models.energy_pricing"
    manifests={m.name:m for m in get_module_manifests()}
    assert manifests['hr'].enabled is False
    assert manifests['auxiliary'].permissions==('auxiliary',)
    assert manifests['energy'].permissions==('energy-price-read','energy-price-manage')
    assert manifests['dashboard'].model_requires==('plan',)
    assert manifests['reports'].requires==()


def test_all_active_global_errorcode_references_are_closed():
    for source in Path('app').rglob('*.py'):
        if source.name=='module_preflight.py':continue
        tree=ast.parse(source.read_text())
        core_import=any(isinstance(n,ast.ImportFrom) and n.module=='common.error_codes' for n in tree.body)
        if not core_import:continue
        for node in ast.walk(tree):
            if isinstance(node,ast.Attribute) and isinstance(node.value,ast.Name) and node.value.id=='ErrorCode':
                assert node.attr in ErrorCode.__members__,(source,node.lineno,node.attr)


def test_performance_sync_descriptors_stay_local_and_uniquely_owned():
    from importlib import import_module
    handlers=[import_module("app." + name).projection_handler for name in (
        "performance.services.sync_production_record",
        "performance.services.sync_process_temperature", "performance.services.sync_process_tension",
        "performance.services.sync_process_speed")]
    expected={
        'performance.sync_production_record','performance.sync_process_temperature','performance.sync_process_tension','performance.sync_process_speed'}
    assert expected.issubset(h.handler_key for h in handlers)
    for handler in handlers:
        if handler.handler_key not in expected: continue
        assert handler.invoke.__module__.startswith('app.'+handler.owner_module+'.services.sync_')

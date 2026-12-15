"""排班合同与自定义字段的无外部 I/O 回归。"""
from datetime import datetime
from types import SimpleNamespace

import pytest

from app.scheduling.models.records import BusinessTime
from app.scheduling.schemas.records import Envelope, PushRecord, RecordOut
from app.scheduling.services.async_records import convert_items, fingerprint
from common.exceptions import BusinessException

pytestmark = pytest.mark.no_db


def test_camel_aliases_preserve_custom_keys():
    document = Envelope[RecordOut](data=RecordOut(
        id=1, schedule_date="2026-12-14", version_id=1, source="web",
        external_ref=None, legacy_shift_id=None, remark=None,
        items={"plan_count": 5, "PlanCount": 7}, shifts=[], created_at=None, updated_at=None,
    )).model_dump(mode="json", by_alias=True)["data"]
    assert document["versionId"] == 1 and document["date"] == "2026-12-14"
    assert document["items"] == {"plan_count": 5, "PlanCount": 7}


def test_patch_ignores_new_required_and_preserves_disabled():
    defs = [
        SimpleNamespace(field_key="needed", required=True, enabled=True, value_type="string", value_scope="shift", multiline=False),
        SimpleNamespace(field_key="target", required=False, enabled=True, value_type="number", value_scope="shift", multiline=False),
    ]
    assert convert_items({"target": 2}, defs, "shift", existing={"oldValue": "keep"}, creating=False) == {
        "target": 2, "oldValue": "keep"
    }
    with pytest.raises(BusinessException):
        convert_items({"target": True}, defs, "shift", creating=False)
    with pytest.raises(BusinessException):
        convert_items({"target": 2}, defs, "shift", creating=True)


def test_fingerprint_ignores_object_and_shift_order():
    value = {
        "date": "2026-12-14", "externalRef": "reference", "items": {"x": 1, "y": 2},
        "shifts": [{"shiftCode": "a", "teamId": 1}, {"shiftCode": "b", "teamId": 2}],
    }
    original = fingerprint(PushRecord.model_validate(value))
    value["shifts"].reverse()
    value["items"] = {"y": 2, "x": 1}
    assert fingerprint(PushRecord.model_validate(value)) == original
    value["items"]["x"] = 3
    assert fingerprint(PushRecord.model_validate(value)) != original


def test_storage_time_has_explicit_shanghai_offset():
    field = BusinessTime()
    value = datetime.fromisoformat("2026-12-14T18:00:00+00:00")
    for dialect in ("mysql", "sqlite"):
        dialect = SimpleNamespace(name=dialect)
        assert field.process_result_value(field.process_bind_param(value, dialect), dialect).isoformat() == "2026-12-15T02:00:00+08:00"

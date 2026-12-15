"""验证旧排班路由和模型已退役，维保兼容导入仍可用。"""
from fastapi.testclient import TestClient
import pytest

from app.auxiliary.models import StopRecord
from app.maintenance.models.records import StopRecord as MaintenanceStopRecord
from core.registrar import create_app
from database import Base, get_db

pytestmark = pytest.mark.no_db
LEGACY = {"shifts", "shift_teams", "shift_rules"}


def test_legacy_scheduling_model_retirement():
    assert LEGACY.isdisjoint(Base.metadata.tables)
    assert StopRecord is MaintenanceStopRecord


@pytest.mark.parametrize("path,method", [
    ("/shift-teams", "GET"), ("/shift-teams", "POST"), ("/shift-teams/1", "DELETE"),
    ("/shifts", "GET"), ("/shifts", "POST"), ("/shifts/1", "PUT"),
    ("/shift-rules", "GET"), ("/shift-rules/1", "PUT"),
])
def test_legacy_scheduling_requests_return_404_without_db(path, method):
    app = create_app()

    def forbidden():
        raise AssertionError("Retired paths must not acquire a database session")

    app.dependency_overrides[get_db] = forbidden
    client = TestClient(app)
    assert client.request(method, f"/api/v1{path}").status_code == 404

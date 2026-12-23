"""验证指定业务时间字段的读写边界，不连接数据库。"""
from datetime import datetime
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, patch

from pydantic import ValidationError

from app.project.schemas.project_in import ProjectCreate
from app.project.schemas.project_out import ProjectDetailOut
from app.quality.schemas.quality_out import SPCDataPoint
from app.system.schemas.system_dict import SysDictItemResponse, SysDictResponse
from app.user.api.v1.auth import get_current_user_info, update_current_user_profile
from app.user.api.v1.users import serialize_user
from app.user.schemas.auth import SelfProfileUpdate
from app.user.services.async_user import UserService


class BusinessTimeTests(IsolatedAsyncioTestCase):
    wall = datetime(2026, 12, 21, 13, 20, 5, 123456)
    expected = "2026-12-21T13:20:05.123456+08:00"

    def test_project_storage(self):
        for value in ("2026-12-21T05:20:05.123456Z", "2026-12-21T04:20:05.123456-01:00",
                      "2026-12-20T23:20:05.123456-06:00", "2026-12-21T14:20:05.123456+09:00",
                      self.expected, self.wall.isoformat()):
            with self.subTest(value=value):
                project = ProjectCreate(name="A", startDate=value, end_date=value)
                self.assertEqual((project.start_date, project.end_date), (self.wall, self.wall))
        self.assertIsNone(ProjectCreate(name="A").start_date)
        self.assertIsNone(ProjectCreate(name="A", endDate=None).end_date)
        with self.assertRaises(ValidationError):
            ProjectCreate(name="A", startDate="invalid")

    def test_project_output(self):
        project = ProjectDetailOut(id=1, name="A", status="active", progress=0, startDate=self.wall,
                                   createdAt=self.wall, updatedAt=self.wall)
        row = project.model_dump(mode="json", by_alias=True)
        self.assertIsNone(row["endDate"])
        for key in ("createdAt", "updatedAt", "startDate"):
            self.assertEqual(row[key], self.expected)

    def test_dictionary_and_measurement(self):
        parent = SysDictResponse(id=1, dictType="a", dictName="A", createdAt=self.wall)
        item = SysDictItemResponse(id=1, dictId=1, label="A", value="a", createdAt=self.wall)
        for value in (parent, item):
            self.assertEqual(value.model_dump()["created_at"].isoformat(), self.expected)
        self.assertIsNone(parent.updated_at)
        point = SPCDataPoint(id=1, coilNo="A", value=1, time=self.wall)
        self.assertEqual(point.model_dump(mode="json")["time"], self.expected)
        self.assertIsNone(SPCDataPoint(id=2, coilNo="B", value=1).time)

    async def test_user_and_self(self):
        user = SimpleNamespace(id=1, username="sample", name="A", phone=None, email=None, role="operator",
                               is_active=True, created_at=self.wall, updated_at=self.wall)
        request = SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(capabilities={})))
        profile = await get_current_user_info(request, user)
        with patch.object(UserService, "update_self_profile", AsyncMock(return_value=user)):
            changed = await update_current_user_profile(SelfProfileUpdate(), None, user)
        for result in (profile, changed):
            self.assertEqual(result.model_dump()["data"]["createdAt"], self.expected)
        for key in ("createdAt", "updatedAt"):
            self.assertEqual(serialize_user(user)[key], self.expected)
        self.assertIsNone(user.created_at.tzinfo)

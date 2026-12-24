"""列表参数校验必须先于业务服务，保留零长度和别名。"""
from unittest import TestCase
from unittest.mock import AsyncMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.project.api import routes as projects
from app.system.api import routes as dictionaries


class NegativePaginationTests(TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(projects.router)
        app.include_router(dictionaries.router)
        for router in (projects.router, dictionaries.router):
            for route in router.routes:
                for dep in route.dependant.dependencies:
                    app.dependency_overrides[dep.call] = lambda: None
        self.client = TestClient(app)

    def test_projects(self):
        with patch.object(projects.project_service, "get_projects", new_callable=AsyncMock) as read:
            response = self.client.get("/project/list?limit=-1&skip=-2")
            self.assertEqual(response.status_code, 422)
            self.assertEqual([e["loc"][-1] for e in response.json()["detail"]], ["skip", "limit"])
            read.assert_not_called()
            read.return_value = []
            self.assertEqual(self.client.get("/project/list?skip=0.0&limit=0").status_code, 200)
            read.assert_awaited_once_with(None, 0, 0)

    def test_dictionary_offset(self):
        for route in ("/system/dictionaries", "/sys-dict"):
            with self.subTest(route=route), patch.object(dictionaries, "BaseService") as service:
                for query, fields in [
                    ("page=3&page=-1.0", ["page"]),
                    ("page_size=-1&page=x", ["page", "page_size"]),
                    ("page=0&page_size=x", ["page_size"]),
                    ("page=0&page_size=-1", ["page_size"]),
                ]:
                    response = self.client.get(route + "?" + query)
                    self.assertEqual(response.status_code, 422)
                    self.assertEqual([e["loc"][-1] for e in response.json()["detail"]], fields)
                    if fields == ["page"]:
                        self.assertEqual(response.json()["detail"][0]["input"], "-1.0")
                service.assert_not_called()
                service.return_value.list = AsyncMock(return_value=([], 7))
                result = self.client.get(route + "?page=-1&page_size=0")
                self.assertEqual(result.status_code, 200)
                self.assertEqual(result.json()["data"]["total"], 7)
                service.return_value.list.assert_awaited_once_with(page=-1, page_size=0, filters=None)

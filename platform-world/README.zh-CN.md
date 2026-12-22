# Platform World

独立 C# 切片沿用 `plans/coil_no`，Python 使用 `plan_main/task_no`，不可直接共库或假设报文兼容。启用 Plan 时，C# 匿名开放 `/api/v1/plans` 的 GET、POST 和 `/api/v1/plans/{id}` 的 GET。匿名 `GET /health` 只证明进程存活。

Python 提供计划、实绩、登记观测、能耗与质量结果接口。Python 在 `02791c4` 的基线为 238 项操作，计入 v3 探测和上报后为 240 项。默认 v2（512 点），确认目标就绪与来源登记后可显式选择 v3（1024 点）。 [PW API](../contracts/pw-api-index.zh-CN.md)

| 工程 | 技术栈与职责 |
| --- | --- |
| [Python 后端](backend-python/README.zh-CN.md) | FastAPI、SQLAlchemy、Alembic。现用平台业务 API。 |
| [C# 后端](backend-csharp/README.zh-CN.md) | ASP.NET Core、FastEndpoints、EF Core。独立 Plan 学习切片。 |
| [JavaScript 前端](frontend-javascript/README.zh-CN.md) | Vue 3、Vite。现用平台界面。 |
| [TypeScript 前端](frontend-typescript/README.zh-CN.md) | Vue 3、Vite 与严格 TypeScript。独立运行，默认代理 Python 的 8000 端口。 |

宿主机开发与 Compose 入口见[部署指南](deployment/README.zh-CN.md)。在办任务见 [PW PLAN](PLAN.zh-CN.md)，操作手册见 [PW docs](docs/README.zh-CN.md)。

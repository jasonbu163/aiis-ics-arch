# Platform World

The independent C# slice uses `plans/coil_no`. Python uses `plan_main/task_no`. Do not share a schema or assume wire compatibility. With Plan enabled, C# exposes anonymous GET and POST on `/api/v1/plans` and GET on `/api/v1/plans/{id}`. Anonymous `GET /health` reports process liveness only.

Python serves Plan and Performance, registered observations, energy and quality results. The API index records 238 Python operations at `02791c4` and 240 with the v3 probe and upload. Use v2 by default (512 points) or explicitly select v3 (1024 points) after checking target readiness and registration. [PW API](../contracts/pw-api-index.md)

| Project | Stack and responsibility |
| --- | --- |
| [Python backend](backend-python/README.md) | FastAPI, SQLAlchemy, and Alembic. Current platform business APIs. |
| [C# backend](backend-csharp/README.md) | ASP.NET Core, FastEndpoints, and EF Core. Independent Plan learning slice. |
| [JavaScript frontend](frontend-javascript/README.md) | Vue 3 and Vite. Current platform UI. |
| [TypeScript frontend](frontend-typescript/README.md) | Vue 3, Vite and strict TypeScript. Independent client for the Python PW API on port 8000. |

See the [deployment guide](deployment/README.md) for host development and Compose. See [PW PLAN](PLAN.md) for current tasks and [PW docs](docs/README.md) for operating guides.

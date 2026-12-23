# Platform World

TS 5191 and JS 5190 still default to Python 8000. JS + C# is the target pairing. No switch has occurred.

Implement and verify new features in TS + Python first. Independently reproduce them in JS + C# against the same business specification, API contract and acceptance cases. Record results and differences separately. A pass covers only the version tested. Test only authorized persistence paths. When both sides may read and write, use separate samples for Python writes read by C# and C# writes read by Python. With one writer, test only that direction. Compare business keys, fields, permissions, state, time and error semantics where applicable.

Both backends use the same MySQL database and tables in each environment. Keep no permanent second database. Only explicitly approved Python Alembic migrations may change the shared schema. C# uses EF Core to map existing tables without automatic creation, migration or a separate migration chain. Submit each operation once through one backend. Never dual-write, resubmit through the other backend after failure or retry automatically when the outcome is unknown. Sharing data does not imply shared sessions. Sign in again after switching.

The isolated C# candidate with all modules enabled covers 240 public operations in 54 groups, including 51 Integration operations. The API uses SharedDev exclusively and refuses DDL when tables are missing. Owner acceptance is pending. Frontends, live databases and field devices remain unchanged.

Python serves Plan and Performance, registered observations, energy and quality results. The API index records 238 Python operations at `02791c4` and 240 with the v3 probe and upload. Use v2 by default (512 points) or explicitly select v3 (1024 points) after checking target readiness and registration. [PW API](../contracts/pw-api-index.md)

| Project | Stack and responsibility |
| --- | --- |
| [Python backend](backend-python/README.md) | FastAPI, SQLAlchemy, and Alembic. Current platform business APIs. |
| [C# backend](backend-csharp/README.md) | ASP.NET Core, FastEndpoints, and EF Core. Business and Integration routes registered by module. |
| [JavaScript frontend](frontend-javascript/README.md) | Vue 3 and Vite. Current platform UI. |
| [TypeScript frontend](frontend-typescript/README.md) | Vue 3, Vite and strict TypeScript. Independent client for the Python PW API on port 8000. |

See the [deployment guide](deployment/README.md) for host development and Compose. See [PW PLAN](PLAN.md) for current tasks and [PW docs](docs/README.md) for operating guides.

**Python + TS**  [Daily startup](docs/python-typescript-development.md) · [Docker](deployment/python-typescript/README.md) · [Standalone package](deployment/standalone/python-typescript/README.md) · [Troubleshooting](docs/python-typescript-operations.md)

# Platform World

生产部署（外置 MySQL，任选一套，默认读写） · [Win11](deployment/windows/external.zh-CN.md) · [Linux](deployment/docs/linux-prod.zh-CN.md)

[Windows 单机运维入口 · Python + TS / JS](deployment/windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

[Docker Dev](deployment/linux-dev.zh-CN.md) 支持 Python + TS 和 C# + JS。Python + JS 保留[生产兼容部署](deployment/python-javascript/README.zh-CN.md)和宿主机源码联调。

宿主机源码运行时，TS 5191 和 JS 5190 默认指向 Python 8000。BE-020 r5 单独验收了本机 JS 5190 连接 C# 18108 的原生只读配置，未改变通用默认值。

新功能先由 TS + Python 实现并验证，再由 JS + C# 按同一业务规范、API 合同和验收用例独立复现。分版记录结果和差异，单侧通过只证明该侧。持久化只验授权方向。两端都获准读写时，用不同样本分别验证 Python 写、C# 读和 C# 写、Python 读。单方有写权时只测该方向。按适用范围核对业务键、字段、权限、状态、时间与错误语义。

同一环境两端共用一个 MySQL 业务库和同一组表，不设常驻第二库。共享库结构变更只走显式获批的 Python Alembic 迁移链。C# EF Core 仅映射既有结构，不自动建表、迁移或另建迁移链。每笔业务只经一个后端提交一次，禁止双写、失败换端补写和结果未知时自动重试。共库不代表会话互通，切换后重新登录。

[C# 后端](backend-csharp/README.zh-CN.md)区分共享开发、本机原生只读和包外配置入口，缺表时不执行 DDL。隔离候选登记了 54 组、240 项公开操作，其中 51 项 Integration。[BE-028 r6 QA2](plans/ARCH-BE-028-csharp-full-api-parity/checklist.md) 发现 PW145、PW146 缺参和配置缺失时错误返回顺序不同，全量一致性未通过。

Python 提供计划、实绩、登记观测、能耗与质量结果接口。Python 在 `02791c4` 的基线为 238 项操作，计入 v3 探测和上报后为 240 项。默认 v2（512 点），确认目标就绪与来源登记后可显式选择 v3（1024 点）。 [PW API](../contracts/pw-api-index.zh-CN.md)

| 工程 | 技术栈与职责 |
| --- | --- |
| [Python 后端](backend-python/README.zh-CN.md) | FastAPI、SQLAlchemy、Alembic。现用平台业务 API。 |
| [C# 后端](backend-csharp/README.zh-CN.md) | ASP.NET Core、FastEndpoints、EF Core。按模块注册业务和集成接口。|
| [JavaScript 前端](frontend-javascript/README.zh-CN.md) | Vue 3、Vite。现用平台界面。 |
| [TypeScript 前端](frontend-typescript/README.zh-CN.md) | Vue 3、Vite 与严格 TypeScript。独立运行，默认代理 Python 的 8000 端口。 |

宿主机开发与 Compose 入口见[部署指南](deployment/README.zh-CN.md)。在办任务见 [PW PLAN](PLAN.zh-CN.md)，操作手册见 [PW docs](docs/README.zh-CN.md)。

**Python + TS**  [日常启动](docs/python-typescript-development.zh-CN.md) · [Docker 部署](deployment/python-typescript/README.zh-CN.md) · [独立打包](deployment/standalone/python-typescript/README.zh-CN.md) · [故障排查](docs/python-typescript-operations.zh-CN.md)

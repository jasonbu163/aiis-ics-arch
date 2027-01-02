# AIIS ICS Architecture 后端

[源码维护 MySQL](../docs/python-typescript-operations.zh-CN.md#源码维护-mysql)。在后端目录运行 `uv run --offline --no-sync --no-python-downloads python scripts/maintenance/db.py status`，按批准范围选择 init、upgrade 或 bootstrap-users。仅离线模拟，Windows 原生完整初始化暂缓。

使用本目录的 [Docker Dev](.env.dev.example) 和[托管 Prod](.env.prod.example) 示例，按需填写 `.env.dev` 和 `.env.prod`。参见[配置归属](../deployment/docs/configuration.zh-CN.md)。

[新机器无代理安装指南 · Mac、Win11、Linux](../deployment/docs/install.zh-CN.md)

[Mac、Win11、Linux 国内源与官方源切换](../deployment/docs/sources.zh-CN.md)

生产部署（外置 MySQL，任选一套，默认读写） · [Win11](../deployment/windows/external.zh-CN.md) · [Linux](../deployment/docs/linux-prod.zh-CN.md)

**业务主库。** 按 [.env.example](.env.example) 的 18 项配置 MySQL。源码、容器和打包入口的登录、人工操作和自动上报共用主连接。日常启动不创建 root 引擎，不建表、迁移或补账号。运行时忽略 `PW_TARGET_JSON` 和 `PLC_FACTS_V2_PROFILE_FILE`，显式导入和维护仍核目标与版本。专用消费授权见[采集说明](app/plc_facts/README.zh-CN.md)。观测范围按[档案规则](app/equipment_observation/README.zh-CN.md)处理。

错配或同名换实例可能导致写错库。切换前停写，独立核实实例、库名、最小权限、时区、结构与来源，先读后写。回退前停写对账，恢复配套应用、部署脚本、授权、配置与旧绑定，复核后开放。结果未知时禁止补写或直接切库。

[Win11 首装与切换 · Python + TS 和 C# + JS 共用一个库](../deployment/windows/shared.zh-CN.md) · 只安装一次，两套默认均可读写，分时运行。

[Windows 单机运维入口 · Python + TS / JS](../deployment/windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

[Python 与 C# 后端配置对照](../docs/backend-configuration-guide.zh-CN.md)

默认 v2 每份样本最多 512 点。显式选用[整 DB 上报 v3](../../contracts/published/http-api/plc-facts-v3/README.zh-CN.md)时，每份样本含 1–1024 点，含空白的 UTF-8 请求原文最多 1,048,576 字节。

[HTTP 规范](../../contracts/pw-api-standard.zh-CN.md) · [操作索引](../../contracts/pw-api-index.zh-CN.md) · [接入指南](../../contracts/pw-api-integration-guide.zh-CN.md)

English version: [README.md](README.md)

本目录是可复用的 FastAPI/SQLAlchemy Core。它负责认证、系统管理、模块发现、Schema maintenance和项目无关的业务 API。使用方项目只需按约定增加业务模块，不修改 Core 组合根。

## Core 模块

~~~text
app/
├── user/             # 认证与账号 API
├── system/           # 字典 API
├── control_agent/    # 后端侧 CA 授权合同
├── schema_maintenance/
├── equipment_observation/  # 设备状态、过程历史与表计数据
├── plc_facts/        # 采集与消费者
├── auxiliary/        # 旧兼容。班组和班次归 scheduling
├── maintenance/      # 停机、故障与保养记录
├── energy/           # 能源价唯一owner
├── aiis_demo/        # manifest 参考模块
└── module_registry.py
~~~

普通模块通过 app/<module>/manifest.py opt-in。enabled=False 会隐藏模块 API；Registry 不会创建数据表。user 与 control_agent 是安全/运行时边界，继续在 app/router.py 显式挂载。

同一环境两端共用一个 MySQL 业务库和同一组表，不设常驻第二库。共享库结构变更只走显式获批的 Python Alembic 迁移链。C# EF Core 仅映射既有结构，不自动建表、迁移或另建迁移链。现有 schema-maintenance 的 `initialize` 和 `upgrade` 直接按 SQLAlchemy metadata 补建缺失整表，不调用 Alembic，不得替代共享库迁移。已授权的隔离场景和非 DDL 维护范围不变。

旧采集器状态、monitor 历史及 PLC DB-block raw/latest 接口均已退役。过程历史改由 [equipment_observation](app/equipment_observation/README.zh-CN.md) 提供，需 `monitor.read` 和对应设备范围。客户专属HMI、规则与真实数据仍归消费项目。公共模块允许包含可复用领域 Model / Schema / Service / CRUD 与业务 API；[energy](app/energy/README.zh-CN.md) 唯一归属能源价，scheduling 归属班组和班次，maintenance归属停机、故障与保养记录，不包含客户数据或独有规则。

## 运行边界

- FastAPI handler 调用 async Service/CRUD，不能轮询 PLC。
- DAA 负责本地 PLC 采集。后续 DAA-010 r8 已验收预建配置目录条件下的 macOS 受控 v2 上报。Windows 原生、完整阶段 C 和现场采用仍需另验。 冻结 control-agent 保持原样，但其旧直库快照路径与升级后的 schema 不兼容。Field Flow为按自身范围交付的独立现场流程runtime。
- Celery、Redis、Beat、Flower 和 Python Worker runtime 不是 Core 依赖。
- Core baseline 现在是只包含十四张 Core 表的单一 `d4e6f8a0b2c4` Alembic root。其 upgrade 实际操作与十四表
  SQLAlchemy metadata 子集由 `tests/test_core_migration_baseline.py` 机械核对；私有项目仓继续保留自己的历史
  migration 图。

后继 `a6c8e0f2b4d6` 仅增加 `energy_prices`，`b8d0f2a4c6e8` 后继仅增加 `energy_price_hours`，价格独立fixture为十六表；回迁及样本后继见下方说明，运行采用前须显式准备schema。

## 事实与业务集成现状（2026-12-22）

[BE-009事实](../../contracts/published/http-api/plc-facts-v1/README.zh-CN.md)和[BE-010 typed业务集成](../../contracts/published/http-api/business-integration-v1/README.zh-CN.md)均于 2026-11-05 终验（r1、r2），隔离 MySQL 验证不代表目标采用。原入口已退役。

API-only `plc_facts` owner 提供 v2 和 v3 样本写入与采集查询。源码后继 `3d5f7a9c1e23` 清退 v1 七表和旧快照两表，保留 v2 与 Projection 元数据。BE-010新增四张所属业务/回执表及有限13表41时间列兼容，源码接链`f6a8c0e2b4d6`→`0a2c4e6f8b10`→`1b3d5f7a9c20`。表存在不等于目标采用，隔离合成时间采用没有转换真实历史。操作说明归[事实维护手册](scripts/plc_facts_maintenance/README.zh-CN.md)、[业务时间采用手册](scripts/business_time_adoption/README.zh-CN.md)及所属任务；本README不授权执行这些操作。

## 本地检查

从旧入口切换时，用 `pyproject.toml` 和 `uv.lock` 替代 `requirements.txt`，用 `uv run run.py` 替代 `start.sh`。先准备本地配置，启动不会自动迁移。下方测试命令替代 `run_tests.sh`。其他操作见[六组脚本及写入条件](scripts/README.zh-CN.md)。

使用隔离的占位配置。`no_db` 跳过公共数据库准备步骤。全量测试可能建库、创建用户、授权、删除并重建测试库中的表，仅限另行获批的隔离 MySQL 实例。确认 `TEST_MYSQL_DATABASE` 与 `MYSQL_DATABASE` 不同。

~~~bash
uv sync --frozen
uv run python -m compileall -q app core database projection scripts tests main.py run.py settings.py build.py
uv run pytest -q -m no_db
~~~

其中冻结的 C2 用例还需要通过 `ARCH_ACQ002_HISTORICAL_BACKEND` 指定清退前的独立源码，见[应用检查说明](app/README.zh-CN.md)。

静态迁移检查可以在占位环境下运行 `uv run alembic heads`、`uv run alembic history` 和 offline SQL render。
源码检查不应连接真实数据库或执行在线迁移；Schema 工作必须使用单独获批的非生产数据库任务。

已批准的 `ARCH-DOCKER-001` smoke 从 backend 源码构建本镜像，并由一次性 `alembic upgrade head` 服务和
API 服务复用。它只连接同一 Compose 的 `mysql:3306`，使用可丢弃的 MySQL `8.4.6` volume；smoke env
被忽略，且每次运行后必须删除。

## 宿主机源码启动

[日常启动](../docs/python-typescript-development.zh-CN.md) · [Docker 部署](../deployment/python-typescript/README.zh-CN.md) · [独立打包](../deployment/standalone/python-typescript/README.zh-CN.md) · [故障排查](../docs/python-typescript-operations.zh-CN.md)

Python + TS 已有开发库时，核对 `.env` 后在本目录执行 `uv run run.py`。新库和账号按[开发手册](../docs/python-typescript-development.zh-CN.md)准备。Alembic 和普通 API 启动都不会创建登录账号。初始化开关仅用于显式维护。

进程健康时，个别读取仍可能失败。采集页面报 503 时先查[读取依赖](app/plc_facts/README.zh-CN.md#读取依赖)，核对生效配置、目标、时钟和必要结构。无关迁移推进全库版本时，无需同步修改 profile。涉及业务表的迁移须先备份并确认授权。

`uv run run.py` 保留热重载，终端显示简洁文本。API 日志仍以 JSON Lines 写入 `LOG_DIR` 下的
`api.log` 和 `api-error.log`，默认目录为 `logs/`。设置 `LOG_LEVEL=DEBUG` 可查看逐模块的加载和跳过明细。

## 打包

main.py 是禁用 reload 的应用入口；run.py 是本地开发入口；build.py 是可选 PyInstaller 源码打包路径，不会复制真实 .env、数据 dump 或客户输入。详见 BUILD.zh-CN.md。

## 单机 Docker 入口

[Python + TS](../deployment/python-typescript/docker-compose.prod.yml) 与 [Python + JS](../deployment/python-javascript/docker-compose.prod.yml) 复用本目录 Dockerfile。按[Windows 首装手册](../deployment/docs/windows.zh-CN.md)准备 `PW_ENV_FILE` 并只读挂到 `/app/.env`，日志写入 `PW_LOG_DIR`。应用启动不执行迁移，账号初始化默认关闭。

[Mac、Win11、Linux 两套 Docker Dev 共用内置 MySQL](../deployment/linux-dev.zh-CN.md) · `mysql:3306`。源码和生产可共用另行管理的数据库。

Python + TS 在本目录用 `.env`。Docker Dev 可在 `.env.dev` 覆盖端口和角色授权。手工 Compose Prod 在 `PW_ENV_FILE` 指向的私有 `app.env` 中设置授权，Win/Linux 外置托管 Prod 从 `.env.prod` 接收授权并生成版本配置。详见[配置归属表](../docs/backend-configuration-guide.zh-CN.md)和[旧授权迁移](../deployment/docs/permissions.zh-CN.md)。

## 角色 API 权限

只用 `SUPERVISOR_API_PERMISSIONS_JSON` 和 `OPERATOR_API_PERMISSIONS_JSON` 两组动作数组，缺省或显式 `[]` 均不授业务动作。登录与 `/auth/me` 返回已启用模块的角色能力，逐请求还要核权限、数据范围和业务前提。管理员边界不变。

普通模块在 manifest 的 `action_permissions` 声明新版键，用户和控制代理仍显式注册。仅限同域 write 或 config 含 read，write 和 config 不互含。先展开，再校验 Operator 是 Supervisor 的子集，然后过滤禁用模块。未知模式、混入旧键、大小写不符或通配符均阻止启动。空数组不授予业务动作。

| legacy 键 | actions 键或域 |
| --- | --- |
| plan、performance、quality、project | 同名域分别使用 .read 和 .write。计划写入只限 Admin 和有权 Supervisor。任务字段读取按 module 区分。 |
| system、system-dict | user、system.dictionary 各有 .read 和 .write。用户管理写入仅 Admin 和有权 Supervisor，后者只管理 Operator，保留本人及目标限制。 |
| auxiliary、maintenance | maintenance.stop_records 和 maintenance.records 各有 .read 和 .write，后者只含故障与保养。 |
| scheduling.read、scheduling.write、scheduling.config | 键名不变。查看版次仍需要 config。 |
| energy-price-read、energy-price-manage | energy.pricing.read、energy.pricing.write。单价项目维护仍限 Admin。 |
| equipment-observation-read、monitor-observation-read、energy-consumption-read | equipment.read、monitor.read、energy.consumption.read。energy-consumption-manage 无对应普通写入。 |
| control-agent-read | control_agent.scopes.read。control-agent 单独配置不自动获得目录读取，签发仍限 Admin。 |

升级前逐角色比对旧有效权限和拟用动作，包括原先被忽略的键。旧版未填模式按 legacy 核对。拒绝显式 legacy、退役 `ROLE_API_PERMISSIONS_JSON`、旧专用键、混用、非法或未知键，不自动转换。旧显式 `API_PERMISSION_MODE=actions` 可读，去行前补全各角色已有隐含读权。省略模式且有 `scheduling.write` 或 `scheduling.config` 时，必须显式列出 `scheduling.read`。若旧权限没有读权，先获批准再调整，否则停止升级。核对进程环境覆盖并重启验证，撤权用明确的空数组。

## 免凭据路径

排班、采集和观测由默认启用的 manifest 装配。旧 `SCHEDULING_ADOPTED`、`PLC_FACTS_V2_ENABLED`、`OBSERVATION_ENABLED` 的 false、缺省或缺绑定均不再隔离这些路径。TS 的 `VITE_SCHEDULING_ADOPTED` 仅控制菜单。升级前按方法和路径在网关或网络限制来源，或禁用对应 manifest。无法隔离不得换版。以下相对默认前缀 `/api/v1`，消费者绑定的目标仍要求专用凭据和租约。

```text
GET  /integration/scheduling/effective-config
GET  /integration/scheduling/current-shift
GET  /integration/scheduling/teams
GET  /integration/scheduling/records
GET  /integration/scheduling/records/{id}
POST /integration/scheduling/records
GET  /acquisition-data/options
GET  /acquisition-data/latest
GET  /acquisition-data/latest/browse
GET  /acquisition-data/history
GET  /acquisition-data/history/{id}
POST /integration/plc-facts/samples
GET  /integration/plc-facts/v3/capabilities
POST /integration/plc-facts/v3/samples
GET  /integration/observations/metric-definitions
POST /integration/observations
GET  /integration/observations/latest
GET  /integration/observations/latest/by-taskno/{taskNo}
GET  /integration/energy/consumption/metric-definitions
POST /integration/energy/consumption/registered-samples
POST /integration/energy/registered-samples
GET  /integration/energy/consumption/latest
GET  /integration/energy/latest
GET  /integration/energy/consumption/samples
GET  /integration/energy/samples
GET  /integration/energy/consumption/task-usage
GET  /integration/energy/consumption/task-usage/by-taskno/{taskNo}
GET  /integration/energy/task-usage
```

## 配置逐项说明

源码采用 [18 项示例](.env.example)，Dev 和 Prod 共用[容器模板](../deployment/python-typescript/app.env.example)。下表也列出可选项和维护示例，按需填写。源码缺省来自 Settings，必填项缺失时加载失败。密码和密钥用 placeholder 表示。布尔值使用 True/False，字符串可用单引号或双引号，JSON 数组用外层单引号、内部双引号。

### 应用/API

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `APP_NAME` | 应用显示名称。 (str) | 必填，无源码缺省 | `AIIS` / `AIIS ICS Architecture` |
| `APP_VERSION` | API 元信息报告的应用版本。 (str) | 必填，无源码缺省 | `1.0.0` |
| `APP_DESCRIPTION` | API 元信息中的应用描述。 (str) | `'AIIS ICS Architecture Core Backend'` | `AIIS ICS Architecture Core Backend` |
| `API_V1_PREFIX` | 版本化 API 路由前缀。 (str) | 必填，无源码缺省 | `/api/v1` |
| `BACKEND_HOST` | Uvicorn 监听地址；容器服务通常使用 0.0.0.0。 (str) | `'127.0.0.1'` | `127.0.0.1` / `0.0.0.0` |
| `BACKEND_PORT` | Uvicorn 监听端口，正整数。 (int) | `8000` | `8000` |
| `BACKEND_WORKERS` | 生产 Uvicorn worker 数；开发和打包入口固定为一个。 (int) | `1` | `1` / `4` |

### 运行

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `DEBUG` | 启用诊断错误详情；生产应关闭。 (bool) | 必填，无源码缺省 | `True` / `False` |
| `TESTING` | 使用独立 MySQL 测试数据库。 (bool) | `False` | `False` |
| `BACKEND_MOCK_ENABLED` | 允许模块 Service mock provider 或显式示例 seed。 (bool) | `False` | `False` |
| `TZ` | 进程时区；重启生效，不修改数据库时区。 (str) | `'Asia/Shanghai'` | `Asia/Shanghai` |

### 认证/权限

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `JWT_SECRET_KEY` | JWT 签名秘密；替换公开占位符并保密。 (str) | 必填，无源码缺省 | placeholder |
| `JWT_ALGORITHM` | JWT 签发与验证算法，通常 HS256。 (str) | 必填，无源码缺省 | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token 有效期，分钟。 (int) | 必填，无源码缺省 | `120` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token 有效期，天。 (int) | 必填，无源码缺省 | `7` |
| `SUPERVISOR_API_PERMISSIONS_JSON` | Supervisor API permission 字符串数组；缺省 [] 不授权。 (str) | `'[]'` | `[]` |
| `OPERATOR_API_PERMISSIONS_JSON` | Operator API permission 字符串数组；必须是 supervisor 子集。 (str) | `'[]'` | `[]` |

### 日志

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `LOG_DIR` | JSON Lines 日志文件目录。 (str) | `'logs'` | `logs` |
| `LOG_LEVEL` | 日志阈值，例如 DEBUG、INFO、WARNING、ERROR。 (str) | `'INFO'` | `INFO` |
| `LOG_MAX_BYTES` | 日志轮转前单文件大小上限，字节。 (int) | `10 * 1024 * 1024` | `10485760` |
| `LOG_BACKUP_COUNT` | 保留的轮转日志备份数量。 (int) | `5` | `5` |

后端模块通过 `common.log` 记录结构化事件。事件名采用 `task.saved` 这类稳定名称，任务编号等每次变化的值放在
`task_no` 等结构化字段里。

- 开发终端只需显示事件名时，用 `log_event(...)`。
- 开发终端需要直接看到任务编号等关键信息时，用 `logger.bind(...).info(...)`。

下面是同一个事件的两种写法，每次记录选用其中一种。

```python
from common.log import log_event, logger

task_no = "TASK-001"

# 开发终端：INFO: task.saved
log_event("INFO", "task.saved", task_no=task_no, result="success")

# 开发终端：INFO: Task TASK-001 saved
logger.bind(event="task.saved", task_no=task_no, result="success").info(
    "Task {} saved", task_no
)
```

两种写法都会在 `api.log` 的 `record.extra` 中保留 `event`、`task_no` 和 `result`。按事件名筛查时读取
`record.extra.event`，终端消息可以按排查需要调整。

当字段能帮助决定下一步查什么时，才值得把它显示在开发终端，例如定位失败模块、找到对应业务记录或区分错误原因。
例行状态检查通常只显示事件名即可，完整上下文留在结构化日志中。

以下是现有调用中的例子。建议显示的字段可在遇到具体排查需求时加入终端消息。

- [`schema_maintenance_status_checked`](app/schema_maintenance/services/async_schema.py) 是例行状态检查。
  终端显示事件名即可，表清单和警告留在文件里。
- [`business_integration_rejected`](common/integration/http.py) 涵盖多个业务模块和拒绝原因。
  联调排查时可显示 `module`、HTTP `status` 和 `error_code`。
- [`plan_performance_linked`](app/plan/services/async_service.py) 在核对计划与实绩关联时可显示
  `plan_id`、`performance_id` 和 `action`，直接确认涉及的两条记录和关联动作。

### 数据库路由

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `PRIMARY_DATABASE` | 主数据库选择：mysql、postgresql、sqlite 或 mssql。 (str \| None) | `None` | `mysql` |
| `DATABASE_TYPE` | PRIMARY_DATABASE 为空时使用的兼容数据库选择。 (str) | `'mysql'` | `mysql` |
| `MYSQL_ENABLED` | 允许将 MySQL 选作主数据库。 (bool) | `True` | `True` |
| `POSTGRES_ENABLED` | 允许将 PostgreSQL 选作主数据库。 (bool) | `False` | `False` |
| `SQLITE_ENABLED` | 允许将 SQLite 选作主数据库。 (bool) | `False` | `False` |
| `MSSQL_ENABLED` | 允许将 SQL Server 选作主数据库。 (bool) | `False` | `False` |

### 数据库连接

下列为按需覆盖示例，每次选一组。保留基础配置中的必填字段。先具备所列驱动，不保证各业务模块跨库可用。

- PostgreSQL (`asyncpg`, `psycopg2`) · `PRIMARY_DATABASE=postgresql`, `POSTGRES_ENABLED=true`, `POSTGRES_HOST=127.0.0.1`, `POSTGRES_PORT=5432`, `POSTGRES_DATABASE=app_db`, `POSTGRES_USER=app_user`, `POSTGRES_PASSWORD=<password>`
- SQLite (`aiosqlite`, `sqlite3`) · `PRIMARY_DATABASE=sqlite`, `SQLITE_ENABLED=true`, `SQLITE_DATABASE_PATH=./data/app.db`
- MSSQL (`aioodbc`, `pyodbc`, ODBC Driver 18 for SQL Server) · `PRIMARY_DATABASE=mssql`, `MSSQL_ENABLED=true`, `MSSQL_HOST=127.0.0.1`, `MSSQL_PORT=1433`, `MSSQL_DATABASE=app_db`, `MSSQL_USER=app_user`, `MSSQL_PASSWORD=<password>`

下表 MySQL 示例依次对应源码和容器模板。两套 Docker Dev 的数据库连接均由启动器生成。

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `MYSQL_HOST` | 应用和 root 维护连接共用的 MySQL 主机。 (str) | 必填，无源码缺省 | `127.0.0.1` / `mysql` |
| `MYSQL_PORT` | 应用和 root 维护连接共用的 MySQL TCP 端口。 (int) | 必填，无源码缺省 | `3307` / `3306` |
| `MYSQL_USER` | MySQL 应用账号。 (str) | 必填，无源码缺省 | `app_user` / `pwapp` |
| `MYSQL_PASSWORD` | MySQL 应用口令；保密。 (str) | 必填，无源码缺省 | placeholder |
| `MYSQL_DATABASE` | MySQL 主应用数据库名。 (str) | 必填，无源码缺省 | `app_db` / `pwexample` |
| `MYSQL_ROOT_USER` | 仅显式维护按需提供，应用免填。 | 空 | 按维护任务提供 |
| `MYSQL_ROOT_PASSWORD` | 仅显式维护按需提供，应用免填。 | 空 | 按维护任务提供 |
| `POSTGRES_HOST` | PostgreSQL 主机，选用时必填。 (str \| None) | `None` | `postgres` |
| `POSTGRES_PORT` | PostgreSQL TCP 端口，选用时必填。 (int \| None) | `None` | `5432` |
| `POSTGRES_USER` | PostgreSQL 应用账号，选用时必填。 (str \| None) | `None` | `devuser` / `appuser` |
| `POSTGRES_PASSWORD` | PostgreSQL 应用口令；保密。 (str \| None) | `None` | placeholder |
| `POSTGRES_DATABASE` | PostgreSQL 应用数据库名，选用时必填。 (str \| None) | `None` | `aiis_ics_architecture` |
| `SQLITE_DATABASE_PATH` | SQLite 数据库文件路径。 (str) | `'./data/aiis_ics_architecture.sqlite3'` | `./data/aiis_ics_architecture.sqlite3` |
| `MSSQL_HOST` | SQL Server 主机。 (str) | `'host.docker.internal'` | `host.docker.internal` |
| `MSSQL_PORT` | SQL Server TCP 端口。 (int) | `1433` | `1433` |
| `MSSQL_USER` | SQL Server 应用账号。 (str) | `'sa'` | `sa` |
| `MSSQL_PASSWORD` | SQL Server 应用口令；保密。 (str) | `''` | placeholder |
| `MSSQL_DATABASE` | SQL Server 应用数据库名。 (str) | `'aiis_ics_architecture'` | `aiis_ics_architecture` |
| `MSSQL_DRIVER` | 已安装的 SQL Server ODBC 驱动名称。 (str) | `'ODBC Driver 18 for SQL Server'` | `ODBC Driver 18 for SQL Server` |
| `MSSQL_TRUST_SERVER_CERTIFICATE` | 跳过 SQL Server 证书验证并信任该证书。 (bool) | `True` | `True` |

### 账号初始化

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `ADMIN_BOOTSTRAP_ENABLED` | 仅为显式 bootstrap 维护动作启用该账号。 (bool) | `False` | `False` |
| `ADMIN_BOOTSTRAP_USERNAME` | Bootstrap 查找或创建的用户名。 (str) | `'admin'` | `admin` |
| `ADMIN_BOOTSTRAP_PASSWORD` | 启用时所需非空 bootstrap 口令；保密。 (str) | `''` | `""` |
| `ADMIN_BOOTSTRAP_NAME` | 新建 bootstrap 账号的显示名。 (str) | `'Administrator'` | `Administrator` |
| `ADMIN_BOOTSTRAP_ROLE` | 新建 bootstrap 账号的角色。 (str) | `'admin'` | `admin` |
| `ADMIN_BOOTSTRAP_RESET_PASSWORD` | 允许显式 bootstrap 重置已有账号口令并重新激活。 (bool) | `False` | `False` |
| `SUPERVISOR_BOOTSTRAP_ENABLED` | 仅为显式 bootstrap 维护动作启用该账号。 (bool) | `False` | `False` |
| `SUPERVISOR_BOOTSTRAP_USERNAME` | Bootstrap 查找或创建的用户名。 (str) | `'supervisor'` | `supervisor` |
| `SUPERVISOR_BOOTSTRAP_PASSWORD` | 启用时所需非空 bootstrap 口令；保密。 (str) | `''` | `""` |
| `SUPERVISOR_BOOTSTRAP_NAME` | 新建 bootstrap 账号的显示名。 (str) | `'Supervisor'` | `Supervisor` |
| `SUPERVISOR_BOOTSTRAP_ROLE` | 新建 bootstrap 账号的角色。 (str) | `'supervisor'` | `supervisor` |
| `SUPERVISOR_BOOTSTRAP_RESET_PASSWORD` | 允许显式 bootstrap 重置已有账号口令并重新激活。 (bool) | `False` | `False` |
| `OPERATOR_BOOTSTRAP_ENABLED` | 仅为显式 bootstrap 维护动作启用该账号。 (bool) | `False` | `False` |
| `OPERATOR_BOOTSTRAP_USERNAME` | Bootstrap 查找或创建的用户名。 (str) | `'operator'` | `operator` |
| `OPERATOR_BOOTSTRAP_PASSWORD` | 启用时所需非空 bootstrap 口令；保密。 (str) | `''` | `""` |
| `OPERATOR_BOOTSTRAP_NAME` | 新建 bootstrap 账号的显示名。 (str) | `'Operator'` | `Operator` |
| `OPERATOR_BOOTSTRAP_ROLE` | 新建 bootstrap 账号的角色。 (str) | `'operator'` | `operator` |
| `OPERATOR_BOOTSTRAP_RESET_PASSWORD` | 允许显式 bootstrap 重置已有账号口令并重新激活。 (bool) | `False` | `False` |


### 入口与副作用说明

源码读取本目录 `.env`，打包版读取可执行文件旁的 `.env`。Python + TS 的 Dev 和 Prod 将私有配置挂载至 `/app/.env`。Python + JS 源码联调使用本目录的 `.env`，兼容生产 Compose 通过 `PW_ENV_FILE` 挂载私有配置。操作者需审查进程环境覆盖，并移除其中活动旧权限变量后自行重启。修改文件
本身不代表运行服务已加载。env 注释统一英文，本说明提供[英文对应版本](README.md#configuration-reference)。

`PRIMARY_DATABASE` 优先于兼容项 `DATABASE_TYPE`；支持 `postgres`/`pg`、
`sqlserver`/`sql_server` 等别名。所选数据库对应 `*_ENABLED` 必须打开；这些开关允许选择，
不会启动数据库，也不表示每个请求连接全部数据库。普通异步/同步应用 session 使用主数据库。
MySQL root 维护通过 `MYSQL_ROOT_USER`/`MYSQL_ROOT_PASSWORD` 和 `MYSQL_HOST`/`MYSQL_PORT`
连接，不使用普通应用账号；这些字段不是 Docker 镜像 root 账号初始化授权来源。驱动与外部数据库
可用性仍是部署前提。database-only 空卷初始化不会修改已有卷中的账号。

`TESTING=True` 将 MySQL 应用 URL 切到独立测试库（源码默认库名
`aiis_ics_architecture_test`），不是所有数据库引擎的通用沙盒。数据库测试可能建/清该库，必须
显式使用获批隔离目标；静态检查使用 `no_db` 测试。公开模板关闭 TESTING 和业务 mock，旧 Projection runner 已退出组合。
`TZ` 只设置进程时区，不迁移数据库时间戳或数据库服务端时区。

上方全部 18 个 bootstrap 字段仅用于显式 `main.py --maintenance bootstrap-users`，不用于普通
启动/登录或 Alembic。每个角色的 ENABLED 默认关闭；开启时 PASSWORD 必须非空。账号不存在时
按 USERNAME/PASSWORD/NAME/ROLE 创建；已存在时保持，除非 RESET_PASSWORD 为 true。Reset 修改
口令、重新激活账号，仅在原 name/role 为空时补齐，不覆盖已有非空角色/名称。完成预期维护后
应关闭 reset。授权数组不创建账号、不更新口令。维护是需要独立操作授权的数据库写入；其入口
会先执行上方说明的权限配置校验。

过程读取使用 `monitor.read`，设备状态读取使用 `equipment.read`，表计读取使用 `energy.consumption.read`，并分别核对设备或表计范围。部署配置中若还有旧 `monitor` 权限，应在获批维护中审查并移除；本次没有自动添加替代权限。

可配置单价的后继 `6d2e8c4a1b70` 接续 `7cb6e40f3d19`，清退固定三价来源和兼容字段。[模块采用说明](app/energy/README.zh-CN.md) 记录结构变更和目标数据清理的独立条件。

## 公共模块接入

[v1 Python模块合同](app/MODULE_CONTRACT.zh-CN.md)定义依赖、导出、错误和冲突预检。显式d2f4a6b8c0e2在受保护16表后新增42表（回迁fixture共58）；HR保持关闭，import/GET不seed或应用结构。真实MySQL/Docker/运行动作仍分别经过后续gate。

## 完整温控样本试点

历史记录。下列入口、配置和表结构仅对应原实现时点。

[equipment模块](app/equipment/README.zh-CN.md)新增独立async POST/GET /equipment/temperature-samples，逐样本保存完整精确值与投递回执；独立read/ingest权限及唯一空值拒绝设备scope。显式e4f6a8b0c2d4接d2新增两表（BE003 fixture60），原58表回迁子集和旧temperature-control/Projection/前端来源不改。settings.resolve_env_file() -> Path仅公开路径选择，其他私有Settings不开放。数据库/Docker和真实采用仍须具体批准。

### 模块本地温控scope

| key | 用途/类型 | 源码缺省 | 示例值 |
| --- | --- | --- | --- |
| `EQUIPMENT_TEMPERATURE_PILOT_ID` | 新样本API唯一精确业务设备key；空/非法值拒绝所有caller含admin。模块本地BaseSettings，重启采用。 (str) | `''` | `''` |

BE003历史检查点新增后每公开env example共69项；当前分组见下文，原十一组英文标题及保留值/grants 保持。合成文档使用temperature-pilot-01。源码/冻结/Docker dotenv路径沿既有公开helper；process覆盖dotenv、显式注入覆盖process。该key不授予permission、不改旧GET。[独立MySQL入口](tests_mysql/test_equipment_temperature.py)只准备另批可丢弃验证，不使用共享破坏性conftest。


## HTTP映射业务观测

历史记录。下列入口、配置和表结构仅对应原实现时点。

equipment、performance与monitor分别拥有HTTP观测域，每个模块仅接受一个精确且区分大小写的业务设备键：
`EQUIPMENT_MAPPING_INGEST_ID`、`PERFORMANCE_MAPPING_INGEST_ID`、`MONITOR_MAPPING_INGEST_ID`。
空scope拒绝包括admin在内的全部caller，公开示例保持为空。POST须active admin及独立ingest权限，GET用对应read权限；
`equipment-mapping-ingest/read`、`performance-mapping-ingest/read`、`monitor-curve-ingest/read`不互授，不授予旧模块CRUD或页面权限。
BE003温控继续使用独立温控scope与权限。

显式后继`f6a8c0e2b4d6`增加三个模块回执、一个生产观察水位及七个业务表的nullable HTTP键，完整fixture为64表。
旧行设备键保持NULL，既有行值、整秒时间及数值默认保留，不回填身份、不清理、seed或自动DDL。
两个equipment时间列的服务器默认从`now()`改为匹配`DATETIME(3)`的`CURRENT_TIMESTAMP(3)`，未来省略timestamp的插入可能产生毫秒；
downgrade仅在可无损恢复后还原秒默认。卷/zone精确键使用完整`VARBINARY(200)`比较。
原五条迁移及sync Services保留。数据库采用、可丢弃MySQL与浏览器运行证明仍需另行具体批准；源码检查不代表运行采用。
downgrade遇到HTTP数据、旧非空指标的NULL或不能无损恢复的非零毫秒即拒绝；业务回退保留全部已接收数据并选择旧来源。

HTTP采用带时区的UTC毫秒来源时间、严格camelCase JSON和稳定sampleId。省略观测保存NULL，显式null拒绝。
Numeric保持声明的小数位；FLOAT采用有界binary32规范化，相对误差≤1e-6、绝对误差≤max(1e-6,abs(input)×1e-6)，非零下溢拒绝。
回执与业务同事务提交，仅命名unique竞争有界恢复；提交未知返回可重试失败，客户端保持同sampleId。不伪造PLC来源。


## 匿名业务集成源码

历史记录。下列入口、配置和表结构仅对应原实现时点。

以下为已退役八路入口的历史说明。[ARCH-BE-010 r2](../../plans/ARCH-BE-010-anonymous-business-integration/spec.md)曾把八路typed匿名POST接入owner本地async Service/CRUD及既有业务表。[闭合provider](../../contracts/published/http-api/business-integration-v1/README.zh-CN.md)定义严格JSON number、typed成功/错误壳、双摘要、存在集合/单位与永久最小回执。旧 JWT/admin/permission/scope 及 owner 本地业务时间边界保留。producer/source只是准入声明，不是身份认证。

三个开关默认关闭、设备/producer列表默认空、storage profile默认unadopted。默认旧入口直接使用原时间路径，不读取凭据或探库；新入口通过scope后仍在数据库依赖前503。shanghai-v1同时要求显式外部adopted凭据及每事务匹配UUID/schema/revision/时钟。未知profile、unadopted残留非空路径、缺失/非法凭据、错目标均拒绝写入，单改profile不能就绪。

| Key | 用途/类型 | 源码默认 | 公开example |
| --- | --- | --- | --- |
| EQUIPMENT_INTEGRATION_ADOPTION_FILE | equipment业务时间凭据的外部绝对路径；空表示未采用。str | 空 | `""` |
| PERFORMANCE_INTEGRATION_ADOPTION_FILE | 生产/过程采用凭据外部绝对路径，包含人工时间basis。str | 空 | `""` |
| MONITOR_INTEGRATION_ADOPTION_FILE | 业务曲线采用凭据外部绝对路径，与 v2 事实独立。str | 空 | `""` |

固定兼容面为13张旧表41个日历时间列；aware保留同瞬间，naive需要明确有限basis证据。DATE/耗时、旧UTC wire/摘要/JSON结果和人工0优先级保持。四张新表仅使用显式上海DATETIME(3)，无自动UTC默认。唯一迁移源码链为f6→BE009 0a2c4e6f8b10（71应用表）→BE010 1b3d5f7a9c20（75）。源码不等于真实库已迁移/采用；非空新表禁止破坏性downgrade。

[有限只读工具](scripts/business_time_adoption/README.zh-CN.md)仅输出candidate。真实历史调查/转换、writer隔离、备份/回退、目标采用、数据库/Docker/B和部署仍须具体批准；unknown或无法按来源判定的混合历史继续阻止G-T解除。本源码状态不证明真实目标已保存业务行。

## PLC 事实 v2 与清退

[plc_facts](app/plc_facts/README.zh-CN.md)默认启用。普通样本 POST 和五个 GET 免 Bearer。上报先登记来源。消费者绑定目标另须服务 Bearer、两个租约头、X-Consumer-Id 和 X-Delivery-Id。v1 provider 合同只作为固定旧源码的历史工件保留。

`3d5f7a9c1e23` 接续 `2c4e6a8b0d12`，只允许前向迁移。在线 MySQL 迁移要求显式提供并精确核对 `ACQ_RETIREMENT_EXPECTED_SERVER_UUID` 与 `ACQ_RETIREMENT_EXPECTED_SCHEMA`，核实完整表清单、九张 InnoDB 空表和无可见依赖；同连接有界获取九表写锁，再复核并清退。完整依赖可见性、独占维护窗口和恢复材料必须外部预检，迁移本身无法证明。部分或不确定 DDL 状态按[获批任务](../../plans/ARCH-ACQ-002-legacy-projection-retirement/spec.md)的恢复流程处理；仅登记 revision 的受控重跑须有已确认的证据和未变的保留数据对账。源码变更不代表数据库已迁移或采用。

后继 `4e6a8b0d2f14` 为两张事实表改名并扩展可空历史元数据；目标、维护窗口、分阶段恢复及来源采用按 [ARCH-ACQ-003 r2](../../plans/ARCH-ACQ-003-acquisition-data-optional-filters/spec.md) 执行。

## 设备、过程与能耗的当前入口

当前设备、过程和能耗由 `equipment_observation` 注册，分别使用 `equipment_main`、`monitor_main` 和 `energy_consumption_main`。旧 collector 状态、常规旧设备／过程／能耗路由和 r8 归档查询已退出源码。真实目标采用状态由任务记录维护。 [清退规格](../../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

**旧机器接口已退役。** 停止原有投递，核清未确认回执，分别登记观测与能耗来源，刷新 SMA 或第三方目录，按新合同重新组包。旧事件不自动转换，不要跨合同重放。保留已有数据和回执。 [登记观测](../../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md) · [登记能耗](../../contracts/published/http-api/energy-registered-ingest/README.zh-CN.md)

设备和过程共用 `observation_metric_*` 配置表，写入回执保存到 `observation_ingest_receipts`。表计样本独立使用 `energy_ingest_receipts`。迁移保留原 ID 和重试结果。

## 通用任务流程 v2 候选

[计划与实绩 v2 候选](../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)按当前字段定义处理部分更新，计划支持普通分页查询。有效的自动实绩请求在存在同号计划时同事务回写。计划、实绩和任务模块分别维护业务入口与字段配置。r1 下发和动作数据可供历史对账，[v1 合同](../../contracts/published/http-api/generic-task-workflow-v1/README.zh-CN.md)继续作为历史调用依据。

仅向前的后继候选 `ae20b4d6f831` 接续 `9d1f3a5c7e20`。执行前须精确识别目标，并核实历史、依赖与时区证据。它补录字段配置使用证据并调整任务约束。MySQL DDL 可能分段提交，操作前按[任务切换提案](../../plans/ARCH-TASK-001-generic-plan-performance/tasks.md)取得相应授权。业务时间采用仍要求 profile 和真实目标匹配，并具备有效证据。

通用任务集成依赖项目可信网络边界。r1 任务集成 profile、下发与来源登记属历史流程。网页入口仍要求登录及角色授予，字段设置仅管理员可写入。

## 任务质量结果

质量模块将结构化结果保存在 `quality_main`，本地字段定义保存在 `quality_field_config`。显式 Alembic 后继修订 `f0a2b4c6d8e1` 引入两表。Web 前端通过私有质量 API 人工新增和编辑，获准接入的程序通过可信网络公共 API 上报和查询。现场程序负责解析报告。详见[质量结果 HTTP 合同](../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)。

当前源码已退役旧卷号检验和缺陷接口，旧检验表、缺陷表及其中的数据继续保留。SPC 接口沿用现有行为。部署前须核对外部接口调用方及其访问旧检验数据的需求。

## 排班管理

独立[排班管理](app/scheduling/README.zh-CN.md)由 manifest 默认启用。旧辅助排班保留迁移和兼容路径。

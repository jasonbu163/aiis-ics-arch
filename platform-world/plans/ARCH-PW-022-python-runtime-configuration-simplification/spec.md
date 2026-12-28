Task ID: ARCH-PW-022
Revision: r5
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r5，PM → Development，仅交接既有证据，待独立复核与终验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 后端统一业务库配置与运行校验
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018, ARCH-PW-020, ARCH-PW-021, ARCH-BE-015, ARCH-PW-026 r1

# Python 后端配置与运行校验简化

<a id="r5-review"></a>

## ARCH-PW-022 r5 已批准范围 · 复用 Mac 四页对照证据

**2026-12-28（上海时间），Human Owner 已批准 r5 范围，尚未终验。** 批准前规格 SHA-256 为 `5b095413de036f44667ebdcd7b2455d8b6130b89e8b1863a4490c1991eb547ac`。

> 可以，批准 ARCH-PW-022 r5，按上述方案完成验收收尾。复用现有验证证据，不重复补测，终验后把相关的 Dev Compose 和临时资源一起清理干净，不要影响原来的数据库。

r5 只改 AC07 的 C 组验收路径，其余要求和风险沿用 [r4](#r4-review)。保留 r4 的[开发交接](tasks.md)和[独立验证](checklist.md)历史，r4 结论仍为 `qa_blocked`。

**唯一变更。** Mac Docker Desktop 手工 Python + TS Prod 保留原两层 Compose，后端经 `host.docker.internal:3307` 访问与源码 B（`127.0.0.1:3307`）相同的已登记 database-only bind 库。原 `mysql:3306` 直连遭 MySQL 1130 拒绝（B-R4-QA1-001），r5 不再要求该路径，仍未证明直连可用。

| 验收项 | 采信的既有证据与限制 |
| --- | --- |
| AC01–06 | 沿用 022 QA1–QA3，含 QA2 关闭的 1130 日志分类问题。保留扩大回归的 6 项基线失败及跳过记录。 |
| AC07 A | 采信原 Dev 四页、上报、匿名拒绝和重启读回。仅限原演练，不覆盖 PW-023 后的 Dev 生成流程。 |
| AC07 B/C | 采信 [PW-026 r1 已验收记录](../ARCH-PW-026-mac-prod-database-only/checklist.md)和 022 QA3。两端独立登录，只读核对过程监控、设备状态、能耗统计、采集数据，同筛选、同上海时间窗共 127 份匹配。沿用代表值、能耗集合比对及未做全库写审计等限制。 |

**批准后仅交接证据。** Development 在 `tasks.md` 对应各项证据，交 fresh-context Verification 在 `checklist.md` 独立复核，再交 Human Owner 终验。按 `project-governance` 和 `docker-project-ops` 核对记录。各轮候选分列，不合记为同版 12/12。缺证退回 PM，不补测、不重跑，不改代码、配置、数据库、授权或部署。

**终验后收尾。** 协调者确认交付已整合、证据已持久化，逐项核实归属及无其他依赖后，按 r4 原授权定向清退并复核 022 的 A 组 Dev Compose 项目 `pw32a0f8d0d457db` 及专属 bind、旧 C 镜像标签 `pw022mac40f45cbd-backend:r4` 和 `.local/ARCH-PW-022/` 内专属材料。保护其他会话的 Dev、B/C 共库、原挂载与卷、外部网络及共享资源。

---

<a id="r4-review"></a>

## r4 已批准范围 · Dev 自带库，源码与 Prod 共用已迁移的 bind 库

**Human Owner 已批准 r4 实施及完成后的一轮 Mac 演练。** 批准前规格 SHA256 为 `d5a5e92100c11013b075c8d5e29877a4f49bfccdb8aaf910ae51551ccb89024c`。本次会话原话如下。

> 可以，批准 ARCH-PW-022 r4，按这个方案开发，部署相关同步调整。完成后在 Mac 上跑一轮这三组验证。只有 Dev 可以写测试数据，源码和 Prod 共用现有的 database-only，只读验证，需要我登录的时候通知我。

**交给 Development。** 仅 A 可写测试数据。B/C 只读验证，禁止业务写入或调整授权。需要登录时通知 Human Owner 并等待登录完成。此处仅登记范围批准，未记录实施、运行或验收结果。

**仅本节有效。** P0、P1 与 Python 配套部署一起整改。纠正 r3 把接入已有库当作新装的错误。**三套应用串行运行，只新增 A 的测试库。B 和 C 连接同一 MySQL 实例、同一业务库、同一份现有数据。**

| Mac 顺序 | 应用入口 | 数据库与允许的验证 |
| --- | --- | --- |
| A · Python + TS Dev | 在隔离副本运行 `node dev.mjs create python-ts --storage bind`，使用内置 Python Dev、TS Vite 和配套 MySQL | 新专属 bind，核存储登记、数据库不发布端口及 Web 代理。仅此组初始化、写合成样本、经真实 API 上报并读回，停启后复核。 |
| B · 源码 + database-only | 宿主机 `uv run run.py` 与 TS `pnpm dev` | 经 `127.0.0.1:3307` 访问已登记的 `aiis-ics-arch-database-only-bind`，只读核现有业务样本。停 B 应用后才开 C，保留此库。 |
| C · Prod + database-only | 只部署 Python 生产镜像、TS `pnpm build` 的 dist 与 Nginx。用 [Prod Compose](../../deployment/python-typescript/docker-compose.prod.yml) 叠加[应用网络配置](../../deployment/docker-compose.app-private.yml)，仅发布回环 Web 端口 | `PW_DB_NETWORK` 指向 B 所用实例的既有外部网络，仅后端接入并经 `mysql:3306` 连接。重新登录，比对 B 的同一样本。外部网络不保证 Docker `internal` 隔离。`PW_PRIVATE_VOLUME` 只挂私有配置，不存 MySQL 数据。 |

### 1. Python 日常配置与业务规则

MySQL 源码示例仅 18 项，以下均为示意。每个目标只配一次五项连接参数。部署可按拓扑生成地址和端口，B/C 复用已核准的库名与凭据，不复制整份真实 `.env`，不向 TS 传秘密。PostgreSQL、SQLite、MSSQL 保留原选择和连接能力，驱动及按需示例归后端双语 README，不新增必填项，不承诺各业务模块跨库可用。

```dotenv
APP_NAME="AIIS"
APP_VERSION="1.0.0"
API_V1_PREFIX=/api/v1
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
DEBUG=false
TZ=Asia/Shanghai

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=app_user
MYSQL_PASSWORD=<应用账号密码>
MYSQL_DATABASE=app_db

JWT_SECRET_KEY=<独立随机密钥>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=120
REFRESH_TOKEN_EXPIRE_DAYS=7

SUPERVISOR_API_PERMISSIONS_JSON='[]'
OPERATOR_API_PERMISSIONS_JSON='[]'
```

**P0 · 所有入口同一主库**

- 排班、采集、设备与过程观测（含能耗）默认启用，现有 manifest 唯一决定装配。保留禁用的示例和预留模块。移除 `SCHEDULING_ADOPTED`、`PLC_FACTS_V2_ENABLED`、`OBSERVATION_ENABLED`。TS 菜单仍独立受 `VITE_SCHEDULING_ADOPTED` 控制，不再与 Python 比对。
- 源码、容器、生产和打包不按地址、目录、冻结状态或 DEBUG 特判业务访问。保留测试库隔离、配置路径、热更新和日志差异。业务同步与异步引擎共用主配置，取消 root 必填和 root 引擎，兼容空属性。启动不建表、迁移、提权或补账号。
- 登录查询、管理、人工写、来源登记和接管、匿名采集浏览、PLC v2/v3 能力与上报、任务证据、消费和投递、观测及能耗登记上报、发现与公开读取（含别名和按任务号路径）统一用主连接。运行时不要求或采信 `PW_TARGET_JSON`、`PLC_FACTS_V2_PROFILE_FILE`、UUID、别名、重复库名或全库版本。不按请求选库或换库重试。
- 显式观测档案优先于 `OBSERVATION_SCOPES_JSON`，仅取业务范围与规则。未配或留空不授予旧权限，仍读库内登记和表计角色。非法、冲突、不可读时拒绝受影响操作。登录、角色、范围、来源及代次、业务 `target`、指标与槽位、时间、凭据、租约、投递身份、幂等、锁和事务始终按原合同执行，不增开关。

**P1 · 权限与请求**

- 取消 `API_PERMISSION_MODE` 选项，固定按两个动作数组校验，空数组不授业务动作。保留管理员边界、同域 write/config 含 read、Operator 子集和禁授动作。注册、会话能力和实际授权一致。旧显式 actions 可读。原版缺省 legacy，升级前逐角色比较旧有效权限与新动作，含过去忽略的键。显式 legacy、旧专用键、混用、非法或未知键拒绝加载并提示迁移，不自动转换。未指明模式时，同名 `scheduling.write/config` 未显式列出 `scheduling.read` 有新增读权歧义，应拒绝并提示确认。旧 actions 去行前须显式列全已有隐含读权，禁止借升级提权。
- 去掉重复身份和版本查询、普通读前逐次表列索引扫描。保留实际依赖与业务约束，不加探针、缓存或迁移链。保留原 HTTP、业务码、响应与健康语义。现有日志区分断连、缺表列、权限或凭据、业务前提及未知异常。无数据正常返回，禁吞错和记录密钥、令牌、完整连接或业务值。

### 2. 配套部署、升级与文件范围

**所有新手填示例、机器模板、生成的应用配置、覆盖、校验、更新与恢复均不再生成或要求上述模式项、三个开关、运行时目标或空档案与范围占位。** 不保留机器 actions 行。保留非空业务规则、专用消费授权和未指定的既有权限，不重置密码。独立建库与维护仍核目标、UUID、版本、root 或迁移主体、TLS、时区、触发器、权限回收、挂载和生命周期。手册分开说明 Mac 接已有 bind 库与另行获批的新库安装。

| 后续限改范围 | 直接依赖 |
| --- | --- |
| `platform-world/backend-python/` | `settings.py`、`run.py`、`main.py`、`database/{engine,__init__}.py`、`core/{registrar,role_permissions,deps}.py`，排班配置/API、观测档案/API/服务、PLC v2_config/API/服务/CRUD 的相关调用，三份环境示例、定向测试与模块双语 README。 |
| `platform-world/deployment/` | [dev.mjs](../../deployment/dev.mjs)、[init-db.mjs](../../deployment/init-db.mjs)、[校验](../../deployment/python-typescript/validate_settings.py)、[Dev Compose](../../deployment/python-typescript/docker-compose.dev.yml)、`windows/{operations,external,build,recover,permissions}.mjs` 的 Python 分支，移除旧行替换、强检和覆盖。核[基础模板](../../deployment/docker-compose.database-only.yml)及相关叠加、示例、调用，分离新库专用 db.env 与后端 .env，兼容旧站原启动方式，缺 root 不触发新建。定向覆盖 dev、windows/checks、verify_empty_mysql 和 test_rehearse_storage 测试。 |
| 配对文档 | 部署、权限、存储、Python + TS、Windows/Linux、独立交付及 PW 后端配置、开发、运维、排班、首次使用与根采集指南中直接受影响的中英章节。仅结构变化时同步对应 CODE_INDEX 条目。 |

**升级前必须核对。** 旧 false、缺省或无目标绑定曾挡住的排班免凭据写、采集浏览和上报、公开观测及能耗读取可能变得可达。启动日志和升级说明须提示变化，列全路径与方法。用既有网关或网络限制来源，或禁用相应 manifest。无法隔离不得换版。主连接配错会让自动和人工写入落错库，须停写核目标、最小权限、时区、结构和来源，再先读后写。回退先停写对账，恢复匹配的应用、部署脚本、权限、配置和绑定，复核后再开放。结果未知禁止补写或直接切库。不改前端业务、C#、AW、公开合同、业务计算、存储格式、迁移链和真实配置。

### 3. 审批一 · 实施与离线验收

使用锁定环境、合成输入、进程内 FastAPI、模拟会话与模拟部署命令。核响应、SQL、事务、权限和脱敏日志。此批准不含运行 Docker、真实服务或访问实库。

| 编号 | 通过条件 |
| --- | --- |
| AC01 | 18 项可启动各模拟入口，无 root 引擎，回环与非回环一致。关闭 manifest 后对应路由与能力消失，测试库隔离，其他数据库配置可解析。 |
| AC02 | 无目标、旧 UUID 或同名换实例下，四类展示、管理列表与详情、观测配置、表计、来源、排班人工操作均用主库，成功提交一次、失败回滚。抽查计划、实绩、质量、维保、能源单价原行为。 |
| AC03 | 无绑定时同进程验证登录、匿名浏览、公开观测与能耗含别名、发现、上报、任务证据、消费及投递。错来源、代次、业务目标、凭据、越权和失效租约仍拒绝，重复投递无重复写。显式导入、迁移与维护错库或错版本仍拒绝。 |
| AC04 | 缺省动作与合法旧 actions 等效，核角色上限、撤权、歧义拒绝、401/403、显式范围及坏档案，迁移前后实际权限无扩大。 |
| AC05 | 连续请求不做重复探测，无关迁移不阻断。分别模拟断连、缺表列、缺记录、空结果和权限错误。范围外模块只核原有错误。 |
| AC06 | 核新旧模板、生成与覆盖、启动、重建、升级、权限更新及恢复后的有效值。缺省与显式空数组分开验证，旧机密保留。核旧裸模板、叠加、C# 共用入口、匿名隔离清单、版本配套提示、文档链接与回退。 |

### 4. 审批二 · Mac 演练与 AC07

**实施完成后按批准范围执行一轮 A → B → C。** 仅本机，任一时刻只运行一套候选应用。批准项包括所需依赖和镜像拉取、构建、回环端口、任务资源启停及定向清退。固定路径入口用 `.local/ARCH-PW-022/` 隔离快照，核正式候选、锁文件、构建上下文和入口一致。登记资源与初态，保护用户服务、原 runtime 与真实配置。冲突不占用、不停用户服务。

- **A 另列写入授权。** 仅新 Dev 实例沿用原关闭 binlog 设置，按原入口初始化空库、Alembic、账号及授权回收、管理员登录、配置与合成数据写入。分域准备来源、指标槽位、表计、曲线组和样本。真实 API 合成上报一次，按业务键读回值和时间，核未登录或越权被拒。无需连接 PLC、DAA 或外部系统。
- **B/C 限定授权。** 先核管理登记、挂载、网络与目标一致。按 PW-018 精确来源分别验证宿主和生产容器的连接及权限，不能假定容器可连。失败即记录阻塞，改授权另批，不开通配。只允许核准的 admin 登录、必要会话副作用及业务只读浏览。启动前核后台写入、定时清理和令牌黑名单变更，无法限定则暂停。不得造数、上报或修改业务数据。共库如需启停仅在明确授权后用原 database-only 管理器恢复原状态，原在运行则保持运行。禁用 create、rebuild、prepare/init、迁移、bootstrap、触发器修改、改登记、再挂数据目录、另起 MySQL 或动回退卷。
- **AC07 共 12 项。** 关闭 mock 和演示登录，每组用独立浏览器会话真实登录 admin，逐页核[四页](../ARCH-PW-021-python-ts-single-target-verification/spec.md)首轮必要请求、业务响应与可见值。过程监控核上下文与历史曲线，设备状态核任务与最新卡片，能耗统计核表计、指标、曲线组、样本、汇总与图表，采集数据核选项及实时行。B/C 用相同筛选、时间窗及已知样本比对。缺样本标未覆盖，空态或 HTTP 200 不算通过。仅留脱敏证据。另记 A 上报、读回、拒绝及重启结果。
- **失败与收尾。** 每组停回自建应用并核端口再继续。异常隔离，越界或结果未知立即停止并对账。交接登记保留资源、原因和清理条件。终验后按授权仅清退 A 专属库和各组任务自有应用、容器、网络、配置卷、镜像标签、快照与私有文件并复核。绝不清理 B/C 共库、数据目录、原卷、外部网络或其他用户资源，不全局清理。

Development 接收已批准的 r4，按 `project-governance`、`backend-arch`、`backend-packaging`、`docker-project-ops`、`project-tooling` 与浏览器验证规范按需执行。交接后独立 fresh-context Verification 复核候选与证据，不重复现场操作。Human Owner 最终验收。Mac 结果仅限上述组合，不证明新装 Prod、Windows/Linux 或现场生产通过。

---

## 历史稿 · r1 至 r3 均未批准，以下全部由 r4 替代

<a id="r3-review"></a>

## r3 审阅稿 · Python 运行与部署统一，Mac 验证三种用法

**只送审，未批准实施或演练。** 建议一次整改 Python 后端及配套部署，再在同一台 Mac 上串行验证 Dev、源码加独立库、生产形态加独立库。**实施和演练分别批准**，只批准实施时止于离线检查。

沿用[下方 r2](#r2-review) 第 1–3 节（含 18 项日常配置）、第 4 节换库及公开接口风险、第 5 节 AC01–05 和 Python 文件范围。**撤销 r2 机器模板保留模式行的例外**。部署修改、演练授权、验收与交接以下文为准。其余 r2 限制保留，r1 仅供追溯。

### 1. 实施范围 · P0 和 P1 同步交付

日常手填示例、Python 机器模板、生成的 `app.env`、Compose 覆盖、校验、更新和恢复流程，均不再写入或要求 `API_PERMISSION_MODE`、`PW_TARGET_JSON`、`PLC_FACTS_V2_PROFILE_FILE`、`SCHEDULING_ADOPTED`、`PLC_FACTS_V2_ENABLED`、`OBSERVATION_ENABLED`。不生成空观测范围占位。保留显式业务范围、专用消费凭据与两组权限数组。自动上报与查询共用主连接。部署仍可生成端口、网络、服务名和独立的数据库运维参数，不让用户重复填写业务连接。

| 追加文件范围（相对 `platform-world/deployment/`） | 拟调整内容 |
| --- | --- |
| [init-db.mjs](../../deployment/init-db.mjs)、[dev.mjs](../../deployment/dev.mjs)、[校验脚本](../../deployment/python-typescript/validate_settings.py)、[Dev Compose](../../deployment/python-typescript/docker-compose.dev.yml) | 去掉对旧行替换、必填值和 Python 排班覆盖的依赖。新建、重启、重建、切换时核有效动作权限及必要参数。保留旧站身份、TLS、账号、持久化挂载与数据库生命周期校验。 |
| `windows/{operations,external,build,recover,permissions}.mjs` 中直接受影响的 Python 分支 | 同步新装、外置库配置、选项白名单、权限更新及恢复。保留旧显式 actions 输入，依 r2 拒绝错误或歧义授权。旧机密、未指定授权及回退材料不得被重置。共用逻辑不得改变 C# 模块选项和校验。 |
| [database-only 基础模板](../../deployment/docker-compose.database-only.yml)及直接受影响的覆盖、调用和示例 | 旧裸模板从后端 `.env` 取初始化参数。明确分离新库专用 db.env 与精简应用配置，兼容已建站点的原启动方式，不把缺 root 当作新建信号。托管 bind 和私网叠加后不得读取或传入正式应用秘密。保留空库、目标 UUID、版本、时区、迁移主体、触发器、授权回收及存储登记核验。 |

同步上述入口的定向测试，含 `dev.test.mjs`、`windows/checks.test.mjs`、`python-typescript/{verify_empty_mysql,test_rehearse_storage}.py`。文档限直接相关的中英配对说明，涵盖部署 README、permissions、storage、Python + TS、Windows、Linux、独立交付及 `platform-world/docs/` 下的后端配置、开发、运维、排班和首次使用指南，以及根 `docs/acquisition-data-guide` 的 Python 说明。按实际引用修改，不重写无关章节。TS 的 `VITE_SCHEDULING_ADOPTED` 仍独立控制菜单，不与已退出的 Python 开关比对。前端业务、C# 实现、AW、共享库迁移链和生产数据不改。

**AC06 · 离线交付。** 在 AC01–05 外，以临时新旧配置核模板、生成、覆盖、升级、权限更新、恢复及共享分支。核最终有效值和鉴权结果，旧显式 actions 省略后权限不变，不能无提示移除歧义或放宽权限。旧配置省略、空数组撤权、已有密钥保留分别验证。对照现有镜像或脚本依赖，混用旧版无法保证安全时提示配套升级。核已撤开关、旧目标不再构成隔离，列出升级前须限定来源和方法的匿名读写。复核旧裸模板及各叠加方式、文档链接与回退步骤。离线使用合成输入和模拟命令，不操作 Docker 或实库。

### 2. 单独申请 · Mac 一轮 A → B → C

**仅在另获演练授权后执行。** 使用同一正式候选，限本机 Docker Desktop 与回环端口。每组新建自己的站点、项目、网络、数据库、账号和样本。固定路径入口在仓库 `.local/ARCH-PW-022/` 下使用隔离源码快照，核对候选、锁文件、构建上下文及启动入口一致。排除真实 `.env`、原 `runtime/`、历史数据及其他任务资源。预核架构、工具、空间、镜像来源、端口和挂载，记录资源 ID 与归属。冲突时改用空闲的任务端口，不停用户服务。

| 组别 | 实际入口与独立性 |
| --- | --- |
| A · Python + TS Dev | 在隔离副本执行 `node dev.mjs create python-ts --storage bind`。使用该入口的内置 MySQL、Python Dev 和 TS Vite 容器，核 bind 登记、MySQL 不发布端口、Web 代理以及原组停启后仍能加载同一数据。 |
| B · 源码 + database-only | `node database-only.mjs create <空闲端口> --storage bind` 新建独立空库。经该项目私网用同候选的一次性维护容器连接 mysql:3306，核准空库后按现有 Alembic 链迁移、建应用账号并初始化管理员。宿主机 `uv run run.py` 和 TS `pnpm dev` 使用隔离配置，Python 经该库回环映射端口连接。不能仅以建库成功代替初始化。 |
| C · Prod + database-only | `node init-db.mjs prepare ts <新站点>`。数据库按 [基础模板](../../deployment/docker-compose.database-only.yml) + [private](../../deployment/docker-compose.database-only.private.yml) 建内部网络和专属命名卷。正式 `init` 核验命名卷，不叠加 bind。构建 Python 生产镜像，核对新实例身份后执行 `node init-db.mjs init ts <新站点> <已核准 UUID>`。TS 经 `pnpm build` 生成正式 dist。以 [Prod Compose](../../deployment/python-typescript/docker-compose.prod.yml) + [应用私网](../../deployment/docker-compose.app-private.yml) 运行生产后端和 Nginx，仅发布回环 Web 端口。核镜像、静态文件、代理、私网和卷。 |

**授权清单。** 演练须明确允许本轮所需的依赖及镜像拉取、构建、启停、三个专属空库初始化与 Alembic、临时账号及授权回收、管理员登录、合成配置与数据写入、读回和定向清退。另确认仅新隔离实例的触发器条件：A 沿用 Dev 关闭 binlog 的既有设置；B 如开启 binlog，仅在迁移窗口临时启用 `log_bin_trust_function_creators` 并恢复、复核；C 需 DBA 明确批准首次启动前在专属 `db.env` 设置 `PW_TRUST_CREATORS=ON`，该设置随专属实例保留至清退。未获准的操作不执行。禁止修改存量实例，禁止绕过维护准入、迁移或账号回收。

**AC07 · 每组用相同的验收步骤。** 关闭 mock 和演示登录。不接 PLC、DAA 或外部系统。各组独立登记合成来源、指标与槽位、表计和曲线组，按需准备有效时间范围内的最小样本。每组通过真实 API 至少完成一次合成自动上报和按业务键读回，核值、时间和提交结果，另核未登录或越权访问受限接口被拒。不同业务域分别备样，不能假定采集样本自动生成观测或能耗。

浏览器用新库 admin 通过正常菜单逐页查看[原四页](../ARCH-PW-021-python-ts-single-target-verification/spec.md)。过程监控核默认上下文、历史曲线和图形，设备状态核任务、最新值和卡片，能耗统计核表计、指标、曲线组、样本、汇总及可见图表，采集数据核选项、实时列表及匹配行。能耗预置能触发样本与服务端汇总的配置。逐页关联首轮请求、有效业务响应和可见的合成值。仅健康、路由、HTTP 200、空态或缺证均不算通过。分组记录 12 项页面结果、上报读回与拒绝证据。

**失败与收尾。** 每组完成后停回、核端口释放再进下一组。故障记录步骤并隔离，只有确认与后组无关且无资源冲突时才继续。身份不明、越界或写入结果未知立即停写对账，禁止自动补写。验收前保留必要的隔离资源与脱敏证据，交接逐项列明路径、归属、原因和清理条件。终验后按授权定向清退容器、卷、网络、任务镜像标签、私有文件、快照和数据并复核，保护共享缓存、原卷、已迁库及用户服务。禁止全局清理。

### 3. 待审决定

1. **实施批准** 仅覆盖 r3 规定的 Python 和配套部署改动、文档与 AC01–06 离线检查。
2. **Mac 演练批准** 单独覆盖上述授权清单及 AC07，明确触发器前提。可待实施自检完成后再决定。未执行时保留 AC07 待验状态。

按 STD 交 Development，沿用 r2 所列技能，部署及演练按需使用 `docker-project-ops`、`project-tooling` 和浏览器验证规范。交接后 fresh-context Verification 复核候选与证据，不重复环境操作，最终由 Human Owner 验收。全部通过也仅证明 Mac 本机三种组合，不能代替 Windows、Linux 或现场生产验收。

---

<a id="r2-review"></a>

## r2 审阅稿 · 同一主库，固定动作权限

**只审阅，未批准实施。** 本节完整替代下方 r1。P0 和 P1 一起交付。相较 r1，后端 API 自动上报、消费和公开读取也使用主连接，取消运行时 MySQL 身份复核。权限规则常开，用户不再选择模式。保留 PostgreSQL、SQLite、MSSQL 配置能力。

### 1. 日常配置预览

Python 源码使用 MySQL 时，`.env.example` 展示以下 18 项。示例为脱敏占位，非真实连接或可用密钥。两组空数组默认不授予普通业务动作。

```dotenv
APP_NAME="AIIS"
APP_VERSION="1.0.0"
API_V1_PREFIX=/api/v1
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
DEBUG=false
TZ=Asia/Shanghai

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=app_user
MYSQL_PASSWORD=<应用账号密码>
MYSQL_DATABASE=app_db

JWT_SECRET_KEY=<独立随机密钥>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=120
REFRESH_TOKEN_EXPIRE_DAYS=7

SUPERVISOR_API_PERMISSIONS_JSON='[]'
OPERATOR_API_PERMISSIONS_JSON='[]'
```

每个环境仅填一次五项 MySQL 参数。地址、密码与监听值按环境替换。其他数据库的既有选择项、连接字段、驱动要求和按需示例放在后端双语 README，保留原路由能力，不要求 MySQL 用户配置其他库，不承诺每个业务模块跨库可用。测试、日志、账号初始化和专用消费授权等按原用途提供说明，不为精简示例删除功能。

### 2. P0 · 开发与生产同一规则

| 范围 | r2 拟定行为 |
| --- | --- |
| 入口及权限边界 | 源码回环和非回环、生产、Docker、打包使用同一业务逻辑。去除按地址、目录、冻结状态或 DEBUG 区分的数据库准入特例。保留测试库隔离、配置路径、热更新和日志差异。日常启动免填 root，不创建 root 引擎，保留默认空属性供旧脚本读取。保留业务同步、异步引擎，不提权、不自动建表、迁移或初始化账号。 |
| 模块 | 排班、采集、设备与过程观测（含能耗）默认启用，只由现有 manifest 控制。取消 `SCHEDULING_ADOPTED`、`PLC_FACTS_V2_ENABLED`、`OBSERVATION_ENABLED` 的业务判断和样例项。原本禁用的示例及预留模块保持现状。 |
| 业务主库 | 登录查询、管理列表和详情、人工编辑、来源登记与接管、采集浏览、PLC v2/v3 能力及上报、消费与投递、任务证据、观测和能耗登记上报及指标发现、公开读取（含别名、按任务号路径）均走主库。运行时不要求或采信 `PW_TARGET_JSON`、实例 UUID、重复库名、别名或全库 revision，不从请求或旧档案选库，不自动换库重试。 |
| 兼容与授权 | 旧的纯目标配置与 `PLC_FACTS_V2_PROFILE_FILE` 不参与运行。显式观测档案仍优先于 `OBSERVATION_SCOPES_JSON`，仅加载其中的业务范围与规则。均未设或留空则无旧授权，照常读取库内登记来源及表计角色。显式范围非法、冲突或档案不可读时拒绝受影响操作，不回退为全量。 |
| 始终执行的校验 | 保留登录、角色和数据范围、来源登记与代次、业务 `target`（如 latest/history）、指标与槽位、时间和有效期、消费凭据、租约与投递身份、唯一性、幂等、锁及事务。无新增开关。机器凭据仍按使用场景提供，缺失不得放行。只有显式迁移、来源导入、维护工具按原要求核独立目标及精确版本，不借用业务入口绕过。 |

### 3. P1 · 固定权限与简化查询

- **权限只执行动作规则。** [现有配置](../../backend-python/settings.py)缺省 legacy。新版缺省即按动作键校验两个数组，注册、会话能力和逐请求授权一致。保留管理员边界、同域 write/config 含 read、Operator 子集及禁授动作。旧显式 `API_PERMISSION_MODE=actions` 兼容读取，不提供切换功能。旧显式 legacy、旧专用键、混用或非法输入须明确提示迁移并拒绝加载错误策略，禁用自动映射或回退。
- **旧授权先比较再替换。** 按角色对照旧有效权限和拟用动作，核清原先忽略的键。旧配置缺省模式也按旧规则核对。同名 `scheduling.write`、`scheduling.config` 过去不隐含读。省略模式时出现这些同名键且该角色未明确列出 `scheduling.read`，拒绝歧义配置并提示确认。未批准新增读取权限时不得直接迁移这组授权。新示例不含模式项。
- **精简请求。** 取消运行时重复查询实例、库名和全库版本，移除普通请求逐次扫描表、列、索引的预检。保留操作实际依赖的就绪状态与业务约束，结构核对归安装、升级和显式维护。不加缓存、探针或新迁移链。
- **排障。** 不改原 HTTP、业务码、健康接口与响应结构。在现有日志区分连接失败、缺表列、范围或凭据错误、业务前提缺失及未知异常。无数据按原合同返回，禁止吞错或输出密钥、令牌、完整连接和业务值。

### 4. 采用风险与回退

**换库风险。** 连接配错或同名换实例后，人工和自动写入都可能落错库。使用仅授权目标库的应用账号，换库前停写并独立核实目标、时区、结构和来源登记。切换后先核只读结果，再按授权恢复写入。回退先停写并对账，恢复配套旧版本、权限、旧绑定及配置后重启复核，未知结果不得重发或直接切回旧库。

**免凭据接口。** 旧开关关闭、缺省或没有目标绑定的部署，升级后可能开放排班写入、采集查询与上报、公开观测和能耗读取等入口。保留原认证合同。升级说明及启动日志应明确旧限制已退出。升级前列出新增可达路径与方法，按现有网关、网络限制可信调用方，或禁用不采用的模块。无法隔离时不得直接换版。

**部署兼容。** [init-db.mjs](../../deployment/init-db.mjs) 替换 `.env.docker.prod.example` 中的模式行，[dev.mjs](../../deployment/dev.mjs) 直接检查生成的 `app.env`。只在此机器模板及生成结果保留固定 `API_PERMISSION_MODE=actions` 兼容行，标明无需填写、不能切换，保留脚本所需的其他固定字段。兼容[校验脚本](../../deployment/python-typescript/validate_settings.py)读取 actions 和 root 空属性。[Compose](../../deployment/python-typescript/docker-compose.dev.yml) 与 [Windows 构建](../../deployment/windows/build.mjs) 仍可能传入旧开关或校对前端选项，旧值不恢复后端开关。前端菜单与部署脚本另属范围。

### 5. r2 验收与交付范围

批准后用项目 uv 锁定环境、合成配置、进程内 FastAPI 请求和模拟数据库会话验证。核响应内容、SQL、事务及脱敏日志。不得把离线验证写成实际部署或实库通过。

| 编号 | 通过条件 |
| --- | --- |
| AC01 | 仅用 18 项配置，模拟各入口及换实例，三模块访问规则一致。无 root 引擎，禁用 manifest 后路由及能力消失，测试库隔离。核其他数据库配置解析、双语说明和机器模板生成所需字段。 |
| AC02 | 无目标配置、残留旧 UUID 或库名时，四组展示、管理列表和详情、观测配置、表计编辑、来源登记、排班人工操作均按权限使用主库。核合法提交一次、失败回滚。计划、实绩、质量、维保、能源单价抽查原行为。 |
| AC03 | 同一进程依次核登录查询、免凭据采集浏览、公开观测与能耗读取含别名、发现、自动上报、任务证据、消费与投递。缺数据库绑定仍可按原业务规则成功。错误来源、代次、业务 target、越权、缺凭据或失效租约仍拒绝，重复投递不重复写。维护错库或版本不符仍拒绝。核升级隔离清单。 |
| AC04 | 核缺省动作模式与旧显式 actions 等效，空数组、角色上限、禁用模块、401/403、显式范围及损坏档案。旧模式、旧键、同名排班歧义和未知键不静默提权。核迁移前后能力与实际授权一致。 |
| AC05 | 连续请求无身份、全库版本及普通读前元数据扫描，无关迁移不阻断业务。模拟断连、缺表列、缺记录、空结果和权限错误。计划、质量等范围外模块仅核原有业务错误。 |

后续仅限 `platform-world/backend-python/` 的 `settings.py`、`run.py`、`main.py`、`database/{engine,__init__}.py`、`core/{registrar,role_permissions,deps}.py`，排班配置及 API、观测 profile/API/服务、PLC v2_config/API/服务/CRUD 的上述调用链，定向 `tests/`、三份后端环境示例及后端和上述三模块双语 README。真实结构变化时只同步根 `CODE_INDEX.md` 对应条目。不得更改业务计算、存储格式、公开路径、部署脚本、前端、C#、AW、数据库结构、真实配置或其他任务。禁止真实服务、数据库、设备、Docker、打包、迁移和部署操作。

**等待 Human Owner 审阅 ARCH-PW-022 r2。** 批准后才交 Development 按 `backend-arch`、`project-governance` 及生产入口所需的 `backend-packaging` 实施。若需修改部署脚本、扩大范围或调整公开合同，先回 PM 修订。交接后独立 Verification 验证，再交 Human Owner 终验。

---

<a id="r1-history"></a>

## r1 历史草稿 · 未批准，已由 r2 替代

下文保留原送审内容，不作为当前实施或验收依据。

**仅送审。** 本轮只写规格，尚未批准实施。P0 和 P1 在同一版交付。目标是新装或迁库后，普通业务只配一次 MySQL，开发和生产遵循同一规则。

## 1. 建议 Owner 确认的边界

1. **模块只由 manifest 控制。** 排班、采集、设备与过程观测（含能耗）跟随现有启用的 manifest 默认可用。项目要裁剪时禁用对应 manifest。维持原先明确禁用的示例、预留模块现状。
2. **人工操作与自动写入分开。** 日常查询、后台管理和授权人工编辑共用主库。对已有防错库要求的自动上报、消费和显式维护，保留独立目标校验。它们共用主连接，不另建连接或要求每个模块填写一次 UUID。
3. **升级前必须确认免登录接口的可达范围。** 旧配置关闭或省略开关时，升级可能开放[排班查询及写入](../../backend-python/app/scheduling/api/routes.py)、[采集浏览](../../backend-python/app/plc_facts/api/v2.py)等免凭据接口。启用模块不等于批准对外开放。升级前列出新增可达路径与方法，用现有网络或网关限制可信调用方，不采用的模块可在交付源码中禁用 manifest。若要保留后台又无法隔离公开入口，**不能直接换版**。本次不增加开关、不改认证合同、不执行部署。

## 2. P0 · 一个主库，所有运行入口一致

[PW-020](../ARCH-PW-020-python-database-target-validation/spec.md#r2-review) 只放宽本机回环开发的部分浏览调用。[PW-021](../ARCH-PW-021-python-ts-single-target-verification/checklist.md) 已核三页，能耗缺证，未证明接口故障。当前[观测管理](../../backend-python/app/equipment_observation/api/routes.py)与[采集来源管理](../../backend-python/app/plc_facts/api/source_registry.py)仍可在业务查询前被目标配置拦截。r1 拟按操作用途统一处理。

| 范围 | 拟定行为 |
| --- | --- |
| 连接和入口 | 每个环境仅用 `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_USER`、`MYSQL_PASSWORD`、`MYSQL_DATABASE` 指定业务连接。源码开发、非回环监听、生产、容器和打包入口不按地址、目录、冻结标志或 DEBUG 放宽或收紧业务访问。保留测试库隔离、配置文件位置、热更新及日志差异。JWT 等应用参数仍按原要求填写。 |
| 普通启动 | 取消 `MYSQL_ROOT_USER`、`MYSQL_ROOT_PASSWORD` 必填，保留默认空值兼容现有校验脚本。日常进程不创建 root 引擎、不使用提权回退。保留现有业务同步和异步引擎。启动和普通请求不建表、不迁移、不补账号。 |
| 模块 | 退出 `SCHEDULING_ADOPTED`、`PLC_FACTS_V2_ENABLED`、`OBSERVATION_ENABLED` 的业务判断，移除样例中的重复开关。旧值不再控制路由或返回 503。升级说明和启动日志明确提示免凭据入口变化，旧 false 不能静默当作仍有效的隔离措施。 |
| 业务读写 | 过程曲线、设备卡片、能耗统计、采集实时与历史，以及指标、槽位、来源、表计、曲线组、数据详情和人工维护均按主库操作。包括已授权的来源登记、编辑和接管，保留原角色、范围、代次、锁和冲突检查。不得依赖 `PW_TARGET_JSON`、别名、实例 UUID 或迁移版本。换同名库实例、卷类型或部署入口后，普通业务无需改模块参数。 |
| 公开读取 | 上述简化涵盖登录后的界面查询和现有免凭据采集浏览。`/integration/observations/latest`、`/integration/energy/consumption/{latest,samples,task-usage}` 及其别名、按任务号路径继续执行各自原有绑定要求，保持公开数据范围。 |
| 观测范围 | 无旧档案且 `OBSERVATION_SCOPES_JSON` 未设或为空时，按无旧设备、授权和规则处理，继续加载库内登记来源及表计角色。空范围不授予全量权限。保留显式的非空范围、原合并与冲突规则。非法范围、文件不可读或重复键不得回退为空或扩大可见范围。 |
| 受保护操作 | 对原本要求绑定的 PLC v2/v3 上报及能力探测、采集消费、任务证据、登记观测与能耗上报及其专用发现接口保留严格校验。运行时共享现有 `PW_TARGET_JSON` 中的 `serverUuid` 和 `schema`，兼容旧四字段。显式维护按原完整身份与版本规则。缺失、错误或冲突的生效身份只阻断依赖它的操作，不能自动信任首连实例、换库或复用普通查询结果。其他既有集成合同不扩权、不新增绑定。 |

旧 `OBSERVATION_PROFILE_FILE` 和 `PLC_FACTS_V2_PROFILE_FILE` 仍按模块优先，只供已有配置兼容。普通业务仅消费确需的范围，旧 target 不参与选库或身份判断。范围与目标分别校验，不能从坏档案拼接其他来源。新装无需这两个路径或空 JSON。普通业务不再独立识别误连同名库，部署应使用仅授权目标库的业务账号，切库前核对主连接。

## 3. P1 · 减少重复查询，保留必要约束

- **普通请求。** 移除[采集读前检查](../../backend-python/app/plc_facts/crud/sync_v2_maintenance.py)中的逐请求表、列、索引扫描和额外实例、版本探测，能耗普通查询同样不查 UUID。保留业务必需的时间、有效期、来源、唯一性、权限与事务规则。不能依赖固定全库 Alembic revision，结构核对归安装、升级和显式维护。不新建缓存、常驻探针或迁移链。
- **权限。** 新安装三份示例统一采用 `API_PERMISSION_MODE=actions` 和动作键。保留显式 legacy 及旧配置未指定模式时的原解释，本版不强制转换或删除兼容实现。迁移前逐角色比较有效动作，特别检查 write/config 隐含 read 的变化。禁止自动放大权限，保留管理员、操作员限制、会话能力与 401/403 语义。
- **排障。** 保持原 HTTP、业务码和响应结构。在现有日志中按模块和操作区分连接失败、缺表或缺列、缺业务初始记录、范围非法、受保护目标不符及未知故障。无数据返回正常空结果，不吞异常。只记录可确认的原因，不输出密码、令牌、完整连接或业务值。不修改健康接口含义。

## 4. 拟验收标准

批准后用项目 uv 锁定环境、合成配置、进程内 FastAPI 请求和模拟数据库会话做定向回归。对比响应内容、SQL 调用与事务，不能只看 HTTP 200。Development 自检后由独立 Verification 复核同一候选。

| 编号 | 通过条件 |
| --- | --- |
| AC01 | 同一套业务库参数、无 root 和模块附加项，分别模拟回环、非回环、生产、容器与冻结入口。三模块路由和访问规则一致。显式禁用 manifest 后对应路由及能力消失，测试库仍隔离。 |
| AC02 | admin 能查四类展示数据和管理列表、详情，并各选观测配置、能耗表计、采集来源、排班做合法人工操作，核提交一次及失败回滚。对比不带目标、遗留旧 UUID、同名换实例，结果一致。核计划、实绩、质量、维保和能源单价代表读取不受影响。 |
| AC03 | 覆盖缺省范围、显式受限范围、坏档案、越权及匿名请求。用合法参数核无绑定时登录查询和免凭据采集浏览可用，公开观测及能耗读取含别名仍拒绝，绑定正确时按原合同返回。核角色迁移前后能力差异、旧 false 与省略开关的公开接口变化，列出采用前隔离清单，至少含排班免凭据 POST 和采集 GET。 |
| AC04 | 同进程先浏览再调用受保护路径，缺目标、错 UUID、同实例错库均在写前拒绝。正确绑定仍校验来源、消费凭据、幂等及必要约束。登记来源不能替代上报授权。精确维护检查保持。 |
| AC05 | 对采集列表、历史、来源和能耗连续请求记录 SQL，普通路径不再查询目标身份、元数据或全库版本。无关迁移不阻断访问。分别模拟断连、缺表列、配置记录缺失、空结果及权限失败，核响应和脱敏日志。涉及计划、质量等范围外模块缺配置记录时，仅核原有业务错误，不改这些模块。 |

## 5. 文件范围、升级与交接

后续拟限 `platform-world/backend-python/` 内下列文件，按实际需要修改。

- `settings.py`、`run.py`、`main.py`、`database/{engine,__init__}.py`、`core/{registrar,role_permissions,deps}.py` 仅限上述入口、配置、权限兼容及诊断。
- `app/scheduling/` 的配置及 API，`app/equipment_observation/` 的 profile、API 及相关服务，`app/plc_facts/` 的 v2_config、API、服务及 CRUD。限上述调用链，不改变业务计算、存储格式或公开路径。
- `tests/` 下对应定向测试，`.env.example`、`.env.docker.dev.example`、`.env.docker.prod.example`，后端与上述三模块的双语 README。若源码结构确有变化，仅同步根 `CODE_INDEX.md` 相应条目。

**部署依赖。** [Compose](../../deployment/python-typescript/docker-compose.dev.yml) 仍可能注入排班 false，[部署校验](../../deployment/python-typescript/validate_settings.py) 读取 root 空属性及 actions，[Windows 构建](../../deployment/windows/build.mjs) 校对前后端开关。保留兼容输入，记录废弃键和外部差异。前端仍有独立菜单开关。r1 不修改上述脚本、前端、C#、AW、数据库结构、权限数据、真实配置或其他任务。不得启动真实服务、Docker、数据库或设备，不打包、不部署、不迁移。离线通过仅代表 Python 代码路径，实机安装和切换另验。

实际升级前保留旧版本及对应配置，核对网络边界、数据库身份、授权和有效角色差异。回退时停写，恢复匹配的旧版本、开关、权限及档案，重启复核。已有写入或结果未知须先对账，不能通过切回旧库撤销。此处不授权实际操作。

**下一步** 由 Human Owner 审阅 ARCH-PW-022 r1，重点确认第 1 节三项取舍。批准精确范围后才交 Development 按 `backend-arch`、`project-governance` 及涉及生产入口时的 `backend-packaging` 实施。超范围或需改变公开合同则退 PM 修订。独立 QA 后交 Human Owner 最终验收。

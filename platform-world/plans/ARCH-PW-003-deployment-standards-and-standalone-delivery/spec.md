Task ID: ARCH-PW-003
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-PW-003 r2，交 Development 实施文档、部署模板和静态验证，交接后进入独立 Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: PW 多环境部署规范与独立现场交付模板
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 7 节
Related Task: ARCH-PW-002、ARCH-DOCKER-002、ARCH-BE-015、ARCH-MAINT-002 至 006
Created: 2026-12-15 Asia/Shanghai
Updated: 2026-12-19 Asia/Shanghai

# PW 多环境部署规范与独立现场交付 · r2 规格

## 1. 目标与本版差异

现场用同一目录约定交付 Vue 构建结果，可选容器 Nginx、原生 Nginx 或 IIS。Python FastAPI 继续通过 Linux 容器运行。部署机仅需对应运行环境、预载镜像、前端产物和现场配置。

r2 沿用 r1 的 `wwwroot/`、独立现场 Compose、外置 MySQL 和原生 Web 模板。新增明确的构建变量与跨客户复用边界、Python 单独部署和端口/HTTPS 方案、实际挂载及模块限制、版本清单、分层更新回退与日志要求。验收区分静态及各目标环境，并以 ARCH-BE-015 正式整合后的匹配版本为最终交付基线。r1 草稿完整保留在文末。

现行仓库内 [prod Compose](../../deployment/python-javascript/docker-compose.prod.yml) 构建 Python 镜像，绑定 `backend-python/.env.docker.prod` 至 `/app/.env`、日志至 `/app/logs`，并读取预构建 `dist/`。其 Python 宿主端口默认 8000。新模板使用不同的项目身份和部署目录，默认仅发布 Web 端口。现行入口和运行环境保持原样。[部署说明](../../deployment/README.zh-CN.md) · [Dockerfile](../../backend-python/Dockerfile) · [容器 Nginx 配置](../../frontend-javascript/nginx.conf)

## 2. 交付要求

### R01 · 前端构建和现场配置

| 实际构建变量 | 交付规则 |
| --- | --- |
| `VITE_API_BASE_URL` | 生产保持相对路径 `/api/v1`，由 Web 层同源代理。换内网后端地址、Web 域名或证书时更新相应服务配置即可。若项目改变浏览器 API 基础地址，重新构建，并独立核对跨域、Cookie 和 HTTPS。 |
| `VITE_SUPERVISOR_PAGE_ACCESS_JSON`、`VITE_OPERATOR_PAGE_ACCESS_JSON` | 按项目启用的非 admin 专属叶子 `pageId` 填写。operator 必须为 supervisor 子集，`[]` 不授权任何页面。复用生产检查 `check:access --mode production`，非法、未知、禁用、admin 专属 ID 和退役的旧变量由现行校验拒绝。页面可见性、后端接口授权、数据范围和操作能力分别验收。 |
| `VITE_SCHEDULING_ADOPTED` | 未采用保持 `false`。现场已有排班采用证据、所需结构和权限均到位，且后端 `SCHEDULING_ADOPTED` 已明确启用后，才以 `true` 重建前端并检查角色实际权限。部署模板不自动采用排班。 |
| `VITE_FRONTEND_MOCK_ENABLED`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED` | 生产明确设为 `false`。mock 会改变请求来源。演示入口只用于 Vite dev，生产构建本身会剔除入口和预填数据。生产验证使用真实 API 和隔离应用账号。 |

构建机使用仓库锁文件和现有 Vite 生产规则，安装与构建均在部署机之外完成。校对最终生效的构建输入，VITE 变量只放公开值。前端源码、构建依赖、API 基础地址、页面授权、排班采用或其他参与构建的项目值变化时重建 `dist/`。纯 Web 代理、站点证书、数据库连线或后端运行配置变化时，若前后端合同和构建输入兼容，可沿用原静态包。不同客户只有在公开构建输入、模块及页面范围、前端版本和后端合同均一致时才共用同一包。现场将 `dist/` 内容复制至 `wwwroot/`，保留 `index.html` 位于根目录。无需引入运行时前端配置系统。[前端部署与变量说明](../../frontend-javascript/README.zh-CN.md)

### R02 · 部署矩阵、Python 单独部署和 HTTPS

| 目标宿主 | 前端 | Python |
| --- | --- | --- |
| Linux 或使用 Linux 容器的 Windows Pro / Enterprise | 容器 Nginx，只读挂载 `wwwroot/` | 同一 Compose 的 Linux 容器，Nginx 通过 `backend:8000` 访问 |
| Linux | 原生 Nginx | 本机或其他获准 Linux 容器宿主 |
| Windows Server | 原生 Nginx 或 IIS，两者分别验证 | 其他获准容器宿主。Windows Server 的项目路径排除 WSL2 和当前 Linux 容器栈 |

独立 `compose.yml` 使用预载的 Python 和 Nginx 镜像，禁用隐式拉取，排除源码 bind、`build`、数据库服务和现有共享资源。保留 Python 容器内部监听 `0.0.0.0:8000`，同栈默认仅发布 Web 端口。提供最小的 `compose.backend-port.yml`，与主 Compose 合用且仅启动 `backend`，供原生前端接入。覆盖文件要求显式填写发布 IP 和端口。同机只绑定回环，跨主机只绑定指定私网接口，并使用防火墙或网络策略限定 Web 代理来源。缺少监听参数、端口冲突或来源不受限时，文档给出发现方式。数据库由 Python 走获准的可达地址、端口和非 root 应用账号。

三种 Web 入口均需提供 SPA 刷新回退、正确的资产 404、`/api/v1/` 同源代理和 `/api/v1/health` 到 Python `/health` 的映射。API 错误保留原语义。复用容器 Nginx 配置，为原生 Nginx 提供一个站点模板，并给出 Linux 与 Windows 的放置及服务管理区别。IIS 文档列明 URL Rewrite、ARR 和代理启用条件，前端更新保护 `web.config`。本版规定 HTTPS 在 Web 服务或获准上游入口终止，由现场负责证书、私钥权限、续期、域名、信任链、转发协议和端口。模板保持证书占位或引用说明。跨主机代理走经批准的受限网络，需跨越不可信网络时必须先确定加密链路。交付清单不得携带私钥或凭据。

### R03 · 外部配置、挂载及缺失诊断

| 类别 | 现状和本版要求 |
| --- | --- |
| Python 必需 | 外部 `backend/.env` 只读挂到 `/app/.env`，沿用生产示例的监听、外置 MySQL、JWT、角色及默认关闭选项。按启动方式确保权限配置齐全。外部 `logs/backend/` 可写，默认 `LOG_DIR=logs` 对应 `/app/logs`。现行 Dockerfile 随镜像复制 `config/`、迁移和必要源码。镜像内建配置不做通用目录覆盖，`data/` 也不加入本任务的 MySQL 挂载。 |
| Web 必需 | 容器只读挂载 `wwwroot/` 和 `nginx/nginx.conf`，保留容器内 `/usr/share/nginx/html/current`。原生站点进程有对应目录读取权。检查宿主机文件与目录类型、服务身份和守护进程实际读取的位置。缺镜像、配置、首页、日志目录不可写或上游不可达时，应有各自的定位步骤。 |
| 按模块选择 | 核对模块开关、实际加载器和允许的容器路径。例行采用配置可包含 `PERFORMANCE_INTEGRATION_ADOPTION_FILE`，启用其适用配置时加载器要求绝对路径和有效采用内容。只在相应能力已批准且已验证时，单独挂载私有文件。迁移或维护命令的证据文件按所属任务管理，平时启动无需挂载。 |
| 容器路径限制 | 现行 `/app` 布局下，任务集成 `TASK_INTEGRATION_PROFILE_FILE`、观测 `OBSERVATION_PROFILE_FILE`、PLC facts `PLC_FACTS_V2_PROFILE_FILE`、采集消费 `ACQ_CONSUMPTION_CREDENTIALS_FILE` 这四个加载器均用源码目录的父层判定仓库范围。从现行 Dockerfile 和加载器可推导 `backend=/app`、边界 `/`，容器内绝对路径可能因此全部被判为仓库内而拒绝。r2 将这些容器功能标为阻塞，保持关闭或留空，不给出可用挂载承诺。解除需另立修复并独立实测。消费凭据另有普通文件、大小和 `st_mode & 0o077 == 0` 检查，运行身份还须实际可读，不能用放宽权限或跳过检查绕过。 |

外部配置在 `wwwroot/`、镜像和源码之外管理。实际 env、凭据、采用证据和备份按服务最小读写权限保护。Compose 插值配置与 Python 运行配置分开。保留宿主路径与容器内绝对路径的映射说明，以合成值展示诊断，日志、命令记录和清单只记录脱敏字段。[生产环境示例](../../backend-python/.env.docker.prod.example) · [任务集成](../../backend-python/app/task/eligibility.py) · [设备观测](../../backend-python/app/equipment_observation/profile.py) · [PLC facts](../../backend-python/app/plc_facts/v2_config.py) · [消费凭据](../../backend-python/app/plc_facts/consumption_config.py) · [实绩采用](../../backend-python/app/performance/integration_config.py)

### R04 · 交付清单、更新和回退

清单至少记录前端构建版本、源码标识和包 SHA-256，公开构建输入摘要，Python/Nginx 镜像名、版本及可核对摘要，镜像归档 SHA-256，目标 OS/CPU 架构，配置模板版本及校验值，适用 API 合同版本或 OpenAPI 快照校验值，Alembic 迁移版本及已验证的结构兼容条件。镜像离线导入后核对平台及镜像标识。迁移 revision 仅用于追溯和显式维护核对，日常启动与请求不得用全库 revision 作可用性门槛。清单支持人工填写和核对。

| 更新内容 | 兼容检查、顺序及回退 |
| --- | --- |
| 仅前端 | 核对 API、角色与模块配置兼容。备份上一完整静态包和站点配置，保留挂载目录本身，新资源先写入，最后更换 `index.html`，暂留旧哈希资源供已打开页面及回退。检查深层路由、登录及版本。常规静态更新无需重启。替换整个绑定目录时按原项目身份重建前端以重新绑定。必要时恢复完整旧包，保护 `web.config`。 |
| 仅后端镜像 | 核对配置、数据库结构、API 与当前前端兼容。保留已验证的旧镜像、清单和配置备份，再按获批窗口替换后端服务。验证健康、鉴权、合同和读写。仅在当前结构及上线后写入仍与旧版本兼容时恢复旧镜像。 |
| 仅配置 | 备份并核对差异及权限，按归属重新载入。绑定 env 原地编辑后重启受影响后端。原子替换绑定文件或修改映射时定向重建对应服务。Web 配置先检查再载入，失败恢复对应配置和绑定。构建变量遵从 R01。 |
| 数据库或联合更新 | 先核对目标身份、迁移兼容性、可恢复备份、写入是否需暂停及新旧组合是否能过渡。若合同和结构允许，先应用获批的兼容结构变更，再验证新后端及角色权限，最后交付前端。不兼容的组合在独立获批的维护窗口同步切换。回退前核对切换后新增写入，保留增量并按批准方案对账或恢复。结构回退、数据恢复、补偿或修复走独立维护决策，禁止用旧备份直接覆盖新数据。 |

### R05 · 日志与日常排障

Python 沿用生产 stdout 和文件的 JSON Lines，`LOG_DIR`、`LOG_MAX_BYTES`、`LOG_BACKUP_COUNT` 继续生效。当前样例大小为 10 MiB，备份数量为 5，适用每个文件 sink。确认运行身份对日志目录可写、运维可读，防止非授权读取。独立 Compose 为容器 stdout 设置有上限的日志轮转，文档列出容量和保留，明确 stdout 与应用文件两份占用。

容器 Nginx 按容器日志处理。原生 Nginx 说明 access/error 目录及所在系统上的轮转、重开日志文件方式。IIS 说明站点日志位置、滚动与保留清理方式。部署方按目标保留期、预估峰值和可用容量设定预算及磁盘告警条件。排障从同次请求时间、站点、Web 代理、容器健康、应用日志和外部数据库连通性逐层定位。日志和示例避免记录 Token、密码、真实配置和请求敏感数据。[Python 日志实现](../../backend-python/common/log.py)

## 3. 并行任务与最终交付基线

[PW PLAN](../../PLAN.zh-CN.md) 和角色文件显示 ARCH-MAINT-002 r1、003 r1、004 r1、005 r4 和 006 r1 均已 `owner_accepted`。005 的旧维保项兼容要求由 006 取代。ARCH-BE-015 r2 的 [Development 记录](../ARCH-BE-015-pw-api-standardization/tasks.md) 目前为 `implementation_in_progress`，在专属隔离目录实施。ARCH-MAINT-007 的文档工作亦在进行。ARCH-PW-002 及 ARCH-DOCKER-002 的既有验收链保持原记录。

获批后可以并行制作模板和执行静态检查。正式交付前核对 ARCH-BE-015 r2 已经整合的正式树、交接、QA 及 Owner 决定，以该正式版本重新锁定前端包、后端镜像、配置样例和 API 合同，不能以隔离开发候选或终验前的旧构建作为最终交付证据。按其最终合同复测 admin、supervisor 和 operator 的页面及动作可见性、`/api/v1/auth/me` 实际能力、直接请求的授权拒绝，以及适用的新旧路径与匿名/机器权限边界。保留 002–006 验收结果，复核已批准的维保接口及 006 退役路径。若新旧授权模式仍属正式支持，两种均须核对。

共享文档和索引仅按批准范围定向追加。在写入前记录已有改动，交接再对照。冲突部分先协调，实质范围改变则回 PM。业务权限、API、迁移及其他任务的实现和索引条目归各自任务。隔离验证使用本任务专属目录、Compose 项目、端口、网络、测试库与合成账号。保持当前服务、历史产物、容器、卷和其他任务资源。

## 4. 拟实施 allowlist

| 路径 | 允许改动 |
| --- | --- |
| `platform-world/deployment/README.md`、`platform-world/deployment/README.zh-CN.md` | 将 r2 部署、交付清单格式、更新和验证流程写入双语指南，保留现有入口、主要锚点和运行说明。 |
| `platform-world/deployment/standalone/python-javascript/compose.yml`、同目录 `compose.backend-port.yml` 和 `.env.example` | 增加离线现场模板、显式 Python 端口发布和安全占位示例。Python 运行 env 复用当前生产示例，交付时单独填写。 |
| `platform-world/deployment/frontend/nginx/nginx-native.conf`、`platform-world/deployment/frontend/iis/web.config` | 增加原生 Web 模板。Docker 继续复用现有 `nginx.conf`。 |
| `CODE_INDEX.md` | 仅追加本任务文件入口，保留并行改动。 |
| 本任务 `tasks.md`、`checklist.md` | 获批后由 Development 与独立 Verification 按各自职责创建。主会话按真实状态定向同步 PW 双语 PLAN 和任务目录中的本任务条目。 |

业务代码、权限配置与公开合同、现有 Dockerfile 和 Compose、真实 env、现用 `dist/` 和开发入口保持原样。排除运行时配置系统、自动发布平台、C# 实施、另案的模块路径修复、Docker 构建/启停、现场操作、迁移与数据库写入。模板开发及验证使用 `docker-project-ops` 核对 Compose、镜像和容器网络，文档按 `project-governance` 维护，Web 前置条件按目标版本官方资料核对。

## 5. 验收分层

| ID | 范围和最低证据 |
| --- | --- |
| AC01 · 静态 | 核对双语矩阵、配置变量、当前挂载及模块阻塞说明、更新回退和清单。用占位输入在 `.local/ARCH-PW-003/` 合成独立目录并静态解析两个 Compose 模式，证明默认仅暴露 Web、显式覆盖可单启 Python、无仓库路径或隐式拉取。解析 IIS XML，核对代理、SPA 顺序和缓存配置。检查配置、文档链接、`git diff --check` 及任务边界。 |
| AC02 · 专属 Docker 实测 | 另批后使用隔离环境验证离线载入及起栈全过程，记录镜像平台、现场清单、无 build/pull、端口限制及缺文件诊断。检查首页、深链、健康、登录、API 错误和资源 404，演练前端免重启更新、回退、日志轮转和宿主重启恢复，验证 R02 同栈及单独 Python。 |
| AC03 · Linux 原生 Nginx | 另批后在目标 Linux 记录系统与 Nginx 版本、配置检查、进程身份、文件读取、原生站点到 Python 的连通、共通场景、恢复和日志。 |
| AC04 · Windows Server 实机 | 另批后原生 Nginx、IIS 分别验证，记录 OS、组件版本、站点权限、证书和远程 Python 代理、共通场景及无人登录主机重启恢复。某一方案通过只覆盖该方案。 |
| AC05 · 正式版本复核与现场验收 | 按第 3 节锁定 BE-015 正式整合后的交付版本，给出同版本权限、API 和维保回归证据。最终目标现场的主机、镜像、配置、TLS、数据库兼容性、更新回退及管理员复验需另批。记录目标版本、时间、环境、脱敏证据、失败项和待决条件，再由 Human Owner 明确验收。 |

r2 范围批准后可实施模板、文档及静态检查。AC02–AC05 的构建、启停和运行操作按环境另批，静态结论不得代替目标验证。独立 Verification 在各自获批范围记录 verdict、待办与可用环境。

## 6. 风险与回退范围

前端和镜像独立版本可能造成接口或权限不一致，按同版清单与 R04 联合验证。未验证的容器挂载能力明确保持关闭。回退仅撤回本任务新增项和文档段落，保护既有部署及并行改动。涉及服务回切、实际发布、清退、数据库恢复或生产写入的动作由 Human Owner 对具体目标另行批准。

## 7. 待确认及审批记录

- 2026-12-15 · PM 提交 r1 草稿，待审阅。
- 2026-12-19 · 按 Human Owner 补充要求提交 r2 草稿，待精确范围批准。本阶段仅修订本文件。
- 2026-12-19 Asia/Shanghai · Human Owner 明确回复「批准 ARCH-PW-003 r2，按 STD 开展实施和独立 QA，先只做文档、部署模板和静态验证，不要影响当前开发任务和运行环境，实际部署另行批准。」
- 后续实测前确认首批 OS/架构、Windows Server 首选托管方式、TLS 终止位置、独立端口与数据库、交付镜像版本及日志保留要求。受路径边界阻塞的可选模块按实际现场需要另排。
- 交 Development 按获批范围实施和自检。`developer_handoff` 后进入 fresh-context Verification，最终验收由 Human Owner 作出。

## 8. r1 草稿历史

<details>
<summary>ARCH-PW-003 r1 原文</summary>

````markdown
Task ID: ARCH-PW-003
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 审阅并明确批准 ARCH-PW-003 r1
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: PW 多环境部署规范与独立现场交付模板
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 6 节
Related Task: ARCH-PW-002、ARCH-DOCKER-002
Created: 2026-12-15 Asia/Shanghai
Updated: 2026-12-15 Asia/Shanghai

# PW 多环境部署规范与独立现场交付 · r1 规格

## 1. 目标与基线

统一 PW JavaScript 的现场交付目录和更新方式。现场维护人员拿到预构建前端后，可用容器 Nginx、原生 Nginx 或 IIS 托管同一份 `dist/`。使用容器的现场可通过预载镜像运行 Python FastAPI，部署主机无需仓库源码和前端构建工具。

现行仓库内生产部署入口 `python-javascript/docker-compose.prod.yml` 从仓库构建 Python 镜像，把宿主机 `frontend-javascript/dist` 只读挂载到 `/usr/share/nginx/html/current`，代理同源 `/api/v1/` 至 `backend:8000`，数据库单独配置。r1 拟新增独立现场模板，保留仓库内入口及现有行为。[部署说明](../../deployment/README.zh-CN.md) · [现行 prod Compose](../../deployment/python-javascript/docker-compose.prod.yml) · [现行 Nginx 配置](../../frontend-javascript/nginx.conf)

ARCH-PW-002 r2 已验收的入口和保卷范围沿用原记录。ARCH-DOCKER-002 r2 仍在 `developer_handoff`，继续走自身的验证链。本任务的交付与验收单独记录。[ARCH-PW-002 验收](../ARCH-PW-002-deployment-guide-container-names/checklist.md) · [ARCH-DOCKER-002 交接](../../../plans/ARCH-DOCKER-002-reusable-deployment/tasks.md)

## 2. 交付要求

### R01 · 部署矩阵与资产交付

| 目标宿主机 | 前端入口 | Python 后端 | 推荐定位 |
| --- | --- | --- | --- |
| Linux 或使用 Linux 容器的 Windows 客户端（Pro / Enterprise） | Nginx 容器 | 同一 Compose 的 Python 容器 | 首选现场模板 |
| Linux | 原生 Nginx | 本机或其他 Linux 容器主机 | 原生 Web 候选 |
| Windows Server | 原生 Nginx 或 IIS | 其他获准的 Linux 容器主机 | 原生 Web 候选，两种方式分别验证 |

Windows Server 的本项目部署路径采用原生 Web 服务，WSL2 及在该 Windows 宿主机部署当前 Linux 容器栈均排除。Windows 原生 Nginx 和 IIS 均提供配置模板与使用条件，现场选型需考虑无人登录开机恢复、异常退出恢复及维护方式。Python 继续使用 Linux 容器。数据库保留外置，通过 Python 自身配置的可达地址、端口和非 root 应用账号接入。C# 只记录未来保持同源 API 和前端产物兼容的方向，实际支持以对应任务为准。

`pnpm build` 继续输出 `dist/`。构建机复用现行依赖锁定、权限配置检查及生产构建规则，维持 `/api/v1` 相对 API 地址，关闭 mock 和演示入口。发布时复制 `dist/` 的内容至现场 `wwwroot/`，使 `index.html` 直接位于根目录。现场 `wwwroot/`、容器内文件路径和源码工作树 `dist/` 分别管理。实际产物、日志、镜像包和真实配置保留在仓库外。

### R02 · 独立现场 Compose

- 现场根目录以 `compose.yml` 为入口，读取 `wwwroot/`、`nginx/nginx.conf`、`backend/.env` 和 `logs/backend/`。挂载源在现场根内，前端资源和配置以只读挂载，后端应用配置仍只读挂至 `/app/.env`。Compose 镜像、对外端口等变量与后端运行配置分开填写。示例仅使用占位值及现行默认关闭选项。
- 复用现行 `nginx.conf` 作为现场 `nginx/nginx.conf`，容器内静态路径及 `backend:8000` 服务寻址沿用现行约定。站点端口可配置，默认仅发布前端端口。独立 Compose 使用专属项目名及其默认命名资源。数据库服务、共享卷、源码 bind、`build` 和隐式拉取镜像均排除。
- 文档说明如何在交付端组装镜像包和静态文件，记录镜像固定版本、目标平台及包校验值。现场使用预载 Nginx 和 Python 镜像，给出离线载入、版本核对、配置检查、启动和回退步骤。镜像或 `wwwroot/index.html` 缺失时须能明确发现原因。建库、迁移及账号初始化仍是按需显式操作，普通服务启动不自动执行这些写入。

### R03 · 原生 Web 配置和更新规则

- 为 Linux / Windows 原生 Nginx 提供一份站点模板及各系统的配置位置、目录和服务管理说明。为 IIS 提供 `web.config` 模板和安装、站点配置说明，列明 URL Rewrite、ARR 与代理启用的前置条件。原生 Web 使用已部署 Python 的可达地址和端口。同机可用获批的回环入口，跨主机由部署方配置获批网络入口，Compose 内的 `backend` 服务名仅供容器网络使用。IIS 的站点配置随部署管理，前端更新时保留 `web.config`。
- 三种方式均需提供首页、Vue 深层路由回退、`/api/v1/` 代理和 `/api/v1/health` 至 Python `/health` 的路径。API 请求或缺失的 `/assets/` 文件须保留各自的结果。`index.html` 避免缓存，带内容哈希的资产可长期缓存。原生模板采用与现行容器配置等效的访问行为，按目标服务器能力配置。
- 更新时保留挂载目录本身，先复制新资源再替换 `index.html`，保留旧哈希资源至约定的回退时点。单纯更新静态文件无需重新打镜像，Web 服务一般无需重启，浏览器刷新后检查目标版本。替换整个 bind 源目录或替换绑定的配置文件时，说明何时重建对应容器以重新绑定。回退到上一版完整前端产物，并保留站点配置与数据库。

## 3. 拟实施范围

| 拟实施路径 | 允许改动 |
| --- | --- |
| `platform-world/deployment/README.md`、`README.zh-CN.md` | 双语新增部署矩阵、组装、安装、更新、回退和验证章节。保留现行命令、链接锚点及适用说明。 |
| `platform-world/deployment/standalone/python-javascript/compose.yml`、`.env.example` | 新增独立现场 Compose 及其镜像和端口配置示例。文档说明打包时复用现有 Python 生产配置示例作为 `backend/.env` 的填写来源。 |
| `platform-world/deployment/frontend/nginx/nginx-native.conf`、`platform-world/deployment/frontend/iis/web.config` | 新增两类原生 Web 配置模板，Docker 托管沿用现有 Nginx 配置。 |
| `CODE_INDEX.md` | 新增本任务交付路径。并行改动保持原样。 |

范围获批后，Development 写本任务 `tasks.md`，fresh-context Verification 写本任务 `checklist.md`。主会话按真实状态同步 PW 双语 PLAN 和任务目录中的本任务条目，先核对并行改动。Development 与 Verification 使用 `docker-project-ops` 核对 Compose、容器网络及离线镜像交付，文档与索引按 `project-governance` 维护。原生 Web 的前置条件按目标版本官方说明核对。

业务代码、Vite 配置、前后端 Dockerfile、现有 Nginx 配置、三份既有 Compose、真实环境、现用 `dist` 和开发启动方式保持原样。发布自动化、真实镜像包交付、C# 发布和运行配置、真实主机部署、服务切换、Docker 构建或启停、数据库写入和迁移排除在 r1 实施批准之外。

## 4. 验收标准

| ID | r1 静态验收 |
| --- | --- |
| AC01 | 检查双语指南的方案矩阵、适用主机、示例路径及前后端边界一致。现行入口和主要章节链接有效。现场文件清单能逐项组装到一个仓库外目录。 |
| AC02 | 在 `.local/ARCH-PW-003/` 的合成独立目录中，用占位配置运行 `docker compose config --quiet`，核对解析结果中的挂载、项目标识、端口、镜像加载策略及服务间地址。现场模板不依赖仓库祖先路径、构建工具或既有容器和卷。 |
| AC03 | 复核两种原生模板的目录、API 代理、健康检查、SPA 回退优先级及缓存规则。对 `web.config` 做 XML 解析检查。原生环境缺席时，记录无法执行的服务器配置检查。 |
| AC04 | 双语文档可按步骤定位缺失镜像或首页，能说明原目录更新、重绑定、前端回退和仅按批准单独初始化数据库的差异。检查目标文件范围、链接和 `git diff --check`，证明此任务未改现有部署入口与业务源码，并保留并行任务的改动。 |

经另批授权后，先在隔离环境验证独立 Compose 离线起栈，再分别验证目标原生 Web。最低证据包括首页、登录和 `/api/v1/auth/me`、健康代理、深层路由刷新、缺失资产与 API 错误、静态文件免重启更新和回退、主机重启恢复。离线验证须确认预载镜像的平台匹配且没有构建或拉取。不同 Web 服务和 OS 分开记录结果，静态验收完成时仍列明挂起的运行验证和现场采用状态。

## 5. 风险、隔离与回退

- 发布不完整会导致新版首页引用缺失的资源。保留上一版完整产物和旧哈希资源，按 R03 顺序发布。前端回退验证首页及登录，保留后端和数据库原状。
- 隔离运行验证需核对端口、Compose 项目及实际数据库目标，使用独立配置、镜像标识、网络和测试库。现有开发端口、常驻容器、共享卷和真实数据保持原样。临时资源放 `.local/ARCH-PW-003/`，登记本任务专属资源及收尾条件。
- Windows 需实机核对 Nginx 进程守护、IIS 模块可用性及服务恢复。Docker Desktop 的启动条件也在目标主机验证，服务的容器重启策略本身不证明无人登录可恢复。
- r1 源码回退仅限本任务新增模板和新增文档段落。实际停机、现场入口回切、镜像及配置回退另行批准。数据库结构和数据回退不随前端回退执行。

## 6. 审批与待确认事项

- 2026-12-15 · Human Owner 要求启动 ARCH-PW-003，由 PM 起草首版规格，现有代码和运行环境保持原样。
- 2026-12-15 · PM 提交 r1 草稿。请审阅本版拟实施的三种 Web 托管方式、独立 Compose 和静态验收范围。Development 与 fresh-context Verification 在精确范围批准后按序交接，最终验收由 Human Owner 作出。
- 后续运行批准时再确认首批目标 OS 和架构、可用测试端口、测试库及 Windows Server 的首选站点。现场采用及 C# 接入均另行安排。

````

</details>

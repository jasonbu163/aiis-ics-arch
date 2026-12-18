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

Task ID: ARCH-BE-021
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-021 r3 A+B。交 Development 按实际源码先 A 后 B，限 §3 隔离验证及清退，待独立复核和终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: JS + C# 同源 Docker 交付及 Windows 共用运行配置
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 终验
Related Task: ARCH-BE-017, ARCH-BE-020, ARCH-BE-025, ARCH-BE-028, ARCH-PW-005, ARCH-PW-006
Updated: 2026-12-23 Asia/Shanghai

## Human Owner 批准记录 · 2026-12-23

总控会话经协调者转达，本任务仅记录其中 ARCH-BE-021 r3 A+B 的批准。

> 好的，那就按你的建议，验收通过 ARCH-REL-002 r1 和 ARCH-PW-003 r2 AC01，批准 ARCH-REL-003 r1 A、ARCH-PW-006 r2 A+B、ARCH-BE-021 r3 A+B、ARCH-BE-017 r2 A，按各自规格授权隔离环境、临时数据库权限及清退，保护现有3307。帮我同步到相关会话并行推进，不要过度QA，暂不操作GitHub、不推tag、不发布。

A 先核对 [020 r4 实际交付](../ARCH-BE-020-csharp-dotenv-startup/tasks.md) 并衔接公共配置。该版已实施且隔离 QA 通过，尚未终验，本次不代验收或换版。B 限 §3 两角色各一套合成环境、专属 Docker 资源、空库迁移与临时授权、触发器参数、合成账号、单条业务验证和定向清退。保护现有 3307 和并行环境，不恢复 028 全量 QA，不操作 GitHub、不推 tag、不发布、不现场部署。下文送审选项保留作历史依据。

送审稿 SHA-256 为 `ea90ae8376a6479d56c20ba86b892797e4bd4c12533a1bab4deb9bd6b14ccd4f`。删除本节至下一一级标题前的全部内容，将第 3 行还原为 `Status: draft`，第 6 行还原为 `Handoff: 请 Human Owner 审阅 A 原生运行配置与构建入口、B 仅合成环境的 Docker 验证。未批准实施、操作或现场部署。`，其余原文不变。

# JS + C# 部署方案

**交付目标**　浏览器访问一个站点。Nginx 提供 JS 静态文件，把同源 `/api/v1/` 交给 FastEndpoints，C# 直连已初始化的 MySQL 业务库。日常运行只需前端、C# 和原有数据库。Python 仅在单独授权的初始化或迁移窗口作为一次性维护工具。

[025 r8](../ARCH-BE-025-csharp-shared-dev-auth/checklist.md) 已验收本机 5190 → 18108 → 3307 的 API 接通。现有 [UserStartup](../../backend-csharp/Configuration/UserStartup.cs) 拒绝非开发模式，[SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 限回环，[JS Nginx](../../frontend-javascript/nginx.conf) 固定代理 8000。r3 补齐上述部署差距。028 不恢复全量 QA，保留 [QA2 的 PW145/146 异常次序差异](../ARCH-BE-028-csharp-full-api-parity/checklist.md) 和未覆盖项，不据本任务宣称全量一致或生产上线。

| 阶段 | 交付与批准边界 |
| --- | --- |
| A | 沿用 [020 r4](../ARCH-BE-020-csharp-dotenv-startup/spec.md) 确认的原生模块与权限配置，先核实际源码再合入。交付通用运行配置、Dockerfile、两种 Compose、JS 生产构建与代理、双语教程。仅静态、锁定构建、合成无库测试。 |
| B | A 完成后仅在本机独占合成环境验证镜像、同源请求、角色及一条业务记录。需明确批准下文 Docker、临时授权及清退范围。可与 A 一次批准。 |
| 后续 | [017 r2](../ARCH-BE-017-csharp-windows-delivery/spec.md) 可在 A 公共接口稳定后复用运行配置，负责 Windows EXE 和回环路径。向 [PW-006 C](../ARCH-PW-006-windows-python-web-operations/spec.md) 提供镜像、dist、配置合同与实测证据。TS、Windows 一键运维、实机、上线及发布另批。 |

## 1. A 的运行合同

1. **原生配置。** 明确选择部署入口才读取 `AIIS_RUNTIME_CONFIG` 指定的包外绝对路径，只读加载受限 `runtime.json`。容器路径固定为 `/run/pw/runtime.json`，Windows 使用自身受限目录。配置包含 `Runtime` 下的 `ConnectionString / Database / Account / ServerUuid / SigningKeyBase64 / BindingKeyBase64 / AccessMode`，同文件声明 `Modules`、`Auth`、`BusinessTimeZone=Asia/Shanghai`、`Profiles`。默认 ReadOnly，显式 Daily 才可按角色写入和退出。两把随机密钥各至少 32 字节且独立，轮换后重新登录。缺失、重复、混源、越界路径和不匹配身份失败关闭。禁止读取开发 User Secrets、Python .env、标准输入或临时副本。不得把部署键、密码和授权转换交给前端。
2. **数据与权限。** 仅连接显式登记的主机、端口、实例 UUID、库和限定来源应用账号。校验 MySQL TLS 证书链和主机名，使用受限只读 CA 文件。检查有效授权、上海会话时间和启用模块依赖的结构，保留连接身份核对。拒绝 root、全局业务权、跨库、授权转授和 DDL，不复用开发库广权校验，不锁全库 Alembic revision。只读账号仅查，Daily 使用最小单库 DML。禁止双写和失败补写。沿用原表、认证撤销、actions 角色、对象权限、模块开关和 025 日常页面名单（83 GET、74 日常动作是上限），服务端继续拒绝机器写入、控制、结构维护和未列操作。站点目录文件单独只读挂载，验证目标和读取范围。缺少可选目录时明确列出受限功能，禁伪造数据。已有账号不重置，缺少首位管理员时转授权初始化流程，API 不建号兜底。
3. **网络与日志。** 同一 Linux C# Release 镜像，固定项目 SDK、锁定还原、多阶段非 root 运行，记录版本和摘要，白名单上下文排除 .env、密钥、测试、日志、开发产物。容器专用入口、只读镜像标记和两个 .NET 环境名一致时才允许容器内单一 HTTP 18108，拒绝额外绑定。宿主仍限回环。开发和生产均只发布回环 Web 端口，开发另允许回环 API 调试口。生产禁用 Swagger UI，Nginx 不开放文档、OpenAPI、就绪探针或后端根路由。部署标准输出和滚动文件按 JSONL 脱敏，禁请求正文、查询串、身份票据和连接串。内部 `/health` 仅存活，新增仅供部署探测的 `/ready` 不进入业务合同，限时只读核对目标与基础依赖，正常 200，异常 503 或拒启。镜像提供可执行健康检查，不依赖未安装工具。
4. **JS 与代理。** Node 22、pnpm 11.11.0 与冻结锁，从干净源码执行模块检查、页面权限校验和生产构建，输出按版本存放。仅传现有公开白名单（相对 /api/v1、超时、主管和操作员页面权限、排班采用、系统名和副标题、品牌图标和光效、固定关闭 mock），禁 mock、演示登录与开发代理残留。两模式使用只读 dist、Nginx 和相同同源规则，开发模式重建后更新，热更新沿用 020。Nginx 仅代理 `/api/v1/` 至 `backend:18108`，保留路径、查询、认证及错误，`/api/v1/health` 映射 `/health`。不重试写请求、无 8000 回落。SPA 深链可刷新，API 和缺失静态资源不能回首页。Web 与 API 共用应用网络，只有 API 加入已登记的数据库私网，Compose 不含 MySQL、初始化或迁移服务。
5. **运维。** 从仓根显式传项目、单个文件及非秘密参数。开发示例端口 15190 / 28108，生产模拟 18082，仅绑定 127.0.0.1。交付手册须给出两模式可复制命令、配置字段来源、私有目录权限、依赖、排障和恢复。下例为拟交付接口，须先指定受控的 `PW_BACKEND_IMAGE`、`PW_DIST_DIR`、`PW_RUNTIME_DIR`、`PW_LOG_DIR`、`PW_DB_NETWORK` 和项目名，路径均为绝对路径。清除隐式 Compose 环境覆盖，禁止打印解析结果。

```sh
export COMPOSE_DISABLE_ENV_FILE=1
unset COMPOSE_ENV_FILES
D=platform-world/deployment/csharp-javascript
docker compose -p "$PROJECT" -f "$D/docker-compose.dev.yml" config --quiet
docker compose -p "$PROJECT" -f "$D/docker-compose.dev.yml" build backend
docker compose -p "$PROJECT" -f "$D/docker-compose.dev.yml" up -d --no-build --wait
docker compose -p "$PROJECT" -f "$D/docker-compose.dev.yml" down
# 换用独立项目名和生产模拟配置，引用前述同一镜像
docker compose -p "$PROD_PROJECT" -f "$D/docker-compose.prod.yml" config --quiet
docker compose -p "$PROD_PROJECT" -f "$D/docker-compose.prod.yml" up -d --no-build --wait
```

更新前保存镜像 ID、dist 和代理摘要、配置版本，排空在途请求。先检查新旧结构兼容性，再整体换版。失败停新入口并用上一兼容组合重建应用容器，复核就绪后重新登录。禁止自动退库、覆盖数据、跨端补写或重试未知结果。配置轮换重建容器，密钥不入命令行、镜像或仓库。

## 2. 写入范围

仅限 `platform-world/` 下列路径，按需修改。PM 只写本 spec。Development 另写本任务 tasks.md，fresh Verification 只写 checklist.md，协调者同步必要索引。

- `backend-csharp/` 的 Dockerfile、.dockerignore、AIIS.Backend.Api.csproj（仅发布清单）、Program.cs、Configuration/{ConfigurationSources,StartupConfiguration,TaskModules,UserStartup,SharedDevStartup,LocalQuerySettings,RuntimeStartup,ContainerStartup}.cs、Common/Errors/LocalBusinessBoundary.cs、Infrastructure/{Logging/BackendLogging,Persistence/SharedDatabase,Persistence/SharedSchema}.cs、app/{Observation/Profile,Acquisition/Endpoint}.cs（仅配置接入）、tests/AIIS.Backend.Tests/Configuration/{RuntimeStartupTests,ContainerStartupTests}.cs、CODE_INDEX.md 与双语 README。
- `deployment/csharp-javascript/` 的 docker-compose.dev.yml、docker-compose.prod.yml、nginx.conf、runtime.example.json、双语 README，以及 `deployment/` 双语 README。仅用现有 JS 构建入口，独立准备无真实配置的构建目录。禁止修改现有 JS、其他组合、Python、迁移链、依赖锁、公开合同、真实配置和 Git refs。遇 020 改名或需扩面先修订。
- 使用 aiis、project-governance、backend-arch、backend-packaging、docker-project-ops、docker-expert，JS 核对 frontend-ui 与项目界面约定。构建、测试产物及模拟私有文件仅在仓根 `.local/ARCH-BE-021/{dev,qa}/`，正式树按摘要核同后交接。

## 3. 最小验收及授权

**AC1 · A** 运行锁定构建、定向配置测试、JS 生产构建和双语链接检查。合成配置验证模式、只读与 Daily、坏目标、混源、缺密钥与监听拒绝，核宿主回环、生产隐藏文档、页面参数白名单。确认 JS dist 无私密哨兵和开发代理值。A 不操作 Docker、不连库，不宣称容器已验证。

**AC2 · B 资源** 仅本机 Docker Desktop 的 `desktop-linux`。Development 和独立 Verification 分别使用 `be021-dev`、`be021-qa` 前缀的隔离项目、镜像、私网、独占空卷及合成 MySQL 8.4.6，分时使用上列回环端口，冲突即停。每角色只建一套，开发与生产模拟分时共用该角色的合成库，数据库不发布端口。允许按锁和摘要拉取必要基础镜像、静默解析、构建、启停、检查及定向移除。拒绝远端、已有环境、真实配置和旧卷，禁止探测 3307、复用 028 或切换现有服务。

仅在 B 明示许可后，对本轮新实例按[空库迁移步骤](../../deployment/python-typescript/README.zh-CN.md)和 [PW-006 §R3](../ARCH-PW-006-windows-python-web-operations/spec.md) 的隔离约束执行。管理侧建唯一空库与分权账号，核空库、实例和来源，创建时 `--log-bin-trust-function-creators=ON` 仅限该独占合成实例（持续放宽直至销毁）。仅一次性非 root 迁移账号在窗口内持必要目标库权限及全局 SELECT、SHOW VIEW、TRIGGER、EVENT。用现有 Python 维护容器走唯一 Alembic 链。无论成败锁户、断会话、撤临权并核实，只保留触发器 DEFINER 必要对象权限。不明状态停在隔离区。单独一次性 bootstrap-users 初始化合成管理员及受限账号，禁重置，清除初始化授权与凭据。禁止改共享参数、借用其他任务审批、跳步或 C# 建表。

**AC3 · B 接通** 开发核同镜像与 Swagger，生产核回环、日志与就绪、站点刷新、匿名 me 401、合成登录及计划列表、越权拒绝和一条新维保记录的创建及回查。记录退出后旧票失效，按目标核对该行，停换应用后复查同一行仍在。失败不补发。仅合成数据随专属卷销毁。验证错误目标拒绝、无秘密进入层或日志、前一组合恢复步骤。每角色只做上述定向验证，禁止全量 API、四组页面、现场设备或真实业务试写。分别记录版本、脱敏命令、退出码、各阶段结果和限制。验证后即停专属进程，销毁临时凭据，持久化脱敏证据。终验后核 ID、挂载、占用和归属，定向清退专属资源，禁止全局清扫。

**送审选择**　可只批 A，B 待明确授权。若一次同意两阶段，建议回复「批准 ARCH-BE-021 r3 A+B，允许两角色按 §3 各一套专属 Docker 合成环境、空库迁移与临时授权、触发器参数、合成账号与单条业务验证及终验后定向清退。不操作真实环境。」未授权现场部署、镜像发布或 Windows 运维。

## 历史稿（不执行）

r1、r2 均未批准。r3 取代旧三接口假设，保留 [r1 原件](evidence/spec-r1-superseded.md)。以下从第二个 Task ID 行起至文件末为 r2 原文，SHA-256 为 `dcefebacd2e01a43e43f02244a44e15928f7f32a3eb8c5eba42f77cf37fa9317`。

Task ID: ARCH-BE-021
Revision: r2
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 精确范围批准。ARCH-BE-020 r2 终验且 ARCH-BE-021 r2 获批后方可实施。Docker 操作另批。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 独立 Docker 开发与生产模式交付
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-011, ARCH-BE-017, ARCH-BE-019, ARCH-BE-020
Created: 2026-12-22 Asia/Shanghai

# C# 后端独立 Docker 入口

在本机用同一份 Linux 镜像分别启动 Development 和 Production，能从启动日志找到可访问的 API，开发时能打开 Swagger UI。生产模式只验证容器交付行为。当前仍是[三个匿名 Plan 接口](../../backend-csharp/README.zh-CN.md)，没有登录，禁止公网开放。此任务不证明生产可用、JS 前端可切换或与 Python 数据库兼容。

## 1. 前提与写入范围

[r1 草稿](evidence/spec-r1-superseded.md) 未批、未实施，原件 SHA-256 为 `6ff0e1820f06de3ed762fea9c5af0fc5b22ba1c2f465e553a0a1c71cc97910c8`。r2 改用 [020 r2 §3](../ARCH-BE-020-csharp-dotenv-startup/spec.md) 的 ASP.NET Core 原生配置。020 已通过 QA2，仍待 Human Owner 终验。沿用 [019 r1](../ARCH-BE-019-csharp-swagger-ui/spec.md) 的文档策略。与前提冲突时退回 PM 修订。

以 `platform-world/` 为根，Development 仅可写下列文件和本任务 `tasks.md`。Verification 仅写本任务 `checklist.md`。

- `backend-csharp/Dockerfile`、`backend-csharp/.dockerignore`、`deployment/csharp/docker-compose.dev.yml` 和 `deployment/csharp/docker-compose.prod.yml`。
- `backend-csharp/` 内仅容器启动所需的 `Program.cs`、`Configuration/` 下的 BackendOptions.cs、StartupConfiguration.cs、ConfigurationSources.cs、ContainerStartup.cs，`Infrastructure/Logging/BackendLogging.cs`、`tests/AIIS.Backend.Tests/Configuration/` 下的 ContainerStartupTests.cs、StartupAddressTests.cs 及结构变化涉及的 `CODE_INDEX.md`。
- `backend-csharp/` 和 `deployment/` 的 README 英中对照文档。不改原生 appsettings.json、项目依赖或锁文件。

不改 [Python 开发栈](../../deployment/python-javascript/docker-compose.dev.yml)、生产栈、数据库、业务合同、前端、Windows 包、CI 或 Git refs。不建库、迁移、初始化、接设备、推镜像、发布、部署或切换服务。Python 的 plan_main/task_no 与本切片的 plans/coil_no 不兼容，禁止复用其数据库、账户、网络或卷。

## 2. 交付要求

**R1 镜像。** 构建上下文仅 `backend-csharp/`，用 .dockerignore 默认拒绝，仅允许必要源码、项目文件、无密钥 appsettings.json、global.json、Directory.Packages.props、NuGet.Config 与 packages.lock.json。排除所有 .env*、User Secrets、私有配置、证书、日志、测试、bin、obj 和发布目录。禁止密钥进入构建参数、层或历史。多阶段构建使用项目固定 SDK 10.0.403、对 AIIS.Backend.Api.csproj 执行 dotnet restore --locked-mode、Release publish --no-restore。最终层仅 ASP.NET Core 10 运行环境、发布文件及只读入口标记，非 root 执行 dotnet AIIS.Backend.Api.dll，可写专属日志目录，支持上海时区和正常 SIGTERM 退出。记录实际基础镜像摘要和平台，缺少匹配版本时报告阻塞，禁止放宽锁定。开发模式改源码后重建，无源码挂载和热重载承诺。

**R2 两个入口。** 每个 Compose 仅一个 backend 服务，独立默认网络，无固定容器名、外部网络、自动重启或宿主目录挂载。dev 可 build，prod 只引用已构建的同一明确本地版本，禁止隐式拉取或重建。固定模式如下，容器内 TZ=Asia/Shanghai。两份 Compose 均显式固定 DOTNET_ENVIRONMENT 和 ASPNETCORE_ENVIRONMENT，禁止从宿主继承。容器入口要求两者均存在，复用 ConfigurationSources.ValidateHost 校验二者与框架实际模式一致，任一缺失或冲突均拒绝启动。宿主沿用 020 原规则。

| Compose 项目 | DOTNET_ENVIRONMENT 与 ASPNETCORE_ENVIRONMENT | Swagger UI |
| --- | --- | --- |
| aiis-ics-arch-csharp-dev | Development | /docs |
| aiis-ics-arch-csharp-prod | Production | 禁用 |

所有 Compose 命令在受控进程中执行，清除 COMPOSE_ENV_FILES，设置 COMPOSE_DISABLE_ENV_FILE=1，显式指定项目和单个文件，避免隐式读取 .env。只用 `config --quiet` 校验，禁用展开配置、转储环境和命令跟踪。参见 [Compose 环境变量](https://docs.docker.com/compose/how-tos/environment-variables/envvars/)和[静默校验](https://docs.docker.com/reference/cli/docker/compose/config/)。

只在启动或重建容器的进程中注入完整 MySQL 连接串，服务 environment 列表用 `- Database__ConnectionString` 同名透传，不插值、不拆分、不写入命令行或文件。构建、校验、停止与移除在该变量未设置时也应可执行。容器只接受该进程变量作为 Database:ConnectionString 有效来源，缺失、空白或非法时在监听前脱敏失败，无默认库或凭据回退。保留 BackendOptions 的驱动解析、必填字段、端口及两个 5 秒超时校验。禁止挂载 User Secrets 或引入配置文件加载器。容器管理者可查看环境，部署侧负责注入与轮换。容器回环指向自身，不创建数据库服务或补入主机名。

**R3 监听与日志。** 同时满足 Linux、镜像 ENTRYPOINT 专用启动参数 `--aiis-container`、发布程序集位于 /app 且存在最终镜像创建的 root 所有只读标记 `/etc/aiis-csharp-container`、R2 模式匹配时，才允许环境变量 `URLS=http://0.0.0.0:18108`。入口参数单独识别，不作配置键。容器入口校验中，镜像标记或入口参数不完整、缺少 URLS、有效值或来源不符均拒绝启动。清空镜像继承的 [ASPNETCORE_HTTP_PORTS](https://learn.microsoft.com/en-us/dotnet/core/compatibility/containers/8.0/aspnet-port)，禁止 8080、多地址及其他端口、命令行、Kestrel 或环境变量追加或覆盖监听。ConfigurationSources.ValidateHost 保留时区、模式和端点校验，宿主仍仅允许 HTTP 127.0.0.1，单设环境变量或容器标志不能放宽。入口检查用于防误配，无法抵御管理员伪造。

`CSHARP_HOST_PORT` 仅用于 Compose 插值，禁止作为应用键。固定发布 `127.0.0.1:${CSHARP_HOST_PORT:-18108}:18108`，environment 另传 `AIIS_PUBLISHED_PORT=${CSHARP_HOST_PORT:-18108}` 供日志使用，容器必须校验该值为十进制 1–65535。18108 占用时为该组 Compose 命令指定 `CSHARP_HOST_PORT=28108`，宿主访问 http://127.0.0.1:28108/health，容器端口不变，禁止停止其他服务。

两种容器的正常启动、配置失败和停止日志均须脱敏，stdout 和滚动文件均为 JSONL，本机开发文本不变。沿用 020 的 backend_started，成功后分别记录实际监听地址、数据库来源类别与本机 API 前缀 `http://127.0.0.1:<宿主端口>/api/v1`，开发另列完整同源 /docs，生产标明 UI 禁用。禁止将通配地址或容器名当浏览器链接。日志随容器移除，教程说明先留存脱敏证据。

**R4 教程。** 在[部署说明](../../deployment/README.zh-CN.md)及英文版给出从仓根执行的完整命令，C# README 双语互链。列出实测 Docker/Compose 版本、Linux 平台、本机 Docker context、临时注入合成连接串和清除变量、端口覆盖、配置静默校验、构建、按模式启动、查看日志、健康与文档验证、停止、按项目移除及恢复原镜像版本。区分 build、up --no-build 和 down 的作用与授权，不提供全局清理命令。源码变化重建镜像，配置轮换只需用新环境执行 [up --no-build --force-recreate](https://docs.docker.com/reference/cli/docker/compose/up/)，说明 restart 不更新容器环境。

## 3. 验收与权限

1. **AC1 · R1–R4**　Development 与独立 QA 分别审查 diff、链接、原生键和镜像白名单，执行固定 SDK 无库测试。验证宿主正常启动、伪造容器模式仍拒绝非回环、非法端口及冲突监听失败，不输出秘密。未获 Docker 授权时仅静态审查两套 Compose，不调用 Docker。另获授权后在隔离合成环境分别执行 `config --quiet`，禁止读取真实 .env 或凭据。
2. **AC2 · R1–R2**　另批后在本机 Linux 容器环境构建一次并启动两种模式，核对实际镜像 ID 一致、非 root、无 SDK 与源码挂载、网络及端口隔离。以合成哨兵检查上下文、各镜像层、历史及日志无秘密。用含美元符、井号、分号和内嵌引号的合成密码验证注入后逐字符一致，仅记录比较结果。用隔离假 .env 和 COMPOSE_ENV_FILES 哨兵验证不会取值。验证无密钥构建、静默校验与清退。连接串缺失、空白、格式错误、缺必填字段、端口非法、任一环境名缺失或冲突、入口不完整和错误绑定分别阻止就绪，错误可定位且脱敏。分别将 prod 的两个环境变量之一单独覆盖为 Development，均须在监听前失败，不能开放 UI。更换合成值后重建容器，确认新值生效、镜像 ID 不变，核对全过程无明文泄露。
3. **AC3 · R3**　依次验证默认和覆盖端口，检查仅回环发布。核实容器仅监听 18108，无 8080。按日志核对映射后的 API 前缀和开发文档地址，访问同源 /health 返回 200 和 status=alive，/openapi.json 与 /openapi/v1.json 均 200 且语义一致。开发 /docs 可加载并执行 GET /api/v1/plans?pageSize=101 得 422、plan_invalid_request。生产 /docs、索引及开发所见 UI 静态资源均 404。核对两模式 stdout 与落盘日志逐行可解析、停止事件和端口释放。仅合成不可连接的回环 MySQL 参数，不运行成功业务请求。
4. **AC4 · R4**　fresh-context Verification 依双语教程独立复现，记录命令、退出码、环境、镜像、日志和未覆盖项。默认端口被占时保留现有服务，注明默认映射静态证据及替代端口实测。两角色均须完成独立容器实测才能判整体通过。

范围批准仅允许实现、静态核对与隔离无库宿主测试。Docker 解析、拉取、build、up、检查、停止、down 与定向清退须另获明确授权，列明两角色、context、项目名、镜像、端口和收尾范围。可与范围批准一次授予，已有明确授权即执行，不重复申请。未授权操作保留待验证状态。使用仓根 `.local/ARCH-BE-021/` 分角色隔离副本和合成文件，专属项目名与镜像标签，登记容器、网络、端口、镜像及缓存归属。验证过程中按已授权范围定向停止测试实例、释放端口，并可 down 回收已登记的测试容器和网络。终验后核对正式树与证据，再按授权回收剩余独占资源及隔离副本，禁止全局 prune，保留项记录原因和清理条件。

Development 和 Verification 使用 docker-project-ops、docker-expert、backend-arch、backend-packaging，遵守项目 STD。Development 自检后以 developer_handoff 交独立 QA，最终验收归 Human Owner。当前仅请求审阅 ARCH-BE-021 r2，未获实施或 Docker 操作授权。

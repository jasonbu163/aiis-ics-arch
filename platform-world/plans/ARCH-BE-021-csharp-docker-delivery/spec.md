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

Task ID: ARCH-BE-021
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 精确范围批准。ARCH-BE-020 完成后方可实施。Docker 操作另批。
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

以 [ARCH-BE-020 r1 草案](../ARCH-BE-020-csharp-dotenv-startup/spec.md) 终验后的三套模板、进程变量映射、宿主回环限制和启动日志为前提。交接核对其实际版本。沿用 [019 r1](../ARCH-BE-019-csharp-swagger-ui/spec.md) 的文档策略。与前提冲突时退回 PM 修订。

以 `platform-world/` 为根，Development 仅可写下列文件和本任务 `tasks.md`。Verification 仅写本任务 `checklist.md`。

- `backend-csharp/Dockerfile`、`backend-csharp/.dockerignore`、`deployment/csharp/docker-compose.dev.yml` 和 `deployment/csharp/docker-compose.prod.yml`。
- `backend-csharp/` 内仅容器启动所需的 `Program.cs`、`Configuration/` 下的 BackendOptions.cs、StartupConfiguration.cs、ConfigurationSources.cs、ContainerStartup.cs，`Infrastructure/Logging/BackendLogging.cs`、`tests/AIIS.Backend.Tests/Configuration/` 下的 ContainerStartupTests.cs、StartupAddressTests.cs及结构变化涉及的 `CODE_INDEX.md`。
- `backend-csharp/` 和 `deployment/` 的 README 英中对照文档。既有模板由 020 负责，不新增第四套应用配置。

不改 [Python 开发栈](../../deployment/python-javascript/docker-compose.dev.yml)、生产栈、数据库、业务合同、前端、Windows 包、CI 或 Git refs。不建库、迁移、初始化、接设备、推镜像、发布、部署或切换服务。Python 的 plan_main/task_no 与本切片的 plans/coil_no 不兼容，禁止复用其数据库、账户、网络或卷。

## 2. 交付要求

**R1 镜像。** 构建上下文仅 `backend-csharp/`，用 .dockerignore 默认拒绝，仅允许必要源码、项目文件、无密钥 appsettings.json、global.json、Directory.Packages.props、NuGet.Config 与 packages.lock.json。排除所有 .env*、User Secrets、私有配置、证书、日志、测试、bin、obj 和发布目录。禁止密钥进入构建参数、层或历史。多阶段构建使用项目固定 SDK 10.0.403、指定 API 项目 locked restore、Release publish --no-restore。最终层仅 ASP.NET Core 10 运行环境、发布文件及只读入口标记，非 root 执行 dotnet AIIS.Backend.Api.dll，可写专属日志目录，支持上海时区和正常 SIGTERM 退出。记录实际基础镜像摘要和平台，缺少匹配版本时报告阻塞，禁止放宽锁定。开发模式改源码后重建，无源码挂载和热重载承诺。

**R2 两个入口。** 每个 Compose 仅一个 backend 服务，独立默认网络，无固定容器名、外部网络、自动重启或宿主目录挂载。dev 可 build，prod 只引用已构建的同一明确本地版本，禁止隐式拉取或重建。按以下矩阵使用 020 的运行文件，路径相对 Compose 目录指向 ../../backend-csharp/。

| 项目名 | 运行文件 | DOTNET_ENVIRONMENT 和 ASPNETCORE_ENVIRONMENT | DEBUG | Swagger UI |
| --- | --- | --- | --- | --- |
| aiis-ics-arch-csharp-dev | .env.docker.dev | Development | True | /docs |
| aiis-ics-arch-csharp-prod | .env.docker.prod | Production | False | 禁用 |

仅用服务 env_file 注入本模式文件，最低 [Docker Compose v2.30.0](https://github.com/docker/compose/releases/tag/v2.30.0)（该版新增 [env_file.format: raw](https://docs.docker.com/reference/compose-file/container-spec/#format)），低版本停止并提示升级，保留字面量，单行值不加包裹引号，写入的引号也属于值。显式禁用 Compose 默认 .env 加载，插值只取指定非敏感参数。容器不自行读文件、宿主 User Secrets 或模板。Compose 在 environment 固定 `AIIS_EXPECTED_ENVIRONMENT` 为本列 Development 或 Production并与两个环境名、DEBUG 严格核对，禁止误放开发文件开启生产 UI。沿用 020 的 MYSQL_HOST、MYSQL_PORT、MYSQL_USER、MYSQL_PASSWORD、MYSQL_DATABASE 校验及连接构造，TZ=Asia/Shanghai。无预置密码或回退库。不创建 mysql 服务，禁止自动补入 mysql 主机名。未来独立库须显式使用容器可达地址，容器回环只指向自身。说明环境值可被有 Docker 管理权限者查看，禁止输出完整配置或环境。

**R3 监听与日志。** 同时满足 Linux、镜像 ENTRYPOINT 专用启动参数 `--aiis-container`、发布程序集位于 /app 且存在最终镜像创建的 root 所有只读标记 `/etc/aiis-csharp-container`、运行模式匹配，才允许 BACKEND_HOST=0.0.0.0、BACKEND_PORT=18108。入口条件不完整时拒绝容器启动。此约束用于防误配，不能抵御主机管理员伪造。宿主不因设置模式变量、DEBUG 或通用容器标志而放宽回环限制。清空镜像继承的 [ASPNETCORE_HTTP_PORTS 默认端口](https://learn.microsoft.com/en-us/dotnet/core/compatibility/containers/8.0/aspnet-port)，只建立一个 HTTP 监听，拒绝进程变量、命令行或 Kestrel 追加或覆盖监听。

`CSHARP_HOST_PORT` 仅用于 Compose 插值，禁止作为应用键或写入运行文件。固定发布 `127.0.0.1:${CSHARP_HOST_PORT:-18108}:18108`，environment 另传 `AIIS_PUBLISHED_PORT=${CSHARP_HOST_PORT:-18108}` 供日志使用，限制十进制 1–65535。18108 占用时为该组 Compose 命令指定 `CSHARP_HOST_PORT=28108`，宿主访问 http://127.0.0.1:28108/health，容器端口不变，禁止停止其他服务。

两种容器 stdout 和滚动文件均为 JSONL，本机开发文本不变。沿用 020 的 backend_started，成功后分别记录实际监听地址、数据库来源类别与本机 API 前缀 `http://127.0.0.1:<宿主端口>/api/v1`，开发另列完整同源 /docs，生产标明 UI 禁用。禁止将通配地址或容器名当浏览器链接。日志随容器移除，教程说明先留存脱敏证据。

**R4 教程。** 在[部署说明](../../deployment/README.zh-CN.md)及英文版给出从仓根执行的完整命令，C# README 双语互链。列出实测 Docker/Compose 版本、Linux 平台、本机 Docker context、从模板生成隔离合成文件、端口覆盖、配置静默校验、构建、按模式启动、查看日志、健康与文档验证、停止、按项目移除及恢复原镜像版本。区分 build、up --no-build 和 down 的作用与授权，不提供全局清理命令。

## 3. 验收与权限

1. **AC1 · R1–R4**　Development 与独立 QA 分别审查 diff、链接、模板键和镜像白名单，执行固定 SDK 无库测试。验证宿主正常启动、伪造容器模式仍拒绝非回环、非法端口及冲突监听失败，不输出秘密。用隔离合成环境验证 Compose 两套配置，禁止读取真实 .env 或凭据。
2. **AC2 · R1–R2**　另批后在本机 Linux 容器环境构建一次并启动两种模式，核对实际镜像 ID 一致、非 root、无 SDK 与源码挂载、网络及端口隔离。以合成哨兵检查上下文、各镜像层、历史及日志无秘密。用含美元符、井号、分号和内嵌引号的合成密码验证注入后逐字符一致，仅记录比较结果。缺文件、缺数据库必填项、环境名或 DEBUG 错配、错误绑定分别阻止服务就绪，错误可定位且脱敏。
3. **AC3 · R3**　依次验证默认和覆盖端口，检查仅回环发布。核实容器仅监听 18108，无 8080。按日志核对映射后的 API 前缀和开发文档地址，访问同源 /health 返回 200 和 status=alive，/openapi.json 与 /openapi/v1.json 均 200 且语义一致。开发 /docs 可加载并执行 GET /api/v1/plans?pageSize=101 得 422、plan_invalid_request。生产 /docs、索引及开发所见 UI 静态资源均 404。核对两模式 stdout 与落盘日志逐行可解析、停止事件和端口释放。仅合成不可连接的回环 MySQL 参数，不运行成功业务请求。
4. **AC4 · R4**　fresh-context Verification 依双语教程独立复现，记录命令、退出码、环境、镜像、日志和未覆盖项。默认端口被占时保留现有服务，注明默认映射静态证据及替代端口实测。无容器实测不得判整体通过。

范围批准仅允许实现、静态核对与隔离无库宿主测试。Docker 解析、拉取、build、up、检查、停止、down 与定向清退须另获明确授权，列明两角色、context、项目名、镜像、端口和收尾范围。可与范围批准一次授予，已有明确授权即执行，不重复申请。未授权操作保留待验证状态。使用仓根 `.local/ARCH-BE-021/` 分角色隔离副本和合成文件，专属项目名与镜像标签，登记容器、网络、端口、镜像及缓存归属。验证过程中按已授权范围定向停止测试实例、释放端口，并可 down 回收已登记的测试容器和网络。终验后核对正式树与证据，再按授权回收剩余独占资源及隔离副本，禁止全局 prune，保留项记录原因和清理条件。

Development 和 Verification 使用 docker-project-ops、docker-expert、backend-arch、backend-packaging，遵守项目 STD。Development 自检后以 developer_handoff 交独立 QA，最终验收归 Human Owner。当前仅请求审阅 ARCH-BE-021 r1。

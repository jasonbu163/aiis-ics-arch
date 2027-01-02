# C# 后端开发与隔离验证

[新机器无代理安装指南 · Mac、Win11、Linux](../deployment/docs/install.zh-CN.md)

使用本目录的 [Docker Dev](.env.dev.example) 和[托管 Prod](.env.prod.example) 示例，按需填写 `.env.dev` 和 `.env.prod`。参见[配置归属](../deployment/docs/configuration.zh-CN.md)。

[Mac、Win11、Linux 国内源与官方源切换](../deployment/docs/sources.zh-CN.md)

生产部署（外置 MySQL，任选一套，默认读写） · [Win11](../deployment/windows/external.zh-CN.md) · [Linux](../deployment/docs/linux-prod.zh-CN.md)

[Win11 首装与切换 · Python + TS 和 C# + JS 共用一个库](../deployment/windows/shared.zh-CN.md) · 只安装一次，两套默认均可读写，分时运行。

[Windows x64 同机运行 JS 与 C#](../deployment/docs/windows-csharp.zh-CN.md) 说明自包含 ZIP 的构建、验包、包外配置和回退。Windows 实机验证待另批。

[Python 与 C# 后端配置对照](../docs/backend-configuration-guide.zh-CN.md)仅供 SharedDev 配置映射参考。旧匿名计划和独立认证说明已过时，启动以本文为准。

[English](README.md) · [ARCH-BE-028 r4](../plans/ARCH-BE-028-csharp-full-api-parity/spec.md)

C# 全模块隔离候选覆盖 54 组、240 项公开操作，其中 51 项 Integration。源码开发入口使用 SharedDev。需要补表时 C# 拒绝执行 DDL。隔离候选尚未终验，不授权现场操作。

同一环境两端共用一个 MySQL 业务库和同一组表，不设常驻第二库。共享库结构变更只走显式获批的 Python Alembic 迁移链。C# EF Core 仅映射既有结构，不自动建表、迁移或另建迁移链。计划按 `taskNo` 对应 `plan_main.task_no`。接入前核验目标库身份、权限与模块所需结构，日常读写不锁定全库 revision。

## 部署入口

[同源 Docker 教程](../deployment/csharp-javascript/README.zh-CN.md)与[包外配置模板](../deployment/csharp-javascript/runtime.example.json)共用以下约定。部署前分别核准目标和操作权限。

- 仅用 `AIIS_RUNTIME_CONFIG` 指向包外绝对路径 `runtime.json`，同目录存放对应的 `ca.pem`。部署入口不读 User Secrets、.env、管道或命令行配置。运行用户只读访问私有文件，日志另存于程序目录下的 `logs/`。Windows 仅允许当前运行身份、SYSTEM 和管理员组访问私有文件和目录。Linux 容器使用专属 UID，目录 0700，文件 0400 或 0600，挂载只读。禁止链接。文件修改后需重启并重新登录。
- `Runtime.Account` 为应用账号加 @ 和精确 IP 或规范网段，例如 `pwapp@172.30.248.0/28`。连接串只填 Server、Port、Database、User ID 和 Password。主机名须匹配服务器证书，校验使用 VerifyFull。每次取连接核对实例 UUID、库、账号来源、直接授权及上海会话时间。生产脚本显式生成 Daily，要求单库 SELECT、INSERT、UPDATE、DELETE。显式 ReadOnly 或旧配置缺失模式时仅允许 SELECT。库名下划线须在授权时转义。禁用角色、转授和额外授权。签名与绑定密钥各使用至少 32 个独立随机字节后 Base64 编码，交由密钥管理方保管。
- 保留模板的模块字段，逐项设置布尔值。User 和 Service 必开。权限模式固定 actions，两角色动作按模块授权，操作员权限不超过主管。沿用本机业务路由上限。只读模式拒绝退出和业务写入。缺首位管理员时按获批初始化流程处理，禁止重置已有账号。可选目录设为 `"Profiles":{"Observation":"observation.json"}`，同目录只允许[非秘密投影](Configuration/LocalObservationCatalog.cs)，核对库名、实例及读范围。留空对象会记录 `catalog_unavailable`，依赖目录的设备、监控与能源查询受限。已指定的文件缺失或无效会拒启。
- 两个 .NET 环境名必须一致。容器入口需镜像标记及 `--aiis-container`，仅容器内监听 HTTP 18108。宿主部署仅 Production 回环 18108。部署 stdout 和文件均为 JSONL。生产关闭 Swagger UI 和 OpenAPI。内部 `GET /health` 仅报告存活，`GET /ready` 只读核验目标、授权、依赖表列和有效管理员，正常 200，异常 503 或拒启。探针不属于业务 API。

## 本机独立启动（启用和换版另批）

适用已核 macOS arm64 源码开发环境。原联合启动器仍保留。不要在现用实例运行时切换。独立入口仅需下列 .NET SDK 和已有专属 User Secrets。无需 Python 进程或虚拟环境。

1. 在 `platform-world/backend-csharp/` 确认已有专属 `~/.local/share/aiis/ARCH-BE-025-r5/.microsoft/usersecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json`。从 ARCH-BE-025-r5 起目录归本人且权限 0700，文件 0600，路径无链接。宿主不切换 HOME。缺失或配置冲突先停止，不复制密钥。使用既有 SharedDev、LocalBusinessDevelopment、分离的 SigningKeyBase64 与 BindingKeyBase64，保持 AllowLogoutInsert 关闭。
2. 仅在另获启用批准后，在该目录按[非秘密样例](.local-business.json.example)创建 `.local-business.json`，执行 `chmod 600 .local-business.json`。三选一。采用 native 时填入已核的 `schedulingAdopted`、`plcFactsV2Enabled`、`observationEnabled` 布尔值和两角色 actions 字符串数组。样例空权限和关闭开关仅示结构，并非现用值。基础动作、顺序和采用开关须与已有授权匹配。启用观测时可增加 `observationProfileFile`，指向仓外本人 0600 无链接的绝对路径，仅含已核的非秘密投影，字段见[目录校验](Configuration/LocalObservationCatalog.cs)。禁止放入生产者密钥或摘要。
3. 如选择兼容模式，文件全部内容为 `{"source":"compatibility"}`。仅从同级 backend-python/.env 读取 API_PERMISSION_MODE、SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON、SCHEDULING_ADOPTED、PLC_FACTS_V2_ENABLED、OBSERVATION_ENABLED、OBSERVATION_PROFILE_FILE 单行字面量。角色列表为 JSON 数组，模式为 actions。不执行、插值、导入其他设置或自动换源。目录缺失或目标不符提示 `catalog_unavailable`，独立查询仍可用。 也可只写 `{"source":"env"}`，在本目录按[示例](.env.example)填写同七项，执行 `chmod 600 .env`。缺文件或重复来源将拒绝启动。专属 Secrets 仍必需。
4. 在交互终端执行 `dotnet run`。只读预检通过后监听 [健康入口](http://127.0.0.1:18108/health)，显示 `local_read_only`。按 [JS 说明](../frontend-javascript/README.zh-CN.md) 单独启动。需日常真实提交时先 Ctrl+C 停 API，再由本人执行 `dotnet run -- --local-mode=daily`，核对 `local_daily`。重启裸命令恢复只读，重新登录。退出和保存可能真实写库，重启不能撤销，不重试未知结果。
5. 停止两端，将各自选择文件移出工程后恢复原入口。禁止混用管道、并行占用同一端口或用环境变量替换受保护键。非秘密普通设置按命令行、环境、专属 Secrets、开发 JSON、基础 JSON 的优先级读取。

### 两种源码入口的数据库选择

沿用一个应用账号和专属 User Secrets。`SharedDev:ConnectionString` 仅填 `Server`、`Port`（1–65535，兼容 3307）、`Database`、`User ID`、`Password`，与 `SharedDev:Database`、`Account` 及独立核实的 `ServerUuid` 保持一致。API 仍只监听 `127.0.0.1:18108`。连接与存储方式无关，失败不自动换库。

- 只有精确的 `127.0.0.1` 且未指定 CA 时沿用 TLS Required。仅加密，不核服务端身份，限受信本机。
- 单个规范 IPv4 或 DNS 主机名（含 `localhost`）须在同一 Secrets 的 `SharedDev:SslCaPath` 填写仓外受信 CA PEM 绝对路径，文件归当前用户、权限 0600、无链接。回环指定 CA 也使用 VerifyFull。连接串内禁止增加 TLS 选项，不从环境变量或命令行覆盖这些字段。暂拒绝 IPv6 字面值，仅有 AAAA 记录的主机未验证。
- 外置库接入前另批核验可达性、驱动握手、信任链、有效期和 IP 或 DNS SAN 正反例。无法验证时停止。每次连接核 TLS、实例、库名、登录及授权用户名、严格模式、上海时间和事务状态。日常模式要求实例可写。
- 每个进程在只读事务内核对一次 `users` 和 `token_blacklist` 并回滚。旧启动器的独立检查返回 `target_schema_catalog_ok` 或 `catalog_unavailable`（目录受限，退出码 4）。业务依赖在使用时检查。启动通过不证明授权和全部对象已核实。接入前由 DBA 核对来源、含角色的有效权限及触发器，只授目标库 SELECT，日常按需补 INSERT、UPDATE、DELETE。计划内变更后复核受影响路径再恢复写入。

## 本机共库入口（原联合启动器）

仅供已核准的 macOS 开发环境使用。从仓根执行，需下述 .NET SDK、已有 uv 同步的 Python 环境、Node 22 和已按 pnpm 锁安装的正式 JS 依赖。要求已有专用 HOME `~/.local/share/aiis/ARCH-BE-025-r5` 下权限私有的 Development User Secrets 和独立签名材料，隔离模式为 LocalBusinessDevelopment。缺失时停止，不从 Python 复制密码或配置。该启动方式独立于下方的隔离测试宿主。

```sh
(cd platform-world/backend-csharp && dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config && dotnet build tests/AIIS.Backend.Tests -c Release --no-restore)
PY=platform-world/backend-python/.venv/bin/python
LOCAL=platform-world/backend-csharp/scripts/local_business.py
"$PY" -IB "$LOCAL" read-only
```

- 裸调用只显示帮助。将 `read-only` 换成 `check` 只做配置与真实库只读预检。常规选择只读，确认需要真实提交时由本人在交互终端执行 `"$PY" -IB "$LOCAL" daily`。不要同时运行两种模式或另起同端口服务。
- 启动器读取双方页面与操作授权所需字段，将经过验证的观测目录投影经管道交给 C#。目录不可用时关联功能受限。正式 JS 使用 Vite 开发 API、Vue、页面权限校验和固定代理，禁用自动环境加载、mock 及演示账号。打开 [JS](http://127.0.0.1:5190/)，相对路径 `/api/v1` 仅转发至回环 18108 的 Release API。首页和健康 200、匿名 me 401 表示通路正常，不证明业务写入。
- 旧账号仍可能有广权。日常模式操作和退出可能真实写入，禁止双写、重试未知结果或失败换端补写。
- 保存操作并确认无在途请求，在所属终端按 Ctrl+C 联合停止。两端口释放后用 `"$PY" -IB "$LOCAL" read-only` 恢复只读。每次重启重新登录，切回只读不能撤销已提交数据。

## 固定工具链

SDK **10.0.403** / net10.0 / runtime **10.0.14**；FastEndpoints/OpenApi8.3.0、FluentValidation12.1.1、EF Core/Relational10.0.14、Oracle MySql.EntityFrameworkCore10.0.12 / MySql.Data26.10.0、Serilog.AspNetCore10.0.0 / File7.0.0 / Compact3.0.0。测试使用 Test SDK18.11.0、MSTest4.5.2、MVC Testing10.0.14。精确直接版本归 [Directory.Packages.props](Directory.Packages.props)，三个项目分别保留锁文件；global.json 禁止 roll-forward/preview，NuGet.Config 清除继承源，默认使用华为云 NuGet 镜像，可用 --source 切回 nuget.org。

## 开发启动

未配置 User 时退出 1。仅在已批准的独立 HOME 中启用 User，设置 `Modules:User:Store=SharedDev`。开发 User Secrets 的工程 ID 为 `aiis-ics-arch-backend-dotnet-dev`。不要打印、提交或复用密钥。旧 `Modules:Plan:Enabled` 可省略，false 无操作，true 拒绝启动。修改模块设置后重启。此隔离入口不读 .env，不自动建表。

下列目标仅用于专属回环验证，不能混用。TaskPlan 模式须设 `Modules:Task:Enabled=true`，可另设 `Modules:PlanWorkflow:Enabled=true`。FullApi 模式还需将 `Urls` 精确设为表中 HTTP 地址。

| SharedDev:Isolation | MySQL | Database | Account | API |
| --- | --- | --- | --- | --- |
| TaskPlanDevelopment | 127.0.0.1:3327 | be026_dev | be026_dev_web | http://127.0.0.1:18108 |
| TaskPlanVerification | 127.0.0.1:3328 | be026_qa | be026_qa_web | http://127.0.0.1:18108 |
| FullApiDevelopment | 127.0.0.1:3329 | be028_dev | be028_dev_web | http://127.0.0.1:18128 |
| FullApiVerification | 127.0.0.1:3330 | be028_qa | be028_qa_web | http://127.0.0.1:18129 |

在本目录锁定还原后执行 `dotnet run`。仅 Development、HTTP 127.0.0.1。默认端口 18108。[Swagger UI](http://127.0.0.1:18108/docs) 使用 /openapi.json，与 /openapi/v1.json 相同。GET /health 仅说明进程存活。终端简洁文本，logs/backend-*.jsonl 为 JSON Lines。查看[操作与权限](../../contracts/pw-api-index.zh-CN.md)。

本机源码 Development 终端为简洁单行文本，其他环境 stdout 与 `logs/backend-*.jsonl` 均为紧凑 JSON Lines，10MiB 轮转、保留5文件，host关闭处置并flush。LoggingOptions__Directory 可指定日志目录。请求记录方法、路由及状态码。提交确认后记录操作、身份及结果，不记录正文、SQL 参数、口令或连接串。

## 全模块隔离验证

1. 在下方 SharedDev 示例中整体替换隔离类型、目标库、账号、实例 UUID 和密钥。将 `Urls` 设为本轮表中地址。仅用本轮专属库和账号，按用例核实最小授权。退出撤销写入由 `SharedDev:AllowLogoutInsert` 单独控制，该开关不限制其他业务写入。
2. 在 `Modules` 下逐项设置 `Enabled=true`。全量组合除 User 外包含 `Task`、`PlanWorkflow`、`Performance`、`Service`、`UserManagement`、`Project`、`SystemDictionary`、`Scheduling`、`Quality`、`Maintenance`、`Acquisition`、`Observation`、`Energy`、`ControlAgent` 和 `SchemaMaintenance`。PlanWorkflow 依赖 Task，Performance 依赖 PlanWorkflow，Energy 依赖 Observation。缺少开关时对应模块关闭。模块注册与请求准入分别核验。
3. 排班和采集另需各自的 `Modules:Scheduling:Adopted` 和 `Modules:Acquisition:Adopted`。未采用时拒绝相应业务请求。采集消费者授权由 `Modules:Acquisition:CredentialsFile` 指定私有绝对路径，按消费者、PLC、DB 和操作核验。观测和能耗使用 `Observation:ProfileFile` 指向程序目录外的私有配置，目标实例与库须匹配。禁止提交凭据文件或将其放入发布目录。
4. 重启后查看本轮 `/docs` 和 `/openapi.json`，按[操作索引](../../contracts/pw-api-index.zh-CN.md)核对 189 项常规操作与 51 项 Integration。不要从分组名称推断免认证。按接口核实会话、角色、来源登记、租约与服务凭据。会话不能跨端使用，每笔只由一端提交。结果未知时先按业务键核账，不得重试或换端补写。

结构检查 PW209 只读。PW210、PW211 在模型表齐备时可返回零创建，缺表时正式 C# 拒绝补建，补表成功只在测试替身中验证。无开关授予 DDL。控制代理、PLC 和外部集成仅限隔离合成验证，不代表现场执行、生产采用或发布许可。业务时间按上海时区及原精度处理，控制代理授权协议到期值使用 UTC `Z`。

## 锁定还原与无库回归

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --configfile NuGet.Config --locked-mode
dotnet build AIIS.Backend.Api.csproj --no-restore
dotnet build tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --no-restore
dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```

计划回归应核对未登录访问 `GET /api/v1/plans` 被拒绝，授权查询返回 `taskNo`。写入使用 `POST /api/v1/plans/upsert`。旧 `POST /api/v1/plans` 不再提供。

## 独立认证验证

[ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) 只在 [测试宿主](tests/AIIS.Backend.AuthHost/Program.cs) 启用登录、当前身份、换发、退出。正式入口不加载该夹具，不能通过修改前端 env 获得登录服务。禁止切换 5190、共库或混接 Python。宿主使用内存账号、标准 bcrypt、每次随机 HS256 密钥，access 有效 15 分钟，refresh 有效 1 天。旧 refresh 可重复使用，原版 JS 退出只撤销当前 access。重启会清空账号及撤销记录，不支持持久化、跨实例或用户库互认。

在仓根 `.local/<当前任务标识>/` 内准备两个独立副本。C# 仅复制源码、工程、锁、NuGet.Config、global.json、无秘密的默认 appsettings.json 和启动 profile。原版 JS 使用 pnpm 及原锁安装，排除 .env 和用户配置。用隔离 HOME、DOTNET_CLI_HOME、TMPDIR、NUGET_PACKAGES 和最小 PATH，在 C# 副本执行上方还原、编译和无库测试。macOS 另需 Node 22、lsof、Playwright 和 Chrome。将 AUTH_JS 指向 JS 副本，AUTH_PLAYWRIGHT 指向已安装的 Playwright 模块目录，AUTH_CHROME 指向 Chrome 可执行文件。不要在项目中安装自动化依赖。

```sh
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
node tests/scripts/auth-check.mjs browser
```

[脚本](tests/scripts/auth-check.mjs) 分别检查 HTTP 合同、正式入口无库边界和原版浏览器。它选择空闲回环端口，以匿名管道传入四个随机口令，设置独立的 legacy 或 actions 权限，并在结束时关闭所属服务。浏览器轮只放行温度曲线页面，禁用 mock 与演示账号。此测试宿主不提供设备业务接口。只验证认证交互，不应记录 HAR、令牌或口令。

## 共享认证 SharedDev（仅开发隔离验证）

只启用 User 时，业务入口为登录、当前身份、刷新和退出。两端分别登录，按角色核对 legacy/actions。独立认证库及其初始化、管理和清理命令已退出，缺少 SharedDev 时不回落。

只在获批轮次的独立 HOME，用私有生成器将以下结构替换完整后经标准输入交给 `dotnet user-secrets set --project AIIS.Backend.Api.csproj`。不复制既有配置，不传命令行秘密。User Secrets 未加密，限制文件权限。禁用旧 UserDatabase 和 Auth 签名设置，禁止 SharedDev 节的环境变量、命令行和 appsettings 覆盖。两把密钥分别随机生成至少 32 字节后 Base64 编码，按实例组及数据库独立，禁止跨模式复用。退出写入默认为 false，只读下有效退出返回 503。仅在获批的合成库退出测试中设置 AllowLogoutInsert 为 true。

```json
{
  "Modules": {"User":{"Enabled":true,"Store":"SharedDev"}},
  "SharedDev": {
    "Isolation":"Development",
    "ConnectionString":"Server=127.0.0.1;Port=3325;Database=be025_dev;User ID=be025_dev_ro;Password=<随机十六进制>",
    "Database":"be025_dev","Account":"be025_dev_ro","ServerUuid":"<实例 UUID>",
    "SigningKeyBase64":"<签名>","BindingKeyBase64":"<绑定>"
  }
}
```

上例仅用于认证隔离。对应验证轮使用 Verification、3326、be025_qa 和 be025_qa_ro。追加账号后缀换为 _web。连接串仅允许示例五个规范字段各一次，密码不含分号。使用 Development profile 执行 `dotnet run`，仅监听 127.0.0.1:18108。借出连接后检查加密、实例、库及登录和授权账号名、严格模式、上海会话偏移与两表结构。TLS Required 不验证证书与主机身份，仅限可信回环。DBA 另核对授权主机、实际授权及触发器，仅认证模式需要 users 和 token_blacklist 的 SELECT，启写只增加后者 INSERT。省略 Isolation 时只允许 3307，真实读取与写入均待另批。

登录按列排序规则等值匹配，凭据使用库内原名。Python UTF-8 bcrypt $2b$（本实现接受成本 04–16）上限 72 字节，原 JS 另限制 6–20 字符。HS256 access 900 秒，refresh 86400 秒。退出先独立提交 access，空正文不撤销 refresh。带同身份有效 refresh 才追加第二条。第二步失败不回滚第一条。只保存 pw-cs- 前缀的 jti 和上海秒值。遇到提交结果未知须复核，禁止假定撤销已完成。

删除后完整复刻原行、恢复备份或重新启用账号可能恢复旧票。恢复、重置自增或重导前停所有共享实例、轮换两把密钥并要求重登，无法保证则禁止接入。真实启写前核实 Python 与外部清理均按上海时间且不会提前删撤销，否则维持只读。保留有效撤销，增长另行治理。回退时停止进程并撤回共享启用配置，按需由 Owner 轮换密钥、撤回权限，不自动切换模式。

# C# 后端开发与隔离验证

[Python 与 C# 后端配置对照](../docs/backend-configuration-guide.zh-CN.md)仅供 SharedDev 配置映射参考。旧匿名计划和独立认证说明已过时，启动以本文为准。

[English](README.md) · [ARCH-BE-028 r4](../plans/ARCH-BE-028-csharp-full-api-parity/spec.md)

C# 全模块隔离候选覆盖 54 组、240 项公开操作，其中 51 项 Integration。正式入口仅用 SharedDev。需要补表时 C# 拒绝执行 DDL。尚未终验，未切换前端、真实库或现场设备。

同一环境两端共用一个 MySQL 业务库和同一组表，不设常驻第二库。共享库结构变更只走显式获批的 Python Alembic 迁移链。C# EF Core 仅映射既有结构，不自动建表、迁移或另建迁移链。计划按 `taskNo` 对应 `plan_main.task_no`。接入前核验目标库身份、权限与模块所需结构，日常读写不锁定全库 revision。

## 固定工具链

SDK **10.0.403** / net10.0 / runtime **10.0.14**；FastEndpoints/OpenApi8.3.0、FluentValidation12.1.1、EF Core/Relational10.0.14、Oracle MySql.EntityFrameworkCore10.0.12 / MySql.Data26.10.0、Serilog.AspNetCore10.0.0 / File7.0.0 / Compact3.0.0。测试使用 Test SDK18.11.0、MSTest4.5.2、MVC Testing10.0.14。精确直接版本归 [Directory.Packages.props](Directory.Packages.props)，三个项目分别保留锁文件；global.json 禁止 roll-forward/preview，NuGet.Config 清除继承源、仅官方 nuget.org。

## 开发启动

未配置 User 时退出 1。仅在已批准的独立 HOME 中启用 User，设置 `Modules:User:Store=SharedDev`。开发 User Secrets 的工程 ID 为 `aiis-ics-arch-backend-dotnet-dev`。不要打印、提交或复用密钥。旧 `Modules:Plan:Enabled` 可省略，false 无操作，true 拒绝启动。修改模块设置后重启。服务不读 .env，不自动建表。

下列目标仅用于专属回环验证，不能混用。TaskPlan 模式须设 `Modules:Task:Enabled=true`，可另设 `Modules:PlanWorkflow:Enabled=true`。FullApi 模式还需将 `Urls` 精确设为表中 HTTP 地址。

| SharedDev:Isolation | MySQL | Database | Account | API |
| --- | --- | --- | --- | --- |
| TaskPlanDevelopment | 127.0.0.1:3327 | be026_dev | be026_dev_web | http://127.0.0.1:18108 |
| TaskPlanVerification | 127.0.0.1:3328 | be026_qa | be026_qa_web | http://127.0.0.1:18108 |
| FullApiDevelopment | 127.0.0.1:3329 | be028_dev | be028_dev_web | http://127.0.0.1:18128 |
| FullApiVerification | 127.0.0.1:3330 | be028_qa | be028_qa_web | http://127.0.0.1:18129 |

在本目录锁定还原后执行 `dotnet run`。仅 Development、HTTP 127.0.0.1。默认端口 18108。[Swagger UI](http://127.0.0.1:18108/docs) 使用 /openapi.json，与 /openapi/v1.json 相同。GET /health 仅说明进程存活。终端简洁文本，logs/backend-*.jsonl 为 JSON Lines。查看[操作与权限](../../contracts/pw-api-index.zh-CN.md)。

Development 终端为简洁单行文本，其他环境 stdout 与 `logs/backend-*.jsonl` 均为紧凑 JSON Lines，10MiB 轮转、保留5文件，host关闭处置并flush。LoggingOptions__Directory 可指定日志目录。请求记录方法、路由及状态码。提交确认后记录操作、身份及结果，不记录正文、SQL 参数、口令或连接串。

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

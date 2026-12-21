Task ID: ARCH-BE-011
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 2026-12-21 Development dev011 交主协调启动全新 Verification，待独立复核与 Human Owner 终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# Development 实施与自检

Human Owner 已批准 [r3](spec.md)，批准记录 SHA256 e4d1ef6215573c7e9215f2e0592a704d021d8b0660baa23f2af2801ba2095726。只读复核 r1、r2 附件 SHA256 分别为 42ee4cae54b3ef9ee0d7dfaffa5714624f8fe3e557602aca741772453ccfbc5d、0adfac22bc1ba936b5a70ac0234c9355f68f31ab06b3104a345c5568036b93b9。历史审计仅见 spec 第 5 节及原附件，未复跑。007、008 及并行工作保留。

## 正式树与文件

/Users/jason/Desktop/DreamCode/aiis-ics-arch，HEAD 02791c400e42283d85a4cc9cba2d37a1e203aaa0 上未提交工作树。Development 仅写本文件、根 CODE_INDEX.md 及 platform-world/backend-csharp/ 下列文件。PLAN 和计划目录的机械同步由主协调负责。

- AIIS.Backend.Api.csproj、Properties/launchSettings.json、Program.cs、Configuration/StartupConfiguration.cs、Infrastructure/Logging/BackendLogging.cs。固定 ID 与唯一开发 profile。复用原生 CreateBuilder 及原 Options，端点构造前定位已知失败，区分两项超时与连接串。开发文本，其他 stdout 与全部日志文件 JSONL。
- tests/AIIS.Backend.Tests/ 下 Configuration/NativeConfigurationTests.cs、Contracts/HttpTests.cs、Contracts/LoggingTests.cs、Fixtures/ApiFactory.cs。AssemblyInitialize 在 WAF 前隔离 APPDATA，真实子进程按当前程序集和临时端口测试，原无库断言保留，配置失败按进程退出码和脱敏输出验证。
- README.md、README.zh-CN.md、CODE_INDEX.md。一次配置、覆盖规则、生产边界、锁定命令与原 B 环境分开说明。

正式目录下 git ls-files -co --exclude-standard -- '*.cs' '*.csproj' '*.props' '*.json' NuGet.Config 的 43 项与隔离 src/ 逐文件字节一致。按相对路径排序，每行小写 SHA256、两个空格、路径和 LF，再求 SHA256 为 bd98874dbf223e28fc85011b27497097f1d316c03f719b802fc8546e2e3e310a。API 与测试输出内 AIIS.Backend.Api.dll 均 e081092d8724f8e1b93bef990913afac241200aa9bbe9bfb8c7a2f6c0e022e20。正式树无构建覆盖，首次运行需重建。

## DEV self-check

macOS arm64，/usr/local/share/dotnet/dotnet --version 10.0.403，runtime 10.0.14。私有根 D 为 .local/ARCH-BE-011/dev-eCP5pcge/。D/run 在 src 使用 env -i，仅沿用 HOME 与 PATH，独立 TMPDIR、APPDATA、CLI home、NuGet packages/http/plugins/scratch，禁遥测、证书生成和编译服务器。未复制旧产物或用户配置。以下成功命令均为退出 0，另注失败。

1. 初次官方还原沙箱 DNS NU1301。提权后官方源 TLS EOF 自动重试成功。期间备用 cache 只读核对本机 81 个锁定包 metadata 官方源及 contentHash，逐包 SHA512 对照同目录校验文件，隔离副本另做 API locked restore -p:NuGetAudit=false 与 build 成功。备用基线沙箱进程 4810 无响应，核对父进程后 TERM 退出 143。正式候选使用官方还原的 pkg。改动前 dotnet build --no-restore 后直接 dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll 缺配置复现 OptionsValidationException 和堆栈，退出 134。
2. 写前仅针对空白私有 APPDATA 执行 dotnet user-secrets list --id aiis-ics-arch-backend-dotnet-dev --verbose，并用 SDK csc 编译 D/probe.cs 调用 ASP.NET Core PathHelper.GetSecretsPathFromSecretsId。两者均解析到 D/store/Microsoft/UserSecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json。dotnet user-secrets set 'Database:ConnectionString' '<合成值>' --project AIIS.Backend.Api.csproj 仅一次。校验脚本首次未处理 UTF-8 BOM 退出 1，改用 utf-8-sig 后不重写，逐字符比对空格、双引号、#、$、分号一致。
3. dotnet restore --configfile NuGet.Config --locked-mode 和 dotnet restore tests/AIIS.Backend.Tests --configfile NuGet.Config --locked-mode，后者再加 --force 复核。dotnet build tests/AIIS.Backend.Tests --no-restore 成功，最终两项 NU1900 警告，官方漏洞数据查询不可用，未证明依赖安全。无包、锁或源变化。dotnet msbuild -getItem:Content,None -getProperty:UserSecretsId 确认固定 ID，appsettings.json 空串且 PreserveNewest，profile 两种复制均 Never，无 secrets 项。
4. dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'。首轮 11/12，旧 WAF 断言期待未捕获 Options 异常，受控退出使其看到 disposed host。改用当前 DLL 实测空值和畸形值，最终两轮 13/13。含原生冲突设置 base、Development JSON、secrets、环境、CLI 与显式空 CLI，程序集 ID，禁用路由、无库拒绝、日志 64 行及 10 MiB 滚动保留 5 文件。
5. D/run python3 D/check.py（D 用绝对路径）顺序执行 dotnet run --no-build、加 --no-launch-profile 或直接 DLL，CLI 覆盖 --Urls=http://127.0.0.1:<空闲端口> 与独立日志目录。成功只 GET /health、/openapi/v1.json，200 且校验响应，按所属组 TERM 后等待退出 0。缺配置退出 1，验证事件 configuration_invalid、database_configuration_invalid、环境和键，开发单行文本，部署逐行 JSON，已初始化文件逐行 JSON，SDK profile 提示单独排除，输出未发现合成标记、密码或堆栈。下表 PID 为启动命令进程。

| 场景 | PID/端口 | 退出 |
| --- | --- | --- |
| Development 写前缺项 | 15919/51958 | 1 |
| 默认 profile 覆盖继承的两个 Production 名称、另开进程恢复 | 16359/52208、16365/52236 | 0、0 |
| 环境空值、不可解析值 | 16381/52256、16389/52259 | 1、1 |
| CLI 覆盖坏环境、空 CLI 覆盖好环境 | 16405/52260、16420/52272 | 0、1 |
| 无 profile 默认 Production、另给外部连接 | 16436/52273、16438/52274 | 1、0 |
| 直接 DLL 默认 Production、Staging、Staging 外部连接 | 16456/52290、16457/52295、16458/52299 | 1、1、0 |
| Production 非整数命令超时、开发连接超时 4 | 16464/52314、16479/52315 | 1、1 |
| 再用 dotnet run --no-restore 走开发编译入口 | 17168/52548，pgrep -P 确认 API 17187 | 0 |

git diff --check、双语 README 与两份索引本地路径检查通过。仅原匿名三接口切片，启动成功不证明任何数据库、时区或读写兼容性。未访问真实 secrets、配置、数据库、Python、设备，未运行 MySQL 测试、Docker、部署、打包或 Windows。开发机需自行配置已授权的隔离目标。未提供 QA 或终验结论。

## 临时资源

进程已结束，ps 复查无本次 API 或 4810。无容器、工作树副本以外的 Git 资源或常驻服务。D 完整保留隔离工程、缓存、脚本、日志、合成 store、构建和测试输出供交接追溯。独立 QA 另建私有根。终验后主协调核对无端口、PID 与证据依赖再定向回收 D。

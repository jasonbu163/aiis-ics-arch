Task ID: ARCH-BE-020
Revision: r5
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-020 r5 正式树已一次换版，保留原生只读。交 fresh-context Verification 仅审入口、差异与脱敏证据。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

历史 r2 Handoff: ARCH-BE-020 r2 F-R2-QA1-001 返工已整合，交 fresh-context Verification QA2，待 Human Owner 终验。

# r1 Development 实施与自检（历史）

历史 r1 Handoff: 2026-12-22 dev020 返工交接，保留 QA1 失败记录，请启动 fresh-context QA2，待 Human Owner 终验。

[批准规格](spec.md) SHA-256 为 `b5fbe349d55866bba211e7c8194304403dabcad0a7a38373f593a4770ba81577`，正式树基于 `73643694d1ea3593cb93cd471f38ada4eb8f2008`，修改未提交。保留并行目录和其他项目变更。

## AC01 与交付范围

在 platform-world/backend-csharp/ 写入 18 项。

- .env.example、.env.docker.dev.example、.env.docker.prod.example。三个跟踪候选与对应三个忽略实值名逐个核对。发布与构建剔除 .env* 项，两工程 bin 中无配置样本或实值文件。
- AIIS.Backend.Api.csproj、Directory.Packages.props、packages.lock.json、tests/AIIS.Backend.Tests/packages.lock.json。仅增 API 直接 DotNetEnv 3.1.1、测试引用边与传递项 NETStandard.Library 1.6.1、Microsoft.NETCore.Platforms 1.1.0、Sprache 2.3.1，保留其他版本。
- Program.cs、Properties/launchSettings.json、Configuration/StartupConfiguration.cs、Configuration/DotEnvConfiguration.cs、Configuration/ConfigurationSources.cs、Infrastructure/Logging/BackendLogging.cs。保留唯一开发 profile，移除重复 URL。按层选取来源，内存注入已选中的连接和地址。ApplicationStarted 逐地址提供开发文档链接及 API 前缀。拒绝零长度文件以避免等待命名管道。
- tests/AIIS.Backend.Tests/Configuration/DotEnvConfigurationTests.cs、同目录 StartupAddressTests.cs、README.md、README.zh-CN.md、CODE_INDEX.md。

## AC04 隔离和依赖

macOS arm64，SDK 10.0.403。D 为仓根 .local/ARCH-BE-020/dev-r1/。git ls-files 与 rsync 建 D/src，仅从正式工作树复制已跟踪文件。D/run 经 env -i 使用 D 下独立 HOME、APPDATA、TMPDIR、CLI home、包缓存及 scratch，禁遥测、共享编译及在线审计。未读取真实 .env、用户 Secrets 或访问 MySQL。旧依赖按两份锁中 contentHash 和 .nupkg.metadata 官方来源核对后复制到私有缓存。官方 NuGet 在线强制重算遇沙箱 DNS NU1301，使用主协调 HTTPS 获取的四个官方 .nupkg 隔离缓存。未更改 NuGet.Config。未运行漏洞审计。

以下命令在 D/src 运行，locked restore 和 build分别对 API 和测试项目执行。最初误用 LoadOptions.LoadContents 导致 CS1061，改用 Env.LoadContents(text, Env.NoEnvVars())。VSTest 初始运行遇沙箱禁止 TCP 绑定，改在获准的隔离副本重跑。

```bash
dotnet restore tests/AIIS.Backend.Tests --configfile NuGet.Config --force-evaluate --source "$D/../official"
dotnet restore "$target" --configfile NuGet.Config --locked-mode
dotnet build "$target" --no-restore
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
```

上述命令最终均退出 0，target 分别为 AIIS.Backend.Api.csproj 和 tests/AIIS.Backend.Tests，均 0 警告 0 错误。首轮 39/39，补充美元符注释用例、修正大小写 Urls 冲突检查与早期错误脱敏后 40/40，0 跳过。最终测试第一次自动审批超时，依提示重试通过。离线镜像只含官方包，最终两次 locked restore 只用仓内 NuGet.Config 和隔离已校验缓存。

## AC02 与 AC03 进程验证

D/run python3 ../probe.py 只传入独立合成凭据。所有测试端口仅回环，额外的占用冲突由脚本自己绑定。检查每个成功实例的健康 alive、双 JSON 200 与内容相同、Swagger 索引状态和无库非法分页。核对 stdout、stderr 和文件无合成标记或异常正文，非开发 stdout 和落盘日志逐行解析 JSON。每个预期配置失败实例退出 1，且没有启动成功事件。

- 开始核对 18108 时用户原服务仍在，未改动。首轮 dotnet run --no-restore 改端口 51888，26 场景退出 0。最终复核时默认端口已空闲，原样复制合成模板后 dotnet run 成功，日志为 DatabaseSource=DotEnv、API=http://127.0.0.1:18108/api/v1、Swagger=http://127.0.0.1:18108/docs，/docs/index.html 返回 200、pageSize=101 返回 422。另一次修改 BACKEND_PORT 的 dotnet run 为 53072，双 --urls 为 53149 和 53150，均逐一验证。关闭模块的 53112 无 Plan 路由，分页请求 404。Production 53167 和 Staging 53175 的 UI 404，启动日志不附 Swagger。占用 53215 安全退出。所有测试进程均已结束。
- 53118 UserSecrets 胜过文件，53124 进程胜过空 Secrets，53130 CLI 胜过残缺进程组，53236 高层覆盖低层坏值。同层连接冲突、缺组、空串 CLI/Secrets、重复键、未知键、变量展开、时区、环境和 DEBUG 错配、链接、FIFO、Kestrel 额外端点、冲突 URL 均拒绝。Docker 模板仅模拟环境，两个通配监听均拒绝。改为回环、未监听 MySQL 占位后，53185 和 53192 分别验证开发及生产。
- 最终整套探针至第 36 场景因预期分类错误退出 1。非工程目录没有 appsettings，实际忽略了伪 Python .env 并首先报告 business_timezone_invalid，原探针预期为 database_configuration_invalid。只修正探针并用 D/run python3 ../probe-tail.py 补跑末 5 项，退出 0。父目录、输出目录、伪 Python 目录和非开发环境伪文件均未采用，53734 环境 JSON 及 53744 文件覆盖环境 JSON 通过。去重共 39 场景。

## 一致性、风险和资源

在正式 backend-csharp 运行 python3 "$D/audit.py" 及 git diff --check -- . 均退出 0。逐链接检查双语 README 与 CODE_INDEX。57 项实际源码、配置、锁、模板及文档按相对路径排序，逐行 SHA-256、两个空格、路径及 LF。正式树与隔离候选逐字节一致，清单 SHA-256 为 `cc54628caf5b21bb3b0ee4eec79951944e9f669737926ff752377d68bb29dd25`。

正式源码已整合，新启动前仍需本机还原官方依赖并按 README 自行选择配置。已有 User Secrets 会覆盖文件，无库检查不证明读写、时区、表结构兼容或真实凭据有效。未操作 Docker、发布、部署、真实配置、数据库和设备，未改动现有用户进程。请交 fresh-context Verification 独立复核。

D 下合成 .env 与模拟 Secrets 已清除，测试服务已停止。D 内副本、缓存、脚本、日志、清单、构建和测试目录保留供独立复核。主协调另管同任务 official、cache 和 notifier。终验且证据持久化后由主协调按归属清退，无新分支、worktree、容器或数据库资源。

## QA1 后返工交接 · 2026-12-22

同一批准 r1，基于前述工作树和 57 项交接清单，完整保留 [QA1](checklist.md) 原判定（返工前 SHA-256 为 `3b09922f071a2228fa07429274b779582804c26298bcbd30afaf533206154b6e`）以及 dev-r1 副本和清单。此次仅在正式 backend-csharp 续改四个文件。

- F-QA1-001。Configuration/ConfigurationSources.cs 按提供程序倒序识别显式 null。缺项才用默认监听，选中空值拒绝启动。
- F-QA1-002。Configuration/StartupConfiguration.cs 在原生绑定前校验 Plan 开关及两个超时，拒绝无效值和显式 null。保留既有数据库错误分类。
- F-QA1-003。Infrastructure/Logging/BackendLogging.cs 和上述启动配置在日志创建前拒绝空白目录并核实目录可写。探测文件独占创建、关闭即删。不可用目录仅以当前环境控制台格式报告 log_directory_invalid，不向无效目录写日志。
- tests/AIIS.Backend.Tests/Configuration/StartupAddressTests.cs 新增 6 项，覆盖缺项与 null 的区别、更高优先级覆盖、Plan 和超时绑定、空与不可用目录。

本节 F 为 .local/ARCH-BE-020/dev-fix1/，重新从正式树 git ls-files -co --exclude-standard 建立 src。与上节同样的 env -i、SDK 和私有包副本，未变更依赖。F/build 在 F/src 依次对两个工程执行前述 locked restore 和 build --no-restore，全部退出 0，0 警告、0 错误。首次沙箱 VSTest 绑定失败。获准后 F/run dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL' 退出 0，46/46 通过、0 跳过。F/run python3 ../probe.py 退出 0，55 个独立进程场景通过。

- Development、Production、Staging 各自验证非法 Plan、空串、空白及普通文件下不可创建的日志路径，均退出 1，无启动成功、合成值、异常栈。开发为文本，其余 stdout 逐行 JSON。Urls、Plan、命令超时 JSON null 分别报固定分类。文件覆盖下层 null 后 55281 开启 Plan，55293 关闭 Plan，核实真实路由和文档集合。原 39 场景全量重跑，包括 18108 默认、55287 自选和 55317/55318 双监听。
- 正式 backend-csharp 的 python3 "$F/audit.py"、git diff --check -- . 均退出 0。正式源码和受验副本同一 57 项按上节算法复核，返工清单 SHA-256 为 `9019936a4b0175d5a7aa50917ce5e0dd28ee5845ce856564230e27b0a56510a2`。仍未提交。未接触真实配置、MySQL、Docker、部署或既有服务。日志目录验证只说明启动时可写，不能保证运行中磁盘空间或后续权限。

返工测试进程均已停止，已清理合成 .env 和模拟 Secrets。F 及原 D 的隔离源码、缓存、脚本、清单、日志和构建结果保留至 Human Owner 终验后由主协调核实并定向清退。请基于返工清单启动全新独立 Verification。

## ARCH-BE-020 r2 · 2026-12-22 Development developer_handoff

按 [r2 批准规格](spec.md) SHA-256 `c6d0aa69d564799da520d0e30cc8d5b593a2f818002c06cd5131a2be78201328` 实施。正式工作树 HEAD `73643694d1ea3593cb93cd471f38ada4eb8f2008`，未提交。写回前两次核对 dev-fix1/source.sha256 的 57 项 r1 内容。相对 platform-world/backend-csharp/ 共 17 项差异，另更新本记录。

- 删除 .env.example、.env.docker.dev.example、.env.docker.prod.example、Configuration/DotEnvConfiguration.cs、tests/AIIS.Backend.Tests/Configuration/DotEnvConfigurationTests.cs。
- AIIS.Backend.Api.csproj 保留 .env* 排除。Directory.Packages.props、packages.lock.json、tests/AIIS.Backend.Tests/packages.lock.json 回到 HEAD 内容，移除 DotNetEnv、Sprache、NETStandard.Library、Microsoft.NETCore.Platforms 及对应边。
- Configuration/ConfigurationSources.cs、Configuration/StartupConfiguration.cs、Configuration/BackendOptions.cs、Program.cs。读取框架来源并区分 null，集中校验环境、时区与监听。仅缺失 Urls 时直接指定服务器回环地址。保留现有日志与选项验证。tests/AIIS.Backend.Tests/Configuration/StartupAddressTests.cs 加入零端口和空地址项。
- README.md、README.zh-CN.md、CODE_INDEX.md 同步原生配置与迁移说明。

### DEV self-check

工作目录 D 为仓根 .local/ARCH-BE-020/dev-r2。D/run 在 D/src 清空继承环境，隔离 HOME、APPDATA、CLI、缓存、临时目录，关闭在线审计和共享编译。以下最终命令均退出 0。

1. AC01/04。固定 SDK 10.0.403。最初对首包直接比较归档 SHA512 和锁内 contentHash 不一致，未据此认定包已验证。改用 qa-r1/feed 排除上述四包后的 82 个本地包。两工程分别经 `./run dotnet restore <工程> --source "$PWD/feed" --configfile NuGet.Config --force-evaluate` 生成锁。正式树 `git diff --exit-code` 核对两锁与中央版本无漂移。D 下 `./build` 依次执行 API 与测试工程的 `dotnet restore <工程> --configfile NuGet.Config --locked-mode` 和 `dotnet build <工程> --no-restore`，零警告零错误。SDK 初始化有 CSSM 与工作负载提示，未更新工具链。VSTest 初次沙箱绑定失败，获准回环后 `./run dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'` 最终 32/32 通过。
2. AC01。隔离根有合成 .env 时 `./run dotnet msbuild -t:ComputeFilesToPublish -getItem:ResolvedFileToPublish` 生成 manifest 共 50 项，未见 .env、Secrets、标记或 DotNetEnv。两工程 bin 扫描无旧库、合成标记或 .env 文件。未实际发布。
3. AC02/03。D 下 `./run /usr/bin/python3 ../probe.py` 39 组，`./run /usr/bin/python3 ../extra.py` 5 组。先确认 65534 空闲，隔离进程一次性 dotnet run 不落 Secrets，user-secrets set 一次后两次 dotnet run 共用同一值。CLI、环境、Secrets、分环境及基础 JSON 优先级和空值覆盖符合预期。仅旧文件、仅旧分键、生产仅 Secrets 均退出 1。有效及损坏 .env 不影响原生配置。Development、Production 回环模拟含特殊字符，Staging 与 Production 无 UI 或 Swagger 链接。应用 Urls 覆盖 ASPNETCORE_URLS，完全缺失且有 ASPNETCORE_HTTP_PORTS 时仍回环 18108。验证默认、自选、双地址、/health、/docs 和 JS、两个 OpenAPI JSON、pageSize=101 返回 422、关闭 Plan 返回 404。空或 null 地址、通配、额外端点、环境冲突、非法 Plan、超时、时区、日志目录、JSON 与占用端口均退出 1 且无成功事件。检查启动来源、停止、JSONL 和脱敏。
4. AC04。D 下 `python3 audit2.py apply verify` 按差异整合并核验链接和文件，后续只用 `python3 audit2.py verify`。52 项正式文件与 D/src 一致，D/source.sha256 摘要为 `2d633d6a590b80828adcee37362ad5256be4536566ec452f9fc0e60033d3834b`。仓根 `git diff --check -- platform-world/backend-csharp` 通过。

交独立 Verification 仅复核 r2，保留旧 QA 历史。正式源码可按 README 重新构建，旧 bin 不作为交付证据。使用旧 .env 的开发者需自行改用原生配置。未读改真实配置或凭据，未访问数据库、操作 Docker、部署、发布或验证 Windows。当前仅证明隔离无库行为，无法推断业务可共库或目标环境已更新。

临时资源收尾。进程和回环监听已释放，合成 .env、临时环境 JSON、测试 Secret 已移除。D 保留候选、缓存、脚本、日志与证据供独立复核，终验并持久化证据后由主协调定向清退。r1 资源未清退。

## ARCH-BE-020 r2 · F-R2-QA1-001 修复后 developer_handoff

批准摘要仍为 `c6d0aa69d564799da520d0e30cc8d5b593a2f818002c06cd5131a2be78201328`，QA1 checklist 摘要 `ae582919661dfb4182f651f6c9eb1807cb174261ef11ae3bc73009fa255fdda6`。保留 QA1 失败和原开发证据。正式工作树 HEAD 仍为 `73643694d1ea3593cb93cd471f38ada4eb8f2008`，未提交。相对首次 r2 交接仅修改本记录和下列两项。

- Configuration/BackendOptions.cs 用 DbConnectionStringBuilder 在解析副本预置 Port，识别未加引号的显式空值。原始连接串仍交 MySql.Data 解析并校验 1–65535，不改写实际端口。SHA-256 `d85300a62beb1efb6793fe3d9857a1879470a5929510164d2ba61656c54e205f`。
- tests/AIIS.Backend.Tests/Configuration/NativeConfigurationTests.cs 增加 10 个边界、重复键、引号密码和省略端口默认 3306 用例。SHA-256 `da2e8ec19964d61ddd780385ceca6aa41d59209ea381c89ba79850c5c402adb6`。

DEV self-check 在 .local/ARCH-BE-020/dev-r2-fix1/ 复用前述隔离方式和本地包，SDK 10.0.403。先执行 `./run dotnet restore tests/AIIS.Backend.Tests --locked-mode --source "$PWD/feed" --configfile NuGet.Config`，再执行 `./build`，两工程锁定还原及构建退出 0，零警告和错误。`./run dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'` 退出 0，42/42 通过。

`./run /usr/bin/python3 ../probe.py`、`./run /usr/bin/python3 ../extra.py`、`./run /usr/bin/python3 ../ports.py` 最终分别退出 0，39 + 5 + 22 组通过。端口专项初次汇总误含超时错误日志，退出 1，限定本组逐例断言后重跑见 ports-final.log。QA1 六例均退出 1，固定 database_configuration_invalid 与 Database:ConnectionString，无启动事件、合成秘密或堆栈。验证 CLI、进程、Secrets、环境 JSON 的非法生效值与合法高层覆盖，省略、3306、1、65535 和引号内含 Port=; 的密码均可启动。

`python3 integrate.py` 写回前核对原 52 项且只允许两处差异。正式源码目录执行 `sha256sum -c` 核对本轮 source.sha256 全部 52 项一致，清单 SHA-256 `798fee354528c36f6337840eeab687f223ae1ddd6ecedc571ed2bce3cb34bde9`。交 fresh-context Verification QA2。仍限本地隔离无库，未操作真实配置、Secrets、Docker、数据库或发布环境，正式入口需重新构建。

进程、回环监听与合成配置已释放。dev-r2-fix1/ 的副本、脚本、独立缓存与日志保留供复核，终验并持久化证据后由主协调清退。未动上一轮资源。

## r4 Development · 2026-12-23

[批准规格](spec.md) SHA-256 `e35ee6db8bfd5500ea69d6ab948883c6d02820e33cb22955f96021d0719312c7`，基于 HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e` 的正式未提交工作树，保留此前 025 等并行差异。下列文件为本轮写面，具体摘要见末表。

- backend-csharp 的 Program、Configuration 入口、SharedDatabase 及项目文件。只在源码选择文件存在时使用独立宿主，避免常规 HOME 的默认 Secrets。原生及兼容配置校验后比对既有模块和授权，绑定专属私有 Secrets，保留旧管道。启动预检连接始终只读，日常业务连接保留原校验。沿用原鉴权、83 GET 和 74 日常操作边界。新增两组定向测试、双语说明、索引、忽略规则和样例。
- frontend-javascript 的 Vite 选择、本机回环代理、页面权限及静态文件保护、测试、双语说明、忽略规则和样例。样例空权限和关闭开关仅示意。两端选择文件均不在正式树创建。无变动旧脚本、依赖锁和业务处理。
- 仅合成数据和无库验证。未查询真实配置、凭据、现用端口或真实库，未更改现用实例。未运行 028、部署、生产构建、发布或切换。部署、真实目标预检和启用另批。

### 开发自检

根目录下 `R=.local/ARCH-BE-020/r4`，下述 D、d 使用绝对路径。macOS arm64，SDK 10.0.403，Node 22.19.0、pnpm 11.11.0、Vite 5.4.21。仅取公开工程文件及本地依赖缓存。隔离 HOME、TMPDIR 和依赖目录。

1. 在 `$R/dev` 执行 `. ./env.sh`，D 为该目录，进入 platform-world/backend-csharp。使用本地 NuGet 缓存副本和 NuGetAudit=false。最终 `dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config`、`dotnet build tests/AIIS.Backend.Tests --no-restore -p:UseSharedCompilation=false`、`dotnet test tests/AIIS.Backend.Tests --no-build --filter 'FullyQualifiedName~LocalBusiness|FullyQualifiedName~SharedDevTests'` 均退出 0，零警告，14/14。涵盖动作和路由、来源、目录、模式、混源、目标与文件保护。修正初次测试的 CA1416 警告。另在 profile/ 独立还原编译成功，VSTest 首次 socket 13 退出 1，经授权回环后 LocalBusinessInputTests 4/4。正式候选恢复后用 cmp 对照 Program、项目、配置、SharedDatabase、配置测试完全一致。检查 bin 无选择文件，bin、logs 和启动日志无合成密码标记。
2. 实跑使用 D/fixture.py 生成隔离合成文件，D/stub.py 仅在副本将 Program.cs、Configuration/SharedDevStartup.cs、appsettings.json 的 18108 改为 28140，LocalQuerySettings.Verify 方法体全替换为返回 4 和 catalog_unavailable 的无库替身。正式树无替身。JS 最终副本为 `$R/js/isolated/platform-world/frontend-javascript`，仅脚本 5190→25140、18108→28140。首次沙箱构建等待取消 1，绑定 SocketException 13 退出 134，补充脱敏监听异常处理后同条件退出 1。经授权 `python3 $D/probe.py` 在隔离回环先验空闲后启动，初轮和最终均退出 0。实跑 `dotnet run`、`dotnet run -- --local-mode=daily`、切换合成 compatibility 后 `dotnet run`，分别显示 local_read_only、local_daily、local_read_only，三次 health 200、匿名 /api/v1/auth/me 401。独立 `pnpm dev` 首页 200、代理 me 401，停 API 后同路由 500，未回落。仅验证启动和边界，无提交。
3. D/reject.py 在沙箱仅操作 D/home 合成文件。重复模式、Production、环境覆盖、开放权限、root、坏 UUID、签名和绑定相同、采用开关冲突均退出 1，无秘密回显。末项旧协议预检在沙箱 6 秒及 25 秒均超时。自动审核拒绝提权运行该脚本，理由为可能改动真实 User Secrets，未以提权方式执行。改为沙箱内仅只读复核旧协议，在 D/old 仅放替身版 appsettings.json，无选择文件，使用上述替身 DLL 和合成输入，执行 `env -i PATH="$PATH" HOME="$D/home/.local/share/aiis/ARCH-BE-025-r5" TMPDIR=$D/tmp ASPNETCORE_ENVIRONMENT=Development DOTNET_HOSTBUILDER__RELOADCONFIGONCHANGE=false dotnet "$dll" --local-check=true < "$D/payload"`，仅输出 catalog_unavailable，预期退出 4。此项关闭配置热加载且工作目录精简，未复验真实启动器或确认原超时根因。
4. JS 自检 d 为 R/js，HOME=$d/home、TMPDIR=$d/tmp。在 self/platform-world/frontend-javascript 替换 5190→25142、18108→28142。隔离缓存复制 index.db 和已验证 lockfile-verified.jsonl，只读链接 CAS。`pnpm install --frozen-lockfile --offline --store-dir=$d/store --package-import-method=copy --fetch-retries=0` 成功，解决早期 SQLite 拒绝、缺离线缓存 ENOTFOUND 和模块移动后须原位重装。`node --test tests/local-business.test.mjs` 1/1。pnpm dev 首次 EPERM 后获准，curl 首页 200，选择文件普通、raw、import、编码点和 @fs 各 403，离线 me 500，仅 28142 拒连。调度模块 200，仅 6 个安全 VITE 键且无合成环境标记。重复启动、--host=0.0.0.0、--port=25222、--open、--mode=production、VITE_BAIT=synthetic 各退出 1。resolveConfig 核无选择文件保持原代理和 build 合成配置，未跑完整生产构建。
5. git diff --check、git check-ignore 和后端双语 README/CODE_INDEX 本地链接检查通过。真实数据库 TLS、授权、结构、事务、登录、写入、实际数据和正式端口均未实测。macOS arm64 以外文件 ABI 拒绝。本机库级广权、可能通配监听和 TLS 不验证身份风险保留。首次启用前需另批按 025 核实既有配置，禁止替换当前实例。

### developer_handoff · r4

正式树已整合，交 fresh-context Verification 使用独立合成环境定向复核。隔离实测不表示目标已切换。旧入口仍在，未请求终验或对真实环境执行操作。测试服务均已停止，28140 和 25140 无监听，25142 已停止。保留 `.local/ARCH-BE-020/r4/{dev,profile,js}/` 隔离源码、缓存、合成文件和日志供复核，终验且证据保留后定向清退。其他任务资源不处理。

正式源码 SHA-256（相对 platform-world，另有本 tasks.md）。

```text
def860fdc84d999286974140bb85cdfbb7fc3445e17390f1eac3a04887ec74da  backend-csharp/.gitignore
7789b5c778cc1179e3419eadf55d7adedba2ffd0fc6bb8ad9a90bfb57ca66eec  backend-csharp/.local-business.json.example
b49dec6cfdc78efd845a44826a114db3c5af97ce92beac04c79db7ce7bb4b37a  backend-csharp/AIIS.Backend.Api.csproj
1dadf5e611a3b0773eef4592d8eaaf50c02f86b621d23ef654d47a856350cfc2  backend-csharp/Program.cs
3db5f9f9f14260410231578d239f7c03b330c9eace755c489a06331e734cc5e5  backend-csharp/Configuration/ConfigurationSources.cs
29f27a9f2e19926966bb60ae2aa36f5665f49255e364053708c9f57741412782  backend-csharp/Configuration/LocalBusinessInput.cs
08e6c49eeff6bc2f5a4ad3e9ea64f12f9a180fdb0e3d021bbff8d7dcf5d9ae3f  backend-csharp/Configuration/LocalBusinessStartup.cs
692ff0e20f8c710e38de09eb692dac26b8db0f258ecb35d1d31f0470cc6ee10d  backend-csharp/Configuration/LocalObservationCatalog.cs
490b656d1dc1386bf10d02256df579f06c4e07eb1254f121c7dc28dd8785b2f3  backend-csharp/Configuration/LocalPrivateFile.cs
327cd589a9be51d49bef8244621542cbbb4013c2d962c954ed8e558c403dd86c  backend-csharp/Configuration/LocalQuerySettings.cs
bdeedbd6fd0ccdfcb1c576afd3824542728fe559460ed889c7b2fdfad90a742c  backend-csharp/Configuration/SharedDevStartup.cs
0dd52d9b5fcb8e5bc4df4144600f05a5143cbec5a2ef76006ee44a21a414e963  backend-csharp/Infrastructure/Persistence/SharedDatabase.cs
2fa873af0b284480d4948da0a0e956344e3ee9ead80c6a6bc4ce8daf94c52044  backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessInputTests.cs
da888661b274d71f440a6419f0c96869eb5091e752b82f1b37b77e60558ca4b0  backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessStartupTests.cs
a36b9a29471ebba6fd0df97d851840ec624a52eed22072eceacbf978626d08c5  backend-csharp/README.md
74db5aae6681da756b72ee50bcbbbddbf5f733612af30ee66742e4ae5ad3450d  backend-csharp/README.zh-CN.md
f200d0a3c251ca3dc12511ecbdd807f7a17099fbc124f071490c9e897ee907fa  backend-csharp/CODE_INDEX.md
6ac83ccb05723b87c7f0842582bc0a67e1a620ef803b1051dc10cac76f91511a  frontend-javascript/.gitignore
81763e7a870bffb89fb693e215a7ccb550ba3b9dfdcb7e2ab13f751c09b30c09  frontend-javascript/.local-business.json.example
311b24510a32b7834f9aa5e934942da4fad57ebeb73dc4133d8dcde1c90b1966  frontend-javascript/README.md
f19002c529524d8d55b6035e51350cd5437bf969252acaf07f31702a14248120  frontend-javascript/README.zh-CN.md
f81f53e3f0378668d16c9192ccdf13a1c72724cb4d2118650c8f8b1fa7d3f275  frontend-javascript/vite.config.js
6d86e96531655a01c945464f72836b7b02ee6e14d1225d3875269971d515c5dc  frontend-javascript/scripts/local-business.mjs
2441972706d9c4bfacd3d992858a1c9c7c167909da8e115079ece2e8e86c217b  frontend-javascript/tests/local-business.test.mjs
```

## 2026-12-23 21:10 上海时间 · r5 developer_handoff

r4 交接时正式工作树已整合，未切换，后获终验。r5 按 [批准规格](spec.md) SHA-256 `70e6a4e019da68316728a0b716a96c22030542f14435906bc7505ab9def7f773` 和本人在早先总控暂缓转达后明确的「按本会话已批准的 r5 现在换版，成功保持只读」执行。正式 macOS arm64 工作树 HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e` 含并行未提交差异。本轮仅续记本文件、创建三份获准私有文件与任务临时资源。未改源码、依赖、旧配置、授权或数据库。未提交。

### R1 与 R2 · DEV self-check

- SDK 10.0.403、pnpm 11.11.0、正式依赖和旧 Release 已核。原主管 11796 已退出，两个进程均由 PID 1 托管。以 ps -ww、lsof 核本人 UID、独立进程组、12 月 23 日 19:06:44/45 启动时间、正式 cwd、完整命令及回环监听。11845 对应 Release DLL 与 daily 参数，11876 对应旧 VITE 脚本和固定代理（macOS ps 换行转义还原后匹配）。Release DLL SHA-256 `d2d8a1cc9bd2ae96eb793ef732efe98d5926f77fe22db6c078c52e1a08b424a1` 与 025 r8 一致。沙箱 ps 受限，获权后复核。
- backend-csharp 下 `../backend-python/.venv/bin/python -I -B scripts/local_business.py check` 退出 0，vite config ok、profile projected、target_schema_grants_catalog_ok。真实 3307 使用既有专属 Secrets 与原预检，按既有代码核对身份、UUID、库级授权、TLS、SQL 模式、上海会话、表列约束、只读事务与回滚。未发生超时或目录降级。保留库级广权、可能通配监听、TLS 未验服务器身份风险。应用只读不限制数据库账号本身。
- 独立 screen 探针跨调用持续运行。空终端 hardcopy 无内容，改用已实测的 tee 和 grep 白名单，仅保留状态行。macOS screen -ls 有会话时实测返回 1。仓根 `platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-020/r5/dev/switch.py switch` 退出 0。脚本 SHA-256 `df7bd3c4fba263f17ab94ab1db817fc4c636e40ce4f1f7b9a3f82227b556935d`，一次性操作，禁止重跑。
- 仅在内存按白名单读取并核对两角色授权与页面顺序、actions、排班一致性、采集采用项和启用的观测投影。复核身份及连续三次 API 无连接后 TERM 11876，确认释放和 API 仍无连接，再 TERM 11845，确认两端口释放。仅此时独占新建 platform-world 下 backend-csharp/.local-business.json、frontend-javascript/.local-business.json 和 ~/.local/share/aiis/ARCH-BE-020-r5/observation.json。stat 核本人、文件 0600 单链接、私有新目录 0700。git check-ignore 两选择文件退出 0，Vite deny 已核。源授权变化需另核快照。
- 两个正式目录分别由 /usr/bin/screen -c /dev/null -dmS 独立 PTY 执行。dotnet run 进程 24078，Debug API 24349，先得到 target_schema_grants_catalog_ok、local_read_only，再无 VITE_* 覆盖启动 pnpm dev 24396、Node 24473。Debug DLL SHA-256 `1bc3feec8d70188af0554863939545ea15f4c08f5a97e4b7c410086439158e50`。跨调用核实两 screen PPID 1、Detached，父链与正式目录吻合，仅监听 127.0.0.1:18108 和 127.0.0.1:5190。

### R3 · 范围与操作

直接 GET 18108 /health 200，5190 / 200，5190 /api/v1/auth/me 401。正式 vite.config.js 与 scripts/local-business.mjs 哈希同 r4，configResolved 强制唯一代理指向 http://127.0.0.1:18108。既有 83 GET 与 74 项日常边界代码未改，未重跑业务矩阵。未登录、退出、试写、干预 5191/8000 或操作 Windows、Docker、GitHub。未注入故障。仅在安全条件有效、排空停新并撤出本次未变文件后可用旧脚本 read-only 恢复。禁止自动启写。

本人可分别用 `screen -r 24074.aiis020r5api` 与 `screen -r 24391.aiis020r5js` 重连。Ctrl+A 再按 D 分离保活，保存并排空后 Ctrl+C 停对应进程。后续在正式后端与 JS 目录分别 dotnet run、pnpm dev，换版后本人重新登录。仅本人按规格显式启用 daily。交独立 Verification 按 r5 仅核正式入口、差异和脱敏证据，不重复连库、停换或读取私有文件。尚待独立复核及终验。

临时探针与其输出已回收。保留 .local/ARCH-BE-020/r5/dev/switch.py 至终验后定向清退。flags 由 grep 24083 持有，待终验且对应 API 终端关闭后回收。正式选择文件、投影、现用终端和旧回退入口保留。

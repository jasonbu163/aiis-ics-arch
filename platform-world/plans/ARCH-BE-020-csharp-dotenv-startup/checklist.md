Task ID: ARCH-BE-020
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 2026-12-22 Human Owner 已终验 ARCH-BE-020 r2，交主协调同步索引并按归属及依赖核实后清退任务临时资源。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r1 历史记录

历史 Handoff: 2026-12-22 QA2 通过 ARCH-BE-020 r1 返工的隔离无数据库验证，交 Human Owner 最终验收。

以下两轮 QA 对应 [r1 存档](evidence/spec-r1-superseded.md)，未获终验。历史正文中的 spec.md 链接指向当时的 r1，现已更新到 r2。

# QA1 独立验证

2026-12-22（Asia/Shanghai），qa020 在 developer_handoff 后以 fresh context 核验 [r1 批准规格](spec.md) 和 [Development 交接](tasks.md)。**qa_failed**。AC02、AC03 有可复现的实现失败，环境无阻塞。Human Owner 尚未终验。

## 失败与复测条件

共同前提为隔离的 Development 源码副本、无 .env 和 User Secrets、有效的合成 Database__ConnectionString（回环、未监听的 65534）、无库启动 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`。每项使用独立进程，均未发送业务读写。

| ID | 复现和实际结果 | 要求 |
| --- | --- | --- |
| F-QA1-001 · AC02/R03 | 无更高层监听配置，appsettings.Development.json 只写 `{"Urls":null}`。[ConfigurationSources.cs](../../backend-csharp/Configuration/ConfigurationSources.cs) 第 108 行将显式 null 当作缺省，进程实际启动在 127.0.0.1:18108，文件和终端都记录 backend_started。QA 已停止该进程。 | 显式空值必须拒绝，退出 1，不能输出启动成功。回归完全缺项仍走合法默认值和更高层有效覆盖。 |
| F-QA1-002 · AC03/R04 | 进程 BACKEND_PORT=61345，设置 `Modules__Plan__Enabled=QA_SYNTHETIC_MARK`。[Program.cs](../../backend-csharp/Program.cs) 第 54 行读取 PlanModuleOptions 时 SIGABRT（Python returncode -6），stderr 含合成原值、InvalidOperationException、FormatException 和调用栈。 | 无效开关应以固定配置诊断退出 1，不回显原值、异常正文或堆栈。复测时核实有效 true/false 的模块注册仍正确。 |
| F-QA1-003 · AC03/R04 | 同一端口，移除非法开关，显式传空字符串 `LoggingOptions__Directory`。Program.cs 第 85 行 RunAsync 在选项校验中 SIGABRT（-6），stderr 输出 OptionsValidationException、log_directory_invalid 及堆栈。 | 日志配置无效时也应安全报告分类并退出 1。两处均需复测开发终端和非开发 JSONL，检查无 backend_started、无原值及堆栈。 |

## 验证对象与环境

- 正式树 HEAD `73643694d1ea3593cb93cd471f38ada4eb8f2008`，未提交。spec.md SHA-256 `b5fbe349d55866bba211e7c8194304403dabcad0a7a38373f593a4770ba81577`，tasks.md SHA-256 `8d0a431a1846ad8fe0e103de01ad247f88d78a6ef15fc7cde717a99fb3360d43`。核对 git status、diff 和新文件内容，11 项已跟踪变更与 7 项新增均在开发白名单内，治理索引及并行任务独立。查看 Development 的 test2.log（首轮 39 项）、probe.log、evidence 和 source.sha256。独立执行结果如下。
- macOS arm64，固定 SDK 10.0.403，net10.0。Q 为仓根 `.local/ARCH-BE-020/qa-r1/`。由正式树逐项核验并复制 57 项到 Q/src，构建后再次逐文件校验一致，交接清单 SHA-256 `cc54628caf5b21bb3b0ee4eec79951944e9f669737926ff752377d68bb29dd25`。通过 env -i 隔离 HOME、APPDATA、TMPDIR、CLI home、包目录和缓存，禁遥测、共享编译、在线审计。按锁和缓存 metadata 核对来源与 contentHash，新增四包再与同任务 official 逐字节比较，86 个归档复制至 Q/feed，经 locked restore 解包到独立缓存。无在线漏洞审计。
- 下列命令在 Q/src 运行。两工程各 restore、build 均退出 0，构建各 0 警告、0 错误。首次 VSTest 因沙箱禁止 TCP bind 退出 1，获准隔离重跑后退出 0，通过 40、失败 0、跳过 0。沙箱内单独错误探针首次超时，获准重跑完成。仅在受控回环进程实测。

```sh
dotnet --version
dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --source "$Q/feed"
for target in AIIS.Backend.Api.csproj tests/AIIS.Backend.Tests; do
  dotnet restore "$target" --locked-mode --configfile NuGet.Config
  dotnet build "$target" --no-restore
done
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
dotnet msbuild AIIS.Backend.Api.csproj -nologo -target:ComputeFilesToPublish -property:Configuration=Debug -getItem:ResolvedFileToPublish
```

## 验收结果

主探针用 python3 标准库逐例生成合成配置、启动 dotnet、核验日志、请求回环 HTTP、停止进程。38 例中 37 通过，F-QA1-001 导致探针退出 1。另一组 5 项错误探针采集程序退出 0，子进程中 DEBUG、环境错配及无效 Database__CommandTimeoutSeconds 均安全退出 1，其余两项见 F-QA1-002/003。

| AC | 结论与依据 |
| --- | --- |
| AC01 | 通过。正式目录运行 `git check-ignore -v .env .env.docker.dev .env.docker.prod` 三项命中，`git ls-files --others --exclude-standard -- .env\*` 恰为三个模板。两工程 bin 无 .env 系列，MSBuild 发布清单计算成功，52 项无 .env 系列。源码定位与发布目录排除经静态复核，未实际发布。无文件无配置时保留数据库错误，独立 Secrets 可启动。父级、输出目录、伪 Python cwd 和非开发坏文件均跳过，软链、FIFO、非法 UTF-8、重复键、未知键、裸及双引号展开均安全拒绝。单测核实不改进程环境及 builder 字面量回读。 |
| AC02 | 失败，见 F-QA1-001。确认 65534 空闲，复制原模板后 dotnet run 在 18108 成功。双引号主机、库名、时区及单引号复杂密码在 54605 启动。CLI、进程、Secrets、文件、环境 JSON 逐层验证，进程单端口、空串、缺组、同层冲突、超范围、TZ 和 DEBUG 错配均符合预期。Docker 开发和生产模板仅作进程变量注入，原通配均被拒，仅改 BACKEND_HOST 为 127.0.0.1 后均在 18108 成功。 |
| AC03 | 失败，见 F-QA1-002/003。其余实测默认与覆盖地址、CLI 双监听 54605/54606、Secrets 54607，逐地址核对启动事件、API、开发 Swagger、健康 alive、UI 索引及 JS 200、双 OpenAPI 字节相同、pageSize=101 返回 422 和 pagination_range。关闭 Plan 后路由 404 且文档移除。Production、Staging 的 /docs 404，启动事件无 Swagger。非开发 stdout 与各场景落盘逐行解析 JSON，核对停止事件及合成标记。自占端口失败退出 1，未见成功事件。仅 HTTP 资源检查，未做浏览器交互。 |
| AC04 | 通过。命令及测试数量见上。API 仅增 DotNetEnv 3.1.1，测试侧新增项目依赖边和 CentralTransitive，新增传递 NETStandard.Library 1.6.1、Microsoft.NETCore.Platforms 1.1.0、Sprache 2.3.1，原版本不变。正式后端 `git diff --check -- .` 退出 0，Python 校验双语 README、CODE_INDEX、spec 和 tasks 共 103 处本地链接目标存在，核对新增文件索引和双语说明。 |

## 交接与资源

正式源码已整合，隔离无库正常路径可运行，三个失败须由 Development 返工并再次交接。未读改用户实际配置或 Secrets，未接数据库、运行 Docker、发布或部署，不能据此确认目标数据库、容器或生产环境可用。

QA 所属进程及占位监听均已结束，探针合成 .env、临时环境 JSON 与模拟用户 Secrets 已移除。保留 Q 下隔离副本、缓存、构建及结果供返工和复核，重点为 results/null-url、results/Modules__Plan__Enabled.txt、results/LoggingOptions__Directory.txt。原 dev-r1、official 和主协调资源未清退。终验并持久化证据后由主协调按归属定向清退。

# QA2 返工独立验证

2026-12-22（Asia/Shanghai），qa020b 在 [返工交接](tasks.md#qa1-后返工交接--2026-12-22) 后以新的 fresh context 核验 [批准规格](spec.md)。**qa_passed**，AC01–AC04 通过，F-QA1-001 至 F-QA1-003 关闭，无阻塞。仅交 Human Owner 最终验收，尚未终验。QA1 的失败和退回记录保留。

## 验证对象和环境

- 正式树 HEAD 仍为 `73643694d1ea3593cb93cd471f38ada4eb8f2008`，变更未提交。SHA-256 依次为 spec.md `b5fbe349d55866bba211e7c8194304403dabcad0a7a38373f593a4770ba81577`，返工 tasks.md `833347a659be6debd97d4754b4fa8679aee570e548beffc34124344f6dbb527b`，原 QA1 checklist.md `3b09922f071a2228fa07429274b779582804c26298bcbd30afaf533206154b6e`。复核 git status、diff、新文件、dev-fix1/build.log、test.log 和 55 个场景证据。test.log 留存沙箱通信失败，本次以独立重跑结果为准。
- 正式 backend-csharp 白名单内 11 项已跟踪变更和 7 项新增，治理索引另计。对照 dev-r1 和 dev-fix1 的 source.sha256，仅 ConfigurationSources.cs、StartupConfiguration.cs、BackendLogging.cs、StartupAddressTests.cs 返工。返工清单 SHA-256 `9019936a4b0175d5a7aa50917ce5e0dd28ee5845ce856564230e27b0a56510a2`。从正式树按清单校验并复制 57 项，测试后正式树与副本执行 `shasum -a 256 -c` 均 57 项 OK。
- macOS arm64，SDK 10.0.403，net10.0。Q 为仓根 `.local/ARCH-BE-020/qa2-independent/`，在 Q/src 通过 env -i 隔离 HOME、APPDATA、TMPDIR、DOTNET_CLI_HOME、NuGet 包和缓存，禁共享编译、遥测和在线审计。初检直接对归档做 SHA-512 与锁中 contentHash 比较不适用，改用 NuGet metadata 核对两份锁，86 个归档与 qa-r1 包缓存逐字节相同，其中新增四包再比对同任务 official。只读使用 qa-r1/feed，在 Q 内重新解包并执行 locked restore。未做在线漏洞审计。

## 命令和结果

```sh
dotnet --version
dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --source "$Q/../qa-r1/feed"
for target in AIIS.Backend.Api.csproj tests/AIIS.Backend.Tests; do
  dotnet restore "$target" --locked-mode --configfile NuGet.Config
  dotnet build "$target" --no-restore
done
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
dotnet msbuild AIIS.Backend.Api.csproj -nologo -target:ComputeFilesToPublish -property:Configuration=Debug -getItem:ResolvedFileToPublish
```

两工程锁定还原、构建和发布清单计算均退出 0，构建均 0 警告 0 错误。首次 VSTest 因沙箱禁止 TCP bind 退出 1，获准后在同一隔离环境重跑退出 0，46 通过，0 失败，0 跳过。

获准以 `python3 -u -` 标准库探针在独立进程中执行 `dotnet run` 或 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`。只绑定回环，预先确认 65534 空闲。逐场景采集 stdout、stderr 和文件，检查合成标记与异常栈。成功时对每个地址请求无库 HTTP，再向所属进程组发送 SIGINT 并等候退出。返工复测 18 项、主回归 47 项均退出 0。补测 8 项中有一项探针误判导致退出 1，null-directory 的日志目录已被探针自身有效的进程变量覆盖。将其排除，保留其余 7 项。拆分为 directory-null-selected 和 directory-null-overridden 后重跑 2 项退出 0，分别按预期拒绝和启动。合计 **74 个有效场景**，23 次成功启动覆盖 24 个地址，51 次预期失败均退出 1，无成功事件。所有有效场景 stderr 为空，落盘 161 行均为合法 JSON，无合成秘密或异常栈。

## 返工复测和验收

| 项目 | 实测结果 |
| --- | --- |
| F-QA1-001 | Development、Production、Staging 的环境 JSON 显式 Urls=null 均以 loopback_binding_required 退出 1。隔离副本完全缺失 Urls 时回落 18108，进程覆盖下层 null 时监听 55712。临时修改的副本默认值已还原并核对哈希。 |
| F-QA1-002 | 三环境均用原非法 Plan 标记及 61345 复测，均报 plan_enabled_invalid，退出 1，未回显原值。有效 true 可访问文档和非法分页，false 在 55722 移除 Plan 路由和文档，分页 404。Plan 和超时显式 null 同样安全拒绝。 |
| F-QA1-003 | 三环境的日志目录空串、纯空白、普通文件下不可创建路径均报 log_directory_invalid 并退出 1。开发终端文本，Production 和 Staging 的 stdout 逐行 JSON。无效目录仅控制台诊断。选中的 JSON null 报相同分类，有效进程目录覆盖后 18108 正常。 |
| AC01 | 正式目录 `git check-ignore -v .env .env.docker.dev .env.docker.prod` 命中三项，`git ls-files --others --exclude-standard -- '.env*'` 仅三个模板。两工程 bin 和 52 项拟发布清单无 .env 系列。核对源码定位与发布目录排除，未实际发布。无文件无凭据保留原报错，独立模拟 Secrets 在 55825 启动。父目录、输出目录、伪 Python cwd 及非开发环境跳过坏文件。软链、目录、FIFO、不可读、零长度、非法 UTF-8、重复、未知、切换环境、多行及裸或双引号展开均拒绝。单测验证不污染进程和字面量回读。 |
| AC02 | 复制原模板后 dotnet run 在 18108 启动，双引号主机、库名、时区及单引号复杂密码在 55793 启动。两 Docker 模板仅模拟进程变量，通配均拒绝，仅把 BACKEND_HOST 改为回环均在 18108 成功。CLI、进程、Secrets、文件、环境 JSON 逐层胜出，单独主机或端口、原值、空串、缺组、冲突、非法主机和端口、TZ、DEBUG、环境错配及 Kestrel 额外端点均符合预期。 |
| AC03 | 默认、覆盖及 CLI 双地址 55851/55852 逐一核实启动来源、API 前缀、开发 Swagger 和停止事件。/health 为 alive，双 JSON 逐字节相同，开发 /docs 跳转、索引及 JS 正常，启用 Plan 时 pageSize=101 返回 422 和 pagination_range。Production 55813、Staging 55819 的 /docs 均 404，不输出 Swagger。自占端口报 binding_failed。原生 JSON 损坏时在宿主建立前只输出脱敏 Bootstrap JSON，环境 Unknown。仅验证 HTTP 资源，未做浏览器交互。 |
| AC04 | 命令和数量见上。API 仅新增 DotNetEnv 3.1.1，测试侧新增项目依赖边和 CentralTransitive，新增传递 NETStandard.Library 1.6.1、Microsoft.NETCore.Platforms 1.1.0、Sprache 2.3.1，原版本不变。正式目录 `git diff --check -- .` 退出 0，Python 核对双语 README、CODE_INDEX 和返工交接时三文件共 108 个本地链接目标存在，新增源码与模板已入索引。 |

## 交接和资源

正式树已整合。固定 SDK、锁定还原和有效配置下，隔离本机无库启动可用。未读改真实 .env 或用户 Secrets，未连接数据库、操作 Docker、运行发布或部署，不能据此判断真实数据库读写、容器或生产环境可用。目标环境仍须自行选择有效配置，已有 User Secrets 优先于文件。

QA2 的进程和占位监听均已停止，进程探针的合成 .env、环境 JSON、模拟 Secrets 已移除。保留 Q 下源码副本、构建、缓存、MSTest 临时合成配置及 evidence/ 各场景输出供终验复核。dev-r1、dev-fix1、qa-r1、official 和协调资源保持原状。终验并持久化证据后由主协调按归属定向清退。

# ARCH-BE-020 r2 · QA1 独立验证

2026-12-22（Asia/Shanghai），verify020r2 在 [开发交接](tasks.md) 后以 fresh context 核验 [r2 规格](spec.md)。**qa_failed**。AC02、AC03 存在同一个启动校验缺口，环境无阻塞。退回 Development，尚未交 Human Owner 终验。

## F-R2-QA1-001 · 显式非法或空数据库端口仍启动

R01 第 53 行指定 MySql.Data 连接串的 Port，R02 第 60 行要求显式空值或非法值拒绝启动，R03 第 64 行要求安全退出 1。此处检查数据库连接串的 TCP 端口，HTTP 监听端口校验另测通过。

复现时在下述隔离副本 Q/src 使用已确认空闲的 HTTP 回环端口，仅合成连接串，不发业务请求。以下为 Production 示例，将 65536 分别改为 0、空串（保留 `Port=;`）复测。

```sh
DOTNET_ENVIRONMENT=Production URLS=http://127.0.0.1:59861 \
Database__ConnectionString='Server=127.0.0.1;Port=65536;Database=docs_demo;User ID=demo;Password=demo_only' \
dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll
```

- 预期报 `database_configuration_invalid`，键为 `Database:ConnectionString`，无启动成功事件，退出 1。实际 Production 进程变量 0、65536、空值分别在 59858、59861、59864 启动。Development 进程变量 65536、0 分别在 59812、59813 启动。Development 用 CLI `--Database:ConnectionString` 将有效进程串覆盖成 65536，59865 也启动。六例 stdout 和文件均有 `backend_started`，QA 发送 SIGINT 后才停止并退出 0。证据位于 Q/evidence 下 invalid-port、port-zero、db-prod-zero、db-prod-overflow、db-prod-empty、db-cli-overflow 的 stdout、returncode 和 logs。
- [DatabaseOptions.Valid](../../backend-csharp/Configuration/BackendOptions.cs#L11) 第 15–16 行只检查 Server、Database、UserID、Password 和两个超时。隔离执行 `dotnet fsi --quiet --readline-`，引用构建所得 MySql.Data.dll，逐项读取 `MySqlConnectionStringBuilder(...).Port`，退出 0。省略 Port、显式空串和显式 3306 均解析成 3306，显式 0、65536 仍分别返回 0、65536。仅检查解析后的数字无法区分显式空值与缺项。
- 复验应拒绝上述三种显式无效输入，保持省略端口采用原生默认值和合法显式端口的兼容性，确保只校验胜出连接串。省略端口和显式 3306 已分别在 59866、59875 正常启动，合法 CLI 覆盖低层非法串在 59884 正常启动。非数字端口已安全拒绝。以上均不需要连接数据库。

## 对象、环境和命令

- 正式树 HEAD `73643694d1ea3593cb93cd471f38ada4eb8f2008`，未提交。SHA-256 分别为 spec.md `c6d0aa69d564799da520d0e30cc8d5b593a2f818002c06cd5131a2be78201328`、tasks.md `ec37ba654424c8a9908ffdaff13731796c3be7688a825a823d56e0e2960f3630`、本轮前 checklist.md `4fc846443e8e3c1f9ad9c809ff30143f83b04f3eba4f844b3f8fabd0176ced80`。审读 dev-r2 的 build.log、test.log、probe.log、extra.log、manifest 及进程证据。独立核对 git status、diff、新文件和 r1 返工清单，r2 删除 5 项、修改 12 项，均符合 R05，协调索引另计。
- macOS arm64，SDK 10.0.403，net10.0。Q 为仓根 `.local/ARCH-BE-020/qa-r2/`。从正式树逐项校验并复制 52 项到 Q/src。env -i 隔离 HOME、APPDATA、TMPDIR、CLI home、包及缓存，关闭在线审计、遥测和共享编译。两锁与包 metadata 的 contentHash 匹配，dev-r2/feed 共 82 包与 qa-r1/feed 对应归档逐字节一致。仅首次填充独立缓存时指定本地源。未做在线漏洞审计。

```sh
dotnet --version
dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --source "$Q/../dev-r2/feed"
for target in AIIS.Backend.Api.csproj tests/AIIS.Backend.Tests; do
  dotnet restore "$target" --locked-mode --configfile NuGet.Config
  dotnet build "$target" --no-restore
done
dotnet msbuild AIIS.Backend.Api.csproj -nologo -t:ComputeFilesToPublish -getItem:ResolvedFileToPublish
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
```

还原、构建和清单计算均退出 0，两工程各 0 警告、0 错误。SDK 初始化有 workload 和 CSSM 提示，未更新工具链。首次 VSTest 沙箱 TCP bind 被拒，退出 1，获准回环后重跑退出 0，32 通过、0 失败、0 跳过。

获准在 Q/src 用 `python3 -u -` 标准库驱动独立 dotnet run 或 DLL 子进程。预检 65534、18108 空闲。主回归 31 项和错误回归 40 项均退出 0，补充 8 项及数据库端口专项 7 项分别因上述 2 例和 4 例失败退出 1。合计 86 例，25 次预期成功、55 次预期拒绝、6 次意外启动。stderr 均为空，194 行落盘 JSON 均可解析，未见合成秘密、原始连接串、Secrets 路径或异常栈。

## 验收结果

| 项目 | 实测与结论 |
| --- | --- |
| AC01 | 通过。两锁较 r1 均只移除 DotNetEnv、Sprache、NETStandard.Library、Microsoft.NETCore.Platforms 及测试项目引用边，中央版本和锁与 HEAD 一致。源码无模板、旧加载器或别名。单独旧文件、单独 Python 变量均无法提供连接，合法和损坏 .env、冲突的 Python 变量均不影响有效原生配置。带标记 .env 和 .env.docker.dev 的隔离构建中，两工程 bin 共 558 文件和 50 项拟发布清单无对应文件或秘密。首轮文件名子串误中 EnvironmentVariables.dll，改按文件名前缀复核通过。 |
| AC02 | 失败，见 F-R2-QA1-001。其余通过。一次性原生命令未写 Secrets，隔离 dotnet user-secrets set 一次后连续两次 dotnet run 均在 18108 报 UserSecrets。验证 CLI、进程、Secrets、环境及基础 JSON 逐层覆盖、显式空连接与 null、ASPNETCORE_URLS 宿主回退和应用覆盖、缺失 Urls 回环默认。开发与生产用 DOTNET_ENVIRONMENT、URLS、Database__ConnectionString 模拟，含空格、分号、#、$ 的合成密码可用，通配拒绝，非开发忽略 Secrets。 |
| AC03 | 失败，非法数据库端口未安全退出。其余通过。默认、自选、CLI 双监听 59638/59639 逐地址核实 API、开发 Swagger、/health、双 OpenAPI 字节相同、/docs 与 JS/CSS、pageSize=101 返回 422 和 pagination_range。关闭 Plan 后实际路由 404、文档移除。Production、Staging UI 404 且无 Swagger 链接。r1 三项失败回归、显式 null、非法超时、时区、环境冲突、额外 Kestrel 端点、无效监听地址、损坏 JSON、自占端口均符合预期。开发文本、非开发 JSONL、停止刷新及滚动测试通过。仅 HTTP 资源验证，未操作浏览器。 |
| AC04 | 通过。构建和测试见上。git diff --check -- platform-world/backend-csharp 退出 0。Python 核对双语 README、CODE_INDEX、交接时三文件合计 96 个本地链接目标及源码索引覆盖。dev-r2/source.sha256 摘要 `2d633d6a590b80828adcee37362ad5256be4536566ec452f9fc0e60033d3834b`。复测后正式树与 Q/src 分别执行 shasum -a 256 -c 均 52 项一致。 |

正式源码已整合，合规配置下本机无库启动通过。修复后须重新交接并由全新 Verification 复测。未读改真实配置或 Secrets，未连接数据库、运行 Docker、实际发布、部署或验证 Windows，目标环境可用性未确认。

本轮进程和占位监听已停止，探针合成 .env、环境 JSON 和模拟用户 Secrets 已移除，副本基础 JSON 已恢复。Q 下保留隔离副本、独立缓存、构建、测试临时数据、manifest.json 与 evidence 供返工复核。r1 和 Development 资源未动。终验并持久化证据后由主协调按归属定向清退。

# ARCH-BE-020 r2 · QA2 返工独立验证

2026-12-22（Asia/Shanghai），qa2native 在 [返工交接](tasks.md) 后用全新上下文核验 [r2 批准规格](spec.md)。**qa_passed**，AC01–AC04 通过，F-R2-QA1-001 关闭，无阻塞。仅交 Human Owner 最终验收，尚未终验。

历史 Handoff: 2026-12-22 ARCH-BE-020 r2 QA1 发现 F-R2-QA1-001，退回 Development 返工并重新交接，待新 fresh-context Verification。

## 对象与隔离

- 正式工作树 HEAD `73643694d1ea3593cb93cd471f38ada4eb8f2008`，改动未提交。核对 SHA-256，spec.md 为 `c6d0aa69d564799da520d0e30cc8d5b593a2f818002c06cd5131a2be78201328`，返工 tasks.md 为 `567d7eae4f816d7c3b78e789cf83b5eababe72f22e9b37dcab7222ded43e4d84`，更新前 checklist.md 为 `ae582919661dfb4182f651f6c9eb1807cb174261ef11ae3bc73009fa255fdda6`。复核 git status、diff、新文件、qa-r2 失败证据及 dev-r2-fix1 的 test.log、ports-final.log、probe.log、extra.log 和进程输出。
- 对照 dev-fix1、dev-r2、dev-r2-fix1 的 source.sha256。相对 r1 删除 5 项、修改 13 项，协调索引另计。相对 r2 初交仅改 [BackendOptions.cs](../../backend-csharp/Configuration/BackendOptions.cs) 和 [NativeConfigurationTests.cs](../../backend-csharp/tests/AIIS.Backend.Tests/Configuration/NativeConfigurationTests.cs)，均符合 R05。受验清单摘要 `798fee354528c36f6337840eeab687f223ae1ddd6ecedc571ed2bce3cb34bde9`。
- Q 为仓根 `.local/ARCH-BE-020/qa2-r2/`。从正式树按清单核验并复制 52 项。macOS arm64，SDK 10.0.403，net10.0。Q/src 中通过 env -i 隔离 HOME、APPDATA、TMPDIR、CLI home、NuGet 包、缓存及 scratch，关闭遥测、共享编译和在线审计。dev-r2/feed 的 82 个包与 qa-r1/feed 对应归档逐字节一致，重新解包后按两锁核对 metadata 的 contentHash。未做在线漏洞审计。

## 命令与结果

```sh
dotnet --version
dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --source "$Q/../dev-r2/feed"
for target in AIIS.Backend.Api.csproj tests/AIIS.Backend.Tests; do
  dotnet restore "$target" --locked-mode --configfile NuGet.Config
  dotnet build "$target" --no-restore
done
dotnet msbuild AIIS.Backend.Api.csproj -nologo -t:ComputeFilesToPublish -getItem:ResolvedFileToPublish
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
```

还原、构建、清单计算均退出 0。SDK 有 workload 和 CSSM 提示，两工程构建各 0 警告、0 错误。首次 VSTest 受沙箱 TCP 监听限制退出 1，获准后同一副本重跑退出 0，42 通过、0 失败、0 跳过。

获准后以 `python3 -u -` 标准库驱动独立 `dotnet run` 或 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`，仅本机回环。端口专项 18 项、配置及 HTTP 主回归 31 项、三环境错误回归 56 项，三组探针均退出 0。共 **105 项**，24 个成功实例逐一验证 25 个监听地址，81 个预期失败均退出 1 且无启动成功事件。每例 stdout、stderr、returncode 及可用的 logs 位于 Q/evidence。stderr 均为空，197 行文件日志均为合法 JSON，未见合成秘密、连接串、Secrets 路径或异常堆栈。

## 验收结果

| 项目 | 独立证据 |
| --- | --- |
| F-R2-QA1-001 | Production 进程变量端口 0、65536、空值，Development 进程变量 65536、0 及 CLI 用 65536 覆盖有效进程串，六例均报 `database_configuration_invalid`、`Database:ConnectionString` 和正确来源，退出 1。见 Q/evidence 下 Production-0、Production-65536、Production-empty、Development-65536、Development-0、dev-cli-high。空白、引号空值、重复键末项空、负数、非数字及 4294967295 同样拒绝。省略、1、65535、3306、重复键末项合法均启动，密码引号内的分号、Port=;、转义单引号、# 和 $ 未影响判断。单测同时验证省略时实际使用 3306。 |
| AC01 | 两锁只移除 DotNetEnv、Sprache、NETStandard.Library、Microsoft.NETCore.Platforms 及测试项目引用边，中央版本和两锁与 HEAD 一致。无模板、加载器、运行时手动再注入或旧别名。仅旧文件或 Python 变量均不能提供连接。有效和损坏的 .env 以及冲突旧变量不影响原生配置。带标记 .env、.env.docker.dev、.env.docker.prod 构建，两工程 bin 共 558 个文件及 50 项拟发布清单均无相关文件、DotNetEnv 或标记。未实际发布。 |
| AC02 | 预检 65534 和 18108 空闲。一次性命令不写 Secrets，隔离执行一次 `dotnet user-secrets set` 后两次 `dotnet run` 均在 18108 报 UserSecrets。CLI、进程、Secrets、环境 JSON、基础 JSON 逐层胜出，非法端口、空串和 JSON null 生效时拒绝，有效高层覆盖后启动。应用 Urls 覆盖 ASPNETCORE_URLS，缺项时宿主回退到 61753，全缺且有 HTTP_PORTS 仍监听回环 18108。Development 与 Production 以原生进程变量模拟，Production 和 Staging 均忽略开发 Secrets，通配拒绝。 |
| AC03 | 默认、自选及 CLI 双地址 61777/61778 逐一核实启动来源、API 前缀、开发 Swagger、/health、双 OpenAPI 内容一致、开发 /docs 和 JS/CSS、pageSize=101 的 422 与 pagination_range。关闭 Plan 后查询 404 且文档移除对应路径。非开发 UI 404，无 Swagger 链接。三环境分别复测 r1 三项失败、两个超时、显式 null、时区、额外 Kestrel 端点、非法监听及损坏 JSON。环境冲突和自占 62133 均安全拒绝。开发文本、非开发 JSONL、停止刷新和滚动测试通过。仅 HTTP 资源检查，未做浏览器交互。 |
| AC04 | 命令及测试结果见上。仓根 `git diff --check -- platform-world/backend-csharp` 退出 0。Python 校验双语 README、CODE_INDEX 和更新前三文件的 100 个本地链接目标及 40 个源码和资源索引项。复测后正式树与 Q/src 对返工清单分别执行 `shasum -a 256 -c` 均 52 项 OK。 |

正式源码已整合。使用固定 SDK、锁定还原并提供有效原生配置后，隔离本机无库启动可用。仅依赖旧 .env 的使用者需改用原生配置并重新构建。未读改真实配置或用户 Secrets，未连接数据库、操作 Docker、实际发布、部署或验证 Windows。目标环境和共库兼容性未验证。

本轮进程及占位监听均已停止，探针合成 .env 系列、环境 JSON 与模拟 Secrets 已移除，副本基础 JSON 已恢复。Q 下保留隔离源码、缓存、构建、MSTest 临时数据、manifest.json 及 evidence 供终验复核。其余轮次资源未动。终验并持久化证据后由主协调按归属定向清退。

# ARCH-BE-020 r2 · Human Owner 最终验收

2026-12-22（Asia/Shanghai），Human Owner 明确决定“验收 ARCH-BE-020 r2。”Verification 仅代录该决定，状态为 **owner_accepted**。r1 未获终验。上文“尚未终验”保留 QA2 交接当时的状态。

历史 Handoff: 2026-12-22 ARCH-BE-020 r2 QA2 独立无库验证通过，F-R2-QA1-001 关闭，交 Human Owner 最终验收。

验收范围为 [r2 规格](spec.md) AC01–AC04 对应的正式源码和隔离无库验证，包含 ASP.NET Core 原生配置、移除 DotNetEnv、回环启动地址、开发文档入口和脱敏诊断。QA2 通过 42 项无库测试及 105 项进程检查，F-R2-QA1-001 已关闭。仅使用旧 .env 的环境仍需提供原生配置并重新构建。真实数据库及共库兼容性、JS 联调、Docker 实测、Windows 打包、发布和部署均不在此次验收范围。

代录前 checklist.md SHA-256 为 `dffd9d1a6ee7cf7fd529761eac1ed93b868bebb9eb4be05c78a6c066ac965b58`。本次仅核对既有证据，未重跑测试。用 `shasum -a 256` 核对规格、r1 存档、[返工交接](tasks.md) 及清单摘要，用 `python3 -B` 复核正式树与 QA2 副本各 52 项均与上述返工清单一致，105 份进程退出记录中 24 份为 0、81 份为预期的 1。两项核对均退出 0。

三文件和 r1 规格存档已保留验收依据、失败历史、命令、结果和摘要。验收结论无需继续依赖 `.local/ARCH-BE-020/` 下的副本、缓存、构建及原始输出。交主协调核实实际占用与归属后定向清退，本次代录未执行清退，无新增临时资源。

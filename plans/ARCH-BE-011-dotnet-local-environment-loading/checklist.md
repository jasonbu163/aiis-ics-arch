Task ID: ARCH-BE-011
Revision: r3
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 2026-12-21 独立 Verification 通过后，Human Owner 已终验 ARCH-BE-011 r3 的隔离无库范围。主协调已完成临时资源清退。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# ARCH-BE-011 r3 独立验证

## 结论与候选

**qa_passed**。AC01–AC13 均通过，无未解除 blocker 或开发返工项。仅确认正式树的 C# 原生配置、开发启动、诊断与日志。未执行目标机采用，首次运行仍须在获授权的独立开发目标配置并重新编译。Human Owner 终验决定见下文。

独立角色 qa011 在 [Development 交接](tasks.md) 后以 fresh context 读取 [批准规格](spec.md)、工作树、实现与测试、差异及开发输出。按根契约、生命周期 workflow、project-governance、backend-arch、aiis 和 code-document-indexer 核对，未改角色外文档、实现、测试或配置。仓库为 /Users/jason/Desktop/DreamCode/aiis-ics-arch，正式入口 platform-world/backend-csharp/Program.cs，HEAD 02791c400e42283d85a4cc9cba2d37a1e203aaa0 加未提交变更。

| SHA256 对象 | 独立结果 |
| --- | --- |
| HEAD 内 r3 原稿 | c9eeb426b413e6d64c85462bf0ac23eb5c3ecd423c1ab1fc31d35097226d0890 |
| 已批准 spec.md | e4d1ef6215573c7e9215f2e0592a704d021d8b0660baa23f2af2801ba2095726 |
| tasks.md | a3b7cdabfc8fac39e1cf0bbc289f01a0756d511f0640759ccbeed92a31664142 |
| r1、r2 原稿附件 | 42ee4cae54b3ef9ee0d7dfaffa5714624f8fe3e557602aca741772453ccfbc5d、0adfac22bc1ba936b5a70ac0234c9355f68f31ab06b3104a345c5568036b93b9 |
| 正式树与独立副本各 43 项，运行前后相同 | bd98874dbf223e28fc85011b27497097f1d316c03f719b802fc8546e2e3e310a |
| QA 新建的 API DLL 与测试输出内 API DLL，运行后复核一致 | e201c798ea4c62b14c1c6680d9bd9f6b61fa9ddd43bfc6b984d2e7171b4af02e |

用 git rev-parse HEAD、git show、git diff HEAD、git --no-optional-locks status 和 shasum -a 256 复核。模块内按 `git ls-files -co --exclude-standard -- '*.cs' '*.csproj' '*.props' '*.json' NuGet.Config` 排序，每行小写 SHA256、两个空格、相对路径、LF 后再算 SHA256。只复制这 43 项。开发目录中独立构建的 DLL 为 e081092d8724f8e1b93bef990913afac241200aa9bbe9bfb8c7a2f6c0e022e20，与 QA 构建哈希不同。验收依据为一致的源码、QA 全新编译并实际执行的产物，未主张跨目录二进制可重复构建。

## 环境和命令

macOS arm64，Q 为仓库内 `.local/ARCH-BE-011/qa-u5DSlrq1/`，工作目录 Q/src。umask 077，env -i 保留原 HOME、PATH，指定 DOTNET_ROOT=/usr/local/share/dotnet。APPDATA、DOTNET_CLI_HOME、TMPDIR、NUGET_PACKAGES、NUGET_HTTP_CACHE_PATH、NUGET_PLUGINS_CACHE_PATH、NUGET_SCRATCH、LoggingOptions__Directory 分别指向 Q 下 store、cli、tmp、pkg、http、plugins、scratch、logs。关闭证书生成、遥测、工作负载更新通知和编译服务器。无继承的数据库配置及环境名称。测试初始化再隔离 APPDATA 至私有 TMPDIR，直接 DLL 测试子进程另清环境并指定隔离路径。以下成功命令退出 0，预期失败与沙箱异常另列。

1. 使用 /usr/local/share/dotnet/dotnet，`dotnet --version` 得 10.0.403，`dotnet --list-runtimes` 得 ASP.NET Core 与 .NET Core 10.0.14。按双锁只读核验本机缓存 81 包的官方来源、metadata contentHash 与锁值、nupkg 的 SHA512 与相邻校验文件，全部一致才复制到 Q/pkg。未用开发缓存。分别执行 `dotnet restore --configfile NuGet.Config --locked-mode -p:NuGetAudit=false`、`dotnet restore tests/AIIS.Backend.Tests --configfile NuGet.Config --locked-mode -p:NuGetAudit=false`，再执行 `dotnet build tests/AIIS.Backend.Tests --no-restore`，构建 0 警告 0 错误。还原期间有工作负载验证及 CSSM_ModuleLoad 提示，未做联网漏洞审计。
2. `dotnet msbuild -getItem:Content,None -getProperty:UserSecretsId` 核对固定 ID 和输出元数据。在空私有 APPDATA 上先执行 `dotnet user-secrets list --id aiis-ics-arch-backend-dotnet-dev --verbose`。用固定 SDK Roslyn csc 及两套 10.0.14 引用程序集生成 Q/Path.dll，执行 `dotnet exec --runtimeconfig bin/Debug/net10.0/AIIS.Backend.Api.runtimeconfig.json "$Q/Path.dll"`。探针读取新 API 的 UserSecretsIdAttribute、PathHelper 绝对路径，并以该程序集名创建 Development 原生 builder 检查文件提供器 PhysicalPath。三方均解析到 Q/store/Microsoft/UserSecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json，文件此时不存在。
3. 沙箱拒绝 127.0.0.1 临时端口 bind，探测退出 1。首次沙箱 Path 进程输出路径后停滞，核对本次命令和 PID 19407 后 TERM，退出 143。获准在同一隔离环境复测，回环和上述完整路径断言均通过，才继续测试及写入。
4. `dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL' --logger 'console;verbosity=normal'` 通过 13/13。包括原输入与时间、无库路由拒绝、禁用路由、模块组合、缺连接、轮转和原生配置测试。未执行 MySQL 类。
5. 写前执行下表 absent，再确认私有文件不存在。仅执行一次 `dotnet user-secrets set 'Database:ConnectionString' '<合成 MySql.Data 值>' --project AIIS.Backend.Api.csproj`。私有文件按 UTF-8 BOM 兼容读取，并用独立进程执行上述 Path.dll 加 verify 经 stdin 逐字符对照原生配置值。未打印值。后续重启无重复 set 或连接环境注入，覆盖用例只给各自子进程独立输入。

## 进程验证

由内联 Python 仅编排进程、HTTP 和输出核验。R 为 `dotnet run --no-build --`，B 为 `dotnet run --no-restore --`，N 为 `dotnet run --no-build --no-launch-profile --`，D 为 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`。各自附 `--Urls=http://127.0.0.1:<空闲端口> --LoggingOptions:Directory=<Q/logs/场景>`，串行执行。PID 列先记命令 PID，成功运行的 run 另以 pgrep -P 记录 API PID。失败进程自行退出。成功均只 GET /health 与 /openapi/v1.json，各 200，核对 alive、三项 Plan 操作及无 Bearer 后仅向所属 API 发送 TERM，等待退出并核验停止事件。

| 场景与覆盖项 | 入口 | PID | 端口 | 退出 |
| --- | --- | --- | --- | --- |
| absent，写前无连接 | R | 20076 | 54996 | 1 |
| first，两项继承环境名均设 Production，由 profile 覆盖 | B | 20108 / 20111 | 55005 | 0 |
| second，独立新进程 | R | 20113 / 20128 | 55010 | 0 |
| envblank、bad，空及畸形环境连接 | R | 20229、20245 | 55026、55033 | 1、1 |
| cli，CLI 有效覆盖畸形环境 | R | 20247 / 20248 | 55036 | 0 |
| cliblank，CLI 空覆盖有效环境 | R | 20264 | 55039 | 1 |
| default，无环境名称 | N | 20266 | 55040 | 1 |
| external，补外部合成连接 | N | 20270 / 20294 | 55041 | 0 |
| direct、directOK，默认环境无连接及补外部连接 | D | 20334、20346 | 55046、55047 | 1、0 |
| staging、stagingOK，Staging 无连接及补外部连接 | D | 20361、20363 | 55070、55071 | 1、0 |
| timeout1，有连接但命令超时非整数 | D | 20380 | 55082 | 1 |
| timeout2、timeout3，连接超时 4 及空串 | R | 20382、20400 | 55083、55084 | 1、1 |
| timeout4，命令超时溢出 | R | 20408 | 55090 | 1 |
| incomplete，缺 User ID | R | 20424 | 55093 | 1 |

## 验收逐项结论

| 项 | 结果 | 可核对依据 |
| --- | --- | --- |
| AC01 | 通过 | r3 为 independent_fix，审批原文和 007 r2 引用已登记。HEAD 原稿至批准版无验收或 allowlist 扩张。历史附件哈希如上。对照 tracked diff 和未跟踪新增项均在范围内，007 的单独变更、008 QA2 及其他工作未写入。 |
| AC02 | 通过 | SDK、11 个 API 和 4 个测试直接包、两锁、源未变。双 locked restore、构建、13 项回归均成功，无 dotenv 实现或样例。 |
| AC03 | 通过 | 编译属性固定为 aiis-ics-arch-backend-dotnet-dev。唯一 AIIS.Backend.Api Project profile、HTTP 127.0.0.1:18108、不打开浏览器，两个环境名均为 Development。first 真实启动覆盖继承值，原生提供器与开发文本均符合。 |
| AC04 | 通过 | absent 先失败。一次 set 后 first、second 各自启动、两路 200、停止，无复写。 |
| AC05 | 通过 | NativePrecedenceAndEnvironment 用同一随机键断言基础 JSON、开发 JSON、secrets、环境、CLI 及空 CLI。另以数据库键实测 envblank、bad、cli、cliblank，空值没有回退。 |
| AC06 | 通过 | 私有 secrets 存在时 N、D 默认均报 Production 缺配置，Staging 同样缺配置，分别补环境连接后均成功。 |
| AC07 | 通过 | 12 个负例各退出 1，stderr 为空，单条 configuration_invalid、database_configuration_invalid，环境和来源提示正确，键精确区分 ConnectionString、CommandTimeoutSeconds、ConnectionTimeoutSeconds。无异常正文、堆栈或合成值。 |
| AC08 | 通过 | 写前 CLI、PathHelper、原生文件提供器一致，实际写入私有文件权限 0600。空格、双引号、井号、美元符和分号经落盘及新进程读取逐字符一致。没有访问真实用户 secrets。 |
| AC09 | 通过 | appsettings 仍为空连接，profile 仅开发设置。MSBuild 的 appsettings 两个复制属性均 PreserveNewest，profile 均 Never，Content/None 无 secrets，两个 bin 无秘密文件、profile 或合成密码标记。无 Python env 导入。未 publish。 |
| AC10 | 通过 | 正式源码与新构建输入两次逐项核对一致。6 个成功场景都核对匿名 POST/GET /api/v1/plans 和 GET /api/v1/plans/{id} 的 OpenAPI 声明。原有 loopback、上海时间、5 秒限制、业务代码及禁止自动 DDL 边界保持。 |
| AC11 | 通过 | 中英文说明包含一次设置、安全输入、重建、直接启动、覆盖与 Production 规则、复用前条件和 spec 第 5 节链接。两级源码索引与新增入口匹配。模块 README、PLAN、任务索引、两级源码索引、spec 及 tasks 共 249 个本地链接目标存在，专项检查历史段落锚点。范围 git diff --check HEAD 通过。 |
| AC12 | 通过 | 2026-11-05 历史观察留在原附件，未复查真实库。C# plans.coil_no 与 Python plan_main.task_no、SYSTEM 时区与创建校验差异未解决，不能由本次结果推断共写或切换。008 终验独立待定。 |
| AC13 | 通过 | 排除 SDK profile 提示后，开发输出逐行简洁文本，Production/Staging stdout 与对应文件逐行解析相等。18 个进程文件 30 行、测试临时目录 10 文件 101 行 JSON 全部解析，合成标记及连接信息扫描无命中。成功含 backend_started、backend_stopped，另有 64 行 stdout、10 MiB 轮转、保留 5 文件及 flush 回归。 |

## Human Owner 最终验收

2026-12-21，Human Owner 明确表示“验收 ARCH-BE-011 r3。”据主协调转达的原话登记为 **owner_accepted**，范围限于上述 r3 隔离无库验证。本次登记沿用独立 QA 证据，未重测。

未连接数据库、Python 服务或设备，未执行有效业务读写、Docker、部署、Windows 验证、打包或 Git 写操作。未证实真实环境可用、依赖安全性或数据库兼容性。

## 临时资源

独立 QA 交接时，API 与探针均已停止，ps 复核未见 Q 下存活进程。无容器或常驻服务。QA 当时保留 Q（约 383 MiB）内独立源码副本、私有缓存、合成 store、探针、构建和测试输出及日志，以及开发目录供终验追溯。

据主协调 2026-12-21 收尾记录，清退前已核对三份任务文件的 SHA256、正式树和两个副本各 43 项源码、开发与 QA 各自的 DLL 一致性。主协调用 lsof 复核两轮记录中的 40 个 PID 和 33 个端口，均无占用，任务目录无打开文件。主协调已定向回收 `.local/ARCH-BE-011/` 下的 `dev-eCP5pcge/`、`qa-u5DSlrq1/`、notifier 及空根目录。登记时复核该目录已不存在，三份任务文件均在，无剩余临时资源。

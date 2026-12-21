Task ID: ARCH-BE-017
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 精确批准本地 Windows 交付范围。GitHub 自动化及发布另批。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# API Windows x64 自包含 EXE 目录包与本地打包教程
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner
Related Task: ARCH-BE-007 r1、ARCH-BE-008 r1、ARCH-BE-011
Created: 2026-12-21 Asia/Shanghai

# Windows 本地生成并验证 C# 后端 EXE

建议先交付 **Windows x64 自包含目录 ZIP**。使用者解压后从包目录启动 `AIIS.Backend.Api.exe`，目标机无需单独安装 .NET。保留动态加载所需的 DLL、原生库及外部非秘密配置，避免首版同时引入单文件解包和裁剪兼容性问题。代价是包更大，更新内置运行时需重新构建。下文是拟验收步骤，尚未生成或运行安装包。

## 1. 边界与交付文件

[现有工程](../../backend-csharp/README.zh-CN.md)只含无登录的 Plan 创建、详情和列表。[008 QA2](../../../plans/ARCH-BE-008-csharp-backend-plan-slice/checklist.md)仍待 Owner 终验。C# 使用 `plans/coil_no`，Python 现用 `plan_main/task_no`。旧审计记录的 MySQL `SYSTEM` 名称不满足 C# 创建时区校验。打包不改变这些条件。仅测试回环进程，无业务请求、真实配置、数据库、Docker 或现场操作。[011](../../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) 管开发配置，发布包不依赖开发 profile 或 User Secrets。

精确批准后，Development 只可在 `platform-world/backend-csharp/` 更新 `README.md` 与 `README.zh-CN.md` 的 Windows 教程、新增 `packages.win-x64.lock`（仅 RID 专用 NuGet 锁）。本任务目录按角色追加 tasks、checklist 和必要脱敏证据。主协调机械同步 PW 和模块双语索引。适用 aiis、project-governance，工程边界参考 backend-arch。禁止修改源码、测试、原有双锁、SDK、包版本、真实配置或工作流。排除单文件、AOT、裁剪、安装器、签名、Windows 服务、外网监听、正式发布和部署。

## 2. 从源码打包

构建机选用受支持的 Windows 11 x64、PowerShell 7.4+、x64 .NET SDK **10.0.403**，能访问 [NuGet.Config](../../backend-csharp/NuGet.Config) 中的官方源。先从仓库根切到 `platform-world/backend-csharp`，避免绕过 [global.json](../../backend-csharp/global.json)。若目标 SDK 或运行时包不可得，应记录阻塞。不得自动升级。用同一候选的干净源码，在仓库根 `.local/ARCH-BE-017/<run>/` 隔离构建副本、缓存及产物。核对副本与正式树源码、配置模板、锁文件哈希，排除旧 bin、obj、日志及本地秘密。不得覆盖已有目录。

当前 [API 锁](../../backend-csharp/packages.lock.json) 只有 `net10.0`。**仅首次获批制锁**，Development 在干净副本中以以下 RID restore 命令的 `--use-lock-file` 替换 `--locked-mode`，指定全新专用锁路径。比对基线版本与内容哈希、列明 RID 差异及实际运行时包版本，禁止无关漂移。只将审查通过的专用锁整合至正式树。重新从正式候选生成干净副本，Development、QA 与用户均执行下列锁定流程。缺锁、恢复失败或内容不符即停，不以解锁重试。

示例从已核对的 API 工程目录执行，`$env:BE017_RUN` 是调用者预先选定的本次独占绝对目录，教程需给出从仓库根准备该目录和干净副本的完整步骤。

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
if ((dotnet --version) -ne '10.0.403') { throw 'SDK mismatch' }
$out = Join-Path $env:BE017_RUN 'publish'
$zip = Join-Path $env:BE017_RUN 'AIIS.Backend.Api-win-x64.zip'
if ((Test-Path $out) -or (Test-Path $zip)) { throw 'Output exists' }
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config -r win-x64 -p:SelfContained=true -p:Configuration=Release --lock-file-path packages.win-x64.lock --locked-mode
dotnet publish AIIS.Backend.Api.csproj -c Release -r win-x64 --self-contained true --no-restore -o $out
```

**先核查再压缩**。至少有 EXE、同名 DLL、`.deps.json`、`.runtimeconfig.json`、`appsettings.json`（连接串为空）、运行时和依赖 DLL、原生库及必要资源。逐项审查 SDK 附加内容，排除开发配置、secrets、.env、锁文件、测试、源码、日志、数据库和调试符号。若 SDK 默认复制非交付文件，只能在本次产物暂存区按明确清单剔除，记录文件名和原因，不删源码。清单含相对路径、大小、SHA256，保存在包外，比对解压后清单，防止漏打文件。保留目录结构，禁止单拷 EXE。

```powershell
Compress-Archive -Path "$out\*" -DestinationPath $zip
(Get-FileHash $zip -Algorithm SHA256).Hash | Set-Content "$zip.sha256" -Encoding ascii
```

## 3. 原生 Windows 验证

1. 在独立、无 .NET 共享运行时的 Windows 11 x64 干净测试环境，记录系统版本、架构与运行时盘点。只转入 ZIP 和独立核对的校验值。按 `Get-FileHash` 核对后用 `Expand-Archive` 解压到任务专属新目录。以普通用户进入可写的解压根目录，检查 18108 空闲，冲突时停下，不停止外部进程。无 Windows 环境则原生验收阻塞，跨编译无法替代。
2. 在无继承应用覆盖项的新 PowerShell 进程，明确 Production，先缺省连接启动，预期配置校验失败、非零退出、无监听。再注入仅用于启动校验的合成占位，留在前台。

```powershell
$env:DOTNET_ENVIRONMENT = $env:ASPNETCORE_ENVIRONMENT = 'Production'
.\AIIS.Backend.Api.exe
# 确认首次失败符合预期后再执行
$env:Database__ConnectionString = 'Server=127.0.0.1;Port=1;Database=probe;User ID=probe;Password=synthetic-only'
.\AIIS.Backend.Api.exe
```

3. 第二个终端核对监听 PID 属于该 EXE 且仅绑定 `127.0.0.1:18108`。执行以下查询，要求 HTTP 200，分别返回 `status=alive` 和含 `GET/POST /api/v1/plans`、`GET /api/v1/plans/{id}` 的 OpenAPI 文档。禁止调用业务接口。无需 MySQL，不能据此声明数据库可用。

```powershell
Invoke-RestMethod http://127.0.0.1:18108/health
(Invoke-RestMethod http://127.0.0.1:18108/openapi/v1.json).paths
```

4. 首终端 Ctrl+C，核对 PID 退出、端口释放、启动和停止事件、正常运行 stdout 及 `logs/backend-*.jsonl` 逐行可解析且无秘密，复启复测后停止并关闭测试终端。真实采用另批，由受控宿主注入 `Database__ConnectionString`，不通过命令行明文、教程、包或 CI 传递。不要将开发 User Secrets 当作生产密钥库。

## 4. 独立验收

| 编号 | 必需证据 |
| --- | --- |
| AC01 | 双语教程可由新操作者照做。候选哈希、原双锁保全、专用锁差异、实际 SDK 和 RID、锁定恢复与发布命令及退出码齐全。 |
| AC02 | ZIP、校验值、解压清单一致。用篡改的测试副本证明错哈希会停止。包内容与日志脱敏检查通过。 |
| AC03 | 新环境原生 EXE 缺配置和合成配置两组、监听归属、HTTP、日志、停止与重启均符合第 3 节，记录 Windows 证据。旧 [HttpTests](../../backend-csharp/tests/AIIS.Backend.Tests/Contracts/HttpTests.cs) 依赖 macOS 路径、Debug DLL 和 /bin/kill，不作为 Windows 证明。 |
| AC04 | 独立 Verification 以同一正式候选重建、复核并在 Windows 验证，分别记录各自产物哈希。不得拿本地成功代替 GitHub、业务、部署或 Owner 验收。 |

必要条件缺失时记录对应 dev_blocked 或 qa_blocked 及解除条件。保留失败记录和已脱敏的可复核证据。验收前登记私有目录、产物、PID 和端口，验收后由协调者按归属回收临时副本、缓存、日志及无依赖产物，交付包需保留时列明位置和清理条件。回退只撤回本任务文档和专用锁，不碰用户环境、历史数据和并行工作。

## 5. 下一阶段建议，r1 不授权执行

本地流程稳定后，另批 GitHub Actions 工作流。Windows runner 用相同 SDK、锁和打包步骤，可先手动触发验证。正式版本由 Human Owner 在独立发布授权后手动创建并推送不可变 annotated tag。用 `push.tags` 粗筛 `v*.*.*`，再严格校验 `vX.Y.Z` 数字格式、annotated tag 对象及其指向的获批源码提交，拒绝轻量标签或来源不符。仅 `contents: read`，固定 action 提交，不传真实密钥。运行 EXE 合成探测后仅上传 ZIP、SHA256、版本和提交清单。托管 runner 可能预装运行时，保留独立干净机验证。

登录有仓库读取权限的账号，进入 **Actions → 对应工作流 → 核对 tag 与提交的成功运行 → Artifacts → AIIS.Backend.Api-win-x64**。解开下载外层压缩包，核对内层 ZIP 的 SHA256 后按第 3 节验证。届时以实际运行链接、可下载期限、下载复验和错误来源拒绝证据验收。Artifact 有保留期限，不创建 GitHub Release、不自动部署。无真实推 tag 授权时保留触发验收待办。

依据见 [.NET 发布方式](https://learn.microsoft.com/en-us/dotnet/core/deploying/)、[restore 锁参数](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-restore)、[GitHub 工作流语法](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)和[下载工作流产物](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)。

## 6. 批准记录

2026-12-21 仅提出 r1 草案。建议批准语为「批准 ARCH-BE-017 r1 的 Windows 本地教程、专用锁、自包含目录 ZIP 和原生 Windows 无库验证。GitHub 自动化、真实数据库和发布部署另批。」未批准前不实施。批准后由命名 Development 交接，再由 fresh-context Verification 独立验证，最终验收由 Human Owner 决定。

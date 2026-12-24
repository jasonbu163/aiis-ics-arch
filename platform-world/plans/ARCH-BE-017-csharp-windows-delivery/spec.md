Task ID: ARCH-BE-017
Revision: r3
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 指定独立目标、时间及权限并批准 r3 B。仅本人现场验证，未授权远程操作。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 与 JS 同源的 Windows x64 自包含目录 ZIP、本地教程与实机接通
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner
Depends On: ARCH-BE-017 r2 A delivery04、ARCH-BE-021 r3 A+B 已终验

# r3 待审 · B 仅验 Windows 11 x64 实机

使用[已验收的 delivery04](checklist.md) 验证解压运行、同源登录与计划查询、停止和复启。**本人在独立测试机操作，代理仅准备指引、核对脱敏证据。** 不重打包，不要求第二台机器复跑。原 macOS 开发机的 5190、18108、3307 不参与。

## 1. R1 · 批准时补齐目标

- 待确认 Windows 11 x64 主机代号、独立合成 MySQL 实例与库代号、执行窗口（上海时间起止）、现场执行人和授权范围。用代号关联现场私有清单，真实主机名、UUID、账号及密钥不发到会话。未提供目标或环境不可用只记阻塞，不推断工具可达，不远程登录。
- 本人确认已有授权的普通运行身份、私有配置维护人、预初始化合成库、仅目标库直接 SELECT 的应用账号、已有合成业务管理员及可辨认的合成计划。包内两普通角色页面列表为空，使用业务管理员核计划。禁止使用数据库账号登录页面。不得新建账号、授权、建库、迁移、插入样本或借用旧 Docker 验证库。
- 仅用仓根 `.local/ARCH-BE-017/delivery04/` 四件交付物。本人通过认可的私有方式准备到场，代理不复制、不外发。以本表为可信比对依据，不只比同目录校验文件。

| 文件 | SHA-256 或预期内容 |
| --- | --- |
| AIIS-PW-csharp-js-win-x64.zip | `6989f45f579b726509cb13fbaaa739df2ddfc440e2494ebbf3f1620f51c553ee`，59,936,852 字节 |
| AIIS-PW-csharp-js-win-x64.zip.sha256 | 内容为上行 ZIP 摘要 |
| manifest.csv | `5625504efad271be6a2b7bda2be57ce2bba2bb2d04203b34cc1ba6a9ef3bf6e8` |
| runtime.example.json | `90a2f98af34569735b995ca1758aac1e9e1121cd7cc4a136aeb7e55a925dda8a` |

## 2. R2 · 本人现场按[包内教程](../../deployment/windows-csharp.zh-CN.md)执行

1. **AC1 验包与权限。** 依教程应用机第 1–3 步，使用 PowerShell 7.4+ 验包或由可信运维机验包并核实到场一致性。全新本地 NTFS 中文含空格路径，如 `C:\AIIS\版本 01`，510 项相对路径、大小和摘要一致。普通账号仅需读取执行，预建 logs 可写。包外 private 目录、runtime.json、ca.pem 无链接或公开继承，所有者和权限仅限运行身份、SYSTEM、Administrators，运行身份仅需遍历和读取。
2. **AC2 启动与就绪。** 运维预置模板对应的包外配置，保持 ReadOnly、actions、Asia/Shanghai、排班未采用、Profiles 空，签名与绑定各用独立的至少 32 随机字节。现场核对证书主机名、Windows 已信任的完整链与 ca.pem、VerifyFull、目标 UUID、库、来源账号和单库权限。不安装证书、不降低校验。确认 18108 空闲后按第 4 步在解压根设置两个环境名为 Production，AIIS_RUNTIME_CONFIG 指向包外绝对路径，前台运行 `.\AIIS.Backend.Api.exe`。核 PID 及路径，只听 127.0.0.1:18108。/health 和 /ready 均 200 且后者就绪才继续。核 stdout 与 logs 的 JSONL 已脱敏。
3. **AC3 查询。** 新私密窗口打开 `http://127.0.0.1:18108/`。首页 200，匿名 /api/v1/auth/me 为 401。本人登录核对本人信息、计划列表命中合成样本，直接刷新 `/plan/list` 仍可查询，页面与 API 同源。关闭私密窗口，不调用退出、保存或任何写操作。
4. **AC4 停启。** 排空后 Ctrl+C，确认端口释放。原目录原配置复启一次，核就绪和新窗口重新登录，再停机核释放。出现冲突、摘要异常、信任不足、拒启或未就绪立即停在对应步骤，仅停止本次进程，不接管旧服务、不切目标、不改数据。关闭专用终端，清除本次进程变量。

## 3. R3 · 证据与交接

每项仅回传通过或失败、主机和实例代号、系统架构、时间、摘要核对结果、监听与释放、响应码、样本是否命中和必要的脱敏错误分类。注明是否有共享 .NET，已安装时不声称验证了无共享运行时环境。禁止提交原始日志、配置、令牌、人员信息、业务数据或整屏截图。

按 aiis、project-governance、backend-arch、frontend-ui 执行。Development 仅在 [tasks.md](tasks.md) 区分本人实测、代理核对和未测项。fresh Verification 仅在 [checklist.md](checklist.md) 独立比对 A 候选、现场证据与 AC1–4，证据不足只补缺项，不冒称亲自上机。本人单独终验 B。终验后现场仅清理本次解压目录、日志与专用临时副本，保留既有私有配置、合成库和源交付包至本人另定。授权到期前完成停机，超期清理另确认。禁止修改源码、CI、包或系统配置，不做 Daily、028、GitHub、tag、发布、现场部署或服务安装。

**建议批准语**「批准 ARCH-BE-017 r3 B，Windows 主机代号〔填写〕，独立合成 MySQL 实例及库代号〔填写〕，上海时间〔起止〕。本人执行，确认上述只读权限、预初始化数据、私有 ACL 和证书条件具备，仅验证 delivery04 并按范围收尾。」

## 附录 · r2 原文及此前历史

以下自 Task ID 至文件末尾原字节 SHA-256 为 `981142379fcbae46dd3ad8f1a45d6805dec52acec85525aa2016f6641d31706a`。r2 只终验 A，B 不继承其批准。

Task ID: ARCH-BE-017
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r2 A，待 ARCH-BE-021 r3 A 公共配置、目标校验及就绪检查稳定后交 Development 实施。B 未批，禁止 GitHub、tag 和发布。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 与 JS 同源的 Windows x64 自包含目录 ZIP、本地教程与实机接通
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner
Depends On: ARCH-BE-021 r3 A 的非开发配置及就绪检查
Related Task: ARCH-BE-020、ARCH-BE-025、ARCH-BE-028、ARCH-PW-006
Updated: 2026-12-23 Asia/Shanghai

# Windows 解压运行 JS + C#

**交付一个 ZIP。** 保留整个解压目录，运行 `AIIS.Backend.Api.exe`，在同一台电脑打开 `http://127.0.0.1:18108/`。ASP.NET Core 同时提供 JS 页面和 `/api/v1`。现场只需浏览器、已准备好的受控配置和可用的 MySQL，应用机无需另装 .NET、Node、Python、Docker 或 Nginx。单独复制 EXE 会缺文件。首版只支持回环访问、前台启停，局域网托管另议。

[025 r8](../ARCH-BE-025-csharp-shared-dev-auth/checklist.md) 已终验本机 API 接通，未证明 Windows 或全部业务行为。现有 5190、18108 和 3307 不参与本任务。与 [PW-006](../ARCH-PW-006-windows-python-web-operations/spec.md) 的 Docker 运维路线分开。实施前按 [021 r3 A](../ARCH-BE-021-csharp-docker-delivery/spec.md) 实际交付核对原生配置、目标校验及就绪语义，复用其公共能力，不依赖 Docker 镜像。公共能力未就绪时先停在规格，不嵌入开发脚本或第二套认证。028 已知差异及未验证项保留，不重开全量 QA。

## 1. A · 本地构建与目录包

以下均是**拟交付**命令。构建机使用 Windows 11 x64、PowerShell 7.4+、[锁定 SDK](../../backend-csharp/global.json) 10.0.403、Node 22 及 [pnpm 11.11.0](../../frontend-javascript/package.json)，可访问项目声明的软件源。也允许在 macOS 上用同一入口交叉发布 Win-x64，分开记录，实机结果只归 B。

```powershell
# 仓库根，显式构建。裸调用只显示帮助。
pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId local01
```

1. 限制 RunId 为单段安全名称，在仓根 `.local/ARCH-BE-017/<RunId>/` 新建独占目录，重名即停。核对正式源码与干净副本摘要，记录提交及未提交差异摘要。排除本机环境、密钥、旧输出、测试数据和缓存。构建工具及发布 CLI 任一步非零即停止，不输出半成品 ZIP。
2. 在 JS 副本依次执行 `pnpm install --frozen-lockfile`、`pnpm check:access --mode production`、`pnpm build`。沿用 021 的公开构建参数白名单与页面权限校验，固定相对 `/api/v1`，关闭 mock、演示登录，禁加载个人 .env。核对无开发地址、代理目标、调试映射、非公开环境值。只复制审核通过的 dist 内容到发布目录 `wwwroot/`。
3. 在 API 副本校验 SDK、常规锁与 NuGet.Config，再执行下列命令。仅 A 首次由 Development 在独立副本把第二次还原的 `--locked-mode` 换成 `--use-lock-file` 生成新的 RID 专用锁，审查 RID 增量、包版本和内容哈希后整合。普通打包缺锁即停。不得改原锁、漂移 SDK 或依赖。

```powershell
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config -r win-x64 -p:SelfContained=true -p:Configuration=Release --lock-file-path packages.win-x64.lock --locked-mode
dotnet publish AIIS.Backend.Api.csproj -c Release -r win-x64 --self-contained true --no-restore -o $out
```

4. `$out` 为本次新建发布目录。包根含 EXE、同名 DLL、deps/runtimeconfig JSON、运行时、原生库、业务所需资源、非秘密默认配置、wwwroot 和双语指引。包外另交 `runtime.example.json`、逐文件相对路径/大小/SHA256 清单、`AIIS-PW-csharp-js-win-x64.zip` 和 `.zip.sha256`。逐项核准清单，拒绝秘密、真实配置、日志、数据库文件、测试、源代码、调试符号及越界链接。ZIP 用全新目录解压后逐项比对，篡改样本必须被检出。目录包较大，更新内置运行时需重新构建。

## 2. B · Windows 实机启动与回退

仅在 B 另批的独立 Windows 11 x64 主机、合成账号和已初始化的专属 MySQL 上执行。审批时明确测试目标标识、期限和账号用途，凭据不进任务记录。缺环境可单独交验 A。B 未完成不得宣称 Windows 实机已通过。

1. 普通用户在无共享 .NET、Node、Python 的干净主机核对可信渠道提供的 ZIP 摘要和解压文件清单。将新版本解压到全新目录。确认 18108 空闲，端口冲突不接管。包外文件 `runtime.json` 由获授权运维人员从模板准备，ACL 只给指定运行身份和受控管理员。安装目录、wwwroot 和日志目录均不存该文件。授予日志目录必要写权。
2. 由数据库管理员提供目标地址、库名、实例 UUID 与最小权限应用账号，密钥管理方提供独立签名和绑定密钥，业务管理员提供启用模块、角色权限及受控目录。按 021 的 `Runtime`、`Modules`、`Auth`、`BusinessTimeZone`、`Profiles` 合同填写，上海时间，首次 `Runtime:AccessMode=ReadOnly`。禁用个人 User Secrets、Python .env、开发配置回落和密码命令行。缺配置、可疑文件权限或错误目标不得就绪。技术账号不能用来登录页面。
3. 在解压根目录运行，命令仅含示例路径。应用从 EXE 所在目录加载静态内容，站点只监听指定回环。标准输出与落盘日志为脱敏 JSONL。

```powershell
$env:DOTNET_ENVIRONMENT = 'Production'
$env:ASPNETCORE_ENVIRONMENT = 'Production'
$env:AIIS_RUNTIME_CONFIG = 'C:\AIIS\private\runtime.json'
.\AIIS.Backend.Api.exe
# 另开一个终端
Invoke-RestMethod http://127.0.0.1:18108/health
Invoke-RestMethod http://127.0.0.1:18108/ready
```

4. `/health` 仅表明存活，`/ready` 通过才进入浏览器。用现有合成业务账号登录，核本人信息和计划列表、直接刷新已授权深链接。匿名 `/api/v1/auth/me` 返回 401。仅对 HTML 导航提供 Vue history 回退，缺失资源、API、健康、文档路径不得返回 SPA 伪成功。禁止列目录、读取包外路径或下载配置，生产 Swagger UI 关闭。保留 FastEndpoints 原认证、权限及错误语义。
5. 确认无在途后 Ctrl+C 并核端口释放，复启后重新登录。升级先并排解压校验，停止旧版后启动新版。若失败，确认新进程退出和数据库兼容后恢复原目录及原配置。禁止双开同一业务、失败换端补写或回滚数据。C# 不建表、不迁移，结构仅归独立批准的 Python Alembic 流程。

## 3. 修改范围与精简验收

仅以下 A 实现路径，以 `platform-world/` 为根。B 只增加证据。适用 aiis、project-governance、backend-arch、backend-script-tooling、code-document-indexer，页面核对遵循 frontend-ui。禁止改业务端点、JS 源码、原锁、部署编排或 CI。

- `backend-csharp/` 下的 `scripts/package-windows.ps1`、`packages.win-x64.lock`、`Program.cs`、`Configuration/WindowsWebHost.cs`、`tests/AIIS.Backend.Tests/Configuration/WindowsWebHostTests.cs`。只做打包、Windows 外置配置路径和 ACL 适配、显式 Windows 宿主下的静态文件与 SPA 路由，保持其他入口原行为。
- `backend-csharp/README{,.zh-CN}.md`、`backend-csharp/CODE_INDEX.md`、`deployment/README{,.zh-CN}.md`、`deployment/windows-csharp{,.zh-CN}.md`、`deployment/windows-csharp/runtime.example.json`。模板仅占位且不自动启用。主协调者同步必要索引。

| 级别 | 可验收结果 |
| --- | --- |
| A | 正式候选锁定构建成功，记录版本、命令、哈希、白名单和解压核验。用合成宿主定向核静态文件、深链接、受保护 API、未知路径、配置拒绝和日志脱敏。无需连接真实库。 |
| B | 同一 ZIP 的原生环境、路径含空格和中文、端口归属、就绪、登录及查询、停止与复启有可复核证据。无写入测试或现场操作。 |
| 各阶段 | Development 在 tasks.md 记录交接和资源。fresh Verification 仅在 checklist.md 独立复核同一候选的产物、证据和关键分支，不重复全量构建矩阵。Human Owner 分阶段终验。阻塞项明确列出。终验后按归属清退独占临时目录和测试进程，保留已交付包至本人确认停用。 |

### Human Owner 范围批准 · 2026-12-23

总控会话转达本人原话，PM 代录。

> 好的，那就按你的建议，验收通过 ARCH-REL-002 r1 和 ARCH-PW-003 r2 AC01，批准 ARCH-REL-003 r1 A、ARCH-PW-006 r2 A+B、ARCH-BE-021 r3 A+B、ARCH-BE-017 r2 A，按各自规格授权隔离环境、临时数据库权限及清退，保护现有3307。帮我同步到相关会话并行推进，不要过度QA，暂不操作GitHub、不推tag、不发布。

本任务仅批准 **r2 A** 的隔离打包、同源 JS、双语教程、定向合成核验和按归属清退。待 021 r3 A 公共能力稳定后启动。本任务不借用其他任务的数据库或 Docker 权限，不触碰现有 3307、5190、18108。B Windows 实机未批，不操作 GitHub、不推 tag、不发布、不部署，尚未终验。

送审稿 SHA256 为 `2d4cd3d636cc1f26f93dfa5e7c707aea262dfb9f7598e97a7c18bbb5760d50eb`。复算时将第 3、6 行还原为下列前两行，再把本小节从标题至代码块结束行（含）替换为第三行，保持 UTF-8、LF。

```text
Status: draft
Handoff: 待 Human Owner 审阅。A 打包，B Windows 实机，分别批准。GitHub 自动化与实际发布另批。
**本次仅征求 A 范围批准。** 建议回复「批准 ARCH-BE-017 r2 A，公共运行配置就绪后实施 Windows 自包含 ZIP、JS 同源入口和双语教程。仅做打包及合成核验，B 另批。」不包含真实库、Docker、安装器、签名、系统服务、外网、发布或部署。
```

## 4. 后续可选自动构建

另批后，Human Owner 手工创建并推送获准的不可变 annotated tag。GitHub Actions 在 Windows runner 校验 tag 与源提交，使用同一打包脚本和固定锁，仅上传 ZIP、校验值、清单及无秘密示例。使用者从 Actions 中对应运行的 Artifacts 下载，核对 tag、提交、有效期和 ZIP 校验值。不得由 Agent 创建或推送 tag，不自动创建 Release 或部署。自动化不能替代 B。

## 附录 · r1 未批准历史原稿

以下从 `Task ID` 起为原文，SHA256 为 `4445a213f38c5c96ca784d84fd310a7e27f5934b061f12ebdbe6f304bdf3a507`。其中旧匿名 Plan、无库启动和旧路径均只作追溯，执行依据以 r2 为准。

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

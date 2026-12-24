Task ID: ARCH-BE-017
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r2 A delivery04 → fresh-context Verification。B 未批。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Updated: 2026-12-23 Asia/Shanghai

[批准规格](spec.md) SHA256 981142379fcbae46dd3ad8f1a45d6805dec52acec85525aa2016f6641d31706a。正式工作树 HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e，含未提交源码。下文 R 为仓根 .local/ARCH-BE-017，D 为 R/delivery03。只交 A，021 A 公共入口已供复用。

## 变更

- platform-world/backend-csharp 下 Program.cs 仅增加 Windows 包识别与 UseRouting 前的同源分流，Configuration/WindowsWebHost.cs、tests/AIIS.Backend.Tests/Configuration/WindowsWebHostTests.cs、scripts/package-windows.ps1、packages.win-x64.lock、README.md、README.zh-CN.md、CODE_INDEX.md。复用 021 RuntimeStartup 与 ContainerStartup 的 Windows 配置、ACL 和就绪检查，未改共享实现。保留开发与容器入口、原双锁及并行变更。
- platform-world/deployment 下 README.md、README.zh-CN.md 仅增链接，[中文教程](../../deployment/windows-csharp.zh-CN.md)、[英文教程](../../deployment/windows-csharp.md)、[模板](../../deployment/windows-csharp/runtime.example.json)。未改 JS 源码、部署编排、业务端点或 CI。

## DEV self-check

macOS arm64，PowerShell 7.6.0、SDK 10.0.403、Node 22.19.0、pnpm 11.11.0、Vite 5.4.21。隔离 HOME、TMPDIR、XDG_CACHE_HOME、NUGET_PACKAGES，关闭遥测与更新检查。NuGetAudit=false，未评估漏洞。沙箱还原 NU1301，授权访问官方 NuGet 后成功。pnpm 离线试装因缓存布局缺包失败，改用 R/home 内复制的 index.db 和已验证锁缓存、链接只读 CAS 并设 pnpm_config_store_dir、offline=true、package_import_method=copy。CSSM/工作负载提示和 Vite 大分块警告未阻断。

1. R/seed 常规还原 0。首次 RID 还原 --use-lock-file 产生额外 osx-arm64，单 RID 模拟锁定还原 NU1004。于 R/rid 设 RuntimeIdentifier=win-x64 后运行下列第二条 restore，仅制锁时将 --locked-mode 换为 --use-lock-file，0。Python 比对 net10.0 完全相同，仅增加 net10.0/win-x64 下 MySql.Data 26.10.0 和 System.Windows.Extensions 10.0.8，版本及 contentHash 与原锁一致。审查后整合专用锁 SHA256 ce72e1dd7d782d52db408daed96b5a6d30ab59ca4b078219ab0baf28f585ce75。常规锁 f3753bd50fbc7279cccfafe21d35be38d7f63a94335cc440dc2b42f0b3ce87a9。
2. 裸调用 0 仅帮助，RunId ../bad 与重复 build02 各 1。probe01 拦住 Axios 无浏览器裸 origin 后退出 1，无 ZIP。核实 axios/lib/platform/common/utils.js 后仅豁免 window.location.href 的该回退表达式。R/inspect 审查发布内容。build02 通过，随后增加静态目录链接、输入父目录和 NuGet 源检查，最终只取 delivery03。传入 VITE_BAIT=DEV_ONLY_017，UseSharedCompilation=false。以下入口及内部命令均 0。

```powershell
pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId delivery03
# JS 副本
pnpm install --frozen-lockfile
pnpm check:access --mode production
pnpm build
# API 副本
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
$env:RuntimeIdentifier = 'win-x64'
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config -r win-x64 -p:SelfContained=true -p:Configuration=Release --lock-file-path packages.win-x64.lock --locked-mode
dotnet publish AIIS.Backend.Api.csproj -c Release -r win-x64 --self-contained true --no-restore -o $out
```

3. 公开构建参数只设 /api/v1、10000、mock/演示登录/排班采用 false、两角色空页面列表、AIIS 名称和默认品牌。39 路由、11 分组。包仅含进程和运行时 DLL、EXE、deps/runtimeconfig、非秘密 appsettings、业务合同及 read-columns、两份教程和 wwwroot 的 HTML、JS、CSS、SVG。发布暂存剔除 NuGet.Config、global.json、PDB、web.config 和空 staticwebassets.endpoints.json。file 核 PE32+ x86-64，两个框架 10.0.14。python3 R/verify.py 0，正式树与副本 411 项输入哈希相同，API 源码与测试副本一致。ZIP、清单和独立解压逐项大小与 SHA256 相同，共 510 项含 106 项 Web 文件，无测试哨兵、代理目标、调试映射或开发端口。核新增链接、git diff --check 0。教程验包段仅替换目标为 R/版本 01，pwsh -NoProfile -File R/check.ps1 0，R/tamper.ps1 仅篡改此解压副本后重验，准确拒绝 wwwroot/index.html，预期 1。
4. R/test 合成副本 dotnet restore tests/AIIS.Backend.Tests --locked-mode 0，dotnet build tests/AIIS.Backend.Tests --no-restore --disable-build-servers 0，零警告零错误。首次 VSTest 沙箱回环拒绝，授权后 dotnet test tests/AIIS.Backend.Tests --no-build --filter 'FullyQualifiedName~WindowsWebHostTests|FullyQualifiedName~ContainerStartupTests|FullyQualifiedName~RuntimeStartupTests' 0，首次与最终均 23/23。TestServer 空宿主验证 /、/plan/list、JS、健康与就绪分流、匿名受保护 API 401、未知 API/缺失资源/文档/配置拒绝。Production 下设合成 AIIS_RUNTIME_CONFIG=/synthetic/DEV_ONLY_017/runtime.json，dotnet AIIS.Backend.Api.dll 预期退出 1，R/reject.log 仅 configuration_invalid JSONL，无路径和哨兵。未连接数据库。

## Developer handoff

D/commit.txt 和 changes.txt 记录基线与差异文件，逐输入摘要在 D/sources.sha256。交 Verification 复核以下同一候选及关键分支，避免无关矩阵。SHA256 如下。

| 文件 | 摘要 |
| --- | --- |
| D/AIIS-PW-csharp-js-win-x64.zip，59936450 字节，同目录 .zip.sha256 | b25e3b33af5eb1cc9f9524483e05240a2d806c51ed3f779e55b6ecbdd3886f65 |
| D/manifest.csv | c84e87373a4d28ccc6f9b952ecf1283e27141c351d6eb0fe499cf4cacacd2bed |
| D/runtime.example.json | 90a2f98af34569735b995ca1758aac1e9e1121cd7cc4a136aeb7e55a925dda8a |
| D/sources.sha256 | 8da4f31d95995a2d9f76080a5f12c477c0a87bbb8b322b905b1bd3bdf7093bae |
| Program.cs | 683f27754aa7f3f1af71181ba57ce67bcf75fc9a8ffe775a82bc71f2a885962c |
| WindowsWebHost.cs | dfe82c5ab61f64859e218547dbbb8a23208ef5b348921dcc0bacac324d510a4f |
| WindowsWebHostTests.cs | 9a32fa6c76bbebe01184cf9c533eaab74fc605c5ad133e6ff4f7fec0fb3a7f7f |
| package-windows.ps1 | 0983decb2e4fb4b09da80fc1aac0bc51d2aaf023822ee92337eb0fc9cbac6427 |

Windows 原生构建与运行、实际 NTFS ACL、原生就绪/登录/查询与复启均未验证，B 未批。正式源码已整合，未接入现用环境或真实库，未操作 GitHub、tag、Docker 或现场。未复验 028。

## 临时资源

无常驻测试进程。测试自建临时站点已删除。R 下保留构建与测试副本、离线缓存、工具、日志、验包及篡改样本供复核。A 终验后由协调者定向回收无依赖部分，勿跟随缓存链接删除外部文件，保护通知与 QA 目录。D 下 ZIP、.zip.sha256、manifest.csv 和 runtime.example.json 保留至本人确认停用。

## r2 A · 更新交接 delivery04 · 2026-12-23

最终候选为 R/delivery04，以上 delivery03 记录保留作历史依据。正式树仍为 fb5498572c03d76dfaa472e4ac24d1aa53d76b6e 加未提交修改。仅更新 deployment/windows-csharp.md、deployment/windows-csharp.zh-CN.md 和本记录。依据 021 对锁定驱动 MySql.Data 26.10.0 的排查，Windows 须预有可信证书链，保留外置 ca.pem，核主机名、链和 CA 匹配。单放该文件不保证成功或排他信任。缺失则停交管理员。未安装信任、改公共代码或运行 B。

- 原隔离环境执行 pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId delivery04，退出 0。冻结安装、页面检查、生产构建、两次锁定还原、自包含发布和解压核验均成功。python3 R/verify04.py 和范围 git diff --check 退出 0。逐项复算 ZIP、解压与清单 510 项，含 Web 106 项。包内两篇教程与正式树字节相同。
- diff 比较前后 sources.sha256 与 manifest.csv 均预期退出 1。411 项输入仅两篇教程变动。507 项产物相同，另有两篇教程及重新编译的 AIIS.Backend.Api.dll（SHA256 83e5941485371a66130c3feefab930b31f24cd721705ccf46be5ca1496496fe9）。Python 逐字节定位 DLL 差异在 PE 时间戳、RegexGenerator 与 OpenApiXmlCommentSupport 生成名称哈希、模块标识及调试目录含 delivery03/04 的 PDB 路径、标识和校验值。源文件与锁未变，复用既有 23 项合成测试和篡改拒绝证据。
- AIIS-PW-csharp-js-win-x64.zip 共 59,936,852 字节，SHA256 6989f45f579b726509cb13fbaaa739df2ddfc440e2494ebbf3f1620f51c553ee，包外 .zip.sha256 相符。manifest.csv 为 5625504efad271be6a2b7bda2be57ce2bba2bb2d04203b34cc1ba6a9ef3bf6e8，sources.sha256 为 046df8dbfba2b1931618c66519f072a4e7274d10edb788de1a05d48dcfa8fe72，runtime.example.json 未变。交独立 Verification 核对此候选差异。

无新增常驻进程。R/delivery04.log、R/verify04.py、两版构建副本保留供复核，终验后按归属回收无依赖部分。保留 delivery04 下 ZIP、校验值、清单和模板至本人确认停用。

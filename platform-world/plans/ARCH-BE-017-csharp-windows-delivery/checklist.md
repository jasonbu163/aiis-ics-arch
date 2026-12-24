Task ID: ARCH-BE-017
Revision: r2
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification, Human Owner
Handoff: Human Owner 已终验 r2 A delivery04。B 未批。主协调者负责清退临时环境并保留 Windows 交付包。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Updated: 2026-12-23 Asia/Shanghai

## A · 初次交接独立复核（delivery03）

Verification（verify017a，fresh context）核对[批准范围](spec.md)与[开发交接](tasks.md)，SHA256 分别为 `981142379fcbae46dd3ad8f1a45d6805dec52acec85525aa2016f6641d31706a` 和 `cc9ceeb65b4a9e32bc16055ee84c49c988ad4508a3e2eec43d0c1351f26f5712`。仅按 r2 §1、§3 验 A。正式工作树 HEAD 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，含并行未提交变更，按实际输入摘要区分。以下 R 为仓根 `.local/ARCH-BE-017`，D 为 R/delivery03，Q 为 R/qa。

环境为 macOS arm64，Darwin 24.6.0，PowerShell 7.6.0，.NET SDK 10.0.403，VSTest 18.7.0。QA 独立 HOME、TMPDIR 及 CLI 缓存均在 Q 内，停用遥测与更新检查。命令从仓根执行或进入所列目录。以下成功检查均退出 0，预期拒绝和首次受限另列。

| 验收面 | 独立检查与结果 |
| --- | --- |
| 正式源码与锁 | `git rev-parse HEAD`、`git diff`、`git status --short`、`shasum -a 256` 和 Python 逐项复算。交接时 411 个输入与正式树及 D 副本相同。测试副本 C# 源码和三组测试对应正式文件。Program、WindowsWebHost、测试与打包脚本摘要符合 tasks。API、测试常规锁与 `git show HEAD:<路径>` 字节相同。专用锁 `ce72e1dd7d782d52db408daed96b5a6d30ab59ca4b078219ab0baf28f585ce75` 的 net10.0 与原锁相同，仅新增 win-x64 下 MySql.Data 26.10.0、System.Windows.Extensions 10.0.8，resolved 和 contentHash 一致。 |
| 打包与构建证据 | `pwsh -NoProfile -File platform-world/backend-csharp/scripts/package-windows.ps1` 仅帮助，追加 `-Build -RunId ../bad` 或已有 `qa` 均按预期退出 1。检查脚本、D/commit.txt、changes.txt 和 R/delivery03.log。开发在 macOS 使用 Node 22.19.0、pnpm 11.11.0 冻结安装及生产权限检查，39 条路由、11 组，双角色空页面列表，关闭 mock、演示登录与排班采用。两次锁定还原、单 RID Release 自包含发布和解压核验成功。QA 复用该次构建，未重复还原或发布，未审计依赖漏洞。 |
| 交付包 | `python3 -B` 内存读取 ZIP、CSV、PE 头、deps 与 runtimeconfig。510 项路径无重复、越界和链接，每项大小与 SHA256 对照清单、D/publish 和 D/verify，106 项 Web 文件另与 dist 对照。API DLL 同 Release 输出。EXE 为 x64，运行时 win-x64，两个框架均 10.0.14。含所需业务资源、非秘密默认配置及双语教程。未发现源码、PDB、测试、真实配置或日志混入。Web 含 /api/v1，无开发端口、代理目标、构建哨兵或调试映射。外置模板与正式树相同，ReadOnly、上海时间、密钥和 UUID 为占位。 |
| 教程与拒绝路径 | 核对[中文](../../deployment/windows-csharp.zh-CN.md)与[英文](../../deployment/windows-csharp.md)的前置条件、验包、配置来源、ACL、启动、检查及回退，核对新增 README 链接和源码索引，范围内 `git diff --check` 通过。抽取双语相同验包段，用 `pwsh -NoProfile -NonInteractive -Command` 仅替换目标至 Q/版本 01，完整解压验包通过。在该 QA 副本向 index.html 追加 3 字节，重跑清单段退出 1，准确报告 wwwroot/index.html。 |
| 合成宿主 | Q 中以 `dotnet vstest R/test/tests/AIIS.Backend.Tests/bin/Debug/net10.0/AIIS.Backend.Tests.dll --ResultsDirectory:Q/results '--TestCaseFilter:FullyQualifiedName~WindowsWebHostTests\|FullyQualifiedName~ContainerStartupTests\|FullyQualifiedName~RuntimeStartupTests'` 复用开发合成测试 DLL。首次沙箱阻止 VSTest 临时回环，SocketException 13、退出 1。获准后原命令 23/23 通过，零跳过。内存 TestServer 覆盖首页、HTML 深链接、非 HTML 和 POST 拒绝、JS、缺失资源、受保护 API 匿名 401、未知 API、配置及文档拒绝、探针分流。复核 Program 中 UseRouting 前 Windows 同源分支、保留路径、外部路径检查及 Production 回环配置。合成宿主使用模拟端点，未执行真实就绪查询。 |
| 配置与脱敏 | 三组测试含配置混源、目标字段、授权及密钥校验。Production 下以 Q 中不存在的带哨兵路径设置 AIIS_RUNTIME_CONFIG，运行 `dotnet R/test/bin/Debug/net10.0/AIIS.Backend.Api.dll`，预期退出 1。stdout 仅一条 configuration_invalid JSONL，无路径与哨兵。macOS 在原生环境检查即拒绝，不证明 Windows ACL 或实机日志落盘。 |

### delivery03 摘要

- ZIP 共 59,936,450 字节，SHA256 与包外校验值一致，为 `b25e3b33af5eb1cc9f9524483e05240a2d806c51ed3f779e55b6ecbdd3886f65`。
- manifest.csv 为 `c84e87373a4d28ccc6f9b952ecf1283e27141c351d6eb0fe499cf4cacacd2bed`，runtime.example.json 为 `90a2f98af34569735b995ca1758aac1e9e1121cd7cc4a136aeb7e55a925dda8a`。
- sources.sha256 为 `8da4f31d95995a2d9f76080a5f12c477c0a87bbb8b322b905b1bd3bdf7093bae`，其中 SharedDatabase.cs 为 `4f95d96e762da0ac8e44c3da25c55e444f94147aae8da1b9d73d532bc4b5639a`。

## A · 最终交接复核（delivery04）

最终 [tasks.md](tasks.md) SHA256 为 `3adec60d0a50b3f8b77735743860c988398681d7532a15e2e410de67ba2bbab1`，spec 与 HEAD 未变。复核 R/delivery04.log 和正式树，用 `diff -u` 对比两次 sources.sha256、manifest.csv，`diff -ru` 对比两版 deployment，均按预期退出 1。两篇指南增加一致的 Windows 证书链前置条件，要求预先信任服务器证书链、核验主机名和 ca.pem，缺失即停。未安装证书或修改系统信任。

以 R/delivery04 重做上述 `python3 -B` 逐项校验及 `shasum -a 256`、范围 `git diff --check`，均退出 0。411 个输入与正式树一致，仅两篇教程相对 delivery03 变动。510 个 ZIP 文件与清单、发布和解压副本一致，两篇包内指南逐字节等于正式树。507 项产物未变，另有两篇指南及重编译的 AIIS.Backend.Api.dll。两版 DLL 等长，逐字节差异共 827 字节，集中在 PE 头、生成名称、模块和调试元数据，符合交接记录。最终 DLL 与本次 Release 输出相同，SHA256 为 `83e5941485371a66130c3feefab930b31f24cd721705ccf46be5ca1496496fe9`。全部 C#、JS、锁、打包脚本、验包命令及测试源码未变，沿用上面独立复验的 23 项结果与篡改拒绝证据。

| R/delivery04 文件 | SHA256 |
| --- | --- |
| AIIS-PW-csharp-js-win-x64.zip，59,936,852 字节，独立复算与 .zip.sha256 相同 | `6989f45f579b726509cb13fbaaa739df2ddfc440e2494ebbf3f1620f51c553ee` |
| manifest.csv | `5625504efad271be6a2b7bda2be57ce2bba2bb2d04203b34cc1ba6a9ef3bf6e8` |
| runtime.example.json | `90a2f98af34569735b995ca1758aac1e9e1121cd7cc4a136aeb7e55a925dda8a` |
| sources.sha256 | `046df8dbfba2b1931618c66519f072a4e7274d10edb788de1a05d48dcfa8fe72` |

## 独立 QA 交接时的结论与范围

**ARCH-BE-017 r2 A · delivery04 · qa_passed**。正式树已整合，自包含目录包、同源资源、合成核验与双语指南满足 A。无 A 阻塞项，待 Human Owner 终验。delivery03 仅作历史证据。未执行 B、Windows 原生构建、NTFS 权限、实际证书信任、连库、真实登录或重启测试，当前不能确认 Windows 实机可用。未操作现用环境、Docker、GitHub、tag、发布或部署，未扩测 028。

## Human Owner 终验 · 2026-12-23

主协调者转达本人原话，Verification 代录与本任务相关的决定。

> 验收 ARCH-BE-020 r4、ARCH-BE-021 r3 A+B、ARCH-BE-017 r2 A，清退对应临时环境，保留 Windows 交付包。接下来准备原生启动换版和 Windows 实机验证方案，先给我看一下 spec。

**ARCH-BE-017 r2 A · delivery04 · owner_accepted**。终验覆盖上表所列候选的本地交叉构建、同源目录包、合成验证和双语指南。B 仅准备规格供审阅，尚未批准 Windows 实机验证。本次记录沿用独立 QA 证据，未重跑测试。主协调者另行执行并核对清退，保留 Windows 交付包。
2026-12-23 主协调者清退回执。已核实 411 项输入与正式树一致、ZIP SHA256 与原核验值一致，逐项核准 510 个文件。已清除 `.local/ARCH-BE-017/` 下的旧候选、临时工具、源码和测试副本、日志与缓存，仅保留 `delivery04/` 下的 ZIP、`.zip.sha256`、`manifest.csv` 和 `runtime.example.json` 至本人确认停用。

## QA 交接时的临时资源

QA 未启动常驻服务，测试已退出，合成宿主自建站点由测试回收。Q 下保留 CLI 目录及验包篡改副本，R 下开发资源见 tasks。终验后由协调者按归属回收无依赖临时资源及旧候选，保护外部缓存链接。R/delivery04 下交付用 ZIP、校验值、清单与示例保留至 Human Owner 确认停用。

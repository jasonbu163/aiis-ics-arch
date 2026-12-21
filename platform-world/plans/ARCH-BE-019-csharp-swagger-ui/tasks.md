Task ID: ARCH-BE-019
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 2026-12-21 dev019 交主协调启动 fresh-context Verification，独立复核后由 Human Owner 终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# Development 实施与自检

已核对 [r1 批准记录](spec.md)，SHA-256 为 `b64cc42aff0cc4011127385b90a1b10b14aafc1b6ff10053f13285fb02aeebc7`。正式工作树基于 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`，已整合，未提交。保留 011 和并行合同、索引等既有变更。

## 交付文件

相对 `platform-world/backend-csharp/` 的实现和文档如下。

- `AIIS.Backend.Api.csproj`、`Directory.Packages.props`、`packages.lock.json`、`tests/AIIS.Backend.Tests/packages.lock.json`。仅 UI 直接依赖、项目引用边与测试传递项。
- `Program.cs` 仅在路由匹配前将 GET 别名指向原模板 v1，Development 挂载本地 UI，健康操作命名。模块注册、授权、配置、业务代码未变。
- `Common/Serialization/PlanOpenApi.cs`、新增同目录 `PlanOpenApiExamples.cs`、`PlanOpenApiText.resx`、`PlanOpenApiText.zh-CN.resx`。按实际操作生成参数、模型、示例和双语说明，消除路由自动附加的 Api 标签及可空错误数组的错误常量约束。
- `app/Plan/Endpoints/CreatePlanEndpoint.cs`、`GetPlanEndpoint.cs`、`ListPlansEndpoint.cs` 仅文档描述。新增 `tests/AIIS.Backend.Tests/Contracts/SwaggerUiTests.cs`。
- `README.md`、`README.zh-CN.md`、`CODE_INDEX.md`，仓根 `contracts/pw-api-standard.md`、`contracts/pw-api-standard.zh-CN.md`、`contracts/pw-api-index.md`、`contracts/pw-api-index.zh-CN.md` 的 C# 段及本任务 `tasks.md`。未修改接入指南、规格、验收文件或计划索引。

## AC1 · 隔离还原、构建、测试

macOS 15.8.3 arm64，SDK 10.0.403。下文 D 指仓根 `.local/ARCH-BE-019/dev-HDfwu4/`。以 rsync 排除 bin、obj、plans 建立 D/src，D/run 进入该副本，通过 env -i 仅传工具路径和隔离 HOME、APPDATA、TMPDIR、DOTNET_CLI_HOME、NUGET_PACKAGES 等，关闭遥测、工作负载检查、共享编译和在线 NuGetAudit。没有读取真实秘密、.env 或真实数据库。既有锁按官方 source 和 .nupkg.metadata 的 contentHash 比对再复制到私有缓存。签名包原始 SHA512 与 NuGet contentHash 算法不同，未用前者替代后者。

官方直连首次 curl DNS 失败，提权后 TLS 失败。主协调经 NuGet 官方 IPv4 下载的 `../official/swashbuckle.aspnetcore.swaggerui.11.0.1.nupkg` 经 shasum -a 256 核对为 `740e1fdd080b3f66133e66313c97fc52aaf3efeca95770cf9a17e7db78e92067`，unzip 核对 net10.0 无额外包依赖。临时独立缓存工程执行 `dotnet restore D/cache.csproj --source D/../official` 退出 0，仅用于填充私有缓存。项目始终使用原 NuGet.Config。首次非锁还原 NU1301，使用 `dotnet restore <下列两个项目> --configfile NuGet.Config --ignore-failed-sources` 从缓存生成锁，NU1801 在线源不可达警告。两锁与 HEAD 对比仅新增 UI 11.0.1 和测试引用边，contentHash 均为 `Mu0j015xm7W/Axz6J6bXrh+/qEiyUGQUIGrWWvivv732yO1LtnmyV3zRwWB1dOFvlrU/CWUZqIYe1+hIcsCacg==`。曾观察外部进程同时刷新正式 API 锁及 obj，未使用其输出作为证据。正式两锁取自下列隔离锁定还原通过的 SDK 输出，未手改。

以下命令分别退出 0。首次编译纠正媒体类型名后最终构建 0 警告 0 错误。沙箱 VSTest 绑定失败，提权后无库 14/14 通过、0 跳过。开发环境缺连接串的独立 DLL 探针沙箱内停滞，核对目录后停止，提权重跑 `DOTNET_ENVIRONMENT=Development dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll` 退出 1，报告 database_configuration_invalid。

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
dotnet build AIIS.Backend.Api.csproj --no-restore
dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```

## AC2–6 · HTTP、浏览器和一致性

`D/run node D/check.cjs` 提权退出 0，独立 DLL 进程使用本次合成连接串、未监听回环端口和动态 HTTP 端口。首次页面发现 Api 重复分组，已消除。一次快速重复导航时旧请求取消伴随通用异常映射日志，最终等首屏完成再切换，日志仅见预期校验失败。D/check.log、各环境 JSON、*-v1.json、*.log 留作复核。

- AC2。Development 62189、关闭 62210、恢复 62226、Production 62253、Staging 62268。每个进程内两条 GET 禁跳转均 200 application/json，深度相同。核验引用、唯一 ID、排序、每项一个标签、参数与响应。无顶层及操作 security、无 securitySchemes，无可继承要求。合成 POST 仅在 MSTest 调用 CreatePlanJson.Parse 和其校验器，未向启用的服务提交成功业务。
- AC3。真实 Google Chrome 与 Playwright，新上下文禁止非本次 origin，阻止 service worker。首屏及 url/configUrl 覆盖尝试仍只读取本地资源及 /openapi.json，无外部请求尝试、无自动业务请求。展开 Service、POST 和列表，检查示例及写入警告。Try it out 输入 101，Execute 实发 GET /api/v1/plans?page=1&pageSize=101&coilNo=EXAMPLE-001&grade=G&materialStatus=special&status=planned，HTTP/code 422，plan_invalid_request，data null，pageSize / pagination_range。ListPlansEndpoint 在进入 service.List 前求值 PlanQueryIn.Parse 并抛错。证据 D/Development.png、Development-health.png、Development-post.png、Development-parameters.png、Development-422.png、Development-network.json、Development-422.json（含响应头）。
- AC4。独立进程关闭后页面与两份 JSON 仅 Service，健康 alive，集合 GET、详情 GET 和空对象 POST 全 404。新进程恢复四项并重复 422。证据 D/Development-off*、Development-restored*。
- AC5。两非开发进程未用 profile，/docs、/docs/index.html、实际使用的 swagger-ui.css、index.css、swagger-ui-bundle.js、swagger-ui-standalone-preset.js、index.js 均 404，健康及 JSON 正常。
- AC6。仓根 `python3 D/audit.py`、`git diff --check -- platform-world/backend-csharp` 均退出 0。23 对非空资源键、无占位符，双语正文均在两份相等 JSON 中。检查本地文档链接、实际操作和新增文件，复核未跟踪合同的 C# 段。D/source.sha256 按相对路径排序，每行 SHA256、两空格和路径，覆盖 47 个 .cs、.csproj、.props、.Config、.json、.resx 文件，排除 bin、obj、plans。正式源与受验副本逐字节一致，清单 SHA256 为 `67fd7dbf3df9ebc3d053c9fd425f1f718f2e34e58b4fd96e31a0a034f78af9ae`。

仅验证本机隔离无库开发体验。未验证真实读写、数据库兼容性、Windows 或部署，未更改常驻服务。开发者按 README 使用配置与 dotnet run 后可访问 /docs。后续绑定器和错误映射变动需同步文档。请独立 Verification 使用全新隔离副本复核同一 r1 和正式工作树。

## 临时资源

本次浏览器、测试宿主、服务和探针均已结束。D 保留副本、缓存、日志、脚本、清单和截图供独立复核，主协调另管 `.local/ARCH-BE-019/official/`。待 Human Owner 终验、确认正式整合及证据持久化后由主协调定向清退。无容器、数据库或部署变更。

Task ID: ARCH-BE-019
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 2026-12-21 独立 Verification 通过，2026-12-22 Human Owner 已终验 ARCH-BE-019 r1 的无库范围。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 独立验收记录

**qa_passed**。AC1–6 全部通过，无阻塞、返工或延期验收项。仅覆盖 macOS 上 C# 开发文档和无库交互。未验证成功业务读写、真实数据库或跨后端兼容性、Windows 打包、部署或发布。008 的终验状态不变。

2026-12-21 上海时间，qa019 以 fresh context 独立复核 [批准规格](spec.md) 和 [开发交接](tasks.md)。正式工作树 HEAD 为 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`，包含未提交的 019 交付及其他并行工作。前后核对 SHA-256，规格为 `b64cc42aff0cc4011127385b90a1b10b14aafc1b6ff10053f13285fb02aeebc7`，交接为 `0445ae3ea74ec499cd24ce991d74afef0cae757fdb608346780124df0108c4e5`。另读开发构建、测试、网络和响应记录。以下结果来自独立运行。

## AC1 通过 · 构建与无库回归

macOS 15.8.3 arm64，SDK 10.0.403，net10.0。Q 指仓根 `.local/ARCH-BE-019/qa-qesTyn` 的绝对路径。以 `python3 "$Q/init.py"` 从正式树复制编译输入至 Q/src，排除 bin、obj、plans。Q/run 先切到该目录，以 env -i 隔离 HOME、APPDATA、TMPDIR、CLI 和 NuGet 缓存，关闭遥测、共享编译及在线审计。未读取真实凭据或使用真实数据库。

只读比对本机 81 个锁定包的官方源、版本、NuGet contentHash 后复制到私有缓存。主协调留存的 NuGet 官方 SwaggerUI 11.0.1 包 SHA-256 为 `740e1fdd080b3f66133e66313c97fc52aaf3efeca95770cf9a17e7db78e92067`。解包核对 net10.0 目标，使用临时 cache.csproj 仅填充缓存。两项目仍用原 NuGet.Config，API 锁只增 UI 直接项，测试锁只增中央传递项和项目依赖边，两锁及缓存 contentHash 一致。未另作联网漏洞审计。

以下命令从仓根执行，均退出 0。SDK 沙箱报告 CSSM 和 workload 检查提示，两个锁定还原成功，构建 0 警告、0 错误，VSTest 在允许回环端口环境下 14 通过、0 失败、0 跳过。独立 Development DLL 缺连接串时按预期退出 1，报告 database_configuration_invalid 和 Database:ConnectionString。

```bash
sh "$Q/run" dotnet restore "$Q/cache.csproj" --source "$Q/../official"
sh "$Q/run" dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
sh "$Q/run" dotnet restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
sh "$Q/run" dotnet build AIIS.Backend.Api.csproj --no-restore
sh "$Q/run" dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
sh "$Q/run" node "$Q/probes.cjs"
python3 "$Q/audit.py"
git diff --check -- platform-world/backend-csharp
```

## AC2、AC4、AC5 通过 · 进程与 HTTP

每组重新启动进程。仅给当次进程传 README 的 Database__ConnectionString 合成模板，DB 端口由 127.0.0.1 动态分配后关闭监听。首次使用 C# 工程默认 profile，执行 `dotnet run --no-restore -- --Urls=http://127.0.0.1:49508`，日志确认使用 Properties/launchSettings.json。其余使用 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll --Urls=http://127.0.0.1:<端口>`，明确传入对应环境和模块开关。五组 /health 均 200 且仅返回 `{"status":"alive"}`。同组、同一 HTTP origin、同请求头、不跟随跳转，/openapi.json 与 /openapi/v1.json 均 200 application/json，解析后深度相等。servers 对应各自端口。

| 环境 | HTTP / 合成 DB 端口 | 双入口及页面 |
| --- | --- | --- |
| Development 默认 | 49508 / 49509 | 4 操作，Chrome 实发 422 |
| Development 关闭 Plan | 49618 / 49619 | Modules__Plan__Enabled=false，新浏览器与两份 JSON 仅 Service，集合和详情 GET、空对象 POST 均 404 |
| Development 恢复 Plan | 49636 / 49637 | 开关 true，4 操作恢复，Chrome 再次实发 422 |
| Production | 49655 / 49656 | 4 操作，页面和资源 10 路径均 404 |
| Staging | 49661 / 49662 | 4 操作，页面和资源 10 路径均 404 |

非开发环境逐一检查 /docs、/docs/、/docs/index.html 及 /docs/ 下开发时加载的 swagger-ui.css、index.css、swagger-ui-bundle.js、swagger-ui-standalone-preset.js、index.js 和 favicon-16x16.png、favicon-32x32.png。关闭时保留已有服务标题 AIIS Plan learning slice，未残留 Plan 分组、模型或路由。各组原始结果见 Q 下各环境的 -1.json、-2.json 和 .log。

各启用组均逐项核对 21 处引用及 29 个错误示例。顶层、操作均无 security 字段，无 securitySchemes，无可继承授权要求。完整标签顺序 Plan、Service，每项仅一个标签。三项 Plan ID 与 008 QA2 原始 JSON 按方法路径一致。表内 Plan ID 省略相同前缀 `AIISBackendappPlanEndpoints`。

| 操作 | ID | 响应码 |
| --- | --- | --- |
| GET /api/v1/plans | ListPlansEndpoint | 200、422、500、503 |
| GET /api/v1/plans/{id} | GetPlanEndpoint | 200、404、422、500、503 |
| POST /api/v1/plans | CreatePlanEndpoint | 200、409、415、422、500、503 |
| GET /health | GetServiceHealth | 200 |

核对 6 个单值 query、默认 1 和 20、偏移限制、模糊与等值过滤、倒序和分页字段、详情必填正 Int32。POST 模型 21 字段，6 项必填，仅 remark 可空，禁止额外字段。示例与规格一致，SwaggerUiTests 将生成的示例传入 CreatePlanJson.Parse，实际经过 CreatePlanValidator，未向服务提交该示例。核验成功信封、固定 4/3/2 位小数字符串、上海整秒 +08:00 与 Unix 毫秒。失败模型 data 为 null、errors 可为空或字段数组，示例与错误映射匹配，涵盖 422 请求和卷号校验、409 冲突及 503 数据库不可用与写入结果未知。错误与成功示例的结构均按各自引用模型检查。数据库相关示例只核对源代码和生成文档。

## AC3 通过 · Chrome 真实交互

Node 22.19.0、Playwright、本机 Google Chrome 159 无头模式，1440×940，每轮全新用户目录，阻止 service worker 和非本次 origin 请求。正常导航和带外部 url、configUrl、validatorUrl 参数的导航均只读本机页面资源与 /openapi.json。浏览器页面请求记录中无外部尝试、无自动业务请求。查看两组、健康示例、详情参数、POST 示例与执行前可见的双语写库警告。列表点击 Try it out，6 个可编辑框，pageSize 从 20 改为 101，点击 Execute。

实发 `GET /api/v1/plans?page=1&pageSize=101&coilNo=EXAMPLE-001&grade=G&materialStatus=special&status=planned`。HTTP 422，X-Request-Id 为 `0HNQV62LSSD99:00000007`。页面显示以下响应。ListPlansEndpoint 在调用 service.List 前求值 PlanQueryIn.Parse，size 超过 100 直接抛出校验错误，日志记录 plan_validation_failed。

```json
{"code":422,"message":"plan_invalid_request","data":null,"errorCode":"plan_invalid_request","timestamp":1797836680971,"errors":[{"field":"pageSize","rule":"pagination_range"}]}
```

已目视核对 Q/Development-home.png 和 Q/Development-422.png。另存 Development-post.png、Development-inputs.png、Development-service.png、Development-requests.json、Development-response.json 及 Disabled、Restored 对应证据。

## AC6 通过 · 文案、边界与整合

原始英文及 zh-CN resx 各 23 个不重复非空键，无占位符。英文与中文宿主设置下生成的摘要、说明、参数、响应和警告均匹配对应中文在前的双语资源。Chrome 展开后核对可见说明，未见缺键回显。两版 README、HTTP 规范和操作索引的 ID 与实测相符，CODE_INDEX 包含新增 4 文件。初次检查 264 个本地文件链接可达，含规格与开发记录，另核对 README 所引 008 和 011 章节。

以主协调 baseline/hashes.json、保留的原件、git diff 和未跟踪文件清单核对。排除 8 份索引中 019 行，基线变化为 12 个 C# 工程文件、4 份合同，另新增 4 个 C# 工程文件，均在批准清单内。未发现覆盖 011、其他任务或 Python 接入指南的改动。正式源码、Q/src 与开发 source.sha256 的 47 项逐字节一致，清单 SHA-256 为 `67fd7dbf3df9ebc3d053c9fd425f1f718f2e34e58b4fd96e31a0a034f78af9ae`。正式树已整合，未提交。开发者可按 README 用合成配置启动后访问 /docs，未切换常驻服务。

## Human Owner 最终验收

2026-12-22（上海时间），Human Owner 明确回复“验收 ARCH-BE-019 r1。”据此登记 `owner_accepted`，仅限上述 r1 范围。后续配置对齐、Docker、启动日志、其他模块 API 迁移与 JS 前端联调另行审阅。

本次由 Verification（accept019）依主协调转交的原话登记，未重测。原 qa019 的独立结论和证据保留。登记前核对提交 `73643694d1ea3593cb93cd471f38ada4eb8f2008` 中的任务三文件与工作树一致，原 checklist.md 的 SHA-256 为 `3bb11cdd0bda4f0a5a9af21d2d2d1a4568c74bfbc4150db5517b22990d92b144`。

## 资源收尾

### 2026-12-21 QA 交接时

五个服务进程均记录 backend_stopped 并退出 0，测试宿主与三个 Chrome 上下文已结束。无常驻预览、容器或数据库。Q 下隔离副本、缓存、临时脚本、配置目录、浏览器资料、日志、JSON、截图，以及同任务 dev-HDfwu4、baseline、official 目录保留供终验核对。终验后由主协调确认正式树整合、证据持久化及无其他依赖后定向清退。

### 2026-12-22 终验后

据主协调交接，正式工程与开发、QA 两个候选的 47 项文件逐字节一致，三文件证据已持久化。主协调以 `lsof` 确认临时目录内无打开文件、10 个测试端口无监听后，定向回收 `.local/ARCH-BE-019/` 下的 `dev-HDfwu4`、`qa-qesTyn`、`baseline`、`official`、`notifier` 及空根目录。用户的 18108 进程未动。登记时复核任务临时目录已不存在，三文件仍在，无本任务临时资源留存。

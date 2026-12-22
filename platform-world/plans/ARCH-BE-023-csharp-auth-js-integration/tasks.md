Task ID: ARCH-BE-023
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-023 r2 已整合，交独立 fresh-context Verification 复核 AC1–5
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 四项认证接口及原版 JS 隔离验证

批准版 [spec.md](spec.md) SHA-256 79878cac58b665b72b6aa0a92173d53ee1f2dd1e581e583f9bfb7c9f2420348c。022 r2 已终验。DEV1 对应 AC1–3，独立宿主装配真实模块、内存存储和探针。DEV2 对应 AC4，原版 JS 代理到回环宿主。DEV3 对应 AC5，锁、非 MySQL 回归、正式入口边界和文档核对。

## 范围与正式文件

基于 73643694d1ea3593cb93cd471f38ada4eb8f2008 加未提交工作树。既有改动含 020 的 Web csproj、Program、Configuration、Logging、测试、文档、启动配置，按当前文件保留。只在 `platform-world/backend-csharp/` 增改以下 19 项，另写本 tasks.md。正式 Web 保留原入口、Registry 和 Plan。测试宿主单向引用 Web，以 ModuleRegistry.Validate 产生的显式端点列表装配，不执行 Web Program。Python、JS、合同、用户配置和其他任务未改。

- `app/User/{AuthService,Contracts,Endpoints,ModuleManifest}.cs`，`Common/Auth/UserPermissions.cs`，`Infrastructure/Auth/SessionTokens.cs`。
- `AIIS.Backend.Api.csproj`、`Directory.Packages.props`、`packages.lock.json`。
- `tests/AIIS.Backend.AuthHost/{AIIS.Backend.AuthHost.csproj,MemoryStores.cs,Program.cs,packages.lock.json}`、`tests/AIIS.Backend.Tests/{Auth/SessionTests.cs,packages.lock.json}`、`tests/scripts/auth-check.mjs`。
- [README](../../backend-csharp/README.md)、[中文版](../../backend-csharp/README.zh-CN.md)、[CODE_INDEX](../../backend-csharp/CODE_INDEX.md)。

## DEV1 · AC1–3

以 022 r2 的 PW229/232/233/234 对照 Python user 路由、schemas、security、jwt、role_permissions、JS api/auth.js 和 store/user.js。独立 HTTP 验证使用 Node fetch，OpenAPI 仅四个路径及方法，Tag 均为 User - Authentication，operationId 对应 022 行，只有 me/logout 列 JWTBearerAuth。权限探针隐藏，GET /api/v1/plans 404。四项成功 HTTP 200，数值 code 200、message 字符串、data、Unix 毫秒 timestamp。错误使用实际 HTTP 状态，不返回成功外壳。与 Python 相比，错误 detail 为稳定字符串，422 只报告首个问题的 loc/msg/type，省略敏感 input、上下文及原始异常。

| 请求 | 人工可复核的脱敏自测结果 |
| --- | --- |
| POST /api/v1/auth/login | 带残留 Bearer、伪造 role，仍按当前用户返回整数 id、username、name、role、排序去重 capabilities 及 accessToken、refreshToken、tokenType Bearer、expiresIn 900。错密、未知和停用均 401。缺字段、数组、数字等 422。 |
| GET /api/v1/auth/me | 合法 access 200，身份直接位于 data，与 login 一致，含 phone/email null、isActive true、status active、createdAt 为 null 或 +08:00。缺身份、签名错误、误用 refresh 或撤销后 401。 |
| POST /api/v1/auth/refresh | 两种字段名均成功，换发不带 user，新旧两组不同，旧 refresh 可重用。缺失或类型错误 422，错误签名、access 混用及撤销后 401。 |
| POST /api/v1/auth/logout | 无 body、空对象成功 data null，原 access 重放 401，refresh 仍可用。两种字段名携同用户 refresh 均撤销两者。附无效或他人 refresh 返回 401，自己的 access 仍撤销，另一用户的 access 和 refresh 都可用。字段类型错 422。受保护入口 401 带 WWW-Authenticate Bearer。 |

MSTest 用随机口令、标准 bcrypt 2b 合成摘要、可控时钟和变更用户验证旧 access、refresh 的停用、删除、角色降级、15 分钟和 1 天过期。每次启动 32 字节独立随机密钥，HS256，固定算法、签名、时间、类型、sub、唯一 jti。内存并发字典在访问时清理到期项。两种字段各自撤销后 8 路并发重放全 401。

legacy 和 actions 分别实跑 supervisor 有 system 或仅 user.write、operator 空集及 system 或 user.read，admin 和 supervisor 有 read/write，operator 只读或空。探针无身份 401、有权 204、缺权 403，之后 me 200。MSTest 核对未知角色、未知 legacy 脱敏告警、legacy operator 保留 system 服务端权限但剔除写能力、actions 两组 write 展开和 operator 禁写。宿主启动时非法模式、错误数组、未知 action、反向越级和原始 legacy 非子集均退出 2。只覆盖 user 域。

## DEV2 · AC4

协调者提供 `.local/ARCH-BE-023/js-live-dev/`，原版 pnpm 11.11.0、Vite 5.4.21，复用现有 pnpm 已安装依赖的隔离复制，协调者比对安装锁与 pnpm-lock.yaml。DEV 在该副本及正式 JS 各执行 `shasum -a 256 -c "$D/../js-source.sha256"`，各 246/246。无 .env。全新无头 Chrome 非持久上下文、禁同步和密码保存提示、未采集 console、HAR 或 trace，无拦截与伪造。

`http://127.0.0.1:59849/login` 同源 /api/v1 代理至 `http://127.0.0.1:59636`。脚本 lsof 核实单一回环监听。VITE_APP_PORT、VITE_PROXY_TARGET 分别指向上述端口与后端 URL，VITE_API_BASE_URL=/api/v1，VITE_FRONTEND_MOCK_ENABLED、VITE_LOGIN_DEMO_ACCOUNTS_ENABLED 均 false，两项页面授权仅 monitor.temperature。actions 测试 supervisor 仅 user.write，operator 仅 user.read。脚本用四组独立随机 15 字节 Base64 口令经 stdin 逐行交付 admin、supervisor、operator、disabled，适配原版 JS 密码最长 20 字符。无默认密码或持久化。

- Chrome operator 错密 POST login 401 留在 /login，再登录 200。原版 router.replace('/') 落到 /monitor/temperature，唯一菜单为温度曲线。写入过时缓存能力后重载恢复 user.read，直访 /auxiliary/shift 回退，打开资料确认表单，过程中 GET me 200 共四次。菜单悬停后确认无正文 POST logout 200 且 data null，两项缓存清除，回登录页。独立 HTTP 重放旧 access 的 me 为 401。
- 再次浏览器 login 200，独立 HTTP logout 200 后重载，浏览器 GET me 401，清 token/userInfo 并返回 /login。每条浏览器认证响应均与 Kestrel 方法、路径和状态配对，未见自动 refresh 或 Python 路径。
- 浏览器完成 GET /api/v1/monitor/observation-options 404 三次，宿主另有导航时未匹配 GET，合计四次 unmatched 404。按原版 curves.vue 选项失败后无法生成设备曲线，未阻断认证。未实现或模拟业务数据。

## DEV3 · AC5 与复跑

macOS arm64，SDK 10.0.403，net10.0，Node 22.19.0。D 为仓根 `.local/ARCH-BE-023/dev-r2` 绝对路径。复制前按文件名白名单选取 .cs、.resx、.csproj、三锁、Directory.Packages.props、NuGet.Config、global.json、空连接 appsettings.json、launchSettings.json 和 auth-check.mjs，排除 bin、obj、历史产物和本机配置。初始 49 项清单见 D/baseline。以 env -i 仅传 PATH、D，D/run 加载 D/env 设置 HOME、DOTNET_CLI_HOME 至 D/home、TMPDIR 至 D/tmp、NUGET_PACKAGES 至 D/packages 并关闭 CLI 遥测、工作负载通知。新上下文另建独立目录和环境。

在隔离 C# 副本使用以下命令。首次生成锁按项目先执行 `dotnet restore "$project" --source "$D/../official" --configfile NuGet.Config -p:NuGetAudit=false`，源为协调者准备的官方包。最终 `../run sh ../final` 调用下列流程，退出 0，记录 D/final.log。只增强 HTTP 并发用例后再执行 `../run node tests/scripts/auth-check.mjs`，退出 0，端口 61020、61043、61047、61083，新增 8 个会话并发配对退出 200、16 路撤销后重放 401。浏览器与正式入口分支未改变。

```sh
shasum -a 256 packages.lock.json tests/*/packages.lock.json > ../locks.sha
for project in AIIS.Backend.Api.csproj tests/*/*.csproj; do
  dotnet restore "$project" --configfile NuGet.Config --locked-mode
  dotnet build "$project" --no-restore
done
shasum -a 256 -c ../locks.sha
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
export AUTH_JS="$D/../js-live-dev"
export AUTH_PLAYWRIGHT=/Users/jason/.npm/_npx/31e32ef8478fbf80/node_modules/playwright
export AUTH_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node tests/scripts/auth-check.mjs browser
```

- 三次原生锁定还原、编译及锁校验均 0，非 MySQL 52/52（既有 42、新增 10），0 跳过。正式入口 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll` 在 127.0.0.1:58536，Development 隔离 HOME、空闲端口合成连接参数。health 和 docs/index.html 200，双 OpenAPI 相同，仅三个匿名 Plan 与 health，四项 auth 和探针皆 404。未请求可入库的 Plan 操作。浏览器分支用 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`。
- 新增直接包 JwtBearer 10.0.14、Microsoft.IdentityModel.JsonWebTokens 8.19.2、BCrypt.Net-Next 4.2.1 和 Microsoft.Bcl.Cryptography 10.0.16。IdentityModel.Tokens 传递下限 10.0.2 受 GHSA-jhxf-6qff-p2jg 影响，显式固定修复版本。新增间接包 Microsoft.IdentityModel.Abstractions、Logging、Protocols、Protocols.OpenIdConnect、Tokens、System.IdentityModel.Tokens.Jwt 均 8.19.2。既有依赖包版本和内容哈希无变化。逐项核对三锁内容哈希与 NuGet .nupkg.metadata、官方包 SHA512 与缓存 .sha512 一致。
- 在线 NuGet 服务索引不可达，出现 NU1900，不能把在线审计宣称为通过。另对照协调者下载的官方 base 和 update（2026-12-22T03:27:47Z）与新包版本，协调者全量核算 API 47、Tests 91、AuthHost 47 个包均未命中该快照。
- 开发排障曾出现离线包未备齐、空宿主未注册 Routing、正式入口提前实例化认证服务、文档自动附加 Api 标签、空正文 415、受保护退出缺 challenge 和菜单点击关闭。已分别补源、注册 Routing、改为请求期解析、关闭自动 Tag、为无 Content-Type 的 POST 保留 JSON 绑定、补 Bearer challenge 和按真实悬停交互处理。最终回归结果见上。
- 仓根 `git diff --check -- platform-world/backend-csharp platform-world/plans/ARCH-BE-023-csharp-auth-js-integration`、Python 校验 README 两版与 CODE_INDEX 相对链接、正式源码逐字节核对、`shasum -a 256 -c "$D/integrated.sha"` 均 0。19 项整合清单 SHA-256 为 8276ae1117560525187a8cffcab8d2c6141ed8609e2db994ec9a008ea9684697。D/final.log 未检出原始身份头、密码、令牌或 bcrypt 摘要。未保存 HAR、会话输入或浏览器资料。

## Developer handoff

ARCH-BE-023 r2 的实现已整合至正式工作树，未提交。交独立 fresh-context Verification 按上述文件和批准规格重新验证 AC1–5。正式服务仍无认证，无库宿主需按隔离流程临时启动。禁止切换 5190、共库、真实配置修改、发布或部署。本次不证明 Python 令牌兼容、跨实例撤销、持久化、完整管理能力或业务页面可用。refresh 可复用，原版 JS 无正文退出只撤销 access。无既往 QA 返工。

资源收尾：DEV 的浏览器上下文、Chrome、Vite、Kestrel 与合成会话均已关闭，最终浏览器及正式端口复查无监听。保留 D 下隔离源码、构建产物、缓存、临时 HOME、脚本与脱敏证据供独立复核。协调者提供的同任务 official、metadata、js-live-dev、js-source.sha256 仍供复核，归主会话在终验、证据持久化且无依赖后统一定向清退。未创建数据库、容器或共享卷。

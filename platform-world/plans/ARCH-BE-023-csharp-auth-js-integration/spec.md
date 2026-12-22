Task ID: ARCH-BE-023
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-023 r2，交 Development 实施四项认证接口、权限校验与原版 JS 隔离无库浏览器联调
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 四项认证会话与 JavaScript 隔离浏览器联调
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-BE-007, ARCH-BE-008, ARCH-BE-015, ARCH-BE-018, ARCH-BE-019, ARCH-BE-020, ARCH-BE-022

# C# 首批认证与现有 PW JavaScript 浏览器联调

## 1. 目标与边界

按 [007 r2](../../../plans/ARCH-BE-007-csharp-backend-architecture/spec.md)、[020 r2 第 5 节](../ARCH-BE-020-csharp-dotenv-startup/spec.md)、[PW 规范](../../../contracts/pw-api-standard.zh-CN.md)、[索引](../../../contracts/pw-api-index.zh-CN.md)和[集成指南](../../../contracts/pw-api-integration-guide.zh-CN.md)验证四个用户操作。[020 r2 已终验](../ARCH-BE-020-csharp-dotenv-startup/checklist.md)，沿用 ASP.NET Core 原生 appsettings.json、开发期 User Secrets 与 dotnet run。先核对 [022 r2 清单及联调顺序](../ARCH-BE-022-csharp-api-migration-inventory/spec.md)，再实施本单 A 批。两单分别审批，基线冲突先停。

**5190 是后续 JS 与 C# 联调入口。** 目标为 JS 5190 同源 `/api/v1`，以 `VITE_PROXY_TARGET=http://127.0.0.1:18108` 代理到正式 C# 开发服务。TS 5191 继续对接 Python 8000，共用合同，不增加前端语言分支，也无需等待 TS 完成。本单仅用隔离端口。后续另批独立 C# 开发库、持久化和正式认证授权，补齐 D 必需依赖与 B 任务字段，隔离验证 Plan 完整页面并消除匿名访问风险后，方可单独申请切换 5190。按 022 第 2 节复测和回退，禁止共库或 Python 混用兜底。

当前 [global.json](../../backend-csharp/global.json) 固定 SDK 10.0.403，禁用滚动升级。[Program.cs](../../backend-csharp/Program.cs) 仅注册 Plan manifest，并按启用端点类型过滤，未装配登录认证。[Web 项目](../../backend-csharp/AIIS.Backend.Api.csproj) 排除 tests/** 的编译、Content 和 None 项。[现有测试项目](../../backend-csharp/tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj) 单向引用 Web。新宿主也只单向引用 Web，独立入口，不执行正式 Program，不允许反向引用。

推荐将真实端点、服务、密码核验、JWT 与授权策略写入 C# 正式源码，以独立 Kestrel 测试宿主装配同一模块，只替换用户及撤销记录的持久层为进程内存。浏览器跑原版 Vue 和真实 HTTP。正式启动入口保持原样，仍只有 008 的三个匿名 Plan 操作，不挂载新模块、合成账号或探针。测试宿主仅挂载认证，禁用 Plan 和所有数据库访问。由此可先证明交互和拒绝行为，无法证明持久化、跨实例撤销、Python 令牌互认、共享用户库或正式服务可登录。008 QA2 不等于终验。

## 2. 需求与实际合同

R1. 以 [Python 路由](../../backend-python/app/user/api/v1/auth.py)、[请求](../../backend-python/app/user/schemas/auth.py)、[ApiSchema](../../backend-python/common/schema_base.py)、[响应](../../backend-python/common/response.py)及 [JS 调用](../../frontend-javascript/src/api/auth.js)为准。前缀为 `/api/v1/auth`，英文 Tag 为 `User - Authentication`。成功 HTTP 200，JSON 为数值 code 200、message、data、Unix 毫秒 timestamp。递归 camelCase，refreshToken 输入兼容 refresh_token，输出只用前者。令牌组为 accessToken、refreshToken、tokenType 固定 Bearer、expiresIn 为 access 有效秒数。身份字段为 id、username、name、role、capabilities 字符串数组。[User.id](../../backend-python/app/user/models/user.py) 是 Integer，C# 采用 int，两个响应均输出 JSON 整数。

| 操作 | 请求及成功 data | 拒绝与状态变化 |
| --- | --- | --- |
| PW232 POST /login | 匿名 JSON username、password，返回令牌组及 user 身份 | 错密、未知或停用统一 401，匿名入口可忽略 JS 残留 Bearer |
| PW229 GET /me | 有效 access Bearer，直接返回当前身份及 phone、email、isActive、status、createdAt，允许缺失联系信息及创建时间为 null，有值的创建时间带 +08:00 | 无有效身份 401，停用或删除后旧令牌失效 |
| PW234 POST /refresh | 无需 access，必填 refreshToken，按当前用户重新签发令牌组，无 user | 无效、过期、已撤销、类型错误、用户不可用均 401。按 Python 现状，签发新组不会自动撤销旧 refresh，记录重用风险 |
| PW233 POST /logout | 有效 access Bearer，允许无 body、空对象或可选 refreshToken，成功 data 为 null | 先撤销本次 access。无 body 时原 refresh 仍有效。附合法同用户 refresh 时一并撤销。附无效或异用户令牌返回 401，原 access 仍已撤销，不影响他人会话 |

异用户撤销的主体校验是本批明确收紧项，Python 当前路由未显式比较两者 sub。参考 [依赖](../../backend-python/core/deps.py)，登录失败、失效凭据和权限不足按实际 HTTP 401/403 + detail 字符串，受保护入口 401 带 WWW-Authenticate Bearer。缺必填或请求类型错误 422 + detail 数组，定位字段和原因，禁止回显敏感输入。独立记录与 Python 框架默认错误细节的差别。不得用成功外壳掩盖错误或复用 Plan 的错误码。

R2. 参照 [安全工具](../../backend-python/core/security.py)与 [JWT](../../backend-python/core/jwt.py)，使用成熟 .NET 库校验 bcrypt 和签发、验证 JWT。Python 算法及期限由设置提供。本批隔离宿主固定 HS256，每次启动独立随机密钥至少 32 字节，access 15 分钟、refresh 1 天，测试可用可控时钟。验证签名、算法、有效期、sub、type、唯一 jti，包含 iat、exp，access 含 role。按 jti 并发安全撤销至过期。每次重新查用户、活动状态和当前授权，禁止信任客户端 role 或缓存能力。仅测试工程生成 admin、supervisor、operator 及停用合成账号，口令随机、仅会话内交付。不得读取真实 .env、User Secrets 或复用 Python 密钥，不设默认密码、静态令牌、跳过验证开关或 HTTP 造号入口。

依赖拟选 Microsoft.AspNetCore.Authentication.JwtBearer 做 Bearer 验证、Microsoft.IdentityModel.JsonWebTokens 做签发、BCrypt.Net-Next 做标准 bcrypt 核验。当前根锁未列上述包。实施时核对 net10.0、现有 ASP.NET Core 10.0.14 依赖线、IdentityModel 传递版本和安全通告，在 Directory.Packages.props 固定兼容的精确版本，禁止浮动。核对直间接包及内容哈希变更，三项目分别生成或更新 packages.lock.json，再逐个执行 `dotnet restore <项目路径> --configfile NuGet.Config --locked-mode`，确认锁无二次漂移。用非真实合成 bcrypt 样本验证兼容。包选择尚未还原验证，无法锁定时报告阻塞。

R3. 以 [角色规则](../../backend-python/core/role_permissions.py)的 user 域为限。测试组合输入 API_PERMISSION_MODE、SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON，仅使用合成值。legacy 在过滤前按原始键校验 operator 为 supervisor 子集，system 映射 user.read/write，operator 的 capabilities 剔除 user.write，但 legacy 服务端仍按 system 判断。actions 先将两组 user.write 展开包含 user.read，再校验子集，随后从 operator 有效授权及能力剔除 user.write。验证 supervisor 仅 write、operator 仅读可通过，反向配置应拒绝。Python 还处理其他模块，本批只声明 user 域，严格限制测试输入范围。admin 获本域全部，未知角色无能力。非法模式、错误数组、未知 action、越级配置拒绝启动，未知 legacy 不授权并脱敏告警。能力排序去重、随 login/me 返回，无单独 capabilities API，不能宣称用户管理已实现。

仅测试宿主挂载 GET `/__test/user-read`，经相同 Bearer 和服务端权限检查，legacy 要 system，actions 要 user.read。缺身份 401、身份有效无权 403、有权 204。探针不进正式工程、发布物或公开文档。四个认证端点自身无管理员门槛。

## 3. 真实浏览器与隔离

R4. 在仓库根 `.local/ARCH-BE-023/` 建独立工作副本、配置、构建输出、浏览器上下文和日志。按白名单复制当前源码，排除真实配置、密钥、历史输出，核对与正式源码一致。按 global.json、NuGet.Config 和锁文件使用 dotnet，JS 用 pnpm 及原锁。进程环境最小化，两个服务只绑定 127.0.0.1 不同空闲端口，Vite 用 `--host 127.0.0.1 --strictPort` 覆盖默认 0.0.0.0，核实实际监听，冲突即停。两端及正式入口无库回归均排除 5190、5191、8000、18108，回归另用空闲回环端口。按 [Vite](../../frontend-javascript/vite.config.js)设置 VITE_APP_PORT、VITE_PROXY_TARGET 指向隔离宿主、VITE_API_BASE_URL=/api/v1、VITE_FRONTEND_MOCK_ENABLED=false、VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false。VITE_SUPERVISOR_PAGE_ACCESS_JSON 与 VITE_OPERATOR_PAGE_ACCESS_JSON 均设为 `["monitor.temperature"]`。不改现有服务，禁止代理到 Python 或拦截伪造响应。使用全新非持久浏览器上下文，禁用密码保存、同步及含凭据的追踪，禁止复用用户浏览器资料。各轮结束关闭上下文并销毁登录态。

R5. 按 [登录页](../../frontend-javascript/src/pages/login/index.vue)、[路由](../../frontend-javascript/src/router/index.js)、[store](../../frontend-javascript/src/store/user.js)和 [布局](../../frontend-javascript/src/layouts/MainLayout.vue)验证。普通用户从 /login 经 / 进入唯一可见的 /monitor/temperature，验证菜单和未授权页面回退。仅验认证壳。逐项记录未迁移曲线等请求的路径、状态及界面影响，允许明确归属的未实现业务 404/405，禁止补假数据或放宽认证。若妨碍认证操作则记录阻塞。

页面重载从 token、userInfo 恢复，丢弃缓存 capabilities，再 GET /me，打开资料也触发 /me。页面没有自动刷新令牌流程。菜单确认退出发送无 body POST，必须同时核实成功响应和服务端撤销，前端 finally 清缓存不足以证明成功。单独用 HTTP 客户端调用 refresh、带 body 退出及探针，和 UI 证据分列。

## 4. 写入范围与排除项

- Development 仅可在 `platform-world/backend-csharp/` 下写 `app/User/`（静态 manifest、FastEndpoints、DTO、服务、存储接口）、`Common/Auth/`、`Infrastructure/Auth/`、`tests/AIIS.Backend.AuthHost/`、`tests/AIIS.Backend.Tests/` 的认证与隔离回归测试、`tests/scripts/` 下本批专用验证脚本。注册经既有 Registry，避免自动发现导致正式路由泄露。允许上述项目文件及锁、根 AIIS.Backend.Api.csproj、Directory.Packages.props、packages.lock.json 仅为必要 JWT/bcrypt 和项目引用调整，更新 README 双语及 CODE_INDEX.md。若必须改正式入口、公共 Registry 或 Plan，先修订。
- 本目录 Development 写 tasks.md，交接后 fresh-context Verification 写 checklist.md，索引由主会话同步。按 project-governance、aiis、backend-arch 的模块边界、interface-lineage-audit、frontend-ui 的项目实测规则与 code-document-indexer 执行，C# 依 007 的原生工具链。
- 不改 Python、JS、公共合同、真实配置或其他任务。排除 PATCH 资料/密码、用户管理、未迁业务、数据库与迁移、Docker、Windows 打包、发布、部署、Git 操作、真实账号及现场 I/O。接库、正式启用、持久撤销与密钥轮换、完整权限域及切换另批。

## 5. 验收与交接

1. AC1 对应 R1。逐操作记录脱敏 HTTP 正反例，覆盖两种输入别名、空 body、字段缺失、时间、错误和响应层级。核对测试宿主 OpenAPI 四项方法路径、Tag、Bearer 仅 me/logout，探针隐藏。
2. AC2 对应 R2。测试错密、停用、删除、角色变化、签名无效、过期、类型混用、换发前后重用、两种退出、异用户拒绝和并发撤销后重放。日志及持久证据不含密码、哈希、令牌、密钥或原始授权头。
3. AC3 对应 R3。两模式分别验证角色矩阵、非法配置、login/me 一致性及探针 401/403/204。403 后原身份仍能访问 me。页面不可见不能替代服务端拒绝证据。
4. AC4 对应 R4–R5。真实浏览器错密留在登录页、正常登录、目标路由、重载、资料读取、退出和已失效 access 重载清除 token/userInfo 回登录页均实测。记录隔离 URL、代理去向、网络状态和宿主对应请求，证明无 mock、无自动续期、无 Python 兜底。不得保存原始 HAR 或含凭据的控制台输出。
5. AC5 锁定还原、编译、新测试、既有非 MySQL 测试、正式入口无库启动及 OpenAPI、文档链接和差异检查通过。正式入口保持原 Plan 路由及文档，认证和探针不可达，隔离入口无 Plan，无数据库连接。交接给出可重跑命令、退出码、正式工作树差异、临时路径和限制。独立 QA 重新执行，缺少浏览器或依赖时标阻塞并说明解除条件。

回退时先停止本任务独占宿主和 Vite、关闭隔离浏览器，内存账号与令牌随进程失效。保留必要脱敏证据，终验后按项目规则定向清退。源码回退须另获指示，仅针对本批差异，保护并行修改。

## 6. 修订与批准

[r1 原稿](evidence/spec-r1-superseded.md) 未批准、未实施。r2 明确四项行号、隔离端口和未来联调配对，保留原四项验收要求。Human Owner 已精确批准本范围。进入 Development，developer_handoff 后由独立新上下文 Verification 核验，最终验收归 Human Owner。

草案建议批准语句为「批准 ARCH-BE-023 r2，按规格实施 C# 四项认证与权限校验，使用独立内存测试宿主和原版 JS 做无库、无 mock 浏览器联调，正式服务保持原样。」

### r2 范围批准

Human Owner 原话「验收 ARCH-BE-022 r2，批准 ARCH-BE-023 r2，按规格实施四项认证接口与权限校验，使用原版 JS 前端进行隔离无数据库真实浏览器联调。是不是人工测的话，我用5190 登陆就能试验出来了？」

获批草案 SHA-256 为 `fe78b1c795296e7d122fca4111f7bee3726697bfcd9512c64d5a59b91b34dc9a`。本单只记录 ARCH-BE-023 r2 范围批准。人工验证使用隔离地址，未批准切换 5190 或启用正式服务认证。

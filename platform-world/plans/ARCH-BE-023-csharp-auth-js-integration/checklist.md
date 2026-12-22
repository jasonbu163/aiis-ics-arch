Task ID: ARCH-BE-023
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-BE-023 r2 隔离无库范围，交协调者同步索引并按归属清退资源
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 四项认证与原版 JS 隔离联调独立验证

2026-12-22（上海时间），独立 Verification 在 Development 交接后以 fresh context 验证。未继承开发会话，未修改实现、配置、测试、规格或开发记录。QA1 结论为 **qa_passed**，无待修复失败、未解除阻塞或延期验收项。Human Owner 最终验收待定。

## 验证对象

- [批准规格](spec.md) SHA-256 为 `79878cac58b665b72b6aa0a92173d53ee1f2dd1e581e583f9bfb7c9f2420348c`。[开发交接](tasks.md) SHA-256 为 `5b13ffe9163cfc11ca1c7a856c570f9be11525e681dc7152d7dc08a6d2454ca4`。核对项目契约、角色、工作流、PW 与模块索引，确认 022 r2 已终验，023 r2 的批准与交接对应同一范围。
- 正式树 HEAD `73643694d1ea3593cb93cd471f38ada4eb8f2008` 加未提交改动。复核 Git 差异、未跟踪文件和 020 已有入口与配置改动。交接清单 `dev-r2/integrated.sha` 的 SHA-256 为 `8276ae1117560525187a8cffcab8d2c6141ed8609e2db994ec9a008ea9684697`，测试前后正式文件均 19/19 匹配。正式树已整合。对照 [模块](../../backend-csharp/app/User/ModuleManifest.cs)、[测试入口](../../backend-csharp/tests/AIIS.Backend.AuthHost/Program.cs) 和 [正式入口](../../backend-csharp/Program.cs)，Registry 只在测试宿主注册 user，Web 排除 tests，单向引用。正式入口、Plan 与公共 Registry 无本次认证接线。
- 从正式树独立白名单复制 61 项，排除 bin、obj、日志、.env 和个人配置。复核正式树与 QA 副本均 61/61 匹配，`source.sha` 摘要为 `ea1df1f6163f69ec7c7abe4eac166786b4cb8f3745ade249777906dac1973b4a`。原版 JS 源码及 js-qa 各 246/246 匹配，原锁和两侧 pnpm 安装锁 SHA-256 均为 `4f2af42cf5f4dd248f1dd7e7045569b0b2db658496d9ffbb48845f76c7793dcf`。未使用开发副本执行 QA。

## AC1–AC3 · 独立 HTTP 与单元回归通过

对照 [022 A 批](../ARCH-BE-022-csharp-api-migration-inventory/spec.md)、[Python 路由](../../backend-python/app/user/api/v1/auth.py)、[权限源](../../backend-python/core/role_permissions.py)、[JS 调用](../../frontend-javascript/src/api/auth.js)与实际 HTTP。回环 62870 的 OpenAPI 仅下列四项，方法、路径和 operationId 与清单一致，Tag 均为 `User - Authentication`，仅 me 和 logout 声明 JWTBearerAuth。无探针，GET /api/v1/plans 为 404。

| 行号与请求（前缀 /api/v1/auth） | 实测结果 |
| --- | --- |
| PW232 POST /login | 带残留 Bearer 与额外 role 仍按当前用户签发。200 的 data 含 accessToken、refreshToken、tokenType Bearer、expiresIn 900 和 user。身份含整数 id、username、name、role、capabilities。错密、未知用户、停用均 401。缺字段、数组、字段类型错误均 422。 |
| PW229 GET /me | 200 的 data 直接返回身份，能力与 login 一致，手机和邮箱为空，isActive 为 true，status 为 active，createdAt 为 null 或带 +08:00。无身份、签名无效、refresh 混用或撤销后均 401。 |
| PW234 POST /refresh | refreshToken 和 refresh_token 均可换发，200 仅返回新令牌组，无 user。旧 refresh 仍可用。缺正文、缺字段和错误类型 422，错误签名、access 混用和撤销后 401。 |
| PW233 POST /logout | 无正文、空对象均 200，data 为 null，旧 access 失效，原 refresh 仍可用。两种别名带同用户 refresh 可一并撤销。附无效或异用户 refresh 为 401，原 access 已撤销，他人两项凭据仍可用。字段类型错 422。 |

成功为 HTTP 200，数值 code 200、字符串 message、data 和 Unix 毫秒 timestamp。错误无成功壳，401/403 为字符串 detail，受保护入口 401 有 Bearer challenge。422 数组只报首个问题的 loc、msg、type，省略 Python 默认错误可能带出的输入。异用户退出按 r2 收紧。

- **AC2** [会话测试](../../backend-csharp/tests/AIIS.Backend.Tests/Auth/SessionTests.cs)用合成 bcrypt 2b、可控时钟及用户替换验证降权后重新授权、停用与删除拒绝两种旧令牌、15 分钟 access 和 1 天 refresh 过期。审读签发、Bearer 与刷新验证共用的签名和时间策略，每进程随机 32 字节 HS256 密钥，检查 sub、type、jti、iat、exp，access 含 role。每种别名撤销后各 8 路 refresh 重放均 401。另 8 组并行双撤销后 16 次重放均 401。
- **AC3** legacy 62847/62850、actions 62853/62870。两模式探针无身份 401，admin 与 supervisor 均 204，operator 空权限 403 后 me 仍 200，有 system 或 user.read 时 204。login/me 能力按序去重，operator 最多仅读。legacy 原始子集、未知键脱敏警告及 system 服务端写语义，actions 先展开 write 再比较子集并去除 operator 写权限，未知角色无权，均有源码及单测依据。两组只授 write/read 正向通过，反向越级、错误模式、非数组、未知 action、legacy 非子集五组启动均退出 2。只覆盖 user 域。

## AC4 · 原版浏览器通过

Chrome 159.0.8154.113，Playwright 1.66.0-alpha-2026-11-18，1440×900，全新非持久上下文。Vite `http://127.0.0.1:62899/login` 同源 /api/v1 代理至 Kestrel `http://127.0.0.1:62898`。两端 lsof 核实单一回环监听。严格端口，禁 mock、演示账号、浏览器同步和密码保存，未拦截响应，未采集控制台、HAR 或 trace。两项页面授权仅 monitor.temperature。

1. operator 错密 POST login 401 留在 /login，正确登录 200，经原版路由进入 /monitor/temperature，唯一菜单为温度曲线。重载后过时的缓存写能力被替换为 user.read。直访 /auxiliary/shift 回退，打开个人资料表单。GET me 200 共四次。
2. 菜单确认后无正文 POST logout 200，data 为 null，清除 token 和 userInfo 并返回登录。独立 HTTP 用旧 access 访问 me 为 401。再次浏览器登录 200 后独立 HTTP 退出 200，重载 GET me 401，清缓存回 /login。浏览器认证请求均按方法、路径、状态与宿主日志配对。无自动 refresh、无 Python 兜底。
3. 浏览器收到 GET /api/v1/monitor/observation-options 404 三次，宿主有四次 GET unmatched 404，额外一次无法从脱敏日志确定路径。设备选项加载失败，无法绘制业务曲线，未阻断认证操作。未验证业务数据、PATCH 资料或密码。

## AC5 · 命令、环境与交付边界通过

macOS arm64，固定 SDK 10.0.403，net10.0，Node 22.19.0，pnpm 11.11.0。T 为仓根下 `.local/ARCH-BE-023` 绝对路径，Q 为 `$T/qa-r2`。在 `$Q/src` 以 env -i、最小工具 PATH、HOME 与 DOTNET_CLI_HOME 指向 `$Q/home`、TMPDIR 指向 `$Q/tmp`、NUGET_PACKAGES 指向 `$Q/packages`，禁 CLI 遥测和工作负载通知。复跑使用 [README](../../backend-csharp/README.zh-CN.md#独立认证验证) 的三个 AUTH 变量，AUTH_JS 指向 `$T/js-qa`。先以本地官方包 `--source "$T/official" -p:NuGetAudit=false` 锁定预热，三项目构建成功。首次沙盒 VSTest 回环 bind 被拒，退出 1。获准在同一隔离环境重跑下列整轮，全部退出 0。

```sh
shasum -a 256 packages.lock.json tests/*/packages.lock.json > ../locks
for proj in AIIS.Backend.Api.csproj tests/*/*.csproj; do
  dotnet restore "$proj" --configfile NuGet.Config --locked-mode
  dotnet build "$proj" --no-restore --disable-build-servers
done
shasum -a 256 -c ../locks
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
node tests/scripts/auth-check.mjs browser
```

- 三锁不漂移。非 MySQL 52/52（原 42、新 10），失败和跳过均 0。Tests 还原和编译出现 NU1900，未取得完整在线审计。Python 只读逐包复核三锁 API 47、AuthHost 47、Tests 91 个包的 contentHash 与缓存元数据、官方包 SHA512 与缓存摘要。旧两锁既有版本与哈希未变。对照官方 base/update 2026-12-22T03:27:47Z 快照，未命中所列范围，包含固定的 Microsoft.Bcl.Cryptography 10.0.16。结论限此快照。
- 正式 DLL 在 127.0.0.1:62890 用 Development、合成空闲连接参数启动，health、docs/index.html 200，两份 OpenAPI 相同，仅匿名 Plan 创建、列表、详情与 health。四项认证和探针均 404。无真实配置、数据库、Docker、现场、部署或发布操作，保留既有服务与 Owner 手测入口。未切换 5190，正式环境仍不能登录。
- 仓根 `git diff --check -- platform-world/backend-csharp platform-world/plans/ARCH-BE-023-csharp-auth-js-integration` 通过。Python 对中英文 README、CODE_INDEX、规格与开发记录检查 124 个本地链接目标，缺失 0。核对新源码头和索引。随机口令由 stdin 交付，认证宿主只打印方法、路由和状态。扫描 QA 日志、开发最终日志与交接记录共 14 份，未检出原始 Bearer、JWT、bcrypt 摘要或明文密码。未遗留浏览器资料。

## 交接与资源

交 Human Owner 决定本次无库范围是否接受。旧 refresh 可复用，JS 退出只撤销 access。未证明持久化、跨实例、与 Python 互认、正式授权或完整 Plan 联调。正式启用及 5190 切换须另批。

已关闭 QA 专属浏览器、上下文、Vite、Kestrel，内存会话销毁。逐项 `lsof -nP -iTCP:<port> -sTCP:LISTEN` 复查上述七个 QA 端口均无监听。保留 `.local/ARCH-BE-023/qa-r2/` 的隔离源码、私有 HOME、临时目录、包缓存、构建与日志供复核。未清理开发、协调或 Owner 资源。由协调者在终验、必要证据持久化且无依赖后按任务定向清退。无数据库、容器、卷。

## Human Owner 最终验收 · 2026-12-22

**owner_accepted**。Human Owner 原话「验收 ARCH-BE-023 r2。接下来推进 C# 独立开发数据库、用户持久化与正式认证入口，先给我看一下 spec。」主会话转达，Verification 据此代录。以上为验收前的 QA1 原始记录，原清单 SHA-256 为 `3cac1a5d6994c2ddc7b00626bf45464eec94e084d6b5b50c3de56ca9f539bda3`。本次未重跑测试。

终验限 r2 的四项认证、user 域权限及原版 JS 隔离无库浏览器联调。保留上述 refresh 重用、退出范围、曲线接口缺失及 NuGet 审计快照限制。正式入口仍为匿名 Plan，5190 未切换。后续独立开发库、用户持久化与正式认证入口仅进入规格审阅，未获实施、数据库写入、发布或部署批准。

协调者已核对正式树 19 项交付与 61 项 QA 源码清单一致。验收依据、命令、结果与限制已保存在任务三文件，源码及复跑脚本已整合。归档证据不依赖 `.local/ARCH-BE-023/`，QA 无需继续保留临时资源。由协调者核对其他使用依赖并定向清退，本次代录未创建或清退资源。

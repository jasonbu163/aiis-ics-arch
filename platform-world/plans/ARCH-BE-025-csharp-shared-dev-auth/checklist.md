Task ID: ARCH-BE-025
Revision: r8
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r8 正式源码整合及本机 API 接通，授权协调者清退闲置临时环境和回退副本，保留正式工程和现用配置，028 继续暂停
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r8 Human Owner 终验 · 2026-12-23 上海时间

**owner_accepted**。Verification 根据协调者转达的 Human Owner 原话代录。

> 验收 ARCH-BE-025 r8，把不用的临时环境和回退副本都清退吧，保留正式工程和现在的运行配置。028 继续暂停。

终验限 [r8 §8](spec.md) 正式源码整合、一次换版及本机 JS 5190 → C# 18108 → 现有开发库 3307 的 API 接通。保留原权限下的日常读写模式。未实测真实 CRUD、SQL 核账或持久化。028 继续暂停。

本人已确认可由协调者定向清退 `.local/ARCH-BE-025/` 下 r5–r8 不再使用的临时环境和回退副本。保留正式工程、在用构建与服务，以及 `~/.local/share/aiis/ARCH-BE-025-r5/` 专用 HOME 和现用配置。清退执行与结果由协调者核实。本次仅代录，未复测或删除资源。下文保留终验前的 QA 记录，原清单 SHA-256 为 `6817655f3d4fb457ef744f95c9a6eb4c2972fee828f875a5402250af4f80e119`。

# r8 QA1 · 2026-12-23 上海时间

**qa_passed，仅限[批准稿 §8.2](spec.md)的正式整合与本机 API 接通。** 无该范围阻塞，待 Human Owner 终验。fresh Verification 在 macOS arm64 正式工作树核对[开发交接](tasks.md)，HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。spec、tasks 的 SHA-256 分别为 `e95f1775961edfda76683390826dca7116987d9739a6f5d7ad6e4f249d501d3b`、`55f481998847e698a230358d4873336e356996c07f8feab6dcc889cf2e641a8e`。

1. **差异与构建。** 仓根 `shasum -a 256` 核对 `.local/ARCH-BE-025/r8/` 下 before.sha、candidate.sha、candidate.patch 及正式 Release DLL 与交接一致，DLL 为 `d2d8a1cc9bd2ae96eb793ef732efe98d5926f77fe22db6c078c52e1a08b424a1`。`shasum -a 256 -c .local/ARCH-BE-025/r8/candidate.sha` 通过 16/16。r5/base 正向和正式树反向 `git apply --check`、后端和任务目录 `git diff --check` 均退出 0。开发记录的首次还原 NU1301 后锁定还原、Release 构建均成功，QA 未重建。
2. **权限与入口。** 仓根 `platform-world/backend-python/.venv/bin/python -IB -` 内联只读比对，首次误按 HashSet 定位 Changes 声明退出 1，改用实际 IReadOnlySet 后通过，退出 0。16 项前像与 r5/base 相符，正式树 164 件 .cs/.txt 与 r7/work 一致，其中 11 件相对基底有变化。83 个唯一 GET、74 个唯一日常操作保留，后者逐行匹配 r7/daily.txt。Program 与 LocalBusinessBoundary 仍要求业务端点具备授权元数据且不匿名，写入另需日常模式，后续认证授权未绕开。未扩大角色、机器、维护或匿名范围。正式启动器仅显式交互 daily 启用写入，关闭 mock、演示账号及 Vite 自动环境加载，严格回环端口，无 8000 回落。
3. **换版与可用性。** 静态核对 switch.py 的新旧 DLL、原主管脚本指纹及属主、监听、空闲检查。[正式入口](../../backend-csharp/README.zh-CN.md)按交接已完成一次换版，正式 JS `http://127.0.0.1:5190/` 代理至正式 C# 18108，日常模式需重新登录。开发记录的只读预检 `target_schema_grants_catalog_ok` 对应原 3307 目标、授权、结构及目录检查通过并回滚。首页与健康 200、经代理未登录 me 401 仅证明换版时通路正常。QA 未重发请求、登录、操作服务、读取真实配置或连库，未测 CRUD、SQL 核账及持久化，未恢复 028。库级广权、数据库端口暴露和 TLS 未核服务端身份的风险仍在。日常操作会真实提交，恢复只读不能撤销提交。

QA 无临时资源。按交接已停旧进程并回收临时组装脚本。`.local/ARCH-BE-025/r5/` 至 `r8/` 留作只读回退与证据复核，终验且本人确认不再依赖后定向回收。正式服务、构建和 `~/.local/share/aiis/ARCH-BE-025-r5/` 专用配置仍供本人使用。

# r7 QA1 · 2026-12-23 上海时间

**qa_passed，仅限本机副本 API 接通。** 按 [§7.5](spec.md) 及[开发交接](tasks.md)所记本人后续指示「不用过度qa，接通就行了。其实就是API对了就可以了」定向复核。无此范围阻塞。未执行 §7.4 真实 CRUD 或 SQL 核账，未创建样本。未验证本人登录后实际写入、撤销及持久化结果。

- fresh Verification，macOS arm64，HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。批准稿、交接、candidate.sha 的 SHA-256 依次为 `a94e013fabaaa9db73ac33e10b48bc69cff890a0ad3fae7385deb003c46cc8a3`、`185d68b8ede99ca760295c885300fd25d16c20f2d5f87295b25ce929aa95a3f8`、`8d444383b4fbde74d0857302daa554ef708d6c04a08845697a822f02082524c2`。r7/work 下 `shasum -a 256 -c ../candidate.sha` 8/8，补丁、启动辅助及最终 DLL 指纹与交接相符。r6/work 正向及 r7/work 反向 `git apply --check` 和任务目录 `git diff --check` 均退出 0。
- 仓根 `platform-world/backend-python/.venv/bin/python -IB -`（3.13.3）内联只读断言退出 0。首次定位漏掉 Plan 的 Workflow 子目录，修正核验路径后，交接、daily.txt 与 LocalBusinessBoundary 的方法和模板一致，74 项无重复，69 项匹配模块 Contract.json，5 项匹配 Plan/Workflow 和 Task 的 ModuleManifest。r6 原 83 个 GET 不变。写入口须日常模式、有授权元数据且不允许匿名，再经认证授权。未放行 refresh、项目、字典、Integration 或结构维护。核对启动参数与管道模式一致、默认只读、连接授权及读写状态检查。
- 复核 Development 脱敏记录。定向测试 36/36 为末次精简前结果，最终 DLL 合成宿主对 74 项只读返回 403、日常匿名返回 401。真实启动记录仅证实健康和首页 200、代理未登录 me 401，入口为 http://127.0.0.1:5190/ → 18108 → 3307。QA 未执行启动器、登录、联网、读取私有配置或连库。日常授权操作会真实提交，回退不能撤销。保留 r5 B 库级广权、通配监听和 TLS 未验服务器身份的风险。
- 正式树尚未整合，028 暂停，解冻后再核正式入口并交本人统一终验。QA 无临时资源。保留 `.local/ARCH-BE-025/` 下 r7 现用副本、r5 前端及依赖、r6 回退和 `~/.local/share/aiis/ARCH-BE-025-r5/` 专属 HOME，待整合、终验且本人确认停用后由协调者定向清退。

# r6 QA2 · 2026-12-23 上海时间

**qa_passed，仅限 ARCH-BE-025 r6 本机只读副本。** fresh-context Verification 仅复核 [§6.1、§6.2 第 3 项及 §6.4](spec.md) 的 [F-R6-01 返工](tasks.md)。缺少观测目录或目录目标不符时，启动辅助可保留独立查询。强制预检失败仍会中止启动。无本轮遗留阻塞。下方保留 QA1 失败和 r1 终验。

## 定向复核

- HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，macOS arm64，项目 Python 3.13.3。批准稿 SHA-256 与 QA1 相同，返工交接为 `2f5ae2302351a77ce061f85465731318ac2d8961c524d1e81c616af1a1c26912`。仓根 `.local/ARCH-BE-025/r6/` 下 check.py 和 test_preflight.py 的 SHA-256 分别为 `fdd2c14925d301e2e9550f1ad3b6f596a0048e73da388732a4500da61c4ba2e5` 和 `a0edf229dc4fd0414dff5bdb909d48cbb5798e1bf91245adeed242c45a03abeb`。用 `shasum -a 256` 核对 run.py、API DLL、base.sha、candidate.sha、candidate.patch 均与 QA1 交接一致。r6/work 下 `shasum -a 256 -c ../candidate.sha` 通过 9/9，均退出 0。沿用 QA1 无库构建、权限和路由证据，未重建或重跑。
- 静态核对 LocalQuerySettings.cs:29–35、39–74 和 check.py:9–25。实际连接核验、授权、采集依赖、列检查及事务回滚成功后，只有目录不可用才产生退出码 4 和唯一一行 `catalog_unavailable`。辅助要求标准错误为空，报告受限并删除 profile，保留原模块及角色设置。完整成功要求退出码 0、唯一成功标记、无错误输出及 profile 对象。run.py:81、94 将返回值交给启动管道。缺 profile 时 Observation/Profile.cs:19 拒绝依赖查询，Energy/Endpoint.cs:76、86 的定价分支不取目录。采集、计划、实绩沿用原独立读路径。
- 仓根执行 `platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r6/test_preflight.py` 退出 0。先审阅加载链，再以临时 HOME、合成投影和模拟子进程结果直接测试主管调用的 check()。20 项符合预期，完整通过 1，缺目录及目录目标错误受限通过 2，错误退出码、缺失或重复标记、混合输出、标准错误等拒绝 17。仅模拟预检结果，未执行真实预检或冷启动。任务目录 `git diff --check` 和本次链接、历史正文核对通过。

## 验收边界和资源

| 项目 | 结论 |
| --- | --- |
| 本机使用 | 本人反馈「这些页面都能正常查询」，限设备、监控、能源及采集总体查询。未逐项确认详情、来源或角色，r6 计划、实绩未另获本人确认。未操作服务、读取真实配置或连接数据库。启动辅助修正仅在下次启动生效。 |
| 待验 | 正式树尚未整合。028 保持暂停，待解冻后核对正式整合、构建及启动指纹，再交本人统一终验。无日常写入或生产结论。沿用 QA1 记录的通配监听、TLS 与库级广权风险。 |
| 资源 | 合成 HOME 已自动回收。保留 `.local/ARCH-BE-025/r6/` 运行副本和辅助、`.local/ARCH-BE-025/r5/` 的 JS、依赖及回退副本、`~/.local/share/aiis/ARCH-BE-025-r5/` 专属 HOME，供本人继续使用和恢复。正式整合、终验且本人确认不再依赖后由协调者定向清退。 |

# r6 QA1 · 2026-12-23 上海时间

**qa_failed**。本人确认四类页面正常查询。独立无库测试均通过，启动路径存在一处不满足[批准稿 §6.1、§6.2 第 3 项](spec.md)的缺陷。未对现用服务做任何操作。

## F-R6-01 观测目录不可用会阻断其他独立查询

静态证据来自 `.local/ARCH-BE-025/r6/`。假设数据库实例、账号、权限、表结构等前置核验均正常，仅缺观测目录。此时应报告并关闭依赖该目录的查询，保留价格、采集、计划及实绩。

1. `catalog.py:54–60` 捕获目录读取失败，返回不含 profile 的投影。`Configuration/LocalQuerySettings.cs:29–35` 得到 null。无库测试 `CatalogIsBoundToInstanceAndRole` 已确认缺目录与目标不符时 Parse 返回 null。
2. 同文件第 67–68 行在其余检查通过后仍输出 `catalog_unavailable` 并返回 4。`check.py:16` 遇非零或缺少 `target_schema_grants_catalog_ok` 即抛错。`run.py:81` 因此无法到达第 94 行启动。即使价格查询自身无需目录（`app/Energy/Endpoint.cs:76`），冷启时整个入口都不可用。换版时在停旧进程前即中止。未在真实环境注入故障。
3. 交 Development 区分仅目录不可用和强制预检失败。用无库替身覆盖实际启动判定，证明前者仅限制依赖项、独立读能力保留，后者仍拒绝。修复后只复核受影响差异，无需重跑历史矩阵。无环境阻塞。

## 证据与限制

- fresh context。HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。批准稿与[交接](tasks.md) SHA-256 依次为 `03198d1cd2b9e5374fb31b84c8fcaf2531df5464ef3788985d077209a140e432`、`77173d0c4560cf559ce26c1c533e2998acccf2a4939c64de4120b6758ac004c4`。核对交接中 base.sha、candidate.sha、candidate.patch 和 r6 API DLL 的 SHA-256 均相同，另核启动辅助 check.py、run.py 摘要分别为 `db3a763307498d66ce2855f73b66b0ed6b96461ebbbb7b56ff9821ed72538639`、`4fc7779b189740de6447afda3eeac90b02546156569af2fcc246a929c7ce3eb1`。
- `shasum -a 256 -c ../candidate.sha` 在 r5/work、r6/work 分别通过 10、9 件。Python 内联复算公开前像 192 件、候选 194 件，改 7 新增 2。对 r5 前像和 r6 候选分别执行 `git apply --check` 及 `git apply --reverse --check` 核同一补丁，均 0。正式树未整合，028 保持暂停，须待解冻后复核最新基底、定向整合及核实际构建与启动指纹。
- macOS arm64，Python 3.13.3，SDK 10.0.403。仅将公开源码、合同、项目与锁复制到 r6/qa/src，隔离 HOME、TMPDIR、DOTNET_CLI_HOME。以下 N 为 r5/nuget 本机绝对路径。首条在仓根，其余在 QA 副本 backend-csharp。合成投影、锁定还原、Release 编译均 0，编译零警告零错误。SDK 有 CSSM 与工作负载提示，未更新。VSTest 初次因自身通信套接字被拒退出 1，获准后原命令退出 0，3/3。

```sh
platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r6/verify.py
dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --source "$N" --packages "$N" -p:NuGetAudit=false
dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false
dotnet test tests/AIIS.Backend.Tests -c Release --no-build --filter FullyQualifiedName~LocalBusinessTests
```

- 合成目录核重键、引用、时效及机器摘要隔离。C# 核错目标、角色收窄及路由。比对新增正好 12 个 GET，保留只读查询和登录，拒绝 daily、退出、刷新、写入、集成及 PW010。JS 实时调用 browseLatest，历史详情使用 fullSample。采集本机 GET 需有效会话、admin 和 Adopted，options 区分默认与 history，非本机分支保留。静态沿设备和监控列表、详情、来源、能源表计合并及样本查询核对角色、已删除来源限制和范围过滤。仅恢复既有四类读许可。未验证真实角色逐项可见性。
- 依据 DEV 脱敏记录核 207 列、六类采集检查、模拟直连 401/403、5190 单目标转发 18108、健康及未登录状态。本轮未执行 check.py、run.py 或私有模式，未读取真实配置、秘密、日志或业务记录，未连接服务和数据库。3307 仍有通配监听、TLS 不验服务器身份和同库广权风险，应用只读不证明数据库只读。未验真实写入或生产能力。
- 协调者转达本人对「新版已运行。你用 5190 重新登录后，设备、监控、能源和采集页面的查询表现如何？」的原话为「这些页面都能正常查询」。仅代录四类页面总体反馈。未逐一确认来源、实时与历史、详情、空态或授权情况。r5 已有计划及实绩反馈，r6 未单独确认这两项。无本版终验决定。
- 已回收本轮独立 `.local/ARCH-BE-025/r6/qa/` 副本、编译缓存及临时目录。保留 r6 运行副本和辅助、r5 JS、回退副本与依赖、本人专属 HOME 供现用服务、返工及恢复。正式整合、终验及本人确认不再依赖后由协调者定向收尾。

## r1 原始终验及 QA 记录

下列历史原文 SHA-256 为 `312bca310dcb6939439f95627974aadd6ed07194da1072457dd2efc9a5b801a2`。

Task ID: ARCH-BE-025
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r1 A+B，交协调者定向清退及同步索引。C1 仅审阅方案和配置要求
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# Human Owner 终验

2026-12-22，Verification 根据协调者转达的 Human Owner 原话代录，终验范围为 ARCH-BE-025 r1 阶段 A+B。

> 验收 ARCH-BE-025 r1 阶段 A+B。接下来推进 C1 真实 dev 只读接入，先给我看一下具体方案和配置要求。

C1 仅审阅具体方案和配置要求，未批准真实 dev 接入、账号授权、配置变更或 C2 写入。下文保留 QA1 交接时的原始结论及待验状态，终验前 checklist.md 的 SHA-256 为 `f63c2298cf27b9c5dbe32ee2357cf6b874aea9af442aa7924853c3db1322349f`。

协调者已核对 14 项交付及两轮程序文件一致，保留并行 README 前言。复核下文可见验证方法、结果、限制和指纹均已持久记录，QA 无继续保留临时副本、日志、合成夹具或隔离 Docker 资源的依赖。清退与索引由协调者按已批准范围处理。本次仅代录终验，未重跑或操作服务和数据库。

# 独立验证 QA1

依据 [批准稿](spec.md) 和 [DEV1](tasks.md)，SHA-256 分别为 `ef35a49a1b959d78a6fa11eaf3494d34b4e6387d00101551cee4bdab8da860ce` 和 `3680b9af8f076981d208423089e088bc3218de1e841ebaae5b3202772539820c`。独立上下文，只验证正式交付。C1/C2、真实配置、日常前端、真实数据库、迁移和发布均排除。

预登记 QA 专属资源为仓根 `.local/ARCH-BE-025/qa/`、本机 desktop-linux mysql:8.4.6、容器 be025-qa-mysql、网络 be025-qa-net、卷 be025-qa-data、库 be025_qa、只读账号 be025_qa_ro 和追加账号 be025_qa_web。仅回环 3326、18108、18109、5192。已核对镜像 869218921e61、无同名资源且四端口可绑定。交接前停止本轮服务，终验且确认整合和证据后由协调者定向清退。

## 结论和交付一致性

2026-12-22，上海时间。**qa_passed，仅 ARCH-BE-025 r1 A+B**。无待返工项或验证阻塞。交 Human Owner 终验，尚无终验决定。正式树已整合，未提交。仅证明 macOS arm64 本轮隔离环境可用。真实 dev 未接入，未使用 3307、5190、DEV1 数据或 024 数据，未启动 Python 服务或切换业务入口。

- 复核根契约、生命周期、PW 与 C#、JS 双语入口、任务全文、Git diff 和未跟踪文件。基线 HEAD `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1` 含既有未提交工作。用 `git ls-files --cached --others --exclude-standard -- platform-world/backend-csharp` 和开工 76 项清单逐文件核验，另计协调者 4 个索引，当前 85 项，无基线删除。QA 只写本 checklist。隔离副本使用正式源码和锁，排除本机配置、构建和日志，验证前后逐文件相同。
- 按 tasks 的 14 项 SHA-256 算法，当前为 `2ab0f904fac142464e28e1a1c366dd63b0de1ef20aa2d3dc28146590c8155cec`。两份 README 各多一段并行共库说明，仅在内存去除两者第 7–8 行后得 `7b509b2de2eac4bc3fdac2d9b02516a033e20218383c8ea835500883b0caf2ba`，与 DEV1 一致。未修改并行内容。原版 JS、副本和 js-source.sha256 的 246 项含原锁一致，无 .env。
- 追踪 JS `src/api/auth.js` → C# `app/User/Endpoints.cs`、`AuthService` → `SessionTokens`、`SharedAccounts` → `SharedContext`、`SharedDatabase`、`SharedSchema`。与 Python `app/user/crud/async_user.py`、`api/v1/auth.py`、黑名单服务和 `core/security.py`、`core/jwt.py` 核对列等值、凭据、撤销及差异。请求级 EF Core 上的连接依次核对加密、库、实例、两种账号名、严格模式、上海会话与两表依赖，参数化异步读写，按操作独立提交。无全库 revision、建表、密码回写、清理或数据源回退。两项 PATCH 和用户管理均不属于本次四操作。

## A 无库验证

在 `.local/ARCH-BE-025/qa/src` 执行，独立 HOME、DOTNET_CLI_HOME、TMPDIR、NUGET_PACKAGES。SDK 10.0.403，offline 为仓根 `.local/ARCH-BE-025/official` 绝对路径。以下命令均为 0。

```sh
for p in tests/AIIS.Backend.Tests tests/AIIS.Backend.AuthHost; do
  dotnet restore "$p" --locked-mode --source "$offline" -p:NuGetAudit=false
  dotnet build "$p" --no-restore
done
dotnet test tests/AIIS.Backend.Tests --no-build --filter 'TestCategory!=MySQL'
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
```

- 还原及编译成功，生成结果均为零警告、零错误。沙箱内有 CSSM 和工作负载校验提示，未更新工具。VSTest 58/58。legacy 与 actions 的探针分别覆盖 401/403/204。Plan 默认入口 health、文档别名、三个 Plan 操作的 OpenAPI 和无认证路由通过。旧 024 无库测试通过，不连接其数据库。
- 从仓根以 `platform-world/backend-python/.venv/bin/python -u -B -` 内联驱动隔离子进程，运行 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`，只为进程准备独立 HOME 的开发 User Secrets。无库启动 health 为 alive，`/openapi.json` 与 `/openapi/v1.json` 一致，仅 health 和 User - Authentication 四项。Plan、用户管理、测试探针均 404。旧 `auth-schema check`、`auth-admin init`、`auth-revocations prune` 对 QA 目标各退出 1。
- 26 个独立启动负例均退出 1。包括逐项缺少 7 个共享配置字段、写开关格式、错库名或账号、空 UUID、短签名或两密钥相同、环境覆盖账号或写开关、Store 重复或未知、关闭 User、开启 Plan、通配监听、非开发环境、无效权限模式、旧密钥或旧连接冲突、命令行写开关。驱动退出 0。

## B 独立 MySQL 和 HTTP 验证

本机 `docker --context desktop-linux`，执行 `network create be025-qa-net`、`volume create be025-qa-data` 及以下启动命令。口令由内联驱动随机注入。网络 ID 前缀 3154d23573a5，容器 ID 前缀 04fc240f6a08，8.4.6、SYSTEM 初值、偏移 28800 秒、严格模式。仅 QA 管理员通过 `docker exec -i be025-qa-mysql` 和容器内 mysql 按批准结构建表、授权和布置合成数据。两账号只有两表 SELECT，web 额外仅撤销表 INSERT。

```sh
docker --context desktop-linux run --pull=never -d --name be025-qa-mysql \
  --network be025-qa-net -v be025-qa-data:/var/lib/mysql -p 127.0.0.1:3326:3306 \
  -e MYSQL_ROOT_PASSWORD -e TZ=Asia/Shanghai mysql:8.4.6
```

同一 Python 内联驱动通过 `runpy.run_path` 仅调用项目的 hash_password。API 用上述正式 DLL，UTC 主实例 18108、Asia/Shanghai 次实例 18109。下列各组最终退出 0。预检首次因未识别 Docker 的 network not found 文案退出 1，确认资源不存在后重试。Docker 初次沙箱探查因 socket 权限退出 1，获准执行后完成。单独探查 `import jwt` 退出 1，按项目使用 `from jose import jwt`，没有安装依赖。

| 验收项 | 实测结果 |
| --- | --- |
| 只读和字段 | 合成 Python UTF-8 bcrypt 登录成功。大小写和重音等价，返回库内原名及 sub，尾空格不等。中文 72 字节成功，73 字节、错密、缺用户、异常摘要 401。结构不符 422 detail 数组。联系方式空值、启用状态和创建时间 +08:00 两实例一致。默认关闭及显式禁写时有效退出 503，登录、me 和 refresh 正常。只读账号强开写入仍 503。三组零写入。 |
| 身份及许可 | access 和 refresh 分别 900/86400 秒，refresh_token 换新对。错误类型、过期、篡改、错误 issuer、audience、普通 UUID、错误绑定、id、原名、合成 Python 与 024 异域声明均 401。受保护 401 带 Bearer。管理员变操作员或主管立即降权，me 和换发看到新角色，另验 legacy。停用、未知角色、改名、创建秒变化、同秒同 id 换摘要、删除和同名新 id 均拒绝旧凭据。完全复刻可恢复旧票，分别更换签名或绑定密钥后拒绝。跨模式使用合成签发样本，未启动真实对端。 |
| 退出 | 无正文和空对象仅撤销 access，原 refresh 仍可用。同身份有效 refresh 撤销两条，成功 data=null。无效或他人 refresh 返回 401，首条保留，他人凭据仍有效。管理员临时设置只影响第二条的 BEFORE INSERT 故障，503 后 access 401 且 refresh 可用，已撤掉触发器。跨实例及重启重放 401。三轮四并发分别收到两次 200 两次 401、四次 200、四次 200，每轮只增加一行。 |
| 存储故障 | 错实例和错误数据库凭据登录 503。分别撤两表 SELECT、改 name 长度、用户名唯一前缀、去掉 token 唯一、改变用户名排序规则和 expires_at 精度，逐项测试四操作均为脱敏 503，恢复后 me 正常。停库后四操作 503。在释放的 3326 上仅用一次无 TLS 合成握手，客户端无数据发送，登录 503。存储故障 detail 均为 auth_unavailable 字符串。 |
| 数据不变性 | 反复比对 SHOW CREATE TABLE（忽略自增游标）、SHOW GRANTS、触发器、按 id 排序的用户和原两条撤销记录。最后仍只有两表，基线相同。另有 17 个不同的规范小写 pw-cs- UUIDv4，未存 JWT。逐笔抽核 expires_at 为 exp 对应上海秒，created_at 与操作时刻相符。 |

### 故障注入与唯一键竞争

通过 SDK 的 `dotnet .../Roslyn/bincore/csc.dll -target:library -out:../tmp/QAProbe.dll -` 从标准输入编译临时探针，仅指定 QA 子进程使用 DOTNET_STARTUP_HOOKS。未改交付代码、测试或配置。首次 MySQL Activity 监听未触发，登录 200，探针断言退出 1。改用 EF 诊断事件后核对如下。

- ConnectionOpened 时在同一连接通过临时 DbCommand 包装调用原 SharedDatabase.Verify。正常 SET 后将该会话改为 +00:00，确认回读错误、原校验抛出拒绝、登录 503。未改全局时区。
- TransactionCommitted 事件注入 IOException，两次实测各已落一行、客户端 503、原 access 重放 401。模拟提交后异常，未声称复现网络断开的精确时序。
- TransactionStarted 暂停 API，管理员插入受控冲突行后放行。相同规范键且覆盖到期秒返回 200，只有大小写不同或早一秒到期均 503。没有覆盖原值，三次只撤回管理员自己植入的冲突行。

### 浏览器和审计

独立 JS 副本按批准稿七个 VITE 变量启动 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`，仅子进程使用回环 5192、代理 18108、/api/v1、两个 monitor.temperature 页面许可，mock 和 demo 均 false。以私有管道传合成口令，`AUTH_CHECK_ROUND=qa node tests/scripts/persistent-auth-check.mjs` 配合本机 Playwright 和 Chrome 退出 0，两个独立非持久上下文，禁用同步和保存密码。核对 12 个认证请求与正式服务日志连续序列一致，无自动续期。

1. JS 错密 401、正确登录 200、重载 me 200、无正文退出 200、旧 access 401、重登 200、独立退出 200、重载 me 401 清状态并回登录。未迁移的 GET /api/v1/monitor/observation-options 三次 404，不能据此验收业务页面。
2. Swagger /docs Try it out 登录 200、Authorize 后 me 200 并核对身份、无正文退出 200、同票重放 me 401、清除授权。两上下文合计新增三条撤销，未保存截图、HAR、trace、响应正文或浏览器凭据。
3. `git diff --check -- platform-world/backend-csharp`、Python 内联指纹及相对链接检查退出 0。解析 API 日志 462 行 JSONL，其中 281 条认证中间件请求记录。合成敏感值、摘要、凭据、SQL 和异常堆栈标记未命中。双语说明和 CODE_INDEX 已核对。

## 终验边界和资源

- 真实接入须另批。DBA/Owner 仍需核实实例、账号授权主机、TLS、触发器、角色许可、历史时间和外部撤销清理。Required 只验证加密。完整恢复原身份或提前删撤销会让旧票恢复，恢复前需停服轮换并重新登录。C1/C2、生产、部署、真实写入、旧 Plan 切换均未获本次许可。
- 已关闭 Chrome 上下文、Vite、API 和临时握手监听，隔离 secrets.json 已移除。`docker --context desktop-linux stop be025-qa-mysql` 退出 0，inspect 为 exited，四个端口可重新绑定。
- 为终验复核保留 `.local/ARCH-BE-025/qa/` 内隔离副本、HOME、仅本轮私有合成夹具、构建缓存、日志和临时探针，以及 be025-qa-mysql、be025-qa-net、be025-qa-data。Human Owner 终验并确认整合与证据持久化后，由协调者按已批准清单定向清退。

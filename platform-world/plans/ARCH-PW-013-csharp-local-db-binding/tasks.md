Task ID: ARCH-PW-013
Revision: r4
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-PW-013 r4 正式工作树 → fresh-context Verification，仅离线复核
Workflow Mode: STD
Execution Mode: agent_team_same_session

## r4

依据 [r4 批准规格](spec.md)（SHA-256 `fd11bcb67ee1fd5c153b84f008ea591ce01853ed67c96bc26da0a38e9a51b014`），延续 r3 非冲突工作，补充单一 IPv4/DNS 和专属 CA 校验，仅定向离线验证。Human Owner 原话「可以，那你直接通知一下总部署会话吧。批准 ARCH-PW-013 r4，按你的建议推进，控制测试范围，只做离线验证。C# Prod 的校验简化和部署脚本通用化让 PM 单独出后续调整方案，Linux 部署前再处理，不要阻塞 Mac 的数据库迁移。现有的 database-only 先不要动，暂不执行迁移。」

## r3 暂停历史

当时已改下文除两份 README 和 SharedDevStartup.cs 外的 8 文件。隔离目录 dev/check.sh 使用 SDK 10.0.403，缓存 locked restore 和 Release build 退出 0，0 警告 0 错误。dotnet test 定向过滤因沙箱禁止 VSTest TCP 通信端口绑定退出 1。暂停前一次编辑脚本语法错误，未应用。dev/direct.sh 隔离测试入口未取得结果，会话 91162 已按指示中止，退出 130。无 r3 交接或 QA 结论。

依据 [r3 已批范围](spec.md) §1–4，批准原话「批准 ARCH-PW-013 r3，按你的建议推进，控制测试范围，只做离线验证。现有的 database-only 不要动，暂不执行迁移。」
正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，规格 SHA-256 `f2821bfeb3fa180f7ef2935156c2915ff401398c72f1fb0c4436707ed91f2497`。保留既有双语 README 及其他未提交修改。

1. 本机连接、进程预检与公共身份表兼容性，核对 AC01–02。
2. 维护日志局部保护、目录及采集边界，核对 AC03。
3. 同步双语说明，定向离线编译和合成测试，审计差异并交接。

## r4 Developer handoff

正式树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。已整合至正式源码。修改本记录及 `platform-world/backend-csharp/` 内以下 11 文件，按相对路径排序的 `shasum -a 256` 清单自身 SHA-256 为 `6e98d22a8b14818870e45305b7f7a4cdfc87f9a550b02ae86a35aa946738219b`。README 以该任务开始前工作树副本为基线，保留原有安装与源说明。未改其他既有差异。

- `Configuration/SharedDevStartup.cs`、`Infrastructure/Persistence/SharedDatabase.cs` 只为源码专属 Secrets 增加 SslCaPath。按仓外私有文件检查及 PEM CA 基本约束读取。非精确回环必须显式指定 CA，设置驱动 VerifyFull，保留原目标及本机账号，不设置 Runtime 来源。每连接核 TLS、库与 UUID、两个账号名、会话和读写模式。Runtime 仍核来源、角色、授权、服务器状态和结构。
- `Program.cs`、`Configuration/LocalQuerySettings.cs`、`scripts/local_preflight.py`、`Infrastructure/Persistence/SharedSchema.cs` 统一原生、旧管道和独立检查进程的单次预检。仅在只读事务核两张公共表后回滚。仅撤销读写用的令牌时间列不挡纯读取，日常核写入列、自增及省略列。按唯一键语义核索引。本机启动不查全部业务表、对象和授权文本。
- `app/Maintenance/RecordService.cs`、`app/Maintenance/RecordStore.cs` 仅源码日志记录路径在原事务核 16 个可见列，按 INSERT、UPDATE、DELETE 检查写入引擎及相应传播动作、触发器。普通外键冲突处理保持不变。
- `tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs` 增加合成目标、握手异常、模拟元数据和会话断言。`README.md`、`README.zh-CN.md` 同步两入口配置、预检边界及接入条件。

### DEV self-check

下列命令在 `platform-world/backend-csharp/` 执行，`D=../../.local/ARCH-PW-013/dev`。仅复制受 Git 跟踪的公开源码、工程、版本和锁文件及列清单进入隔离目录，不带实际配置。临时 HOME（DOTNET_CLI_HOME）、TMPDIR、关闭遥测、工作负载更新提示、NuGet 审计与构建服务器，offline.config 清空源并只指向本机已有包缓存。

1. `bash "$D/r4.sh"` 退出 0。SDK 10.0.403。隔离 src 内 `dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile offline.config -p:NuGetAudit=false` 和 `dotnet build tests/AIIS.Backend.Tests -c Release --no-restore --disable-build-servers -p:UseSharedCompilation=false` 均退出 0，0 警告 0 错误。还原时 macOS 输出 CSSM_ModuleLoad 参数提示，未阻止离线缓存还原。
2. 同脚本用 SDK 自带 Roslyn `dotnet .../csc.dll -target:exe -out:Offline.dll` 引用 net10.0 参考程序集和已编译测试 DLL，`dotnet exec --depsfile AIIS.Backend.Tests.deps.json --runtimeconfig AIIS.Backend.Tests.runtimeconfig.json Offline.dll` 退出 0。直接调用并等待异步方法，未启动 VSTest 或应用。输出模拟失败的异常类型 AuthenticationException 和 `11 methods completed`。LocalBusinessTests 下 RejectMixedTargets、ExternalTargets、ConnectionGuards、CompatibleColumns、UniqueKeys、LogDependencies、GuardBeforeHandler、CatalogIsBoundToInstanceAndRole、DailyRoutesAndReadOnlyRoles，另两项为 LocalBusinessStartupTests.DailyRequiresExplicitTerminal 和 RuntimeStartupTests.ValidateModeAndGrants。覆盖端口边界与旧模式、主机/CA 参数、路径拒绝、握手失败一次不重试、会话异常与重连错库、增列/缺列/唯一性、日志写入风险标志、目录错绑、路由和角色。未对真实 PEM 或握手做实证。
3. `python3 -IB "$D/audit.py"` 退出 0。8 份修改的 C# 文件与隔离编译输入逐字节相同，Python 脚本 AST、双语 README 与 tasks 相对链接、空白及 `git diff --check` 通过。静态核对每进程预检入口与顺序、脚本输出及返回码 4、Runtime 和本机分流、采集 Adopted 和 history_options 仅依赖历史表、排班未采用保护、维护日志按方法查询的条件及事务绑定。通过 `git status --short` 和 `git diff` 核对范围，未将既有差异算作本次交付。

### 限制及资源

仅证明离线配置、合成响应及源码路径。未访问私有配置、现场证书、DNS、网络、Docker、数据库或应用，未授权迁移、部署、切换或推送。外置目标在单独核验驱动信任链、有效期及 SAN 正反例、网络、实际账号权限与 UUID 前不可宣称可用。旧宽权账号及低权限不可见的触发器仍须 DBA 核实。维护日志 SQL 未实库执行，其他模块的错误可能延至实际使用时暴露。Prod 调整另议。交 fresh-context Verification 独立复核。

资源收尾：r3 的 91162 已停止。无临时服务或数据库。保留 `.local/ARCH-PW-013/dev/` 下 before、src、runner、home、tmp、检查脚本和 r4.sha256，供复核候选、原 README 与定向证据，验收并确认不再依赖后由主会话定向清退。未清理其他资源。

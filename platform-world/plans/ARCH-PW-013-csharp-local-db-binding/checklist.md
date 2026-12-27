Task ID: ARCH-PW-013
Revision: r4
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-PW-013 r4 定向离线交付，ARCH-PW-011 迁移待单独批准
Workflow Mode: STD
Execution Mode: agent_team_same_session

## QA1 独立结论

2026-12-27（上海时间），在 Development 交接后以独立 fresh context 复核。[已批 r4](spec.md) 的 AC01–03 在规定的离线范围内通过，无返工项或验证阻塞。外置库真实接入尚未验证。Human Owner 最终验收待定。

正式树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，改动已整合，未提交。以 r4 差异及保留的 r3 §1–4 为准。[交接记录](tasks.md) 为 `developer_handoff`。SHA-256 如下。

| 对象 | 摘要 |
| --- | --- |
| spec.md | `fd11bcb67ee1fd5c153b84f008ea591ce01853ed67c96bc26da0a38e9a51b014` |
| tasks.md | `4e6b2b53948f0f1168aa023d7ad29e07950c8894df958dcd55f2ddc1d50d191a` |
| 交接 11 文件按后端相对路径排序的 shasum 清单 | `6e98d22a8b14818870e45305b7f7a4cdfc87f9a550b02ae86a35aa946738219b` |
| AIIS.Backend.Api.dll | `628144910422469a58d21d003da3d7befa5a09bee1528f7ba71ddf71ef487132` |
| AIIS.Backend.Tests.dll | `215e9cfa3b614255b731479c321e8745a6afe10670a0fb0ad95e524aae7a1417` |
| Offline.dll | `a44864117e059731d9e9ed6ba27b2fa0035818044df3302b30f4f3b39675f6d3` |

## 验收检查

- **AC01 通过。** 两种源码入口汇入 `SharedDevStartup.Register`，受保护字段只取专属 Secrets。`SharedDatabase` 独立传入 localCa，保留原主机、端口和应用用户名。仅精确 127.0.0.1 且无 CA 时为 Required，其余合法目标须 VerifyFull。合成样本覆盖回环 3307、1、3329、65535、IPv4、DNS、localhost、回环带 CA，拒绝伪回环、多目标、空值、非法端口、缺 CA、混入 TLS 和重复字段。另以 SDK 自带 F# 交互器在内存中调用同一构造函数，`db.example.test` 和 4311 返回原目标及 VerifyFull，空端口、引号空端口和引号空主机均抛 ArgumentException。模拟握手失败只执行一次，退出值为 1，仅输出异常类型。
- **AC01 入口和会话通过。** 静态核对 `Program.cs:107–113`、`LocalQuerySettings.cs:50–75`、`local_preflight.py:235–269`。原生与旧管道按各自选择条件启动，监听前每进程预检一次。独立检查进程返回后退出，成功输出 `target_schema_catalog_ok`，缺目录返回 4 并输出 `catalog_unavailable`。两种模式均先设置会话只读，在事务内查公共表后回滚。API 仍限 127.0.0.1:18108。合成响应核 TLS 套件、库名、UUID、两个用户名、严格模式、上海偏移、只读实例与事务状态。每次重新开连接经 `SharedContext.Open` 复核。源码不限制角色或固定 Host，默认只读，日常写须交互确认和动作权限，日常预检及使用均要求实例可写。
- **AC02 通过。** `SharedSchema.CheckColumns/CheckIndexes` 与登录、用户管理、撤销实际 SQL 对照。用户和令牌表保留必要类型、空值、比较语义、引擎、单列主键与完整唯一性。可空附加列及等效索引改名通过，缺 password、唯一前缀及复合键拒绝。缺撤销时间列、缺自增或新增必填无默认列可纯读，拒绝日常模式。普通连接在 `SharedDatabase.cs:201` 提前返回，不查授权文本、不复扫公共表。Runtime 保留来源、授权、角色、服务器状态、严格公共结构和模块检查，其他隔离入口的目标和结构要求保留。
- **AC03 通过。** 静态确认本机启动已移除全库对象禁令、列清单与采集预查。采集和排班按 Adopted 限制路径。采集 `Endpoint.cs:92–110` 在请求事务选择检查，`FactStore.cs:64` 的 history_options 只依赖历史表。合成目录缺失、库名或 UUID 错绑均不给观测目录，独立路径保留。`RecordService.cs:24` 只在本机日志记录操作中调用 `RecordStore.VerifyLog`，原事务查 16 个可见列。缺列拒绝，写入再按对应动作核 InnoDB、传播规则与可见触发器，模拟不安全结果均拒绝。其他台账和配置路径不触发该检查。

## 命令与证据

macOS 15.8.3 arm64，.NET SDK 10.0.403。仓根先核 `git rev-parse HEAD`、`git status --short`、`git diff`、`shasum -a 256`。以下以 `platform-world/backend-csharp/` 为基准，D 指向仓内 `.local/ARCH-PW-013/dev` 的绝对路径。

1. `shasum -a 256 -c "$D/r4.sha256"` 退出 0，11/11 一致。首次在仓根解析相对路径失败，切换到后端目录后通过。`git diff --check` 限清单 11 文件退出 0。两份 README 另用 `diff -u` 对比交接前副本，退出 1 表示存在预期说明变更。既有其他差异未纳入本次验收。
2. `python3 -IB -` 以 `git ls-files` 及交接的文件模式核对，183 个复制输入与正式树逐字节一致。API 和 Tests 两个 Release PDB 均含对应源码摘要，共 173 份。首次误将独立 AuthHost 纳入两个项目的 PDB 断言，按 csproj 排除未编译工程后退出 0。脚本 AST 与双语 README、spec、tasks 的 75 个相对链接文件目标通过。核读开发的 locked restore、Release 编译记录、runner 与检查脚本。QA 复用已核候选，未另做还原、构建或运行会写清单的开发脚本。
3. 在 `$D/src/tests/AIIS.Backend.Tests/bin/Release/net10.0` 使用隔离 HOME、TMPDIR，关闭遥测、诊断和工作负载更新提示。执行 `dotnet exec --depsfile AIIS.Backend.Tests.deps.json --runtimeconfig AIIS.Backend.Tests.runtimeconfig.json Offline.dll` 退出 0。输出预期的 `AuthenticationException` 及 `11 methods completed`。直接调用并等待交接列明的 9 个 LocalBusinessTests 方法及 DailyRequiresExplicitTerminal、ValidateModeAndGrants，未启动 VSTest。另用 `dotnet /usr/local/share/dotnet/sdk/10.0.403/FSharp/fsi.dll --nologo --quiet --readline-` 核合成路径和上述配置边界，均退出 0。

## 限制与移交

未启动服务或应用，未访问真实配置、证书、DNS、网络、Docker、现有 database-only 或其他数据库。无真实 SQL、迁移、切换、部署或推送。真实握手、信任链、有效期、IP 与 DNS SAN 正反例、网络、实例和最小有效权限均须另批核实。低权限看不到触发器不能证明不存在，DBA 还须核完整对象。离线通过不证明现场可用，不授权迁移。Prod 及部署脚本后续调整独立处理。

资源收尾：QA 无新增临时工程、服务或数据库，未清退已有资源。保留 `.local/ARCH-PW-013/dev/` 的交接副本和构建证据及协调端已有的 `.local/ARCH-PW-013/notifier/`，供终验核对与任务通知。终验后由协调者核实归属、占用及证据留存，再定向清理。

## Human Owner 最终验收 · 2026-12-27（上海时间）

Human Owner 原话「可以，那你直接通知一下总部署会话吧。ARCH-PW-013 r4 终验通过。接下来把 011 的迁移方案、预计停机时间和回退方案整理一下给我看看，现有的 database-only 先不要动，等我单独批准后再迁移。」

ARCH-PW-013 r4 定向离线交付已终验，沿用 QA1 证据与现场验证限制，本次仅登记决定，未重复验证。ARCH-PW-011 仅整理方案供审阅，现有 database-only 保持原状，迁移须另获批准。

据协调者报告，正式树 11 个文件及交接记录与 QA 版本一致，必要证据已持久化。确认无占用后，协调者已定向清退 `.local/ARCH-PW-013/dev/` 和 `.local/ARCH-PW-013/notifier/`（含三个已关闭窗口的记录及锁），复核任务临时目录已不存在，无剩余临时资源。

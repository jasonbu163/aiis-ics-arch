Task ID: ARCH-PW-037
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验通过 r2 离线交付，交协调会话定向清理本次临时资源，另行执行 Mac Docker Dev 部署
Workflow Mode: STD

## QA1 独立验证

依据 [批准规格](spec.md) 与 [Development 交接](tasks.md)。基线 `6c8e0784f38358c5785d1e064150c22323555c9d`，正式未提交工作树已整合。独立读取根契约、工作流、相关 README 和 PLAN、任务记录、源码、差异及可用测试输出。对交接中列出的 62 个文件按路径排序复算 SHA256，结果 `31a8cdf1d959daeac79a1f5d0a92614d1b6fa7039c20131c9796973f04d60e69`，含未跟踪模板和实现，与交接一致。协调者维护的 PLAN 和目录索引单列。

**结论为 qa_failed。** 影响现有站点升级和权限、发布及品牌继承。以下均为离线合成输入，不代表两台 Win11 或方德 Linux 的实际配置或运行状况。

### 返工证据

1. **F1，旧输入重新出现时可能静默扩大监听和权限。** [component-env.mjs](../../deployment/lib/component-env.mjs) 第 31–47 行仅在无记录或 captured 时核对冲突，普通继承产生的 `owned:false` 也会跳过此项。[endpoints.mjs](../../deployment/windows/endpoints.mjs) 第 10–19 行和 [permissions.mjs](../../deployment/windows/permissions.mjs) 第 13–16 行共用该路径。以 Python 合成站点为例，Web/API 先为回环 19181/19182，无新旧文件，调用 `endpoints` 并保留成功快照。之后仅恢复旧组合文件的 `FRONTEND_BIND_IP=0.0.0.0`，同一站点再次解析返回 `0.0.0.0:19181`，没有提示。相同冲突在无快照时被拒绝。另以主管有 plan.read、操作员为空的现站调用 `roleInputs`，先无文件继承，再仅恢复旧文件中操作员 plan.read，操作员获得该权限。未显式接管、此前无旧值时不能推断旧文件恢复就是获准扩权。建议区分仅继承现站与已确认的旧文件来源，对无法确认的首次差异提示对应键并保留现站。已显式接管、撤销再删除的用例通过。
2. **F2，未改动的旧 Python actions 权限被误判为冲突。** 同一选择器第 39–44 行在 [permissions.mjs](../../deployment/windows/permissions.mjs) 第 15、21–30 行按来源展开隐含读权之前比较原始数组。以 `API_PERMISSION_MODE=actions`、主管仅 `["scheduling.write"]`、操作员 `[]` 构造旧输入。与基线相同的 `pythonApplication({},pythonActions(old))` 产生含 scheduling.write 和 scheduling.read 的站点。首次 `roleInputs({},old,effective,{})` 报 `SUPERVISOR_API_PERMISSIONS_JSON: legacy file conflicts with installed value. Confirm in component file`，旧文件完全未变。影响 [Dev](../../deployment/dev.mjs) 第 386–394 行和托管 Python 更新。建议先按各角色原来源校验、比较同一组有效动作，继续拒绝借用另一文件的模式。
3. **F3，旧品牌无法核实时仍按默认值重建。** [build.mjs](../../deployment/windows/build.mjs) 第 74–85、134–145、176–180 行。模拟旧站前一版只保留 dist、无构建输入或品牌快照。本机旧 `.env.production` 只剩注释，新 `.env.prod` 只改英文副标题。调用 `productionBrand(front,web,{},previous)`，候选使用仓库 TS 的 `.env.example`，结果允许构建并将 Logo 记录为 `demo-organization-logo.svg`。同条件下完全缺旧文件反而会拒绝。空文件不能证明原品牌。建议按可核实的键判断是否可恢复，缺少唯一输入的旧站在 Web 重建前提示补齐，保留原版本。新站仍可用示例默认。

### 验收与命令

环境为 macOS arm64、Node v22.19.0，.NET 使用 Development 以 SDK 10.0.403 隔离编译的进程内入口。QA 临时根为 `.local/ARCH-PW-037/qa/`，TMPDIR 指向其 tmp 子目录，PW006_TEST_DIR 指向 QA 临时根。Node 命令从 platform-world/deployment 执行。

| 验收 | 结果与证据 |
| --- | --- |
| AC01 | 通过所核离线范围。两份改动 C# 源码与隔离副本逐字节一致。在仓库根运行 `dotnet .local/ARCH-PW-037/tests/runner/bin/Debug/net10.0/runner.dll`，退出 0，3 项通过。核对源选择、七项白名单、缺失与重复拒绝、混源和受保护配置。复核 Python settings、两端 Vite 和隔离启动边界。原 VSTest 的 Socket.Bind 中止不算通过，未另行联网恢复依赖。 |
| AC02 | 常规路径通过，旧授权继承受 F1、F2 影响。以 `node --input-type=module` 及 VM 运行实际 create 预检片段，两个组合均按合成的 127.0.0.1、31234/31235 调用 freePorts，退出 0。配置分发覆盖 TS → JS → TS、首装同源与镜像内固定代理。在 QA 隔离副本核对 33 份所需公开文件字节一致后运行 `node --test --test-name-pattern='Linux Desktop recovery\|prepared migration, admin, stop and up, bind=false' tests/{recovery,prepared}.test.mjs`，退出 0，2 项通过。Python volume 替身覆盖一次初始化、原库身份、旧文件有无、按原容器恢复、手动停机抑制和异常拦截。C# 首装与切换为控制流片段验证。 |
| AC03 | 失败，见 F1–F3。运行 `node --test --test-name-pattern='ARCH-PW-037\|Switch, rollback\|Port change keeps\|Only public production' tests/dev.test.mjs windows/checks.test.mjs`，退出 0，5 项通过。含两个 Python 绑定、仅 Web、C# 端口、指定图片及缺图拒绝、撤权、保留未更新侧和切换失败恢复。复核 external.mjs 的 start/stop 与 rollback 不走 prepare，候选成功才替换活动版本。另用 `node --input-type=module` 直接调用上述正式导出函数，F1–F3 合成探针退出 1，具体输入和结果见上。 |
| AC04 | 已核项通过。对 dev.mjs、lib/component-env.mjs、windows/{build,endpoints,external,permissions,checks.test}.mjs 和 tests/{prepared,recovery,dev}.test.mjs 分别运行 `node --check`，退出 0。根目录 `git diff --check`、Python 标准库检查 82 个新增 Markdown 相对路径引用（含索引，不含锚点与远程链接）、8 份 Docker 示例全注释与对应 `git check-ignore -q`，均退出 0。复核启动包装、标记变量、退役 Python 输入、构建白名单和双语说明。 |

未启动服务、Docker 或 Compose，未联网、访问真实配置、数据库或站点。未验证镜像、真实静态产物、设备、实机升级或恢复。正式源码当前不建议据此升级，Human Owner 终验待后续 QA 通过后提交。无发布或部署授权。

### 临时资源

测试自身创建的短期替身目录由用例退出时回收。保留 `.local/ARCH-PW-037/qa/` 下 isolated、tmp 和合成的 web、old、candidate、bindings 供返工追溯，Development 的隔离构建和日志保持原状。必要复现信息已写入本清单。由协调者在 Owner 终验并确认无依赖后定向回收。无新增容器、服务、分支或 worktree。

## QA2 独立复核

**ARCH-PW-037 r2 为 `qa_passed`。** QA1 退回 Development 的 F1–F3 已在本次正式工作树关闭，未发现阻断项。提交 Human Owner 最终验收。

本次 fresh-context Verification 依据 [r2 范围](spec.md) 和 [rework 1 交接](tasks.md) 核对原命令、正式实现、差异、未跟踪文件、双语配置说明和前后两次自测日志。HEAD 仍为 `6c8e0784f38358c5785d1e064150c22323555c9d`，已整合，未提交。用 Python 标准库按交接算法复算 62 项 SHA256，结果为 `fe1de7e4409c959ad2f8fdd37f5c176f65fbbe0ecbcf66dfe147fcd4026d11d2`，与交接一致。协调者的 PLAN 和任务索引单列。Development 日志显示修复前三项失败，修复后定向 13 项通过。

### 定向复验

环境为 macOS arm64、Node v22.19.0。仓库根目录设置 `PW006_TEST_DIR="$PWD/.local/ARCH-PW-037/qa2"` 和 `TMPDIR="$PW006_TEST_DIR/tmp"`，导出后进入 `platform-world/deployment`。以下各命令均退出 0。

- 对 `dev.mjs`、`lib/component-env.mjs` 和 `windows/{build,permissions,checks.test}.mjs` 逐个运行 `node --check`。仓库根目录 `git diff --check` 通过。
- `node --test --test-name-pattern='ARCH-PW-037|Python update stages|Only public production' tests/dev.test.mjs windows/checks.test.mjs` 通过 7 项，跳过 0 项。
- 另用 `node --input-type=module` 直接调用正式导出函数，以 VM 提取 Dev 的 bindings 函数，输入均为合成值。三组断言通过，具体复现条件如下。

| 返工项 | 独立复核证据 |
| --- | --- |
| F1 | [选择逻辑](../../deployment/lib/component-env.mjs) 第 31–50 行只在连续使用旧键时保留旧来源标记。Dev 回环 38383/35191 先使用旧键再省略，重新出现的全网卡绑定被拒绝。Prod 回环 19181/19182 仅继承后再恢复旧 Web 全网卡绑定也被拒绝。主管有 plan.read、操作员为空时，重新出现的旧操作员 plan.read 触发冲突。定向用例同时确认新路径撤销后删除键仍保持撤销。 |
| F2 | [角色解析](../../deployment/windows/permissions.mjs) 第 13–53 行按来源比较有效动作。旧 actions 模式仅含 scheduling.write，现站已含隐含的 scheduling.read，首次读取、省略、恢复旧输入均沿用有效授权。新文件中操作员仅填 scheduling.write 不能借用旧模式，按预期拒绝。 |
| F3 | [品牌解析](../../deployment/windows/build.mjs) 第 74–105 行在旧版 Web 重建前逐键校验。旧文件仅有注释、新输入仅将英文副标题留空、前版无记录时，拒绝并指出缺失的名称键。恢复前版合成品牌后九项齐全，英文名称保留 QA2，英文副标题为空。用例另覆盖无效值、缺图及候选隔离。 |

AC01 复用 QA1 隔离编译及三项进程内测试证据，两个 C# 变更文件各自与隔离副本 `cmp` 均退出 0。AC02 复验 Dev 组合切换片段与 F1、F2，首装、方德 volume 恢复和手动停机抑制沿用 QA1。AC03 复验两站绑定、C# 非默认端口、仅 Web、授权、品牌及 Python 候选保留旧版，原停启、失败恢复及回滚证据沿用 QA1。AC04 复核公开字段和宿主标记隔离、双语变更及差异，未改的示例、包装命令和链接检查沿用 QA1。四项在批准的离线范围内通过。

未访问真实配置、站点、网络、Docker、Compose 或数据库，未启动服务。国内和海外两台 Win11 托管 Python + TS Prod 及方德 Linux Dev 均未实机操作，当前可用性、升级、静态产物及恢复效果未验证。旧站有冲突时需在所属端确认对应键，无法恢复的品牌需在 Web 重建前补齐。此结论不授权部署或切换。

### QA2 临时资源

定向用例已自行回收短期替身目录。保留 `.local/ARCH-PW-037/qa2/` 的合成绑定、品牌输入和 tmp，供终验追溯。未改动 QA1 与 Development 资源。必要证据已记录在本清单，由协调者在 Owner 终验且确认无依赖后定向回收。无新增容器、服务、分支或 worktree。

## Human Owner 最终验收

Human Owner 已验收 **ARCH-PW-037 r2** 的离线交付。经协调会话转达，原话如下。

> 验收 ARCH-PW-037 r2，清理本次临时资源。接下来用 Mac 上的 Python + TS Docker Dev 实际部署一次，看看调整后的 env 配置和启动流程有没有问题。控制好测试范围，现有的 database-only 和其他项目不要动。

本次终验沿用 QA2 的离线结论。协调会话负责定向清理本次临时资源，并单独执行已获授权的 Mac 部署。后续实机结果不计入本次 QA 证据。

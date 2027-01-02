Task ID: ARCH-PW-037
Revision: r2
Status: developer_handoff
Handoff: ARCH-PW-037 r2 rework 1 to fresh-context Verification (after QA1)
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD

依据 [r2 已批准规格](spec.md) 实施，基线工作树 6c8e0784f38358c5785d1e064150c22323555c9d。主会话维护 PLAN 和任务目录，保护并行变更。

1. C# 独立选源及示例，隔离编译并用合成输入核对。
2. Dev 及托管 Prod 按端取值、站点继承、恢复和候选隔离，定向 Node 替身自检。
3. 双语说明、静态与链接检查，交接独立 Verification。

## Working tree

SHA256 (sorted path + space + file SHA256 + LF, excluding tasks.md and coordinator indexes) `31a8cdf1d959daeac79a1f5d0a92614d1b6fa7039c20131c9796973f04d60e69`

- `CODE_INDEX.md`
- `platform-world/backend-csharp/.env.dev.example`
- `platform-world/backend-csharp/.env.docker.dev.example`
- `platform-world/backend-csharp/.env.docker.prod.example`
- `platform-world/backend-csharp/.env.example`
- `platform-world/backend-csharp/.env.prod.example`
- `platform-world/backend-csharp/Configuration/LocalBusinessInput.cs`
- `platform-world/backend-csharp/README.md`
- `platform-world/backend-csharp/README.zh-CN.md`
- `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessInputTests.cs`
- `platform-world/backend-python/.env.dev.example`
- `platform-world/backend-python/.env.prod.example`
- `platform-world/backend-python/README.md`
- `platform-world/backend-python/README.zh-CN.md`
- `platform-world/deployment/.env.dev.example`
- `platform-world/deployment/README.md`
- `platform-world/deployment/README.zh-CN.md`
- `platform-world/deployment/csharp-javascript/.env.prod.example`
- `platform-world/deployment/csharp-javascript/README.md`
- `platform-world/deployment/csharp-javascript/README.zh-CN.md`
- `platform-world/deployment/csharp-javascript/docker-compose.dev.yml`
- `platform-world/deployment/dev.mjs`
- `platform-world/deployment/docs/configuration.md`
- `platform-world/deployment/docs/configuration.zh-CN.md`
- `platform-world/deployment/docs/dev.md`
- `platform-world/deployment/docs/dev.zh-CN.md`
- `platform-world/deployment/docs/install.md`
- `platform-world/deployment/docs/install.zh-CN.md`
- `platform-world/deployment/docs/linux-prod.md`
- `platform-world/deployment/docs/linux-prod.zh-CN.md`
- `platform-world/deployment/docs/permissions.md`
- `platform-world/deployment/docs/permissions.zh-CN.md`
- `platform-world/deployment/lib/component-env.mjs`
- `platform-world/deployment/linux-dev.md`
- `platform-world/deployment/linux-dev.zh-CN.md`
- `platform-world/deployment/python-typescript/.env.prod.example`
- `platform-world/deployment/python-typescript/README.md`
- `platform-world/deployment/python-typescript/README.zh-CN.md`
- `platform-world/deployment/python-typescript/docker-compose.dev.yml`
- `platform-world/deployment/tests/dev.test.mjs`
- `platform-world/deployment/tests/prepared.test.mjs`
- `platform-world/deployment/tests/recovery.test.mjs`
- `platform-world/deployment/windows/build.mjs`
- `platform-world/deployment/windows/checks.test.mjs`
- `platform-world/deployment/windows/endpoints.mjs`
- `platform-world/deployment/windows/external.md`
- `platform-world/deployment/windows/external.mjs`
- `platform-world/deployment/windows/external.zh-CN.md`
- `platform-world/deployment/windows/permissions.mjs`
- `platform-world/docs/backend-configuration-guide.md`
- `platform-world/docs/backend-configuration-guide.zh-CN.md`
- `platform-world/frontend-javascript/.env.dev.example`
- `platform-world/frontend-javascript/.env.prod.example`
- `platform-world/frontend-javascript/.env.production.example`
- `platform-world/frontend-javascript/README.md`
- `platform-world/frontend-javascript/README.zh-CN.md`
- `platform-world/frontend-typescript/.env.dev.example`
- `platform-world/frontend-typescript/.env.docker.dev.example`
- `platform-world/frontend-typescript/.env.prod.example`
- `platform-world/frontend-typescript/.env.production.example`
- `platform-world/frontend-typescript/README.md`
- `platform-world/frontend-typescript/README.zh-CN.md`

## DEV self-check

正式源码已整合至上述工作树，未提交。macOS arm64 本地离线验证。

- AC01。独立 C# 明确选择 env 才读本目录七项。native 与 compatibility 保留，专属 Secrets 校验和监听未改。静态复核 Python settings、两端 Vite loadEnv 和独立打包入口。自定义 Vite mode dev/prod 会读取同名部署文件。
- AC02。首装同源账号、绑定预检、发布、TS → JS → TS 配置分发按实际控制流片段验证，完整 Python volume 替身检查首装、停止和复用。方德恢复替身覆盖旧文件存在、缺失和手动停机。Dev 按组合保存非秘密 component-env.json，仅在成功后写入。
- AC03。托管部署以版本 inputs 记录非秘密选项，非 Web 更新继承已有公开品牌。合成站点覆盖两个不同 Python 绑定、仅 Web、C# 非默认端口、角色分离、撤销、品牌、候选隔离、更新失败和回滚。
- AC04。检查混合输入、退役配置、宿主 VITE 标记、启动命令、Git、Dockerfile 及打包忽略。构建使用替身，未验证真实 dist。

Node 22.19.0。在 platform-world/deployment 执行，最终均返回 0，20 项通过。首次定向运行发现仅含 legacy 模式的旧文件未被拒绝，legacy 与 bind 两例失败。补回模式检查后复核通过，最终记录见 node.log。

```sh
export PW006_TEST_DIR=$PWD/../../.local/ARCH-PW-037 TMPDIR=$PWD/../../.local/ARCH-PW-037/tmp
for i in dev.mjs lib/component-env.mjs windows/{build,endpoints,external,permissions,checks.test}.mjs tests/{bootstrap,dev,prepared,recovery}.test.mjs; do node --check "$i" || exit; done
node --test --test-name-pattern='ARCH-PW-037|ARCH-PW-028|Dev rejects invalid inputs|Dev up reconciles|Python Dev keeps|Only public production|Separate host bindings|Port change keeps|Switch, rollback|External page grants|Backend grants allow|C# API updates|Python update stages|Managed Python applies|External Python first install|Dev pairs reject|Linux Desktop recovery|prepared migration, admin, stop and up, bind=false' tests/{dev,bootstrap,recovery,prepared}.test.mjs windows/checks.test.mjs > "$PW006_TEST_DIR/node.log" 2>&1
```

.NET SDK 10.0.403。仅以 backend-csharp 下 git ls-files 选取 .cs、.csproj、.props、packages.lock.json、global.json，在 .local/ARCH-PW-037 隔离编译。cmp 核对两个改动源码与隔离副本一致，返回 0。空 offline 源与本机缓存执行 `dotnet restore tests/AIIS.Backend.Tests --locked-mode --source "$PWD/offline" -p:NuGetAudit=false` 成功。最初 `dotnet test tests/AIIS.Backend.Tests --no-restore --filter FullyQualifiedName~LocalBusinessInputTests -p:UseSharedCompilation=false` 编译成功，VSTest 本地 Socket.Bind 被沙箱拒绝，中止，未计通过。并行编译卡住后定向取消（会话 130），改用单进程编译。tests/runner 引用测试工程，进程内直接调用 SelectedKeysOnly、NativePermissionsAndDegradation、DuplicateOrForeignKeysFailEvenAtEqualValues，覆盖三种来源、缺文件、混源和受保护设置。以下最终命令均返回 0，编译 0 警告 0 错误，3 项通过。

```sh
cd .local/ARCH-PW-037
export TMPDIR="$PWD/tmp" DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE=1
dotnet restore tests/runner --source "$PWD/offline" -p:NuGetAudit=false
dotnet build tests/runner --no-restore -m:1 -p:UseSharedCompilation=false
dotnet tests/runner/bin/Debug/net10.0/runner.dll
```

`git diff --check` 和 Python 标准库按 `git diff --unified=0` 解析新增 Markdown 相对路径（74 个目标，不含锚点和远程链接）、8 份新 Docker 示例全注释及对应 `git check-ignore -q` 均返回 0。

## 限制与临时资源

请主会话按 r2 交 fresh-context Verification。以上仅 DEV 自检。未读取真实配置、站点或凭据，未访问 Docker、数据库或外部网络，未启应用。两台 Win11 与方德 Linux 仅为兼容目标，未证明实机恢复、可用性、镜像或数据状态。旧输入与现站冲突时需确认提示的具体键。缺不可恢复品牌或图片时先恢复输入。C# 独立入口沿用原 Darwin arm64 与文件权限限制。

替身站点、临时输入和卡住的构建进程已回收。保留 `.local/ARCH-PW-037/` 内隔离源码、tests/runner、offline、tmp、bin、obj、node.log 和 test.log，供独立复核和问题追踪。Owner 终验且主会话确认无依赖后定向回收。未创建容器、服务、分支或 worktree。

## Developer handoff · r2 rework 1

已按 [QA1 F1–F3](checklist.md) 在同一正式工作树返工，HEAD 仍为 `6c8e0784f38358c5785d1e064150c22323555c9d`，未提交。首次交接记录及原摘要保留。正式实现清单仍为上方 Working tree 所列 62 项，按同一排序与算法复算的新 SHA256 为 `fe1de7e4409c959ad2f8fdd37f5c176f65fbbe0ecbcf66dfe147fcd4026d11d2`。本次仅更新本文件和以下七项，路径相对 `platform-world/deployment/`。

- `lib/component-env.mjs`、`dev.mjs`。只有连续采用旧文件的键保留旧来源标记，继承容器或现用版本不能取得此标记。缺失后重新出现的冲突值需通过本端配置确认。显式接管和已撤销授权继续优先。
- `windows/permissions.mjs`。各角色按自身来源解析和验证，比较展开隐含读权限后的有效集合，保存时沿用原动作顺序。旧文件模式不能供新授权借用。旧版本设置中未授权的页面角色按空授权保护。
- `windows/build.mjs`。旧站 Web 重建前逐项核对九个品牌键，允许显式空副标题。拒绝空名称、空 Logo、无效对齐和光晕。仅有文件、注释或部分有效值不能证明缺失项。只有新站使用示例补默认。未改动非 Web 更新的实际产物。
- `windows/checks.test.mjs`、`docs/configuration.md`、`docs/configuration.zh-CN.md`。增加 F1–F3 合成复现，调整旧站候选替身使其具有上一版可核实的品牌输入，补充升级说明。

### DEV self-check · rework 1

在 platform-world/deployment 运行。首次只新增回归测试，第一条测试命令退出 1，三项均按 QA1 失败。修复后 F1–F3 与 Python 候选更新四项先通过，最后下列第二条测试命令退出 0，13 项通过。Node 22.19.0，未调用实际部署入口。

```sh
export PW006_TEST_DIR="$PWD/../../.local/ARCH-PW-037"
node --test --test-name-pattern='ARCH-PW-037 F' windows/checks.test.mjs > "$PW006_TEST_DIR/rework-before.log" 2>&1
node --test --test-name-pattern='ARCH-PW-037|Python update stages|Python authorization migration|Backend grants allow|External page grants|Port change keeps|Only public production|Dev rejects invalid inputs' windows/checks.test.mjs tests/dev.test.mjs > "$PW006_TEST_DIR/rework-after.log" 2>&1
for i in dev.mjs lib/component-env.mjs windows/{build,permissions,checks.test}.mjs; do node --check "$i" || exit; done
git diff --check
```

语法、差异检查及 Python 标准库复算上述 62 项工作树摘要均退出 0。C#、恢复、预备镜像、示例、链接和未变入口沿用首次交接及 QA1 的相关证据。本次未增加链接。提交新的 fresh-context Verification 复核，未替代 Human Owner 终验。

真实配置、数据库、网络、Docker、服务和现场均未访问。仍需在旧站无法核对唯一品牌输入或存在冲突时由操作人补齐提示的键，未验证实机升级。替身自行清退合成站点。保留 `.local/ARCH-PW-037/rework-before.log` 和 `.local/ARCH-PW-037/rework-after.log` 供复核，原隔离目录和 QA1 的 `.local/ARCH-PW-037/qa/` 未作清理。由主会话在 Owner 终验并确认无依赖后定向回收。

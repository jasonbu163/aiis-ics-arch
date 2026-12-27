Task ID: ARCH-PW-010
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已验收 ARCH-PW-010 r2 第一阶段，交协调方定向清退 r1、r2 专属临时资源，随后由 PM 单独拟定 Mac 迁移方案供审阅
Workflow Mode: STD
Execution Mode: agent_team_same_session

# ARCH-PW-010 r2 独立验证

## QA1 · 2026-12-27

**qa_failed**。新 bind 的独占检查存在漏判，准备失败的诊断可能错报下载源。Mac 指定两站的实测证据成立。没有环境阻塞，尚未进入 Human Owner 终验。

独立读取[批准规格](spec.md)与[交接记录](tasks.md)，按 §6 批准、§7 替换条款及其余 R1–R4 验证。正式树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，含既有未提交改动。下文 T 表示 `.local/ARCH-PW-010`，R 表示 T/r2。Mac Darwin arm64，Node v22.19.0。QA 只使用离线解析、合成输入和交接证据，未连接 Docker 引擎验证站点、重放写入或操作真实库。

### 退回 Development 的问题

**F01 高风险 · AC01–02 / §7.2.2**　[bind.mjs](../../deployment/bind.mjs) 36–44、71–86 行不能排除同一引擎的其他写者。两条入口都依赖此检查。以下模拟中，直接挂载普通 `/srv/pw/.../mysql` 可拒绝，但两种冲突被放行。

1. 用 `docker compose -p syntheticqa -f - config --format json` 解析仅含一个 worker、挂载 `mirror:/var/lib/mysql` 的合成配置。卷 mirror 使用 local 驱动，driver_opts 为 `{"type":"none","o":"bind","device":"/synthetic/site/mysql"}`。退出 0，模型中卷名为 `syntheticqa_mirror`，device 指向目标目录。用 `node --input-type=module` 调用 `checkOwners('/synthetic/site/mysql',null,false,()=> 'f'.repeat(64)+' '+JSON.stringify('syntheticqa_mirror'))`，检查正常返回。把模拟的 ps 挂载列改为同一绝对路径则拒绝。当前将所有卷名直接跳过，不能区分普通命名卷和以该目录为后端的卷。验证限 Compose 静态模型和 ps 结果桩，没有创建此卷。
2. 用 `node:vm` 运行原函数 hostPath 至 checkOwners，传入 Linux、node:path.posix、原样 realpath 和目标目录独有的 dev/ino。以相同绝对路径同时作为 data 和另一容器的挂载源，`/host_mnt/pw/runtime/platform-world/dev/mysql`、`/run/desktop/mnt/host/pw/runtime/platform-world/dev/mysql` 都未拒绝。Linux 上也剥离了 Desktop 前缀，后续 inode 核对访问了另一个路径。即使无别名也会漏判。

复验须覆盖 Linux 原路径、Desktop 路径转换、普通卷、指向同目录或上下级的卷及来源无法确认的情况。检查应在创建、启动、重建或控制前拒绝冲突和未知归属，保留原站点。按授权只用合成挂载元数据验证，不查询受保护的其他项目或卷。

**F02 · AC04 / R3**　[prepare.mjs](../../deployment/prepare.mjs) 54–76 行从全部构建输出取最后一个 URL，可能取到失败步骤的命令文本。在部署目录通过 `node --input-type=module` 导入 failure，将下列第一行与 [前端 Dockerfile](../../frontend-javascript/Dockerfile.dev) 实际 RUN 展开后的 BuildKit 尾行一起传入。

```text
#12 1.04 ERR_PNPM_FETCH_404 GET https://registry.npmmirror.com/vue/-/vue-3.5.1.tgz: Not Found - 404
ERROR: failed to solve: process "/bin/sh -c if [ "$PW_SOURCE" = official ]; then export pnpm_config_registry=https://registry.npmjs.org/; fi && pnpm install --frozen-lockfile" did not complete successfully: exit code: 1
```

返回 `missing image or package · registry.npmjs.org` 加重试建议。实际失败域为 `registry.npmmirror.com`，且缺少可识别的 vue 包名。请按真实报错位置而非条件分支中的 URL 提取安全诊断，补多行、双源、认证信息和查询参数的合成回归，继续验证失败不建站、修复后可重试。

### 验收与证据

| 项 | QA1 结论 | 核对结果 |
| --- | --- | --- |
| AC01 | 部分通过，F01 | 三平台默认 bind、显式 volume 仅首建、非法参数、远程上下文拒绝、两种 Compose 挂载与端口、旧策略和新参数已核对。两端转发脚本保留。 |
| AC02 | 未通过，F01 | 旧登记、缺卷、占卷、标签、错误身份、网络、参数及 SQL 冲突的原有模拟通过。新卷首次 seal 的定向模拟通过。未覆盖的别名见 F01。 |
| AC03 | 通过，限本轮 | 核对八入口的 cn、official、构建文件及锁。check 仅诊断，prepare 与 create 共用流程。独立库只需 MySQL，两套 Dev 均含 Python 维护镜像。 |
| AC04 | 未通过，F02 | 原有拉取、平台、构建失败及重试模拟通过，未见凭据回显。额外多行诊断复现错误域名。 |
| AC05 | 限定证据通过 | 复用下述 Mac 两站实测，未增加运行样本。r1 卷修正后未整套重建，保留限制。 |
| AC06 | 本轮核对完成 | 双语安装、存储、选源、Dev 手册及索引链接文件目标存在。已核对启动命令、原目录恢复、原值 0 演练隔离及交付快照。最终返工快照须再核。 |

### 命令与结果

- 仓库根 `shasum -a 256 -c .local/ARCH-PW-010/r2/handoff.sha256`、交付文件的 `git diff --check` 均为 0。清单 SHA-256 为 `10b10b95d7bdb448fafcded07452848dd8cafadf957791b8f9fe24908d26689b`，20/20 匹配。用 `python3 -B -` 校验 before.sha256、逐文件重算 unified diff 与 T/coordination/r2-handoff.diff 完全一致，快照中清单外差异仅 PM 的 spec。7 个运行脚本及 2 个新增 Compose 与 R/site 当前副本相同。原 AC05 的 bind.mjs 差异仅分隔符，sources.mjs 仅 check 的镜像加速读取错误处理。隔离网段与端口按 tasks 记录。276 个本地链接文件目标通过，未验外部链接和页内锚点。
- 部署目录 9 个 mjs 逐个 `node --check`、三个裸入口帮助均为 0。`node --test --test-skip-pattern='bind identity, case probe' dev.test.mjs sources.test.mjs` 退出 0，实际运行 22/22 通过。排除固定在 R 下新建目录的用例，复核其源码和 R/final.log，另用内存桩验证 F01。Development 最终输出 53 项中 52 通过、1 项 PowerShell 跳过，QA 未重跑 Windows 全套。
- `python3 -B .local/ARCH-PW-010/r2/audit.py` 退出 0。Python 88 个模型、Alembic 98 次字面建表共 92 名、C# 76 名及 alembic_version 对齐 Dev 77 表，51 张读取映射表均存在。已知名称的静态 SQL 命中未见大小写碰撞，动态 SQL 不作穷尽结论。
- 用 `python3 -B -` 比较 R 下日志及 JSON，退出 0。prepare 与 create 均命中已有 mysql:8.4.6 和维护、Python、TS 的 15/5/4 个缓存步骤，准备先于项目建立。switch 与 rebuild 各 12 个缓存步骤。Dev 项目 pw2d697e609be1db，UUID `7fc7d13d-01b2-11f2-a04c-caa6bdd3bdd6`，目录 16777230-115111261，无 MySQL 发布端口。Python 仅一次 upsert，C# 切换、停启及重建应用后三次登录回读均 200，任务号 PW010-R2-BIND、synthetic、4、new、2026-12-27T13:03:55.103576+08:00 一致。独立库 pwa43a9a2585a2db，UUID `8b0be2e1-01b2-11f2-a46f-c6871709cf45`，目录 16777230-115111664，127.0.0.1:29815，三次业务表数 0，仅重建更换容器。两站参数均为 1，SQL 两个大小写变量均为 1，各自目录、网络和 UUID 不变。交接采证脚本检查宿主 0700，日志记录 UID 501、容器 700/999、fakeowner。
- r1 日志中卷实例的封权复核、独立库重建前后 UUID 及端口、Python 单写与 C# 回读一致。没有重放初始化。Mac 结果限缓存路径，Win11 与方德 Linux 实机分别待验，无缓存冷装、官方源全量重装、存量迁移和现场部署均未验证。

### 交接和资源

请 Development 保留本轮失败证据，按原范围定向返工，更新 tasks 和快照后重新交接。未获 Human Owner 终验。QA 无临时资源，未执行清退。R/resources 摘要 `67639373e784f8e5ddc8450b04d7e1cffe210ff664fcd20d4136c47d4b203fea` 匹配，记录中 r2 四容器均已退出。T/dev、T/r2、T/coordination 与 tasks 登记的站点、挂载、专属网络、卷及镜像保留供复核，终验后由协调方按授权和实际归属定向清退。

## QA2 · 2026-12-27

**qa_failed**。F02 已关闭。F01 原三个反例已修复，已登记目标仍有一条高风险的误认路径，AC02 未通过。无环境阻塞，退回 Development，Human Owner 终验待定。

独立读取 [r2 §6、§7 及继承条款](spec.md)、[再次交接](tasks.md)、QA1 记录与正式树。HEAD 仍为 4984dad28eb55418d1dd8ad8ee46803b5c005377，改动已整合，未提交。Mac Darwin arm64，Node v22.19.0。沿用上文 T、R，Q 为 T/r2-qa1-fix。本轮仅用离线文件、内存模拟及保存的运行证据。

### F01 仍须返工 · AC02、R1、§7.2.2–3

[storage.mjs 第 209、221–228 行](../../deployment/storage.mjs) 对 Linux 也将两个 Desktop 前缀视作原目录，且把路径中的反斜杠换成斜杠。[bind.mjs 第 91 行](../../deployment/bind.mjs) 会跳过登记目标 ID，其他容器的冲突检查无法纠正这次误认。Dev 和独立库都调用 validateMount。以下只对独立库执行了合成命令复现。

1. 在 deployment 下用 node --input-type=module 和 node:vm 装载 bind.mjs 的 hostPath 至 checkOwners、storage.mjs 的 control 至 validateMount、[database-only.mjs](../../deployment/database-only.mjs) 的 loopback 至 operate，调用 main([action])。参考 [dev.test.mjs 的 database-only fixture](../../deployment/dev.test.mjs)，设 platform 为 linux、node:path.posix、linux/amd64，登记路径 D 为 /srv/pw/runtime/platform-world/database-only/mysql，项目 pw123456abcdefdb，新 bind、值 1、sensitive。模拟原目录检查和 UUID 文件检查成功，项目、网络、端口、配置、标签、镜像、参数和 Compose 均保持正确。ps 只返回该目标 ID 与实际挂载源。stop 用运行容器，up、rebuild 用正常退出的容器。拦截所有控制命令。
2. 仅把容器 /var/lib/mysql 的 Source 改为 /host_mnt 加 D 或 /run/desktop/mnt/host 加 D，两者在 Linux 均为不同目录。两组均对 D 只读核验后抵达 docker stop -t 120、compose start --wait mysql、compose up --force-recreate 所在调用，6/6 错误目标未被拒绝。对照 Source=D 能走到同样的命令，/not-desktop 加 D 三项均在读取 UUID 前报 Unexpected MySQL mount or image。首次桩缺少 space 常量，补入原源码后重测全部分支，退出 0 表示复现脚本完成。引擎命令均未执行。
3. Linux 另以 `/srv/pw\test/runtime/platform-world/database-only/mysql` 为 D，按入口生成的标签与 Compose 使用 /srv/pw/test/...。实际 Source 为后者时三项控制仍放行，原始 D 反而被拒绝。[database-only.mjs 第 93 行](../../deployment/database-only.mjs) 和 [dev.mjs 第 198 行](../../deployment/dev.mjs) 在产生 PW_MYSQL_DIR 时已改写名称。

复验条件为 Linux 只认可登记的原目录，Desktop 映射仅用于相应平台。无法保留原路径语义时须在使用错目录前拒绝。以正确路径和两类错配做合成对照，错配时不得对该对象执行 SQL、控制、重建或读取日志。保留原来对其他容器及卷别名的阻断。按当前范围无需新建站点。

### 验收、命令与结果

- AC01 和 AC02。仓库根 node Q/repro.mjs 退出 0，QA1 中 Linux 两个同名前缀、syntheticqa_mirror 均拒绝。独立 node --input-type=module 桩验证普通卷与无关设备可放行，同目录、父子、链接别名、未知设备拒绝，重复卷只核对一次，退出 0。审读 Q/cli.mjs 和 cli.log，真实 CLI 对合成 socket 的七项结果为开发证据，未重放。AC01 三平台默认、显式卷和首建顺序沿用 QA1 与本轮离线回归，AC02 因上述目标错配失败。
- AC03、AC04。部署目录执行 `node --test --test-skip-pattern='uses only the private|auto-create missing| model$|bind identity, case probe' dev.test.mjs sources.test.mjs` 退出 0，16/16 通过。排除八项未变的 Compose 解析及一个固定写入 Q 的文件系统测试，后者核对 Q/test.log 的 17/17 记录。八入口选源、两套 Dev 和独立库准备、失败无登记、同命令可重试与卷保护回归通过。另以 node --input-type=module 复验 F02，原输出正确定位 registry.npmmirror.com 和 vue。多行 404、403、429 分别识别 vue、@vue/compiler-sfc、pnpm 和原因，未带出干扰源、命令、凭据及查询参数，退出 0。
- AC05。按授权复核原两站，未再启动。python3 -B - 比对 R 下日志与 JSON 退出 0。Python 一次写，C# 三次回读，Dev 77 表，独立库 0 业务表、回环 29815，仅重建换容器。UUID、目录、网络及两个值 1 与 QA1 一致。prepare 和 create 命中既有 MySQL 与 15/5/4 个缓存步骤，先完成准备再建网络。R/site 的七个脚本与两份 Compose 对应 QA1 交接，QA2 运行代码另变更 bind.mjs 和 prepare.mjs，未对返工代码重做实机全链路。保留 r1 卷权限修正后未完整重建、无缓存冷装及官方源全量重装未验的限制。Win11、方德 Linux 实机各自待验，不作现场可用性结论。
- AC06。仓库根 shasum -a 256 -c Q/handoff.sha256 为 20/20，清单摘要 7d44984f9c6fe91205b8fd4b036f55a39a5009c01a8a94772c41d6fdb2f6c66e。python3 -B - 核对实施前 119 文件、QA1 原摘要与返工前四份文件，逐行重算 T/coordination/r2-qa2.diff、Q/handoff.diff、Q/qa1-fix.diff 均相同，清单外原快照差异仅 PM 的 spec。相对 QA1 仅改上述两个运行脚本及 dev.test.mjs、sources.test.mjs。九份 node --check、限定文件 git diff --check、新增行空白、双语文档 276 个本地链接文件目标和 PW 四份索引的三文件链接均通过，退出 0。手册和命令沿用 QA1。未验外链与页内锚点。

### 交接与资源

Development 请保留 QA1、QA2 失败证据，更新 tasks 与快照后交新独立复验。未授权迁移、发布或部署。QA2 无临时资源，未执行清退，未连接真实引擎、站点或数据库。R/resources 摘要与 QA1 相同。T/dev、T/r2、T/coordination、Q 及 tasks 登记的已停站点和专属资源保留供返工与复核，终验后由协调方按授权和归属定向清退。

## QA3 · 2026-12-27

**qa_passed**。按 [r2 §6、§7 及继承条款](spec.md) 独立复验 [QA2 返工交接](tasks.md)。F01 关闭，F02 回归通过。第一阶段无未解决的范围内失败或环境阻塞，交 Human Owner 终验。前两轮失败保留如上。

正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，已整合，未提交。macOS 15.8.3 arm64，Node v22.19.0。沿用上文 T、R、Q，X 为 T/r2-qa2-fix。下列检查均为离线合成验证或保存证据复核。未访问 Docker 引擎、现有站点、私有配置、数据库或卷，未重放 AC05。

### F01 复验 · AC01、AC02 通过

- [bind.mjs 36–57 行](../../deployment/bind.mjs) 在 Linux 按原字符串比较 Source，POSIX 保留反斜杠。Desktop 前缀转换限对应宿主，Windows 盘符和分隔符单独转换。[storage.mjs 207–228 行](../../deployment/storage.mjs) 对新旧 bind 都检查登记路径、标签和实际挂载。[Dev](../../deployment/dev.mjs) 的 verifyTarget、[独立库](../../deployment/database-only.mjs) 的 target 均在控制和启动前调用 validateMount。[初始化助手](../../deployment/init-db.mjs) 在 Dev 初始化前按同一规则核对路径、挂载与 SQL 实值。
- 仓库根 `node X/repro.mjs` 退出 0。对照返工前日志的 16 处误判，当前 28 组结果与 X/green.log 逐字相同，8 个正确路径放行、20 个错配拒绝。`node Q/repro.mjs` 退出 0，仍拒绝两个 Linux 同名前缀冲突和 syntheticqa_mirror 卷映射，失败源仍定位 registry.npmmirror.com 与 vue。
- 部署目录另用 `node --input-type=module` 和 node:vm 从正式树载入 bind 函数、validateMount、control 和两个入口 main，使用 node:path.posix 或 win32。替换文件系统、登记、引擎、镜像、网络、TLS 和配置输入，拦截探针、SQL、控制、日志及写入。对 Dev 的 stop、status、logs、up、switch、rebuild 与独立库的 stop、status、up、rebuild 各测旧登记和新 bind。Linux 根目录取 `/srv/pw\test`、`/host_mnt/work`、`/run/desktop/mnt/host/work`，Mac 取 `/Users/test`，Windows 取 `C:\dev`。实际 Source 分别取原路径、两种 Desktop 前缀、错误前缀、同名前缀兄弟目录，并增加 Linux 反斜杠改写和 Windows 错盘符。其他身份保持匹配。
- 上述 560 组中，380 组错配均报 `Unexpected MySQL mount or image`，无 UUID 探针、SQL、配置解析命令、控制、日志或重建调用。180 组正确对照均到达预期的 status、logs、stop、start 或独立库强制重建边界，启动分支同时核对 PW_MYSQL_DIR。分别以正常退出和运行中状态测试启动类命令，控制类使用运行中状态，结果一致。再为当前引擎添加另一容器，以 local 卷 mirror 映射同一目录，新 bind 的 90 个原正确对照均在任何上述操作前拒绝。三次内存检查均退出 0，未执行实际控制。旧登记沿用原策略。首建选型、显式卷、Compose 和权限证据按 QA1、QA2 与下列回归复用。

### 其余验收和快照

- AC03、AC04 通过。部署目录 `node --test --test-skip-pattern='uses only the private|auto-create missing| model$|bind identity, case probe' dev.test.mjs sources.test.mjs` 退出 0，17/17 通过。核对八入口选源、锁、引擎和准备顺序、失败不建站与重试、脱敏以及挂载和卷保护。排除八项未变的 Compose 解析和一个固定在 X 建目录的测试，后者复核源码及 X/tests.log 的 18/18 开发记录。未重做联网安装或 Windows 全套。
- AC05 按限定证据通过。仓库根 `python3 -B -` 复核 R 保存日志与 JSON，退出 0。prepare 与 create 命中已有 MySQL 和 15/5/4 个构建缓存步骤，准备早于建网与初始化。Dev 的 PW010-R2-BIND 单写、三次跨端回读一致，77 表。独立库始终 0 业务表并绑定回环 29815，仅重建更换容器。两站的 UUID、目录、网络和两个值 1 与 QA1 所列一致。R/site 的七份脚本和两份新增 Compose 对应首轮交接。原实测另有 bind 路径分隔符和 sources 检查报错差异。此后两轮返工涉及挂载排他、下载诊断及路径核验，未重新进行实机全链路。保留 r1 卷封权修正后未完整重建的限制。
- AC06 通过。仓库根 `shasum -a 256 -c X/handoff.sha256` 为 20/20，清单 SHA-256 为 `b89e51cdd454ccd2671762df0fd641a46ff85f433840a427ceb2312c9b67764f`。用 `python3 -B -` 复核基线 119 项及返工前六份原件，重算 T/coordination/r2-qa3.diff、X/handoff.diff、X/qa2-fix.diff 均逐字相同。相对 QA2 仅变动 bind、storage、dev、database-only、init-db、dev.test 六份 mjs 和开发记录。原基线清单内另有 PM 的 spec 变更。九份 `node --check`、三个裸入口帮助、限定交付文件的 `git diff --check`、新增行空白、276 个本地链接文件目标和四处 PW 索引的三文件链接均通过，退出 0。未验外链与页内锚点。

### 交接与资源

Win11、方德 Linux 实机分别待验，无缓存冷装、官方源全量安装未验。目录仍需专用，入口不能阻止外部绕开控制并写。当前结果不授权存量迁移、现场部署、发布或推送。现有 Mac database-only 保持原状，终验后迁移须另批，迁移完成并验证后再推进 Linux 实机。

QA3 无临时资源，未执行清退。R/resources 摘要与 QA1 一致。T/dev、T/r2、T/coordination、Q、X 及 tasks 登记的已停站点和专属资源保留供终验，终验后由协调方按授权、实际归属及依赖定向清退。必要复验结果和限制已保存在本文件。

## Human Owner 最终验收 · 2026-12-27

**owner_accepted**。Human Owner 经协调方转达原话如下。

> 验收 ARCH-PW-010 r2 第一阶段。把 r1 和 r2 产生的临时资源清理干净，现有的 database-only 和其他项目不要动。然后让 PM 单独出一份 Mac 现有 database-only 迁移到 bind mount 的方案，我先看看，暂不执行迁移。

验收仅覆盖 r2 第一阶段，QA3 所列实机与安装验证限制保留。协调方获准按登记核实归属并定向清退 r1、r2 的全部任务专属临时资源，保护现有 database-only 及其数据、卷、配置和其他项目，禁止全局清理。本条登记清理授权，实际清退结果由协调方另行报告。

清退后由 PM 单独提交 Mac 现有 database-only 迁移至 bind mount 的方案供 Human Owner 审阅。迁移执行须另获明确批准。本次未授权现场部署、发布或推送。

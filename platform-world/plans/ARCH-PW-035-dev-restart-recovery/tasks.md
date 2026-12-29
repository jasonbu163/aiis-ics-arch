Task ID: ARCH-PW-035
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification QA7，ARCH-PW-035 r1，正式工作树，只限离线
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Linux Docker Desktop 已登记 Python + TS Dev 站点恢复
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 批准范围 → Development → fresh-context Verification → Human Owner 最终验收

## 实施顺序

1. 在原站点锁内隔离可选入口，校验引擎、站点、挂载及应用身份。
2. 实现有序恢复、停启意图与可撤销的桌面登录项，以隔离替身验证。
3. 更新双语说明，执行部署目录离线回归、链接与差异检查。

## 正式工作树及实际文件

基线 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。直接整合至 `platform-world/deployment/`，未提交。入口为该目录的 `node dev.mjs`。无另行交付的候选。以下为 Development 范围。

- `dev.mjs`、`lib/engine.mjs`、新增 `lib/recovery.mjs` 与 `lib/autostart.mjs`。复用原锁、私有文件、存储登记、平台与权限校验。普通引擎严格相等规则不变。新入口先验本地原用户、文件、模板和资源，固定三项容器和镜像、网络与配置摘要。只读探针用原 MySQL 完整 ID 的 volumes-from，禁止按名挂载补卷。按 ID 顺序启动和等待，先核实在线库再备份并更新引擎。登记间中断拒绝继续。登录等待在站点锁外，取得锁后复查。离线 stop 先保存意图。手动更新挂起登录恢复，核实新应用后刷新，C# 期间保持暂停。
- `tests/dev.test.mjs` 修正旧替身把不存在的恢复登记视作真实文件的问题，新增 `tests/recovery.test.mjs` 与 `tests/autostart.test.mjs`。
- 双语 `README{,.zh-CN}.md`、`linux-dev{,.zh-CN}.md`、`docs/{dev,storage,troubleshooting}{,.zh-CN}.md`。保留首装导航，补登录、手动恢复、主动停止、注销、排障和回退。
- 本 `tasks.md`。PM 的 spec 与主会话的 PW PLAN、plans/README 索引不在 Development diff 内。无 Compose 模板、依赖、业务代码、database-only 或 Prod 修改。

## DEV self-check

Darwin arm64，Node v22.19.0。在 `platform-world/deployment` 执行。以下最终命令均退出 0。

1. `for f in dev.mjs lib/{recovery,autostart,engine}.mjs tests/{recovery,autostart,dev}.test.mjs; do node --check "$f" || exit; done` 与 `node dev.mjs`，语法与无参数帮助符合新增命令。
2. `node --test tests/{recovery,autostart}.test.mjs`，2 通过。隔离工作树、HOME、XDG、用户及 Socket 替身，拦截子进程。涵盖重复启用、缺 PATH、空格和特殊字符、拒绝异常模板、离线停用和停止失败、登录等待时停止与注销、锁冲突、退出 0/255、ID 单独变化和组合变化、部分及全部健康、原服务顺序、端口占用、错误状态、OOM、UUID、卷、镜像、TLS、配置、检查后替换、健康和 Desktop 超时、登记写入中断、切换及更新失败暂停。更新部分调用真实恢复钩子并模拟 Compose 生命周期。未运行真实 Compose。
3. 首轮 `node --test tests/*.test.mjs windows/checks.test.mjs` 为 149 通过、11 跳过。最终以 `testdir=$(mktemp -d "$PWD/../../.local/ARCH-PW-035/windows.XXXXXX")` 建独立空目录，`PW006_TEST_DIR="$testdir" node --test tests/*.test.mjs windows/checks.test.mjs` 共 160 项，159 通过、0 失败、1 跳过。未安装 pwsh，跳过 Windows 的 Public help and invalid arguments leave the site untouched。其余 Windows 离线用例均执行。早期旧测试替身有 2 项失败，按实际未登记状态修正后复测通过。
4. `python3 -` 内联扫描上述十份 Markdown 的本地链接并核对目标、标题与 HTML id，258 处通过，同时检查四个新增脚本无行尾空白。`git diff --check`、`git diff --name-only .`、`git ls-files -o --exclude-standard .` 已核对。

## 交接与限制

交 fresh-context Verification 独立复核本工作树 ARCH-PW-035 r1。重点复核 Docker Desktop 实际 inspect 形态兼容性、更新期间应用归属、引擎变更时序、XDG 文件冲突与离线 stop。CLI 替身验证命令及控制流，不能证明真实镜像中 shell、TLS、Settings、MySQL 崩溃恢复或 XDG 实际启动。站点锁不阻止工具外并发操作。异常关机、对象损坏或登记分裂时须人工核查。目标机器未部署或启用，无现场可用结论。方德及 Mac、Windows、Linux 原生实机回归、真实 Docker、重启、写库、用户登录项与最终验收均未执行，需另批。未提交或推送。

临时资源已回收。隔离副本、测试 HOME、XDG 及 Windows 子目录均由测试清理或 rmdir 删除，空的 `.local/ARCH-PW-035/` 已移除。未创建真实容器、服务、登录项、网络、卷或测试库。无保留资源。

## QA1 退回后第二次开发交接

仍为 ARCH-PW-035 r1，同一基线、正式工作树、未提交。已完整阅读 QA1 清单。返工仅改以下四份实现与测试及本 tasks.md，未写 spec、checklist 或索引。

1. F-001。在部署目录以 `node --input-type=module` 和 node:vm 截取原 main，模拟 off 回调，复现 parseEnv(undefined) 的 ERR_INVALID_ARG_TYPE。修复 Linux 注销后普通 stop 的完整实参。在原 Dev 入口替身断言到达原控制函数，另核对 off 的 stop 与 up 都调用无恢复钩子的原流程。
2. F-002。在 tests 目录按 checklist 的 stdin A、B 复现主动停止后注销再启用丢失意图和同名后端替换被接受。仅无登记时首次采集。off 再启用核对原引擎、基准、容器、挂载和设置，不启动容器、不改停启意图。加入停止失败、替换后拒绝、三项均停时重新接入和登录不启动的回归。注销后的普通 up 可按旧流程替换应用，此时旧基准失效，再启用不能自动认领新对象。
3. F-003。按 checklist 的 stdin C 复现 afterRemove 后插入外部 Compose 应用被采纳。仅已接入的显式手工更新使用站点私有 0600 临时 Compose JSON 叠加文件，两个服务带同一随机操作标识，核对标识和完整配置文件链。C# 后端在写配置前另验。按新应用不可变完整 ID 依次启动和等待，最终核实来源、完整指纹和健康，异常保持暂停。正常和抛错均 finally 移除叠加文件。进程被强制终止可能残留私有 update-*.json，须随更新中断一同核查。
4. 另用 `sed` 将隔离替身新应用的创建态 NetworkID 清空、模拟启动后填回，再通过 `node --input-type=module` 复现拒绝。仅为创建态预期指纹补入已核实的网络 ID。实际运行态必须完整一致。新增错误来源、无本次标签、错误网络、启动后网络仍空、启动后替换及叠加文件清理断言。

以上返工前负例均按预期复现失败。返工后在部署目录运行 `node --test tests/{dev,recovery}.test.mjs` 退出 0，28 通过。沿用上文独立 testdir 重新执行 `PW006_TEST_DIR="$testdir" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，159 通过、0 失败、1 跳过，仍缺 pwsh。上文七份脚本 node --check、无参帮助和 git diff --check 再次退出 0。双语文档未改，沿用首轮 258 处链接检查。当前 SHA-256 由 `shasum -a 256 dev.mjs lib/recovery.mjs tests/{dev,recovery}.test.mjs` 取得。

| 正式文件 | SHA-256 |
| --- | --- |
| dev.mjs | bcda89ee3b7f9bb3c78ab3ce78e469d190c597e17448094702518a5841a5c2d7 |
| lib/recovery.mjs | d71d8c8b3ee8668d1de40b92e3ce76d4a14cb490c31999c5ebd29cf7f8666b27 |
| tests/dev.test.mjs | 8be39cdd5cba8312273688cfa4b46f60f64c3177a9be70a593f9922542afc6b6 |
| tests/recovery.test.mjs | 3cb84f2d823d6d4135e54b74a0118301a3038c2b207f9c6b128b2a15e6f2039e |

请新 fresh-context Verification 基于正式树重新独立验证。Dev 自检仍限隔离替身，未实测方德 Compose 标签绝对路径与真实容器创建、运行差异。未操作真实 Docker、真实登录项或目标机。工作树已整合，现场未部署。临时 HOME、XDG、测试副本、Windows 目录和本次空 .local/ARCH-PW-035/ 均已清理，无保留临时资源。

## QA2 退回后第三次开发交接

ARCH-PW-035 r1，基线仍为 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。本轮仅修改正式工作树 `dev.mjs`、`lib/recovery.mjs`、`tests/recovery.test.mjs` 和本 tasks.md。未改 spec、checklist、索引、默认部署模板或其他入口。

在 `platform-world/deployment/tests` 以 `sed -n '/^for mode in config bind/,/^done$/p' ../../plans/ARCH-PW-035*/checklist.md | bash` 重放 QA2 的隔离入口用例。两次 node 用例均按预期失败。错误配置文件来源仍启用 auto，index.html 在探针后被替换为链接仍启动三项并提交 changed。两项已在正式入口测试中固化。

- F-004。核对 Linux 当前工作目录和完整有序的 Compose 配置列表。相对 -f 参数与原目录下对应的绝对路径均可接受。MySQL 保留原首建组合，应用按当前组合核对。只有已登记的更新路径允许额外的专属叠加来源，首次启用拒绝异常来源，不写登记或登录项。
- F-005。按模板逐项核对实际只读挂载、规范宿主路径以及普通文件和目录类型。仅在本次操作内固定设备号、inode，复查探针前后、关键启停、在线核验及引擎提交前的宿主源与入口。登录复核原登记、意图和登录项。已接入的手工更新增加启动原库前的复核，核实新应用启动前和登记前的来源。普通源码在命令间原子保存仍可恢复。授权更新原子保存 app.env 后仍核对真实私有文件和有效授权。
- 隔离测试通过动态导入真实 dev.mjs，保留 HOME、XDG、用户、Socket、子进程替身。覆盖错误工作目录、配置链缺失或乱序、额外来源、探针后链接、丢失、文件目录互换、同路径普通文件替换、Compose 模板链接和登录项篡改。失败时零启动、保留原引擎 ID。正向覆盖绝对与相对配置链、原库来自 C# 初始组合、命令间正常编辑及两次显式切换后登录恢复新容器。手动更新本身仍通过实际钩子模拟 Compose 生命周期。

Darwin arm64、Node v22.19.0。部署目录运行 `node --test tests/{recovery,dev}.test.mjs` 退出 0，28 通过。按前述方式创建独立临时目录，`PW006_TEST_DIR="$testdir" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，159 通过、0 失败、1 跳过，缺 pwsh。上文七份脚本的 node --check、无参 `node dev.mjs`、`git diff --check`、`git status --short -uall` 和 `python3 -` 扫描 258 处链接及四份新增脚本行尾空白均退出 0。`shasum -a 256 dev.mjs lib/recovery.mjs tests/recovery.test.mjs` 输出如下。

| 文件 | SHA-256 |
| --- | --- |
| dev.mjs | b9a0a11145c787ddebefd3d805cc4d2dc46b7927efc62beed008499eda7ff4a8 |
| lib/recovery.mjs | beb439307ba97b476c89834274168eeae813279a27e502bf0e99c3e9d6300889 |
| tests/recovery.test.mjs | 4172b0787adcb60e5b416f28655108069d397ebaa591b31d9c6e8595394d66e4 |

交新的 fresh-context Verification QA3 独立验证。正式树已整合、未提交。真实方德 Compose inspect 元数据、Docker Desktop 实际启动与挂载、重启以及其他平台回归待另批。外部进程不受站点锁约束，现场应避免与本工具并发变更。未部署或访问真实 Docker、登录项、数据库。临时测试树、HOME、XDG、Windows 测试目录和空 .local/ARCH-PW-035/ 均已清理。无保留临时资源。

## QA3 退回后第四次开发交接

ARCH-PW-035 r1，正式树基线 `64e920ae0e607c7fad0f37bab7aee046b7caec89`，已整合、未提交。本轮仅改部署目录 `dev.mjs`、`lib/recovery.mjs`、`tests/recovery.test.mjs` 和本 tasks.md。未改其他入口、默认模板、spec、checklist 或索引。

在部署目录 tests 子目录运行 `sed -n '/^for scenario in port credentials/,/^done$/p' ../../plans/ARCH-PW-035*/checklist.md | bash`，复现 QA3 两个 Node 负例断言失败。后端实际端口为空仍得到 start1、start2、start3。更新阶段换掉合成 JWT 密钥后仍有 changed=true、updating=false，随后登录成功。返工后已在隔离回归中覆盖。

- F-006。核对 MySQL 无发布，两套应用的容器端口和宿主绑定，以及运行时非空实际发布集合与 HostConfig 的完整一致性。创建或退出态可以尚未发布。等待健康、继续下游前和最终提交前复核。新增后端发布键缺失、空数组、null、错地址、额外发布和前端缺失负例。真实 dev.mjs 入口的登录模拟中后端端口异常止于后端，不启动前端。
- F-007。已接入的更新用原 app.env 和现有授权转换计算预期内容。按原授权规则核对有效设置，启动各应用前及保存前核对原始摘要和站点身份。仅在授权产生实际变化时原子保存并固定新文件身份。运行态再验端口、容器、宿主来源和预期配置后方可提交预期摘要。更新中途意外变更、JWT 替换、MySQL 密码替换、非预期授权改动、健康后发布丢失均保持暂停和旧登记。正向使用真实 saveDevGrants 转换，覆盖单角色授权、密钥和密码保留及后续登录。无登记的普通路径仍保留原授权保存流程。

Darwin arm64、Node v22.19.0。部署目录 `node --test tests/{dev,recovery}.test.mjs` 退出 0，28 通过。按前述独立测试目录运行 `PW006_TEST_DIR="$testdir" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，160 项中 159 通过、0 失败、缺 pwsh 跳过 1 项。前述七份脚本 node --check、无参 node dev.mjs、git diff --check、git status --short -uall、python3 内联核查十份文档 258 个本地链接与四份新增脚本行尾均退出 0。`shasum -a 256 dev.mjs lib/recovery.mjs tests/recovery.test.mjs` 输出如下。

| 文件 | SHA-256 |
| --- | --- |
| dev.mjs | bc1422e682cd378838112f1d119d48b948035b4b77c037347b5d8a5c3bfd6aeb |
| lib/recovery.mjs | 9af3ae21016ed1eb72897eda67e10e392b5f3fb15c943aa81eacd94ba01da53a |
| tests/recovery.test.mjs | 2c669641c2395d45c06980bbc555ad16a2d23a6a62ab5806c16f550747205120 |

请新的 fresh-context Verification QA4 复核。仍限离线替身，手动更新为真实恢复钩子和授权转换加模拟 Compose 生命周期。现场实际端口映射、登录项触发、服务健康与业务登录、方德重启以及其他平台实机回归须另批。未部署、操作真实 Docker、登录项、数据库或推送。已清理测试副本、临时 HOME、XDG、Windows 测试目录及空 .local/ARCH-PW-035/。无保留临时资源。

## QA4 退回后第五次开发交接

ARCH-PW-035 r1，正式树基线 `64e920ae0e607c7fad0f37bab7aee046b7caec89`，直接整合、未提交。此次改动为部署目录 `lib/recovery.mjs`、`tests/recovery.test.mjs`、`linux-dev{,.zh-CN}.md`、`docs/{dev,troubleshooting}{,.zh-CN}.md` 和本 tasks.md。未改其他平台默认路径、PM spec、QA checklist 或索引。

在 `platform-world/deployment/tests` 使用 `sed -n '/^## QA4/,$p' ../../plans/ARCH-PW-035*/checklist.md` 提取 QA4 两个 sh 代码块，经 bash 将两例分别送入 `node --input-type=module`。修改前均退出 1，复现不健康原库仍提交 changed 以及两次 start1。修改实现后、调整测试行号前原样重放，两例分别退出 0。首例仅 start1，失败阶段 engine backup and commit，engine 和 saved 都为 old。次例两次入口返回 1、0，仅一次 start1，原失败记录和 run 意图均保留。

- F-008。各次恢复复核同时检查状态。已健康的上游必须保持健康。备份后再验在线 UUID、版本、挂载和原库健康；提交前最后一次复核检查当前登记、来源、目标和状态。新增 unhealthy、starting、退出、OOM 与状态错误退化负例，两个引擎 ID 保持旧值。
- F-009。首次自动 start 前，在原锁内持久写 autoBlocked 并再次核对。启动失败、异常退出、状态未知或进程中断时保留，重复触发不会自动重试。模式切换、注销和 stop 不清除。整次正常恢复成功后清除。失败后通过显式恢复成功或显式更新成功进入 Python + TS 解除。离线状态与双语简版、Dev、排障说明同步。覆盖三服务再次退出 255、start 命令失败、保护标志原子落盘后中断、重复登录、停用与重新接入、显式恢复、切换以及成功后的下次重启。

Darwin arm64、Node v22.19.0。在部署目录运行 `node --test tests/{dev,recovery,autostart}.test.mjs` 退出 0，29 通过。按前述方式创建任务独立空目录，`PW006_TEST_DIR="$testdir" DOCKER_HOST="unix://$testdir/absent.sock" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，160 项中 159 通过、0 失败、缺 pwsh 跳过 1 项。前述七份脚本 node --check、无参 node dev.mjs、git diff --check、git status --short -uall、python3 内联扫描十份文档 260 个本地链接和四份新增脚本行尾均退出 0。由 `shasum -a 256 dev.mjs lib/recovery.mjs tests/recovery.test.mjs` 取得如下摘要。

| 文件 | SHA-256 |
| --- | --- |
| dev.mjs | bc1422e682cd378838112f1d119d48b948035b4b77c037347b5d8a5c3bfd6aeb |
| lib/recovery.mjs | 22eeab6ab5cf057783aa44b6e12a4a40ecc73260e0a3e8e61d9017bbe5c56429 |
| tests/recovery.test.mjs | 4370588cecb011438c8780b1db3de9de6fef3fe7637b59030ea76ed9d476bda1 |

交新 fresh-context Verification QA5。仅离线证据，强制中断可能保留站点锁，需人工确认原进程和登记，禁止抢锁。真实 Docker Desktop、图形登录、方德重启、样本与其他平台实机回归未验。目标机未部署，未访问真实 Docker、登录项或数据库。测试副本、临时 HOME、XDG、独立 Windows 目录与空 .local/ARCH-PW-035/ 均已清理，无保留临时资源。

## QA5 退回后第六次开发交接

ARCH-PW-035 r1，正式工作树基线 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。此次仅修改 `platform-world/deployment/lib/recovery.mjs`、`platform-world/deployment/tests/recovery.test.mjs` 和本 tasks.md。已整合、未提交。默认流程、spec、checklist、索引和其他入口未改。

F-010 在部署目录 tests 下用 `sed -n '/^## QA5/,$p' ../../plans/ARCH-PW-035*/checklist.md` 提取清单的 sh 代码块，经 bash 从 stdin 执行四次 `node --input-type=module`。修改前正常用例退出 0，enroll、web、db 负例均退出 1，复现误接入和误启动。修复后原命令四项均退出 0。增加正式回归后将截取点 198 改为 205 再次回放，四项仍退出 0。正常用例 start1、start2、start3 并提交 changed。首次冲突返回 1，未写登记或登录项。探针后的 web 冲突和私网 mysql 冲突均返回 1，零启动、保留 old。

各接口按服务核对别名归属。必须有本服务名，允许本容器名与自身短 ID，不依赖顺序或可选自动名称的增减。核对可见 DNSNames、主机名、网络成员与端点对应。首次登记、探针和关键操作前后的校验、等待健康及手动更新共用检查。补双向服务名冲突、冒用容器名或短 ID、错误 DNS 名、成员和端点替换、探针前后变更、更新创建态和启动或登记阶段的负例。正常多别名、仅服务名、切换应用后的新短 ID 均可用。

Darwin arm64、Node v22.19.0。在部署目录运行 `node --test tests/{recovery,autostart,dev}.test.mjs` 退出 0，29 通过。按前述方式创建任务独立空目录，`PW006_TEST_DIR="$testdir" DOCKER_HOST="unix://$testdir/absent.sock" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，160 项中 159 通过、0 失败、缺 pwsh 跳过 1 项。前述七份脚本 node --check、无参 node dev.mjs、git diff --check、git status --short -uall、python3 内联扫描十份文档 260 个本地链接与四份新增脚本行尾均退出 0。由 `shasum -a 256 dev.mjs lib/recovery.mjs tests/recovery.test.mjs` 取得如下摘要。

| 文件 | SHA-256 |
| --- | --- |
| dev.mjs | bc1422e682cd378838112f1d119d48b948035b4b77c037347b5d8a5c3bfd6aeb |
| lib/recovery.mjs | d4271ae541c075dfdca9c042e983963138125b29a2027fbf121294f234907a42 |
| tests/recovery.test.mjs | d92391846786af19d4052471389ef39ea72d225b1c0e34f127c653aba444c7e4 |

交新的 fresh-context Verification QA6。仅离线替身。方德实际别名形态、DNS 解析、重启、桌面登录与其他平台实机回归仍须另批。未部署或操作真实 Docker、真实登录项、数据库。临时测试树、HOME、XDG、Windows 子目录及空 .local/ARCH-PW-035/ 已回收，无保留临时资源。

## QA6 退回后第七次开发交接

ARCH-PW-035 r1，正式树基线 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。仅修改部署目录 `lib/recovery.mjs`、`tests/recovery.test.mjs` 和本 tasks.md。已整合、未提交。默认部署流程、spec、checklist、索引未改。

F-011 在部署目录 tests 下以 `sed -n '/^## QA6/,$p' ../../plans/ARCH-PW-035*/checklist.md` 提取 QA6 的 sh 代码块，经 bash 从 stdin 运行四次 `node --input-type=module`。修改前依次退出 0、1、1、1，复现误接入和原库或后端缺席时仍继续启动。修改后原样回放四项均退出 0。加入正式测试后仅调整截取点 205 至 221、插入点 118 至 119，再次回放四项均退出 0。成员完整时三项顺序启动并登记 changed。首次登记缺成员时无登记、无登录项。原库不在私网时仅 start1、保留 old。后端不在 web 时仅 start1、start2，原库已独立通过在线校验并完成引擎登记，未启动前端，恢复结果为失败。

- 对私网与 web 分别由三容器的实际运行状态得出预期活动成员，全量比对网络侧完整容器 ID 集合、名称及容器侧网络身份与别名。运行态两侧均未提供 EndpointID 时按成员 ID 和名称核对，任一侧有值时必须提供一致、完整且不重复的端点 ID。已退出和刚创建的容器不应仍有活动端点。端点随启停重新分配，不跨次固定。
- 复用初次接入、探针复查、恢复和应用更新的共用检查，每项健康后立即核对网络和已运行上游。覆盖所有网络接口成员缺失、额外成员、错误网络名、单侧端点缺失、端点重复、已退出或创建态残留、探针后变化、启停重新分配与更新中途及提交前丢失成员。

Darwin arm64、Node v22.19.0。部署目录 `node --test tests/{dev,autostart,recovery}.test.mjs` 退出 0，29 通过。按前述方式创建任务独立空目录，`PW006_TEST_DIR="$testdir" DOCKER_HOST="unix://$testdir/absent.sock" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，160 项中 159 通过、0 失败、缺 pwsh 跳过 1 项。前述七份脚本 node --check、无参 node dev.mjs、git diff --check、git status --short -uall、python3 内联核对 260 个文档链接及四份新增脚本行尾均退出 0。由 `shasum -a 256 dev.mjs lib/recovery.mjs tests/recovery.test.mjs` 取得以下摘要。

| 文件 | SHA-256 |
| --- | --- |
| dev.mjs | bc1422e682cd378838112f1d119d48b948035b4b77c037347b5d8a5c3bfd6aeb |
| lib/recovery.mjs | 60f0e34a5f825648e9e9ea20095bff5d38eb23bdc4aef417aec045025558cdba |
| tests/recovery.test.mjs | e8f3a73c69084d7f147d46ae266f3871a1dedc66a32967cc26df991b59a9fe83 |

交新的 fresh-context Verification QA7。仅验证隔离替身，真实方德 Docker 网络成员与端点状态转换、重启、业务登录、其他平台回归仍待另批。未部署、操作真实 Docker、登录项或数据库。测试副本、临时 HOME、XDG、Windows 子目录及空 .local/ARCH-PW-035/ 均已回收，无保留临时资源。

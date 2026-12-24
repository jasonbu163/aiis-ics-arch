Task ID: ARCH-REL-006
Revision: r3
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: [r3 B2](spec.md) 的 [R12 本地候选](tasks.md)通过 AC09–10。未推送。总控复核远端后，交 Human Owner 单独确认完整 P、仓库及唯一目标 main。推后终验待定。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# B2 独立验证 · 2026-12-24 14:09 +08:00

**qa_passed，仅限四笔本地提交和手动入口。** fresh-context Verification 以原树 spec、tasks 的 SHA-256 `26135d872a200827447188a697828a5dc310697e6c756e07ef69c4b4ab16ea27`、`c6b9282aa985acc840aaf2b685f381321072d2a9b069455c7498531fef68e87c` 为依据。实际交付候选在 `.local/ARCH-REL-006/B2/repo/`，独立仓 main 干净，HEAD=P。原开发树仍为 H，暂存区无差异，未同步 P。独立仓本地 origin/main=H，拉取及推送地址均唯一并指向目标 HTTPS 地址。未据缓存推断远端现状。

## AC09 通过

按 [DEV8](../ARCH-REL-005-public-repository-privacy/tasks.md) 独立展开路径，从提交对象复算。H 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。以下每笔只以上一笔为父，首笔只以 H 为父。共 34 个互斥普通文件，均为 100644，3912 增、31 删。作者与提交者身份同 H，完整说明匹配 R12。

| 实际提交 | 唯一差异及复算 SHA-256 |
| --- | --- |
| `3ae1b6596174d1c38cbdb82ac54dc2c2d31880ec` | 根 .gitignore 只增第 10–12 行三条私有配置规则，`29b335c345f27c6948817a0b66eff5b47bd7722904e533896aec31ecf9624a05` |
| `94a6bd2b0e48b529290c5f913d18a0a36c1a9992` | B9、N7、F2、Z6、C3 共 27 项，`376ae81a494e2dbb7ac677bc29b52b3475624fda6734a36df40fe5588baa0d93` |
| T `961dffcd7e233d38a988044455d0f7e0214bf881` | 非激活模板与四项脚本，`1fbb44dd0eb997b8967cd13eb25c2bf0d08a7f507a5de73997fd154e12cd68b8`，无活动入口 |
| P `c64ada5b934ca852019cbecf43d285ff47c8bdb0` | 只增 .github/workflows/unified-packaging.yml，`34fad54b7bf9d575f336df5e5fa55c91e79523db1677b0f105e233ca56cb6dcf` |

五组摘要前 12 位依次为 `fee909be8ba5`、`213fa59c6ff7`、`00e70e61f49a`、`be4da9a288f2`、`d96c39ceb837`。Observation/Profile.cs 等于原树完整文件。用原树第 24–26、32–34 行分别替换 H 的 Acquisition/Endpoint.cs 第 23、29 行，结果逐字节一致，`a0789f33106ee0ba221fbe5715fd150f1c32832eb35f2b05dd45bb6d66378137`。未带入其它查询校验。列清单限 51 表、507 个唯一标识符对，Windows 样例使用保留地址和占位值。工具路径命中为 packages.py 第 28 行检测规则和 test_offline.py 第 222 行合成反例。沿用 B1 来源与许可边界，逐笔未见额外真实配置、客户数据、内部证据、二进制或旧试点。无历史清除或第三方再分发结论。

## AC10 通过

P 唯一入口反向还原两处真实 T 后，预览摘要为 `ae223ac4701c7cb437b0cefd45140ebc78faf9f26ac95e5a01833ac9c82ba96d`。与 T 工具生成字节一致。11 处 uses 全部匹配 B1 已核七类 Action 完整提交。仅 workflow_dispatch 和必填 expected_sha，contents 只读，三次检出不留凭据。gate 核 T、仓库、默认 main、事件与输入，build 和 collect 核 github.sha。无 push、tag、draft、写权限或显式脚本令牌。

八项矩阵启用 fail-fast。分片在 stage 和 seal_part 检查原生解包、内外包或镜像层、文件集合及收据后上传。collect 依赖 gate 和 build，复核批次、八项及最终清单摘要。入口第 165、194 行均限定成功且未取消，缺件报错，各保留一天。取消传播期间在途或已上传内容仍可能可见。

Darwin arm64、Apple Git 2.50.1、Python 3.9.6。设置 GIT_OPTIONAL_LOCKS=0、GIT_NO_LAZY_FETCH=1、GIT_NO_REPLACE_OBJECTS=1、GIT_ALLOW_PROTOCOL=none。使用 `shasum -a 256`、`git rev-parse`、`git rev-list --reverse H..P`、`git cat-file`、`git diff-tree -r --raw`、`git diff -U0`、`git diff --check`、`git ls-tree`、`git status --porcelain=v1 -uall`、`git ls-files --others`、`python3 -IB -` 内联复算、`ruby -ryaml` 结构断言及候选中 `python3 -B .github/scripts/unified-packaging/release.py check-manual --trusted 961dffcd7e233d38a988044455d0f7e0214bf881`，最终均退出 0。内联探针初次按路径命中即停，第二次误将行数组和字节串直接比较，均退出 1。核实命中并统一按行比较后通过。未改候选。

未联网、写 Git、重扫历史、复跑 B1、编译、安装、使用 Docker 或托管试跑。推送前仍须总控复核远端 main=H、保护、权限与候选状态，由 Owner 单独确认 `jasonbu163/aiis-ics-arch`、完整 P 和 `refs/heads/main`。远端入口可见性、推后回执及 Owner 终验待定。B3、tag 和发布另批。

Verification 无临时资源。保留 `.local/ARCH-REL-006/B2/` 中唯一未推送候选及配套材料，终验、交付整合与留证核对后由总控定向清退。`.local/ARCH-REL-006/timer-r3/` 由总控按执行窗口管理。

## r2 B1 原文归档

下方标记后至末尾含 r1，SHA-256 为 `4e95aa6b3e23e3941e2a86ee53ae7b64c8d03ee0628cb1bc8811eaacc02b8290`。
<!-- ARCH-REL-006-r2-original -->
Task ID: ARCH-REL-006
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r2 B1。后续定向核实剩余疑似凭据与客户材料，再提审 B2 规格。提交、推送与托管试跑未放行。r1 A 终验保留。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# B1 Human Owner 终验 · 2026-12-24（上海时间）

**owner_accepted**。据总控会话转达，Human Owner 终验 ARCH-REL-006 r2 B1 本地准备及离线验证。原话如下。

> 好的，验收通过 ARCH-REL-006 r2 B1，清退临时资源。历史个人路径保留，后续逐步整改，通用数据库结构允许公开。剩余疑似凭据和客户材料再定向核实一下，然后启动 B2，先给我看看 spec，暂不提交、不推送、不修改 GitHub 配置、不改写 Git 历史。
>
> 最后报告一下进度，什么时候可以推一版github 和release的tag。

历史个人路径按决定保留并逐步整改，允许公开通用数据库结构。疑似凭据与客户材料仍待定向核实。B2 先交 Owner 审阅规格，未授权提交、推送、改动 GitHub 配置或改写 Git 历史。B3 托管试跑、维护线推进、创建或推送 tag、Release 草稿及公开发布仍须另批。本次仅代录决定与收尾情况，保留 QA1、QA2 及 r1 全部原文，未追加测试。

总控已逐项核对正式树七份交付文件并清退 `.local/ARCH-REL-006/B1/` 和 `.local/ARCH-REL-006/timer-r2/`。复核两目录均已不存在。总控保留 `.local/ARCH-REL-006/timer-close/` 用于本次收尾计时，执行窗口结束后由总控处理。Verification 无新增临时资源。

# B1 独立验证 · QA2 · 2026-12-24 12:23 +08:00

**qa_passed**。fresh-context Verification 仅复验[返工 1](tasks.md)的 F01–F03 和交接摘要，三项均关闭。结合下方 QA1 的 AC05、AC07 及未受影响证据，[r2 B1](spec.md) 的 AC05–08 通过，待 Human Owner 终验。当前仍不具备提交、推送或托管试跑条件。

正式树已整合，未提交。Darwin arm64、Python 3.9.6，Git 只读设置沿用 QA1。`git rev-parse HEAD`、`shasum -a 256`、`git diff --cached --quiet`、`git diff -U0 -- docs/multiplatform*`、`git diff --check -- docs/multiplatform*` 均退出 0。H 仍为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，tasks.md 摘要 `b08ae9207926f18b6d59b7715d3f443777327eaa1f6af17271de1c18d2566a5b`。内联 `python3 -B -` 退出 0，复算 7/7 文件匹配，U5 为 `1fbb44dd0eb997b8967cd13eb25c2bf0d08a7f507a5de73997fd154e12cd68b8`，预览为 `ae223ac4701c7cb437b0cefd45140ebc78faf9f26ac95e5a01833ac9c82ba96d`。活动目录仍仅旧 SMA 入口。

1. **F01 · AC06 通过**。`python3 -B .github/scripts/unified-packaging/release.py preview-manual` 管道交 `ruby -ryaml` 断言，退出 0。预览第 36 行八项矩阵启用 fail-fast，第 165、194 行两个上传均要求 `success() && !cancelled()`，collect 依赖 gate 和 build。失败会请求取消其余分片，取消传播期间或已完成的上传仍可能可见，交 Owner 处置。仅静态验证，未实测托管取消时序。
2. **F02 · AC06 通过**。`python3 -B .github/scripts/unified-packaging/test_offline.py -v Offline.test_manual Offline.test_native_before_upload` 两组通过，退出 0。DMG 在卸载前扫描整个挂载根，跳过外链。DEB 用 -x 和 -e 分别展开数据与控制区，缺控制区拒绝。另用上述内联探针直接调用 stage，模拟 DMG 应用同级 .env、DEB 控制区含敏感赋值的 postinst，分别报 unsafe file、sensitive content，两例 copyfile 和 seal_part 调用均为零。未执行维护脚本或真实挂载。
3. **F03 · AC08 通过**。复核双语第 5–6 节及 Windows 内包校验实现。`python3 -B .local/ARCH-REL-006/B1/rework.py` 退出 0，11 段 Bash 一致且语法通过。B3 独立填写 P、run ID、attempt、OUT，校验 HEAD、远端与清单并赋值 `SHA="$P"`。离线运行手册 Python 段，合成八包含 Windows 四件、逐文件清单、样例与内嵌 JS 通过。三份 SMA 回执按 P 版本、架构核对，错误 DMG 架构拒绝，实际原生步骤须在 B3 对照。合成 JSON 验证 jq 接受两个预期入口、拒绝错误 Python 命令。不同镜像 ID、linux/amd64 与入口的实际加载核对另批，B3 在生成现场文件前停止。

QA1 下列外部放行条件全部保留。未重编译、联网、写 Git、构建真实制品、操作托管平台或 Docker、接库或接设备。T、P 尚不存在，目标入口未启用。B2、B3 未执行。

QA2 仅更新本文件。测试合成目录已自动回收，未新增保留资源。既有 `.local/ARCH-REL-006/B1/` 留作终验复查，`.local/ARCH-REL-006/timer-r2/` 由主会话管理，终验并核对整合和留证后由主会话清退。

# B1 独立验证 · QA1 · 2026-12-24（上海时间）

**qa_failed**。AC05、AC07 通过。AC06 的首次上传保护存在缺口，AC08 的手册不能单独完成 B3 核验。请在同一 [r2 B1 范围](spec.md)返工并更新[交接](tasks.md)及受影响摘要。未提交、未推送、未执行托管试跑。Human Owner 尚未终验 B1。

## 退回 Development

1. **F01 · AC06 / R7**　模板第 44–48、175–183 行。实际手动预览第 36 行保留 `fail-fast: false`。各 build 分片只依赖 gate，各自成功即可执行第 164 行的上传。若 JS 在检查时失败，仍排队或正构建的其他分片后续仍可上传。只有本分片及 collect 被阻止。须在检查失败后取消剩余分片且不再启动新上传，验证生成的手动入口有失败联停措施。已完成或正在传输的并发件仍须单列处理，不能承诺撤回。
2. **F02 · AC06 / R7**　`build.py:130–136` 仅遍历 DMG 挂载点下的应用目录。内存模拟挂载点含 `AIIS Semantic Mapping Agent.app/Contents/Info.plist` 和同级 `.env`，调用 `stage('dmg', batch)`，实际只扫描 Info.plist，仍进入复制与 seal_part 桩。直接扫描 .env 则报 unsafe file。模板第 165 行 `dpkg-deb -x` 也只展开数据区，未展开控制区。最终对压缩包原始字节的扫描不能代替解包核验。须覆盖 DMG 其他条目和 DEB 控制内容，增加合成敏感反例，证明首次上传前停止。未挂载或生成真实安装包。
3. **F03 · AC08 / R10**　双语手册第 93、99、130–160 行。B3 仅设置 P，却引用第 6 节使用的 SHA，后者只在 C 步骤赋值。沿用 B2 的 `set -u` 时会在镜像身份核对前因未定义而停止。文件检查只有外层十件计数与清单摘要，缺 Windows 内层四件套及 SMA 架构、版本核对步骤。镜像 inspect 只核 ID 和平台，遗漏入口。请补齐可独立执行的 B3 核对顺序，明确以 P 核对，隔离加载另批，停在生成现场配置之前。无需实际执行 B3。

## 基线、检查与证据

独立 verification 在 fresh context 读取根与相关目录规则、完整三文件、实现、差异、开发自检及隔离候选。Darwin arm64、Python 3.9.6 标准库。只读 Git 设 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。正式树 H 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。spec、tasks SHA-256 分别为 `9f280e374d24725599c517d77495ae68ccdb765db7ddc07528b319637f21c10f`、`a5aff300af02a2de38f65bb5b211b24425cb1c6c25200275184674bc87aaee49`。

- `git rev-parse HEAD`、`shasum -a 256`、`git diff --cached --quiet`、`git diff --check -- docs/multiplatform*`、`git ls-tree -r --name-only HEAD -- .github`、`git status -uall --short -- .github` 及相关 `git diff -U0` 均 0。H 无入口，本地仅旧 SMA 入口。七项交付字节与交接一致。路径及状态排序摘要仍为 `616551853781aa80fe6a36cae239ca45e26e3609872295825fbd3b0d8e3ae41d`。U5 和手册已在正式树，未提交。
- **AC05 通过**。仓根 `python3 -B -` 独立展开 [DEV8](../ARCH-REL-005-public-repository-privacy/tasks.md) 路径并按路径排序复算，退出 0。B9、N7、F2、Z6、C3 组摘要前 12 位依次为 `fee909be8ba5`、`213fa59c6ff7`、`00e70e61f49a`、`be4da9a288f2`、`d96c39ceb837`。合计 27 项 `376ae81a494e2dbb7ac677bc29b52b3475624fda6734a36df40fe5588baa0d93`。按 H 行 23、29 单独拼接，得到 `a0789f33106ee0ba221fbe5715fd150f1c32832eb35f2b05dd45bb6d66378137`。无 ApiInput。未跟踪 read-columns.txt 与隔离输入一致。逐项比对全部 27 个文件，另核 140 份源文件集合及未选文件 H blob 身份，探针引用与已编译 API DLL 一致。审阅探针后复用 Development 的 SDK 10.0.403 锁定还原、编译 0 错误及权限结果。admin 抵达模拟工厂后 503，operator 与缺会话 403，空配置被拒。无业务查询成功结论。
- **AC06 部分通过**。核对 REL-004 / REL-005 历史证据及交接中各提交、日志和两级上传的处置。411 份文本、97 个历史独有对象和 500 个跳过项分列，十份文档留出。首次内存探针的文件桩不兼容 tarfile，改用 BytesIO 适配后 `python3 -B -` 退出 0。调用 seal_part，镜像层 .env 与 JS 个人路径均在写收据前被拒。另一内存探针退出 0，观察到 F02 所述漏检。未重扫历史。
- **AC07 通过**。复用 2026-12-24 官方元数据记录，七类 Action 完整引用逐一与预览匹配。U5 为 `bc177ccf5a4614bc97cd5ce471080d1aeff856a0e8377c19dc87b35579e003df`，预览为 `cd7efd537c25600134947545cabe76136efe27d8f224fc39882afbb9e9982df6`。`python3 -B -` 内存合成 T、P，调用 manual、check_manual、gate 及原 test_template，退出 0。合法入口通过，错分支、错 SHA、额外输入、工具漂移、浮动引用、写权限、额外触发及入口均拒绝。无 T 时 release.py 的 render-manual、check-manual 均如期退出 1。复用 A 未受影响的证据。未联网复查。
- **AC08 部分通过**。规则三行、27 项、U5、T 后单文件 P 的顺序与排除项明确。内联 Python 核双语各 17 个本地链接路径存在，9 段 Bash 一致，退出 0。手册缺口见 F03。实际 T、P 尚不存在。未执行文档中的外部操作。

**外部放行条件**　即使完成返工，Owner 与维护人仍需核实历史隐私、未知材料、列清单及第三方分发许可，逐笔审查真实候选、元数据和远端状态。B3 前须核实托管兼容性、空间与费用、公开范围、两级各 1 天保留和日志策略及验收窗口。以上均未自动接受。目标入口未启用，无真实构建复跑、Git 写入、外发、Docker、接库、设备或服务操作。

QA 仅写本文件，无临时资源。既有 `.local/ARCH-REL-006/B1/` 用于返工复核，`.local/ARCH-REL-006/timer-r2/` 由主会话管理。终验且确认整合和留证后由主会话清退。

## r1 A 原文归档

以下标记后至末尾 SHA-256 为 `39df7aa0d53b1b90167654e7d7d5cb22a1dbc59b34872581e8879bc5fc69fdca`。
<!-- ARCH-REL-006-r1-original -->
Task ID: ARCH-REL-006
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-REL-006 r1 A，主会话已清退本任务临时资源。B、C、D 均未授权。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# A 段独立验证

## QA1 · 2026-12-24 08:31 +08:00

**qa_failed**。Python 镜像的必带源码会触发扫描误报。可信工具提交与手动事件分支也存在漏判。Human Owner 尚未终验。

独立 verification 角色在 fresh context 读取[已批准规格](spec.md)、[开发交接](tasks.md)、模板、脚本、双语手册、差异和自测结果。正式工作树 HEAD 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，tasks.md SHA-256 为 `9274ee9085ea83071973d553a26347d4ef844680f5678090c7ee1c86d2fa3da5`。Darwin arm64、Python 3.9.6 标准库。七项候选均已在正式工作树，未提交。

### 退回项与复现

1. **F01 · R1/R4、AC02–03**。生产 `platform-world/backend-python/Dockerfile:35,42` 必带 app 与 settings.py。`packages.py:25–37,133–137` 逐层扫描会把源码函数调用当作密钥。对 settings.py:132 与 app/user/api/v1/auth.py:62 所在文件直接调用 scan 均得到 `ValueError: sensitive content`。仅用 `scan('app/settings.py', io.BytesIO(b'password = quote_plus(value)'))` 或 `token = create_access_token(data)` 即可复现。合成镜像只含 example，掩盖了必选 Python 包无法通过检查的问题。复验须放行这类普通源码并保留对真实形态的敏感样本及文件名拦截。
2. **F02 · R2/R3、AC01**。`release.py:42–45` 仅验证 uses 和占位符。内存中将七类 Action 的占位符替换成合成 40 位 SHA，将 UNPINNED_TRUSTED 全部替换成 main 或 HEAD，`pinned(template)` 均通过。原模板按预期拒绝。入口与写入的可信脚本检出也须固定到一致的完整提交，不能只靠运行时 HEAD 比较兜底。
3. **F03 · R2、AC01–02**。`release.py:57–60` 未核对手动事件 ref。`test_offline.py:25–26` 的成功夹具继承了 push 的 tag。用 `gate(TRIAL, dict(INPUT, ref='refs/tags/v1.2.3'), None)` 或 ref 为 other，均返回试包批次，尽管 GITHUB_REF 为 refs/heads/main。须核对事件与默认分支一致，并用真实形态的手动正例和错分支、tag 反例复验。手动写入仍被拒绝。

### 检查记录

- `git rev-parse HEAD`、`shasum -a 256` 及按 tasks 清单运行 `shasum -a 256 -c -` 均退出 0，7/7 一致。`git --no-optional-locks status -uall --short -- .github docs/multiplatform* plans/ARCH-REL-006*`、`git diff -U0 -- docs/multiplatform*`、`git diff --check -- docs/multiplatform*` 退出 0。按交接摘要划分范围，未将未跟踪的旧试点及并行改动归给本任务。
- `python3 -B .github/scripts/unified-packaging/test_offline.py -v` 退出 0，四组通过。另用 `python3 -B -` 在内存调用 scan、pinned、gate 并打印行为，探针退出 0，实际偏差见 F01–F03。
- **AC01 未通过**。活动目录仅既有 SMA 试点。八项矩阵，四次检出均不保留凭据，仅 draft 写。开关缺失或关闭时 gate 跳过，后继依赖阻断。错批准、轻量 tag、错线和错 SHA 的既有样本均拒绝。另见 F02、F03。
- **AC02 部分通过**。桩验证八包、两份清单、Windows 四件套、两个不同的完整镜像 ID 与 SMA 版本映射。模拟正式入口创建一次草稿并上传读回十件，手动零写。F01、F03 阻止确认完整路径。
- **AC03 部分通过**。缺件、重复、额外、篡改、跨批、版本倒退及敏感样本均拦截。已有草稿或公开记录零写，首次上传中断后停止，无重试或覆盖。正常输入误拒见 F01。
- **AC04 通过**。内联 Python 对两篇手册各 16 个本地链接及锚点、五段 Bash 命令一致性检查退出 0。核对另批前提、手动试包、批准 SHA、维护线快进、单一 annotated tag、核验及异常停止。复用交接中的 YAML 和 Bash 语法结果，未执行手册命令。

B、C、D 未批准，目标环境不可用。未联网、访问 GitHub、写 Git、安装依赖、真实构建、运行 Docker、访问数据库或设备及外发。未验证托管授权、真实产物、原生运行或现场采用。QA 只写本文件。

测试自清理了 `.local/ARCH-REL-006/` 中的合成样本。QA 无保留临时资源，既有 `.local/ARCH-REL-006/timer-r1/` 由主会话计时并在执行窗口结束时处理，结论不依赖它。

## QA2 · 2026-12-24 08:34 +08:00

**qa_passed**。新的 fresh-context Verification 仅复验[返工 1](tasks.md)的 F01–F03，三项均关闭。合并 QA1 其余有效证据，r1 A 的 AC01–AC04 通过，待 Human Owner 终验。

正式工作树 HEAD 仍为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，已整合、未提交。Darwin arm64，Python 3.9.6 标准库。`git rev-parse HEAD`、`shasum -a 256`、按路径取最后一份摘要的 `shasum -a 256 -c -` 均退出 0。tasks.md SHA-256 为 `2909cc704873565b76832da47a829c74318004fa3dd78686305522eae367f415`，交付文件 7/7 匹配。核对 `git --no-optional-locks status -uall --short -- .github docs/multiplatform* plans/ARCH-REL-006*` 及三个未跟踪脚本的 `git diff --no-index` 新文件差异，文档 `git diff --check -- docs/multiplatform*` 退出 0。

两次 `python3 -B -` 均退出 0。第一次用独立内存样本直接调用 scan、pinned、gate 和 publish。第二次直接调用 Offline 的 test_python_scan、test_template 和 test_events，三项通过，未创建样本目录。

- **F01 · AC02–03**。QA1 的 settings.py 和 auth.py 全文件及两条函数调用、一条变量引用均放行。带引号的密码和 token、连接串、配置裸值、.env、密钥文件、SQLite 文件及私钥标记共八例全部拦截。
- **F02 · AC01**。两个作业的 ref 和 HEAD 校验均固定到同一合成完整提交时通过。原模板、main、HEAD、短值、四处单点偏移及两作业各自一致但提交不同的情况均拒绝。
- **F03 · AC01–02**。手动事件 main 与 refs/heads/main 均生成无 tag 试包批次，均在写入前被 publish 拒绝。事件指向 tag 或其他分支（短名和全名）、空值、缺字段、运行分支不符及预期 SHA 不符共七例均拒绝。模板的构建和汇总检出仍核对 GITHUB_SHA。

QA2 只改本文件。沿用 QA1 的 AC04 和未受影响的八包、失败及中断模拟证据。扫描仍有规则误判与漏检风险。未联网、访问 GitHub、写 Git、安装、实际构建、操作 Docker、访问数据库或设备及外发。托管入口未启用，目标环境仍不可用，真实镜像、授权和安装须另验。

QA2 无临时资源。主会话管理既有 `.local/ARCH-REL-006/timer-r1/`，执行窗口结束时处理。

## Human Owner 终验 · 2026-12-24（上海时间）

**owner_accepted**。据总控会话转达，Human Owner 明确验收通过 ARCH-REL-006 r1 A。本次仅代录 A 段本地实现与离线验证的终验决定，保留 QA1 失败与 QA2 通过的原始证据，未追加测试。B 远端试包、C 正式触发与草稿、D 公开均未授权，暂不操作 GitHub。

主会话核对七项交付摘要、留存证据、资源占用和归属后，已删除 `.local/ARCH-REL-006/timer-r1/` 中的两个计时文件，复查 `.local/ARCH-REL-006/` 已不存在。本任务无保留临时资源。

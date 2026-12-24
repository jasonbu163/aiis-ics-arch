Task ID: ARCH-REL-004
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-REL-004 r2 第一阶段文档与本地审查，协调者已清退本任务临时资源。暂缓整树推送。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root

# ARCH-REL-004 r2 · Human Owner 最终验收

2026-12-24（上海时间），Human Owner 在总控会话明确“验收通过 ARCH-REL-004 r2”，并要求清退临时资源、暂不操作 GitHub。Verification 仅代录本任务决定，未重跑 QA。

终验范围为已整合至正式工作树的第一阶段双语文档与本地审查。AC01–05 限 r1 原快照，AC06–07 覆盖 r2 双语 ROADMAP 增量。QA1 的 F-R2-01 经返工后由 QA2 关闭，r2 独立结论为 `qa_passed`。下方各轮交接和资源状态均为当时记录。

**暂缓整树推送。** 当前及历史文本的隐私风险、候选依赖和验证缺口仍待处理。本次验收未授权 Git 写入、GitHub 操作、打包、发布或部署，未验证目标环境可用性。

**临时资源已清退。** 协调者核对双语 ROADMAP 交接摘要、正式证据、资源归属及占用后，定向删除 `.local/ARCH-REL-004/` 下的 17 个脱敏辅助文件和两组已结束的计时记录，合计 21 个文件。已复查目录不存在，无保留资源。

# ARCH-REL-004 r2 · QA2 返工复核

**AC06 通过，AC07 沿用 QA1 通过结论。** 依据 [r2 规格](spec.md)与[返工交接](tasks.md)，全新上下文只复核 F-R2-01 及相关链接。其余 AC06 检查沿用 QA1，AC01–05 限 r1 原快照。无本轮阻塞。下方完整保留 QA1 失败与 r1 记录。

- 对照 SMA-001 r3 规格第 166 行与终验记录第 121–145 行，双语 ROADMAP 第 13 行均已明确专用 dev 先 GET，再 POST 实绩 upsert，由后端通过 `planSync` 同步同号计划。DS 经 DAA、SMA 到后端回读的有限抽样另列为补充手测，未扩大到长稳、Windows 原生、真实设备或现场。
- 2026-12-24 08:28 上海时间，Darwin arm64 正式工作树，已整合未提交。只读 `git rev-parse HEAD`、限定路径的 `git status --short -uall`、路线图 `git diff -U0` 差异块检查及 `git diff --no-ext-diff --no-textconv --check` 均退出 0。HEAD 同 QA1。两次 `shasum -a 256` 均退出 0，英文、中文与 tasks 摘要前 16 位依次为 `2ba9258cb3c83e40`、`c22b548dc3e0f5e7`、`ee77c07b9f072368`，完整值与返工交接一致。
- `sed` 与 `python3 -B -` 退出 0。第 13 行共 4 处引用均可达，分别指向对应语言的 AW PLAN 和 SMA-001 清单中唯一的 `Owner Acceptance r3` 标题。内存移除 tasks 返工段后摘要与 QA1 相符。返工文字未见新增隐私线索。

**Human Owner 终验待定。** 原隐私和依赖风险保留，暂缓整树推送。仅写本清单，未联网、写 Git、探测服务或执行产品测试。目标环境未改，可用性未验。

**临时资源。** QA2 无临时资源。r1 材料和协调者计时资料沿用下方台账，终验且无依赖后由协调者清退。

## r2 QA1 原始记录

Task ID: ARCH-REL-004
Revision: r2
Status: qa_failed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: r2 QA1 的 F-R2-01 交 Development 修正双语 SMA 投递目标，重新交接后由全新上下文复核。Human Owner 尚未终验，暂缓整树推送。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root

# ARCH-REL-004 r2 · 独立增量验证 QA1

**AC06 未通过，AC07 通过。** 正式工作树已整合本轮文档。按 [r2 规格](spec.md)及 [Development 交接](tasks.md)只审查双语 ROADMAP 增量与相应证据。r1 AC01–05 的原快照和结论保留在下方。

## F-R2-01 · SMA 上报目标写错

[中文](../../ROADMAP.zh-CN.md)和[英文](../../ROADMAP.md)第 13 行将专用 dev 的 POST 目标写成同号计划。按 [SMA-001 r3 §8 AC14](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/spec.md)第 166 行和[终验记录](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3)第 121–130 行，SMA 在 GET 后 POST 实绩，后端用 `planSync` 同步同号计划。当前措辞会误导读者选择计划接口。

请 Development 将双语表述改为专用 dev 的 GET、实绩 POST 和同号计划同步，或仅写已验的 GET→POST。把同样本全链的限制限定到所列分项验收，避免把它们合并作证，也避免否定该清单第 134–145 行另行归档的有限手测。重新交接后仅需复核此处及关联链接。无环境阻塞。

## 核查依据和边界

- 上海时间 2026-12-24 08:24–08:26，独立全新上下文，Darwin arm64、Git 2.50.1、Python 3.9.6。Git 查询使用 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。本地 main，HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。核对范围为两份路线图、本任务及其机械索引行。REL-006 独立推进。
- `git symbolic-ref --short HEAD`、`git rev-parse HEAD`、范围内 `git status --short -uall`、`git show HEAD:<文件>`、`git diff --numstat`、`git diff --no-ext-diff --no-textconv -U0` 及 `--check` 均退出 0。两版各增 17 删 11，未暂存。三份角色记录未跟踪。两轮 `shasum -a 256` 均退出 0，无交接后漂移。英文前后摘要前 16 位为 `df9e30d3234d14e5` → `ef04bd9dee210a0c`，中文为 `4f85cdaa2e77449f` → `a452593b6b49d316`，完整值匹配 tasks 表。r2 tasks SHA-256 为 `edb655cee8b5f1d6412cd875088a54b516266cffe3b0c39faf126dc447f94480`，r1 checklist 原文为 `c5d032e8ccdde2f8c3400552bbbe7f9347fdfa7b71259cb048fe2fd2260aeb75`。
- AC06 其余项与所属任务记录一致。BE-020、025、028 分清早期只读、换版接通和全量失败，总图标明共表、默认入口及有限验证。FF-006、007 的阶段与 DAA-010 r8、SMA-012 的受控范围清楚。BE-017、021、PW-003、005、006 的交叉验包、隔离演练、静态终验及 C 缺项与部署说明相符。REL-002 设计、003 A 及 006 A 的本地批准边界未延伸到托管执行。
- `python3 -B -` 内存核查首次还原 r1 spec 时误删正文引用前缀，退出 1。限定为 13 行元数据后退出 0，r1 spec、tasks 摘要均匹配原 QA。两版各 73 处本地链接，`rg` 定向查到 10 处 Markdown 入链，路径及锚点均有效。旧锚点保留，§2.2 与 §4 提示后至文末逐字不变。每版两张 Mermaid 图的围栏、引号、括号、子图闭合和总图 C# 分组通过静态检查，未渲染。
- AC07 按治理、架构和交付边界静态复核。新增正文和 r2 角色增量筛查本机路径、URL、邮箱、IPv4、密钥及凭据赋值无命中，人工复核所列端口与任务事实。未重扫全仓，沿用 r1 隐私和候选依赖风险。仅写本文件。未联网、操作 GitHub、写 Git、运行产品或探测服务，未打包或部署。目标环境未改，当前可用性未验。

**临时资源。** r2 无临时资源。r1 的 `.local/ARCH-REL-004/dev/` 脱敏复核材料和协调者计时资料沿用原台账，终验且无依赖后由协调者清退。

## r1 原始独立验证记录

Task ID: ARCH-REL-004
Revision: r1
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 第一阶段双语文档与本地审查通过独立静态 QA，交 Human Owner 终验。暂缓整树推送。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root

# 第一阶段独立静态验证

**AC01–05 通过。** [r1 批准范围](spec.md)要求识别风险、列出限制和候选依赖。本次复算支持 [Development 交接](tasks.md)的结论。411 份当前跟踪文本含本机用户目录前缀，历史也有同类风险。未确认相关内容可公开。源码选择、提交或发布均无放行结论。

## 对象和环境

- 全新上下文独立复核，上海时间 2026-12-24 00:42–00:46，正式工作树，Darwin arm64，Git 2.50.1，Python 3.9.6。只读 Git 查询统一使用 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。未执行 Development 脚本。以下 Python 检查使用 `python3 -B -` 内存程序，无项目依赖变更。
- 本地 main，HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，v1.0.0 对象 `cf93268d4fea927fc27d463e75467c1eff9692fc`，指向 `b6c36a8c7eb7bb229f6bc7798d74e08a97e288ac`。spec 和 tasks 的 SHA-256 依次为 `1678af30dc2e4a0ee528d5835bd70091546aeb1fe91bfb70db648065f91ad9ce` 与 `746b5597057bdfb93f67e9361f6af5077f7cc5cdce7e3c2828b81da64ddfc464`。
- 证据范围为交接时的 164 项及单列的 tasks，QA 前 92 项未暂存、73 项未跟踪，本记录再新增 1 项。协调者后续机械登记和其他新变动需按实际快照复核。

## 验收与命令

**AC01 通过。** `git rev-parse HEAD v1.0.0 'v1.0.0^{}'`、`git symbolic-ref --short HEAD`、`git merge-base --is-ancestor v1.0.0 HEAD`、`git rev-list --reverse v1.0.0..HEAD`、`git rev-list --count --merges v1.0.0..HEAD`、`git diff --no-renames --name-only -z v1.0.0..HEAD` 与同范围 `--name-status` 均退出 0。41 个提交无合并，四段边界相接，净增 4,852、改 18、删 577，合计 5,447 路径。按首层目录复算与 tasks 第 2 节一致。

`git status --porcelain=v1 -z -uall`、`git ls-files -s -z`、`git diff --cached --quiet` 和逐路径比对均退出 0。索引 4,893 项均为普通模式，无暂存、冲突、删除、重命名或类型变化。初始 86+72 至 92+72 的新增路径是六份原先干净的文档。对照 first、delivery 与 changed 脱敏摘要，16 份变化均在允许的八个双语对内。仅根 PLAN 及 plans/README 双语行发生交接后漂移。按协调者提供的交接前状态、末列说明和链接占位只在内存还原本任务一行，四个文件摘要全部匹配。其余公开文本无摘要漂移。清单每个 XY、摘要前缀、分类线索和组数均匹配，按完整摘要重算得到 `f157e0d9ef99d4d4ed0a4c63fcbe8ed6c82c665c94b3db2a485433e4a8119435`。

**AC02 通过。** 用 `git show HEAD:<文档>` 与内存逐字节比对，退出 0。两种语言的 1.0.0 节至文件末尾均与 HEAD 相同。对照区间树、前后端装配、AW 工程、采集合同与独立交付入口，未发布部分保留旧路径升级、会话及单次写入、v2 默认与 v3 条件、静态更新等影响。C# 构建入口、统一运维和 SMA 工作流标为未选候选，失败与待验项均可见。未发现指定新版本、承诺 Windows 可用或宣称已有公开资产。

**AC03 通过。** 逐段比对上述八对文档及关联模板、源码和角色记录。内存解析与 `git diff --no-ext-diff --no-textconv --check` 均退出 0。16 份文档 904 个本地引用，扩大到 34 份允许文档与 tasks 后为 1,576 个，比交接多两处任务目录到 tasks 的链接，未发现失效路径、锚点或新增空白错误。另核 spec 的 7 处引用，其中第 13 行指向本机治理工作流软链，未作为仓内可移植链接计通过。该引用早于 Development，后续选择任务记录时需核对接收环境。

- 两前端 Vite、环境变量引用、Nginx、IIS 与两套 standalone Compose 支持文档中的默认入口、重建条件、只读挂载、代理及深链说明。Python Dockerfile 含应用与 Alembic。模块文件按需挂载，旧镜像仍要单独核验。PW-003 r2 仅 AC01，PW-005 r3 A+B 和 PW-006 r2 A+B 的 Mac 记录有各自范围，保留后者替代材料限制。
- 对照 C# 启动分流、统一运维脚本及 BE-017、020、021、025 记录，区分 Windows x64 交叉验包、本机只读、Linux ARM64 隔离演练。PW-006 r3 C 两组仍缺 PowerShell、镜像和配套清单，JS Daily 与 TS ReadOnly 不得推定已跑通。BE-028 r6 QA2 仍因 PW145、PW146 缺参与配置缺失时的错误次序差异失败。
- 五份 Tauri 配置中仅 DS 未启用打包。核对 CU 依赖、Snap7、DS 的 macOS ARM64 限制、Field Flow Rust 的 Unix 依赖及其他运行时边界。REL-002 覆盖设计，REL-003 A 仅本地工作流与合成验证。SMA 手动入口只上传试包，8 处 Action 引用使用版本标签，托管前仍需复核固定方式、输入、日志和产物。未触发工作流。

**AC04 通过。** 独立按路径、类型和大小分类，按相邻树差异重建来源。使用 `git ls-tree -rlz <ref>`、`git cat-file --batch`、`git log -1 --format=%B <commit>` 及内存程序，均退出 0。只提取交接扫描器的六类正则常量，逐一重算允许的文本对象、工作树文本与提交说明的命中行号，对照脱敏统计无差异。相同规则可复算，识别能力仍受规则限制。

- 当前交接树 4,465 份文本，索引及 HEAD 4,393 份、4,188 个文本对象。各跳过二进制 224、输出形态 275、受限 1。变化事件 10,139 个文本版本，跳过输出 407、二进制 277、受限 2、非普通模式 2、排除目录 1。另有 2,859 次删除。含 HEAD 共核 8,118 个不同文本对象，其中 3,930 个仅在历史文本集中，712 个曾经历路径删除且不再属于 HEAD 文本集。41 条提交说明均未命中。tasks 仅命中语境类。
- 当前 411 份完整用户目录前缀命中均为未改动跟踪文本，AW 246、根 plans 148、PW 16、docs 1。历史独有对象中另有 97 个同类命中。仅改当前文件不能处置历史。请 Owner 决定公开材料与内部证据分离及历史处理方式。
- 复核 URL 的模板与字面量分组，当前 5+10、历史独有 10+12。抽核测试、配置示例、补丁、变量引用与模拟身份。待审 164 项无密钥特征或凭据 URL 命中，仍有 24 个赋值、11 个地址、6 个身份及 32 个语境线索文件，类别可重叠。来源、示例用途、演示值、内网地址、受限夹具及图像授权仍待维护人确认。未核验任何凭据有效性。
- 六个合成路径用 `git check-ignore -q` 分别检查，临时根、后端环境、两端选择器和前端构建目录均退出 0，Windows 运维目录的模拟运行配置退出 1。该目录不能依赖忽略规则保护私有文件。不覆盖未扫描项、基线前历史、仅在基线存在而后删除的版本、其他分支、远端或编码混淆。无零泄露保证。

**AC05 通过。** 写前后摘要、实际差异块和交接记录支持已整合结论。QA 只新增本文件。无实现返工项。本轮未改 Git、联网、运行产品、打包、部署或探测现有服务，未触碰私有配置及并行环境。静态证据不证明目标机当前可用。

## Acceptance Audit

| 对象 | 结论与下一步 |
| --- | --- |
| 第一阶段 | 独立 QA 通过，Human Owner 终验待定 |
| 源码候选 | 暂缓整树。D、R、S 仅供拆分复审，S 的工作流、两脚本、说明和角色记录应成组。根及 PW 导航另依赖未跟踪的 W、C、Z 等目标，M、I 不可整份带入。B、F、N、Z、C、W、P 维持暂缓。选择前按实际树复核依赖、混合段落和隐私处置 |
| 另批事项 | 任何清史、轮换、删除、源码及忽略规则变更、Git 写入、托管试包、实机、现场、Tag 和发布均未授权。其他任务的失败和阻塞仍由各任务处理 |

**临时资源。** QA 无临时资源。Development 脱敏复核材料保留于 `.local/ARCH-REL-004/dev/`，计时资料由协调者管理。终验并确认无依赖后由协调者按台账定向清退。

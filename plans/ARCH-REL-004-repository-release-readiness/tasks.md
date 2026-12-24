Task ID: ARCH-REL-004
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r2 正式工作树交 fresh-context Verification 复核 AC06–07。r1 记录逐字保留在下方。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root

## r2 QA1 后重新交接 · F-R2-01

2026-12-24 08:27 上海时间，同一正式工作树，未提交。保留 QA1 的 AC06 失败及 AC07 通过记录。上次将 POST 目标误写为计划，并遗漏单独归档的同样本手测。仅修正两版第 13 行。按 SMA-001 r3 checklist 第 121–145 行，专用 dev 中 GET 后 POST 实绩 upsert，后端通过 planSync 同步同号计划。另列有限同样本手测，不外推长稳或现场。

DEV 自检用 sed、python3 -B（均 0）对照原文、核实两版仅第 13 行变化及新增本地链接目标与 owner-acceptance-r3 标题。原摘要见下表。新 SHA-256 为 ROADMAP.md `2ba9258cb3c83e4003b9933247e67797f701f58ed81b58cec707a951840e128e`、ROADMAP.zh-CN.md `c22b548dc3e0f5e7081fd5fb50ac255535b2d9b280b70814e5dfb0ccb0799d08`。交全新上下文仅复核 F-R2-01 与链接。其余边界沿用，未执行产品测试，无新增临时资源。

# r2 双语路线图增量交接

上海时间 2026-12-24 08:21–08:23。正式工作树 HEAD 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，未提交。仅两份 ROADMAP 及本文件。写前路线图与 HEAD 一致，写入时核对原摘要。SHA-256 如下。

| 文件 | 前 | 后 |
| --- | --- | --- |
| ROADMAP.md | df9e30d3234d14e57443b6c594630346011619cccd0e8543d7bd01fbe45ff02b | ef04bd9dee210a0cc323279b043fea7895a0ae50ca4e47da9ba9c6370a7bd7d2 |
| ROADMAP.zh-CN.md | 4f85cdaa2e77449f536844684485a862005a810030089876db4bbdb55f366834 | a452593b6b49d31625fec994ce4dca1090cd58e92d7bc54982a66b8d8abbab18 |
| tasks.md | 746b5597057bdfb93f67e9361f6af5077f7cc5cdce7e3c2828b81da64ddfc464 | 本节后完整原文件，不自引 |

## r2 DEV 自检

- AC06 对照根 README、PLAN、CHANGELOG、PW 部署入口及多平台设计，回查各任务 checklist。BE-020 r5、025 r8 和 028 r6 分清原生只读、本机接通及 QA2 失败。总图把 C# 移至有限验证组。BE-017 r2 A、021 r3 A+B、PW-003 r2 AC01、005 r3 A+B、006 r2 A+B 及 r3 C 分开表述。REL-002 设计、003 A 已验收，006 r1 按 spec 仅 A 本地获批，并行实施状态不作验收依据。
- AW 根据 DAA-010 末尾 r8 受控终验、SMA-001 r3、012 r1、FF-006 r1 QA2 与 FF-007 r1 草案分项说明。仅更新 §§4–9 共同提示，保留后续旧提案。分项测试不外推同样本、长稳、实机或生产。
- AC07 使用 GIT_OPTIONAL_LOCKS=0、GIT_NO_LAZY_FETCH=1。git rev-parse HEAD、git status --short -- ROADMAP* plans/ARCH-REL-004*、shasum -a 256、git diff --stat 和 git diff --check 限定路线图均成功（0）。两版各增 17 删 11。spec 与 checklist 写前后摘要保持不变，未发现本次写入段冲突，其他任务及索引独立推进。
- python3 -B 内存脚本首次输入编码错误（1，未写入），转义后执行成功（0）。再用 python3 -B 读取 git show HEAD 原文与现文（0），逐版检查 73 处链接、原有标题及显式锚点、2 张 Mermaid 图的子图与括号配对，逐字比较 §2.2 和 §4 提示后正文。rg 检索入链共 10 处，目标为两版总图、快照及 aiw-start，均保留。未渲染。git diff -U0 新增行经 grep -Ec 筛查本机路径、URL、密钥标记及 IPv4（0 命中，grep 1），人工复核新增正文及交接记录，仅公开端口和任务事实。
- 沿用 r1 暂缓整树推送建议和既有风险。未重扫全仓，未访问网络、GitHub 或运行服务，未执行 Git 写操作、打包、数据库、Docker、实机或部署。目标环境不变。交独立 Verification 仅查 r2 增量，仍待 Owner 终验。
- r2 Development 无临时资源。r1 留存和协调者计时资源沿用原归属及清退条件。

## r1 原始交接记录

Task ID: ARCH-REL-004
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r1 正式工作树已整合，交全新上下文 Verification 复核 AC01–05。历史隐私风险、候选依赖与实测缺项保留。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root

# 第一阶段本地审查记录

**建议暂缓整树推送。** 已提交文本含与本机用户目录一致的绝对路径。待提交内容还混有未通过或未完成验证的候选。应由 Owner 确定历史隐私处置方式，相关任务确认可拆分的源码组合后，再以届时的快照核对。这里未定版本、未选正式资产、未更改任何 Git 状态或运行环境。

## 1. 范围和快照

[获批 r1](spec.md)。上海时间 2026-12-24，本地 main，HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。v1.0.0 对象 `cf93268d4fea927fc27d463e75467c1eff9692fc`，解引用 `b6c36a8c7eb7bb229f6bc7798d74e08a97e288ac`。所有 Git 查询均设置 GIT_NO_LAZY_FETCH=1、GIT_OPTIONAL_LOCKS=0，未获取远端信息。

- 00:34 开始 86 个未暂存、72 个未跟踪（含本任务 spec），00:36:03 建立逐文件写前对照。协调者已在四个原有脏文档登记本任务。索引 4,893 个条目，与 HEAD 一致。无暂存、冲突、删除、重命名、类型变化或链接。未跟踪路径按文件展开。
- 00:39:27 交付内容快照 92 个未暂存、72 个未跟踪，共 164 个，另列本记录新增后为 92 + 73 = 165。无其他状态。相对拟稿前的 157 项，增加 spec、六份原先干净的文档和本记录。独立 QA 的 checklist 与后续索引状态尚未计入。自身记录不递归纳入摘要。
- 独立比对逐路径状态和公开文本摘要，16 份文档变化，其他同口径内容不变。共享文档在写前复读并核对原摘要，按段落修改，写后逐一核对。协调者后续机械状态变化只复核根 PLAN、plans/README 的 REL-004 行，其他漂移需重核其依赖。未在已有工作树上作回退实验。

## 2. 未发布变化依据与写入范围

按 `git rev-list --reverse v1.0.0..HEAD` 顺序分段，端点均含，区间共 41 个提交、无合并。对照各提交树与首尾净差异，旧路径删除与新路径增加按一次迁移说明，阶段性候选及撤回版本不重复列为功能。禁用重命名推断时新增 4,852、修改 18、删除 577，合计 5,447 个路径。AW 2,355、PW 1,662、根 plans 647、contracts 168，旧 backend、control-agent、tools、frontend-js 共 572，余为文档和根配置等。变更日志只列影响使用者的净变化。

| 区间或候选 | 可核查依据及影响 |
| --- | --- |
| d85604a 至 8030dbb | 起点版本证据、前端装配和容器入口演进。对照根 README、FE-001 和当前 manifest。旧 Docker 开发入口不能直接当成独立交付。 |
| 0465f45 至 2b4c529 | AW 采集、映射、Field Flow 工程及公共合同、文档变动。按最终项目位置解释，沿用 FFS 应用标识。 |
| ea58690 至 91e0fd6 | 三界布局、PW 前后端和 UI、AW 共享依赖。根 README 与各 World 目录对应。旧操作脚本需更新路径。AIW 仍按规划看待。 |
| 6049b81 至 fb54985 | PLC 导入、采集与 PW 业务、前端和部署变化。核对 PLC-003/004、采集指南、plc_facts/api/v2.py 中 v3 路径、contracts/pw-api-index、2dd517d 与 1701865 的 standalone。BE-028 r6 QA1 已有历史，当前 QA2 失败不能据此推断某个旧二进制也失败。 |
| 当前工作树 | S、Z、C、N、W 组是候选，D、M 文档写明条件，F 组的失败与 W 组缺项保持可见。无托管打包、Release 或现场升级事实。 |

**Development 写入 8 对文档。** 各基名分别含 .md 与 .zh-CN.md。根 CHANGELOG 插入未发布且保留 1.0.0 原文。根 README 在标题下增加导航，修订 PW 默认入口、C# 模式和验证边界。根 PLAN 只改 PW 默认入口段。docs/README 只改多平台行，docs/multiplatform-build-and-delivery 只改开头、PW 行及试点后续条件。platform-world/README 修正默认与原生入口和 API 状态，platform-world/PLAN 更新开头两个摘要段，platform-world/deployment/README 更新组合表、统一入口限制并对齐英文标题位置。根 PLAN 和 plans/README 的 REL-004 索引行另归协调者。其余已存在的修改均未归入本次实现。

### 入口核对

- JS 和 TS 构建目录内容进入 wwwroot，容器只读挂到 /usr/share/nginx/html/current，原生 Nginx 或 IIS 使用站点目录。换资源保留旧哈希文件，最后换首页，通常无需重启。核对 SPA 深链、代理、角色和登录。构建时 API、角色权限、排班、Mock、演示开关等随源码和依赖变化重建。生产演示入口受构建条件控制。核对各 frontend 的 Vite 配置、Nginx、独立 Compose 和[部署说明](../../platform-world/deployment/README.zh-CN.md)。PW-003 r2 仅 AC01。Linux 原生、Windows Server 原生 Nginx/IIS、现场并未在本任务验证。
- Python Dockerfile 带应用和迁移文件，按不同命令承担业务或一次性维护，未确认独立 EXE。外置 MySQL 只经批准的 Python Alembic 改结构，C# 不补表。PW-005、006 按各自 Mac 快照划界。部署文档及 python-typescript-operations 区分只读挂载、启用条件和旧镜像限制，未推广为任意镜像可用。PW-006 r2 的 uv 替代材料不能证明原 GHCR 镜像。手动首装、独立交付、独占新实例运维各有入口。
- BE-017 r2 A 为 JS 与 C# Windows x64 自包含交叉构建和验包。BE-020 r5、BE-025 r8 是本机只读入口和接通证据。Program.cs 区分本机、共享、外部配置。BE-021 r3 A+B 是 Linux ARM64 Docker 隔离演练。PW-006 r3 C JS Daily 和 TS ReadOnly 缺可执行 pwsh、应用与维护镜像及配套清单。BE-028 r6 QA2 在 PW145、146 缺参且无配置时错误次序不同，完整一致性不成立。各入口不互相替代。
- AW 五份 Tauri 配置中 SMA、DAA、FFS、CU 启用打包，DS 关闭且原生构建依赖 macOS ARM64。DAA、FFS 需复核 Snap7，四应用依赖 CU，CU 工作台单列。Field Flow Rust 有 Unix 依赖，Python、C# 是分别维护的源码，C++ 属规划。REL-002 是设计。REL-003 A 的 workflow_dispatch 和配套脚本目标为 Windows x64 NSIS、macOS ARM64 DMG、Linux x64 DEB，仅上传试包。contents 只读，执行前须复核 Action 固定、输入、日志与产物，未发现直接依赖秘密输出的步骤。托管、安装、签名、Tag 自动流程和公开发布均不得推断。

## 3. 隐私与产物审查

对本地各提交用 git ls-tree -rlz 与前一树按路径、对象、模式比对，末次再含完整 HEAD。候选仅按不跟随链接的普通文本处理，git cat-file --batch 读取允许的对象，以对象 ID 去重。提交说明单独取 %B。工作树按 git ls-files -s -z 并入 git status --porcelain=v1 -z -uall，逐路径重读，索引无暂存，等于 HEAD。先按目录、后缀、类型、3,000,000 字节上限筛除，再核 NUL、UTF-8。遇日志、运行输出、真实配置形态、数据库和二进制只分类，未查忽略目录、未打开私有配置或试用任何凭据。

| 范围 | 已检查 | 未打开或不适用 |
| --- | --- | --- |
| 交付工作树，不含本记录 | 4,465 份文本，含全部 164 待审项 | 224 个图像/图标等二进制、275 个输出或日志形态、1 个环境文件形态 |
| 索引和 HEAD | 4,393 份文本，4,188 个不同文本对象 | 同上 500 项。索引不重复统计 |
| 41 个提交的变化事件 | 10,139 个文本版本事件，连同 HEAD 共 8,118 个不同文本对象，其中 3,930 个已不在 HEAD 文本集。41 条提交说明单独扫描 | 407 次输出、277 次二进制、2 次受限、2 次非普通模式、1 次排除目录。另有 2,859 次路径删除，旧版如在区间引入，已在出现时检查 |
| 方法边界 | 无缺失对象、超限或未知编码项。按路径保留历史首次出现提交及命中行号，不输出内容 | 不含 v1.0.0 之前的历史、仅在基线存在且随后删除的旧内容、其他分支和远端。未作任意格式私钥、编码混淆或自然语言身份的穷举识别 |

输出形态含证据中的 stdout、stderr、trx、jsonl、日志样式文本等。普通公开任务记录、补丁、文本示例与夹具已纳入。DAA 和共享 TIA 的 5 个数据库同后缀文件由 Rust 导入用例明确引用为 PLC 数据块文本，按公开夹具检查。另一个环境后缀夹具仅登记存在，需确认公开性。图标和界面截图须核来源、授权及画面隐私。保留原位，不据后缀判定泄露。合成 git check-ignore 探针中任务临时根、后端环境文件、两份本机选择器和前端 dist 已忽略。Windows 运维源码目录下假设的运行 JSON 路径未命中忽略规则，不能用作私有文件落点，此处未发现该实际文件。私有材料置仓外。

### 规则和分级

逐类统计命中路径或对象数量，同一项可重复归类。表中 personal 同时覆盖用户目录、邮件和手机号形态。host 对四段地址剔除回环、全零、常用文档保留段和非法取值。literal 以口令、secret、token、API key 等名称后赋值为线索。data 检查客户、公司、真实样本、数据库、PLC、调试及工作流环境输出关键词。key 覆盖常见 PEM 私钥头、令牌前缀和 JWT 形态。url 检查含用户和口令段的 URI。无结果只表示规则未命中。

| 范围 | key | url | literal | host | personal | data |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 工作树文本 | 0 | 10 | 280 | 20 | 475 | 315 |
| 其中待审 164 项 | 0 | 0 | 24 | 11 | 6 | 32 |
| HEAD 去重对象 | 0 | 10 | 259 | 13 | 469 | 304 |
| 只在历史文本集的对象 | 0 | 14 | 372 | 12 | 126 | 397 |
| 提交说明 | 0 | 0 | 0 | 0 | 0 | 0 |

- **高优先级隐私风险，暂缓整树。** 当前文本与本机主目录完整前缀逐字匹配 411 份（AW 246、根 plans 148、PW 16、docs 1），均为未改动跟踪文件。示例位置为 AW 的 CU-004 验证记录第 53 行一带及根任务证据。历史亦有目录形态，如 ac316eba 的早期多项目文档。后续先分公开材料和内部证据，获批后再替换或处理历史。新提交仅改当前文档不能消除旧对象，不可推断远端是否已有相同内容。
- **中优先级，复核后再选。** 当前 15 处 URL 中 5 处属拼接或模板，10 处见测试、配置样例和补丁。历史独有 22 处按同一规则分为 10 和 12。literal 含变量引用、参数及占位。JS/TS 登录页预填位于演示条件分支，历史补丁仍可见，不可用于真实身份。当前待审没有 URL 命中。不能据示例名称宣称均为虚构。后端测试、旧补丁、演示值与内网范例的来源由对应维护人确认，未决前保留风险。
- **中优先级，地址及身份。** 11 个待审 host 命中来自 C#、运维示例、隔离网段及对应测试证据，未识别为已证实的现场地址。另需核 DAA 目录校验、DS 协议测试和 DS-002 规格中的地址形态。邮箱形态包含图标倍率和依赖名，手机号形态见认证测试与 Mock。6 项待审 personal 主要为路由或路径示例，未匹配本机完整目录。data 命中包含安全说明和代码字段，未确认真实客户样本。未证明无隐私风险。
- **禁止直接纳入**任何私有配置、真实输入、密钥、日志、临时产物、备份和本次扫描资料。未扫描部分须依来源和用途另行核实。需要轮换、清史、改忽略规则、移除既有文件或改源码时另批。本次没有实施。

## 4. 逐文件候选

建议仅用于后续拆分评审，组内路径共用以下归属、必要性、依赖、风险与处置。无确认归属或混合修改一律暂缓。当前非忽略待审路径中没有可仅凭名称断定须永久排除的文件。候选获选仍须解除第 3 节全局风险。

| 组 | 数量 | 建议与理由 |
| --- | ---: | --- |
| D | 7 | 建议纳入 REL-004 独立文档与规格，配对检查 CHANGELOG 和交付导航，S 组若不选须同步去掉候选链接 |
| M | 10 | 混合文档整份暂缓。仅第 2 节列出的 REL-004 段落建议纳入，原有变动待其工作流确认，依赖 N、C、Z、W、F、S 对应目标 |
| S | 10 | 建议将 REL-003 A 工作流、两个脚本、SMA 双语说明及三份记录一同纳入候选。缺一会失去入口或复算，禁止据此直接执行 |
| R | 2 | 建议纳入 REL-002 与 PW-003 终验记录，保留限定，不扩大到真实打包 |
| I | 5 | 共用索引和代码索引，除本任务机械行外暂缓。其他混合记录逐项随所指文件选择，不留下断链 |
| F | 33 | BE-028 有关的路由、合同、验证、分页及测试暂缓。错误次序未通过，需确认与 N、B 的交叉依赖。未证明每一处修改导致失败 |
| B | 20 | C# 主入口、运行配置、持久化和索引涉及 BE-017、020、021、025、028 多方。拒绝单拆 Program、公共接口、测试或项目文件。逐块归属未决，暂缓 |
| N | 26 | BE-020/025 本机启动、只读限制及 JS 选择器，保留源码示例和测试作为成组候选。待 B 可拆分、读取列清单来源和依赖复核前暂缓 |
| Z | 10 | BE-017 Windows 脚本、锁、宿主、运行示例和证据暂缓。依赖 B、JS、同批资源，旧 ZIP 与当前源码不能互证 |
| C | 13 | BE-021 容器、代理、模板及测试暂缓。依赖 B 和部署配置，需确认示例网络及镜像对应版本 |
| W | 20 | PW-006 入口、脚本、Compose、测试与三份任务记录混合 r2、r3。Python 已验范围保留，C# 实测未完成，不能拆出共享脚本直接交付 |
| P | 8 | Python、TS、部署及运维说明涉及 PW-005/006 与交叉引用。与 W、N 的导航及私有配置要求未确认独立性，暂缓 |

XY 中 · 表示空格，?? 为未跟踪。摘要为原始字节 SHA-256 前 16 位，箭头前为已存在的工作树内容。按路径 Unicode 字典序，逐行取路径、一个 ASCII 空格、完整小写 SHA-256、LF，UTF-8 串接后 SHA-256 为 `f157e0d9ef99d4d4ed0a4c63fcbe8ed6c82c665c94b3db2a485433e4a8119435`。表内标志是筛选线索，非确证。原有与新增文件分组不代替实际 Git 选择。

| XY | 组 | 仓根相对路径 | 摘要 | 线索 |
| --- | --- | --- | --- | --- |
| ?? | S | `.github/scripts/sma-artifacts.mjs` | d2e0909ff9151e21 | — |
| ?? | S | `.github/scripts/sma-artifacts.test.mjs` | 728cb524a05357fe | — |
| ?? | S | `.github/workflows/sma-manual-build.yml` | 8770865ba83a4666 | — |
| ·M | D | `CHANGELOG.md` | 9193160c6effeddc → 65cd776da5d00943 | — |
| ·M | D | `CHANGELOG.zh-CN.md` | c6eba55e890d3eb0 → 9dde79e3ec5eb429 | — |
| ·M | I | `CODE_INDEX.md` | 6d9deed944de2378 | — |
| ·M | M | `PLAN.md` | 60533c3009c7a927 → 400b3b3c000058d0 | — |
| ·M | M | `PLAN.zh-CN.md` | d90e362780c5499f → 2a610902f157203e | data |
| ·M | M | `README.md` | 348248765ead839d → 94adbc9a2065d729 | — |
| ·M | M | `README.zh-CN.md` | a4fdf7f347254549 → 50beeaa468a07389 | data |
| ?? | S | `automation-world/semantic-mapping-agent/BUILD.md` | bf6a96bb5962a22d | — |
| ?? | S | `automation-world/semantic-mapping-agent/BUILD.zh-CN.md` | b8401f870e8cdaba | — |
| ·M | S | `automation-world/semantic-mapping-agent/README.md` | f27064693e756a8f | — |
| ·M | S | `automation-world/semantic-mapping-agent/README.zh-CN.md` | 049f00a9cbd29575 | — |
| ·M | D | `docs/README.md` | 54a690463b3a2f22 → a2f6e5b3c115eaef | — |
| ·M | D | `docs/README.zh-CN.md` | f1aeaa2010433568 → a3b106149822e079 | — |
| ·M | D | `docs/multiplatform-build-and-delivery.md` | 95ba79e48bc749cf → 24f0b65e756622cf | — |
| ·M | D | `docs/multiplatform-build-and-delivery.zh-CN.md` | b31479a4c2e68cec → 20f90b02a2ea129c | — |
| ·M | R | `plans/ARCH-REL-002-multiplatform-build-and-delivery/checklist.md` | d0375c4d8e4de8e9 | — |
| ?? | S | `plans/ARCH-REL-003-sma-manual-build-pilot/checklist.md` | 1300a55fa91dc3e5 | — |
| ?? | S | `plans/ARCH-REL-003-sma-manual-build-pilot/spec.md` | 3a6bbb3038559027 | data |
| ?? | S | `plans/ARCH-REL-003-sma-manual-build-pilot/tasks.md` | 1a5cdd51d20b80b6 | — |
| ?? | D | `plans/ARCH-REL-004-repository-release-readiness/spec.md` | 1678af30dc2e4a0e | data |
| ·M | I | `plans/README.md` | dce5119292faf282 | — |
| ·M | I | `plans/README.zh-CN.md` | caf396475514b907 | — |
| ·M | M | `platform-world/PLAN.md` | 7730ad3b3b6ddae2 → a7a7587b5ad86e40 | — |
| ·M | M | `platform-world/PLAN.zh-CN.md` | ee2b3c324428fd8b → 2197bca622d67aa5 | — |
| ·M | M | `platform-world/README.md` | b01e391d857a32f3 → bf085a9b9fb1f6d7 | — |
| ·M | M | `platform-world/README.zh-CN.md` | bf9a8d3345614f56 → 9bf3d45a17a533ed | — |
| ?? | C | `platform-world/backend-csharp/.dockerignore` | 19a7f412f7ffc876 | — |
| ·M | B | `platform-world/backend-csharp/.gitignore` | def860fdc84d9992 | — |
| ?? | N | `platform-world/backend-csharp/.local-business.json.example` | 7789b5c778cc1179 | — |
| ·M | B | `platform-world/backend-csharp/AIIS.Backend.Api.csproj` | c5e9b76895122f62 | — |
| ·M | B | `platform-world/backend-csharp/CODE_INDEX.md` | 292d416ec21dcfb0 | — |
| ?? | F | `platform-world/backend-csharp/Common/Errors/ApiInput.cs` | 173ac287684f58e1 | literal |
| ·M | B | `platform-world/backend-csharp/Common/Errors/AuthenticationBoundary.cs` | 75faeca30a8c77c0 | — |
| ?? | N | `platform-world/backend-csharp/Common/Errors/LocalBusinessBoundary.cs` | 5d2db58c57a4ff64 | personal |
| ·M | B | `platform-world/backend-csharp/Common/Errors/TaskFailure.cs` | 46fa096c52bec27f | — |
| ·M | B | `platform-world/backend-csharp/Configuration/ConfigurationSources.cs` | 3db5f9f9f1426041 | data |
| ?? | C | `platform-world/backend-csharp/Configuration/ContainerStartup.cs` | 3a5c2cee5ea0dcb5 | — |
| ?? | N | `platform-world/backend-csharp/Configuration/LocalBusinessInput.cs` | 29f27a9f2e199269 | — |
| ?? | N | `platform-world/backend-csharp/Configuration/LocalBusinessStartup.cs` | 08e6c49eeff6bc2f | data |
| ?? | N | `platform-world/backend-csharp/Configuration/LocalObservationCatalog.cs` | 692ff0e20f8c710e | — |
| ?? | N | `platform-world/backend-csharp/Configuration/LocalPrivateFile.cs` | 490b656d1dc1386b | — |
| ?? | N | `platform-world/backend-csharp/Configuration/LocalQuerySettings.cs` | 67d43e3c35bd164c | — |
| ?? | B | `platform-world/backend-csharp/Configuration/RuntimeStartup.cs` | d62d8441a892ac04 | — |
| ·M | B | `platform-world/backend-csharp/Configuration/SharedDevStartup.cs` | 13e41c7326d3c6f9 | data |
| ·M | B | `platform-world/backend-csharp/Configuration/TaskModules.cs` | 9d7762e8e54db31b | — |
| ?? | Z | `platform-world/backend-csharp/Configuration/WindowsWebHost.cs` | dfe82c5ab61f6485 | — |
| ?? | C | `platform-world/backend-csharp/Dockerfile` | 2274e1bf6dd7202f | — |
| ·M | B | `platform-world/backend-csharp/Infrastructure/Persistence/SharedDatabase.cs` | 4f95d96e762da0ac | literal |
| ·M | B | `platform-world/backend-csharp/Infrastructure/Persistence/SharedSchema.cs` | 40de1c5e43763dab | — |
| ·M | B | `platform-world/backend-csharp/PLAN.md` | 719323da76941bff | — |
| ·M | B | `platform-world/backend-csharp/PLAN.zh-CN.md` | fdcf974724b8e691 | — |
| ·M | B | `platform-world/backend-csharp/Program.cs` | 683f27754aa7f3f1 | — |
| ·M | B | `platform-world/backend-csharp/README.md` | 735e3a6eef97e7e2 | data,host |
| ·M | B | `platform-world/backend-csharp/README.zh-CN.md` | 33f3e0a063f6fb42 | data,host |
| ·M | F | `platform-world/backend-csharp/app/Acquisition/Endpoint.cs` | 5c0ce8007a296e68 | — |
| ·M | F | `platform-world/backend-csharp/app/ControlAgent/Gate.cs` | d1f0822da310129d | literal |
| ·M | F | `platform-world/backend-csharp/app/Energy/Endpoint.cs` | ab91aea3cab928bc | — |
| ·M | F | `platform-world/backend-csharp/app/Energy/Input.cs` | 99aa698dea6e717d | — |
| ·M | F | `platform-world/backend-csharp/app/Maintenance/Inputs.cs` | b2f70bc95e2f0117 | — |
| ·M | F | `platform-world/backend-csharp/app/Maintenance/RecordEndpoint.cs` | 53690b33309f7ecf | — |
| ·M | F | `platform-world/backend-csharp/app/Observation/Endpoints.cs` | 9ea9668197ff319c | — |
| ·M | F | `platform-world/backend-csharp/app/Observation/Profile.cs` | 49739f41e5c6e4ad | — |
| ·M | F | `platform-world/backend-csharp/app/Project/Contract.json` | 58a6ba386f261665 | — |
| ·M | F | `platform-world/backend-csharp/app/Project/DataEndpoints.cs` | 752eecb338dc2bed | — |
| ·M | F | `platform-world/backend-csharp/app/Project/ProjectData.cs` | f40125e06b6d7bb4 | — |
| ·M | F | `platform-world/backend-csharp/app/Quality/Endpoints.cs` | 5011891b810f9e4b | — |
| ·M | F | `platform-world/backend-csharp/app/Quality/Spc.cs` | 7a9e9e73014a29b4 | — |
| ·M | F | `platform-world/backend-csharp/app/Scheduling/SchedulingEndpoint.cs` | aa6525a3dc1083fd | — |
| ·M | F | `platform-world/backend-csharp/app/Scheduling/Validation.cs` | b07a826e53569d5c | — |
| ·M | F | `platform-world/backend-csharp/app/System/Contract.json` | b7e0582a3baac7c6 | — |
| ·M | F | `platform-world/backend-csharp/app/System/DataEndpoints.cs` | 98f2b3ccceda5b90 | — |
| ·M | F | `platform-world/backend-csharp/app/System/DictionaryData.cs` | 048b366ac2e1f23e | — |
| ·M | F | `platform-world/backend-csharp/app/User/Endpoints.cs` | c59c8abbc2c9b184 | — |
| ·M | F | `platform-world/backend-csharp/app/User/Management/DataEndpoints.cs` | a12ffbc1e9f302ad | personal |
| ·M | F | `platform-world/backend-csharp/app/User/Management/Endpoints.cs` | f71607cdb723068c | literal |
| ·M | F | `platform-world/backend-csharp/app/User/Management/FoundationEndpoint.cs` | adb571246d6d1b9d | — |
| ·M | F | `platform-world/backend-csharp/app/User/Management/FoundationInput.cs` | ee80ff0db0bb6486 | — |
| ?? | Z | `platform-world/backend-csharp/packages.win-x64.lock` | ce72e1dd7d782d52 | — |
| ·M | B | `platform-world/backend-csharp/plans/README.md` | e11b36895908532f | — |
| ·M | B | `platform-world/backend-csharp/plans/README.zh-CN.md` | ed762ce4a1af706e | — |
| ?? | N | `platform-world/backend-csharp/read-columns.txt` | 735bab1c491557fc | — |
| ?? | N | `platform-world/backend-csharp/scripts/local_business.py` | dd8b259d3ab5564e | — |
| ?? | N | `platform-world/backend-csharp/scripts/local_preflight.py` | 31e918d0a69762e2 | data |
| ?? | Z | `platform-world/backend-csharp/scripts/package-windows.ps1` | 0983decb2e4fb4b0 | — |
| ?? | F | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Auth/RequestValidationTests.cs` | baf78463e9c9ebba | — |
| ·M | B | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Auth/SessionTests.cs` | fd27c634c525a04d | literal |
| ?? | C | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/ContainerStartupTests.cs` | cdd9f2baba3fe915 | — |
| ?? | N | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessInputTests.cs` | 2fa873af0b284480 | literal |
| ?? | N | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessStartupTests.cs` | da888661b274d71f | — |
| ?? | N | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs` | a0e1dbe0afedde6e | literal |
| ?? | B | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/RuntimeStartupTests.cs` | bdd26990f3881049 | host,literal |
| ?? | Z | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/WindowsWebHostTests.cs` | 9a32fa6c76bbebe0 | — |
| ?? | F | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Energy/ParityInputRegressionTests.cs` | 639e71a7cdc9bc01 | — |
| ?? | F | `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Foundation/RepairFoundationValidationTests.cs` | 5fe94504ac1deca9 | — |
| ·M | P | `platform-world/backend-python/README.md` | 2761f1ec3fa2cb96 | data |
| ·M | P | `platform-world/backend-python/README.zh-CN.md` | 6b32d60506ce6d7e | data |
| ·M | F | `platform-world/backend-python/app/project/api/routes.py` | f04d9a744e548558 | — |
| ·M | F | `platform-world/backend-python/app/system/api/routes.py` | 97eb3bb67aa5ea2a | — |
| ?? | F | `platform-world/backend-python/tests/test_be028_negative_pagination.py` | 641483e7b75da124 | — |
| ·M | M | `platform-world/deployment/README.md` | 55be7f490f58b67f → dc37fd6e8a8d9a29 | data,literal |
| ·M | M | `platform-world/deployment/README.zh-CN.md` | 98e22ce286204f73 → fe8c40609d601d19 | data,literal |
| ?? | C | `platform-world/deployment/csharp-javascript/README.md` | bff3ea0d41af4b1b | — |
| ?? | C | `platform-world/deployment/csharp-javascript/README.zh-CN.md` | e68163bde660d8ec | — |
| ?? | C | `platform-world/deployment/csharp-javascript/docker-compose.dev.yml` | 890ebb9aa529b8dd | — |
| ?? | C | `platform-world/deployment/csharp-javascript/docker-compose.prod.yml` | 958d1c5e9f2b1114 | — |
| ?? | C | `platform-world/deployment/csharp-javascript/nginx.conf` | 655c7ccdd8aee1cf | — |
| ?? | C | `platform-world/deployment/csharp-javascript/runtime.example.json` | 93312d5c3bb67b25 | host,literal |
| ·M | P | `platform-world/deployment/python-typescript/README.md` | 2a8f1679851e1e0c | data,host,literal |
| ·M | P | `platform-world/deployment/python-typescript/README.zh-CN.md` | d3eac923c48be027 | data,host,literal |
| ?? | Z | `platform-world/deployment/windows-csharp.md` | f1f2792ce0d7453c | data |
| ?? | Z | `platform-world/deployment/windows-csharp.zh-CN.md` | cbc738d71e791e6a | — |
| ?? | Z | `platform-world/deployment/windows-csharp/runtime.example.json` | 90a2f98af3456973 | literal |
| ?? | W | `platform-world/deployment/windows/README.md` | aca23e59d04632ec | — |
| ?? | W | `platform-world/deployment/windows/README.zh-CN.md` | 6ba482bbbbaa81ec | — |
| ?? | W | `platform-world/deployment/windows/application.mjs` | 50ca2d63d366ad55 | literal |
| ?? | W | `platform-world/deployment/windows/application.yml` | 1316abc6d2379b27 | — |
| ?? | W | `platform-world/deployment/windows/backup.mjs` | 7bc041adbd7cd238 | — |
| ?? | W | `platform-world/deployment/windows/build.mjs` | 251986433f40d439 | — |
| ?? | W | `platform-world/deployment/windows/checks.test.mjs` | a212d7a8b5a2a424 | data,host |
| ?? | W | `platform-world/deployment/windows/common.mjs` | 47e9d0fc38dadbce | — |
| ?? | W | `platform-world/deployment/windows/csharp.mjs` | 6ec559c22216b6c1 | literal |
| ?? | W | `platform-world/deployment/windows/csharp.yml` | 1dfd146cf90f4687 | — |
| ?? | W | `platform-world/deployment/windows/database-tls.yml` | 6d6ebea0bc215848 | — |
| ?? | W | `platform-world/deployment/windows/database.mjs` | f37dc0f17409b192 | data,literal |
| ?? | W | `platform-world/deployment/windows/database.yml` | 751eeb55503b1681 | literal |
| ?? | W | `platform-world/deployment/windows/images.example.json` | 475d6281d5b5a353 | — |
| ?? | W | `platform-world/deployment/windows/operations.mjs` | fe54960e703f0244 | literal |
| ?? | W | `platform-world/deployment/windows/pw.ps1` | 0f8fcc7f024abd5c | — |
| ?? | W | `platform-world/deployment/windows/recover.mjs` | 1cd24946640ffa3c | data,literal |
| ·M | P | `platform-world/docs/python-typescript-operations.md` | 17d9fbd9b30429e7 | — |
| ·M | P | `platform-world/docs/python-typescript-operations.zh-CN.md` | bde05563ea1cf434 | — |
| ·M | N | `platform-world/frontend-javascript/.gitignore` | 6ac83ccb05723b87 | — |
| ?? | N | `platform-world/frontend-javascript/.local-business.json.example` | 81763e7a870bffb8 | — |
| ·M | N | `platform-world/frontend-javascript/README.md` | 47763597a40609cc | data |
| ·M | N | `platform-world/frontend-javascript/README.zh-CN.md` | a49f04289cb97da0 | data |
| ?? | N | `platform-world/frontend-javascript/scripts/local-business.mjs` | 6d86e96531655a01 | — |
| ?? | N | `platform-world/frontend-javascript/tests/local-business.test.mjs` | 2441972706d9c4bf | — |
| ·M | N | `platform-world/frontend-javascript/vite.config.js` | f81f53e3f0378668 | — |
| ·M | P | `platform-world/frontend-typescript/README.md` | 9d67efa82c59c3e0 | — |
| ·M | P | `platform-world/frontend-typescript/README.zh-CN.md` | 09201e1ddd76f49a | — |
| ?? | Z | `platform-world/plans/ARCH-BE-017-csharp-windows-delivery/checklist.md` | 6a57d15117a10196 | — |
| ·M | Z | `platform-world/plans/ARCH-BE-017-csharp-windows-delivery/spec.md` | 602096019a38e362 | data,literal |
| ?? | Z | `platform-world/plans/ARCH-BE-017-csharp-windows-delivery/tasks.md` | 3adec60d0a50b3f8 | — |
| ·M | N | `platform-world/plans/ARCH-BE-020-csharp-dotenv-startup/checklist.md` | 6152f8d5589a903d | data,literal |
| ·M | N | `platform-world/plans/ARCH-BE-020-csharp-dotenv-startup/spec.md` | 70e6a4e019da6831 | data,literal |
| ·M | N | `platform-world/plans/ARCH-BE-020-csharp-dotenv-startup/tasks.md` | 50fb1c3779ac6d54 | data,personal |
| ?? | C | `platform-world/plans/ARCH-BE-021-csharp-docker-delivery/checklist.md` | 1552516754f23242 | host |
| ·M | C | `platform-world/plans/ARCH-BE-021-csharp-docker-delivery/spec.md` | e560e62b6c9afbb4 | — |
| ?? | C | `platform-world/plans/ARCH-BE-021-csharp-docker-delivery/tasks.md` | 86d03567ded60a48 | host |
| ·M | N | `platform-world/plans/ARCH-BE-025-csharp-shared-dev-auth/checklist.md` | 7241815ef69bb7ce | data |
| ·M | N | `platform-world/plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md` | e95f1775961edfda | data |
| ·M | N | `platform-world/plans/ARCH-BE-025-csharp-shared-dev-auth/tasks.md` | 55f481998847e698 | data,personal |
| ·M | F | `platform-world/plans/ARCH-BE-028-csharp-full-api-parity/checklist.md` | 2db154f6033d26a6 | data,host,literal |
| ·M | F | `platform-world/plans/ARCH-BE-028-csharp-full-api-parity/spec.md` | f860d29c3f930eb7 | data |
| ·M | F | `platform-world/plans/ARCH-BE-028-csharp-full-api-parity/tasks.md` | 0ddd78a3544d61d6 | host,personal |
| ·M | R | `platform-world/plans/ARCH-PW-003-deployment-standards-and-standalone-delivery/checklist.md` | 64550b2e29511a80 | — |
| ?? | W | `platform-world/plans/ARCH-PW-006-windows-python-web-operations/checklist.md` | e00c54ae83b74dd9 | personal |
| ·M | W | `platform-world/plans/ARCH-PW-006-windows-python-web-operations/spec.md` | d363fd25a328c076 | data |
| ?? | W | `platform-world/plans/ARCH-PW-006-windows-python-web-operations/tasks.md` | 8a6fb46f546cf444 | — |
| ·M | I | `platform-world/plans/README.md` | ae03022b031dad68 | — |
| ·M | I | `platform-world/plans/README.zh-CN.md` | e114ef1a63c78a69 | — |

## 5. Development 自检与交接

2026-12-24 00:42 上海时间，正式工作树交接。下列命令从仓根执行，T 表示 `.local/ARCH-REL-004/dev`。辅助脚本独立于项目环境，未安装依赖。正文第 1–4 节和上表为持久证据。

| 实际检查 | 结果 |
| --- | --- |
| git rev-parse HEAD v1.0.0 'v1.0.0^{}'、git rev-parse --abbrev-ref HEAD、git rev-list --count --merges v1.0.0..HEAD、git diff --no-renames --name-status v1.0.0..HEAD | 均 0，见第 1、2 节。默认重命名检测有数量警告，改用明确的逐路径计数 |
| git status --porcelain -uall、git diff --cached --quiet、git ls-files -s、git check-ignore --stdin | 均 0。单独查询 Windows 运行配置模拟路径的 git check-ignore -q 为 1，代表未忽略 |
| python3 -B $T/audit.py start history | 初次宽正则过慢，终止本任务唯一对应的扫描进程，143。ps 查找受限，精确匹配命令后定向停止。该次未产出有效结论 |
| python3 -uB $T/scan.py first history2、python3 -uB $T/audit_final.py history3、python3 -uB $T/audit_final.py delivery | 均 0。收窄正则长度后，按来源复核并补计 src/bin、日志页面源码和 TIA 文本夹具。最后两项为正式统计 |
| python3 -B $T/triage.py delivery、python3 -B $T/refine.py 及本机目录前缀内存计数 | 均 0。仅报告分类，不保存原值、正文或个体身份。未联网确认有效性 |
| python3 -B $T/docs.py、python3 -B $T/changelog.py | 均 0。写前后内容校验，仅执行一次。辅助写入脚本不可作为复验命令 |
| python3 -B $T/report.py、python3 -B $T/verify.py、python3 -B $T/finish.py、git diff --check | 均 0。核实 164 项内容和第 2 节 16 个文件的变化，原 1.0.0 两种语言保持不变。变更文档 904 个本地链接与锚点，扩至授权范围 34 份文档及本记录共 1,574 处，未发现失效。新增记录另验行尾空白和脱敏，只有语境类命中 |

Verification 按 AC01–05 复算，使用交接时的工作树和本表，索引漂移见第 1 节。检查高优先级隐私、历史删除、未跟踪依赖和误报。未核准真实发布，未操作 GitHub、托管服务、Git 写、构建、部署、数据库或现有服务。未重跑产品 QA。

**临时资源。** 早期扫描已终止，其余临时进程自行结束。仅保留 `.local/ARCH-REL-004/dev/` 内脱敏辅助脚本、摘要、计数和表格至独立复核和 Owner 终验后，由协调者定向清退。计时目录另归协调者。没有分支、worktree、容器、卷或测试数据库。

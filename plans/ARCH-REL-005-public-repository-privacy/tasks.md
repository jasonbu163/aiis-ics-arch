Task ID: ARCH-REL-005
Revision: r4
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: [r4 D](spec.md) 仅交独立候选 Q 给 fresh-context Verification 轻量复核 AC10–12。总控尚未整合正式 main 或推送。历史记录保留。

# D 段 · 2026-12-24 14:47（上海时间）

**交接对象**　仓根 `.local/ARCH-REL-005/r4/candidate/` 的独立提交 Q `be48c241d2360e5a8f8a6f0832c078ae427fca29`，tree `4b68f70db4cd5ae0907d998e13cef30cfc0c9228`，唯一父级 P `c64ada5b934ca852019cbecf43d285ff47c8bdb0`。由总控按明确路径一次生成，使用已核实的仓库 Owner noreply 身份。候选干净。独立候选的 origin 指向本地 B2 仓，不作为外发地址。正式树唯一拉取及推送地址均为 https://github.com/jasonbu163/aiis-ics-arch.git ，仅允许总控核准目标后按规格一次快进 main。

## R10 / AC10 · 保全与分叉

冻结时 H `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e` 为 P 祖先。总控在上述 r4 目录的 before 下保存 files/ 原始 190 项及模式、files.json、original.index 和 status。105 项未暂存修改、85 项未跟踪，无暂存或删除。逐一复算字节无漂移。未读取私有配置或依赖忽略项。摘要如下。

```text
7bfb3eb99e4f10c00baaed8adcdef9accffdacf9d8ecbba0b7aabfde746c8b2f  before/files.json
7677e869e645522259da51e5a1f6ad975d0f01d2555a841c567adbb712021514  before/original.index
1e8b626b7ff8cd5d292a541fd47213e336c979d64b2c1db6bf6378e7697336da  before/status
db1adc8ab609a46081b2320c890869dacdf2a6c126eb61e672f20b30c5852eff  already.txt
d5a56016b7405a630a28efdcba5e3bbd8b740daed1c56f1da5d5a1ace1d3990a  include.txt
4f9ae2e01405bbb65495d3fc376073558ee6c85a4b509ee11bb2690312969323  exclude.txt
d96c302ee0e62456fcd2920da5d8cc943ce984ab768e720c94dc2fe9da37a05e  reasons.tsv
32bc8cc0d9942ebe2706de5098ee183665a955797b0270b643dfd5e4c507983d  actual-mixed.json
```

冻结后正式树出现本地链 H → `aae3238feb502995999275dd554610d112da41d0`（整批 190，含内部资料及旧入口）→ `92210e8da61ead000c96bd4a5f565c1f7a4520fd`（只改 REL-005、REL-006 的 spec）。两笔均不在 Q 祖先。总控整合前须按补充授权确认仅本地 backup/rel005-aae3238 精确指向第一笔，另完整保全后继及之后的并行修改、当前任务记录和全部待核原件。不得把这条链合入公开历史、推送备份分支、重写历史或以覆盖工作树消解冲突。未核实保全前禁止切换。

## R11 / AC11 · 增量边界

三份路径清单互斥覆盖 190 项。reasons.tsv 为初选分类，实际按 actual-mixed.json 及 Q 覆盖混合文件说明。

- **P 已含 32 项**。根忽略规则、26 个完整 C# 配套、5 个统一工具相同。反向核 P 的统一手动入口属于冻结集之外，Q 保持 .github/workflows 整棵子树不变。第 27 个 C# 配套 Acquisition/Endpoint.cs 保留 P 的两处管理员限制，新增 Common.Errors 引用、ValidateQuery 定义及调用、整数校验，ApiInput 同批。
- **本次公开 117 项**。73 改、44 新，共 67 个非 Markdown 文件与 50 份文档。均为 100644，102 项逐字节取冻结原件，15 份仅取公开段。含前后端校验及测试、开发选择器公开样例与工具、运维入口和双语指南。SMA 两个旁路工具仅依赖 Node 内建与彼此，不启用工作流。JS 的 Vite 配置和 local-business.mjs 配套，本地启动器嵌入的 JS 依赖在前端根解析。锁文件沿用 P。
- **混合 15 项**。CODE_INDEX 仅加 Windows 入口。根 PLAN 双语仅第 7 行，PW PLAN 双语仅第 3、7 行，内部索引沿用 P。根及 PW README 四份解除 BE-028 内部证据链接。双语统一打包指南区分现行手动入口与历史 B1/B2，解除 REL-006 私有引用。SMA BUILD 双语标旧试点仅本地，去不可用入口及 YAML 检查，保留独立 Node 检查和离线说明。Windows 运维 README 双语去掉私有验证记录链接。所有原件保留本地。
- **仅本地 41 项**。32 份任务三文件，8 份纯任务索引（根、PW、C# 的 plans/README 双语及 C# PLAN 双语），旧 SMA 独立工作流 1 项。通用结构沿用已有决定，既有个人路径保留历史。仅查增量和已知疑点，未见新个人路径、真实凭据或客户材料。命中为配置字段、示例、合成测试、运行时变量或校验逻辑，含 Windows C# 入口第 91 行的运行时变量。未试用凭据。不能推断历史资料没有其它风险，未授权第三方二进制分发。

## R12 / AC12 · DEV 自检与停点

仓根运行 python3 -IB / -B 内存核对（退出 0）。取 before/files.json 和 P 对账，复算 190 份摘要、互斥清单、候选 117 路径与 15 份实际混合文件，检查重叠差异、直接依赖、模式、链接和隐私类别。只读 Git 禁用可选锁与惰性取回。git rev-parse、git show -s、git remote get-url、git merge-base、git log、git rev-list、git diff-tree、git diff --name-only / --shortstat、git ls-tree、git status --porcelain=v1 -uall 均退出 0。Q 对 P 为 4922 增、423 删。总控反馈生成候选时 git diff --cached --check、增量链接、JSON 解析、Python compile 与 Node --check 对 mjs 均通过。未重跑产品或打包 QA。

目前只交付独立候选，原开发树尚未整合，未推送、未触发工作流。待独立复核后，由总控再次核准未漂移、保全、目标地址与远端 P，整合本地 main 后仅向 refs/heads/main 快进一次。异常或结果未知即停止并只读核实。推后检查两端完整 SHA、公开文件、保留项、维护线和标签，转 Owner 终验。B3 保持原授权的 P，不借用 Q 证据。

**临时资源**　保留 `.local/ARCH-REL-005/r4/` 全部恢复材料、清单和独立候选供复核与整合。未新增服务或构建资源。总控另管计时，终验后核实交付和证据再定向清退，保留本地备份分支及唯一可恢复成果。

## r3 C 原文归档

下方标记后至末尾含 r2、r1，SHA-256 为 `61bd3e81117b14cf1ef084567897b748c99b772ce7cac7a358984e4cc34bf91a`。
<!-- ARCH-REL-005-r3-original -->
Task ID: ARCH-REL-005
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 仅 [r3 C](spec.md) 决策清单交 fresh-context Verification 复核 AC07–09。A、B 已终验。未提交、未推送、未试包。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix

# C 段 · 首轮 main 候选

**八包尚不能试跑。** 本轮建议独立纳入规则 1 项，八包另有 32 项待核，排除 157 项。即使采用这 33 项，仍缺仅手动工作流及配套修订。仅规则可独立形成差异，推送仍待 Owner 决定。

## DEV7 · R7 / AC07 · 路径快照

2026-12-24（上海时间），正式工作树 `main`、HEAD、本地缓存 `origin/main` 均为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`（下称 H），左右差 0/0，暂存 0。远端未查询。[REL-004 第 4 节](../ARCH-REL-004-repository-release-readiness/tasks.md#4-逐文件候选) 的 164 个路径及 XY 全部保留，减 0，加 26。复用路径和组别，旧摘要不代表本次索引、文档或任务内容。下表每格为修改数 / 未跟踪数，分组互斥。

| 路径来源 | 纳入 | 待核 | 排除 |
| --- | --- | --- | --- |
| D7、M10、R2、I5 | 0/0 | 0/0 | 23/1 |
| S10 | 0/0 | 0/0 | 2/8 |
| F33 | 0/0 | 2/0 | 26/5 |
| B20 | 0/0 | 8/1 | 10/1 |
| N26 | 0/0 | 0/7 | 10/9 |
| Z10 | 0/0 | 0/6 | 1/3 |
| C13 | 0/0 | 0/3 | 1/9 |
| W20、P8 | 0/0 | 0/0 | 9/19 |
| 新增根 `.gitignore` | 1/0 | 0/0 | 0/0 |
| 新增 ROADMAP 双语、下附 B 段十份文档 | 0/0 | 0/0 | 12/0 |
| 新增统一打包 U5 | 0/0 | 0/5 | 0/0 |
| 新增根 plans 下 REL-004 的 tasks、checklist 和 REL-005、006 各自三份记录 | 0/0 | 0/0 | 0/8 |
| 共 105/85 | 1/0 | 10/22 | 94/63 |

复算时按路径取下节明确集合，其余取差集。混合路径只在待核计一次，未选段落保留 H。`git status --porcelain=v1 -uall | LC_ALL=C sort | shasum -a 256` 为 `616551853781aa80fe6a36cae239ca45e26e3609872295825fbd3b0d8e3ae41d`，覆盖路径及状态，不含文件内容。

- D 的 CHANGELOG、docs 导航和交付说明与 M 的根、PW、部署 README/PLAN 分开留存。ROADMAP 和 B 十份不搭车。B 改后十份 SHA-256 均与归档一致，只有边界内摘录可另提审，全文仍待接收依赖、地址、身份、夹具来源及许可确认。I 的索引和 R 的终验记录留内部。
- 根中文 README 所指 FE-001 spec、BE-028 checklist 在 H 但属内部材料。中文交付说明所指 REL-006 spec 与统一模板均不在 H，选 U 也不会带入 spec。本机 `.codex` 工作流不可假定存在。S 的 SMA BUILD 双语也未跟踪，不能只带指向它的导航。
- S 中 `.github/workflows/sma-manual-build.yml` 和 `.github/scripts/sma-artifacts{,.test}.mjs` 三项均未跟踪，进入默认分支会另开 SMA 入口，连同 S 其余七项排除。H 下 `.github` 无跟踪文件，现有八项均未跟踪。U 五项不含启用入口。

## DEV8 · R8 / AC07–08 · 最少依赖与拟提交顺序

以下是后续获批时的建议，未生成提交。路径花括号逐项展开，`CS/` 指 `platform-world/backend-csharp/`，`DEP/` 指 `platform-world/deployment/`。除特别标明外取当前文件完整差异。每步只含本步集合，父级改变或摘要、归属、敏感性、依赖不符即停。分组摘要按仓根相对路径字典序，逐行拼接 `路径 + ASCII 空格 + 文件字节 SHA-256 小写十六进制 + LF` 后再取 UTF-8 SHA-256。

**1 · 规则，父 H。** 仅根 `.gitignore` 第 10–12 行，限定 `DEP/windows/{runtime,PW-images}.json` 和 `DEP/windows-csharp/runtime.json`。三增零删，A 的文件摘要未变，两个公开样例仍可跟踪。无其他配置、工作流或任务记录。若选仅规则，到此停止。

**2 · 两个 C# 包共用源码和打包输入，父 1。** 若不带规则，父 H。以下 27 项为待核的最小配套建议，含运行保护和脚本要求的说明，非全部为编译输入。按 H 叠加后的组摘要 `376ae81a494e2dbb7ac677bc29b52b3475624fda6734a36df40fe5588baa0d93`。

| 组 | 精确路径或差异段 | 作用和停止条件 |
| --- | --- | --- |
| B9 | `CS/{.gitignore,AIIS.Backend.Api.csproj,Program.cs}`、`CS/Configuration/{ConfigurationSources,SharedDevStartup,TaskModules,RuntimeStartup}.cs`、`CS/Infrastructure/Persistence/{SharedDatabase,SharedSchema}.cs` | 本机选择器保护、发布列清单、宿主分流、服务注册、模块开关和库校验。Program 的本机、容器、Windows 分支共同引用下列类型。不能按包单摘入口。 |
| N7 | `CS/Common/Errors/LocalBusinessBoundary.cs`、`CS/Configuration/{LocalBusinessInput,LocalBusinessStartup,LocalObservationCatalog,LocalPrivateFile,LocalQuerySettings}.cs`、`CS/read-columns.txt` | RuntimeStartup 仍调用本机选择检查和观测配置投影。SharedSchema 读列清单，须确认来源、适用结构和分发边界。只带类型及清单，不带选择器实值、辅助脚本或本机环境。 |
| F2 | `CS/app/Observation/Profile.cs` 完整改动。`CS/app/Acquisition/Endpoint.cs` 只取 `git diff -U0` 旧行 23、29 的两段，分别为现行 24–26、32–34 | 仅保留运行配置读取和采集管理员限制。后者不取新增 using、ValidateQuery 和数值解析。合成文件 SHA-256 `a0789f33106ee0ba221fbe5715fd150f1c32832eb35f2b05dd45bb6d66378137`。授权边界及组合回归未经确认则整组暂停。 |
| Z6 | `CS/{Configuration/WindowsWebHost.cs,packages.win-x64.lock,scripts/package-windows.ps1}`、`DEP/windows-csharp{.md,.zh-CN.md,/runtime.example.json}` | 三份部署材料均由脚本复制，说明进入内包，样例由 packages.py 逐字节核对。文件均不在 H，任一缺失即停。 |
| C3 | `CS/{Configuration/ContainerStartup.cs,Dockerfile,.dockerignore}` | 容器探针、生产构建和上下文白名单。Windows 编译同一 Program 也需 ContainerStartup，反向亦需 WindowsWebHost。 |

B 的 `Common/Errors/{AuthenticationBoundary,TaskFailure}.cs` 沿用 H，二者当前改动调用 F 的 `ApiInput.cs`，不能单带。排除其余 F 路由、合同、分页、Python 两个 routes.py 及相关测试改动。保留 H 既有接口并核对 SharedDatabase 新增可选参数、SharedDevStartup.AddServices、TaskModules.Read 和观测构造入口。此组合没有既往整体构建证明，后续由 PW 维护人核定混合归属、在精确组合验证编译、权限和配置失败路径。相关新增测试留作另审回归材料，未计入产物输入。

N 的 JS `vite.config.js` 当前顶层导入未跟踪 `scripts/local-business.mjs`。即使仅 serve 才调用，单带 Vite 改动也会缺模块。两者均留出，两个 JS 消费入口都用 H。W 的 `DEP/windows/` 脚本、Compose、检查、样例及 C 的 `DEP/csharp-javascript/` 编排属于运行运维，P 为说明，不被本轮 build.py 调用。

**3 · 可信工具，父 2。** U5 为 `.github/scripts/unified-packaging/{build,packages,release,test_offline}.py` 和 `.github/templates/unified-packaging.yml.in`，现状组摘要 `5b8b6040e0079b9fcba0e446338d2c78bba94322f1e24900f2fab17501443085`。前三份组成构建、汇总及门禁调用链，测试与模板为审查材料。先按 [REL-006 B](../ARCH-REL-006-unified-packaging-and-release-draft/spec.md) 另批修订并重算，形成不启用工作流的可信工具提交 T，确认其完整 40 位 SHA 后再生成入口。不能用 H、浮动 main 或尚未产生的入口提交指代 T。

- `test_offline.py:test_template` 第 167 行只接受旧 SMA 工作流，H 中没有它，加入统一入口后也不满足。其余断言要求未固定模板、push、draft 和一次写权限。应分开验证未启用模板与实际手动文件，按候选阶段核对工作流清单，不为通过测试引入 S。测试还直接读 Z 的公开样例。
- `release.py check-pins` 只读模板，`pinned` 同时要求 gate、draft 的 ref 和 HEAD 校验为同一个完整 SHA。当前占位模板会拒绝，删 draft 后沿用该检查也会拒绝。须另批增加针对实际手动入口的校验和反例，保留正式模板约束。不能把离线测试失败说成 build.py 自动执行该测试。

**4 · 仅手动入口，父 T。** 拟另批新增 `.github/workflows/unified-packaging.yml`，当前不存在，不计 190。只保留 workflow_dispatch → gate → build → collect，移除 push、draft 和写权限，禁止持久化检出凭据。逐一核实 checkout、setup-python、setup-node、setup-dotnet、pnpm/action-setup、upload-artifact、download-artifact 的来源、完整 SHA 与兼容性。gate 检出并核对 T，build 和 collect 检出同一获批默认分支提交，核对 expected_sha。入口修订、实际文件检查、费用与保留期未确认前停。各步由 Owner 另批手工提交，核对后一次推 main，再手动指定实际 SHA。

### 八包逐项核对

共同约束为同一源码提交、批次及 attempt。以下“具备”仅指静态入口，全部缺该组合托管结果。WEB 采用 `packages.py` 的 14 个构建变量，固定同源 `/api/v1`、超时 10000、关闭 mock/演示登录/排班、两角色权限空数组及名称、标志和配色。Windows 脚本清空 VITE 变量后重设同组值，不取私有环境。两前端 H 均含 package.json、pnpm-lock.yaml、pnpm-workspace.yaml、index.html、Vite 配置、页面权限和模块清单检查脚本、pageAccess、标志及各 13 个应用 manifest。需 Node 22.19.0、pnpm 11.11.0、冻结安装和 production 权限检查。

| 包 | H 加候选后的入口与尚缺验证 |
| --- | --- |
| JS 静态 ZIP | `platform-world/frontend-javascript/`，H 的 vite.config.js 与 JS 源码，build_web → prebuild、Vite、dist。需核实生产资源、权限和包内引用。 |
| TS 静态 ZIP | `platform-world/frontend-typescript/`，H 的 vite.config.ts 与 TS 源码，另需 typecheck。验证同上，不能用 JS 结果代替。 |
| C# + JS Windows x64 ZIP | 步骤 2 加 H 的 JS、global.json、NuGet.Config、Directory.Packages.props、packages.lock.json、appsettings.json 和合同资源。pwsh ≥7.4、.NET SDK 10.0.403，package-windows.ps1 -Build -RunId，常规及 win-x64 双锁、自包含发布。核对内 ZIP、对应 .sha256、manifest.csv、runtime.example.json 四件。待 Windows 构建和同源内容核验，旧 ZIP 不作证明。 |
| Python linux/amd64 tar | H 的 `platform-world/backend-python/` Dockerfile、.dockerignore、pyproject.toml、uv.lock、COPY 目录及入口齐备，冻结 uv、python main.py。需 Docker、固定基础镜像及轮包可用性、save 后逐层核验。 |
| C# linux/amd64 tar | 步骤 2 的 CS 上下文、H 的常规锁及项目资源。Dockerfile 发布并检查 read-columns.txt，入口 --aiis-container，探针 --aiis-ready。须解析 SDK/ASP.NET 基础镜像摘要，核验非特权用户、证书目录及层内容。旧 ARM64 演练不覆盖本包。 |
| SMA Windows x64 NSIS | windows-2022，x86_64-pc-windows-msvc。需 MSVC、NSIS、离线 WebView2、解包核架构和版本。 |
| SMA macOS ARM64 DMG | macos-15，aarch64-apple-darwin。需原生工具链、挂载检查应用身份、版本、架构和签名状态。 |
| SMA Linux x64 DEB | ubuntu-22.04，x86_64-unknown-linux-gnu。需 WebKitGTK 4.1、AppIndicator、librsvg、patchelf，核包元数据和架构。 |

SMA 三包共同使用 H 的 `automation-world/semantic-mapping-agent/` 下 package.json、pnpm-lock.yaml、tsconfig.json、vite.config.ts、src、src-tauri 的 Cargo.toml、Cargo.lock、build.rs、tauri.conf.json 和 Rust 入口。别名还需 H 的 `automation-world/console-ui/src/ui/`（18 个跟踪文件，含 index.ts 和 styles/index.css）。不单发 CU。prepare 处理版本，冻结 pnpm、Rust 1.89.0 与 Tauri --locked，stage 核包，均无需 S 脚本。首装、保留配置升级、签名和许可另验。八包齐备后还需复算 manifest.json、SHA256SUMS.txt，镜像 ID 与 tar 摘要分开，禁止混批。

## DEV9 · R9 / AC09 · Owner 决定表

| 决定 | 本地判断 | 最少补救及解除依据 |
| --- | --- | --- |
| 两路线共同前提 | 远端身份、受众、默认分支、保护规则与实际 refs 未核。41 个提交是历史审查区间，不是待推数量。 | Owner 确认目标仓库、可见范围、候选边界及历史处置，另批只读核实。若祖先或基线不符、可见范围扩大，暂停并重评实际可达内容。 |
| 八包试跑 | 27 项配套尚待归属、列清单来源、许可和精确组合验证。U5 仍为草案，无手动入口。 | PW 先确认步骤 2 差异和受影响测试。发布维护人按 REL-006 B 补可信工具、固定项、仅手动入口与兼容性证据。Owner 确认费用、保留期和逐提交摘要，再另批推送及试跑。 |
| 仅规则备选 | 步骤 1 可单拆，不能启动试包。 | 共同前提满足后，Owner 单独确认仅三条规则的差异，另批手工提交与推送，不依赖八包或产品验收。 |
| 运行验收另决 | BE-028 r6 QA2-F01 的 PW145/146 在缺参数且无观测配置时，Python 先报 422、C# 先报 503。PW-006 r3 C 缺便携 pwsh、匹配的应用和维护镜像及清单。 | BE-028 由 Owner 另准恢复，维护人修复并复核错误次序，不能推断 H 组合已通过。PW-006 补齐材料后按 C1–C4 先 JS Daily 后 TS ReadOnly 隔离实测。两者限制业务与运维结论，不直接证明构建失败。 |

增量不会清除完整树和祖先中的个人信息。若远端已有 H，原文可能已在上游。缺祖先时可能新增可见内容。沿用 A 的 411 份文本、97 个历史独有对象、500 个跳过项及 B 的全文限制，未证实泄露或清除。疑似凭据、客户或现场材料未排除即停，禁试用，交授权维护人确认、必要时撤销或轮换并评估暴露。历史风险不可接受则暂停，保留历史、维护线和 `v1.0.0`，不另建仓。

**DEV 自检。** 只读 Git 均设 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。`git branch --show-current`、`git rev-parse HEAD`、`git rev-parse main origin/main`、`git rev-list --left-right --count main...origin/main`、`git diff --cached --quiet`、路径状态与排序摘要、限定 `git diff -U0`、`git ls-tree`、`git show HEAD:<路径>` 均退出 0。两样例 `git check-ignore --no-index -v` 返回 1，均未忽略。`python3 -B` 内存按 H 读取未选文件，仅叠加上列差异，核对路径、入口、锁、组摘要、十份 B 文档、任务增量和归档，退出 0。前后路径状态一致。仅改本记录，回退仅移除 r3 前缀。未重扫历史、读取私有配置、写 Git、联网、运行产品或打包。Development 无临时资源。

## r2 B 原文归档

从下方标记行后至末尾（含 r1），SHA-256 为 `0c4558aa3e391a519932fd62bb33241a5f6e79f4fa2d5f8ec135ca0736eb26c4`。
<!-- ARCH-REL-005-r2-original -->
Task ID: ARCH-REL-005
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: [r2 B](spec.md) 正式工作树交 fresh-context Verification 复验 AC04–06。r1 A 已终验，原记录附后。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix

# B 段开发交接

2026-12-24（上海时间），正式工作树 HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，未提交。仅下表十份文档及本记录有本轮 Development 改动。**仅以下两条边界之间的摘录可单独提审。** 任务记录留内部，十份全文均暂缓。

## DEV4 · R4 / AC04

12 个独立 bash 入口各在 cd 前注明仓库根目录。两份 BUILD 的核对位置改为 Cargo 注册表源码缓存，保留版本、来源、校验值、编译行为和目标平台限制。未改其他命令或示例。

## DEV5 · R5 / AC05

<!-- excerpt-begin -->
### Field Flow 源码导航

以下两个示例相互独立，每次都从本仓库根目录开始。进入相应目录后阅读 `USER_GUIDE.zh-CN.md`。仅供定位源码，未验证安装、构建或设备。

Python

```bash
cd automation-world/field-flow-python
```

Rust

```bash
cd automation-world/field-flow-rust
```

Rust 依赖可对照 Cargo 注册表源码缓存中的 `rust-snap7-1.142.2/build.rs`。该位置仅供核对，运行时无需此路径。

### Field Flow source navigation

Start each example independently at the root of this repository. Read `USER_GUIDE.md` in the directory you enter. These steps locate source files only. Installation, builds and device operation have not been verified.

Python

```bash
cd automation-world/field-flow-python
```

Rust

```bash
cd automation-world/field-flow-rust
```

To check the Rust dependency, consult `rust-snap7-1.142.2/build.rs` in the Cargo registry source cache. This location is for reference only. The runtime does not require it.
<!-- excerpt-end -->

### 全文候选与依赖

路径相对仓库根目录。全部已跟踪，改前与 HEAD 逐字节一致，改后仅本轮预期差异，未见并发改动。末列为直接本地链接去重数及锚点缺口数。全部目标已跟踪且存在，无片段引用。以下按模块目录列依赖，文档默认同语种，互译链接指向另一语种。

| 文件 | 修改前 SHA-256 | 修改后 SHA-256 | 依赖组 · 链接 / 缺口 |
| --- | --- | --- | --- |
| `automation-world/field-flow-python/USER_GUIDE.md` | `e76c32d15ff70ae6176ff93d5623bbcb5cfab9ddf95f9e8b93ed0c2bb0bd9bc2` | `d9148d57e652a4b2c14eabf0fe21f783fa2aa8ff5a3e6b2f6393f46df7af17d4` | P · 6 / 0 |
| `automation-world/field-flow-python/USER_GUIDE.zh-CN.md` | `00ac5a4b3dd0ab82b1ffccf09897723863737f5eb8826341476eb246ebb1942b` | `8eb096c214005c3ad4ee4f6125929efcf50057c7edce17fd57eb7dd4ddc7eee6` | P · 6 / 0 |
| `automation-world/field-flow-python/examples/README.md` | `5605d94c0be327707f17e958747761e3847f019aa47be9c2548ecb0d71538ef2` | `378d744ccd4528fdd4efc84d9b44017a9ab75532543a3b7f65256327e8f3ef41` | PE · 9 / 0 |
| `automation-world/field-flow-python/examples/README.zh-CN.md` | `c64093906559facd124c0c095ff0131ad801f7b9060bc522874e078cf30454af` | `038f51d6bfc32a51fb7886b2ce6c13cd3f406f9f795015f85e54c2f5343f1296` | PE · 9 / 0 |
| `automation-world/field-flow-rust/USER_GUIDE.md` | `f94ca46255945d31314a75bf2c7504628036386975a9801b81411dab9834c605` | `0b91e7b24e231ab78121cd9f479d97482b6771fb6dad7b895b3bef0bad96997e` | R · 9 / 0 |
| `automation-world/field-flow-rust/USER_GUIDE.zh-CN.md` | `9e80f7a2db6dbbf15af3525377c8975dcf862edfc68cfa24db608527d8d1e9f6` | `34ca9ce328e461c3ad288e111fb08aefa10b149f00210bd3b1eca7144c6a40f0` | R · 9 / 0 |
| `automation-world/field-flow-rust/examples/README.md` | `668eebac1d76ccd0a65be6f96d73fd59dd0993568e15c025003ca03ba3e612e6` | `21beec30c3d252405683726099e14199ee614dfde5a598c3a8e22e54e25ef59b` | RE · 9 / 0 |
| `automation-world/field-flow-rust/examples/README.zh-CN.md` | `43788b83acf8679752e91552e97cca0c28eb7e321ef3ad51b6fd9df025b8630a` | `446302b1e4174f414c31791deb59756e5f82b9102a58017cfefc8be6c8331ea8` | RE · 9 / 0 |
| `automation-world/field-flow-rust/BUILD.md` | `dff9b6568a378673ab6cffaf9abc910299a470bf2dd18e521958e8870e0eab40` | `b0fa80c0c383991844f66ff426d0666fbbe245d7cd1f8127513eec9736264246` | RB · 3 / 0 |
| `automation-world/field-flow-rust/BUILD.zh-CN.md` | `14239fef49225ed45477e67bb109345569a0b8123748cf7f847e74424dca9edd` | `870ed29cac1affded93224dcd4f404d449d095689c8700b2c179f268149d2cba` | RB · 3 / 0 |

- P、R 为 Python、Rust 用户指南。共同链接另一语言指南、README、CODE_INDEX、examples/README、config/README 和 THIRD_PARTY_NOTICES。R 另链 BUILD、`config/flow-json.yaml` 和 `flows/demo01.json`。
- PE、RE 为案例页。各链另一语言案例页、用户指南、`config/` 下的 loopback、basic02、basic03 三份 YAML、demo01、plc_guard_get_int、get_value_guard_int 三份实现以及对应测试。Python 实现在 `src/field_flow/app/`，测试为 `tests/test_basic_examples.py`。Rust 实现在 `src/app/`，测试为 `tests/basic_examples.rs`。basic01 复用 loopback。夹具入口 `tests/fixtures/__main__.py`、`src/bin/ff-fixture.rs` 均已跟踪。
- RB 为构建说明，链接另一语言 BUILD、用户指南及 THIRD_PARTY_NOTICES。两端清单、锁文件及语言资源已跟踪，Rust 的 `config/catalog-demo.yaml`、`config/plcs/modbus-example.json` 也已跟踪。Python 的 python-snap7 3.0.0 声明 MIT。Rust 的 rust-snap7 1.142.2 包装层、原生源码和构建脚本分别涉及 MulanPSL-2.0、LGPL-3.0-or-later 和 GPL-3.0-or-later。许可说明可查，分发授权仍待核。
- 两端 `config/teaching01.yaml` 及对应 teaching01 源文件缺失，按教程在独立副本中新建。报告、状态及可执行文件由运行或构建产生。工具链、Cargo 缓存、编译器和链接器依赖本机环境。未将这些材料补入候选。
- 本地可达不能保证接收端包含依赖。全文须另核接收清单，用户指南和案例还须核实地址、身份或凭据形态及夹具来源，构建和依赖材料须核实分发许可。未决项阻断相关全文，未认定存在真实泄露。

## DEV6 · R6 / AC05–06

根 `README.zh-CN.md` 所链 FE-001 spec 和 BE-028 checklist 已跟踪，仍属内部证据。`docs/multiplatform-build-and-delivery.zh-CN.md` 所链 REL-006 spec 与 `.github/templates/unified-packaging.yml.in` 仅在工作树存在。`.codex/workflows/development-lifecycle-workflow.md` 本机存在且被忽略。以上依赖均未自动纳入。

Git 均设 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。限定目标的 `git status --short`、`git ls-files --`、`git show HEAD:<文件>`、`git diff --stat`、`git diff --check`、本机工作流 `git check-ignore -v` 均退出 0。`python3 -B` 内存核对前后摘要、行尾、入口与链接及归档，退出 0。十份共增 26 行、删 14 行，指定个人前缀无残留。摘录按两种语言分别静读，目录及指南均存在。

无返工。回退仅撤销本轮指定文档改动。未执行教程、产品测试或构建，未读取私有配置、扫描全仓或历史、写 Git、联网或接触设备。原提交与祖先仍可能含原文。C、远端及标签操作另批，整树推送和托管试包继续暂缓。Development 无临时资源。

## r1 A 原文归档

从下方标记行之后至末尾，SHA-256 为 `81a193a16a44a8a9047a55816a301d92d82c7427066496f38411867264535bad`。
<!-- ARCH-REL-005-r1-original -->
Task ID: ARCH-REL-005
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 仅 [r1 A](spec.md) 正式工作树交 fresh-context Verification 复验 AC01–03，随后待 Human Owner 终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix

# A 段开发交接

2026-12-24，基于 HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，未提交。Development 仅改根 [.gitignore](../../.gitignore) 和新增本记录。以下 Git 查询均设置 `GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1`。

## DEV1 · R1 / AC01

以 `platform-world/deployment/` 为前缀，`git ls-files --` 限定下列三个目标返回 0、无输出。根规则第 10–12 行依次精确限定 `windows/runtime.json`、`windows/PW-images.json`、`windows-csharp/runtime.json`。逐个执行 `git check-ignore --no-index -v -- <路径>`，三项均返回 0 并分别命中对应行。两目录各自的 `ordinary.json` 及两份样例均返回 1、无匹配。

[Windows 说明](../../platform-world/deployment/windows/README.zh-CN.md)引用 [images.example.json](../../platform-world/deployment/windows/images.example.json)，[C# 说明](../../platform-world/deployment/windows-csharp.zh-CN.md)提及 [runtime.example.json](../../platform-world/deployment/windows-csharp/runtime.example.json)。两份样例均已存在、未跟踪，前后 `shasum -a 256` 返回 0，各自摘要一致。实际配置仍存仓外。规则仅防未跟踪文件误加，不能阻止强制添加或改变跟踪状态及历史。

## DEV2 · R2 / AC02

沿用 REL-004 r1 [汇总](../ARCH-REL-004-repository-release-readiness/tasks.md)和[独立复核](../ARCH-REL-004-repository-release-readiness/checklist.md)。当时 411 份跟踪文本含完整个人目录前缀（AW 246、根 plans 148、PW 16、docs 1）。本地 `v1.0.0..fb549857` 共 41 个提交，历史独有文本对象中 97 个同类命中，不能与文件数相加。工作树跳过 500 项（二进制 224、输出或日志形态 275、环境文件形态 1）。更早历史、仅基线存在而后删除的版本、其他分支和远端未覆盖。r2 仅增量复核，本次未重扫，无法推断远端暴露。

| 材料与依据 | 处置、责任与解除条件 |
| --- | --- |
| 紧急 · 赋值或身份 URL 等疑似凭据、客户或现场数据，真实性待核 | 暂停相关候选流转，仅向 Owner 报风险类别，禁止试用。授权维护人核实来源，排除敏感性或隔离并由 Owner 确认处置。真实或不能排除有效性的凭据另行安排撤销、轮换与暴露评估。 |
| 高 · 个人路径命中、身份信息、原始日志及验收证据 | 内部原件原位保留。责任模块另批后用相对路径、变量和脱敏结论编写公开说明，保留任务号、版本、验证限制，核对语义与链接后再提审。历史另决。 |
| 待核 · 内网示例、演示账号、测试、补丁、夹具 | 模块维护人确认合成来源与用途才可候选，区分 PLC 数据块文本和真实数据库，默认排除环境文件形态。替换另批并回归用例。 |
| 待核 · 跳过的图片、图标、二进制与输出 | 默认排除。资产维护人逐项核实必要性、来源、许可、画面与元数据隐私后再提审。私有配置、真实输入、备份和原始输出不交付。 |

## DEV3 · R3 / AC03

`git diff -- .gitignore` 和 `git diff --check -- .gitignore` 返回 0，仅新增三行。用 `test -f` 逐项核对本文相对链接，均返回 0。人工复核新增文本，无敏感实值。无返工或 A 段开发阻塞。回退仅撤销三条新增规则。

未读取私有内容、写 Git、联网、操作 GitHub、运行 Windows、产品测试、打包部署或访问服务、数据库及设备。未决隐私项、候选依赖与历史仍阻断整树推送及托管试包，B、C 和远端操作均未获批。无临时资源。

Task ID: ARCH-REL-006
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: [r3 B2](spec.md) 已按补充授权完成独立候选四笔本地提交。以 R12 实际交接为准，交 fresh-context Verification 仅复核 AC09–10。未推送，须复核后另获 Owner 明确确认。

# B2 本地候选准备 · 2026-12-24（上海时间）

**仅已备妥输入。** B1 终验保留历史个人路径并逐步整改，允许公开 51 张表、507 个通用表列名。依据 [B2 公开范围与未查边界](spec.md) 沿用定向风险判断，不视为允许真实配置、业务数据、疑似有效凭据或第三方二进制分发。

总控 13:49 通过 GitHub 连接器和官方只读 GET 复核公开仓库 jasonbu163/aiis-ics-arch，ID 1330396866，未归档，默认 main=H（`fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`）。仅另一分支 release/1.x.x=b6c36a8，两支均未保护，适用规则和规则集为空。唯一附注标签 v1.0.0 为 cf93268d，解引用至 b6c36a8。工作流、Release 与草稿计数均为零，Actions 已启用、允许 all、无强制 SHA 固定、默认 read、不能审批 PR。上述为准备时点快照，不能替代推送前再核。原工作树 HEAD=H，索引空，拉取与推送地址均唯一且为下述 HTTPS 地址。

## R11 · 三组输入与自检

所有材料位于仓根 `.local/ARCH-REL-006/B2/`。每笔 n 有 `files/n/` 按相对路径存放完整文件、`n.sha256` 逐项摘要以及 `n.patch` 供 Owner 应用，不需要手动复制单个文件。路径集合严格使用 [DEV8](../ARCH-REL-005-public-repository-privacy/tasks.md) 和下附 r2 B1 返工 1 的最终摘要，不混入手册、内部证据、旧 SMA 试点或其余 157 项。三组路径互斥，全为 100644。H 既有 11 项，新增 22 项。仅在子目录准备，原开发树不切换、不覆盖。

| 笔次和结果 | 结果 SHA-256 | 补丁 SHA-256 |
| --- | --- | --- |
| H → 1，根 .gitignore 仅增第 10–12 行 | `29b335c345f27c6948817a0b66eff5b47bd7722904e533896aec31ecf9624a05` | `c1319ab6b1055379d369bdfc3afec25ef42f7074481a10bf357ed77bfe430f36` |
| 1 → 2，B9、N7、F2、Z6、C3 共 27 项 | `376ae81a494e2dbb7ac677bc29b52b3475624fda6734a36df40fe5588baa0d93` | `1c3f2b4d73d686212ec96f43e48025d4763a18d86aadf690983b8ef010a1c266` |
| 2 → T，统一模板和四个脚本，无活动入口 | `1fbb44dd0eb997b8967cd13eb25c2bf0d08a7f507a5de73997fd154e12cd68b8` | `9c503f0c94f8946c4dd013baec3c86556d6758637efbd5708cef3c839f635a0f` |

F2 仅按 H 第 23、29 行替换采集权限段，Endpoint.cs 为 `a0789f33106ee0ba221fbe5715fd150f1c32832eb35f2b05dd45bb6d66378137`，Observation/Profile.cs 完整差异。所有候选无 CR。packages.win-x64.lock 的原始末行没有 LF，补丁保留无换行标记且还原后摘要为 `ce72e1dd7d782d52db408daed96b5a6d30ab59ca4b078219ab0baf28f585ce75`。

在 macOS 使用 Python 3.9 和 Apple Git 2.50.1，设 GIT_OPTIONAL_LOCKS=0、GIT_NO_LAZY_FETCH=1。根目录 `python3 -B .local/ARCH-REL-006/B2/prepare.py` 退出 0。git rev-parse、ls-tree 和 show 仅取 H 的相关输入。为每组在 B2 内创建不属于任何 Git 工作树的临时目录，以 GIT_CEILING_DIRECTORIES 限定搜索，git rev-parse --is-inside-work-tree 按预期非零。三次 `git apply --check --whitespace=error-all` 均 0，三次 `/usr/bin/patch -p1 -s -i` 仅在这些目录应用，均 0。逐字节及路径复算一致，临时预像已回收。没有在原开发树或 Git 仓应用补丁。

`verify.py` SHA-256 为 `806239372731b8905476174621c90bafa1f6b3d908e273620998c6a411aedaf3`，内置三份清单与补丁摘要，纯文件检查退出 0，分别 1、27、5 项。原树调用 before 1 按预期拒绝，退出 1。仅在真实独立检出后才能验证该检出的索引及提交。原树 git diff --cached --quiet 退出 0，git status --porcelain=v1 -uall 排序 SHA-256 仍为 `616551853781aa80fe6a36cae239ca45e26e3609872295825fbd3b0d8e3ae41d`。未运行真实构建、安装、Docker、数据库、联网 Git 或 Git 写入。

## Owner 人工环节 · 尚未执行

第一步在 macOS 终端执行以下整段，只在新副本准备第 1 笔并展示差异。报错、目录已有、基线或权限变化均停止，保留现场，不删除或重建。仅 Owner 操作。退出子 shell 后会回到原目录。

```bash
(
set -eu
cd /Users/jason/Desktop/DreamCode/aiis-ics-arch/.local/ARCH-REL-006/B2
test ! -e repo && test ! -L repo || exit 1
git clone --single-branch --branch main --no-tags https://github.com/jasonbu163/aiis-ics-arch.git repo
cd repo
python3 -IB ../verify.py before 1
git apply --index --whitespace=error-all ../1.patch
python3 -IB ../verify.py staged 1
git --no-pager diff --cached -- .gitignore
)
```

预期 before 1 和 staged 1 的 HEAD 均为 H，仅根 .gitignore 三条规则。后续均先进入上述 B2/repo，核对工作目录和身份。依次执行以下人工步骤，严禁全量暂存或在原开发树提交。

1. 每笔均由本人核查暂存内容、作者与提交者身份、说明、许可和公开范围。仅在无误后手工提交本笔。提交后 `python3 -IB ../verify.py committed 1` 应列出唯一新提交与 1 项匹配。
2. 第 2、3 笔分别将 n 取 2、3，逐笔执行 `python3 -IB ../verify.py before n`，仅在成功后手动执行 `git apply --index --whitespace=error-all ../n.patch`，再执行 `python3 -IB ../verify.py staged n` 和 `git --no-pager diff --cached`。按上一步审阅、手工提交并以 committed n 检查父链、精确路径和模式、树及工作文件摘要。第 3 笔即 T，须为真实完整提交号。
3. 仅在 T 的五份工具核准后，参照[本地手册 B2](../../docs/multiplatform-build-and-delivery.zh-CN.md) 的 render-manual 段，填写真实 T 并在该干净副本生成唯一入口。核对 B1 返工预览 `ae223ac4701c7cb437b0cefd45140ebc78faf9f26ac95e5a01833ac9c82ba96d` 只替换两处 UNPINNED_TRUSTED 后的实际摘要。仅手工暂存并提交 .github/workflows/unified-packaging.yml 为 P，执行 check-manual，回传完整四笔提交号。**到此停止，暂不执行手册任何推送步骤。**

待真实 P 后补录 R12、精确变更与自检，方可 developer_handoff。独立 AC09–10 通过后仍须总控复核远端及 Owner 明确确认 P 和 main。B3、tag、Release、配置变更、改写历史均未授权。

临时预像已回收。B2 的三组原件、清单、补丁、准备及核对脚本和后续独立检出保留到终验后核对整合再清退。计时由总控管理。不得清退唯一含未交付提交的副本。


## R12 · developer_handoff · 2026-12-24 14:05（上海时间）

**执行人补充授权生效。** 上方 R11 及人工步骤保留初次准备时的原记录，原“尚无提交”的状态由本节取代。按 [r3 补充授权](spec.md)，总控完成独立检出，Development 仅在仓根 `.local/ARCH-REL-006/B2/repo/` 逐笔暂存并提交。交接对象为此独立仓的 main，P 已在该仓本地落地。原开发树和远端仍按 H 处理，未推送。未获准创建 tag、触发构建、发布或修改任何配置。

总控 14:01 只读 GET 复核与 R11 目标快照一致。HTTPS 克隆握手失败，14:02 总控通过单次克隆进程的 URL 映射取自同一 H 的本地 main，使用 --no-local、--single-branch、--branch main、--no-tags。未持久化映射，不共享对象库。Development 复核独立 .git 路径、无 alternates、唯一拉取与推送地址均为 R11 官方 HTTPS 地址、origin/main 与初始 HEAD 均为 H。独立仓只含 main 和对应远端缓存引用，不据此反推远端其他分支或标签。原开发仓未切换、拉取、暂存或提交。

| 单父链，依次以 H 和上一笔为唯一父级 | 实际完整提交号 | 提交说明 |
| --- | --- | --- |
| 第 1 笔，1 项 | `3ae1b6596174d1c38cbdb82ac54dc2c2d31880ec` | Ignore private Windows runtime settings |
| 第 2 笔，27 项 | `94a6bd2b0e48b529290c5f913d18a0a36c1a9992` | Prepare C# runtime and Windows and container packaging inputs |
| T，5 项 | `961dffcd7e233d38a988044455d0f7e0214bf881` | Add unified packaging tools and inactive release template |
| P，1 项 | `c64ada5b934ca852019cbecf43d285ff47c8bdb0` | Enable manual packaging for eight build targets |

**DEV 自检。** 以下仅在独立仓执行。Apple Git 2.50.1、Python 3.9，禁用可选锁及惰性取回。下列命令与定向检查均退出 0。

- 按 n=1、2、3 依次运行 `python3 -IB ../verify.py before n`、`git apply --index --whitespace=error-all ../n.patch`、`python3 -IB ../verify.py staged n`、`git diff --cached --check`、暂存差异核对、`git commit --quiet -m`（上表说明）、`python3 -IB ../verify.py committed n`。每笔核对工作文件、索引和提交对象的路径、100644 模式及字节与 R11 清单一致。再次查看 F2 暂存差异，只有两处管理员限制。T 复算 U5 匹配 R11，工作流目录为空。未禁用提交钩子。
- 仅在 T 的五项核准后，调用 `python3 -B .github/scripts/unified-packaging/release.py preview-manual`，摘要匹配 R11。执行同脚本 `render-manual --trusted 961dffcd7e233d38a988044455d0f7e0214bf881`，确认字节仅替换两处 UNPINNED_TRUSTED，独占新建 `.github/workflows/unified-packaging.yml`。工作文件和暂存对象 SHA-256 为 `34fad54b7bf9d575f336df5e5fa55c91e79523db1677b0f105e233ca56cb6dcf`。仅对该路径执行 git add，核对独占变更后以表末说明提交。在 P 执行同脚本 `check-manual --trusted 961dffcd7e233d38a988044455d0f7e0214bf881`，逐字节匹配真实父提交生成结果。
- 入口只允许 workflow_dispatch 和 expected_sha，contents 只读，三次检出不保留凭据，gate 固定真实 T 并验证 HEAD。七类 Action 完整固定，八个矩阵目标及 collect 齐全，fail-fast 开启，两次上传均受成功及取消条件约束。B1 返工版分片上传前检查代码摘要未变。无 push、tag、draft、写权限、发布变量或脚本令牌。
- 逐笔核 git var 与 git show 的作者及提交者身份均同 H，不记录个人实值。已核准字节未漂移，沿用规格公开范围与 B1 的来源、许可及未查限制。新增候选定向检查未见额外本机路径或令牌，合成负例只在测试输入中，未纳入旧试点、其他本地材料或第三方制品。未重扫历史或重跑 B1。
- `git rev-list --reverse H..P`、`git log --reverse`、`git ls-tree`、逐笔 git diff、`git diff --check H P` 验证四笔单父、34 项、3912 增 31 删，全为 100644。候选 git status --porcelain=v1 -uall 和 git ls-files --others 均为空。原开发树 git rev-parse HEAD 仍为 H，git diff --cached --quiet 退出 0，路径状态摘要仍同 R11。未执行联网 Git、构建、安装、Docker、设备、数据库、托管试跑、推送、配置变更或历史改写。

**下一步** 仅转 fresh-context Verification 对上述 P 复核 AC09–10。通过后总控再只读复查远端和候选状态，由 Owner 明确核准目标仓、完整 P 和唯一目标 refs/heads/main。未经该决定禁止推送。未获授权自动同步原树。

原临时预像已清退。独立仓 `.local/ARCH-REL-006/B2/repo/` 是当前四笔未推送提交的唯一副本，连同 B2 三组材料、核验工具及总控计时保留。待任务终验、交付整合及证据核对后定向清退。停止或遇阻须保留可恢复的候选，禁止丢弃未交付提交。

## r2 B1 原文归档

下方标记后至末尾含 r1。SHA-256 为 `b08ae9207926f18b6d59b7715d3f443777327eaa1f6af17271de1c18d2566a5b`。
<!-- ARCH-REL-006-r2-original -->
Task ID: ARCH-REL-006
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: 仅 [r2 B1](spec.md) 正式工作树交 fresh-context Verification 定向复核 AC05–08。B2、B3 未执行，暂缓提交和推送。

# B1 首推准备 · 2026-12-24（上海时间）

**精确 C# 组合编译及权限探针通过，手动入口可预览。仍须决定历史隐私和分发范围。** 本轮不产生 Git 提交，无活动统一工作流。T、P 均不存在。以下采用 [REL-005 C 的路径、分组与摘要算法](../ARCH-REL-005-public-repository-privacy/tasks.md) 及[远端快照](../ARCH-REL-005-public-repository-privacy/checklist.md#终验后的只读核对)。

## R6 / AC05 · 27 项实核

H 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。仅在仓根 `.local/ARCH-REL-006/B1/` 读取 H 的跟踪编译输入，排除 tests、plans、Properties 和说明文档，再逐项叠加 DEV8 第 2 步。实际 140 份 C# 源码。下表覆盖全部 27 个路径，采用 DEV8 同名组逐文件清单，无增减。

| 组合 | 核对与判断 |
| --- | --- |
| B9 | .gitignore、csproj、Program 与宿主注册和数据库预检代码一并保留。Program 与 BE-017 摘要相符，.gitignore 和 ConfigurationSources 与 BE-020 相符。其它文件按当前组合验证，不套用旧验收。 |
| N7 | 本地选择器类型和观测配置仅为代码，未带入配置实值。LocalBusinessInput、LocalBusinessStartup、LocalObservationCatalog、LocalPrivateFile 与 BE-020 摘要相符。SharedSchema 读取 read-columns.txt，51 表 507 个唯一表列名，格式全为标识符对。与 [BE-025](../../platform-world/plans/ARCH-BE-025-csharp-shared-dev-auth/tasks.md) 的 `735bab1c491557fc0841c9a0dab5f72bd262f6390dbf20be6b6f3e3cabe9bcb3` 一致。无行数据，但会公开结构，须 PW 维护人与 Owner 确认分发边界。 |
| F2 | Observation/Profile.cs 完整差异。Acquisition/Endpoint.cs 仅将 H 行 23、29 替换为当前 24–26、32–34，组合 SHA-256 `a0789f33106ee0ba221fbe5715fd150f1c32832eb35f2b05dd45bb6d66378137`。保留原查询及错误处理，未引入 ApiInput。 |
| Z6 | WindowsWebHost、脚本、win-x64 锁、runtime.example.json 与 [BE-017](../../platform-world/plans/ARCH-BE-017-csharp-windows-delivery/tasks.md) 摘要一致。双语部署说明、样例和列清单经本轮 scan 检查。win-x64 锁为 `ce72e1dd7d782d52db408daed96b5a6d30ab59ca4b078219ab0baf28f585ce75`。脚本第 46 行会用 Get-Item 按字面路径访问顶层 Maintenance。该空目录不在 H 或 27 项中。build.py 仅在独占 Windows runner 创建空目录并 finally 移除，已存在即停，保留 app/Maintenance。用桩验证，未在 Windows 实跑。 |
| C3 | ContainerStartup、Dockerfile、.dockerignore 保留。COPY 上下文覆盖项目、锁、源码、列清单和合同，排除真实环境、日志和测试，运行用户 app。未构建镜像。 |

本机 macOS arm64、SDK 10.0.403。以下在隔离输出、独立 HOME / DOTNET_CLI_HOME / TMPDIR、禁用遥测和工作负载更新的环境执行。B 指上述临时目录绝对路径，NUGET_PACKAGES 指已有缓存。空本地源，未安装依赖、未联网还原。

- 仓根 `python3 -B .local/ARCH-REL-006/B1/snapshot.py` 退出 0。逐文件 git show H 与当前获选字节合成，组摘要见下。csproj 目录执行 `dotnet restore --locked-mode --source "$B/feed" -p:NuGetAudit=false --packages "$NUGET_PACKAGES" --no-http-cache --disable-build-servers`、`dotnet build --no-restore -c Release --disable-build-servers -p:UseSharedCompilation=false` 均 0，0 警告、0 错误。SDK 提示工作负载和 CSSM，未执行更新、漏洞审计或 win-x64 发布。
- B/probe 为临时独立测试程序集，引用上述 csproj，按同命令本地还原（探针无锁，省略 --locked-mode）与编译，退出 0。`dotnet bin/Release/net10.0/AIIS.Backend.Tests.dll` 退出 0。内存 FastEndpoints.Factory 调用 PlcFactsV2LatestEndpoint，Runtime 的 admin 通过权限判断，抵达刻意抛异常的服务工厂，最终 503。operator、缺会话分别 403 且未进入工厂。RuntimeStartup.Parse 空对象抛 ArgumentException。仅证明权限分流和配置拒绝，未启动服务器、访问数据库或证明业务查询成功。BE-028、PW-006、实机采用另验。

## R7 / AC06 · 公开风险决定

| 边界 | 已核证据 | 处理与责任 |
| --- | --- | --- |
| H 和公开祖先 | [REL-004 第 3 节](../ARCH-REL-004-repository-release-readiness/tasks.md) 的 411 份个人路径文件是当时未改动的跟踪文本。按 H 同一性，已在公开树可达。v1.0.0..H 的 41 个提交含 97 个历史独有同类对象，抽核 ac316eba 是 H 祖先。均不统计为新推送量。 | Owner 决定既有身份信息是否接受或另案整改。次级 URL、赋值、身份等模式命中含插值与示例，未证实真实凭据，亦无法逐项排除。相关模块维护人须核实来源。疑似真实凭据、客户或现场数据未排除即停，交授权方核实、必要时轮换或撤销，不试用。 |
| 未查项和本地文件 | H 和当时工作树各跳过 500 项，按公开风险看待二进制 224、输出形态 275、环境形态 1。原始明细不足以断言同一对象，未读取。未覆盖更早历史或全部分支。B 的十份文档增量与另 147 项均不进入本批，不能借此清除 H 原文。 | 不相加，不以命中数推断泄露数。Owner 决定剩余未知，资产维护人补充来源、权限与必要性。 |
| 每笔候选 | 规则、27 项、U5、手动预览分别检查。未见本机完整路径；形似 IP 的 10.x 版本属于 SDK 和锁。密钥头、身份 URL、赋值和内网反例集中在 test_offline.py 的人工夹具。无本机配置。仓库根 MIT 不能证明所有二进制、WebView2、.NET、系统包或字体的再分发权。 | 发布维护人复核每个实际提交的差异、作者与提交者身份、说明、许可。T 与 P 形成后重核，出现未知材料不得由后续提交遮盖。 |
| 日志、缓存与制品 | 公开仓库按可下载处理。构建子进程限制回显，关闭 setup-node 自动缓存，手动脚本不收 GH_TOKEN。每个 part 上传前限定文件、检查 Windows 内外包、镜像逐层或原生解包及收据，汇总再查来源、白名单、摘要与嵌套内容。 | 规则可能误判或漏检。日志与第三方 Action 输出仍需审阅。任一异常停止后续上传和汇总，其他并发分片可能已上传，交 Owner 另批处置。未授权删除远端资料。 |

## R8 / AC07 · 官方证据与入口

总控于 2026-12-24 只读 GitHub API 查目标仓库（公开、未归档、默认 main、ID 1330396866）。据总控 GET 核验，以下各仓库在 api.github.com 的 `/repos/{owner}/{repo}/releases/latest` → `git/ref/tags/{tag}`（必要时解引用）→ `contents/action.yml?ref={sha}` 均成功，运行时 node24，所用关键输入可用。仅核元数据，未执行外部代码。

| 上游 | 核对版本 | 固定提交 |
| --- | --- | --- |
| [actions/checkout](https://github.com/actions/checkout) | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| [actions/setup-python](https://github.com/actions/setup-python) | v7.1.0 | `6d4fd22b20465ccc0f7354476588e8df7c9ca0e0` |
| [actions/setup-node](https://github.com/actions/setup-node) | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| [actions/setup-dotnet](https://github.com/actions/setup-dotnet) | v6.1.0 | `0f4a354dd5547a28c70b7853dbd95d5b67886e73` |
| [pnpm/action-setup](https://github.com/pnpm/action-setup) | v6.1.1 | `73e46992e05b19abd31f2f3c20e0e7370d762115` |
| [actions/upload-artifact](https://github.com/actions/upload-artifact) | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |
| [actions/download-artifact](https://github.com/actions/download-artifact) | v8.0.2 | `9000827ccba6bdab643e8b6fd33ac0654aef8333` |

同日总控只读官方元数据，未下载层或安装依赖。以下为可用性依据，非托管成功证明。

- [runner](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) 列 ubuntu-22.04、windows-2022 x64 与 macos-15 arm64。三个标准目标均列 14 GB 磁盘。[Python 工具清单](https://github.com/actions/python-versions/blob/main/versions-manifest.json) 有三平台 3.12.10。[Node](https://nodejs.org/dist/index.json) 22.19.0 满足 [pnpm 11.11.0](https://registry.npmjs.org/pnpm/11.11.0) 的 ≥22.13 和 CLI 2.11.2 的 ≥10。H 的 JS、TS、SMA 三份 pnpm 锁 SHA-256 前 12 位依次 4f2af42cf5f4、9ef20c46ca21、09ad5fb4c55b。SMA Cargo.lock 为 8853d90b1af1。[Rust 1.89.0](https://static.rust-lang.org/dist/channel-rust-1.89.0.toml) 有三个目标，高于 tauri 2.11.3 所需 1.77.2。原生系统包、离线 WebView2、工具安装与可用空间仍待实核。
- [微软元数据](https://dotnetcli.blob.core.windows.net/dotnet/release-metadata/10.0/releases.json) 有 10.0.403 和 10.0.14，H 常规锁 f3753bd50fbc。MCR sdk 与 aspnet 对应标签均含 linux/amd64，索引 SHA-256 分别为 `212fe4cb74627d5adf9817a4088906ae3edff1bd853bb27565d4b46731efe61e` 与 `1a48394b6f29d3a32c79d9edecd4abda0ecbe8776d567dbfc4590ed6979c740c`。B3 复核实际解析值。H 的 uv.lock 为 a68795ba2d73。Docker Hub library/python 和 GHCR astral-sh/uv 清单与 Dockerfile 固定摘要一致，linux/amd64 子清单依次 `00af38ae2ed311628970782e8a2d7f014d8909dbc63cb97bc0a158187f4db045`、`05d3c6acac667aad3be434759f9715d77b41dbaed0f3db19a0e8bbecd818fe13`。
- [公开标准 runner 计费](https://docs.github.com/en/billing/concepts/product-billing/github-actions)与[下载权限](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)按此次核对。仅建议一次、标准 runner、零新增付费。两次上传各保留 1 天，日志另按仓库策略。设八包合计 S，分片与汇总合计约 2S 加收据和清单，汇总至少要容纳两份原始体积和解压空间，下载另计 S。每件低于 2 GiB 的程序限制仍不足以保证 14 GB 可用。实际包大小、存储额度、费用与一天内验收窗口不明时停在 B3 前。

## R9–10 / AC08 · 拟提交顺序与停点

仅 Owner 在另批的独立干净候选中逐笔核查。每笔除下列差异外一律沿用父级。未生成提交或活动文件。

1. 父 H，根 .gitignore 第 10–12 行，结果 `29b335c345f27c6948817a0b66eff5b47bd7722904e533896aec31ecf9624a05`。
2. 父 1，仅 [DEV8 第 2 步](../ARCH-REL-005-public-repository-privacy/tasks.md) 的 27 项及上文 F2，组摘要 `376ae81a494e2dbb7ac677bc29b52b3475624fda6734a36df40fe5588baa0d93`。
3. 父 2，以下首五项共 U5。原组 `5b8b6040e0079b9fcba0e446338d2c78bba94322f1e24900f2fab17501443085`，现组 `bc177ccf5a4614bc97cd5ce471080d1aeff856a0e8377c19dc87b35579e003df`。形成本地工具提交 T 后，独立核实完整 SHA 及内容。最后两项为本地手册，不提交。
4. 父 T，P 只新增 `.github/workflows/unified-packaging.yml`。预览摘要 `cd7efd537c25600134947545cabe76136efe27d8f224fc39882afbb9e9982df6`。实际内容将两处 UNPINNED_TRUSTED 替换为真实 T，逐字节重建核对并登记最终摘要。P 不自填 SHA。按[中文](../../docs/multiplatform-build-and-delivery.zh-CN.md)和[英文手册](../../docs/multiplatform-build-and-delivery.md)第 5 节仅快进推 main 一次。唯一入口仅手动，T 负责 gate，build 和 collect 核 P。其他 157 项、旧 SMA 试点、内部记录排除。
5. B3 另批后手动指定 P 一次。核对远端和事件、同一 run ID 与 attempt 的 JS、TS、Windows、Python、C#、NSIS、DMG、DEB，加 manifest.json 和 SHA256SUMS.txt。独立验证下载结果，另批隔离镜像加载，不部署、不重跑、不生成 Release。

```text
bb0a3c345c1c2e01c342c403633d14c23a5afcbe0423d8db6eef3266b0111fe5  .github/templates/unified-packaging.yml.in
bf8618dbb4470f44f826cddae4de5fc03135ec2e9fb43f70c6033c4265ac68f4  .github/scripts/unified-packaging/build.py
f581c8c8751a4894e17bc193666a176f66b2e749d6110b38ec1e2983cdbb86bf  .github/scripts/unified-packaging/packages.py
924ad8dd1274f1733d54a69f6cacec0d1eccf4350f30311fed9d585e7e2c27bb  .github/scripts/unified-packaging/release.py
3b8f6b22152be51cc05d18cd182fb73f5a2c9b595f2857b553a64e921ffce775  .github/scripts/unified-packaging/test_offline.py
63303f74b8f93c317bd8d32061f915345ba011613ac8a0e7b38b9bc1efbba72b  docs/multiplatform-build-and-delivery.md
5b689efa2009b3033a6ca2381b6c1656d840104d798094fd090d955b7ffa0c74  docs/multiplatform-build-and-delivery.zh-CN.md
```

## Development 自检与限制

- `python3 -B .github/scripts/unified-packaging/test_offline.py -v` 第一次扫描扩展误加到裸值组，第二次误拒 Python 插值，均退出 1。修正后仅排除指定变量插值形态，真实形态反例保留。最终 8 组全部通过，退出 0。覆盖合成手动 T/P、分支与仓库、错 SHA、浮动或替换 Action、额外入口、越权、意外触发、Windows 目录和首次上传前的敏感层、内包、静态资源及收据。H 的 478 份生产 Python 源码定向复查，0 拦截。未重扫全仓或历史。
- `python3 -B .github/scripts/unified-packaging/release.py preview-manual` 退出 0，经 ruby -ryaml 检查唯一手动触发、三个作业、只读权限，十段 Bash 经 bash -n 退出 0。未执行 PowerShell 或线上表达式。check-pins、render-manual 和 check-manual 缺 T 时均预期退出 1。后两者用 H 代 T 同样退出 1，H 不含可信工具。未用伪造提交启用。
- `python3 -B .local/ARCH-REL-006/B1/verify.py` 退出 0，复算摘要、扫描 33 项与预览、核四个源码编译和双语手册链接及 9 组相同 Bash 命令语法。只读 Git 设置 GIT_OPTIONAL_LOCKS=0、GIT_NO_LAZY_FETCH=1，git rev-parse、ls-tree、show、rev-list、merge-base --is-ancestor、git diff --cached --quiet、git diff --check -- docs/multiplatform* 均 0。前后状态排序摘要均为 `616551853781aa80fe6a36cae239ca45e26e3609872295825fbd3b0d8e3ae41d`，仅证路径与 XY。U5 和双语手册已整合正式工作树，未改应用、旧试点、Git/GitHub 配置或历史。无 Docker、托管构建、真实数据库、设备接入或发布。
- 临时目录 `.local/ARCH-REL-006/B1/` 留存候选、探针、构建输出与自检中间记录，用于复核。主会话另管 timer-r2。均在终验并确认正式整合与证据后清退。未启动常驻服务。回退仅恢复本次七项差异，保留 A 原先未提交的实现，不操作其他任务。


## developer_handoff · r2 B1 返工 1 · 2026-12-24（上海时间）

[QA1](checklist.md) 退回 F01–F03。仅本节替换首轮 U5、预览和手册摘要及受影响行为。HEAD 仍为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。下列已在正式树，packages.py 未改。U5 现为 `1fbb44dd0eb997b8967cd13eb25c2bf0d08a7f507a5de73997fd154e12cd68b8`，未启用的预览为 `ae223ac4701c7cb437b0cefd45140ebc78faf9f26ac95e5a01833ac9c82ba96d`。T、P 仍不存在。仅交 fresh-context Verification 定向复核 AC06、AC08 和相关摘要。

```text
b2aba3593ef76b5843c85ff82f1690e3f8a581e3720c0aad2a52733f224075a2  .github/templates/unified-packaging.yml.in
e21e3aaa9a89b6f26c7b864c2947d0da3082da0e0db6e2b8e15f793ac3c306eb  .github/scripts/unified-packaging/build.py
f581c8c8751a4894e17bc193666a176f66b2e749d6110b38ec1e2983cdbb86bf  .github/scripts/unified-packaging/packages.py
ec9b9f0bbb51f999f505c907fea3ad572aaaa9c93e2ba8f3480d2a84f398e440  .github/scripts/unified-packaging/release.py
dfb45f65a191a1f1f96f8c884b5fb4650542c7e7a8f591f2838f66113fce36ca  .github/scripts/unified-packaging/test_offline.py
054cb645309651f9fea5bbab696adbf2b4f7f7a2fae0856d9cef4093cfa033d4  docs/multiplatform-build-and-delivery.md
e90a8e4f9490063070e98a60312373d7ba4cac8883e3e2aefd68234fb2252232  docs/multiplatform-build-and-delivery.zh-CN.md
```

1. **F01** 模板矩阵设 fail-fast 为 true，两个上传步骤均要求 success() 和未取消。失败请求取消排队与运行中分片，取消生效后不启动后续上传。取消传播有延迟，不保证所有并发上传原子停止。已经上传或在途的制品可能可见，需保留证据交 Owner 决定，不擅自撤回。
2. **F02** stage 在复制前检查 DMG 整个挂载根、NSIS 解包目录及 DEB 数据区，DEB 单独用 dpkg-deb -e 提取控制区并扫描，缺控制文件拒绝。跳过符号链接，不访问外部目标，不执行维护脚本。新增合成用例覆盖挂载点同级 .env、外链目标隔离、缺控制区及敏感 postinst。
3. **F03** 双语第 5 节为 B3 单独填写 P、run ID、attempt、OUT。由 P 核验远端与清单、Windows 四件及内包、SMA 三个原生检查结果和版本。设置 SHA="$P" 后第 6 节只允许另批的隔离加载核对两镜像 ID、平台及入口。独立分隔现场文件生成步骤，B3 禁止执行。

定向自检均退出 0：

- `python3 -B .github/scripts/unified-packaging/test_offline.py -v Offline.test_manual Offline.test_native_before_upload Offline.test_part_before_upload` 三组通过。preview-manual 经 ruby -ryaml 核对矩阵及 bash -n 静态检查十段 Bash。
- `python3 -B .local/ARCH-REL-006/B1/rework.py` 核双语 11 段 Bash 一致及语法，仅用临时合成八包执行说明中的 Python 核验段，Windows 内层校验成功，错误 DMG 架构拒绝。只用合成 JSON 检查 jq 的两种入口和错误命令拒绝。未执行手册中的联网、Git 写入、部署或 Docker 命令。
- `git diff --check -- docs/multiplatform*` 退出 0。首轮交接和 r1 原文完整保留。未重做 AC05、官方核验、历史扫描或真实试包。B2、B3 仍未批准。合成样本自清退，rework.py 随原 B1 目录保留至终验，未新增常驻资源。

## r1 A 原文归档

下方标记后至末尾 SHA-256 为 `2909cc704873565b76832da47a829c74318004fa3dd78686305522eae367f415`。
<!-- ARCH-REL-006-r1-original -->
Task ID: ARCH-REL-006
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: ARCH-REL-006 r1 A 交主会话串行转 fresh-context Verification 复核 AC01–AC04。

# 统一打包 A 段

遵照[批准规格](spec.md)，按顺序核对构建来源与边界、实现非激活模板与脚本、离线模拟正反例、复核双语手册及范围。B、C、D 未批准。

## developer_handoff

ARCH-REL-006 r1 A 已整合至正式工作树，基线 HEAD 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，未提交。交接对象为本 tasks.md 与以下七个文件的当前字节。双语文档沿用工作树已有试点和部署说明，并将首批改为八包。既有 .github 试点未跟踪，未改动。其他并行改动和主会话索引不在本次开发差异中。

```text
fbea31684f5c4ffa20b408cf05400c531abd71a2cf3b3d349fbae0f78fc5545e  .github/templates/unified-packaging.yml.in
3ecd5611e4bdff412f4f394395c5fa87d3936924a80cec5fa297f56c00cecf93  .github/scripts/unified-packaging/build.py
73064f4fa199285ca8cb1ac672e82903f9b538c6365d1348fb04ea001cc09174  .github/scripts/unified-packaging/packages.py
53501ad03421c87fa100afb4b132b75690467ed9241282d14de717bb13539361  .github/scripts/unified-packaging/release.py
0d067bf864b6aaf8f0997fc8a27940759cd55ee1c45720afb2b4348bc8aa3a0d  .github/scripts/unified-packaging/test_offline.py
7f8bd1b09a45cef03b3df05cf28f6a1be324f1b9de81f7977432616a7b8b2c58  docs/multiplatform-build-and-delivery.md
232a0f7318d595a4effe9e2452cb5333e6ad85952486c2e35d3ab8c50ea66e6c  docs/multiplatform-build-and-delivery.zh-CN.md
```

- 模板串联可信入口、八项独立检出、汇总和正式专用写入。入口和写入从另一个审核固定的工具提交检出，核对其 HEAD，候选 SHA 由事件、远端 refs、批准值和本批身份关联。只有构建及只读汇总运行候选脚本。写入复核本批白名单、摘要、源、草稿与公开记录，单次创建后逐件上传读回。默认无可用远端入口。
- build.py 负责生产构建与来源，模板内保留原生检查。packages.py 核验静态文件、BE-017 内外包、镜像配置与逐层内容，汇总两份清单。release.py 承担事件验证、固定项检查和草稿操作，test_offline.py 通过内存请求桩记录写入计划。

## DEV self-check

在仓库根目录使用本机 Python 3.9.6 标准库和系统 Ruby、Bash，未安装依赖。

1. `python3 -B .github/scripts/unified-packaging/test_offline.py -v` 退出 0，四组通过。静态检查触发器、矩阵、依赖和写权限。事件表含开关缺失/关闭、手动 tag、错 SHA、错线、非 annotated、删除、强推、回退等。模拟八小样手动只汇总，正式为一次创建十次上传及摘要读回。缺件、重复目录、额外项、篡改、跨批、错源、敏感层、Windows 内包摘要错、显示版本错、已有草稿/公开记录、漂移和中断均停止，未覆盖或重试。
2. `python3 -B .github/scripts/unified-packaging/release.py check-pins` 预期退出 1，拒绝未固定项。以 `ruby -ryaml` 调用 YAML.load_file 解析模板并逐段 `bash -n -c` 检查 Bash run，退出 0。未执行 PowerShell 或 Actions 表达式。
3. `python3 -B -` 内联检查四文件 compile、双语相对链接与锚点、五段命令逐字相同并逐段 bash -n，退出 0。`git diff --check -- docs/multiplatform*` 退出 0。用 `git status --short .github docs/multiplatform* plans/ARCH-REL-006*` 和 `shasum -a 256` 核对未跟踪文件、范围和上述候选。活动目录仅原 sma-manual-build.yml。

## 边界和风险

A 没有联网、Git 写入、托管操作、真实构建、Docker、安装、数据库、设备或外发。目标环境尚不可用。B 前逐项审查手册所列 Action 和可信工具完整提交、工具链、锁、系统包、费用与保留期，移除正式触发和写作业后才可另批试包。C 依赖独立审核、受控变量与不可移动的 refs，事件字段、授权快照时效、草稿可见性、读回重定向和权限需实测。脚本无法保证服务端原子性或自行证明权限。敏感检查采用名称与内容模式，可能误判或漏检，Debian 特定安装历史仅豁免日志后缀，仍扫内容。真实镜像层格式、依赖文件、包大小、SMA 元数据和应用显示、原生安装、离线升级、许可和签名仍待分阶段核实。PW-006 r3 C 仍受阻。请独立复核本次 A，不据此启用、发布或部署。

临时资源已回收。合成样本通过 TemporaryDirectory 在 `.local/ARCH-REL-006/` 内按测试删除，未生成缓存或服务。该目录既有 timer-r1 由主会话管理，本次 Development 无保留临时资源。

## developer_handoff · r1 A 返工 1

QA1 于 2026-12-24 退回 F01–F03，原四组自检未识别这三项偏差。保留上轮证据和 [QA1 记录](checklist.md)。本次在同一正式工作树仅修改下列三项和本记录，未操作 Git。其余四个交付文件沿用上一轮摘要。交主会话另行安排 fresh-context Verification 定向复验。

```text
318638ccd569d0941abe48228a75378c7ea59b7ef2022c02eac5f0e35e2443a3  .github/scripts/unified-packaging/packages.py
0fcc9561d2f08a5097fcdf097319f10a411e56e41126f72d689e02e5df373f4e  .github/scripts/unified-packaging/release.py
17f76c56683efb170c6818c0aaf2638562658a824028bfd4bdb7a3205c6f28c0  .github/scripts/unified-packaging/test_offline.py
```

- F01 将裸值规则与字面量规则分开，允许 Python 变量和函数引用，保留带引号的敏感字面量、配置裸值、连接串、危险文件和原有内容检查。模式仍有误判或漏判风险，不能代替真实镜像审查。
- F02 分别核对 gate、draft 的唯一 ref 和 HEAD 比较值，并要求两作业使用相同完整 SHA。合成固定正例仅在内存。main、HEAD、短值和各位置漂移均拒绝。
- F03 手动事件单独构造，默认分支短名及完整 heads ref 均可，其他分支、tag、缺值均拒绝。仍要求运行 ref、预期 SHA 与检出一致。
- DEV 自检先用 `python3 -B -` 内存探针复现生产源码误报，仅统计位置与类型。修正后 `python3 -B .github/scripts/unified-packaging/test_offline.py -v` 退出 0，五组通过。另用 `python3 -B -` 调用 scan 核对生产 Dockerfile 指定的公开 Python 源码路径，跳过链接、隐藏、测试和 private 路径，478 个 .py 文件零拦截。未输出内容或敏感值。`shasum -a 256` 退出 0。
- 远端流程仍未启用。未联网或执行构建、Docker、服务、Git、安装、外发。测试临时样本已自清理，无新增保留资源。既有 timer-r1 仍由主会话管理。

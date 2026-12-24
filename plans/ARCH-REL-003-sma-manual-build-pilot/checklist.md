Task ID: ARCH-REL-003
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: Human Owner 于 2026-12-23 终验 ARCH-REL-003 r1 A。B 托管试包、C 离线实机验证均未批准、未执行，须分别另批。

# QA1 · SMA 手动试包本地验证

2026-12-23，独立 fresh context。依据[获批规格](spec.md)及[开发交接](tasks.md)核验正式工作树未提交候选。HEAD 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，前后两次核对交接列出的 8 项 SHA-256 全部一致。Darwin arm64，Node 22.19.0，Ruby 2.6.10 / Psych 3.1.0，系统 Bash 3.2.57(1)。

**A 段 qa_failed。** 本机可复现工作流校验失败后仍继续执行。没有托管运行证据，也未证明整批能在错误分支成功。B、C 未批准、未执行。

## F-QA1-001 · 分支和包选择检查没有可靠地终止作业

[工作流](../../.github/workflows/sma-manual-build.yml) 第 38–39 行用连续的 `[[ ... ]]` 判断分支和 SHA。在本机系统 Bash 3.2.57 下，即使启用 `-eo pipefail`，第一条判断为假仍执行第二条。用相同合法 SHA 代入，默认分支、其他分支和 Tag 三种首步退出码均为 0。该入口允许错误来源继续检出和构建。第 107 行 DMG 检查同样会在有两项时继续至复制首项，可能接受重复或链接来源。封存时只检查复制后的单个普通文件，不能补救原始选择错误。第 128、139 行也使用同类判断，Linux runner 未实测。

在仓库根运行以下只读复现。Ruby 驱动退出 0，打印子进程结果。首次按预期结果做断言的 Ruby 检查在错误分支处退出 1，随后分别用 Bash `-c` 与下列标准输入方式复核。第二组仅用数组和标记模拟后续复制，无真实包或文件读写。

```sh
ruby -ryaml -ropen3 - .github/workflows/sma-manual-build.yml <<'RB'
steps = YAML.load_file(ARGV[0])["jobs"]["build"]["steps"]
guard = steps.first["run"]
sha = "a"*40
base = {"GITHUB_EVENT_NAME"=>"workflow_dispatch","DEFAULT_BRANCH"=>"main",
        "GITHUB_SHA"=>sha,"EXPECTED_SHA"=>sha,"GITHUB_REF"=>"refs/heads/main"}
bash = ["/bin/bash","--noprofile","--norc","-eo","pipefail","-s"]
[{},{"GITHUB_REF"=>"refs/heads/dev"},{"GITHUB_REF"=>"refs/tags/v1.0.0"},
 {"EXPECTED_SHA"=>"b"*40},{"EXPECTED_SHA"=>"abc"}].each do |change|
  out,stat = Open3.capture2e(base.merge(change),*bash,stdin_data:guard)
  p [change,stat.exitstatus,out]
end
check = steps.find{|s|s["name"]=="Inspect DMG contents"}["run"].lines[1]
out,stat = Open3.capture2e(*bash,stdin_data:"packages=(one two)\n"+check+"echo would-copy-first\n")
p [stat.exitstatus,out]
RB
```

观察到首步依次为 `0, 0, 0, 1, 1`，预期为 `0, 1, 1, 1, 1`。双候选输出 `[0, "would-copy-first\n"]`，预期非零且无标记。返工需保证这些失败条件显式终止当前步骤，复验同一组输入并核对新候选摘要。无需触发托管作业。

## 逐项结果与证据

| 验收项 | 结果 | 核验内容 |
| --- | --- | --- |
| AC01 | 通过 | 核对已跟踪差异及未跟踪全文。工作流、两个脚本、两份 BUILD、两个 README 入口与根索引均在授权内。根任务索引、REL-002 终验及 PW 并行变更单独识别。SMA 产品、配置与锁文件未改。内联 Node 按文档目录检查本任务说明、规格、交接及新增索引和 README 行中 26 个相对链接，均可达。 |
| AC02 | 失败 | YAML 解析确认仅手动事件、一个必填 SHA、只读权限、三平台、非快速失败、检出事件 SHA 且不持久化凭据，各作业复核 HEAD。冻结 pnpm 与 Cargo 锁，构建后检查差异。汇总依赖构建成功，以 run ID 与 attempt 筛选并严格要求三目录，部分重跑不够三项时不能汇总。错误分支与 Tag 拒绝见 F-QA1-001。 |
| AC03 | 失败 | 核对 Vite、tsconfig 与 Git 中 CU 入口、样式，Tauri 调用 pnpm run build，三处版本均 0.1.0。候选指定 Node 22.19.0、pnpm 11.11.0、Rust 1.89.0、原生目标及格式。Windows 覆盖 offlineInstaller、解 NSIS 并检查载荷 PE 与离线资源，macOS 挂载 DMG 检查 plist、arm64 与签名，Linux 检查 DEB 元数据、ELF、glibc、WebKitGTK。DMG 筛选失败传播见 F-QA1-001。 |
| AC04 | 辅助程序通过 | Node 合成测试 16/16。有效样本读取清单、按三包字节独立复算三行 SHA-256、验证大小和拒绝覆盖。缺失、重复、多余、空、链接、越界、错提交、混批、错平台、错版本、篡改、空检查、错大小、错目标及输出冲突均无新成功清单。此结论仅覆盖脚本接收的文件，原包筛选缺陷见 AC03。 |
| AC05 | 通过 | 两版 BUILD 分列授权、输入、操作、结果、故障、保留与恢复，明确 B 前审查和固定 Action、C 隔离及升级限制。DEV 命令、候选、限制可追溯。对错误分支的 DEV 推演已被上述实测纠正。 |

下列本地检查均退出 0。另以 Ruby YAML 解析并断言事件、权限、输入、矩阵及依赖，9 个 Bash 步骤逐一使用 `bash -n -c` 通过。使用 Node 内置模块只读核对链接和本地缓存的 323 个锁定 crate 清单，未见声明的最低 Rust 版本高于 1.89，未覆盖全部依赖或实测编译。

```sh
git --no-optional-locks rev-parse HEAD
git --no-optional-locks status --short -uall
git --no-optional-locks diff HEAD -- CODE_INDEX.md automation-world/semantic-mapping-agent/README*.md
git --no-optional-locks diff --check HEAD -- CODE_INDEX.md automation-world/semantic-mapping-agent/README*.md
sed -n '/^[[:xdigit:]]\{64\}  /p' plans/ARCH-REL-003*/tasks.md | shasum -a 256 -c -
automation-world/semantic-mapping-agent/node_modules/.bin/tauri build --help
node --test .github/scripts/sma-artifacts.test.mjs
```

未安装依赖、联网、访问 GitHub、写 Git、运行真实构建、连接服务、3307 或设备。未核验托管表达式、runner 实际 Shell、PowerShell、外部 Action 和包布局。三平台真实产物、断网安装、启动、重开和升级均无结论。仅写本检查表，未修复实现。

合成测试已自行回收独占的 `.local/ARCH-REL-003/test-*`，无 QA 临时资源。协调者的 `.local/ARCH-REL-003/timer/` 保留至执行窗口结束，按流程由协调者处理。

# QA2 · A 段返工 1 定向复验

2026-12-23，新的 fresh-context Verification 按[规格](spec.md)复核[返工 1](tasks.md)。**A 段 AC01–AC05 通过，F-QA1-001 关闭，无剩余 A 段阻塞。** QA1 的 `qa_failed` 与复现记录保留。Human Owner 终验待定。

正式工作树仍为上述 HEAD，候选已整合、未提交。Darwin arm64，Ruby 2.6.10 / Psych 3.1.0，系统 Bash 3.2.57(1)。在仓库根执行下列检查，均退出 0。

```sh
git --no-optional-locks rev-parse HEAD
git --no-optional-locks status --short -uall -- .github CODE_INDEX.md automation-world/semantic-mapping-agent plans/ARCH-REL-003-*
git --no-optional-locks diff HEAD -- CODE_INDEX.md automation-world/semantic-mapping-agent/README*.md
git --no-optional-locks diff --check HEAD -- CODE_INDEX.md automation-world/semantic-mapping-agent/README*.md
sed -n '/^[[:xdigit:]]\{64\}  /p' plans/ARCH-REL-003*/tasks.md | shasum -a 256 -c -
```

8 项 SHA-256 全部匹配。工作流现为 `8770865ba83a466670d68a745639faf5f979adce465f9f8537a6646e4551b274`。用 `ruby -ryaml -ropen3 -rdigest - .github/workflows/sma-manual-build.yml` 内联检查，仅在内存去掉第 38、39、107、128、139 行末的 ` || exit 1`，复算得 QA1 摘要 `fe65f5810acad96119d88811546d90d29913d0aef5c4b411484045397cb114d1`。9 个 Bash 步骤均通过 `/bin/bash -n -c`。

按 QA1 的 Open3 方式解析实际 YAML，提取首步全文、DMG 和 DEB 步骤第 2 行及 DEB 第 13 行，与上述 5 行逐一比对。每组以 `/bin/bash --noprofile --norc -eo pipefail -s` 执行判断并追加 `echo continued`。19/19 符合预期，成功时仅输出标记，失败时退出 1 且无输出。未执行复制、挂载或解包。

| 判断 | 按顺序输入 | 退出码 |
| --- | --- | --- |
| 手动事件、分支与 SHA | 默认分支匹配、其他分支、Tag、错误 SHA、短 SHA、push | 0、1、1、1、1、1 |
| DMG、DEB 文件选择，各 5 例 | 单个普通文件、两个普通文件、QA1 的 `one two`、单个缺失路径、指向普通文件的现有符号链接 | 各 0、1、1、1、1 |
| DEB 依赖 | glibc 与 WebKitGTK 齐备、空 glibc、缺 WebKitGTK | 0、1、1 |

| 验收项 | QA2 结论 |
| --- | --- |
| AC01 | 通过。核对差异和未跟踪文件，五处判断之外的交付内容未变，沿用 QA1 链接结果。 |
| AC02 | 通过。错误来源和无效 SHA 均在首步终止。事件、权限、检出、锁与重跑条件沿用 QA1。 |
| AC03 | 通过。两处包选择及依赖检查均显式终止失败路径。三平台工具和包检查策略沿用 QA1 的本地静态证据。 |
| AC04 | 通过。两个脚本未变，复用 QA1 合成测试 16/16 及清单、三条摘要复算证据，未重复运行。 |
| AC05 | 通过。两版说明与入口未变，返工命令、摘要、结论和限制可追溯。 |

本轮仅写本清单。未联网、访问 GitHub、写 Git、修改环境、读取真实配置、接触 3307、服务或设备。B 托管试包、C 断网安装与启动均未执行，托管环境可用性、真实产物及升级结果仍待另批验证。

QA2 无临时资源，证据不依赖临时文件。保留协调者的 `.local/ARCH-REL-003/timer/` 供执行窗口计时，窗口结束由协调者处理。

# Human Owner 最终验收 · ARCH-REL-003 r1 A

2026-12-23（上海时间），Human Owner 在本会话明确“验收通过 ARCH-REL-003 r1 A”。本次接受 QA2 通过的返工 1 本地工作流、辅助程序、双语说明及 AC01–AC05 本地与合成验证。QA1 失败和 QA2 复验记录均保留。

协调者核对交付候选，7 个文件摘要与[交接记录](tasks.md)一致。共享 `CODE_INDEX.md` 新增并行任务的 Windows PowerShell operations 入口，仅在内存中去掉该行后，SHA-256 与原记录 `f84771f7efd068d9d1ec798c3ceedae62e4f4b6d870b56a35347665203f6f2d1` 一致。本任务交付内容未漂移。

本轮仅登记终验，未重测。Owner 要求暂不操作 GitHub、不推 Tag、不发布。B、C 均未授权，三平台真实构建、产物核验、断网安装、启动、重开和升级仍待另批验证。本轮无新增临时资源，任务资源由协调者收尾。

Task ID: ARCH-REL-008
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 2027-01-02 · Human Owner 已终验 r1 B1 本地提交与离线复核。协调者负责清退临时资源。B2 仅供预览，待另批，禁止操作 GitHub。
Workflow Mode: STD
Execution Mode: agent_team_same_session

## QA1 · B1 独立复核

在全新 Verification 上下文读取[批准规格](spec.md)、[开发交接](tasks.md)、正式工作树及提交。验收范围限 R1、R2、AC01、AC02。环境为仓库根目录、macOS 15.8.3 arm64、Git 2.50.1、Python 3.9.6、PyYAML 6.0.3。仅离线，未安装依赖。以下命令均退出 0，例外单列。

| 对象 | 独立核对值 |
| --- | --- |
| spec.md SHA256 | `356b3399bbd74ba1bb27c4b75415bcbb844f4a4f9aae93fd8662f82fb033aad7` |
| tasks.md SHA256 | `e4bc896a8668d99daeb3470711de54d57b91eb374040d7594fdcb40b570aced7` |
| P · 唯一父提交 | `6c8e0784f38358c5785d1e064150c22323555c9d` |
| S · 正式本地 main | `43ccce1817f80b7e5ab86e284ff92e2fba1f9936` |
| S 的提交树 | `d7e779852271b01c1d4c8b8c1bc30d6c3c2d0023` |

### AC01 · 通过

- **R1**　用 `shasum -a 256` 核对本任务两份输入及 [007 交接末表](../ARCH-REL-007-aw-independent-packaging/tasks.md)。007 tasks 的摘要为 `71ce58c2edda222bafdf744468ebafbe28c251d62f982d535369ce39e02b3e8f`，与 [A 独立 QA2 记录](../ARCH-REL-007-aw-independent-packaging/checklist.md)一致。A 九项来源可追溯。切换前 9/9 由 A QA2 和本任务 Development 的 R1 记录佐证。旧手册未提交，无法从 P 单独重算当时的两份文件。
- **版本区别**　用 `python3 -B -` 读取 S 的 blob，按末表复算 SHA256。六个实现文件原样匹配。首次核查对索引也要求原样相等，断言退出 1。复查 R2 允许的索引改动，S 的 AW 行含 LF 为 `170b9fa64a398444d34d5a0a6ebf062cc67816d52dd1abfedca08338a08201c4`。仅在内存把链接文字 `AW manual workflow` 换回 A 的 `AW manual candidate` 即重现末表 `90e526d1…bdd016`。按 R2 分开核验后退出 0。双语交付手册已更新，英文、中文在 S 中的摘要分别为 `5ed7e1a56935acfbddbb8e358d2f641dc4415790fab214e6b3975eb84b89e9cb`、`96feb723d08439211edadbc873d77057ec2cd2749bf0eb61f40387c50567fbfa`。
- **R2**　执行 `git branch --show-current`、`git show --format='%H %P %T' --stat HEAD`、`git rev-list --count "$P..$S"`、`git diff --name-status "$P" "$S"`、`git diff --numstat "$P" "$S"`、`git diff --check "$P" "$S"`。仅 1 笔，15 路径，+1337/-389。逐路径与[交接清单](tasks.md)及白名单比对一致。

| 操作 | 已核实路径 |
| --- | --- |
| A × 6 | `.github/scripts/aw-packaging/{build,packages,release,test_offline}.py`、`.github/templates/aw-packaging.yml.in`、`.github/workflows/aw-packaging.yml` |
| D × 2 | `.github/workflows/{sma-manual-build,unified-packaging}.yml` |
| M × 7 | `CODE_INDEX.md`、`automation-world/semantic-mapping-agent/BUILD{,.zh-CN}.md`、`docs/README{,.zh-CN}.md`、`docs/multiplatform-build-and-delivery{,.zh-CN}.md` |

用 `git ls-tree -r "$S" .github` 和 `git show "$P":.github/workflows/<旧文件>` 确认两份旧入口可从 P 读取，旧工具和模板保留，当前仅启用 AW 手动入口。双语说明区分本地切换、远端待批和无本次托管结果，列明 P、旧路径、停用命令、授权撤销、逐件下载及另批反向提交回退。索引只改 AW 与 SMA 条目。应用、锁、驱动、PW、治理文件未进入差异。

`git --no-optional-locks status --short -uall`、`git diff --cached --quiet`、`git diff --quiet "$S" -- .github automation-world docs`、`git diff -U0 CODE_INDEX.md` 确认暂存为空，正式源码已整合。工作树仍有 PW 75 路径，索引另有 Component environment selection 和 Python container settings 两处 PW 差异。根计划与任务目录索引未提交，007、008 任务记录未跟踪，S 无这两份任务目录。切换前暂存状态依据 Development 记录，QA 复核的是交接时的树与现状。

### AC02 · 通过

1. 用 `git archive "$S" .github/scripts/aw-packaging .github/templates/aw-packaging.yml.in .github/workflows/aw-packaging.yml automation-world/{semantic-mapping-agent,data-acquisition-agent,field-flow-studio}/{package.json,pnpm-lock.yaml,src-tauri/{tauri.conf.json,Cargo.toml,Cargo.lock}} | tar -x -C "$Q"` 导出至本任务 `Q=.local/ARCH-REL-008/qa`，21 个输入文件逐一与 S 的 blob 相同。在 Q 内执行 `python3 -B .github/scripts/aw-packaging/test_offline.py test`，12/12 OK。以 `python3 -B` 分别裸调用 build、release、test_offline 三个入口，只打印用法。
2. `python3 -B -` 内联执行四脚本 `compile` 和两份 YAML 的 `yaml.safe_load`。手动入口仅 `workflow_dispatch`，仅授予 contents、actions 的 read 权限，四个作业无提权。外部 Action 固定 40 位 SHA，所有 checkout 关闭凭据保留。正式模板在 workflows 目录外。矩阵关闭 fail-fast，汇总允许单件失败后继续，最终结果单独判断。正常上传单件与汇总均请求保留一天。
3. 在 Q 内另用 `python3 -B -` 将脚本目录加入 sys.path，以 `release.source` 传入手动 main、四字段同为 S 的授权、source=S、all/all、合成 run 123、attempt 1。在内存替代网络读写和输出，调用 `release.main('gate')`，确认 SMA、DAA、FFS 与 windows-2022、macos-15、ubuntu-22.04 正好九个唯一组合。以 `test_offline.Server`、TEST 文件名与应用声明版本生成合成包，调用 `release.reconcile`。全成功对照 9/9。逐个目标分别模拟 compile、inspect、upload 失败和单作业 cancelled，共 36 例，均仅八件成功，异常项无下载链接。用 `zipfile`、`hashlib` 单独读取每个成功 ZIP，核对制品 ID、两条目、来源、大小、记录及包摘要和两份汇总，全部一致。把实际 result 步骤中的汇总结果代入 success，分别代入 failed=0、1 并以 `bash -c` 检查，退出码依次为 0、1，符合预期。单项取消与整次运行取消分开处理。
4. `python3 -B -` 分别按 `git ls-tree -rt --name-only "$S"`、`git show` 与工作树路径解析七份 Markdown 的本地链接及标题或显式锚点。S 为 321 条含 12 个锚点，工作树 326 条含 14 个锚点，均无缺失。S 不依赖工作树中的 007 文档。用 `git grep -nE '\]\([^)]*/(sma-manual-build|unified-packaging)\.yml\)' HEAD -- '*.md'` 检出且仅检出 R2 明确保留的旧 SMA 链接，分别为 `plans/ARCH-REL-003-sma-manual-build-pilot/checklist.md:18`、`plans/ARCH-REL-006-unified-packaging-and-release-draft/spec.md:235`。未访问外链。

## QA1 交接时的验收边界

B1 独立结论为 `qa_passed`，无阻塞项。AC03–AC05 未授权、未执行。未访问 GitHub 或网络，未写 Git、推送、打标签、构建实际安装包、安装、部署或发布。离线结果不能证明远端状态、来源许可、可见性、预算、托管运行、真实下载或目标机可用性。

## QA1 交接时的临时资源

测试自动释放合成夹具，内存数据随进程退出释放。QA 未执行资源清退。保留 `.local/ARCH-REL-008/qa/` 的隔离输入和内部测试空目录，供终验前复核。Development 的 `.local/ARCH-REL-008/dev/` 与协调者的 `.local/ARCH-REL-008/timer/` 未改动。复验可由 S 和任务记录重建，无需依赖临时副本。终验并确认整合及证据持久化后，由协调者按实际占用定向清退。未创建分支、worktree 或服务。

## Human Owner 最终验收 · 2027-01-02

**`owner_accepted` 仅限 ARCH-REL-008 r1 B1**，覆盖本地提交 `43ccce1817f80b7e5ab86e284ff92e2fba1f9936` 和 AC01、AC02 的离线验证。协调会话转达 Human Owner 原话如下。

> 验收通过 ARCH-REL-008 r1 B1，清理临时资源。B2 具体要做什么？先给我看看，先不要操作 GitHub。

B2 仅预览方案，仍待另批。未授权访问 GitHub、推送或触发托管试包。本次仅记录终验决定，未重跑 QA，未新增临时资源。既有任务资源由协调者按授权定向清退。

Task ID: ARCH-REL-008
Revision: r1
Status: developer_handoff
Workflow Mode: STD
Execution Mode: agent_team_same_session
Owner Role: Development
Allowed Writers: Development
Handoff: 2027-01-02 · r1 B1 已整合至本地 main，交协调者安排 fresh-context Verification 复核 AC01、AC02。

## R1 · 2027-01-02

按[已批准规格](spec.md)仅实施 B1。正式工作树 main，父提交 `6c8e0784f38358c5785d1e064150c22323555c9d`。写入前 `git rev-parse HEAD`、`git status -sb`、`git diff --cached --stat`、`git diff -U0 CODE_INDEX.md` 均退出 0。暂存为空。A 的六个新文件尚未跟踪，两份手册和索引未暂存。另有根计划、任务索引、007/008 记录、大量 platform-world 修改与新增，以及索引 Component environment selection、Python container settings 两段 PW 差异，全部排除。

`python3 -B -` 读取 [007 tasks](../ARCH-REL-007-aw-independent-packaging/tasks.md) 末表九条，以 hashlib.sha256 逐项断言，索引只取含 aw-packaging.yml 的新增行含 LF。退出 0，9/9 匹配。先按 R2 切换，校验暂存树，再提交一次并复查实际树。

## R2 · 本地提交

S 为 `43ccce1817f80b7e5ab86e284ff92e2fba1f9936`，唯一父提交见 R1。提交树与最终预验树均为 `d7e779852271b01c1d4c8b8c1bc30d6c3c2d0023`。以下为 `git diff --name-status HEAD^ HEAD` 原始清单。新增六件沿用 A 字节，移除两个旧入口，保留旧工具和正式模板。双语说明区分本地切换、另批托管、下载复算与回退。

```text
A	.github/scripts/aw-packaging/build.py
A	.github/scripts/aw-packaging/packages.py
A	.github/scripts/aw-packaging/release.py
A	.github/scripts/aw-packaging/test_offline.py
A	.github/templates/aw-packaging.yml.in
A	.github/workflows/aw-packaging.yml
D	.github/workflows/sma-manual-build.yml
D	.github/workflows/unified-packaging.yml
M	CODE_INDEX.md
M	automation-world/semantic-mapping-agent/BUILD.md
M	automation-world/semantic-mapping-agent/BUILD.zh-CN.md
M	docs/README.md
M	docs/README.zh-CN.md
M	docs/multiplatform-build-and-delivery.md
M	docs/multiplatform-build-and-delivery.zh-CN.md
```

## DEV self-check · AC01 / AC02

以下检查均退出 0。根目录运行，R 依次取最终预验树和 S。

1. 以父版 CODE_INDEX.md 生成只替换 SMA 条目并加入 AW 行的补丁，执行 `git apply --cached .local/ARCH-REL-008/dev/index.patch`，`git add --` 仅列上表其余 14 路径。初验树 `33fbd912e7f3e3178f51ca3cbeb9ee26710b5173` 通过下述检查后，仅修改并重新暂存两份交付手册，明确制品 ID 取自 Actions 和清单下载链接。复跑 `git diff --cached --check`、`git diff --cached --name-status`、`git diff --cached -- CODE_INDEX.md`、`git write-tree`。核对 15 路径和索引行，排除计划、任务、PW 及其他差异。
2. `git diff --check 6c8e0784f38358c5785d1e064150c22323555c9d "$R"` 无报错。`python3 -B - "$R"` 内联用 `git ls-tree -rt --name-only` 和 `git show` 读取树，核验路径数、唯一 workflow、A 六件 SHA256、四脚本 compile、两份 yaml.safe_load、仅 workflow_dispatch 及 contents/actions read。逐个解析七份变更 Markdown 的本地链接并核对目标及锚点，321 处无缺失。
3. `git archive "$R" .github/scripts/aw-packaging .github/templates/aw-packaging.yml.in .github/workflows/aw-packaging.yml automation-world/{semantic-mapping-agent,data-acquisition-agent,field-flow-studio}/{package.json,pnpm-lock.yaml,src-tauri/{tauri.conf.json,Cargo.toml,Cargo.lock}}` 经 tar 解至任务 dev 目录下对应 R 子目录。于该目录执行 `python3 -B .github/scripts/aw-packaging/test_offline.py test`，两次均 12/12 OK。覆盖九个唯一目标、fail-fast 关闭、Action 固定、检出不留凭据，模拟单件编译、检查、上传失败或取消时仍能提取其余八件并对账摘要。模拟不证明托管下载。
4. 预验后以 main、父 SHA 与 write-tree 三项断言保护 `git commit -m "Switch local packaging to the manual AW trial workflow"`。仅一次，15 文件 +1337/-389。`git rev-parse HEAD HEAD^ 'HEAD^{tree}'` 符合上述记录，`git rev-list --count HEAD^..HEAD` 为 1。按 S 重跑第 2、3 项。`git diff --cached --quiet` 为空，`git status --short -uall platform-world` 前后 75 路径，`git diff -U0 CODE_INDEX.md` 仍保留两处 PW 差异。任务记录留在工作树。
5. `git grep -nE '\]\([^)]*/(sma-manual-build|unified-packaging)\.yml\)' HEAD -- '*.md'` 仅余历史 SMA 断链两处，按批准保留。分别为 `plans/ARCH-REL-003-sma-manual-build-pilot/checklist.md:18` 和 `plans/ARCH-REL-006-unified-packaging-and-release-draft/spec.md:235`。分别用 `git show HEAD^:.github/workflows/sma-manual-build.yml` 和 `git show HEAD^:.github/workflows/unified-packaging.yml` 只读成功。

## developer_handoff

交独立 Verification 以 r1 B1 的 S 和父提交复核，任务记录不在 S。正式源码已整合。仅离线本机静态与合成检查，未访问网络或 GitHub，未推送、打标签、发布、原生构建、安装或接触真实环境。远端状态未知，托管可用性、费用、公开风险、许可与九件实际结果未验证。B2 仍待另批，无 QA 或终验结论。

临时测试夹具已自动回收。保留 `.local/ARCH-REL-008/dev/` 中索引补丁及三个树的测试输入副本，供复查，终验且记录持久化后由协调者定向清退。未创建分支、worktree 或服务。

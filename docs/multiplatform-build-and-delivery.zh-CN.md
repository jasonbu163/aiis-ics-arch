# 多平台自动构建与版本交付设计

[English](multiplatform-build-and-delivery.md) · [源码版本模型](../README.zh-CN.md#源码版本模型)

**本地入口已切换。** ARCH-REL-007 r1 A 仅验证了离线候选。B1 在本地保留一个 AW 手动入口。尚未推送或验证远端，也没有九件托管试包结果。[SMA 指南](../automation-world/semantic-mapping-agent/BUILD.zh-CN.md)沿用同一入口。

旧 SMA 三包和 PW+SMA 八包入口均已退出。首次八包托管运行曾因 PW JS 检查失败停止。ARCH-REL-003 清单和 ARCH-REL-006 规格中的旧 SMA 链接保留历史原文。可从切换前的父提交只读查看两份工作流。

```sh
git show 6c8e0784f38358c5785d1e064150c22323555c9d:.github/workflows/sma-manual-build.yml
git show 6c8e0784f38358c5785d1e064150c22323555c9d:.github/workflows/unified-packaging.yml
```

推送前可停用该候选。推送后先撤销试包授权。恢复须另获 Owner 批准，复核父提交反向差异，用新提交恢复入口及手册，保留历史。

## AW 独立打包

[手动工作流](../.github/workflows/aw-packaging.yml)与[未启用的正式模板](../.github/templates/aw-packaging.yml.in)共用[构建](../.github/scripts/aw-packaging/build.py)、[验包](../.github/scripts/aw-packaging/packages.py)及[来源和草稿控制](../.github/scripts/aw-packaging/release.py)。SMA、DAA、FFS 各自构建 Windows x64 NSIS（内置离线 WebView2）、macOS ARM64 DMG 和 Linux x64 DEB。CU 和共享源码仅作依赖。排除 PW、DS、AIW 和独立运行时。

1. **A · 仅本地。** 在已有 Python 3.9+ 和 PyYAML 的仓库根目录执行 `python3 -B .github/scripts/aw-packaging/test_offline.py test`。合成 ZIP 演练交付流程，原生兼容性仍须验证。
2. **B2 · 待另批。** Owner 核对目标仓库、受保护的 main、唯一待推提交 S（40 位小写十六进制）、公开风险、依赖许可、费用、超时与保留期（制品申请一天）。获批后仅 Owner 手工快进 main 至 S，核实入口与 SHA，确认变量无冲突。将 Actions 变量 `AW_REVIEWED_WORKFLOW` 设为 S，`AW_APPROVAL` 设为 `{"workflow":"S","tools":"S","commit":"S","source":"S"}`，四处 S 全部替换。保持 `AW_DRAFT_ENABLED` 关闭。在 Actions → AW trial packages → Run workflow 选 main，填 `source=S`、`app=all`、`platform=all`，仅一次，目标为九件 TEST。若分支变化或响应不明，停下核对。结束、取消或中断后撤销并核对两个变量的授权。
3. **C · 另批。** 核验工具与 Action 来源、分支和不可变标签保护、工作流内容及受保护的 `aw-release` 环境。所有 `TRUSTED_COMMIT` 替换为同一审核版工具完整 SHA，审查后才启用正式模板。此入口的 `AW_APPROVAL` 填 `tools`、`commit`、`object`、`tag`（全新 vX.Y.Z）及 `previous`（此前最高安装版本，不带 v）。仅批准窗口内设 `AW_DRAFT_ENABLED=true`，结束后关闭。仅 Owner 快进 release/X.x.x 并推送新附注标签。隔离检出内将前端包、Tauri、Cargo 及自身锁项映射为 X.Y.Z。禁止移动标签或旧版补发。
4. **D · 另批。** 核对界面版本、升级与数据保留、无源码时 SMA 配置发现、DAA 点表导出、模拟 S7、FFS 标识 `com.aiis.ics.controlagent`、Linux 依赖、Snap7 与 WebView2 许可、签名及公证。仅 Owner 手工公开选定的包，现场部署另批。

逐件下载并复算包的 SHA256，对照 `receipt.json` 核实来源、版本、原生检查、run、attempt和字节数。另将 Actions 运行记录中的制品 ID 与汇总清单的下载链接逐项比对。各成功作业上传 `aw-<app>-<platform>-<attempt>`，内含单包及记录。汇总给出下载链接，列出失败、取消、缺件和未选项。逐包解压，对照 `summary-<attempt>` 内的 `SHA256SUMS.txt` 与 `manifest.json` 核对。八成功一失败时仍可下载八件，整次运行失败。可信的正式首次尝试可创建一份标明缺项的草稿，包含八件及两份报告。全失败、整次取消、证据缺失或汇总不可信时禁止创建草稿。汇总中断后各件保留到期。

重试须另批。环境故障经核实后，在过期前对同一运行选择 **Re-run failed jobs**，禁止重跑成功项。报告保留原成功记录及尝试历史。重试不能新建或更新草稿。已有发布、结果未知、写入中断均停下复核。补件前核对差异并另批。源码或工作流变化后须重新定版。

---

## 历史八包设计（以下旧命令已退出，请勿执行）

下文第 1–6 节保留早期试点和当时的审批顺序。其操作命令与齐套规则均不适用于 AW 候选。

## 1. 先确定版本和交付范围

| 身份 | 确定方式 |
| --- | --- |
| 源码 | 继续使用全仓 `vX.Y.Z`。仅 Human Owner 经单独批准可手工快进对应维护线（如 `release/1.x.x`）和发布不可变的 annotated tag。记录解引用后的完整 commit。流水线不得创建、移动、删除或重建 tag，不给历史版本补发包。 |
| 应用 | 多个 AW 应用仍声明 `0.1.0`。正式构建在隔离副本中用去掉 v 的版本统一显示和安装版本，保留原声明及映射。读回包元数据与应用显示值，对照上次安装版本。格式无法表达、升级顺序倒退或值不一致即拒绝，仅改文件名无效。 |
| 批次 | 每次运行及重试有唯一批次号。手动试包以 commit 和批次标识，禁止冒用正式版本。同一批包必须来自同一获准 commit 和批次。 |

沿用 `config-api` 的锁定依赖、并行矩阵与集中汇总思路。每次先冻结必选清单，每项指定应用、系统、架构、格式和验证要求。另列暂缓项与原因。不得在失败后把必选改为可选。

## 2. 首批固定八包

[ARCH-REL-006 r2](../plans/ARCH-REL-006-unified-packaging-and-release-draft/spec.md) 已终验 A，当时只批准 B1 本地准备与官方来源只读核验。[模板](../.github/templates/unified-packaging.yml.in)在 workflows 目录外。现在推 tag 不会运行它。手动入口只接受默认分支完整 SHA，不接受 tag。八个只读构建全成功才汇总，任一失败或缺件、重名、额外、跨批、错源、敏感内容或摘要不符均停止。

- PW JS、TS 分别用自己的锁文件冻结安装、生产构建。各 ZIP 根含 index.html 和资源，API 为同源 /api/v1，关闭 mock 和演示账号。
- PW C# + JS Windows x64 自包含外层 ZIP 保存 [BE-017](../platform-world/backend-csharp/scripts/package-windows.ps1) 原 ZIP、同名 .sha256、manifest.csv、runtime.example.json。内含双语说明。内嵌 JS 的来源及逐文件摘要汇总见 metadata.frontend 和 staticDigest，不默认等同独立 ZIP。
- Python 与 C# 各一份 linux/amd64 生产镜像 docker save tar，无镜像推送。清单记录实际基础摘要、来源、镜像 ID、入口及 tar 摘要。
- SMA 同源 CU 与依赖，Windows x64 NSIS EXE 内含离线 WebView2、macOS ARM64 DMG、Linux x64 DEB。未做发行签名或公证，可能有本机临时签名。版本映射只在独占检出中修改 Tauri、npm、Cargo 及本包锁项，实机显示另验。

## 3. 分批验证

下表单列 AW 原生验证和 PW 复用边界。

| 候选 | 当前依据与下一步原生验证 |
| --- | --- |
| 1 · SMA | [已启用打包](../automation-world/semantic-mapping-agent/src-tauri/tauri.conf.json)，[默认配置查找](../automation-world/semantic-mapping-agent/src-tauri/src/config/mod.rs)仍引用编译目录。验证无源码机器上的离线首装、配置发现、退出重开、保留配置升级。 |
| 2 · DAA、FFS | 逐项评估首批三个目标。两者均启用 `rust-snap7-driver`，须验证驱动加载、模拟通信及 Snap7 再分发许可。DAA 依赖 [TIA 导入库](../automation-world/data-acquisition-agent/src-tauri/Cargo.toml)，[点表导出](../automation-world/data-acquisition-agent/src-tauri/src/services/catalog_export.rs)在非 Unix 返回不支持，须复核导入导出。FFS 升级须保持 [应用标识](../automation-world/field-flow-studio/src-tauri/tauri.conf.json) `com.aiis.ics.controlagent`，验证默认编辑器与旧兼容入口分离。 |
| 3 · DS | 先测 macOS ARM64 动态库随包加载。[原生构建](../automation-world/device-simulator/runtime/build.rs)只接受该目标，且[打包关闭](../automation-world/device-simulator/src-tauri/tauri.conf.json)。Windows x64 和 Linux x64 均须先移植，当前不可交付。 |
| 3 · Field Flow Rust | [独立运行时](../automation-world/field-flow-rust/BUILD.zh-CN.md)依赖 Unix IPC、文件锁和信号。macOS ARM64 与 Linux x64 候选用 tar.gz 保留执行权限，验证解压、子进程回收与锁释放。Windows x64 ZIP 需先移植，当前不可交付。排除测试夹具。 |
| 1 · PW | [部署组合](../platform-world/deployment/README.zh-CN.md#部署组合)将 JS 或 TS 的 `dist/` 内容交给 `wwwroot/`。按构建输入、模块、权限和 API 合同判断复用。Python 使用应用或维护镜像，C# 有 Linux 容器与 Windows x64 自包含 ZIP。各交付入口分别核验，托管验证待另批。 |

四个桌面应用均引用 [CU 共享源码](../automation-world/console-ui/README.zh-CN.md)。构建时取同一 commit 的应用及全部共享依赖，使用各工程自己的锁文件。本批排除 CU 单发、Python 原生包、其他架构和格式。Linux ARM64、AppImage、RPM、MSI 和具体国产系统待明确需求后另验。单个 Rust 服务的 musl 或静态 CRT 经验不能证明 Tauri 兼容。

Windows 需在断网机器验证 WebView2 安装，macOS 需核验签名和公证，Linux 需核对目标 glibc 与 WebKitGTK。试点前重查工具版本、平台要求和许可。

## 4. 从试点到现场

1. **另批 SMA 托管试包和离线实机验证。** 先确定最低 Windows 版本、Linux 基线、ARM64 需求和测试产物保留期。在隔离 profile 中只用模拟回环，禁用真实采集和上报。保留各目标离线安装、启动、重开、升级前后配置对比与卸载影响记录。应用打开时自动采集、随系统启动、无人登录服务须分别验证。
2. **另批正式发布。** 分别审议 tag 工作流、托管写权限、签名主体与证书、具体版本发布。复核必选清单、原生验证记录、分发许可、签名和摘要后再决定公开。
3. **另批现场采用。** 安装目录与可写 profile 分离。升级前停写并确认进程退出，备份配置、数据库及队列，核对应用身份、profile 路径和数据兼容性。升级后复核历史与未发送记录，再按授权启用。禁止用空库替换历史。若旧程序不能读取新数据，停止直接降级，保留原件并另批恢复方案。

## 5. Human Owner 操作顺序

**当时仅授权第 1 步与第 2 步的 B1。** 以下命令按 Bash、仓库根目录、独立干净检出编写。每段单独确认，任何报错、空值或预期不符立即停止。示例变量用原批准记录替换。

1. A 离线复核。运行 `python3 -B .github/scripts/unified-packaging/test_offline.py -v` 应为 OK。`python3 -B .github/scripts/unified-packaging/release.py check-pins` 应拒绝未固定的依赖。
2. **B1 只做准备。** 在仓库根目录运行下列预览。预期只有 workflow_dispatch、gate、八项 build 和 collect，contents 只读。七类 Action 固定完整 SHA。保留两处 UNPINNED_TRUSTED，预览不可启用。正式模板的 check-pins 仍应失败。历史已公开内容、新增差异、日志与制品分别审查。遇未排除的凭据、客户数据、许可问题或未知费用立即停，禁止试用凭据。

```bash
python3 -B .github/scripts/unified-packaging/release.py preview-manual
```

**B2 另批后由 Owner 执行。** 对照 [B1 清单](../plans/ARCH-REL-006-unified-packaging-and-release-draft/tasks.md)，在单独授权的干净候选检出从 H 逐笔提交三条忽略规则、精确 27 项、统一模板及四个脚本。末笔为 T。仅取核定的混合段，逐笔核对父级、文件摘要和提交身份。原工作树未跟踪的 SMA 试点保持原位，不复制到候选。排除手册、内部记录和其它改动。先人工审核 T 的五个工具文件，再填 T 的完整 40 位小写 SHA。使用 LF 检出。以下命令仅在 HEAD 为 T 且无旧入口时生成一个文件。

```bash
set -euo pipefail
T='APPROVED_TOOL_COMMIT'
TOOL=.github/scripts/unified-packaging/release.py
test "$(git rev-parse HEAD)" = "$T"
test ! -e .github/workflows
preview=$(python3 -B "$TOOL" render-manual --trusted "$T")
mkdir .github/workflows
printf '%s\n' "$preview" > .github/workflows/unified-packaging.yml
```

人工核对唯一入口、固定引用和权限，仅提交该文件为 T 的唯一父级后继 P。填入批准的 P。在同一 Bash 会话执行下列检查，成功应无报错。确认拉取和推送地址均唯一且为目标公开仓库，远端 main 仍为 H，复核保护规则、批准范围和全部差异。任何漂移都停止。

```bash
P='APPROVED_WORKFLOW_COMMIT'
H=fb5498572c03d76dfaa472e4ac24d1aa53d76b6e
test "$(git rev-parse HEAD)" = "$P"
git merge-base --is-ancestor "$H" "$P"
python3 -B "$TOOL" check-manual --trusted "$T"
git diff --stat "$H" "$P"
git remote get-url --all origin
git remote get-url --push --all origin
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$H"
```

Owner 逐笔确认后仅快进推 main 一次，预期远端为 P，无自动运行。

```bash
git -c push.followTags=false push origin "$P:refs/heads/main"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$P"
```

**B3 另批。** 确认公开可读、标准托管 runner、零新增收费、分片和汇总各保留 1 天，日志沿用仓库策略。复核容量、依赖与远端 main=P 后，Owner 在 Actions → Unified packaging → Run workflow 选择 main，expected_sha 填 P。仅一次。确认 run ID、attempt、事件与检出 SHA，下载同批 delivery-SHA-runID-attempt 至空目录。 解开外层 Artifact 到 OUT，根目录恰好十件。矩阵失败会请求取消排队与运行中的分片，取消生效后不得新启上传。在途及已上传件仍可能可读，保留证据交 Owner 处置，不自动重试或拼批。

在审核过的 P 干净检出根目录重新填写 P、run ID、attempt 和 OUT 绝对路径。脚本核对八包、Windows 内 ZIP、同名 .sha256、manifest.csv 和 runtime.example.json 四件，逐文件复算内包，核对样例及内嵌 JS。SMA 采用 P 中声明的版本，交叉核对三平台回执与实际运行步骤。

```bash
set -euo pipefail
P='APPROVED_WORKFLOW_COMMIT'
RUN_ID='APPROVED_RUN_ID'
ATTEMPT='APPROVED_ATTEMPT'
OUT='/absolute/empty-directory-after-download'
[[ "$P" =~ ^[0-9a-f]{40}$ && "$RUN_ID" =~ ^[1-9][0-9]*$ && "$ATTEMPT" =~ ^[1-9][0-9]*$ ]]
test "$(git rev-parse HEAD)" = "$P"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$P"
python3 -IB - "$P" "$RUN_ID" "$ATTEMPT" "$OUT" <<'PY'
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path('.github/scripts/unified-packaging').resolve()))
from packages import APP, inspect
from release import REPOSITORY, TARGETS, filename, inventory, require
p, run, attempt, dest = sys.argv[1:]
out = Path(dest)
m = json.loads((out / 'manifest.json').read_bytes())
require(m['repo'] == REPOSITORY and m['tag'] == '' and m['commit'] == p
        and m['batch'] == '-'.join([p, run, attempt]), 'wrong source or attempt')
hashes = inventory(m, out)
rows = {r['file']: r for r in m['packages']}
require(len(rows) == len(m['packages']) == 8, 'package count')
v = json.loads(Path('automation-world/semantic-mapping-agent/package.json').read_bytes())['version']
for key in TARGETS:
    name = filename(m, key)
    row = rows[name]
    require(row['sha256'] == hashes[name] and row['bytes'] == (out / name).stat().st_size, 'package')
    if key == 'windows':
        facts = inspect(out / name, key, m)
        require(facts['staticDigest'] == row['staticDigest'], 'inner JS')
    if key in ('nsis', 'dmg', 'deb'):
        meta = row['metadata']
        require(row['target'] == TARGETS[key][1] and meta['identifier'] == APP and
                meta['declared'] == meta['display'] == meta['installer'] == v, 'SMA version or target')
        expected = {'nsis': 'NSIS extracted, SMA AMD64 ' + v, 'dmg': 'DMG mounted, SMA ' + v + ' arm64',
                    'deb': 'DEB SMA ' + v + ' amd64'}[key]
        suffix = meta['checks'][len(expected):]
        require(meta['checks'].startswith(expected) and
                ((key == 'dmg' and not suffix) or (key == 'deb' and suffix.startswith(' ')) or
                 (key == 'nsis' and suffix.startswith((', offline ', '.0, offline ')))), 'SMA architecture')
        print(name, meta['checks'])
print('8 verified, Windows inner package verified')
PY
cd "$OUT"
SHA="$P"
```

预期八包核验成功。在 Actions 对应 run 与 attempt 的三个原生检查步骤逐项核实成功结果与回执。NSIS 解出离线 WebView2 和 AMD64 主程序，ProductVersion 允许末尾 .0。DMG 只读挂载，核对 Info.plist 与 lipo 的 arm64。DEB 核对 dpkg-deb 的 Version、amd64 和主程序 ELF x86-64。缺少对应原生步骤证据即停，回执本身不证明原生安装。接着仅执行第 6 步的文件核对命令，期待八项 OK、tag 为空且无 Release。镜像加载另批，仅执行第 6 节第一段，然后停止。B3 跳过 3–5、7 和现场文件生成。

3. C 另批且 B 通过后，审查候选工作流及受信任脚本、只读构建、写入权限、保护分支和 tag、禁止移动删除及未授权创建、变量修改权和审批记录。缺任一保证停在 B。启用经审核的正式模板。仅 Owner 在 Settings → Secrets and variables → Actions → Variables 登记 RELEASE_REPO（owner/repo）、RELEASE_TAG（vX.Y.Z）、RELEASE_COMMIT（完整 SHA）、RELEASE_LINE（如 release/1.x.x）、SMA_PREVIOUS（前版安装版本，去 v）。最后才设 RELEASE_ENABLED=true，缺失或关闭时跳过 tag 作业。每版另批。先核对 origin 指向获批仓库、候选属于 main、维护线已存在且仅能快进、远端无同名 tag。

```bash
set -euo pipefail
SHA='APPROVED_FULL_SHA'
TAG='APPROVED_TAG'
LINE='APPROVED_LINE'
git remote get-url origin
[[ "$SHA" =~ ^[0-9a-f]{40}$ && "$TAG" =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]
test "$LINE" = "release/${BASH_REMATCH[1]}.x.x"
git fetch --no-tags origin main "$LINE"
test "$(git rev-parse "$SHA^{commit}")" = "$SHA"
git merge-base --is-ancestor "$SHA" origin/main
git merge-base --is-ancestor "origin/$LINE" "$SHA"
remote_tag=$(git ls-remote --tags origin "refs/tags/$TAG")
test -z "$remote_tag"
```

4. 仅 Owner 按本版批准快进维护线。远端顶点须为批准 SHA。禁止强推、补发旧版本或重建 tag。

```bash
git -c push.followTags=false push origin "$SHA:refs/heads/$LINE"
test "$(git ls-remote origin "refs/heads/$LINE" | cut -f1)" = "$SHA"
```

5. 核对变量后由 Owner 建 annotated tag，只推这一条。远端两行应分别对应 tag 对象和批准 SHA。禁止批量推送。

```bash
git tag -a "$TAG" "$SHA" -m "Approved $TAG"
test "$(git cat-file -t "$TAG")" = tag
test "$(git rev-parse "$TAG^{commit}")" = "$SHA"
git -c push.followTags=false push origin "refs/tags/$TAG:refs/tags/$TAG"
git ls-remote origin "refs/tags/$TAG" "refs/tags/$TAG^{}"
```

6. Actions 查看本次 SHA、run ID、attempt 和八个矩阵结果。Releases 仅应出现一份绑定现存 tag 的 Draft。核对正文限制、签名状态和十件资产，下载全部资产到空目录并进入该目录。与批准记录比对下方输出，八项摘要均应 OK。

```bash
jq '{repo,tag,commit,batch,packages:[.packages[]|{file,target,bytes,sha256,metadata}]}' manifest.json
test "$(find . -maxdepth 1 -type f | wc -l)" -eq 10
jq -e '(.packages|length)==8 and ([.packages[].file]|unique|length)==8' manifest.json
diff -u SHA256SUMS.txt <(jq -r '.packages[] | "\(.sha256)  \(.file)"' manifest.json)
shasum -a 256 -c SHA256SUMS.txt
```

7. 确认结束后关闭开关。已有草稿或公开记录、上传中断、结果未知时停止，保留草稿与诊断，人工另批处置，禁止覆盖和自动重试。确认未创建草稿且原批准仍有效才可全量重跑，新 attempt 不混用旧件。改源码需新版本。D 逐版另批后仅由 Owner 手工公开。

## 6. 另批后的隔离镜像核对

仅另批后在空白隔离 Docker 环境、已验证的 OUT 内执行。B3 使用上面的 SHA="$P"，正式版另用批准的 SHA。必须核对两个不同的完整镜像 ID、平台和入口，不能拿 tar 摘要代替 ID。

```bash
jq -e --arg sha "$SHA" '.pwImages | .commit==$sha and .platform=="linux/amd64" and .csharp!=.maintenance' manifest.json
for key in csharp maintenance; do
  component=csharp
  if [ "$key" = maintenance ]; then component=python; fi
  docker load -i "$(jq -er --arg c "pw-$component" '.packages[]|select(.component==$c)|.file' manifest.json)"
  id=$(jq -er --arg k "$key" '.pwImages[$k]' manifest.json)
  test "$(docker image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' "$id")" = "$id linux/amd64"
  docker image inspect "$id" | jq -e --arg k "$key" '.[0].Config |
    if $k=="csharp" then .Entrypoint==["dotnet","AIIS.Backend.Api.dll","--aiis-container"]
    else ((.Entrypoint // [])==[] and .Cmd==["python","main.py"] and .WorkingDir=="/app") end'
done
```

**B3 到此停止。** 仅现场另批后把 SITE 设为既有私有 site 绝对路径，并在上一级生成私有普通文件。

```bash
SITE='/absolute/private/site'
test -d "$SITE"
file="$SITE/../PW-images.json"
test ! -e "$file" && test ! -L "$file" || exit 1
(umask 077; set -C; jq -c '.pwImages | {commit,platform,csharp,maintenance}' manifest.json > "$file")
test -f "$file" && test "$(wc -c < "$file")" -le 1024
```

依部署组合只选一个前端和一个在线后端。另备 MySQL、适用代理、Docker、配置、证书及凭据。镜像不含完整离线环境，前端和 Python 应用仍可能从源码构建。只在另批窗口使用一次性 Python 容器执行 Alembic，完成退出并收权。C# 不建表。PW-006 r3 C 仍受阻，镜像不覆盖 ARM64。

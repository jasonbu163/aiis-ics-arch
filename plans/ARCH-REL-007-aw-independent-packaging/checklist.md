Task ID: ARCH-REL-007
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-REL-007 r1 A 离线候选。协调者负责清理临时资源，PM 准备 B 阶段规格待审。暂不操作 GitHub。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# QA1 · r1 A 独立离线验证 · 2027-01-02

**结论为 `qa_failed`。** 合成明文凭据通过验包，未结束或无法识别的作业被当成已失败并允许创建部分草稿。两项均由本地模拟复现。没有外部写入，也没有环境阻塞。Human Owner 尚未终验。

## 验证基线

- 按[获批规格](spec.md)第 4 节和[交接记录](tasks.md)的 `developer_handoff` 独立验证。正式工作树 `main` 基线为 `6c8e0784f38358c5785d1e064150c22323555c9d`，候选已整合，未暂存、未提交。交接时 `tasks.md` SHA256 为 `57f4d78a1d6b9efb4c4c5adfb9c121c3dcc56330d3d68c3f6b7db159679b7b7c`。九项摘要全部匹配，`CODE_INDEX.md` 仅计算 AW 新增行及 LF。
- 仓库根目录，Darwin arm64，Python 3.9.6，PyYAML 6.0.3。全新 Verification 上下文复核工作流、模板、四个脚本、双语差异、索引及三款应用的真实声明。只改本清单。并行 PW 差异及协调者维护的任务索引未计入 Development 候选。

## AC01–06

| 编号 | 结果 | 独立证据 |
| --- | --- | --- |
| AC01 | 通过 | 两份 YAML 可解析。手动只接受默认分支审核版，只有读取权限。16 种筛选的目标集合、TEST 命名和未选项均正确，完整矩阵为 9 个唯一目标，无 PW 步骤。模板仅在 workflows 外。检查附注对象、解引用、维护线、上版及创建事件，含错仓、移动、删除、轻量标签、旧版等拒绝用例。另测 8 种非法来源均拒绝。 |
| AC02 | 失败 | 核对三种原生目标、命名、离线 WebView2 配置、CU 与 shared 路径、DAA/FFS 驱动、FFS 标识、锁定命令。隔离声明副本可映射版本，错架构、标识、版本、缺 WebView2、构建中锁漂移及坏摘要等负例通过。明文凭据漏检见 F1，工具版本差异见附加观察。 |
| AC03 | 通过 | 矩阵关闭 fail-fast，各项独立上传。逐个从清单链接取内存 ZIP，解压后独立用 hashlib 复算字节数、记录及摘要。全成 9 件。DAA Windows 编译、验包、上传分别失败时均为 8 成 1 败，草稿模拟写入 8 件和 2 份报告。工作流 result 在 failed 非零时失败。 |
| AC04 | 失败 | 全败、缺记录、汇总缺失或被改、Trusted source 和 Trusted tools 失败均阻止写入。单项取消可提取其余 8 件，整次取消由工作流条件排除。未结束或未知作业仍获部分草稿，见 F2。 |
| AC05 | 通过 | 同运行第二次只重试原失败项，8 条原记录及链接保持不变，第 9 件指向 attempt 2。重复成功、跨提交、跨运行、试包混入、附件冲突和篡改均拒绝。已有草稿或公开版本零写。创建、上传模拟超时后未重试，重试批次禁止建草稿。此项仅评价已知失败的重试与写入中断。 |
| AC06 | 通过 | 5 种外部 Action 固定完整 SHA，与仓内既有引用一致。检出不保留凭据，正式模板仅独立 draft 具有 contents 写权，检出范围限工具，未执行附件。双语说明区分旧入口、A 候选与 B/C/D，文档各 25 个本地链接及索引 7 个本地链接路径存在。旧工作流和应用源码未见本任务改动。 |

## 失败证据与复验要求

**F1 · AC02 / R3。** [packages.py](../../.github/scripts/aw-packaging/packages.py) 第 51–56、88–94 行对赋值后的内容仅匹配连续 8 个或更多指定字符。用纯合成的带引号 `DB_PASSWORD` 字段作载荷，值由 `QA`、一个标点和 `Only_123456` 拼成。标点用下划线时拒绝，换成叹号即被接纳。经 receipt、ZIP 汇总、写前复算后仍显示 9 成功，模拟写入 12 次，含草稿、9 个包和 2 份报告。该样本是直接可读的明文。复验应在生成合格记录前拒绝该样本，同时保留正常代码样本。

**F2 · AC04 / R4。** [release.py](../../.github/scripts/aw-packaging/release.py) 第 94–112、159–173 行将 success、cancelled 之外的所有结论归为 failed。模拟 DAA Windows 仍在运行且结论为空，或结论为未知字符串，均被记录成普通失败。重算通过后各产生 11 次模拟写入，含草稿、8 个包和 2 份报告。相同场景改为成功但缺包时正确阻断。复验要求非终态或无可信结论时保留已有单包，禁止写草稿，同时保持普通失败时的 8 件交付。

以下最小复现从仓库根目录用 `python3 -B -` 执行。仅使用合成数据，所有接口均在内存中。

```python
import sys
from unittest.mock import patch
sys.path.insert(0, ".github/scripts/aw-packaging")
import test_offline as t

for mark in ("_", "!"):
    data = ('DB_PASSWORD="QA' + mark + 'Only_123456"').encode()
    try:
        t.p.receipt(t.formal(), t.WIN, 1, data, t.native(t.WIN))
        print(mark, "accepted")
    except ValueError:
        print(mark, "rejected")

for conclusion in (None, "unknown"):
    s = t.Server()
    s.attempt({t.WIN: "compile"})
    job = next(j for j in next(iter(s.rows.values())) if j["name"] == "package-" + t.WIN)
    job.update(status="in_progress" if conclusion is None else "completed",
               conclusion=conclusion, steps=[])
    m, files, reports = s.collect()
    s.add("summary-1", reports)
    with patch.dict(t.r.ENV, MANIFEST=t.p.sha(reports["manifest.json"])):
        checked = s.collect(writing=True)
    t.r.draft(t.formal(), 1, *checked, [], s.post)
    print(m["results"][t.WIN]["state"], len(files), len(s.calls))
```

**附加观察。** [build.py](../../.github/scripts/aw-packaging/build.py) 第 165–172 行记录已安装 CLI 版本，[packages.py](../../.github/scripts/aw-packaging/packages.py) 第 66–70 行只检查 Tauri 版本以 `2.` 开头。三份 pnpm 锁分别给出 SMA 2.11.2、DAA 和 FFS 2.11.3。在生成记录前只把 DAA Windows 的 CLI 版本设为合成值 2.99.99，汇总和写前复算仍接纳。此结果说明记录校验未比对精确锁定版本，未证明实际安装发生漂移。建议在返工时一并核实 R2 的版本一致性。

## 命令、限制与交接

- `git rev-parse HEAD`、`git branch --show-current`、`git --no-optional-locks status --short --untracked-files=all -- .github CODE_INDEX.md docs/multiplatform-build-and-delivery*.md plans/ARCH-REL-007-aw-independent-packaging`、`git diff --check -- CODE_INDEX.md docs/multiplatform-build-and-delivery*.md` 均退出 0。另核查未跟踪文件、暂存区、应用与文档 diff。
- `python3 -B -` 内联逐项用 hashlib 检查摘要，用 compile 检查 4 个脚本，用 yaml.safe_load 解析 2 份工作流并核对权限、矩阵、状态条件，检查 Markdown 本地路径和行尾空白，退出 0。分别裸运行 `python3 -B .github/scripts/aw-packaging/{build,release,test_offline}.py` 对应的三个入口均只打印用法，退出 0。
- `python3 -B -` 内联将 `.github/scripts/aw-packaging` 插入 sys.path，导入 test_offline 为 t，设置 `t.TMP=Path('.local/ARCH-REL-007/qa1').resolve()` 后执行 `unittest.main(module=t, verbosity=2)`。10 组通过，退出 0。另用内联合成程序复核筛选、ZIP 提取、摘要和上述反例，程序退出 0 表示观察完成，F1 和 F2 的结果不符合规格。
- 退回 Development 在原批准范围内返工并补充负例，更新交接摘要后安排新一轮独立验证。未访问 GitHub 或其他网络，未写 Git，未安装依赖、构建原生包、接库、操作设备或部署。旧入口保持原状。B 托管执行、实际下载和重试，C 受信任工具及正式启用，D 实机安装与公开均待另批。
- 测试声明副本及输出由临时上下文自动回收，内存模拟随进程释放。仅留空目录 `.local/ARCH-REL-007/qa1/`，无证据依赖，交协调者在终验后按任务范围清退。

# QA2 · r1 A 返工 1 独立离线复验 · 2027-01-02

**结论为 `qa_passed`，仅覆盖 r1 A。** F1、F2 和 CLI 版本观察已关闭。AC01–06 通过，无阻塞。交 Human Owner 最终验收，尚无终验决定。

## 候选与方法

本次 Verification 在全新上下文中依据[规格第 4 节](spec.md)及[最新交接](tasks.md)重新核对。正式工作树 `main` 基线为 `6c8e0784f38358c5785d1e064150c22323555c9d`，已整合，未暂存、未提交。`tasks.md` SHA256 为 `71ce58c2edda222bafdf744468ebafbe28c251d62f982d535369ce39e02b3e8f`，末节 9 项摘要全部匹配。与 QA1 相比仅 4 个 Python 文件摘要变化。两份工作流、双语交付说明与索引 AW 新增行（含 LF）沿用 QA1 已验证内容，并复查解析、权限和本地路径。并行 PW 差异、索引非 AW 行及协调者维护的任务索引不计入候选。本轮只更新本清单。

| 编号 | 结果 | 独立复验依据 |
| --- | --- | --- |
| AC01 | 通过 | 16 种筛选逐一与三应用三平台笛卡尔积比对，得到 1、3 或 9 个唯一目标。复跑手动默认分支、审核 SHA、附注标签、错误来源、维护线及旧版本等正反例。手动仅 dispatch，只读。标签模板在 workflows 目录外。 |
| AC02 | 通过 | F1 和 CLI 复验见下。复跑真实声明隔离副本的版本映射、锁漂移、错误原生属性、缺 WebView2、私有内容和摘要负例。复核平台命令、FFS 标识及 DAA、FFS 的 S7 feature。 |
| AC03 | 通过 | 全过时 9 件。分别令 DAA Windows 编译、验包、上传失败，三次均为 8 成 1 败，原因正确。按每条链接的工件 ID 从内存取 ZIP，独立复算归档、包摘要、字节数、记录和两份报告。模拟调用依次为 12、11、11、11 次，每次仅建一份草稿并附合格件与两份报告。上传失败残件未入选。工作流末步要求汇总成功且失败数为零。 |
| AC04 | 通过 | F2 见下。Trusted source、Trusted tools、Check retry eligibility 分别失败均停止汇总，保留 8 件，零写入。复跑全败、单项取消、缺记录、汇总缺失或被改。整次取消按 collect 和 draft 条件静态核对。 |
| AC05 | 通过 | 三种普通失败分别只重试原项。第 2 次尝试均得到 9 件，原 8 条记录和链接逐项相等，补件指向第 2 次尝试，重试无草稿写入。复跑跨源、跨运行、试包混入、重复、篡改、已有发布及创建和上传超时负例。 |
| AC06 | 通过 | 两份 YAML 各有 5 种外部 Action，均固定 40 位 SHA，检出均不保留凭据。仅正式模板的 draft 获 contents 写权，检出范围限受审工具。双语说明各 25 个本地路径、AW 索引 7 个路径均存在。旧工作流、应用与锁无本任务差异。 |

## 返工问题复验

- **F1**　用 QA1 的 `DB_PASSWORD` 合成样本，标点取下划线、叹号、&、^、~，分别搭配双引号、单引号和裸值。15 例均在 receipt 返回前报 `sensitive content`，正常代码 `_placeToken=function(` 通过。回归套件另含 108 个字段、标点和引号组合。扫描仍为启发式，裸值分支有 8 字节门槛，不能据此保证任意二进制或压缩内容均无凭据。
- **F2**　先取得普通失败的 8 件和有效报告，再将该作业改为 `in_progress/None`、`completed/unknown`、`queued/success`、`completed/None`、`completed/skipped`、`waiting/cancelled`、`None/success`、`completed/neutral`。8 组在汇总与写前重算两个入口均报 `unconfirmed job conclusion`，8 件仍在，草稿接口调用为零。普通失败对照见 AC03。
- **CLI 观察**　独立解析三份 pnpm importer，SMA 为 2.11.2，DAA 和 FFS 为 2.11.3。隔离副本中把已安装 CLI 模拟为 2.99.99，三款均在调用 Tauri 构建前报 `installed CLI drift`。九个目标分别用该版本伪造记录，在生成、重算和写前检查均报 `tools`，包括重新计算外层 ZIP 摘要的样本。

## 命令、边界与资源

仓库根目录，Darwin arm64，Python 3.9.6，PyYAML 6.0.3。以下检查均退出 0，手动候选与正式模板之间的 `diff -u` 另返回 1，表示存在预期的触发、工具引用及草稿差异。

1. `git rev-parse HEAD`、`git branch --show-current`、`git --no-optional-locks status --short --untracked-files=all -- .github automation-world CODE_INDEX.md docs/multiplatform-build-and-delivery*.md plans/ARCH-REL-007-aw-independent-packaging`、`git diff --cached --stat`、`git diff --check -- CODE_INDEX.md docs/multiplatform-build-and-delivery*.md`、`shasum -a 256 plans/ARCH-REL-007*/*.md`。
2. `python3 -B -` 内联使用 hashlib 比对末节清单，compile 检查四脚本，yaml.safe_load 解析工作流与锁，检查链接、行尾、矩阵与权限。分别执行 `python3 -B .github/scripts/aw-packaging/{build,release,test_offline}.py` 对应的三个裸入口，仅打印用法。
3. `python3 -B -` 内联将 `.github/scripts/aw-packaging` 加入 sys.path，导入 test_offline 为 t，设置 `t.TMP=Path('.local/ARCH-REL-007/qa2').resolve()` 后执行 `unittest.main(module=t,verbosity=2)`，12 组全部通过。
4. 另用 `python3 -B -` 内联合成程序，调用 t.p.receipt、t.Server、t.r.draft，使用 zipfile 和 hashlib 独立核验 AC03–05。安装版本测试复制每款应用的 5 份声明到任务临时目录，以 patch.object 替代 t.build.run，调用 t.build.main('compile')，所有外部程序均由内存桩替代。

未联网、访问 GitHub、写 Git、安装依赖、原生构建、操作设备、接库、部署或发布。现行入口保持原状。B 托管执行、实际下载与重试，C 工具审核、权限和模板启用，D 原生安装、许可和公开均待另批。未验证目标机可用性。

测试临时副本由上下文自动释放，内存模拟随进程结束释放。QA2 仅留空目录 `.local/ARCH-REL-007/qa2/`，不依赖临时文件留证。QA1 空目录与协调者计时资源未触碰，交协调者在终验、整合与留证确认后按任务范围清退。

# Human Owner 最终验收 · ARCH-REL-007 r1 A · 2027-01-02

**`owner_accepted`，限 r1 A 本地候选与离线验证。** 协调会话转达 Human Owner 原话如下。

> 验收通过 ARCH-REL-007 r1 A，清理临时资源。让 PM 准备 B 阶段的 spec 我看看，先不要操作 GitHub。

协调者已确认正式工作树 9 项摘要与 QA2 候选一致，并负责按任务范围清退临时资源。本次仅记录终验决定，未重跑 QA。B 仅准备规格供审阅，托管试包尚未获批。C、D 仍需另批。未授权操作 GitHub、推送标签或发布。

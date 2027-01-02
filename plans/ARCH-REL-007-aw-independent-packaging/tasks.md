Task ID: ARCH-REL-007
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 2027-01-02 · r1 A 返工 1 已整合，交主会话安排新一轮 fresh-context Verification。以末节摘要为准。未终验。

## 首轮交付面（QA1 前）

按 [批准范围](spec.md) 完成 r1 A。工作树为 仓库根目录 `.`，main 基线 6c8e0784f38358c5785d1e064150c22323555c9d。改动已整合，未暂存或提交。先核对三份实际配置、锁及共享依赖，再实现来源与矩阵、逐件编译验包和上传、按作业取证及写前重算，最后执行合成演练。

本文件及下列九项是本次 Development 全部写入。SHA256 按文件字节计算，CODE_INDEX.md 只计算以 `- [AW manual candidate]` 开头的新增行及 LF。该文件里的 Component environment selection 与 Python container settings 等并行 PW 改动不在本交接范围。旧脚本、工作流、应用、锁、PM 规格和其他任务未改。

```text
02e0848d63f0128eea2729132699870cf3fe50919f8c96f3d6c62334556f63c6 .github/workflows/aw-packaging.yml
5633c8b9eacb967d87bdf01c4dab56b2184925c69a4d5fbc31cfb7bdd1f4ae66 .github/templates/aw-packaging.yml.in
3ac5338b251f27a4a75378abaa9edd5e98659e8ed13d41da6456ef05a312e1d5 .github/scripts/aw-packaging/build.py
bc183f80d29e22d805fb024b2593db7b8896bfad7764a902038ecd39a7826272 .github/scripts/aw-packaging/packages.py
497c9ef0f86c9d87ffb0d7c1721ed5d04b70003aef7dc4e13dd4d4e3ce9deb4e .github/scripts/aw-packaging/release.py
48e101623d3f27c71f04a3cb66521e0b211cf4ebfd64a23092502cd5ca6403ef .github/scripts/aw-packaging/test_offline.py
3476bbe7985197ef34f054193aedb7431665b72798985304529d5de5b4685cf8 docs/multiplatform-build-and-delivery.md
1a215836a55e68ef3fd2a73445f93aeb010c9a865346dd7e609a62af3c51fe78 docs/multiplatform-build-and-delivery.zh-CN.md
90e526d15db15190359605ee448927746a33b7411dfb019173e1e96410bdd016 CODE_INDEX.md (AW line only)
```

## DEV self-check

macOS，仓库根目录，已有 /usr/bin/python3 3.9.6、PyYAML 6.0.3。未安装依赖。最终执行以下检查，均退出 0。

- `python3 -B .github/scripts/aw-packaging/test_offline.py test`，10 组 unittest 通过。内存 API、ZIP 与真实声明的隔离副本，未编译应用。
- `python3 -B .github/scripts/aw-packaging/build.py`、`python3 -B .github/scripts/aw-packaging/release.py`、`python3 -B .github/scripts/aw-packaging/test_offline.py` 均只打印用法。
- `python3 -B -` 内联遍历上表，四个脚本用 `compile(s,str(f),'exec')`，两份 YAML 用 `yaml.safe_load(s)`。双语文档和 AW 索引新增行以正则抽取 Markdown 链接，跳过外部 URL，去除锚点后核对本地路径存在。检查各行尾空白及 hashlib.sha256 摘要。
- `git diff --check -- CODE_INDEX.md docs/multiplatform-build-and-delivery*.md` 与 `git status --short --untracked-files=all -- .github CODE_INDEX.md docs/multiplatform-build-and-delivery*.md plans/ARCH-REL-007-aw-independent-packaging`，核对已跟踪与新增文件，另有 PM 的 spec.md。

| 范围 | 实施及自检结果 |
| --- | --- |
| AC01 | 手动仅默认分支审核版，批准完整 SHA 或已发布附注标签。矩阵输出九个唯一键，两维过滤 1/3/9。拒绝错仓、PR、非法选择、轻量、旧版、移动、删除、提交及维护线错配。正式模板在 workflows 外。 |
| AC02 | 三个应用隔离映射前端、Tauri、Cargo 和自身锁项。核对驱动、目标三元组、冻结构建和锁漂移。错架构、产品、标识、版本、WebView2、ELF、glibc、WebKitGTK、额外文件和敏感内容负例拒绝。覆盖 API_TOKEN、DB_PASSWORD、clientSecret 与 _placeToken=function( 反例。 |
| AC03 | fail-fast 关闭。成功单件先上传。全成及 DAA Windows 编译、验包、上传分别失败时，从 ZIP 复核来源、条目和摘要，后者均 8 成 1 败。汇总上传与失败状态分开，草稿模拟仅发 8 件和 2 份报告。 |
| AC04 | 全败无写，单项取消保留其余，整次取消静态检查 !cancelled()。缺包标 missing，汇总缺失、篡改及共同来源错误拒绝写，原包仍独立保留。 |
| AC05 | 同运行 attempt 2 仅接纳原失败项，跳过前次上传失败残件和旧汇总，八份原成功记录不变。拒绝重复、跨源、错运行、试包混入、未知附件、篡改。已有草稿或公开版本零写。创建和上传超时均停止。保守限定仅正式首次尝试可创建草稿，重试只保留 Actions 证据。 |
| AC06 | Action 沿用仓内完整 SHA，检出不保留凭据。仅正式独立 draft 作业有 contents 写权限，仅读可信工具、重取数据并重算，不执行附件。双语操作说明区分历史入口与后续 B/C/D。 |

## 限制及风险

没有访问 GitHub 或其他网络、写 Git、制作原生包、使用密钥、接库、设备或部署。目标环境仍为旧入口，未启用模板。B 需另批并实证 runner、工具来源与版本、真实平台文件布局和签名、依赖安装、隐私误报或漏报、下载及运行重试 API 语义。静态扫描不能穷尽嵌入或压缩内容。C 须另审工具提交，替换 TRUSTED_COMMIT、保护工作流与不可变引用、配置授权变量和受保护环境。正式版本、上版基线及标签对象均未指定。D 仍需许可、实机安装、版本显示、升级、配置发现及点表验证。没有 QA 或 Human Owner 验收结论。

## 临时资源

已回收声明副本、测试输出及空目录 `.local/ARCH-REL-007/dev/`。内存模拟数据随进程退出释放。Development 无保留临时资源。协调者的计时资源独立管理。

## 返工 1 · 最新 developer_handoff · 2027-01-02

[QA1](checklist.md) 记录 qa_failed 后，Development 在同一 r1 A 和同一正式工作树基线内返工。首轮记录与 QA1 证据保留，首轮工作树位置改为仓库相对表述。本轮仅修改 build.py、packages.py、release.py、test_offline.py 和本文件。未改规格、QA 清单、应用、依赖或旧入口。

- **F1**　对非空引号内明文按引号边界检查，对无引号值覆盖标点。合成 DB_PASSWORD、clientSecret、API_TOKEN、api_key 组合 9 种标点及双引号、单引号、裸值，108 项均在 receipt 前拒绝。保留 `_placeToken=function(` 正例。扫描仍是启发式，不能证明任意二进制内绝无敏感数据。
- **F2**　按 attempt 读取作业时只接受 completed 且结论为 success、failure、cancelled 或 timed_out 的记录。其余状态或未知结论在汇总及写前重新取证时均停止，不重分类为普通失败。夹具使用 completed。6 类非可信组合均保留八个独立工件，零写入。普通编译、验包和上传失败仍各自保留八件，允许首轮模拟草稿。
- **CLI**　可信工具固定 SMA 2.11.2、DAA/FFS 2.11.3。构建前比对 pnpm importer 及实际已安装 CLI，receipt 和写前重算均校验应用对应精确版本。三份隔离锁改至 2.99.99 均拒绝，九项目标的伪造工具版本在生成及复算时均拒绝。后续锁或 importer 格式变化须同步审核工具。

同一离线环境复查，以下各命令退出 0。

1. `python3 -B .github/scripts/aw-packaging/test_offline.py test` 共 12 组通过，包含原 10 组与新增凭据、精确 CLI 及未知终态回归。
2. `python3 -B -` 内联按 QA1 最小程序增加拒绝断言。下划线与叹号明文均 rejected。in_progress/None、completed/unknown 写入分别 0、0，completed/failure 模拟写入 11 次（建草稿 1 次、包 8 件、报告 2 份）。同时复跑首轮四脚本 compile、两份 yaml.safe_load、双语与 AW 索引本地链接检查、行尾及 SHA256。
3. `git rev-parse HEAD` 仍为 `6c8e0784f38358c5785d1e064150c22323555c9d`，`git diff --check -- CODE_INDEX.md docs/multiplatform-build-and-delivery*.md` 无异常。

最新 SHA256 列表如下，索引仍仅计算 AW 新增行及 LF。

```text
02e0848d63f0128eea2729132699870cf3fe50919f8c96f3d6c62334556f63c6 .github/workflows/aw-packaging.yml
5633c8b9eacb967d87bdf01c4dab56b2184925c69a4d5fbc31cfb7bdd1f4ae66 .github/templates/aw-packaging.yml.in
601e86df2e0b1fb2034cbc66af200ab91cbc2b54d96b373f18cec202e6997317 .github/scripts/aw-packaging/build.py
9238549c82263a8fe22a9d917cb67eaf6cfd170e044bd5556adda1c6ea154d11 .github/scripts/aw-packaging/packages.py
f0d3c9ac1cc8086ae24e160a52ef02ea73b479784b5d3020f7bda47d42771f8b .github/scripts/aw-packaging/release.py
4e39407e23dadc56c37c41f773e2fff72fba80037281bfdccee1352309dc6012 .github/scripts/aw-packaging/test_offline.py
3476bbe7985197ef34f054193aedb7431665b72798985304529d5de5b4685cf8 docs/multiplatform-build-and-delivery.md
1a215836a55e68ef3fd2a73445f93aeb010c9a865346dd7e609a62af3c51fe78 docs/multiplatform-build-and-delivery.zh-CN.md
90e526d15db15190359605ee448927746a33b7411dfb019173e1e96410bdd016 CODE_INDEX.md (AW line only)
```

正式工作树已整合，未提交。未访问 GitHub 或其他网络、写 Git、执行原生构建或发布。目标环境及 B/C/D 限制同首轮。待新一轮独立复验和 Owner 终验。

返工临时副本和输出已自动回收，`rmdir .local/ARCH-REL-007/dev` 退出 0。Development 无保留临时资源。QA1 与协调者资源未触碰。

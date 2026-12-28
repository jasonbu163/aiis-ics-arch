Task ID: ARCH-PW-030
Revision: r1
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: QA2 → Human Owner，ARCH-PW-030 r1 双语文档离线复核通过，待最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署入口与双语使用手册第一阶段整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-027, ARCH-PW-028, ARCH-PW-029

# QA1 独立离线复核

**qa_failed**。AC02 的托管外置库分流存在操作错误。退回 Development 修正文档，待再次交接后由新上下文独立复核。未进入 Human Owner 终验。

## F-R1-QA1-001 新机接入已初始化的外置库会被第一步拒绝

[英文 Prod](../../deployment/prod.md) 和[中文 Prod](../../deployment/prod.zh-CN.md) 第 9 行统一要求先执行 `check`。[英文 storage](../../deployment/storage.md) 和[中文 storage](../../deployment/storage.zh-CN.md) 第 41 行也保留了同一旧说法。按新主机、尚无站点文件、已初始化且 UUID 已核实的目标推演，[公共控制器](../../deployment/windows/external.mjs) 第 255–276 行在 `check` 分支遇到已有表且无本地 migrated 或 ready 记录时会拒绝，提示 `Existing database: inspect it before a separate attach`。这是静态判读，未执行命令。

请在上述两对文档区分两条入口。新主机接入已完整初始化的库直接用 `attach` 核对 UUID 和有效管理员。获批全新空目标才先 `check`，经 DBA 配合后执行 `init-db`。中断或归属不明时停止。与 [Linux](../../deployment/linux-prod.zh-CN.md) 第 25–36 行和 [Win11](../../deployment/windows/external.zh-CN.md) 第 77 行保持一致。

另有一处既有表述容易误用。两版 linux-prod 第 116 / 118 行和 windows/external 第 333 / 339 行的“省略的绑定沿用站点值”适用于 Python。按 [endpoints.mjs](../../deployment/windows/endpoints.mjs) 第 8–24 行，C# 的组合文件存在时，省略项取回环和默认端口。缺文件才沿用已登记的端口。新 configuration 第 44 行已区分，建议在上述更新段明确适用组合。

## 验收项

- **AC01 通过**。16 对旧文档中，总览、install、linux-dev、storage、sources、linux-prod、windows、windows/README、windows/external、Python + TS、C# + JS、Python + JS、独立 TS 共 13 对有变化。permissions、windows-csharp、windows/shared 原样复用。新增 dev、database-only、prod、configuration、troubleshooting 五对。两个总览各能到达同语言 20 份文档（含自身），另一个 linux-dev 由仓根和 PW 的 README 旧链接进入，四节定位到 dev。源码验证及旧卷停启、JS 组装与离线运维、手工归属检查已分别归入唯一主文。
- **AC02 失败**。见 F-R1-QA1-001。其余抽查与 027 r2、028 r1、029 r1 的离线证据及 PW 索引一致。按 project.mjs、dev.mjs、两套 Dev YAML、.env.dev.example 和 storage.mjs 核对新建、轮次、缺省全网卡、指定地址、同组合权限更新保留绑定、分时切换及停机保留。按 database-only.mjs、基础和 bind 编排、Python settings、C# SharedDevStartup 和两前端 Vite 入口核对登记、旧卷、外置和源码分流。按 bootstrap.mjs、init-db.mjs、项目模板、单站 Compose、windows/external.mjs 及 permissions.mjs 核对 Dev 随机密码文件、显式密码、单站必填、日常不重置和托管交互取密。八类排障已覆盖，归属异常和未知写入均有停手说明。
- **AC03 通过**。42 文件、685 处相对链接、305 条直接入站记录，合计 187 处片段引用，未发现断链。旧标题及显式锚点共 230 个按文件保留。总览两版各 17 个兼容锚点与迁出节片段相符。另复核 337 条入站候选中的任务路径后缀、合并简写和匹配两版 windows-csharp 的 PowerShell 通配符。两版 install 的 Prod 重复链接数不同，命令中的组织占位符和 SQL 注释存在翻译差异，目标和操作相同。外部 URL 仅核对文本。
- **AC04 通过**。正式工作树的 42 文件摘要与 [Development 记录](tasks.md) 相符。相对实施前副本变动 26 份、新增 10 份。未把其他任务相对 HEAD 的脚本、配置和文档差异算入本次。未发现新增真实凭据、私钥、个人路径或空白错误。QA 仅创建本文件。

## 环境、命令及限制

在 [r1 已批准](spec.md) 且 developer_handoff 后，以独立 fresh context 在正式工作树执行。Darwin arm64，Python 3.9.6，HEAD `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。以下完成的核对命令均退出 0，文档语义问题由人工比对发现。

1. `git rev-parse HEAD`、`git status --short --untracked-files=all -- platform-world/deployment platform-world/plans/ARCH-PW-030-deployment-guides`、`git diff --check -- 'platform-world/deployment/*.md'`。新增及未跟踪文件另查。
2. `python3 -` 内存脚本用 pathlib、hashlib、difflib 对照 before、变更行、链接、双语命令块、导航、标题和 inbound。按相对 Path 排序拼接得到 SHA-256 `b07e506c3055c0c7a5e016d734e60dfca5910301d2eaef98506d2f9ebaa858ec`。敏感赋值候选仅为 RESET_PASSWORD 布尔说明。Markdown 静态解析未验证具体渲染器。
3. 用 `rg -n`、`head`、`sed -n`、`cat` 对照上述公开文件，重点用 `sed -n '238,350p' platform-world/deployment/windows/external.mjs` 复核失败分支。未读真实配置、运行目录，未联网、构建、运行手册命令、Docker、数据库或服务。目标环境可用性未验证。

本轮 QA 无临时资源。保留 `.local/ARCH-PW-030/` 的 Development 前态、盘点和脚本及协调者的通知记录，供返工、复核和终验使用。验收且无依赖后由协调者按归属定向清退。

# QA2 返工后独立离线复核

**qa_passed**。按 [r1 规格](spec.md) 和 [第二次交接](tasks.md) 在新上下文复核，AC02 通过，关闭 F-R1-QA1-001。沿用 QA1 的 AC01、AC03、AC04 和 AC02 其他通过项，保留上轮失败记录。无阻塞，交 Human Owner 终验。

- [Prod 英文](../../deployment/prod.md)与[中文](../../deployment/prod.zh-CN.md)第 9 行、[存储英文](../../deployment/storage.md)与[中文](../../deployment/storage.zh-CN.md)第 41 行均已分流。新主机接入完整库直接用 `attach`，须核实获批 UUID 和有效管理员。仅获批新空库先 `check`，再由 DBA 配合 `init-db`。初始化中断或归属不明即停。
- 对照 [控制器](../../deployment/windows/external.mjs) 第 58–81、255–302 行，已有表且无本地 migrated 或 ready 登记时 `check` 拒绝。`attach` 要求新站、已核实的实例、预期版本和有效管理员。`init-db` 要求空库且无既有迁移证据。与两语言 Linux、Win11 专页及两个启动脚本一致。QA1 提及的既有端口省略项提示未改，分组合规则仍见 configuration 第 44 行。

## QA2 证据与限制

正式工作树已整合文档，未提交。Darwin arm64，Python 3.9.6，HEAD 与 QA1 相同。以下定向核对均退出 0。

1. `git rev-parse HEAD`、`uname -sm`、`python3 --version`、`git diff --check -- platform-world/deployment/{prod,storage}{,.zh-CN}.md`。用 `git diff` 查看 storage，用 `rg -n`、`sed -n` 对照四行正文、linux-prod.sh、windows/external.ps1、windows/external.mjs 和对应专页。
2. `python3 -` 按 QA1 的相对 Path 排序拼接 42 文件，SHA-256 为 `36899fda02cda6cfc9e2b47f7fbc343d50cc3a8e7d2ae15181ca7334faf467c3`，与第二次交接一致。检查四行的命令、行尾及 6 处同语言链接通过。仅在内存中以首次整理脚本第 100、109 行的模板和 `git show HEAD` 的两行 storage 原文替回上述四行，精确复现 QA1 摘要，确认其余正文未变。未执行整理脚本。

仅核对公开源码、文档和离线交接材料。未读真实配置或运行目录，未联网、执行部署命令、构建、操作 Docker、数据库或服务。目标主机可用性未验证，未授予部署权限。

QA2 无临时资源，未执行清理。按上轮登记保留 `.local/ARCH-PW-030/` 供终验复查，终验且无依赖后由协调者定向清退。

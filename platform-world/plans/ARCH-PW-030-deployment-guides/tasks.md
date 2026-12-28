Task ID: ARCH-PW-030
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，ARCH-PW-030 r1 正式工作树，QA1 返工后待独立离线复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署入口与双语使用手册第一阶段整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-027, ARCH-PW-028, ARCH-PW-029

# 开发记录

1. AC01、03 保存正式工作树中的 16 对部署 Markdown，盘点跨仓引用和旧标题。
2. AC01、02 按首次和已有站分流，迁移长步骤，核对公开入口与参数。
3. AC03、04 离线检查中英文、锚点、差异及敏感内容，交接同一工作树。

## 实施结果与边界

已按 [r1](spec.md) 整合至正式工作树，HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，未提交。以实施前工作树比较，不能把 HEAD 以来所有变化算入本任务。以下均相对 `platform-world/deployment/`，每项包括 .md 和 .zh-CN.md。

- 改 13 对。README 分流和旧书签，install 既有机器下一步，linux-dev 保留标题并跳到 dev，storage 承接裸 Compose 归属核对，sources 直达 dev。linux-prod、windows、windows/README、windows/external 分别保留托管、单站、运维、外置流程并更正导航。python-typescript/README、csharp-javascript/README 保留组合细节，python-javascript/README 承接 JS 构建至离线运维，standalone/python-typescript/README 直达配套说明。
- 原样复用 3 对。permissions 管授权，windows-csharp 管原生包，windows/shared 管分时共库。
- 新增 5 对。dev 为三平台主文，database-only 分开外置、登记、历史裸卷和源码验证，prod 按交付路径选路，configuration 说明输入、覆盖、首装和升级，troubleshooting 按八种现象停手并返回原入口。
- 另写本 tasks.md。主会话负责索引。无启动路径、命令入口、运行配置或程序变更。

## DEV self-check

仓根离线执行，最终下列核对退出码均为 0。

1. `git status --short platform-world/deployment`、`git rev-parse HEAD`、`git ls-files 'platform-world/deployment/*.md'`，经 tar 保存当前 32 文件。写入前以 `rg --no-ignore-vcs` 对 Markdown 与 mjs、py、ts、rs、cs、sh、ps1 的 deployment 文档路径做文本盘点，排除 runtime、.local、依赖及构建目录，保留 337 条候选。
2. 用 `rg`、`head`、`sed -n` 对照 PW PLAN 和 027 r2、028 r1、029 r1 checklist，部署目录 project.mjs、dev.mjs、database-only.mjs、init-db.mjs、bootstrap.mjs、windows/{external,endpoints,permissions,application}.mjs、公开 env 示例、两套 Dev 和 Python Prod Compose、database-only 基础 Compose，另查 backend-python/settings.py、backend-csharp/Configuration/SharedDevStartup.cs、两前端 vite.config。核对新建任务号和轮次、已登记库停启、Dev 端口和切换、权限例外、单站必填和托管取密、独立库和外置库分支。027–029 已验收范围沿用离线限制，不推定目标平台已部署。
3. `python3 .local/ARCH-PW-030/check.py` 检查 42 文件、685 处相对链接，含入站共 187 处片段引用，检查旧标题集合、显式锚点、围栏和行尾，无失效。首次扫描退出 1，32 处为任务目录后缀和合并文件记法，另有 1 处 PowerShell 通配符。复核排除 23 处任务路径、9 处简写，通配符匹配两版原文。脚本只用简化 Markdown 规则，未在线访问外站。用 `python3 -` 对照新增五对、首页和 JS 主文的双语目标集合、标题数、代码围栏数，相符。按 42 文件相对路径 Path 排序后拼接原始字节 SHA-256 为 `b07e506c3055c0c7a5e016d734e60dfca5910301d2eaef98506d2f9ebaa858ec`。
4. `git diff --check -- 'platform-world/deployment/*.md'` 无输出。另用 `python3 -` 比较前态及新增文件，敏感赋值筛查仅命中原有 RESET_PASSWORD 布尔示例，未发现真实凭据。未读取真实配置或运行目录，未执行文中命令、构建、联网、Docker、数据库或平台测试。

## Development 交接

请独立核对同一 r1 工作树的 36 份部署文档及本记录，重点查旧片段、不同入口的空值和权限行为、旧卷保护与新建分流。无已知实现阻塞。未验证实机可用性、外站可达性或渲染器差异。本节为首次交接，返工见下。

本阶段未回收临时资源。保留 `.local/ARCH-PW-030/` 下 before 原文、inbound 盘点、write.py 整理过程与 check.py 离线检查供复核。不要重跑写入脚本覆盖工作树。终验且确认无依赖后由协调会话定向清退。

## QA1 返工与第二次 developer_handoff

按 [F-R1-QA1-001](checklist.md) 修正 AC02。首次整理沿用了错误的统一前置 check。以 `sed -n '255,279p' platform-world/deployment/windows/external.mjs`、`rg -n 'attach|check|init-db'` 对照 Linux、Win11 手册确认，新主机没有 ready 或 migrated 登记时，check 会拒绝已有表。仅修正 prod.md、prod.zh-CN.md 第 9 行和 storage.md、storage.zh-CN.md 第 41 行。新主机接入完整库直接 attach 核 UUID 与有效管理员，获批全新空库才 check 后配合 DBA 执行 init-db。中断或归属不明即停。QA1 另提的端口省略项提示未改，差异以 configuration 的分组合说明为准。

命令退出码均为 0。上述只读源码核对后，`python3 -` 确认前态与首次交接摘要一致，替换四处并断言两分支顺序，沿用原 42 文件摘要算法，当前 SHA-256 为 `36899fda02cda6cfc9e2b47f7fbc343d50cc3a8e7d2ae15181ca7334faf467c3`。`python3 .local/ARCH-PW-030/check.py` 仍为 685 处相对链接、187 处片段、0 错误。`git diff --check -- 'platform-world/deployment/*.md'` 无输出。正式工作树 HEAD 未变，未提交。请 fresh-context Verification 复核 r1 本次交接。仅离线，未操作任何站点或配置。未新建或回收临时资源，前述目录保留至终验且无依赖。

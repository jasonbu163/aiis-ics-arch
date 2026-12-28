Task ID: ARCH-PW-032
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，ARCH-PW-032 r1 QA1 F01 返工后正式工作树，待独立离线复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署目录第二阶段 2C 公共 Compose 文件整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-031

# 实施与 DEV 自检

依据 [r1 批准记录](spec.md)，正式工作树 HEAD `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，未提交。Development 仅写本文件及 `platform-world/deployment/README.md`、`README.zh-CN.md`。保留已有工作树修改，含两份总览和 database-only、database-only.prod 两份 YAML。索引由协调者负责。

1. R01 / AC02。在部署目录用 `rg -n 'docker-compose\.|external.mjs|dev.mjs'` 查入口，再用 `sed` 和 `grep` 读模式分支及九份 YAML。首次搜索误列不存在的 windows/app.mjs，改用 `rg -n 'app-private|\.yml.*\]' windows/*.mjs` 定位 application.mjs。核对 dev.sh、dev.ps1 → dev.mjs 249–258、322，database-only.mjs 198–199，lib/project.mjs 59、66，init-db.mjs 62、67，windows 下 database、application、build 和 linux-prod.sh 45。对照 docs/database-only.md 和 python-typescript/README.md 19、106、175，区分登记模板与 PowerShell 生成的末层文件。非 legacy Dev 和受控独立库按模式选一层存储，独立库两种模式均先加载 database-only.bind。仅新策略追加 bind-case。
2. R02 / AC01。双语组合表后各插入一张表。部署目录 `python3 -` 内联检查退出 0。提取第 30–40 行链接，逐项检查路径和标题锚点，去语言后缀比较顺序。每版 17 项，含根目录九个 YAML 各一次。
3. AC03。同一检查删除内存中上述 11 行后与修改前副本逐字节相同，原有章节、命令及路径未变。`shasum -a 256 -c ../../.local/ARCH-PW-032/before/yaml.sha256` 九项一致，`git diff --check -- README.md README.zh-CN.md` 退出 0。

## QA1 F01 返工与再次交接

初版误把中间层的端口设置当作最终发布结果。按 [QA1 F01](checklist.md) 仅改两版表第 36、38 行。用 `sed -n`、`head`、`cat` 核对 python-typescript/README.md 90–108、windows/database.mjs 50–56、windows/database.yml、windows/application.mjs 15–17。手工 PowerShell 和 Windows 托管均在 database-only.prod 后清空 MySQL 端口，使用内部网络。托管库有 s.tls 时再叠加 database-tls.yml。补明 Python 应用可选端口覆盖。

部署目录再次执行 `python3 -B -` 内联静态核对，双语各 17 个链接、9 个根 YAML、语言顺序、旧库锚点和表外字节均符合预期。上述 shasum 与 git diff --check 再核均退出 0。工作树、交付文件和资源范围同上。

无阻塞。请独立 Verification 按前态复核 AC01–03。导航依赖现行脚本顺序，后续变更需同步。未读取真实配置或运行数据，未运行测试、Docker 或模型，未联网、部署或操作实例。无实机或 Desktop 结论，无目标环境变更。

未回收临时资源。保留 `.local/ARCH-PW-032/before/` 内双语原件和 yaml.sha256 供 QA 与差异核对，Owner 验收且无依赖后由协调者定向清理。

Task ID: ARCH-DOC-003
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已于 2026-12-22 终验 ARCH-DOC-003 r1 文档，交主会话同步四处索引并收尾。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 项目总览、跨端现状、任务索引和文档导航同步
Owner: AIIS ICS Architecture
Acceptance Chain Reference: [r1 批准规格](spec.md) 第 3–4 节及根 Development Lifecycle Workflow

## QA1 · 2026-12-22（Asia/Shanghai）

**结论为 `qa_failed`。** 正式工作树已整合本次文档，尚未提交。断链核销和保护检查通过，现役能力、日期与源码导航仍有四项矛盾。无环境 blocker，未授予终验。

独立上下文读取根契约、workflow、相关 README / PLAN、[r1 规格](spec.md) 和 [Development 交接](tasks.md)，检查实际差异、原段、角色记录、合同、源码及可用的静态检查记录。交接时仅有 spec 和 tasks。Darwin arm64，Python 3.9.6，正式工作树 HEAD `7364369`。按 §2 展开并按路径排序，顺序拼接 46 份正文原始字节的 SHA-256 为 `37c24df16b0dc2f00fa28d35cc6719a9a7f34f606e62cf42dd016b3f494589a7`。

### 返工项

1. **F01 · AC1、AC3**。根 `PLAN.md:72`、`PLAN.zh-CN.md:71` 的 ARCH-AW-008 行仍断言 DAA 上传器未交付，`platform-world/backend-python/README.md:35` 与中文版第 35 行仍称 HTTP 上传器未接通。与根 PLAN 三界摘要、AW README 实现与验收段、[DAA-010 r8 Mac 限定验收](../../automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md)及 [SMA-001 r3 专用 dev 样本](../../automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md)冲突。请限定 AW-008 原文档时点并区分后续 v2 受控上报、Windows 原生、完整阶段 C 与现场采用。保留原失败及限定条件。
2. **F02 · AC2、AC4**。`platform-world/backend-python/README.md` 第 9、19、30、124 行和中文版第 9、19、30、123 行仍把 collector 状态、monitor 历史读取及旧权限列为现役。双语 `PLAN` 第 31、33 行同样列出 monitor Core 和采集器状态。与 README 英文 366、445 行及中文 353、426 行直接相悖。[原模块说明](../../platform-world/backend-python/app/monitor/README.zh-CN.md)明确已退役，目录仅跟踪两份 README。[现役 manifest](../../platform-world/backend-python/app/equipment_observation/manifest.py)第 5–11 行注册观测路由及权限。请同步当前模块、权限表和运行说明，保留标为历史的试点记录。
3. **F03 · AC2、AC6**。`contracts/PLAN.md` 与中文版第 16–24 行仍将当前证据表标为 2026-11-05，表内含 11-11 的 ACQ-003 验收以及更晚的退役和登记写入结论。参见 [OBS-002 QA6](../ARCH-OBS-002-legacy-observation-retirement/checklist.md) 的 11-18 记录。请区分本次复核截点与 BE-009/010 终验日期，保留 K0–K3 旧快照。Python 两版 README 的事实段也应明确 11-05 仅指当时验收，后续 v3 等按现状阅读。
4. **F04 · AC6**。`CODE_INDEX.md:30` 仍将 current、历史和小时写入 HTTP API 指向 [energy_price.py](../../platform-world/backend-python/app/energy/api/energy_price.py)，该文件只有请求解析、时间参数等辅助实现，与索引第 427 行自相矛盾。[routes.py](../../platform-world/backend-python/app/energy/api/routes.py) 挂载 [energy_pricing.py](../../platform-world/backend-python/app/energy/api/energy_pricing.py) 的两个 router，实际操作见第 93–137 行。请校正第 30 行的入口或职责。已修的模型路径可保留。

### 验收矩阵

| 项目 | QA1 | 复核依据与范围 |
| --- | --- | --- |
| AC1 | 未通过，F01 | 根四处交接行一致。21 项注明 12-02 归位基准。ROADMAP 保留原文并另列变化。PLC-001 r8 文档通过待验，四项历史阻塞独立保留。BE-013 r1 撤回转 DIRECT、DAA-009 r1 草案均直达原 spec，无虚构角色文件。 |
| AC2 | 未通过，F02、F03 | 核对 BE-009/010/015/016/018 终验及退役范围、两项 metric-definitions 与 API 索引 02791c4 的 238 和含 v3 的 240。对照 v3 README、schema、DAA 手册、plc_facts 模块与 e4122104c101，指南保留默认 v2 512、显式 v3 1024 和含空白原文 1,048,576 字节，历史列、全量读服务升级、同源能力探测、登记与授权分离、失败留队、详情和授权 next 的 fullSample、409 不移游标及 ingestContract 语义符合。 |
| AC3 | 未通过，F01 | PLC-003 仅 A/B，QA1、QA3 失败与 QA4 全范围阻塞可追溯。PLC-004 r1 C0 终验，r2 C1–C3 QA 通过待验、D 排除。DAA-022 草案与 DIRECT 分开。核读 DAA-007、010 和 SMA-001 限定记录，FFS、独立运行时、兼容 CA 与 FF-007 草案边界可追溯。 |
| AC4 | 未通过，F02 | 核读质量 001/002、能源 001–014 所属记录及 PW PLAN。C# app/Plan 的三个匿名操作和 plans/coil_no、Program.cs 的存活检查及 Development Swagger 与 Python plan_main/task_no 区分正确。BE-007 r2 设计批准，008 r1 QA2 待验，011 r3、019 r1 已验，017、021 草案。15:33 上海时间回读 BE-020 r1 三件套为 owner_approved、developer_handoff、qa_passed，无库 QA2 待验。PW-003 r2 仅 AC01 静态 QA，REL-002 r1 仅设计 QA。部署说明 312–322 行支持外置挂载与 /app 四项限制，未推导 CI、发布或目标部署成功。 |
| AC5 | 通过 | 逐项与 tasks 原文件、原行号、旧路径、去向核对，24 + 2 + 10 全命中。需求文档新增两行提示后对应行偏移 +2。八处原路径仍可见，ACQ-002 tasks 74、79 行对应实时入口和模型变更，OBS-002 tasks 81、127、174 行对应温控与后续旧模型删除。 |
| AC6 | 未通过，F03、F04 | 20 对新增段的数字、阶段、相对路径与限制对照，无额外翻译分歧。五份历史设计仅加入口提示，docs 索引可达。energy_pricing.py 模型第 16、28、38 行三个类名与索引 31、207 行一致，HTTP 索引仍误导。 |

### 静态命令与排除

- `git rev-parse --short HEAD`、`git status --short`、`git diff -U0`、`git diff --check HEAD` 及限定 46 项的差异空白检查退出 0。按 spec 白名单与 tasks 清单逐项一致。DAA 四处 DAA-022 行、PW 两处 BE-019–023 行保留，根四处登记由协调者同步。白名单外跟踪差异位于 DAA、DS、C#、PW plans，结合交接单独隔离，不据共享树推断作者。未发现本任务改动 ACQ-001、其他任务、合同快照、配置、代码或数据。根 PLAN、plans/README、设备状态与过程监测三对文件的六处 ACQ-001 行与 HEAD 逐字一致。
- `python3 -` 内联只读复核最终退出 0。用 `git ls-files --cached --others --exclude-standard -z` 取普通 Markdown，排除隐藏、evidence 和 plans 任务正文，保留 plans 目录 README 双语。读取工作树及 `git show HEAD:<path>` 原文，忽略代码围栏和外部地址，去查询与片段后按所在目录解析。正文 324 → 324，失效相对路径 36 → 0，无新增。差异行片段逐一核到 OBS-001 spec 第 747 行的 `r8-dev-integration` 与 DAA-007 checklist 第 165 行的 `owner-acceptance-r2`。任务正文另扫 495 份，96 份有 600 处失效引用，如 CU-002 spec 第 35–36 行旧 frontend-js 路径，本任务交接两文件为零。未扩修。
- 扫描调试时首次清单正则误含核销表，修订脚本时有两次语法错误，均退出 1。原行核对初版未计需求文档 +2 偏移，已逐处核清。另一次全文件空白断言命中旧白皮书原有空白，退出 1，改按差异检查，新增 bundle 文件单查，无新增空白问题。探索时按旧目录查 monitor manifest、C# Modules 和 PW 下 ENERGY-012 无匹配，已核对现役 manifest、app/Plan 与根任务记录。

### 交接与资源

当前仅静态文档验证。请 Development 在 r1 范围内返工并更新 tasks，保留本轮失败证据，新交接后由 fresh-context QA 复验。未运行应用、访问数据库、操作设备、执行 Docker、CI、发布、部署或提交。目标环境可用性未核实。Human Owner 最终验收待定。

无临时资源。

## QA2 · 2026-12-22（Asia/Shanghai）

**ARCH-DOC-003 r1 文档静态复验 `qa_passed`。** QA1 的 `qa_failed` 和返工交接保留在上文及 [第二次 developer_handoff](tasks.md)。F01–F04 均关闭，无 blocker。Human Owner 终验待定。

独立新上下文读取根契约、workflow、相关 README / PLAN、[批准规格](spec.md)、完整交接及 QA1 记录，核对工作树差异、静态自检结果及引用的角色证据、合同和源码。Darwin arm64，Python 3.9.6。正式工作树 HEAD `73643694d1ea3593cb93cd471f38ada4eb8f2008`，文档已整合、未提交。按 spec §2 独立展开 20 对加 6 份单文件，按路径字符串排序拼接原始字节，SHA-256 为 `a2d2e4125ce271aa48e86688850c9e69ebdfbbdad0ceaf537dc7249a0bb72dee`，与交接完全一致。此摘要含四处本任务 QA1 索引行，后续机械同步另核。

### 验收与返工复核

| 项目 | QA2 | 独立核对结果 |
| --- | --- | --- |
| AC1 | 通过 | 根两组目录已标明 PW 21 项对应 12-02 归位基准。ROADMAP 两版从 §1 起与 HEAD 相同，11-05 快照和 12-22 更新分开。PLC-001 r8 仅文档 QA 通过，DS-004/005 r2、DAA-018 r3、019 r2 的阻塞均保留。根 BE-013 r1 撤回转 DIRECT、DAA 两组目录的 009 r1 草案均直达原 spec。 |
| AC2 | 通过，F03 关闭 | contracts/PLAN 两版第 16–28 行与 Python README 事实段改用 12-22 截点，11-05 限 BE-009/010 终验，保留退役记录及 K0–K3 历史。核对 BE-015/016/018 终验、五公开一隐藏退役、两条免 Token 的登记来源指标查询和 API 索引 238→240。v3 合同、DAA 手册、plc_facts 说明与 e4122104c101:46–47 支持默认 v2 512、显式 v3 1024、含空白 1,048,576 字节、停写扩可空列后升级全部读服务再启用写入。同源探测与登记授权分开，失败留队。历史详情及授权 next 的 fullSample、409 不移游标和 ingestContract 语义一致。 |
| AC3 | 通过，F01 关闭 | 根 PLAN 的 AW-008 仅记当时文档范围。Python README 两版第 35 行与 DAA-010 checklist 第 255 行起的 r8 预建目录、macOS 受控 v2 范围一致。DAA-007 阶段 B 的 DS 联调及 SMA-001 r3 专用 dev 同号计划回写分列。PLC-003 仅 A/B，早期失败及 QA4 阻塞保留。PLC-004 r1 C0 已验，r2 C1–C3 QA 通过待验，D 除外。DAA-022 与 FF-007 为草案，另行 DIRECT、FFS 编辑、运行时独立执行及 CA 兼容范围清楚。未扩大到 Windows、完整阶段 C、长稳或现场。 |
| AC4 | 通过，F02 关闭 | Python README 模块树、权限及 PLAN 第 31–33 行与 monitor 退役说明、equipment_observation/manifest.py:5–11 一致，旧温控与映射保留历史标记。核对质量 001/002、能源 001–014，含 005 和 012 文末 r2 终验。C# app/Plan 三个匿名操作、plans/coil_no、Program.cs:65–81 的开发 Swagger 和进程存活检查与 Python plan_main/task_no 区分。BE-007 r2 设计获批，008 r1 QA2 待验，011 r3、019 r1 已验，017、021–023 草案。15:38 回读 BE-020 r1 三件套为 owner_approved、developer_handoff、qa_passed，无库 QA2 待验。PW-003 r2 限 AC01，REL-002 r1 限设计。部署说明第 312–322 行支持外置路径及 /app 四项阻塞，CI、发布和部署仍需独立证据。 |
| AC5 | 通过 | 以原文件、行号、旧路径逐条对照交接表，24 + 2 + 10 全部命中。28 处指向对应继任文件。另 8 处保留旧路径及退役记录，复核 ACQ-002 tasks:74、79 及 OBS-002 tasks:81、127、174。需求文档新增提示后行号偏移两行，未改历史语义。 |
| AC6 | 通过，F04 关闭 | CODE_INDEX:30 指向 energy/api/energy_pricing.py:93–137，routes.py 挂载两组路由，旧 energy_price.py 仅标解析职责。索引第 31、207 行与 models/energy_pricing.py:16、28、38 三个类一致。五份历史设计仅补导航提示，docs 索引可达。逐对比较新增段的路径、数字、阶段和限制，未发现实质分歧。 |

### 命令、范围与限制

- `git rev-parse --short HEAD`、`git status --short`、`git diff -U0 HEAD`、`git diff --check HEAD` 及限定白名单的差异空白检查退出 0。检查 46 项与交接清单一致。逐行比对根 PLAN、plans/README 和设备状态与过程监测两版的六条 ACQ-001 引用，均与 HEAD 相同。DAA 四处 022 及 PW 两处 019–023 并行行仍在。其他跟踪差异位于 DAA、DS、C#、PW plans，未作为本次交付。共享工作树无法单凭 diff 归属作者。本轮只写本清单。
- `python3 -` 内联只读脚本调用 `git ls-files --cached --others --exclude-standard -z`、`git ls-tree -r --name-only HEAD` 和 `git show HEAD:<path>`，检查普通 Markdown，排除隐藏、evidence 和各 plans 任务正文，保留目录 README。忽略围栏与外部地址，去查询和片段、按所在目录解析。正文 324→324，失效 36→0，新增 0。差异行的两个锚点核至 OBS-001 spec:747、DAA-007 checklist:165。三份任务文件无断链或行尾空白。最终检查退出 0。
- 任务正文另扫，按有标签的行内链接及引用定义统计，HEAD 486 份与工作树 496 份均有 95 份共 626 处失效候选，逐条一致。本轮与 QA1 的 600 处统计口径未能完全对齐，未据此推算增量。宽匹配另命中 FF-001 tasks:199 的行内代码示例，已排除。初次脚本封装语法错误未执行，另一次探索性关键词过滤无匹配退出 1，随后按原行号核实退役记录。历史任务未扩修。

### 交接与资源

交 Human Owner 决定 ARCH-DOC-003 r1 文档终验，主会话仅据此同步四行。本轮未编译、启动应用、访问数据库、迁移、操作设备、执行 Docker、CI、发布、部署或 Git 写入。目标环境可用性未核实，v3 实际迁移和镜像路径问题仍须另案。ACQ-001 保持原状。

无临时资源。

## Human Owner 最终验收 · 2026-12-22（Asia/Shanghai）

Human Owner 明确确认：

> 好的，那就验收通过 ARCH-DOC-003 r1。

**`owner_accepted`**，范围限于 QA2 交接时的 ARCH-DOC-003 r1 文档。保留 QA1 的 `qa_failed`、QA2 的 `qa_passed` 及两次候选摘要。本次仅登记决定，未重跑验证。后续 TypeScript、C# 进展及共库设计不在本次验收范围内，ACQ-001 另行处理。

无临时资源。

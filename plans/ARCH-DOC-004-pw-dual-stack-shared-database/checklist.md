Task ID: ARCH-DOC-004
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已于 2026-12-22 终验 ARCH-DOC-004 r1 文档范围，交主会话同步双语索引。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# ARCH-DOC-004 r1 独立验证

2026-12-22（Asia/Shanghai），Verification 在 DEV1 交接后以全新上下文核验[批准规格](spec.md)、[开发记录](tasks.md)、正式工作树和实际差异。**qa_passed**，AC1–3 通过，无失败、返工或阻塞。Human Owner 最终验收待定。

## 输入和环境

- 正式工作树 HEAD `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1`，含未提交并行工作。Darwin arm64，Git 2.50.1，Python 3.9.6 标准库。按根 AGENTS、开发 workflow、project-governance、aiis 和 backend-arch 做静态检查。
- 批准记录所在 spec 的 SHA-256 为 `402970d64454ef87ebb1e6983ea8e18e7d44204bcc92eec717b2641c24ace5d4`，DEV1 tasks 为 `6178e2b923772e9b0c78d12359bbf9c23b76d3829a7ce71af6d7870bf5707cad`。两者分别为 owner_approved、developer_handoff。

## AC1 · 双语正文、图表和证据

- **R1 通过。** 根 AGENTS §3 与 PW README 双语均要求新功能按同一业务规范、API 合同和用例先验证 TS + Python，再独立复现 JS + C#，分版记录差异。双向获权用不同样本交叉读写，单方写只验获准方向。对照业务键、字段、权限、状态、时间和错误语义，单侧通过仅覆盖该侧。PW PLAN 明确 BE-025 用户维护归 Python。
- **R2 通过。** 同环境同一 MySQL 业务库和表，无常驻第二库。结构变更仅由获批 Python Alembic 执行，EF Core 只映射，禁止自动建表和第二迁移链。保留目标身份、权限和模块兼容校验，日常访问不锁定全库 revision。Python 两级 README 与 `app/schema_maintenance/api/routes.py` 第 38–54 行、`services/async_schema.py` 第 135–149、198–215 行相符。两个入口都直接遍历 metadata 补建缺失整表，不调用 Alembic，不代替共库迁移。保留获批隔离与非 DDL 维护。每笔仅经一端提交一次，禁止双写、失败换端补写、结果未知自动重试，切换重新登录。
- **R3 通过。** 两份 Vite 源码的端口和代理缺省值与根 README、PLAN、ROADMAP 及 PW 入口一致。TS 5191、JS 5190 默认接 Python 8000。双语图中实线经 FastAPI 接业务库，虚线仅示 JS + C# 获批后共表。TS 占位已移除，§2.2 仍标明 2026-11-05 快照。BE-007/008 旧匿名切片保持隔离，C# PlanEntityConfiguration 和 Python plan 模型分别映射 `plans.coil_no` 和 `plan_main.task_no`。C# README 第 7 行将 BE-024 初始化限定于隔离验证。
- 实查 PW 对应任务记录。FE-016 r1、BE-020 r2 原生配置、022 r2 清单、023 r2 隔离无库联调均已终验。021 r2 草案。024 r1 仅 A+B 终验，C 暂停。025 r1 仅 A+B 获批，两轮各用隔离库。DEV1 时 025 已交接，QA1 期间其 checklist 进入 qa_in_progress，所见 PW PLAN 并行表行仍为 developer_handoff。正文“在途”成立，未推定通过或真实 dev 接入。

## AC2 · 范围和历史还原

用 `git rev-parse HEAD`、`git status --short`、`git diff -U0`、`git diff --numstat`、`git show HEAD:<路径>` 与 `python3 -` 在内存逐文件核对，退出 0。按 tasks 表口径排除本单机械行与 PW PLAN 的 BE-025 r1 并行表行。17 份 DEV1 摘要全部相符。下表按当前行号逆向还原后，17 份开始前 SHA-256 也全部相符。双语项均逐文件检查。

| 正文 | 本单变化与还原方法 |
| --- | --- |
| AGENTS.md | 第 35–38 行替换原规则，起点为 HEAD |
| 根 README 双语 | 仅第 36 行，换回 HEAD 同行。其余 TS 和部署改动保留 |
| 根 ROADMAP 双语 | 第 7、21、45、62–63、107 行，起点为 HEAD |
| 根 PLAN 双语 | 去掉第 7–8 行，保留 DOC-003 终验 |
| PW README 双语 | 第 3–9、16 行，起点为 HEAD |
| PW PLAN 双语 | 去掉第 7–8 行，保留 FE-016、BE-023/024 等并行记录 |
| Python README 双语 | 第 28–30 行还原为 HEAD 第 28 行，保留部署说明 |
| Python app README 双语 | 第 26 行，起点为 HEAD |
| C# README 双语 | 去掉第 7–8 行，保留原有 BE-024/025 等内容 |

**R4 通过。** [BE-022 r2](../../platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md) 仅 §2 开头新增第 26–31 行，标明 2026-12-22、来源和范围。独立开发库、切换独立库身份及全面禁共库条款被取代，改验获批目标、结构兼容和授权方向交叉读写。TS 不阻断限存量排期，§3 和旧记录保留原时点。R02 匿名隔离、正式认证授权、防绕过、实绩锁查、字段历史、同号与无同号回查、5190 另批、禁止自动回落和回退核账条件均保留。

用 Python 按字节去除这六行后与 HEAD 原文完全相等，含元数据、审批历史和清单。原 SHA-256 为 `768482cf679b5d8aca7fd29c23c20d3f173f87c8035a4771051eea6657c5e5bc`，现为 `7929affc066660a1562a0b7b492700fb7fd408755717f113f07d9aca4fdc3758`。PW001–240 顺序连续无重漏，A–L 分别为 4、13、6、23、32、12、39、18、43、44、3、3，与批次表一致。旧 tasks、checklist 和 evidence 下的 r1 存档逐字节等于 HEAD，未重开终验。

## AC3 · 静态检查与限制

- `rg -n` 对照任务状态、代理缺省值、维护分支和模型，退出 0。`python3 -` 用 pathlib、正则和标题锚点检查正文、BE-022 spec、本单文件及根 plans 目录双语入口的相对 Markdown 链接，移除标签文字后对比 Mermaid 拓扑、箭头和样式类，退出 0。写入本记录前 22 份文件共 1,430 处本地链接，含 155 处锚点，无缺失。未渲染图形或访问外链。
- `git diff --check HEAD --` 指定 17 份正文、BE-022 及根 plans/README 双语，退出 0。新增 Markdown 分别执行 `git diff --no-index --check /dev/null <文件>`，退出 1 表示新增差异，均无空白诊断。根 PLAN 与 plans/README 四个本单索引行由协调者维护，核验时均为交接状态。
- 可归属本单的增量已整合到正式工作树，仅文档。ACQ-001 和公开合同无差异。并行源码、配置及部署工作不属于本结论。QA 只写此文件，未读取真实配置、运行服务、Docker 或业务测试，未接库、写库、执行迁移、切换、部署或发布。静态检查无法证明当前运行环境可用或全量兼容。真实接入、写入、迁移和切换分别另批。

## Human Owner 最终验收

2026-12-22（Asia/Shanghai），Human Owner 明确决定「好的，验收通过 ARCH-DOC-004 r1。」Verification 代录该决定，状态为 **owner_accepted**。本次终验仅覆盖 r1 文档，不授予运行环境操作权限。真实接入、写入、迁移、切换、部署和发布仍需另批。

上文“最终验收待定”保留 QA1 交接时点的状态。原交接为“QA1 独立静态核验通过，交 Human Owner 终验 r1 文档范围。”终验前本文件 SHA-256 为 `280681c4affb78c585dd4539d5569da05d9e511344e940b296886a8895477784`。本次仅登记终验，未重测。

无临时资源。
